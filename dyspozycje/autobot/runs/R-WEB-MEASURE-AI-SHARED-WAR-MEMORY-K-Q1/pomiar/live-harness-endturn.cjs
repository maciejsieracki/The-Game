'use strict';
/**
 * live-harness-endturn.cjs -- R-WEB-LIVE-HARNESS-ENDTURN-BLOCKS-Q1: wspolny pomocnik harnessu live
 * „przejdz do nastepnej tury” (advanceTurn). POMIAR/NARZEDZIE TESTOWE, zero zmian w gra/src i gra/data.
 *
 * Problem: partie 60-turowe urywaly sie w turach 12–19, bo okna gry blokuja „Zakoncz ture”:
 *   (1) oferta handlowa AI czekajaca na decyzje gracza (bramka hasBlockingAiTradeOfferForPlayer),
 *   (2) wiszacy pokoj wymuszony (kolejka pendingForcedPeaceTreaties, canPlayerInitiateEndTurn=false),
 *   (3) bramka NNS „Nie mozna zakonczyc tury” (prognoza skarbca/spichlerza < 0; obejscie = dosypka civTest),
 *   (4) okna modalne konca tury: audiencja dyplomatyczna, panel laczenia armii, karta technologii,
 *   (5) bitwy: odlozona auto-bitwa, okno przed bitwa, podsumowanie bitwy („Kontynuuj”/zamknij).
 *
 * advanceTurn(page, opts) probuje obsluzyc te blokady tak jak gracz (klik przycisku / haki civTest), loguje
 * kazda obsluzona blokade (typ + tura), ma limit prob ogolny (maxAttempts) i limit na typ (maxPerType), po czym
 * klika „Zakoncz ture” (window.__aiTradeWiringTestDebug.endTurn) i czeka na zmiane tury.
 *
 * Zakres: to NIE zmienia reguly gry. Uzywa wylacznie istniejacych helperow pomiarowych
 * (measure-reject-offers.cjs, measure-forced-peace.cjs, measure-close-modals.cjs) i istniejacych hakow ?civTest=1.
 *
 * Uzycie:
 *   const { advanceTurn } = require('./live-harness-endturn.cjs');
 *   const res = await advanceTurn(page, { log: e => fs.appendFileSync(logPath, JSON.stringify(e) + '\n') });
 *   // res = { advanced, turnBefore, turnAfter, attempts, reason, handled: [{type, turn, detail}] }
 *
 * Selftest (bez przegladarki, atrapa strony): node tools/live-harness-endturn.cjs --selftest
 */

const { rejectAwaitingAiOffers } = require(require('path').join(process.env.GRA_DIR_OVERRIDE || '/home/user/The-Game/.claude/worktrees/wf_dd325610-d36-1/gra', 'tools', 'measure-reject-offers.cjs'));
const { acceptForcedPeace } = require(require('path').join(process.env.GRA_DIR_OVERRIDE || '/home/user/The-Game/.claude/worktrees/wf_dd325610-d36-1/gra', 'tools', 'measure-forced-peace.cjs'));
const { TECH_SIDE_CLOSE_SEL, TECH_MAIN_CLOSE_SEL } = require(require('path').join(process.env.GRA_DIR_OVERRIDE || '/home/user/The-Game/.claude/worktrees/wf_dd325610-d36-1/gra', 'tools', 'measure-close-modals.cjs'));

const DEFAULTS = {
  maxAttempts: 40,      // laczna liczba iteracji petli obslugi blokad
  maxPerType: 25,       // limit obsluzen jednego typu blokady w jednym wywolaniu
  bypassNns: true,      // true = doladowanie skarbca/spichlerza (hak civTest) gdy bramka NNS blokuje
  goldBoost: 200,
  foodBoost: 200,
  turnTimeoutMs: 300000,
  pollMs: 250,
  log: null,            // funkcja(entry) -- dziennik biegu (kazda obsluzona blokada i koniec tury)
};

const BLOCKER_TYPES = ['offer', 'forcedPeace', 'nns', 'diploAudience', 'armyMerge', 'techNotice', 'battle'];

const wait = ms => new Promise(r => setTimeout(r, ms));
/** Prog dosypki (skarbiec i spichlerz), przy ktorym prognoza w atrapie selftestu przestaje byc ujemna. */
const NNS_MIN = 150;

/** Odczyt stanu gry i wszystkich blokad (wykonywane w PRZEGLADARCE). Zwraca null bez haka testowego. */
function probeInPage(sel) {
  const h = window.__aiTradeWiringTestDebug;
  if (!h || typeof h.state !== 'function') return null;
  const st = h.state();
  const bs = h.battleState();
  const entries = (st.entries || []).filter(e => e.responder === 0 && e.proposer !== 0);
  const t = window.__truceTestDebug;
  let forced = 0;
  if (t && typeof t.pendingForcedPeaceForTest === 'function') forced = t.pendingForcedPeaceForTest().length;
  const aud = document.querySelector('.civ-diplo-aud');
  const out = {
    turn: st.turn,
    inProgress: !!h.isEndTurnInProgress(),
    canEnd: !!h.canEnd(),
    nnsBlocked: !!h.nnsGateBlocked(),
    offers: entries.length,
    forcedPeace: forced,
    diploAudience: !!aud && aud.style.display !== 'none',
    armyMerge: !!document.getElementById('civ-amp-title'),
    techNotice: !!document.getElementById('civ-tech-discovery-notice-host'),
    battle: !!(bs.preBattleOpen || bs.pendingAuto || bs.sceneOpen || bs.summaryOpen || bs.resolving),
    battleSummary: !!bs.summaryOpen,
    pendingAuto: !!bs.pendingAuto,
  };
  // Selektory przekazane argumentem (zrodlo: measure-close-modals.cjs) -- tylko do sprawdzenia, czy przycisk istnieje.
  out.techCloseReady = !!(document.getElementById('civ-tech-discovery-notice-host') &&
    document.querySelector(sel.side || sel.main));
  return out;
}

/** Zamkniecie jednej blokady modalnej (klik przycisku zamkniecia, jak gracz). Zwraca true, gdy klik byl. */
function closeModalInPage(args) {
  const { type, sel } = args;
  if (type === 'diploAudience') {
    const aud = document.querySelector('.civ-diplo-aud');
    const b = aud && aud.querySelector('.civ-diplo-aud-back');
    if (b) { b.click(); return true; }
    return false;
  }
  if (type === 'armyMerge') {
    const b = document.querySelector('.civ-amp-btn-sep');
    if (b) { b.click(); return true; }
    return false;
  }
  if (type === 'techNotice') {
    const tn = document.getElementById('civ-tech-discovery-notice-host');
    if (!tn) return false;
    const b = tn.querySelector(sel.side) || tn.querySelector(sel.main);
    if (b) { b.click(); return true; }
    return false;
  }
  return false;
}

/** Obsluga okna bitwy: zamkniecie podsumowania, klik „Auto” w oknie przed bitwa, flush odlozonej bitwy. */
function handleBattleInPage() {
  const h = window.__aiTradeWiringTestDebug;
  const b = document.querySelector('.pb-overlay [data-act="auto"]');
  if (b) { b.click(); return 'auto'; }
  if (h.closeBattleSummary()) return 'summary';
  if (h.flushBattles()) return 'flush';
  return 'wait';
}

/** Dosypka skarbca/spichlerza przez hak civTest (bypass bramki NNS gracza, liczony w wyniku). */
function grantInPage(args) {
  const h = window.__aiTradeWiringTestDebug;
  h.grantPlayerGold(args.gold);
  h.grantPlayerFood(args.food);
  return !h.nnsGateBlocked();
}

function pushHandled(res, entry, log) {
  res.handled.push(entry);
  if (log) log(Object.assign({ kind: 'endturn-blocker' }, entry));
}

/**
 * Przechodzi do nastepnej tury z obsluga blokad. Zwraca obiekt wyniku (patrz naglowek pliku).
 * `page` = Playwright page (lub atrapa z evaluate(fn, arg)).
 */
async function advanceTurn(page, options) {
  const opts = Object.assign({}, DEFAULTS, options || {});
  const log = typeof opts.log === 'function' ? opts.log : null;
  const sel = { side: TECH_SIDE_CLOSE_SEL, main: TECH_MAIN_CLOSE_SEL };
  const res = { advanced: false, turnBefore: null, turnAfter: null, attempts: 0, reason: null, handled: [] };
  const perType = {};
  for (const t of BLOCKER_TYPES) perType[t] = 0;

  const probe = () => page.evaluate(probeInPage, { side: sel.side, main: sel.main });
  const first = await probe();
  if (!first) { res.reason = 'brak-haka-__aiTradeWiringTestDebug'; return res; }
  res.turnBefore = first.turn;
  const before = first.turn;
  const seenOffers = new Set();

  const finish = (advanced, reason, turnAfter) => {
    res.advanced = advanced;
    res.reason = reason;
    res.turnAfter = turnAfter;
    if (log) log({ kind: 'endturn-result', advanced, reason, turnBefore: before, turnAfter, attempts: res.attempts, handled: res.handled.length });
    return res;
  };

  for (let attempt = 0; attempt < opts.maxAttempts; attempt++) {
    res.attempts = attempt + 1;
    const st = await probe();
    if (!st) return finish(false, 'hak-niedostepny', null);
    if (st.turn > before) return finish(true, 'ok', st.turn);
    if (st.inProgress) { await wait(opts.pollMs); continue; }

    // Kolejnosc jak gracz: okna modalne, potem oferty, potem pokoj wymuszony, potem bitwy, na koncu bramka NNS.
    const todo = [];
    if (st.diploAudience) todo.push('diploAudience');
    if (st.armyMerge) todo.push('armyMerge');
    if (st.techNotice) todo.push('techNotice');
    if (st.offers > 0) todo.push('offer');
    if (st.forcedPeace > 0) todo.push('forcedPeace');
    if (st.battle) todo.push('battle');
    if (st.nnsBlocked && opts.bypassNns) todo.push('nns');

    if (todo.length === 0) {
      if (st.canEnd) {
        await page.evaluate(() => window.__aiTradeWiringTestDebug.endTurn());
        const r = await waitForTurn(page, probe, before, opts, res, log);
        return finish(r.advanced, r.reason, r.turnAfter);
      }
      // Nic nie widac, a gra nie pozwala -- odczekaj (np. leczenie kolejki) i sprobuj ponownie.
      await wait(opts.pollMs);
      continue;
    }

    let progressed = false;
    for (const type of todo) {
      if (perType[type] >= opts.maxPerType) return finish(false, 'limit-blokad:' + type, st.turn);
      let detail = null;
      if (type === 'diploAudience' || type === 'armyMerge' || type === 'techNotice') {
        const ok = await page.evaluate(closeModalInPage, { type, sel });
        if (ok) detail = 'zamknieto';
      } else if (type === 'offer') {
        const r = await rejectAwaitingAiOffers(page, seenOffers);
        if (r.attempts > 0 || r.confirmed > 0) detail = 'odrzucono=' + r.confirmed + ' proby=' + r.attempts;
      } else if (type === 'forcedPeace') {
        const n = await acceptForcedPeace(page, {}, wait);
        if (n > 0) detail = 'zaakceptowano=' + n;
      } else if (type === 'battle') {
        const act = await page.evaluate(handleBattleInPage);
        if (act !== 'wait') detail = act;
      } else if (type === 'nns') {
        const ok = await page.evaluate(grantInPage, { gold: opts.goldBoost, food: opts.foodBoost });
        detail = 'dosypka gold=' + opts.goldBoost + ' food=' + opts.foodBoost + ' odblokowano=' + ok;
      }
      if (detail) {
        perType[type] += 1;
        progressed = true;
        pushHandled(res, { type, turn: st.turn, detail }, log);
      }
    }
    if (!progressed) await wait(opts.pollMs);
  }
  return finish(false, 'limit-prob', (await probe())?.turn ?? null);
}

/** Czeka na zmiane tury po endTurn; w tym czasie obsluguje okna modalne (jak runner). */
async function waitForTurn(page, probe, before, opts, res, log) {
  const deadline = Date.now() + opts.turnTimeoutMs;
  const sel = { side: TECH_SIDE_CLOSE_SEL, main: TECH_MAIN_CLOSE_SEL };
  while (Date.now() < deadline) {
    const st = await probe();
    if (!st) return { advanced: false, reason: 'hak-niedostepny', turnAfter: null };
    if (st.turn > before && !st.inProgress) return { advanced: true, reason: 'ok', turnAfter: st.turn };
    for (const type of ['diploAudience', 'armyMerge', 'techNotice']) {
      const open = type === 'diploAudience' ? st.diploAudience : (type === 'armyMerge' ? st.armyMerge : st.techNotice);
      if (!open) continue;
      const ok = await page.evaluate(closeModalInPage, { type, sel });
      if (ok) pushHandled(res, { type, turn: before, detail: 'zamknieto-w-trakcie-tury' }, log);
    }
    await wait(opts.pollMs);
  }
  return { advanced: false, reason: 'timeout-tury', turnAfter: (await probe())?.turn ?? null };
}

/* ---------------------------------------------------------------------------------------------------------------- */
/* SELFTEST (bez przegladarki): atrapa window/document + stan gry. Sprawdza, ze naiwne endTurn nie przechodzi
 * przy blokadach, a advanceTurn je obsluguje, loguje i respektuje limity. */

function makeFakeGame(opts) {
  const g = {
    turn: 5,
    offers: opts.offers || 0,          // wiszace oferty AI->gracz
    forced: opts.forced || 0,          // wiszace pokoje wymuszone
    nns: !!opts.nns,                   // bramka NNS
    gold: 0,
    food: 0,
    diploAud: !!opts.diploAud,         // otwarta audiencja
    battleSummary: !!opts.battleSummary,
    armyMerge: !!opts.armyMerge,       // otwarty panel laczenia armii
    tech: !!opts.tech,                 // otwarta karta odkrycia technologii
    stuckOffers: !!opts.stuckOffers,   // odrzucenie nie usuwa oferty (limit prob)
    endTurnBlocked: 0,
    rejects: 0,
  };
  // NNS: bramka zdejmowana TYLKO przez dosypke >= NNS_MIN_GOLD (nie bezwarunkowo) -- patrz fakePage.
  g.canEnd = () => g.offers === 0 && g.forced === 0 && !g.nns && !g.diploAud && !g.battleSummary && !g.armyMerge && !g.tech;
  g.endTurn = () => { if (g.canEnd()) g.turn += 1; else g.endTurnBlocked += 1; };
  return g;
}

function selftest() {
  const results = [];
  const check = (name, ok, det) => { results.push(!!ok); console.log((ok ? 'ZIELONE ' : 'CZERWONE ') + name + ' :: ' + (det || '')); };
  const fakeDoc = g => ({
    querySelector: sel => {
      if (sel === '.civ-diplo-aud' && g.diploAud) return { style: { display: 'block' }, querySelector: s => (s === '.civ-diplo-aud-back' ? { click: () => { g.diploAud = false; } } : null) };
      if (sel === '.cd-forced-peace-ok' && g.forced > 0) return { click: () => { g.forced = 0; } };
      if (sel === '.civ-amp-btn-sep' && g.armyMerge) return { click: () => { g.armyMerge = false; } };
      if (sel === '.pb-overlay [data-act="auto"]') return null;
      return null;
    },
    getElementById: id => {
      if (id === 'civ-amp-title' && g.armyMerge) return { id };
      if (id === 'civ-tech-discovery-notice-host' && g.tech) return {
        querySelector: s => (s === TECH_SIDE_CLOSE_SEL || s === TECH_MAIN_CLOSE_SEL ? { click: () => { g.tech = false; } } : null),
      };
      return null;
    },
  });
  const fakePage = g => {
    const dbg = {
      state: () => ({ turn: g.turn, entries: [
        ...Array.from({ length: g.offers }, (_, i) => ({ id: 'o' + i, responder: 0, proposer: 3 })),
      ] }),
      battleState: () => ({ preBattleOpen: false, pendingAuto: false, sceneOpen: false, summaryOpen: g.battleSummary, resolving: false }),
      isEndTurnInProgress: () => false,
      canEnd: () => g.canEnd(),
      nnsGateBlocked: () => g.nns,
      endTurn: () => g.endTurn(),
      reject: id => { g.rejects += 1; if (!g.stuckOffers && g.offers > 0) g.offers -= 1; },
      grantPlayerGold: n => { g.gold += n; },
      // Bramka NNS znika dopiero, gdy OBIE dosypki (skarbiec i spichlerz) sa >= NNS_MIN (jak prognoza w grze).
      grantPlayerFood: n => { g.food += n; if (g.gold >= NNS_MIN && g.food >= NNS_MIN) g.nns = false; },
      closeBattleSummary: () => { if (g.battleSummary) { g.battleSummary = false; return true; } return false; },
      flushBattles: () => false,
    };
    const truce = { pendingForcedPeaceForTest: () => Array.from({ length: g.forced }, (_, i) => i) };
    return {
      evaluate: (fn, arg) => {
        global.window = { __aiTradeWiringTestDebug: dbg, __truceTestDebug: truce };
        global.document = fakeDoc(g);
        try { return Promise.resolve(fn(arg)); } catch (e) { return Promise.reject(e); }
      },
    };
  };

  (async () => {
    // A) naiwne endTurn przy blokadzie: tura NIE idzie dalej (to jest „urwana partia”).
    const gA = makeFakeGame({ offers: 1, nns: true, diploAud: true, battleSummary: true });
    gA.endTurn();
    check('A: naiwne endTurn przy blokadach nie przechodzi tury (czerwone przed pomocnikiem)', gA.turn === 5 && gA.endTurnBlocked === 1);

    // B) pelny zestaw blokad: advanceTurn przechodzi, loguje kazda blokade z tura.
    const gB = makeFakeGame({ offers: 2, forced: 1, nns: true, diploAud: true, battleSummary: true });
    const logB = [];
    const rB = await advanceTurn(fakePage(gB), { log: e => logB.push(e), pollMs: 1, turnTimeoutMs: 1000 });
    const types = rB.handled.map(h => h.type);
    check('B: advanceTurn przechodzi przez wszystkie blokady (tura 5 -> 6)', rB.advanced && rB.turnAfter === 6 && gB.turn === 6, 'reason=' + rB.reason + ' turn=' + gB.turn);
    check('B: kazda obsluzona blokada zalogowana z typem i tura', ['offer', 'forcedPeace', 'nns', 'diploAudience', 'battle'].every(t => types.includes(t)) && logB.filter(e => e.kind === 'endturn-blocker').every(e => e.turn === 5), 'typy=' + types.join(','));

    // C) oferta, ktora nie znika po odrzuceniu: limit prob konczy wywolanie (bez petli w nieskonczonosc).
    const gC = makeFakeGame({ offers: 1, stuckOffers: true });
    const rC = await advanceTurn(fakePage(gC), { pollMs: 1, turnTimeoutMs: 200, maxAttempts: 6, maxPerType: 3 });
    check('C: wiszaca oferta bez skutku -> nie przechodzi, powod to limit (limit-prob albo limit-blokad:offer), bez zawieszenia', !rC.advanced && gC.turn === 5 && /^limit-/.test(String(rC.reason)) && rC.attempts === 6, 'reason=' + rC.reason + ' attempts=' + rC.attempts);

    // D) czysta tura bez blokad: przechodzi od razu, zero obsluzen.
    const gD = makeFakeGame({});
    const rD = await advanceTurn(fakePage(gD), { pollMs: 1, turnTimeoutMs: 500 });
    check('D: czysta tura przechodzi bez obslug', rD.advanced && rD.handled.length === 0 && gD.turn === 6, 'handled=' + rD.handled.length);

    // E) brak haka testowego -> jawny powod, bez klikania.
    const rE = await advanceTurn({ evaluate: () => Promise.resolve(null) }, { pollMs: 1 });
    check('E: brak haka -> advanced=false, powod jawny', !rE.advanced && rE.reason === 'brak-haka-__aiTradeWiringTestDebug');

    // F) panel laczenia armii i karta technologii (DOM) -- zamykane jak gracz, tura przechodzi.
    const gF = makeFakeGame({ armyMerge: true, tech: true });
    const rF = await advanceTurn(fakePage(gF), { pollMs: 1, turnTimeoutMs: 500 });
    const typesF = rF.handled.map(h => h.type);
    check('F: panel armii i karta technologii zamkniete, tura 5 -> 6', rF.advanced && gF.turn === 6 && typesF.includes('armyMerge') && typesF.includes('techNotice'), 'typy=' + typesF.join(','));

    // G) dosypka za mala (ponizej progu NNS) NIE zdejmuje bramki: helper nie przechodzi, konczy sie limitem (nie falszywym sukcesem).
    const gG = makeFakeGame({ nns: true });
    const rG = await advanceTurn(fakePage(gG), { pollMs: 1, turnTimeoutMs: 200, maxAttempts: 8, maxPerType: 3, goldBoost: 10, foodBoost: 10 });
    check('G: za mala dosypka NNS -> nie przechodzi (limit-blokad:nns), bramka zostaje', !rG.advanced && gG.turn === 5 && gG.nns === true && rG.reason === 'limit-blokad:nns', 'reason=' + rG.reason);

    const failed = results.filter(x => !x).length;
    console.log(failed === 0 ? 'SELFTEST ZIELONY (' + results.length + ')' : 'SELFTEST CZERWONY: ' + failed);
    process.exit(failed === 0 ? 0 : 1);
  })();
}

module.exports = { advanceTurn, probeInPage, BLOCKER_TYPES, DEFAULTS };

if (require.main === module && process.argv.includes('--selftest')) selftest();

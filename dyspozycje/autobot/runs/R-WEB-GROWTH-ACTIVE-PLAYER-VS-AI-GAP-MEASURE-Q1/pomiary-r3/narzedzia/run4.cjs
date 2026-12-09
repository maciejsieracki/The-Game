'use strict';
/**
 * egypt-growth-audit-run.cjs -- R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1 (runda 1, pomiar na zywo).
 * Pomiar PELNEJ GRY tura po turze: zbudowana KOPIA gra/ (patrz egypt-growth-audit-patch.cjs, poza repo),
 * headless Chromium, REALNY doStartGame przez __cityStateStartUnitsTestDebug.startNewGame, REALNE endTurn
 * (__eraTestDebug.endTurn). Jedyna zmienna miedzy wariantami: civId gracza (egipt / grecy) i seed.
 *
 *   node tools/egypt-growth-audit-run.cjs --pw <gra/node_modules> --dist <katalog dist> --out <katalog>
 *        --civ egipt|grecy --seed 4242 --turns 30 [--chrome /usr/bin/google-chrome]
 *
 * Ustawienia maksymalne (zasada testowania 2026-11-26): suwak Zywnosci = 6 (WYZYWIENIE_MAX) dla kazdego wlasciciela;
 * pula Pracy na ulepszenia = 100% dla kazdego wlasciciela; trudnosc gry = 'hard' (Trudny);
 * trudnosc miast-panstw = 'hard'. Wynik: <out>/run-<civ>-<seed>.json (checkpoint co ture).
 */
const fs = require('fs');
const path = require('path');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] !== undefined ? process.argv[i + 1] : def;
}
const PW = arg('pw');
const DIST = arg('dist');
const OUTD = arg('out');
const CIV = arg('civ', 'egipt');
const SEED = Number(arg('seed', '4242'));
const TURNS = Number(arg('turns', '30'));
const CHROME = arg('chrome', '/usr/bin/google-chrome');
const CIV_NAME = { egipt: 'Egipt', grecy: 'Grecy' }[CIV] || CIV;
const RATION_MAX = 6;
const PRACA_MAX = 100;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), CIV, 'seed', SEED, ...a);
const PACE = arg('pace', 'normalny');
const DIFF = arg('diff', 'hard');
const UPACE = arg('upace', 'wysoki');
const GIVE = arg('give', '').split(',').filter(Boolean);
const ACTIVE = arg('active', '0') === '1'; // E_active: 2 dodatkowe miasta gracza, straz 1/miasto, zapas WLACZONY (R-WEB-GROWTH-ACTIVE-PLAYER-VS-AI-GAP-MEASURE-Q1)
const OUT = path.join(OUTD, `run-${CIV}-${SEED}-${PACE}.json`);

async function pollUntil(page, fn, timeoutMs, what) {
  const deadline = Date.now() + timeoutMs;
  let last = null;
  while (Date.now() < deadline) {
    last = await page.evaluate(fn);
    if (last && last.ready) return last;
    await wait(500);
  }
  throw new Error(`pollUntil(${what}) timeout, last=` + JSON.stringify(last).slice(0, 300));
}


// ===== R3: gracz AKTYWNY, CZYSTA sciezka (bez fixture'ow): zalozenie miasta realnym kosztem, budowa z kolejki, decyzje przez UI =====
const BUILD_LIST = (arg('blist', '') ? arg('blist', '').split(',') : ['spichlerz', 'studnia', 'garncarnia', 'stela', 'stolarnia', 'kamieniarski', 'targowisko', 'cegielnia', 'biblioteka', 'akwedukt']);
const enqDone = {}; // cityId -> Set(id)
const garrisoned = new Set();
async function activeStep(page, res, tag) {
  const a = res.active;
  const dist = (x, y) => (Math.abs(x.q - y.q) + Math.abs(x.r - y.r) + Math.abs((x.q - y.q) + (x.r - y.r))) / 2;
  const own = async () => page.evaluate(() => window.__growthAudit.dump().cities.filter((c) => c.ownerId === 0).map((c) => ({ id: c.id, q: c.q, r: c.r, pop: c.population })));
  let cs = await own();
  // zakladanie kolejnych miast (do 3) REALNA sciezka; jedna proba na ture
  if (cs.length < 3 && cs.length >= 1) {
    const st = await page.evaluate(() => window.__civTest.state());
    const cands = await page.evaluate(() => window.__civTest.foundCandidates(600));
    const pick = cands.find((h) => cs.every((o) => dist(o, h) >= 4 && dist(o, h) <= 6));
    if (pick) {
      const ok = await page.evaluate(([q, r]) => window.__civTest.foundCity(q, r), [pick.q, pick.r]);
      a.attempts.push({ tag, praca: st.praca, maxPop: Math.max(...cs.map((c) => c.pop)), q: pick.q, r: pick.r, ok });
      if (ok) a.founded.push({ tag, q: pick.q, r: pick.r });
      cs = await own();
    } else a.attempts.push({ tag, praca: st.praca, ok: false, why: 'no-candidate' });
  }
  for (const c of cs) {
    if (!garrisoned.has(c.id)) {
      const id = await page.evaluate(([q, r]) => window.__civTest.addUnit(0, q, r, false), [c.q, c.r]);
      garrisoned.add(c.id); a.garrison.push({ tag, city: c.id, id });
    }
    if (!enqDone[c.id]) {
      enqDone[c.id] = new Set(BUILD_LIST);
      const n = await page.evaluate(([cid, ids]) => window.__workPoolTestDebug.enqueueBuildings(cid, ids), [c.id, BUILD_LIST]);
      a.enq.push({ tag, city: c.id, queueLen: n });
    }
  }
}
// Obsluga kart „WYMAGA DECYZJI” (jak gracz): pusta kolejka produkcji -> dopisz budynki; bunt -> „Zignoruj”; dyplomacja -> ✕ (ukrycie do konca tury)
async function handleDecisions(page, res, turn) {
  // Oferta handlowa AI blokuje koniec tury (bramka gry) -> gracz ja ODRZUCA (realny handler handleNegotiationReject)
  const rej = await page.evaluate(() => (window.__dealsLiveDebug && window.__dealsLiveDebug.rejectAllAiTradeOffers) ? window.__dealsLiveDebug.rejectAllAiTradeOffers() : -1);
  if (rej > 0 && res.active) { res.actions = res.actions || []; res.actions.push({ turn, action: 'reject-ai-trade-offer', n: rej }); }
  for (let k = 0; k < 12; k++) {
    const info = await page.evaluate(() => {
      const e = document.querySelector('.sp-blocking.sp-expanded');
      if (!e) return null;
      const title = (e.querySelector('.sp-title') || {}).innerText || '';
      const ign = e.querySelector('.sp-action-ignore');
      const cls = e.querySelector('.sp-close[data-dismiss]');
      return { id: e.getAttribute('data-id'), title, ign: !!ign, cls: !!cls };
    });
    if (!info) return k;
    if (res.active) res.active.decisions.push({ turn, id: info.id, title: info.title.slice(0, 60) });
    if (/^Produkcja/.test(info.title)) {
      const cs = await page.evaluate(() => window.__growthAudit.dump().cities.filter((c) => c.ownerId === 0).map((c) => c.id));
      const more = arg('blist', '') ? ['spichlerz_ii', 'garncarnia', 'stolarnia', 'kamieniarski', 'targowisko'] : ['koszary', 'mennica', 'magazyn', 'odlewnia_brazu', 'port', 'kuznia', 'spichlerz_ii'];
      for (const cid of cs) {
        enqDone[cid] = enqDone[cid] || new Set();
        const extra = more.filter((x) => !enqDone[cid].has(x));
        if (!extra.length) continue;
        extra.forEach((x) => enqDone[cid].add(x));
        await page.evaluate(([c2, ids]) => window.__workPoolTestDebug.enqueueBuildings(c2, ids), [cid, extra]);
      }
      await wait(300);
    } else if (info.ign) {
      await page.evaluate(() => document.querySelector('.sp-blocking.sp-expanded .sp-action-ignore').click());
      await wait(300);
    } else if (info.cls) {
      await page.evaluate(() => document.querySelector('.sp-blocking.sp-expanded .sp-close[data-dismiss]').click());
      await wait(300);
    } else return -1;
  }
  return 99;
}

async function main() {
  fs.mkdirSync(OUTD, { recursive: true });
  const { chromium } = require(path.join(path.resolve(PW), 'playwright'));
  const res = {
    civ: CIV, civName: CIV_NAME, seed: SEED, turns: TURNS,
    // Ustawienia MAKSYMALNE ustawiane w KOPII przez egypt-growth-audit-patch.cjs (obrona r1, zarzut 3).
    settings: { gameDifficulty: DIFF, csDifficulty: DIFF, ration: RATION_MAX, pracaPercent: PRACA_MAX, wzrostLudnosciPace: PACE,
      kosztJednostekPace: UPACE, barbariansLevel: 'trudny', kulturaReligiaLevel: 'trudny', kulturaReligiaLevelAI: 'trudny', civTypesCount: 14 },
    startedAt: new Date().toISOString(), perTurn: [], done: false,
  };
  const save = () => fs.writeFileSync(OUT, JSON.stringify(res));
  const browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
    args: ['--no-sandbox', '--headless=new', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push('[pageerror] ' + String(e).slice(0, 200)));
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.addInitScript(([civ, civName, seed, pace, upace]) => {
      window.__growthPace = pace;
      window.__growthCiv = civ;
      window.__growthCivName = civName;
      window.__growthSeed = seed;
      window.__growthUnitPace = upace;
    }, [CIV, CIV_NAME, SEED, PACE, UPACE]);
    await page.goto('file://' + path.join(path.resolve(DIST), 'index.html') + '?civTest=1', { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__cityStateStartUnitsTestDebug && !!window.__eraTestDebug
      && !!window.__aiBuildingsTestDebug && !!window.__growthAudit && !!window.__civTest && !!window.__rebelProtectionTestDebug,
    undefined, { timeout: 180000 });
    await page.waitForSelector('.civ-menu', { timeout: 180000 });
    await page.evaluate((d) => window.__cityStateStartUnitsTestDebug.startNewGame(d, 3, d, false), DIFF);
    await pollUntil(page, () => {
      const overlay = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
      const st = window.__cityStateStartUnitsTestDebug.dumpState();
      return { ready: !overlay && st.awaitingFirstPlayerCity === true && st.playerStartHex !== null };
    }, 1500000, 'awaitingFirstPlayerCity');
    if (!(await page.evaluate(() => window.__cityStateStartUnitsTestDebug.foundPlayerStartCity()))) throw new Error('foundPlayerStartCity() = false');
    await pollUntil(page, () => {
      const st = window.__cityStateStartUnitsTestDebug.dumpState();
      return { ready: st.awaitingFirstPlayerCity === false && st.cities.some((c) => c.ownerId === 0) };
    }, 60000, 'playerCity');
    await page.evaluate(() => window.__rebelProtectionTestDebug.disableVictoryCheckForTest());
    await wait(500);
    const owners = await page.evaluate(() => [...new Set(window.__growthAudit.dump().cities.map((c) => c.ownerId))]);
    res.owners = owners;
    for (const o of owners) {
      await page.evaluate(([oid, lvl]) => window.__growthAudit.setOwnerRation(oid, lvl), [o, RATION_MAX]);
      await page.evaluate(([oid, pct]) => window.__civTest.setPolicy(oid, { pracaAutoPercent: pct }), [o, PRACA_MAX]);
    }
    if (ACTIVE) {
      res.active = { founded: [], attempts: [], garrison: [], stockpile: null, enq: [], decisions: [], errors: [] };
      res.active.stockpile = await page.evaluate(() => window.__growthAudit.setStockpile(0, true));
      await activeStep(page, res, 'init');
      save();
    }
    res.policyAfter = await page.evaluate(() => window.__civTest.state().policyMe);
    await page.evaluate(() => { window.__civTest.debugOn(); });
    const d0 = await page.evaluate(() => ({ turn: window.__eraTestDebug.getWorldState().turn, dump: window.__growthAudit.dump() }));
    res.startTurn = d0.turn;
    let turn = d0.turn;
    const rec = async (t) => {
      const snap = await page.evaluate(() => ({ dump: window.__growthAudit.dump(), praca: window.__civTest.state().praca }));
      res.perTurn.push({ turn: t, praca: snap.praca, dump: snap.dump });
      res.errors = errors.slice(0, 5);
      save();
    };
    await rec(turn);
    while (turn < TURNS) {
      if (ACTIVE) { await activeStep(page, res, 'T' + turn); await handleDecisions(page, res, turn); }
      let r = null;
      let retries = 0;
      for (;;) {
        r = await page.evaluate(() => new Promise((resolve) => {
          const dbg = window.__eraTestDebug;
          const turn0 = dbg.getWorldState().turn;
          const t0 = performance.now();
          dbg.endTurn();
          let saw = dbg.isEndTurnInProgress();
          const tick = () => {
            const ip = dbg.isEndTurnInProgress();
            if (ip) saw = true;
            if (!ip && (saw || performance.now() - t0 > 2000)) { resolve({ ms: performance.now() - t0, turn0, turn1: dbg.getWorldState().turn }); return; }
            if (performance.now() - t0 > 400000) { resolve({ ms: -1, turn0, turn1: dbg.getWorldState().turn }); return; }
            setTimeout(tick, 4);
          };
          setTimeout(tick, 0);
        }));
        if (r.turn1 > r.turn0) break;
        if (++retries > 12) throw new Error('tura nie przechodzi: ' + JSON.stringify(r));
        if (ACTIVE) { const hd = await handleDecisions(page, res, turn); if (hd === -1 || hd === 99) { res.stalls = res.stalls || []; res.stalls.push({ turn, retry: retries, handleDecisions: hd }); } }
        // Diagnostyka zatrzymania (obrona r1): zapisz widoczne przyciski i teksty nakladek, zeby bylo wiadomo, co blokuje.
        res.stalls = res.stalls || [];
        if (res.stalls.length < 20) {
          res.stalls.push({ turn, retry: retries, ctx: await page.evaluate(() => { const i = document.body.innerText.indexOf('WYKONAJ'); return i < 0 ? '' : document.body.innerText.slice(Math.max(0, i - 400), i + 60); }), visibleButtons: await page.evaluate(() => [...document.querySelectorAll('button')]
            .filter((x) => x.offsetParent !== null).map((x) => x.innerText.trim()).filter(Boolean).slice(0, 25)) });
          save();
        }
        // R2 (harness): zatrzymanie przez propozycje dyplomatyczne AI („Dyplomacja: X → Rozpatrz”, „WYMAGAJĄ DECYZJI”).
        // Od 2. ponowienia: otwórz „Rozpatrz”, potem odrzuć propozycję (Odrzuć/Nie/Odmów/Anuluj). Zapis w res.actions.
        if (retries >= 2) {
          // „Rozpatrz →” bywa elementem nie-<button> (np. <span>/<div>): szukamy najmniejszego widocznego elementu z tym tekstem.
          const rozp = await page.evaluate(() => { const els = [...document.querySelectorAll('body *')].filter((x) => x.offsetParent !== null && x.childElementCount === 0 && /^Rozpatrz/.test((x.textContent || '').trim())); const b = els[0]; if (!b) return null; const t = b.textContent.trim(); (b.closest('button,[role=button],a') || b).click(); return t; });
          if (rozp) { res.actions = res.actions || []; res.actions.push({ turn, action: 'diplo-rozpatrz', label: rozp }); save(); await wait(500); }
          const odm = await page.evaluate(() => { const els = [...document.querySelectorAll('body *')].filter((x) => x.offsetParent !== null && x.childElementCount === 0 && /^(Odrzuć|Odrzuc|Nie|Odmów|Anuluj)$/i.test((x.textContent || '').trim())); const b = els[0]; if (!b) return null; const t = b.textContent.trim(); (b.closest('button,[role=button],a') || b).click(); return t; });
          if (odm) { res.actions = res.actions || []; res.actions.push({ turn, action: 'diplo-odrzuc', label: odm }); save(); await wait(400); }
          // E_active (wniosek r2): decyzja buntu miasta („Bunt: X”, blokuje turę) -> „Zignoruj — bunt potrwa dalej” (ta sama akcja w obu seriach).
          const zigFn = () => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent !== null && /Zignoruj|bunt potrwa/i.test(x.innerText)); if (!b) return null; const t = b.innerText.trim(); b.click(); return t; };
          let zig = await page.evaluate(zigFn);
          if (!zig) { // najpierw otworz wpis „Bunt” (przycisk OTWÓRZ →), potem wybierz „Zignoruj”
            const otw = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent !== null && /^OTWÓRZ/.test(x.innerText.trim())); if (!b) return null; b.click(); return 'otworz'; });
            if (otw) { await wait(400); zig = await page.evaluate(zigFn); }
          }
          if (!zig && ACTIVE) { // prawdziwy klik Playwright (przycisk moze byc przykryty przez nakladke, a zwykly .click() w DOM nie dziala)
            const okLoc = await page.locator('button', { hasText: /Zignoruj/ }).first().click({ timeout: 1500 }).then(() => true, () => false);
            if (okLoc) zig = 'locator-zignoruj';
          }
          if (zig) { res.actions = res.actions || []; res.actions.push({ turn, action: 'bunt-zignoruj', label: zig }); save(); await wait(400); }
          if (!zig && retries === 3) { // diagnostyka: DOM elementow z „Zignoruj” / „Bunt”
            res.zigDom = await page.evaluate(() => [...document.querySelectorAll('*')].filter((e) => e.childElementCount === 0 && /Zignoruj|Bunt/.test(e.textContent || '')).slice(0, 6).map((e) => ({ tag: e.tagName, vis: e.offsetParent !== null, txt: (e.textContent || '').trim().slice(0, 80), html: e.outerHTML.slice(0, 220), parent: e.parentElement ? e.parentElement.outerHTML.slice(0, 220) : null })));
            save();
          }
        }
        // Blokada bramki skarbca (NNS: „Nie można zakończyć tury”, zasób skarbiec): gracz zwieksza podatek do
        // propozycji gry (przycisk „Zwiększ podatek do X%”) -- ta sama akcja w obu wariantach; zapis w res.actions.
        const taxLabel = await page.evaluate(() => {
          const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent !== null && /^Zwiększ podatek do \d+%$/.test(x.innerText.trim()));
          if (!b) return null;
          const t = b.innerText.trim(); b.click(); return t;
        });
        if (taxLabel) { res.actions = res.actions || []; res.actions.push({ turn, action: 'tax-raise', label: taxLabel }); save(); await wait(400); }
        if (ACTIVE && !taxLabel) { // blokada skarbca bez „Zwiększ podatek”: realne rozwiązanie jednostki (jak gracz), nigdy garnizonów dodanych przez scenariusz
          const blocked = await page.evaluate(() => /rozwiąż jednostki|rozwiaz jednostki/i.test(document.body.innerText) || (window.__dealsLiveDebug ? !window.__dealsLiveDebug.snapshot().canEnd : false));
          if (blocked) {
            const us = await page.evaluate(() => window.__growthAudit.unitsOf(0));
            let cand = us.filter((u) => !String(u.id).startsWith('civtest-0-'));
            if (!cand.length) cand = us.filter((u) => String(u.id).startsWith('civtest-0-')); // ostatecznosc: garnizon scenariusza (zapis w actions)
            const pick = cand.find((u) => !u.civ) || cand[0];
            if (pick) { const okd = await page.evaluate((id) => window.__ledgerRealPathDebug.disband(id, 0), pick.id); res.actions = res.actions || []; res.actions.push({ turn, action: 'disband', unit: pick.id, typeId: pick.typeId, ok: okd }); save(); const c0 = await page.evaluate(() => window.__growthAudit.dump().cities.find((c) => c.ownerId === 0).id); await page.evaluate((cid) => window.__workPoolTestDebug.enqueueBuildings(cid, []), c0); await wait(400); }
            else { res.stalls = res.stalls || []; res.stalls.push({ turn, noDisbandCandidate: true, units: us.length }); }
          }
        }
        await page.keyboard.press('Escape').catch(() => {});
        await page.evaluate(() => {
          // „Zmienię sam” = zamknięcie ważnego powiadomienia BEZ zmiany ustawień gracza (podatek zostaje); patrz stalls w JSON.
          const re = /^(OK|Zamknij|Wróć|Rozumiem|Kontynuuj|Pomiń|Zamknij kartę|Wróć na mapę|Zmienię sam|ZAMKNIJ|Zamknij wszystkie informacyjne)$/i;
          for (const b of [...document.querySelectorAll('button')].filter((x) => x.offsetParent !== null && re.test(x.innerText.trim())).slice(0, 3)) { b.click(); }
        });
        await wait(300);
      }
      turn = r.turn1;
      await rec(turn);
      log(`T${turn} endTurnMs=${Math.round(r.ms)}`);
    }
    res.errors = errors.slice(0, 5);
    res.done = true;
    res.finishedAt = new Date().toISOString();
    save();
    log('DONE', res.perTurn.length, 'snapshots');
  } catch (e) {
    res.error = String((e && e.stack) || e).slice(0, 800);
    save();
    log('ERROR', res.error.slice(0, 300));
  } finally {
    await browser.close().catch(() => {});
  }
}
main().then(() => process.exit(0));

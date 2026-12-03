'use strict';
/**
 * iron-commander-birth-live-measure.cjs — R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2 (runda 1, Operator).
 * POMIAR NARODZIN NA ŻYWEJ GRZE (bez zmian logiki gry): vite build -> Chromium (?playtest=mapa&civTest=1),
 * era Żelaza (3), stolica z Koszarami, Praca 100%, maksymalne zasoby (1 000 000 złota i ludzi).
 * Zakup generała idzie REALNĄ ścieżką UI (panel Armia -> karta generała -> „Rekrutuj”).
 * Po zakupie tury zamykane są realnym endTurn; dla każdej tury zapisujemy: żywi generałowie (isGeneral),
 * kolejkę rekrutacji stolicy, liczbę jednostek gracza i komunikaty konsoli produkcji (narodziny,
 * odłożenie: oblężenie / pełny stos / brak Manpower).
 * Wynik surowy: runs/R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2/live-results.json (checkpoint po każdym wariancie).
 * Uruchomienie z gra/: ONLY=a1,b node tools/iron-commander-birth-live-measure.cjs
 * FRESH=1 zaczyna nowy plik wynikow (pierwszy przebieg); bez FRESH kolejne ONLY dopisuja warianty do tego samego pliku.
 * Zrzuty ekranu: runs/.../shots/<wariant>-*.png (page.screenshot po zakupie i po ostatniej turze).
 * Wymaga zbudowanego bundla w BUILD_DIR (env, domyślnie /tmp/iron-birth-dist).
 */
const fs = require('fs'), path = require('path');
const GRA = path.resolve(__dirname, '..');
const RUN_DIR = path.resolve(GRA, '..', 'dyspozycje', 'autobot', 'runs', 'R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2');
const RESULTS = path.join(RUN_DIR, 'live-results.json');
const BUILD_DIR = process.env.BUILD_DIR || '/tmp/iron-birth-dist';
fs.mkdirSync(RUN_DIR, { recursive: true });
const results = (fs.existsSync(RESULTS) && !process.env.FRESH) ? JSON.parse(fs.readFileSync(RESULTS, 'utf8')) : { base: '108246343613a9e4519b89226d21f4dd3304b286', era: 3, praca: 100, variants: {}, notMeasured: {} };
const SHOTS = path.join(RUN_DIR, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const shot = async (page, name) => { const f = path.join(SHOTS, name + '.png'); await page.screenshot({ path: f }); return path.relative(RUN_DIR, f); };
const save = () => fs.writeFileSync(RESULTS, JSON.stringify(results, null, 2));
const log = (...a) => console.log(...a);
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const want = name => !ONLY.length || ONLY.some(x => name.startsWith(x));
const LOG_RE = /Produkcja|generał|general|oblęż|stos|Manpower|narodz|Wódz|rekrut/i;

(async () => {
  const { chromium } = require(path.join(GRA, 'node_modules', 'playwright'));
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || '/opt/pw-browsers/chromium',
    args: ['--no-sandbox', '--headless=new', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const profileOpen = async () => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.errs = []; page.logs = [];
    page.on('pageerror', e => page.errs.push(e.message));
    page.on('console', m => { const t = m.text(); if (LOG_RE.test(t)) page.logs.push(t.slice(0, 220)); });
    await page.goto('file://' + BUILD_DIR + '/index.html?playtest=mapa&civTest=1', { waitUntil: 'load', timeout: 120000 });
    await page.waitForFunction(() => window.__eraTestDebug && window.__eraTestDebug.getWorldState().citiesLen > 0
      && window.__empireRecruitTestDebug && window.__civTest && window.__frozenTestDebug && window.__buildRequestTestDebug,
    null, { timeout: 180000 });
    await page.waitForTimeout(1500);
    return page;
  };
  const D = (page, fn, ...a) => page.evaluate(([f, x]) => window.__empireRecruitTestDebug[f](...x), [fn, a]);
  const C = (page, fn, ...a) => page.evaluate(([f, x]) => window.__civTest[f](...x), [fn, a]);
  const F = (page, fn, ...a) => page.evaluate(([f, x]) => window.__frozenTestDebug[f](...x), [fn, a]);

  async function setup(page, o) {
    await page.evaluate(() => { const v = document.getElementById('__victory_screen__'); if (v) v.remove(); });
    // Mapa playtest kończy grę zwycięstwem moc/dominacja w pierwszym EOT (playtest-artefakt, nie reguła
    // biegu): hak testowy __truceTestDebug.suppressVictoryForTest wyłącza TYLKO ten warunek; logika tur bez zmian.
    const sup = await page.evaluate(() => { if (window.__truceTestDebug && window.__truceTestDebug.suppressVictoryForTest) { window.__truceTestDebug.suppressVictoryForTest(); return true; } return false; });
    results.victorySuppressed = sup;
    await page.evaluate(() => window.__buildRequestTestDebug.setPlayerEra(3));
    await C(page, 'unlockAllTech');
    await C(page, 'setPraca', 100);
    await D(page, 'setResources', 1000000, 1000000);
    const capital = (await D(page, 'playerCityIds'))[0];
    await C(page, 'adminSetup', capital, ['koszary'], 1000000, null, null);
    await D(page, 'clearQueues');
    if (o.stack) {
      const p = await D(page, 'cityPos', capital);
      await F(page, 'spawn', p.q, p.r, o.stack, {});
    }
    if (o.generals) {
      for (let i = 0; i < o.generals; i++) await D(page, 'ensureAndSelectGeneral', i);
    } else {
      await D(page, 'ensureAndSelectGeneral', 0);
    }
    return capital;
  }

  // Zakup REALNĄ ścieżką UI; zwraca czy kolejka wzrosła.
  async function buyUi(page, capital, label) {
    await page.evaluate(() => window.__empireRecruitTestDebug.openArmyRecruitSection());
    await page.waitForSelector('#civ-empire-recruit-panel', { timeout: 10000 });
    await page.waitForTimeout(300);
    const info = await page.evaluate(() => {
      const pool = [...document.querySelectorAll('[data-general-recruitment-card] .unit-recruit-pool')].find(e => /w kolejce/.test(e.textContent));
      if (!pool) return { summary: null };
      const row = pool.nextElementSibling;
      const btn = row ? row.querySelector('.unit-recruit-submit') : null;
      return { summary: pool.textContent, btnFound: !!btn, btnDisabled: btn ? btn.disabled : null };
    });
    const before = { queued: (await D(page, 'queue', capital)).length, alive: (await D(page, 'generalInfo')).length };
    if (info.btnFound && !info.btnDisabled) {
      await page.evaluate(() => {
        const pool = [...document.querySelectorAll('[data-general-recruitment-card] .unit-recruit-pool')].find(e => /w kolejce/.test(e.textContent));
        pool.nextElementSibling.querySelector('.unit-recruit-submit').click();
      });
      await page.waitForTimeout(400);
    }
    const after = { queued: (await D(page, 'queue', capital)).length };
    const shotFile = await shot(page, `zakup-${label.replace(/[^a-z0-9]+/gi, '-').slice(0, 40)}-${after.queued}`).catch(() => null);
    const toastEl = await page.evaluate(() => { const el = document.getElementById('civ-hint-toast'); return el ? el.innerText.trim() : null; });
    await page.evaluate(() => window.__empireRecruitTestDebug.closeArmyRecruitSection());
    return { label, summary: info.summary, btnFound: info.btnFound, btnDisabled: info.btnDisabled, before, after, accepted: after.queued > before.queued, toast: toastEl, shot: shotFile };
  }

  async function snap(page, capital, label) {
    const st = await page.evaluate(() => window.__civTest.state());
    const turn = st.turn;
    const gens = await D(page, 'generalInfo');
    const q = await D(page, 'queue', capital);
    const units = st.units;
    const logs = page.logs.splice(0);
    const p = await D(page, 'cityPos', capital);
    const onCap = await page.evaluate(([q, r]) => window.__frozenTestDebug.unitsAt(q, r).length, [p.q, p.r]);
    return { label, turn, aliveGenerals: gens.length, generalIds: gens.map(g => g.id), queuedInCapital: q.length, totalUnits: units, unitsOnCapitalHex: onCap, logs };
  }

  // Jedna tura realnym endTurn; zwraca false gdy tura nie ruszyła (np. ekran bitwy blokuje).
  // Zdejmuje blokady końca tury (ekran odłożonej bitwy AI, podsumowanie) REALNYMI hakami testowymi bitew.
  async function clearBattles(page) {
    const out = [];
    for (let i = 0; i < 6; i++) {
      // Panel łączenia armii (blokada końca tury) — zamykamy realnym przyciskiem „Zostaw osobno”.
      const merge = await page.evaluate(() => { const b = document.querySelector('.civ-amp-btn[data-act="sep"]'); if (b) { b.click(); return true; } return false; });
      if (merge) { out.push({ mergePanelClosed: true }); await page.waitForTimeout(300); }
      const bs = await page.evaluate(() => window.__aiTradeWiringTestDebug.battleState());
      if (!merge && !bs.preBattleOpen && !bs.pendingAuto && !bs.sceneOpen && !bs.summaryOpen) break;
      out.push(bs);
      if (bs.summaryOpen) await page.evaluate(() => window.__aiTradeWiringTestDebug.closeBattleSummary());
      else if (bs.preBattleOpen) await page.evaluate(() => { const b = document.querySelector('.pb-btn[data-act="auto"]'); if (b) b.click(); });
      else if (bs.pendingAuto) await page.evaluate(() => window.__aiTradeWiringTestDebug.flushBattles());
      await page.waitForTimeout(400);
    }
    return out;
  }
  async function turn(page) {
    const cleared = await clearBattles(page);
    const t0 = (await page.evaluate(() => window.__civTest.state())).turn;
    await page.evaluate(() => window.__eraTestDebug.endTurn());
    await page.waitForTimeout(500);
    const t1 = (await page.evaluate(() => window.__civTest.state())).turn;
    return { advanced: t1 > t0, turnBefore: t0, turnAfter: t1, clearedBattles: cleared.length, clearedStates: cleared.slice(0, 2) };
  }

  async function runTurns(page, capital, n, tag, rec) {
    for (let i = 0; i < n; i++) {
      const tr = await turn(page);
      const s = await snap(page, capital, `${tag} tura+${i + 1}`);
      s.advanced = tr.advanced;
      s.clearedBattles = tr.clearedBattles;
      s.clearedStates = tr.clearedStates;
      if (!tr.advanced) {
        s.blockedState = await page.evaluate(() => window.__aiTradeWiringTestDebug.battleState());
        s.blockedToast = await page.evaluate(() => { const el = document.getElementById('civ-hint-toast'); return el ? el.innerText.trim() : null; });
      }
      rec.push(s);
      if (!tr.advanced) break;
    }
  }

  async function variant(name, o, fn) {
    if (!want(name)) return;
    const page = await profileOpen();
    try {
      const res = { steps: [], errs: null, turnStart: (await page.evaluate(() => window.__civTest.state())).turn };
      const capital = await setup(page, o);
      res.startSnap = await snap(page, capital, 'start');
      if (fn) await fn(page, capital, res);
      res.errs = page.errs.slice();
      results.variants[name] = res;
      save();
      log('VARIANT', name, 'done');
    } catch (e) {
      results.variants[name] = { fatal: String(e && e.message || e).slice(0, 400) };
      save();
      log('VARIANT', name, 'FATAL', String(e && e.message || e).slice(0, 200));
    } finally { await page.close(); }
  }

  try {
    // a1: stos 30 PRZED zakupem (30 jednostek na heksie stolicy; NIE jest to pełny stos — limit = 500), żywy 1.
    await variant('a1-stos-30-przed-zakupem', { stack: 30 }, async (page, cap, res) => {
      res.steps.push(await buyUi(page, cap, 'zakup #2 przy stosie 30'));
      await runTurns(page, cap, 6, 'a1', res.steps);
    });

    // a3: PEŁNY stos 500 (limit armyStackLimit = BATTLE_MAX_PER_SIDE = 500) na heksie stolicy PRZED zakupem.
    // Dodawanie realnym hakiem addUnit (zwykłe jednostki, isGeneral=false) aż unitsAt = 500.
    await variant('a3-stos-500-przed-zakupem', {}, async (page, cap, res) => {
      const p = await D(page, 'cityPos', cap);
      const me = (await page.evaluate(() => window.__civTest.state())).me;
      let added = 0;
      for (let i = 0; i < 600; i++) {
        const n = await page.evaluate(([q, r]) => window.__frozenTestDebug.unitsAt(q, r).length, [p.q, p.r]);
        if (n >= 500) break;
        if (await C(page, 'addUnit', me, p.q, p.r, false, 'Hastati')) added++;
      }
      res.stackAdded = added;
      res.stackOnCapitalBeforeBuy = await page.evaluate(([q, r]) => window.__frozenTestDebug.unitsAt(q, r).length, [p.q, p.r]);
      res.steps.push(await buyUi(page, cap, 'zakup #2 przy pełnym stosie 500'));
      await runTurns(page, cap, 4, 'a3', res.steps);
      res.finalShot = await shot(page, 'a3-po-turach').catch(() => null);
    });

    // a2: zakup PRZED zapełnieniem stosu; stos 30 pojawia się po zakupie (blokada w chwili narodzin).
    await variant('a2-pelny-stos-po-zakupie', {}, async (page, cap, res) => {
      res.steps.push(await buyUi(page, cap, 'zakup #2 przed stosem'));
      // Stos 30 jednostek zwykłych (isGeneral=false) realnym hakiem addUnit z typem; hak frozen-spawn
      // kopiowałby isGeneral z wodza (artefakt, patrz raport). Liczba udanych dodań zapisana w wyniku.
      const p = await D(page, 'cityPos', cap);
      const me = (await page.evaluate(() => window.__civTest.state())).me;
      let added = 0;
      for (let i = 0; i < 30; i++) { const id = await C(page, 'addUnit', me, p.q, p.r, false, 'Hastati'); if (id) added++; }
      res.stackAdded = added;
      await runTurns(page, cap, 6, 'a2', res.steps);
    });

    // a4: zakup PRZED zapełnieniem stosu; potem stos 500 na heksie stolicy (limit bitwy); tury.
    // Bramka narodzin recStackFree<=0 (main.ts ~l. 45817-45824) ma być tu realnie wywołana.
    await variant('a4-stos-500-po-zakupie', {}, async (page, cap, res) => {
      res.steps.push(await buyUi(page, cap, 'zakup #2 przed stosem 500'));
      const p = await D(page, 'cityPos', cap);
      const me = (await page.evaluate(() => window.__civTest.state())).me;
      let added = 0;
      for (let i = 0; i < 600; i++) {
        const n = await page.evaluate(([q, r]) => window.__frozenTestDebug.unitsAt(q, r).length, [p.q, p.r]);
        if (n >= 500) break;
        if (await C(page, 'addUnit', me, p.q, p.r, false, 'Hastati')) added++;
      }
      res.stackAdded = added;
      res.stackOnCapitalBeforeTurns = await page.evaluate(([q, r]) => window.__frozenTestDebug.unitsAt(q, r).length, [p.q, p.r]);
      await runTurns(page, cap, 4, 'a4', res.steps);
      res.finalShot = await shot(page, 'a4-po-turach').catch(() => null);
    });

    // b2: stolica oblężona PRZED zakupem (realna bramka UI).
    await variant('b2-oblezenie-przed-zakupem', {}, async (page, cap, res) => {
      await F(page, 'setCityBesieged', cap, true);
      res.steps.push(await buyUi(page, cap, 'zakup w oblężonej stolicy'));
    });

    // d1: zakup, zapis, dalsze tury, wczytanie w trakcie kolejki, tury po wczytaniu.
    await variant('d1-zapis-wczytanie-w-kolejce', {}, async (page, cap, res) => {
      res.steps.push(await buyUi(page, cap, 'zakup #2 przed zapisem'));
      res.saved = await page.evaluate(() => window.__empireRecruitTestDebug.quickSave('birth-live-slot'));
      await runTurns(page, cap, 1, 'd1-przed-wczytaniem', res.steps);
      await page.evaluate(() => window.__empireRecruitTestDebug.loadSlot('birth-live-slot'));
      await page.waitForTimeout(1500);
      res.steps.push(await snap(page, cap, 'po wczytaniu'));
      await runTurns(page, cap, 5, 'd1-po-wczytaniu', res.steps);
    });

    // e1: 1 żywy + 2 zamówione naraz (limit 3 = żywi + kolejka); tury; czy oba rodzą się jako generałowie.
    await variant('e1-dwa-naraz-1-zywy', {}, async (page, cap, res) => {
      res.steps.push(await buyUi(page, cap, 'zakup #2 (żywi 1, kolejka 0)'));
      res.steps.push(await buyUi(page, cap, 'zakup #3 (żywi 1, kolejka 1)'));
      res.steps.push(await buyUi(page, cap, 'zakup #4 (żywi 1, kolejka 2) — oczekiwany odmowa'));
      await runTurns(page, cap, 6, 'e1', res.steps);
    });

    // g1: 2 żywych + 1 zamówiony (limit 3), potem próba 4. (oczekiwana odmowa).
    await variant('g1-2-zywych-1-zamowiony', { generals: 2 }, async (page, cap, res) => {
      res.steps.push(await buyUi(page, cap, 'zakup #3 (żywi 2, kolejka 0)'));
      res.steps.push(await buyUi(page, cap, 'zakup #4 (żywi 2, kolejka 1) — oczekiwana odmowa'));
      await runTurns(page, cap, 5, 'g1', res.steps);
    });

    // f1: zabity 1. generał, potem zamówienie kolejnego (żywi 0, kolejka 0 -> 1 -> 2).
    await variant('f1-zabity-1-zamowiony-kolejny', {}, async (page, cap, res) => {
      const gid = (await D(page, 'generalInfo'))[0]?.id ?? null;
      res.killedId = gid;
      if (gid) await D(page, 'killGeneral', gid);
      res.aliveAfterKill = (await D(page, 'generalInfo')).length;
      res.steps.push(await buyUi(page, cap, 'zakup po zabiciu (żywi 0, kolejka 0)'));
      res.steps.push(await buyUi(page, cap, 'zakup #2 po zabiciu (żywi 0, kolejka 1)'));
      await runTurns(page, cap, 6, 'f1', res.steps);
    });

    results.notMeasured = {
      'c1-generał-zamówiony-w-innym-mieście': 'NIE_ZMIERZONO (kod): attemptGeneralPurchase (gra/src/game/generals.ts l. 87-93) przyjmuje tylko request.cityId === request.capitalCityId; zakup generała poza stolicą nie istnieje w grze.',
      'b1-oblezenie-po-zakupie': 'NIE_ZMIERZONO: hak setCityBesieged zdejmowany przez gre po turze (bez realnego oblegajacego); wariant usuniety z harnessu w rundzie 2.',
      'poziomy-trudnosci-i-kosztow': 'NIE_ZMIERZONO: poziom trudności i koszty jednostek ustawiane w kreatorze nowej gry; playtest=mapa startuje na Normalnym, brak hooka w biegu.',
    };
    save();
  } finally {
    await browser.close();
  }
  log('DONE', RESULTS);
})().catch(e => { results.fatal = String(e && e.stack || e).slice(0, 800); save(); console.error(e); process.exit(1); });

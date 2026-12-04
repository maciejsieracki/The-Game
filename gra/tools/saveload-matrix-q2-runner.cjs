'use strict';
/**
 * saveload-matrix-q2-runner.cjs -- R-WEB-SAVELOAD-MATRIX-Q2 (runda 1, Operator).
 * Wznawialny runner macierzy zapisu/wczytania na ŻYWYM buildzie (realny Chromium, bundle z vite do /tmp).
 * ZERO zmian w gra/src: korzysta wyłącznie z haków ?civTest=1 już istniejących w main
 * (__settingsLive, __eraTestDebug, __cityStateStartUnitsTestDebug, __truceTestDebug, __rebelProtectionTestDebug).
 *
 * Komórka = { civ, seed, T, pace }. Dla komórki liczone są DWA przebiegi:
 *   control: start -> tura T (bez zapisu) -> reseed RNG -> N tur kontroli
 *   save:    start -> tura T -> saveRoundTrip (realny persistSaveToSlot + loadGameFromSlot) -> reseed RNG -> N tur
 * Porównanie tura po turze: miasta (id/właściciel/położenie), jednostki, skarb każdego właściciela,
 * zapas żywności każdego właściciela (ownerFoodReserveLive). Pola niedostępne w istniejących hakach = NIE_ZMIERZONO.
 *
 * Użycie: node saveload-matrix-q2-runner.cjs <outDir> [budgetSec]
 * Checkpoint: każdy przebieg (control/save) zapisywany do <outDir>/<cellId>-<run>.json; kolejne wywołanie
 * wznawia od pierwszego brakującego przebiegu. Start nowego przebiegu tylko gdy zostało budżetu (bezpieczne < 590 s).
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');

const DIST = process.env.SAVESTATE_DIST || '/tmp/sq2-dist';
const ORIGIN = 'http://measure.local';
const N_AFTER = Number(process.env.MATRIX_NAFTER || 6);
const OUT_DIR = process.argv[2];
const BUDGET_MS = Number(process.argv[3] || 420) * 1000;
const T_START = Date.now();
if (!OUT_DIR) { console.error('usage: node saveload-matrix-q2-runner.cjs <outDir> [budgetSec]'); process.exit(2); }
fs.mkdirSync(OUT_DIR, { recursive: true });

// Plan 24 komórek (patrz runs/R-WEB-SAVELOAD-MATRIX-Q2/10-operator-claude.md, sekcja PLAN).
const CELLS = [];
for (const civ of ['rzymianie', 'egipt', 'grecy']) for (const seed of [4242, 1]) for (const T of [3, 10, 25]) {
  CELLS.push({ civ, seed, T, pace: 'wysoki' });
}
CELLS.push({ civ: 'rzymianie', seed: 4242, T: 10, pace: 'wolny' });
CELLS.push({ civ: 'rzymianie', seed: 4242, T: 10, pace: 'wysoki' });
CELLS.push({ civ: 'egipt', seed: 1, T: 10, pace: 'wolny' });
CELLS.push({ civ: 'egipt', seed: 1, T: 10, pace: 'wysoki' });
CELLS.push({ civ: 'grecy', seed: 4242, T: 3, pace: 'wolny' });
CELLS.push({ civ: 'grecy', seed: 4242, T: 3, pace: 'wysoki' });

if (process.env.MATRIX_CELLS) {
  // MATRIX_CELLS="civ:seed:T:pace,..." zastepuje domyslny plan (diagnoza K1/K2, runda 3)
  CELLS.length = 0;
  for (const tok of process.env.MATRIX_CELLS.split(',')) { const [civ, seed, T, pace] = tok.split(':'); CELLS.push({ civ, seed: Number(seed), T: Number(T), pace: pace || 'wysoki' }); }
}
const cellId = (c) => `${c.civ}-s${c.seed}-T${c.T}-w${c.pace}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const MAX_PARAMS = (c) => ({
  civId: c.civ, civName: ({ rzymianie: 'Rzymianie', egipt: 'Egipt', grecy: 'Grecy' })[c.civ], epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Standardowy', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed: c.seed,
  mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka', mapDetailQualityLabel: 'Wysoka',
  renderQuality: 'high', mapDetailQuality: 'high', civTypesCount: 14, cityStatesCount: 2,
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Dużo', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  advanced: {
    barbariansLevel: 'trudny', battleAlwaysManual: false, victoryMode: 'moc_i_dominacja', buildingCostPace: process.env.MATRIX_BCP || 'wysoki',
    kosztJednostekPace: 'wysoki', wzrostLudnosciPace: c.pace, ruchSwiataPace: 'krotki', landFractionPercent: 30,
    landFractionCustom: false, cityStateDifficultyOverride: 'normal', cityLimitBase: 10,
    diplomacyWarLevel: 'trudna', kulturaReligiaLevel: 'trudny', kulturaReligiaLevelAI: 'trudny',
  },
  villageRewardsEnabled: true,
});

const SEED_SCRIPT = (s0) => {
  window.__measureReseed = (s) => {
    let st = s | 0;
    Math.random = function () {
      st = (st + 0x6d2b79f5) | 0; let t = Math.imul(st ^ (st >>> 15), 1 | st);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  window.__measureReseed(s0);
};

async function pollUntil(page, label, fn, timeoutMs) {
  const end = Date.now() + timeoutMs; let last = null;
  while (Date.now() < end) { last = await page.evaluate(fn); if (last && last.ready) return last; await wait(400); }
  throw new Error('pollUntil(' + label + ') timeout ' + JSON.stringify(last).slice(0, 300));
}

async function openGame(browser, c) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('[pageerror] ' + String(e).slice(0, 300)));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  await page.addInitScript(SEED_SCRIPT, (0x9e3779b9 ^ c.seed) | 0);
  await page.route(ORIGIN + '/**', (route) => {
    const u = new URL(route.request().url());
    const rel = u.pathname === '/' ? 'index.html' : u.pathname.replace(/^\//, '');
    const abs = path.join(DIST, rel);
    if (!abs.startsWith(DIST) || !fs.existsSync(abs)) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ path: abs });
  });
  await page.goto(ORIGIN + '/index.html?civTest=1', { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => !!window.__settingsLive && !!window.__eraTestDebug && !!window.__civTest
    && !!window.__cityStateStartUnitsTestDebug && !!window.__truceTestDebug && !!window.__rebelProtectionTestDebug, undefined, { timeout: 180000 });
  await page.waitForSelector('.civ-menu', { timeout: 180000 });
  await page.evaluate((p) => window.__settingsLive.startNewGame(p), MAX_PARAMS(c));
  await pollUntil(page, 'awaitingFirstPlayerCity', () => {
    const dbg = window.__cityStateStartUnitsTestDebug;
    const overlay = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
    const st = dbg.dumpState();
    return { ready: !overlay && st.awaitingFirstPlayerCity === true && st.playerStartHex !== null };
  }, 900000);
  const founded = await page.evaluate(() => window.__cityStateStartUnitsTestDebug.foundPlayerStartCity());
  if (!founded) throw new Error('foundPlayerStartCity()=false');
  await pollUntil(page, 'capital', () => {
    const st = window.__cityStateStartUnitsTestDebug.dumpState();
    return { ready: st.awaitingFirstPlayerCity === false && st.cities.some((c2) => c2.ownerId === 0) };
  }, 60000);
  await page.evaluate(() => window.__rebelProtectionTestDebug.disableVictoryCheckForTest());
  await wait(400);
  const settings = await page.evaluate(() => window.__settingsLive.getSettings());
  return { context, page, errors, settings };
}

async function dismissBlockers(page, att) {
  return page.evaluate((a) => {
    const pick = (re) => [...document.querySelectorAll('button')].filter((x) => x.offsetParent !== null && re.test(x.innerText.trim()));
    if (/Odkryłeś nową cywilizację/.test(document.body.innerText || '')) { const z0 = pick(/^ZAMKNIJ$/); if (z0.length) { z0[0].click(); return 'discovery-zamknij'; } }
    const opts = [['tax', /^Zwiększ podatek do 50%$/], ['own', /^Zmienię sam$/], ['wykonaj', /^WYKONAJ/], ['otworz', /^OTWÓRZ/], ['zamknij', /^ZAMKNIJ$/]];
    for (let k = 0; k < opts.length; k++) {
      const [name, re] = opts[(a + k) % opts.length]; const b = pick(re);
      if (b.length) { b[0].click(); return name; }
    }
    const ok = pick(/^(OK|Zamknij|Wróć|Rozumiem|Kontynuuj|Pomiń|Zamknij kartę|Wróć na mapę|Zamknij wszystkie informacyjne)$/i).slice(0, 3);
    ok.forEach((b) => b.click()); return 'ok' + ok.length;
  }, att);
}

async function endTurnOnce(page) {
  let att = 0;
  for (;;) {
    const r = await page.evaluate((topup) => new Promise((resolve) => {
      const dbg = window.__eraTestDebug; const diag = window.__truceTestDebug;
      const turn0 = dbg.getWorldState().turn; const t0 = performance.now();
      // Harness (K2, runda 3): runner nie prowadzi ekonomii gracza; regula gry "prognoza skarbca < 0 blokuje koniec tury"
      // zatrzymuje partie w t17-20. Gdy MATRIX_TOPUP=1: skarbiec gracza (owner 0) doladowany do 300, JEDNAKOWO w kontroli i zapisie.
      if (topup) { try { const g = window.__settingsLive.ownerTreasuryLive(0); if (g < topup) window.__ledgerRealPathDebug.setTreasury(0, topup); } catch (e) { /* */ }
        try { const z = window.__settingsLive.ownerFoodReserveLive(0); if (z < topup) window.__hudGrossNetTestDebug.setFoodReserve(topup); } catch (e) { /* */ } }
      dbg.endTurn(); let saw = dbg.isEndTurnInProgress(); let aw = false;
      const tick = () => {
        try { aw = diag.wearDiagForTest(0, 1).awaiting === true; } catch (e) { /* */ }
        if (aw) { resolve({ status: 'await', turn0, turn1: dbg.getWorldState().turn }); return; }
        const ip = dbg.isEndTurnInProgress(); if (ip) saw = true;
        if (!ip && (saw || performance.now() - t0 > 2000)) { resolve({ status: 'done', turn0, turn1: dbg.getWorldState().turn }); return; }
        if (performance.now() - t0 > 400000) { resolve({ status: 'timeout', turn0, turn1: dbg.getWorldState().turn }); return; }
        setTimeout(tick, 2);
      };
      setTimeout(tick, 0);
    }), Number(process.env.MATRIX_TOPUP || 0));
    if (r.status === 'await') {
      // Okno przedbitewne (w bazie nie powinno się trafić bez wojny): rozstrzygnij przyciskiem Auto.
      for (let i = 0; i < 40; i++) {
        const clicked = await page.evaluate(() => { const b = document.querySelector('.pb-btn[data-act="auto"]'); if (b && b.getClientRects().length > 0) { b.click(); return true; } return false; });
        await wait(clicked ? 1200 : 500);
        const st = await page.evaluate(() => ({ ip: window.__eraTestDebug.isEndTurnInProgress(), aw: window.__truceTestDebug.wearDiagForTest(0, 1).awaiting }));
        if (!st.ip && !st.aw) break;
        if (!clicked) await dismissBlockers(page, i);
      }
      const turn = await page.evaluate(() => window.__eraTestDebug.getWorldState().turn);
      if (turn > r.turn0) return { turn0: r.turn0, turn1: turn, awaited: true };
      continue;
    }
    if (r.turn1 > r.turn0) return { ...r, awaited: false };
    if (++att > 40) throw new Error('tura nie przechodzi: ' + JSON.stringify(r));
    await page.keyboard.press('Escape').catch(() => {});
    await dismissBlockers(page, att);
    await wait(350);
  }
}

// Snapshot pól macierzy: miasta, jednostki, skarb i zapas żywności każdego właściciela.
// MATRIX_AIDIAG=1: do zrzutu dopisywany stan map AI (window.__aiStateDiagTest.dump, diagnoza AISAVEDIV).
const snap = async (page) => {
  const s = await snapBase(page);
  if (process.env.MATRIX_AIDIAG === '1') s.aidiag = await page.evaluate(() => window.__aiStateDiagTest.dump());
  if (process.env.MATRIX_SETTINGS === '1') s.settingsDiv = await page.evaluate(() => window.__aiDivSettings.get());
  if (process.env.MATRIX_TRACE === '1') { s.trace = await page.evaluate(() => { const r = window.__aiDivSettings.trace(); window.__aiDivTrace = []; return r; }); s.simplified = await page.evaluate(() => window.__aiDivSettings.simplified()); }
  if (process.env.MATRIX_TENURE === '1') s.tenure = await page.evaluate(() => window.__neighborTenureDiag.dump());
  if (process.env.MATRIX_DIPLO === '1') s.diplo = await page.evaluate(() => { const h = window.__neighborTenureDiag; return { rel: h.relations(), deals: h.deals(), trade: h.trade(), meta: h.pairMeta() }; });
  if (process.env.MATRIX_ZERO === '1') s.zeroSnap = await page.evaluate(() => window.__aiDivSettings.zeroSnap());
  if (process.env.MATRIX_GATE === '1') s.gate = await page.evaluate(() => window.__aiDivSettings.gate());
  if (process.env.MATRIX_TRADEDUMP === '1') s.tradeDump = await page.evaluate(() => window.__aiDivSettings.tradeRoutesDump());
  return s;
};
const snapBase = (page) => page.evaluate(() => {
  const st = window.__cityStateStartUnitsTestDebug.dumpState();
  const owners = [...new Set(st.cities.map((c) => c.ownerId).concat(st.units.map((u) => u.ownerId)))].sort((a, b) => a - b);
  const treasury = {}; const food = {};
  for (const o of owners) {
    try { treasury[o] = Math.round(window.__settingsLive.ownerTreasuryLive(o) * 100) / 100; } catch (e) { treasury[o] = null; }
    try { food[o] = Math.round(window.__settingsLive.ownerFoodReserveLive(o) * 100) / 100; } catch (e) { food[o] = null; }
  }
  return { turn: st.turn, cities: st.cities, units: st.units, treasury, food, owners, awaiting: window.__truceTestDebug.wearDiagForTest(0, 1).awaiting, endTurnInProgress: window.__eraTestDebug.isEndTurnInProgress() };
});

async function blockDiag(page) {
  return page.evaluate(() => {
    const vis = (el) => el.offsetParent !== null || el.getClientRects().length > 0;
    const buttons = [...document.querySelectorAll('button')].filter(vis).map((b) => b.innerText.trim().slice(0, 40)).filter(Boolean).slice(0, 25);
    const dbg = window.__eraTestDebug;
    let aw = null; try { aw = window.__truceTestDebug.wearDiagForTest(0, 1); } catch (e) { /* */ }
    const st = window.__cityStateStartUnitsTestDebug.dumpState();
    const msgs = [...document.querySelectorAll('.toast, .hint, [class*=toast], [class*=hint], [class*=modal], [class*=overlay], [class*=dialog]')].filter(vis).map((e) => (e.className + ': ' + (e.innerText || '').slice(0, 160)));
    return { turn: st.turn, endTurnInProgress: dbg.isEndTurnInProgress(), wearDiag: aw, awaitingFirstPlayerCity: st.awaitingFirstPlayerCity, buttons, msgs: msgs.slice(0, 12),
      ownCities: st.cities.filter((c) => c.ownerId === 0).length, ownUnits: st.units.filter((u) => u.ownerId === 0).length,
      bodyHead: (document.body.innerText || '').slice(0, 600) };
  });
}

async function runOne(browser, c, withSave, onTurn) {
  const g = await openGame(browser, c);
  const perTurn = {}; let saveInfo = null; let pre = null; let post = null; let diag = null; const consoleErrs = [];
  const consoleSave = [];
  g.page.on('console', (m) => { const t = m.text(); if (/zapis|save|SAVE|blok|block/i.test(t) && !/triggerPlayerEndTurn/.test(t) && consoleSave.length < 40) consoleSave.push(t.slice(0, 220)); if (m.type() === 'error' || m.type() === 'warning') consoleErrs.push(t.slice(0, 200)); });
  try {
    let s = await snap(g.page);
    perTurn.world0 = s;
    try {
      while (s.turn < c.T) { await endTurnOnce(g.page); s = await snap(g.page); }
      pre = s;
      if (withSave) {
        const rt = await g.page.evaluate(() => window.__settingsLive.saveRoundTrip());
        saveInfo = { saved: rt.saved, turnAtSave: s.turn };
        // MATRIX_MUTATE_DIFF=1 (DIAG r3, mutacja M9): po wczytaniu przywroc trudnosc sprzed zapisu (hook tylko w kopii diagnostycznej).
        // MATRIX_MUTATE_ZERO=1 (DIAG r3, mutacja M10): po wczytaniu odtworz liczniki zerowego zaufania sprzed zapisu (nie sa w SaveGame).
        if (process.env.MATRIX_MUTATE_ZERO === '1' && pre.zeroSnap) await g.page.evaluate((m) => window.__aiDivSettings.zeroRestore(m), pre.zeroSnap);
        // MATRIX_MUTATE_TENURE=1 (DIAG r2, mutacja licznika sasiedztwa): po wczytaniu odtworz licznik sprzed zapisu (patch diagnostyczny w kopii).
        if (process.env.MATRIX_MUTATE_TENURE === '1' && pre.tenure) await g.page.evaluate((e) => window.__neighborTenureDiag.restore(e), pre.tenure);
        if (process.env.MATRIX_MUTATE_DIFF === '1' && pre.settingsDiv) await g.page.evaluate((d) => window.__aiDivSettings.setDifficulty(d), pre.settingsDiv.menuDifficulty);
        post = await snap(g.page);
      } else { post = await snap(g.page); }
      await g.page.evaluate((sd) => window.__measureReseed(sd), (c.seed * 7919 + c.T) | 0);
      s = await snap(g.page);
      perTurn[s.turn] = s; if (onTurn) onTurn(perTurn);
      for (let i = 0; i < N_AFTER; i++) {
        await endTurnOnce(g.page); s = await snap(g.page); perTurn[s.turn] = s; if (onTurn) onTurn(perTurn);
      }
    } catch (e) {
      diag = await blockDiag(g.page).catch((x) => ({ diagError: String(x).slice(0, 200) }));
      diag.error = String((e && e.message) || e).slice(0, 300); diag.consoleErrs = consoleErrs.slice(-15);
      try { await g.page.screenshot({ path: path.join(OUT_DIR, `diag-${cellId(c)}-${withSave ? 'save' : 'control'}-${s.turn}.png`) }); } catch (x) { /* */ }
    }
    return { perTurn, pre, post, saveInfo, diag, settings: g.settings, errors: g.errors.slice(0, 10), consoleErrs: consoleErrs.slice(0, 15), consoleSave };
  } finally { await g.context.close(); }
}

const cmpFields = (a, b) => {
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const diffs = [];
  if (!same(a.cities.map((c) => [c.id, c.ownerId, c.q, c.r]), b.cities.map((c) => [c.id, c.ownerId, c.q, c.r]))) diffs.push('miasta');
  if (!same(a.units, b.units)) diffs.push('jednostki');
  if (!same(a.treasury, b.treasury)) diffs.push('skarb');
  if (!same(a.food, b.food)) diffs.push('zapas-zywnosci');
  return diffs;
};

async function main() {
  // SIGTERM (zabicie przez limit wywolania): BEZ zapisu checkpointu bledu; niepelny przebieg zostaje w <plik>.partial.
  process.on('SIGTERM', () => { log('SIGTERM: przerwano, checkpoint nie zapisany'); process.exit(143); });
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath() || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    // Opcje diagnostyczne (domyslnie wylaczone): MATRIX_CELL=<id> ogranicza do jednej komorki,
    // MATRIX_RUNS=control2 uruchamia tylko powtorzona kontrole (test determinizmu kontroli kontrola-kontrola).
    const onlyCell = process.env.MATRIX_CELL || null;
    const runsList = process.env.MATRIX_RUNS ? process.env.MATRIX_RUNS.split(',') : ['control', 'save'];
    for (const c of CELLS) {
      const id = cellId(c);
      if (onlyCell && id !== onlyCell) continue;
      for (const run of runsList) {
        const file = path.join(OUT_DIR, `${id}-${run}.json`);
        if (fs.existsSync(file)) continue;
        if (Date.now() - T_START > BUDGET_MS) { log('budzet wyczerpany, wznow kolejnym wywolaniem'); return; }
        log('START', id, run);
        let res;
        try {
          res = await runOne(browser, c, run.startsWith('save'), (pt) => fs.writeFileSync(file + '.partial', JSON.stringify({ cell: c, run, partial: true, perTurn: pt })));
        } catch (e) {
          // Przebieg zakonczony bledem (np. tura nie przechodzi) = NIE_ZMIERZONO z powodem; zapisane jako checkpoint.
          res = { perTurn: {}, saveInfo: null, errors: [], error: String((e && e.message) || e).slice(0, 400) };
          log('BLAD-PRZEBIEGU', id, run, res.error);
        }
        if (!res.error && res.diag) res.error = 'przebieg przerwany: ' + res.diag.error;
        fs.writeFileSync(file, JSON.stringify({ cell: c, run, ...res }, null, 1));
        log('DONE', id, run, 'tury=' + Object.keys(res.perTurn).join(','));
      }
    }
    log('ALL CELLS DONE');
  } finally { await browser.close(); }
}

// Zestawienie wyników komórek (uruchamiane przez: node ... <outDir> summary).
function summary() {
  const rows = [];
  for (const c of CELLS) {
    const id = cellId(c);
    const fc = path.join(OUT_DIR, `${id}-control.json`); const fs2 = path.join(OUT_DIR, `${id}-save.json`);
    if (!fs.existsSync(fc) || !fs.existsSync(fs2)) { rows.push({ id, wynik: 'BRAK' }); continue; }
    const A = JSON.parse(fs.readFileSync(fc, 'utf8')); const B = JSON.parse(fs.readFileSync(fs2, 'utf8'));
    const turns = Object.keys(A.perTurn).filter((k) => /^\d+$/.test(k) && B.perTurn[k]).map(Number);
    const diffs = {}; let firstDiff = null;
    for (const t of turns) {
      const d = cmpFields(A.perTurn[t], B.perTurn[t]);
      if (d.length) { diffs[t] = d; if (firstDiff === null) firstDiff = t; }
    }
    rows.push({ id, tury: turns.length, zgodne: firstDiff === null, roznice: diffs, pierwszaRoznica: firstDiff,
      errorsControl: A.errors, errorsSave: B.errors, saved: B.saveInfo && B.saveInfo.saved });
  }
  fs.writeFileSync(path.join(OUT_DIR, 'SUMMARY.json'), JSON.stringify(rows, null, 1));
  console.log(JSON.stringify(rows.map((r) => ({ id: r.id, tury: r.tury, zgodne: r.zgodne, pierwszaRoznica: r.pierwszaRoznica, roznice: r.roznice, saved: r.saved, bledy: (r.errorsControl || []).length + (r.errorsSave || []).length })), null, 1));
}

if (process.argv[3] === 'summary' || process.env.MATRIX_SUMMARY === '1') {
  summary();
} else {
  main().then(() => { if (process.env.MATRIX_SUMMARY_AFTER) summary(); })
    .catch((e) => { console.error('BLAD', (e && e.stack) || e); process.exit(2); });
}

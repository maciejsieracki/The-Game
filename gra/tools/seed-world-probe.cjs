'use strict';
/**
 * seed-world-probe.cjs -- R-WEB-SAVELOAD-SEED1-WORLD-NONDETERMINISM-DIAG-Q1 (runda 2, Operator).
 * Pomiar: czy ten sam seed daje ten sam świat po założeniu stolicy gracza.
 * Zero zmian w gra/src. Korzysta z haków ?civTest=1 (jak saveload-matrix-q2-runner.cjs).
 *
 * Każdy przebieg: start nowej gry (rzymianie, seed=1, poziom MAKSYMALNY wg runnera:
 * Trudny, koszty Wysoki, kultura/dyplomacja trudne, rivers=Dużo, civTypesCount=14),
 * założenie stolicy, zrzut stanu świata (miasta: id, ownerId, civTypeId, q, r; jednostki: id, ownerId, typeId, q, r),
 * md5 kanonicznego JSON-a. Brak tur (T0), brak zapisu.
 *
 * Tryby (MODE):
 *   warm -- jedna instancja Chromium, każdy przebieg w NOWYM kontekście (ta sama przeglądarka = ciepły start)
 *   cold -- każdy przebieg w NOWEJ instancji Chromium (zimny start)
 *
 * Użycie: node seed-world-probe.cjs <outDir> <mode> <n> [budgetSec]
 * Zmienne: SAVESTATE_DIST = katalog zbudowanego bundle (index.html), SEED (domyślnie 1), CIV (domyślnie rzymianie).
 *   NO_RESEED=1 -- NIE nadpisuje Math.random (SEED_SCRIPT wyłączony): tryb naturalny przeglądarki.
 *   Domyślnie (bez NO_RESEED) Math.random jest zastępowany PRNG zasianym SEED (dla powtarzalności pomiaru).
 * Każdy przebieg zapisywany do <outDir>/<mode>-<i>.json; kolejne wywołanie wznawia od brakującego.
 * Tryb podsumowania: node seed-world-probe.cjs <outDir> warm|cold 0 0 summary -- klasa A (najczęstszy md5),
 *   klasa B i porównanie pole po polu przez diffWorlds (miasta/jednostki po id).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');

const DIST = process.env.SAVESTATE_DIST;
const ORIGIN = 'http://measure.local';
const OUT_DIR = process.argv[2];
const MODE = process.argv[3] || 'warm';
const N = Number(process.argv[4] || 4);
const BUDGET_MS = Number(process.argv[5] || 420) * 1000;
const SEED = Number(process.env.SEED || 1);
const CIV = process.env.CIV || 'rzymianie';
const T_START = Date.now();
if (!OUT_DIR || !DIST) { console.error('usage: SAVESTATE_DIST=<dist> node seed-world-probe.cjs <outDir> <warm|cold> <n> [budgetSec]'); process.exit(2); }
fs.mkdirSync(OUT_DIR, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const PARAMS = {
  civId: CIV, civName: 'Rzymianie', epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Standardowy', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed: SEED,
  mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka', mapDetailQualityLabel: 'Wysoka',
  renderQuality: 'high', mapDetailQuality: 'high', civTypesCount: 14, cityStatesCount: 2,
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Dużo', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  advanced: {
    barbariansLevel: 'trudny', battleAlwaysManual: false, victoryMode: 'moc_i_dominacja', buildingCostPace: 'wysoki',
    kosztJednostekPace: 'wysoki', wzrostLudnosciPace: 'wysoki', ruchSwiataPace: 'krotki', landFractionPercent: 30,
    landFractionCustom: false, cityStateDifficultyOverride: 'normal', cityLimitBase: 10,
    diplomacyWarLevel: 'trudna', kulturaReligiaLevel: 'trudny', kulturaReligiaLevelAI: 'trudny',
  },
  villageRewardsEnabled: true,
};
// r3: doStartGame czyta params.worldDensity (NIE worldDensityLabels) -> bez tego pola gra uzywa DEFAULT_WORLD_DENSITY (medium).
// DENSITY=max ustawia gestosc swiata na maksimum (rivers/resources/desert/forest/relief = 'high'), zgodnie z zasada testowania na maksimum.
if (process.env.DENSITY === 'max') PARAMS.worldDensity = { resources: 'high', rivers: 'high', desert: 'high', forest: 'high', relief: 'high' };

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

async function probeOnce(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('[pageerror] ' + String(e).slice(0, 300)));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  // r3: komunikaty konsoli istotne dla ustalenia sciezki generacji (worker vs fallback main thread)
  const consoleLines = [];
  page.on('console', (m) => { const t = m.text(); if (/mapGenAsync|Worker|worker|\[clusters\]|\[ClusterStart\]/.test(t) && consoleLines.length < 40) consoleLines.push(t.slice(0, 200)); });
  // NO_RESEED=1: bez nadpisania Math.random (tryb naturalny, zgodny z zwykla gra w przegladarce)
  if (process.env.NO_RESEED !== '1') await page.addInitScript(SEED_SCRIPT, (0x9e3779b9 ^ SEED) | 0);
  // r3: FORCE_MAIN=1 -- blokuje Web Worker, generacja mapy idzie przez fallback na watku glownym; hak
  // window.__mapPhaseHook (wolany z generator.ts na granicach faz) loguje hashe heksow po kazdej fazie.
  if (process.env.FORCE_MAIN === '1' || process.env.PHASE_HOOK === '1') {
    await page.addInitScript((blockWorker) => {
      if (blockWorker) window.Worker = function () { throw new Error('Worker zablokowany przez probe (FORCE_MAIN)'); };
      window.__phaseLog = [];
      const fnv = (strs) => { let h = 0x811c9dc5; for (const s of strs) for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
      window.__mapPhaseHook = (k, hexes) => {
        const keys = Object.keys(hexes).sort();
        const row = { k, n: keys.length };
        for (const f of ['terenBazowy', 'nakladka', 'rzeka']) row[f] = fnv(keys.map((kk) => kk + ':' + JSON.stringify(hexes[kk][f])));
        window.__phaseLog.push(row);
      };
    }, process.env.FORCE_MAIN === '1');
  }
  await page.route(ORIGIN + '/**', (route) => {
    const u = new URL(route.request().url());
    const rel = u.pathname === '/' ? 'index.html' : u.pathname.replace(/^\//, '');
    const abs = path.join(DIST, rel);
    if (!abs.startsWith(DIST) || !fs.existsSync(abs)) return route.fulfill({ status: 404, body: 'nf' });
    return route.fulfill({ path: abs });
  });
  try {
    await page.goto(ORIGIN + '/index.html?civTest=1', { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => !!window.__settingsLive && !!window.__civTest
      && !!window.__cityStateStartUnitsTestDebug && !!window.__rebelProtectionTestDebug, undefined, { timeout: 180000 });
    await page.waitForSelector('.civ-menu', { timeout: 180000 });
    await page.evaluate((p) => window.__settingsLive.startNewGame(p), PARAMS);
    await pollUntil(page, 'awaitingFirstPlayerCity', () => {
      const dbg = window.__cityStateStartUnitsTestDebug;
      const overlay = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
      const st = dbg.dumpState();
      return { ready: !overlay && st.awaitingFirstPlayerCity === true && st.playerStartHex !== null };
    }, 900000);
    const pre = await page.evaluate(() => window.__cityStateStartUnitsTestDebug.dumpState());
    const founded = await page.evaluate(() => window.__cityStateStartUnitsTestDebug.foundPlayerStartCity());
    if (!founded) throw new Error('foundPlayerStartCity()=false');
    await pollUntil(page, 'capital', () => {
      const st = window.__cityStateStartUnitsTestDebug.dumpState();
      return { ready: st.awaitingFirstPlayerCity === false && st.cities.some((c2) => c2.ownerId === 0) };
    }, 60000);
    const st = await page.evaluate(() => window.__cityStateStartUnitsTestDebug.dumpState());
    const world = {
      menuCivId: st.menuCivId,
      playerStartHex: pre.playerStartHex,
      cities: st.cities.map((c) => [c.id, c.ownerId, c.startCityState, c.civTypeId, c.q, c.r]),
      units: st.units.map((u) => [u.id, u.ownerId, u.typeId, u.q, u.r]),
    };
    const canon = JSON.stringify(world);
    // r3: dziennik diagnostyczny gry (window.__seedDiag; hash mapy po generacji + wejscia/wyniki planu klastra)
    const diag = await page.evaluate(() => window.__seedDiag || null);
    const phaseLog = await page.evaluate(() => window.__phaseLog || null);
    const phaseLogW = await page.evaluate(() => window.__phaseLogWorker || null);
    return { md5: crypto.createHash('md5').update(canon).digest('hex'), nCities: world.cities.length, nUnits: world.units.length, world, diag, phaseLog, phaseLogW, consoleLines, errors: errors.slice(0, 10) };
  } finally { await context.close(); }
}

async function main() {
  const launch = () => chromium.launch({ headless: true, executablePath: resolveChromePath() || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'].concat(process.env.JS_FLAGS ? ['--js-flags=' + process.env.JS_FLAGS] : []) });
  let shared = MODE === 'warm' ? await launch() : null;
  try {
    for (let i = 1; i <= N; i++) {
      const file = path.join(OUT_DIR, `${MODE}-${i}.json`);
      if (fs.existsSync(file)) continue;
      if (Date.now() - T_START > BUDGET_MS) { log('budzet wyczerpany, wznow kolejnym wywolaniem'); return; }
      log('START', MODE, i);
      const browser = MODE === 'warm' ? shared : await launch();
      let res;
      try { res = await probeOnce(browser); } catch (e) { res = { error: String((e && e.message) || e).slice(0, 400) }; log('BLAD', MODE, i, res.error); }
      finally { if (MODE === 'cold') await browser.close().catch(() => {}); }
      fs.writeFileSync(file, JSON.stringify({ mode: MODE, i, seed: SEED, civ: CIV, ...res }, null, 1));
      log('DONE', MODE, i, res.md5 || 'ERR', res.nCities, res.nUnits);
    }
    log('ALL DONE');
  } finally { if (shared) await shared.close().catch(() => {}); }
}

// Klasyfikacja A/B: klasa A = najczestszy md5 (przy remisie: md5 pierwszego pliku alfabetycznie); B = pozostale.
// Dla kazdej klasy B: pole po polu porownanie z A (miasta po id, jednostki po id): liczba roznic + pierwsza roznica.
function diffWorlds(a, b) {
  const out = [];
  if (a.menuCivId !== b.menuCivId) out.push('menuCivId ' + a.menuCivId + '!=' + b.menuCivId);
  if (JSON.stringify(a.playerStartHex) !== JSON.stringify(b.playerStartHex)) out.push('playerStartHex');
  for (const key of ['cities', 'units']) {
    const ma = new Map(a[key].map((r) => [r[0], r]));
    const mb = new Map(b[key].map((r) => [r[0], r]));
    const ids = new Set([...ma.keys(), ...mb.keys()]);
    let n = 0;
    for (const id of ids) {
      const ra = ma.get(id), rb = mb.get(id);
      if (!ra || !rb) { n++; if (out.length < 12) out.push(key + ' id ' + id + (ra ? ' tylko w A' : ' tylko w B')); continue; }
      if (JSON.stringify(ra) !== JSON.stringify(rb)) { n++; if (out.length < 12) out.push(key + ' id ' + id + ': A=' + JSON.stringify(ra) + ' B=' + JSON.stringify(rb)); }
    }
    out.push(key + ': roznic=' + n);
  }
  return out;
}
if (process.argv[6] === 'summary') {
  const rows = fs.readdirSync(OUT_DIR).filter((f) => f.endsWith('.json')).sort().map((f) => {
    const d = JSON.parse(fs.readFileSync(path.join(OUT_DIR, f), 'utf8'));
    return { f, md5: d.md5 || null, err: d.error || null, nCities: d.nCities, nUnits: d.nUnits, world: d.world || null };
  });
  const ok = rows.filter((r) => r.md5);
  const cnt = new Map();
  for (const r of ok) cnt.set(r.md5, (cnt.get(r.md5) || 0) + 1);
  const classA = [...cnt.entries()].sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1))[0];
  const aMd5 = classA ? classA[0] : null;
  const refWorld = ok.find((r) => r.md5 === aMd5);
  const summary = {
    n: rows.length, ok: ok.length, errors: rows.filter((r) => r.err).map((r) => r.f + ': ' + r.err),
    md5Counts: Object.fromEntries([...cnt.entries()]), classA: aMd5,
    classB: ok.filter((r) => r.md5 !== aMd5).map((r) => ({ f: r.f, md5: r.md5, diff: diffWorlds(refWorld.world, r.world) })),
  };
  console.log(JSON.stringify(summary, null, 1));
} else {
  main().catch((e) => { console.error('BLAD', (e && e.stack) || e); process.exit(2); });
}

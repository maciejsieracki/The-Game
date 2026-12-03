'use strict';
/**
 * saveload-matrix-q2-run.cjs -- R-WEB-SAVELOAD-MATRIX-Q2, wspolny runner jednej komorki macierzy.
 * Realny bundle (vite build do /tmp, serwowany przez page.route pod http://measure.local), realny Chromium (headless).
 * ZERO zmian w gra/src i gra/data. Haki wylacznie z ?civTest=1 (juz istnieja w main: __settingsLive,
 * __eraTestDebug, __cityStateStartUnitsTestDebug, __truceTestDebug, __rebelProtectionTestDebug).
 *
 * Uzycie:
 *   node saveload-matrix-q2-run.cjs <cellId> <civId> <seed> <T> <N> <outDir>
 *   - cellId: np. C01 (zapis w tym pliku JSON: <outDir>/<cellId>.json)
 *   - civId: rzymianie | egipcjanie | grecy
 *   - seed: 4242 | 1
 *   - T: tura zapisu (3 | 10 | 25)
 *   - N: liczba tur po wczytaniu (6)
 *
 * Porownanie: kontrola (bez zapisu, ten sam seed, ten sam reseed RNG po T) vs zapis+wczytanie w turze T
 * (realny saveRoundTrip = persistSaveToSlot + loadGameFromSlot), N tur po wczytaniu.
 * Pola: miasta (pelny obiekt z dumpState), jednostki (pelny obiekt), skarb kazdego wlasciciela (ownerTreasuryLive).
 * Licznik cudu AI: odczyt meta z IndexedDB slotu (readSlotMeta).
 *
 * Maksymalne ustawienia (jak w savestate-live-r3): Trudny, koszty jednostek Wysoki, wzrost ludnosci Wysoki,
 * barbarzyncy Trudny, dyplomacja Trudna, kultura/religia Trudny (gracz i AI).
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');

const [, , CELL, CIV, SEED_ARG, T_ARG, N_ARG, OUT_DIR] = process.argv;
if (!CELL || !CIV || !SEED_ARG || !T_ARG || !OUT_DIR) {
  console.error('usage: node saveload-matrix-q2-run.cjs <cellId> <civId> <seed> <T> <N> <outDir>');
  process.exit(2);
}
const SEED = Number(SEED_ARG);
const T = Number(T_ARG);
const N = Number(N_ARG || 6);
const CIV_NAMES = { rzymianie: 'Rzymianie', egipcjanie: 'Egipcjanie', grecy: 'Grecy' };
const DIST = process.env.SAVESTATE_DIST || '/tmp/claude-0/sl/dist';
const ORIGIN = 'http://measure.local';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), CELL, ...a);

const MAX_PARAMS = (seed) => ({
  civId: CIV, civName: CIV_NAMES[CIV] || CIV, epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Standardowy', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed,
  mapQualityLabel: 'Wysoka', mapQuality: 'high', renderQualityLabel: 'Wysoka', mapDetailQualityLabel: 'Wysoka',
  renderQuality: 'high', mapDetailQuality: 'high', civTypesCount: 14, cityStatesCount: 2,
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Dużo', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
  advanced: {
    barbariansLevel: 'trudny', battleAlwaysManual: false, victoryMode: 'moc_i_dominacja', buildingCostPace: 'niski',
    kosztJednostekPace: 'wysoki', wzrostLudnosciPace: 'wysoki', ruchSwiataPace: 'krotki', landFractionPercent: 30,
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

async function openGame(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('[pageerror] ' + String(e).slice(0, 300)));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  await page.addInitScript(SEED_SCRIPT, (0x9e3779b9 ^ SEED) | 0);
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
  await page.evaluate((p) => window.__settingsLive.startNewGame(p), MAX_PARAMS(SEED));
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
    return { ready: st.awaitingFirstPlayerCity === false && st.cities.some((c) => c.ownerId === 0) };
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
      const [, re] = opts[(a + k) % opts.length]; const b = pick(re);
      if (b.length) { b[0].click(); return 'btn'; }
    }
    const ok = pick(/^(OK|Zamknij|Wróć|Rozumiem|Kontynuuj|Pomiń|Zamknij kartę|Wróć na mapę|Zamknij wszystkie informacyjne)$/i).slice(0, 3);
    ok.forEach((b) => b.click()); return 'ok' + ok.length;
  }, att);
}

const preBattleOpen = (page) => page.evaluate(() => [...document.querySelectorAll('.pb-btn')].some((b) => b.getClientRects().length > 0));

// Jeden koniec tury z obsluga blokad (okno przedbitewne rozstrzygane przyciskiem Auto).
async function endTurnOnce(page) {
  let att = 0;
  for (;;) {
    const r = await page.evaluate(() => new Promise((resolve) => {
      const dbg = window.__eraTestDebug; const diag = window.__truceTestDebug;
      const turn0 = dbg.getWorldState().turn; const t0 = performance.now();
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
    }));
    if (r.status === 'await') {
      await wait(500);
      for (let i = 0; i < 40; i++) {
        const clicked = await page.evaluate(() => { const b = document.querySelector('.pb-btn[data-act="auto"]'); if (b && b.getClientRects().length > 0) { b.click(); return true; } return false; });
        await wait(clicked ? 1200 : 500);
        const st = await page.evaluate(() => ({ ip: window.__eraTestDebug.isEndTurnInProgress(), aw: window.__truceTestDebug.wearDiagForTest(0, 1).awaiting }));
        if (!st.ip && !st.aw) break;
        if (!clicked && !(await preBattleOpen(page))) await dismissBlockers(page, i);
      }
      const turn = await page.evaluate(() => window.__eraTestDebug.getWorldState().turn);
      if (turn > r.turn0) return { turn0: r.turn0, turn1: turn };
      continue;
    }
    if (r.turn1 > r.turn0) return r;
    if (++att > 40) throw new Error('tura nie przechodzi: ' + JSON.stringify(r));
    await page.keyboard.press('Escape').catch(() => {});
    await dismissBlockers(page, att);
    await wait(350);
  }
}

const snap = (page) => page.evaluate(() => {
  const st = window.__cityStateStartUnitsTestDebug.dumpState();
  const owners = [...new Set(st.cities.map((c) => c.ownerId).concat(st.units.map((u) => u.ownerId)))].sort((a, b) => a - b);
  const treasury = {}; for (const o of owners) { try { treasury[o] = Math.round(window.__settingsLive.ownerTreasuryLive(o) * 100) / 100; } catch (e) { treasury[o] = null; } }
  return { turn: st.turn, cities: st.cities, units: st.units, treasury, awaiting: window.__truceTestDebug.wearDiagForTest(0, 1).awaiting, endTurnInProgress: window.__eraTestDebug.isEndTurnInProgress() };
});

const readSlotMeta = (page) => page.evaluate(() => new Promise((resolve) => {
  const rq = indexedDB.open('thegame-saves', 1);
  rq.onerror = () => resolve({ err: 'open' });
  rq.onsuccess = () => {
    try {
      const g = rq.result.transaction('kv', 'readonly').objectStore('kv').get('thegame.save.civtest-settings-live-roundtrip');
      g.onsuccess = () => { try { const o = JSON.parse(g.result); resolve({ turn: o.turn ?? o.meta?.turn ?? null, wonderStuck: o.meta?.aiWonderStuckTurnsByOwner ?? null }); } catch (e) { resolve({ err: String(e).slice(0, 100) }); } };
      g.onerror = () => resolve({ err: 'get' });
    } catch (e) { resolve({ err: String(e).slice(0, 100) }); }
  };
}));

const fingerprint = (s) => JSON.stringify({ c: s.cities, u: s.units });

async function runOne(browser, withSave) {
  const g = await openGame(browser);
  const perTurn = {}; let saveInfo = null;
  try {
    let s = await snap(g.page);
    while (s.turn < T) { await endTurnOnce(g.page); s = await snap(g.page); }
    const before = s;
    if (withSave) {
      const rt = await g.page.evaluate(() => window.__settingsLive.saveRoundTrip());
      saveInfo = { saved: rt.saved, metaAfterSave: await readSlotMeta(g.page) };
    }
    await g.page.evaluate((sd) => window.__measureReseed(sd), (SEED * 7919 + T) | 0);
    s = await snap(g.page);
    perTurn[s.turn] = s;
    if (saveInfo) { saveInfo.turnAfterLoad = s.turn; saveInfo.treasuryBefore = before.treasury; saveInfo.treasuryAfter = s.treasury; saveInfo.awaitingAfterLoad = s.awaiting; saveInfo.endTurnInProgressAfterLoad = s.endTurnInProgress; }
    for (let i = 0; i < N; i++) {
      await endTurnOnce(g.page); s = await snap(g.page); perTurn[s.turn] = s;
      log(withSave ? 'save' : 'control', 'T' + s.turn, 'units=' + s.units.length);
    }
    return { perTurn, saveInfo, errors: g.errors.slice(0, 10) };
  } finally { await g.context.close(); }
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outFile = path.join(OUT_DIR, CELL + '.json');
  const res = { cell: CELL, civ: CIV, seed: SEED, saveTurn: T, afterLoadTurns: N, startedAt: new Date().toISOString() };
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath() || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    res.control = await runOne(browser, false); fs.writeFileSync(outFile, JSON.stringify(res, null, 1));
    res.save = await runOne(browser, true);
    const keys = Object.keys(res.control.perTurn).filter((k) => res.save.perTurn[k]);
    res.compare = keys.map((k) => {
      const a = res.control.perTurn[k]; const b = res.save.perTurn[k];
      return {
        turn: Number(k),
        miastaJednostkiZgodne: fingerprint(a) === fingerprint(b),
        skarbZgodny: JSON.stringify(a.treasury) === JSON.stringify(b.treasury),
        units: [a.units.length, b.units.length], cities: [a.cities.length, b.cities.length],
        treasuryControl: a.treasury, treasurySave: b.treasury,
      };
    });
    const firstDiff = res.compare.find((x) => !x.miastaJednostkiZgodne || !x.skarbZgodny) || null;
    res.summary = { porownanie: res.compare.length, zgodneTury: res.compare.filter((x) => x.miastaJednostkiZgodne && x.skarbZgodny).length, pierwszaRoznica: firstDiff ? firstDiff.turn : null, wynik: firstDiff ? 'rozne' : (res.compare.length ? 'zgodne' : 'brak-porownania') };
    res.finishedAt = new Date().toISOString();
    fs.writeFileSync(outFile, JSON.stringify(res, null, 1));
    console.log('RESULT ' + CELL + ' ' + JSON.stringify(res.summary));
  } finally { await browser.close(); }
}
main().catch((e) => {
  console.error('BLAD', (e && e.stack) || e);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, CELL + '.json'), JSON.stringify({ cell: CELL, civ: CIV, seed: SEED, saveTurn: T, error: String((e && e.stack) || e).slice(0, 1500) }, null, 1));
  process.exit(2);
});

'use strict';
/**
 * save-zerotrust-live-roundtrip.cjs -- R-WEB-SAVE-ZEROTRUST-LIVE-ROUNDTRIP-Q1 (obrona r1).
 * Pomiar NA ŻYWO (realny Chromium, bundle vite z SAVE_DIST) licznika zerowego zaufania AI w zapisie.
 * ZERO zmian w gra/src. Korzysta wyłącznie z haków ?civTest=1 już istniejących w main
 * (__settingsLive, __eraTestDebug, __cityStateStartUnitsTestDebug, __truceTestDebug, __rebelProtectionTestDebug).
 *
 * Tryby (argv[2]):
 *   pair     -- start -> tura T -> [control: bez zapisu] / [save: __settingsLive.saveRoundTrip = realny zapis+wczyt]
 *               -> reseed RNG -> N tur. Zapisuje <outDir>/<cell>-<run>.json z przebiegiem tura po turze,
 *               plikiem zapisu (IndexedDB, klucz civtest-settings-live-roundtrip) i konsolą.
 *   oldload  -- start -> wstrzyknięcie zapisu z pliku (argv[4], np. zapis z bazy f3379986c) do slotu ->
 *               __truceTestDebug.loadForTest (realne loadGameFromSlot) -> reseed -> N tur.
 *   compare  -- porównanie dwóch plików przebiegów (argv[3], argv[4]) turn po turn.
 *
 * Użycie: SAVE_DIST=<dist> node save-zerotrust-live-roundtrip.cjs pair <outDir> <civ:seed:T> [budgetSec]
 *         SAVE_DIST=<dist> node save-zerotrust-live-roundtrip.cjs oldload <outDir> <civ:seed:T> <saveJsonFile> [budgetSec]
 *         node save-zerotrust-live-roundtrip.cjs compare <outDir> <runA.json> <runB.json>
 * Zmienne: ZT_ONLY=control|save (tryb pair: tylko jeden przebieg), ZT_TOPUP (skarb/zapas gracza doładowywane,
 * domyślnie 300; obejście bramki NNS „prognoza skarbca < 0”, jednakowe w obu przebiegach), ZT_NAFTER (tury po wczytaniu, 6).
 * Maksimum ustawień (ZASADA TESTOWANIA 2026-11-26): Trudny, koszt jednostek 'wysoki', koszt budynków 'wysoki',
 * wzrost ludności 'wysoki', barbarzyńcy 'trudny', wojna 'trudna', kultura/religia 'trudny' (AI i gracz).
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { resolveChromePath } = require('./_chrome-path.cjs');

const MODE = process.argv[2];
const DIST = process.env.SAVE_DIST || '/tmp/zt-dist';
const ORIGIN = 'http://measure.local';
const N_AFTER = Number(process.env.ZT_NAFTER || 6);
const SLOT = 'civtest-settings-live-roundtrip';
const T_START = Date.now();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

if (MODE === 'compare') { compare(process.argv[3], process.argv[4], process.argv[5]); return; }

const OUT_DIR = process.argv[3];
const [CIV, SEED, TT] = String(process.argv[4] || 'egipt:4242:25').split(':');
const CELL = { civ: CIV, seed: Number(SEED), T: Number(TT) };
const OLD_SAVE_FILE = MODE === 'oldload' ? process.argv[5] : null;
const BUDGET_MS = Number((MODE === 'oldload' ? process.argv[6] : process.argv[5]) || 540) * 1000;
if (!OUT_DIR || !['pair', 'oldload'].includes(MODE)) {
  console.error('usage: pair|oldload <outDir> <civ:seed:T> [oldSaveFile] [budgetSec] | compare <outDir> <a> <b>');
  process.exit(2);
}
fs.mkdirSync(OUT_DIR, { recursive: true });
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

const CIV_NAME = { rzymianie: 'Rzymianie', egipt: 'Egipt', grecy: 'Grecy' };
const MAX_PARAMS = (c) => ({
  civId: c.civ, civName: CIV_NAME[c.civ] || c.civ, epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Trudny',
  mapSize: 'Standardowy', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed: c.seed,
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

async function openGame(browser, c, consoleMsgs) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('[pageerror] ' + String(e).slice(0, 300)));
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') consoleMsgs.push('[' + m.type() + '] ' + m.text().slice(0, 240));
  });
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
    return { ready: st.awaitingFirstPlayerCity === false && st.cities.some((x) => x.ownerId === 0) };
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

// Harness (jak matrix-q2 K2): bramka gry „prognoza skarbca/spichlerza < 0 (NNS)” blokuje koniec tury
// (przedistniejąca reguła, nie błąd zapisu). Skarb i zapas żywności gracza (owner 0) doładowywane do TOPUP
// JEDNAKOWO w przebiegu kontrolnym i zapisowym (ten sam kod, ten sam punkt tury).
const TOPUP = Number(process.env.ZT_TOPUP || 300);
async function topupPlayer(page) {
  return page.evaluate((top) => {
    const out = {};
    try { const g = window.__settingsLive.ownerTreasuryLive(0); if (g < top) window.__ledgerRealPathDebug.setTreasury(0, top); out.treasuryWas = Math.round(g); } catch (e) { out.treasuryErr = String(e).slice(0, 80); }
    try { const z = window.__settingsLive.ownerFoodReserveLive(0); if (z < top) window.__hudGrossNetTestDebug.setFoodReserve(top); out.foodWas = Math.round(z); } catch (e) { out.foodErr = String(e).slice(0, 80); }
    return out;
  }, TOPUP);
}

async function endTurnOnce(page) {
  let att = 0;
  for (;;) {
    await topupPlayer(page);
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
      // Okno przedbitewne: rozstrzygnij przyciskiem Auto (jak gracz rozstrzygający bitwę automatycznie).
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
    if (++att > 40) {
      const d = await page.evaluate(() => ({ buttons: [...document.querySelectorAll('button')].filter((b) => b.offsetParent !== null).map((b) => b.innerText.trim().slice(0, 40)).slice(0, 20), body: (document.body.innerText || '').slice(0, 300) })).catch(() => ({}));
      throw new Error('tura nie przechodzi: ' + JSON.stringify(r) + ' diag=' + JSON.stringify(d).slice(0, 600));
    }
    await page.keyboard.press('Escape').catch(() => {});
    await dismissBlockers(page, att);
    await wait(350);
  }
}

// Snapshot: miasta, jednostki, skarb i zapas żywności każdego właściciela (realne odczyty gry).
async function snap(page) {
  return page.evaluate(() => {
    const st = window.__cityStateStartUnitsTestDebug.dumpState();
    const owners = [...new Set(st.cities.map((c) => c.ownerId).concat(st.units.map((u) => u.ownerId)))].sort((a, b) => a - b);
    const treasury = {}; const food = {};
    for (const o of owners) {
      try { treasury[o] = Math.round(window.__settingsLive.ownerTreasuryLive(o) * 100) / 100; } catch (e) { treasury[o] = null; }
      try { food[o] = Math.round(window.__settingsLive.ownerFoodReserveLive(o) * 100) / 100; } catch (e) { food[o] = null; }
    }
    return { turn: st.turn, cities: st.cities.map((c) => ({ id: c.id, ownerId: c.ownerId, q: c.q, r: c.r })),
      units: st.units, treasury, food, owners };
  });
}

// Odczyt REALNEGO pliku zapisu z IndexedDB (thegame-saves/kv), klucz slotu.
async function readSaveFile(page, slot) {
  return page.evaluate((key) => new Promise((resolve, reject) => {
    const r = indexedDB.open('thegame-saves');
    r.onerror = () => reject(String(r.error));
    r.onsuccess = () => {
      const g = r.result.transaction('kv', 'readonly').objectStore('kv').get('thegame.save.' + key);
      g.onsuccess = () => resolve(g.result ?? null);
      g.onerror = () => reject(String(g.error));
    };
  }), slot);
}

// Wstrzyknięcie zapisu z zewnątrz do slotu (ten sam klucz IDB, co persistSaveToSlot).
async function writeSaveFile(page, slot, value) {
  return page.evaluate(([key, val]) => new Promise((resolve, reject) => {
    const r = indexedDB.open('thegame-saves');
    r.onerror = () => reject(String(r.error));
    r.onsuccess = () => {
      const tx = r.result.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(val, 'thegame.save.' + key);
      tx.oncomplete = () => resolve(true); tx.onerror = () => reject(String(tx.error));
    };
  }), [slot, value]);
}

function zeroTrustFromSave(text) {
  if (!text) return { present: false, note: 'brak pliku' };
  let j; try { j = JSON.parse(text); } catch (e) { return { present: false, note: 'nie JSON' }; }
  const fromMeta = j.meta && Object.prototype.hasOwnProperty.call(j.meta, 'zeroTrustCounters');
  const v = fromMeta ? j.meta.zeroTrustCounters : (Object.prototype.hasOwnProperty.call(j, 'zeroTrustCounters') ? j.zeroTrustCounters : undefined);
  return { present: v !== undefined, path: fromMeta ? 'meta' : (v !== undefined ? 'top' : null), counters: v === undefined ? null : v, wersja: j.wersja ?? null, turn: j.turn ?? null };
}

async function runPair(browser, c, withSave, outFile) {
  const consoleMsgs = [];
  const g = await openGame(browser, c, consoleMsgs);
  const out = { cell: c, run: withSave ? 'save' : 'control', series: {}, save: null, errors: [], consoleMsgs };
  try {
    let s = await snap(g.page);
    while (s.turn < c.T) { await endTurnOnce(g.page); s = await snap(g.page); }
    out.turnAtStart = s.turn;
    if (withSave) {
      const rt = await g.page.evaluate(() => window.__settingsLive.saveRoundTrip());
      const file = await readSaveFile(g.page, SLOT);
      out.save = { saved: rt.saved, turnAtSave: s.turn, file: zeroTrustFromSave(file), fileText: file, bytes: file ? file.length : 0 };
      // Round-trip: zapis z wczytanego stanu (drugi zapis) -> licznik identyczny?
      const rt2 = await g.page.evaluate(() => window.__settingsLive.saveRoundTrip());
      const file2 = await readSaveFile(g.page, SLOT);
      out.save.roundTrip2 = { saved: rt2.saved, file: zeroTrustFromSave(file2) };
      // Wczytanie stanu z zapisu z hakiem loadForTest już wykonane przez saveRoundTrip; sprawdź snapshot po wczytaniu.
      s = await snap(g.page);
    }
    await g.page.evaluate((sd) => window.__measureReseed(sd), (c.seed * 7919 + c.T) | 0);
    out.series[s.turn] = s;
    for (let i = 0; i < N_AFTER; i++) {
      if (Date.now() - T_START > BUDGET_MS) { out.budgetStop = true; break; }
      await endTurnOnce(g.page); s = await snap(g.page); out.series[s.turn] = s;
    }
    out.errors = g.errors.slice(0, 10);
  } catch (e) {
    out.error = String((e && e.message) || e).slice(0, 300);
  } finally {
    await g.context.close();
  }
  out.consoleMsgs = [...new Set(consoleMsgs)];
  fs.writeFileSync(outFile, JSON.stringify(out));
  log('zapisano', outFile);
  return out;
}

async function runOldLoad(browser, c, saveText, outFile) {
  const consoleMsgs = [];
  const g = await openGame(browser, c, consoleMsgs);
  const out = { cell: c, run: 'oldload', series: {}, load: null, errors: [], consoleMsgs };
  try {
    await writeSaveFile(g.page, SLOT, saveText);
    const before = zeroTrustFromSave(saveText);
    await g.page.evaluate((sl) => window.__truceTestDebug.loadForTest(sl), SLOT);
    await wait(800);
    let s = await snap(g.page);
    out.load = { oldFile: before, turnAfterLoad: s.turn };
    await g.page.evaluate((sd) => window.__measureReseed(sd), (c.seed * 7919 + c.T) | 0);
    out.series[s.turn] = s;
    for (let i = 0; i < N_AFTER; i++) {
      if (Date.now() - T_START > BUDGET_MS) { out.budgetStop = true; break; }
      await endTurnOnce(g.page); s = await snap(g.page); out.series[s.turn] = s;
    }
    out.errors = g.errors.slice(0, 10);
  } catch (e) {
    out.error = String((e && e.message) || e).slice(0, 300);
  } finally {
    await g.context.close();
  }
  out.consoleMsgs = [...new Set(consoleMsgs)];
  fs.writeFileSync(outFile, JSON.stringify(out));
  log('zapisano', outFile);
  return out;
}

// Porównanie przebiegów: dla każdej tury wspólnej obu przebiegów, pola miasta/jednostki/skarb/żywność.
function compare(fa, fb, label) {
  const A = JSON.parse(fs.readFileSync(fa, 'utf8')); const B = JSON.parse(fs.readFileSync(fb, 'utf8'));
  const turns = [...new Set([...Object.keys(A.series), ...Object.keys(B.series)])].map(Number).sort((x, y) => x - y);
  const rows = [];
  for (const t of turns) {
    const a = A.series[t]; const b = B.series[t];
    if (!a || !b) { rows.push({ turn: t, status: 'brak tury w jednym przebiegu' }); continue; }
    const diffs = [];
    const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
    if (!same(a.cities, b.cities)) diffs.push('miasta');
    if (!same(a.units, b.units)) diffs.push('jednostki');
    if (!same(a.treasury, b.treasury)) diffs.push('skarb ' + JSON.stringify(a.treasury) + ' | ' + JSON.stringify(b.treasury));
    if (!same(a.food, b.food)) diffs.push('zapas ' + JSON.stringify(a.food) + ' | ' + JSON.stringify(b.food));
    rows.push({ turn: t, status: diffs.length ? 'RÓŻNE' : 'RÓWNE', diffs });
  }
  const out = { label: label || '', a: fa, b: fb, rows };
  console.log(JSON.stringify(out, null, 1));
}

(async () => {
  const browser = await chromium.launch({ executablePath: resolveChromePath(), headless: true, args: ['--no-sandbox'] });
  try {
    const tag = `${CELL.civ}-s${CELL.seed}-T${CELL.T}`;
    if (MODE === 'pair') {
      const bundle = path.basename(DIST);
      const only = process.env.ZT_ONLY || "";
      if (only !== "save") await runPair(browser, CELL, false, path.join(OUT_DIR, `${bundle}-${tag}-control.json`));
      if (only !== "control") await runPair(browser, CELL, true, path.join(OUT_DIR, `${bundle}-${tag}-save.json`));
    } else {
      const text = fs.readFileSync(OLD_SAVE_FILE, 'utf8');
      await runOldLoad(browser, CELL, text, path.join(OUT_DIR, `${path.basename(DIST)}-${tag}-oldload.json`));
    }
    log('gotowe w', Math.round((Date.now() - T_START) / 1000), 's');
  } finally {
    await browser.close();
  }
})().catch((e) => { console.error('FATAL', e && e.stack || e); process.exit(1); });

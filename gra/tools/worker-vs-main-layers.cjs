'use strict';
/**
 * worker-vs-main-layers.cjs -- R-WEB-MAPGEN-WORKER-VS-MAIN-WORLD-DIFF-Q1 (obrona r2).
 * Pomiar warstwowy: ten sam numer ziarna, generacja w Workerze (worker) albo w wątku głównym (main),
 * zrzut mapy po generacji (window.__wvmDump, dokładany przez instrumentację w kopii pomiarowej
 * mapGenAsync.ts -- patrz runs/.../instrumentacja-wvm-dump.diff) oraz stan świata po założeniu stolicy.
 * Zero zmian w gra/src w commicie: ten skrypt wymaga bundle zbudowanego z tej instrumentacji.
 *
 * Użycie:
 *   WVM_DIST=<katalog bundle> node worker-vs-main-layers.cjs probe <outDir> <worker|main> <seed> <normal|max> <n>
 *   node worker-vs-main-layers.cjs compare <a.json> <b.json>
 * probe zapisuje <outDir>/<mode>-s<seed>-<density>-<i>.json: { path, dump (JSON mapy), world (miasta/jednostki) }.
 * compare wypisuje warstwy: terren/nakładka/rzeka (po polach heksów), ścieżki rzek, starty, pozostałe pola
 * mapy oraz świat; dla każdej warstwy md5 i PIERWSZE różniące się pole/heks.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const md5 = (s) => crypto.createHash('md5').update(s).digest('hex').slice(0, 8);
const stable = (v) => JSON.stringify(v);

function compare(aPath, bPath) {
  const A = JSON.parse(fs.readFileSync(aPath, 'utf8'));
  const B = JSON.parse(fs.readFileSync(bPath, 'utf8'));
  const da = JSON.parse(A.dump.dump || A.dump);
  const db = JSON.parse(B.dump.dump || B.dump);
  const out = { a: A.dump.path || da.path, b: B.dump.path || db.path, layers: {} };
  // Warstwa heksów: pierwsze różniące się pole (heks po kluczu, pole po nazwie).
  const ha = da.hexes, hb = db.hexes;
  const keys = [...new Set([...Object.keys(ha), ...Object.keys(hb)])].sort();
  let firstHex = null;
  const perField = {};
  const fieldHash = {};
  for (const k of keys) {
    const x = ha[k], y = hb[k];
    if (!x || !y) { perField['(heks tylko w jednej mapie)'] = (perField['(heks tylko w jednej mapie)'] || 0) + 1; firstHex = firstHex || { hex: k, field: 'brak' }; continue; }
    const fields = [...new Set([...Object.keys(x), ...Object.keys(y)])].sort();
    for (const f of fields) {
      const va = stable(x[f]), vb = stable(y[f]);
      (fieldHash[f] = fieldHash[f] || []).push(va);
      if (va !== vb) {
        perField[f] = (perField[f] || 0) + 1;
        if (!firstHex) firstHex = { hex: k, field: f, a: va.slice(0, 120), b: vb.slice(0, 120) };
      }
    }
  }
  out.layers.hexes = {
    nA: keys.length,
    perFieldDiffCount: perField,
    firstDiff: firstHex,
    fieldMd5A: Object.fromEntries(Object.entries(fieldHash).map(([f, arr]) => [f, md5(arr.join('|'))])),
  };
  // Ścieżki rzek i starty oraz pozostałe pola mapy (rest).
  const restKeys = [...new Set([...Object.keys(da.rest), ...Object.keys(db.rest)])].sort();
  out.layers.rest = {};
  for (const k of restKeys) {
    const va = stable(da.rest[k]), vb = stable(db.rest[k]);
    out.layers.rest[k] = { same: va === vb, md5A: md5(va || ''), md5B: md5(vb || '') };
  }
  // Świat po założeniu stolicy.
  const wa = A.world ? stable(A.world) : null, wb = B.world ? stable(B.world) : null;
  out.layers.world = { same: wa === wb, md5A: wa ? md5(wa) : null, md5B: wb ? md5(wb) : null };
  return out;
}

async function probe(outDir, mode, seed, density, n) {
  const { chromium } = require('playwright');
  const { resolveChromePath } = require('./_chrome-path.cjs');
  const DIST = process.env.WVM_DIST;
  if (!DIST) throw new Error('brak WVM_DIST');
  fs.mkdirSync(outDir, { recursive: true });
  const ORIGIN = 'http://measure.local';
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const PARAMS = {
    civId: 'rzymianie', civName: 'Rzymianie', epoch: 'Epoka Brązu', epochId: 'braz', difficulty: 'Trudny',
    mapSize: 'Standardowy', rivals: '2', speed: 'Normalna', worldType: 'Kontynenty', typSwiata: 'kontynenty', seed,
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
  // Gęstość: parametr worldDensity (doStartGame) -- 'max' = maksimum (zasada testowania na maksimum).
  if (density === 'max') PARAMS.worldDensity = { resources: 'high', rivers: 'high', desert: 'high', forest: 'high', relief: 'high' };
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
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath() || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (let i = 1; i <= n; i++) {
      const file = path.join(outDir, `${mode}-s${seed}-${density}-${i}.json`);
      if (fs.existsSync(file)) continue;
      const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await context.newPage();
      page.on('dialog', (d) => d.dismiss().catch(() => {}));
      await page.addInitScript(SEED_SCRIPT, (0x9e3779b9 ^ seed) | 0);
      if (mode === 'main') await page.addInitScript(() => { window.Worker = function () { throw new Error('Worker zablokowany (main)'); }; });
      await page.route(ORIGIN + '/**', (route) => {
        const u = new URL(route.request().url());
        const rel = u.pathname === '/' ? 'index.html' : u.pathname.replace(/^\//, '');
        const abs = path.join(DIST, rel);
        if (!abs.startsWith(DIST) || !fs.existsSync(abs)) return route.fulfill({ status: 404, body: 'nf' });
        return route.fulfill({ path: abs });
      });
      try {
        await page.goto(ORIGIN + '/index.html?civTest=1', { waitUntil: 'load', timeout: 180000 });
        await page.waitForFunction(() => !!window.__settingsLive && !!window.__civTest && !!window.__cityStateStartUnitsTestDebug, undefined, { timeout: 180000 });
        await page.waitForSelector('.civ-menu', { timeout: 180000 });
        await page.evaluate((p) => window.__settingsLive.startNewGame(p), PARAMS);
        const end = Date.now() + 900000;
        for (;;) {
          const ok = await page.evaluate(() => {
            const dbg = window.__cityStateStartUnitsTestDebug;
            const overlay = Array.from(document.querySelectorAll('*')).some((el) => el.textContent && el.textContent.includes('Tworzenie świata') && el.offsetParent !== null);
            const st = dbg.dumpState();
            return !overlay && st.awaitingFirstPlayerCity === true && st.playerStartHex !== null;
          });
          if (ok || Date.now() > end) break;
          await wait(400);
        }
        const pre = await page.evaluate(() => window.__cityStateStartUnitsTestDebug.dumpState());
        const founded = await page.evaluate(() => window.__cityStateStartUnitsTestDebug.foundPlayerStartCity());
        if (!founded) throw new Error('foundPlayerStartCity()=false');
        await wait(1500);
        const st = await page.evaluate(() => window.__cityStateStartUnitsTestDebug.dumpState());
        const world = {
          playerStartHex: pre.playerStartHex,
          cities: st.cities.map((c) => [c.id, c.ownerId, c.startCityState, c.civTypeId, c.q, c.r]),
          units: st.units.map((u) => [u.id, u.ownerId, u.typeId, u.q, u.r]),
        };
        const dump = await page.evaluate(() => {
          const d = window.__wvmDump;
          return d ? JSON.parse(d) : null;
        });
        if (!dump) throw new Error('brak __wvmDump (bundle bez instrumentacji?)');
        fs.writeFileSync(file, JSON.stringify({ mode, seed, density, i, path: dump.path, dump: JSON.stringify(dump), world }));
        console.log('DONE', mode, seed, density, i, dump.path, 'miasta', world.cities.length, 'jednostki', world.units.length);
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'compare') {
  console.log(JSON.stringify(compare(args[0], args[1]), null, 1));
} else if (cmd === 'probe') {
  probe(args[0], args[1], Number(args[2]), args[3], Number(args[4] || 1)).catch((e) => { console.error('BLAD', (e && e.stack) || e); process.exit(2); });
} else {
  console.error('usage: probe <outDir> <worker|main> <seed> <normal|max> <n> | compare <a.json> <b.json>');
  process.exit(2);
}

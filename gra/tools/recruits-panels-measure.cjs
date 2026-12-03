'use strict';
// R-WEB-RECRUITS-CITY-PANEL-VS-ARMY-PANEL-MEASURE-Q1: pomiar (bez zmian w gra/src).
// Scenariusz A: zakup w panelu ARMII (origin 'army', rallyGeneralId = wybrany generał).
// Scenariusz B: zakup w panelu MIASTA (origin 'city', zwykla produkcja).
// Oba kohorty (po 3 jednostki Wojownik) w jednej partii, w roznych miastach, po 2 koncach tury.
// Poziom maksymalny: Trudny, koszt jednostek Wysoki (x4), rzeki Dużo, civTypesCount 14 (hak harnessu).
const { TMPDIR_RUN_ID } = require('./_tmp-unique.cjs');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync, spawn } = require('node:child_process');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(os.tmpdir(), 'civ-recruits-panels-' + TMPDIR_RUN_ID);
const RUN_DIR = process.env.RECR_RUN_DIR;
const CHROME = process.env.CHROMIUM_PATH
  || (fs.existsSync(require('./_chrome-path.cjs').resolveChromePath() || '/nonexistent') ? require('./_chrome-path.cjs').resolveChromePath() : '/opt/pw-browsers/chromium');
const PORT = 18761;

async function main() {
  execFileSync('node', ['./node_modules/vite/bin/vite.js', 'build', '--config', 'tools/generals-purchase-runtime-recruits.vite.config.ts', '--outDir', DIST, '--emptyOutDir'], {
    cwd: ROOT, stdio: 'inherit', env: { ...process.env, RECR_OUT_DIR: DIST },
  });
  const browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
    args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--directory', DIST, '--bind', '127.0.0.1'], { stdio: 'ignore' });
  const out = { maxLevel: null, effectiveSettings: null, steps: [], errors };
  const rt = () => page; // alias
  const snap = () => page.evaluate(() => window.__generalRuntime.unitsDetail());
  try {
    await new Promise(r => setTimeout(r, 500));
    await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load', timeout: 180000 });
    await page.waitForFunction(() => window.__generalRuntime?.ready, undefined, { timeout: 30000 });
    out.maxLevel = 'difficulty=Trudny, kosztJednostekPace=wysoki(x4), rivers=Dużo, civTypesCount=14, barbarzyńcy/dyplomacja/kultura=trudne (helper start maxLevel=true)';
    await page.evaluate(() => window.__generalRuntime.start(981041, true));
    out.effectiveSettings = await page.evaluate(() => window.__generalRuntime.effectiveSettings());
    await page.waitForFunction(() => document.querySelector('canvas'), undefined, { timeout: 180000 });
    const founded = await page.evaluate(() => window.__generalRuntime.foundCity());
    if (founded !== 'ok') throw new Error('foundCity ' + founded);
    const setup = await page.evaluate(() => window.__generalRuntime.prepare());
    if (setup.error) throw new Error(JSON.stringify(setup));
    const { capitalId, offer } = setup;
    // Generał: kupiony w stolicy, zrodzony przy koncu tury, potem przeniesiony 3 heksy od stolicy.
    const gen = await page.evaluate(a => window.__generalRuntime.purchase(a.city, a.item, a.cost), { city: capitalId, item: offer.item.id, cost: offer.item.koszt });
    out.generalPurchaseAccepted = gen;
    await page.evaluate(() => window.__generalRuntime.finishRecruitmentByTurn());
    await page.waitForFunction(id => window.__generalRuntime.snapshot(id, '').generalCount === 1, capitalId, { timeout: 180000, polling: 250 });
    const moved = await page.evaluate(id => window.__generalRuntime.moveGeneralOutsideCapital(id), capitalId);
    if (moved.error) throw new Error('moveGeneral ' + moved.error);
    out.generalMoved = moved;
    const routes = await page.evaluate(id => window.__generalRuntime.prepareRoutableRecruitmentCities(id, 'Wojownik', 6), capitalId);
    if (routes.error) throw new Error('routable ' + JSON.stringify(routes));
    const [cityA, cityB] = [routes.cityIds.slice(0, 3), routes.cityIds.slice(3, 6)];
    const bA = await page.evaluate(ids => window.__generalRuntime.queueArmyRallyBatch(ids, 'Wojownik'), cityA);
    const bB = await page.evaluate(ids => ids.map(id => window.__generalRuntime.buyOrdinary(id, 'Wojownik')), cityB);
    out.purchases = { A_army_panel: bA, B_city_panel: bB, cityA, cityB };
    out.afterPurchase = await snap();
    const cityGroup = Object.fromEntries([...cityA.map(c => [c, 'A']), ...cityB.map(c => [c, 'B'])]);
    out.cityGroup = cityGroup;

    for (let end = 1; end <= 2; end++) {
      const t0 = (await snap()).turn;
      await page.evaluate(() => window.__generalRuntime.completeProductionTurn());
      await page.waitForFunction(t => { const s = window.__generalRuntime.unitsDetail(); return s.turn > t && !window.__generalRuntime.spawnedBatchSnapshot([]).endTurnInProgress; }, t0, { timeout: 300000, polling: 250 });
      const s = await snap();
      out.steps.push({ endTurn: end, snapshot: s });
      if (RUN_DIR) {
        fs.mkdirSync(RUN_DIR, { recursive: true });
        await page.screenshot({ path: path.join(RUN_DIR, `screen-end${end}.png`) });
      }
    }
    out.pageErrors = errors;
  } finally {
    if (RUN_DIR) fs.mkdirSync(RUN_DIR, { recursive: true });
    if (RUN_DIR) fs.writeFileSync(path.join(RUN_DIR, 'measure-data.json'), JSON.stringify(out, null, 2));
    server.kill('SIGTERM');
    await browser.close();
  }
  console.log(JSON.stringify({ maxLevel: out.maxLevel, effectiveSettings: out.effectiveSettings, generalMoved: out.generalMoved, purchases: out.purchases, errors: out.errors.length }, null, 1));
  for (const st of out.steps) console.log('END', st.endTurn, JSON.stringify(st.snapshot.units.map(u => ({ id: u.id, city: u.id.split('_').slice(-2).join('_'), q: u.q, r: u.r, fg: u.followGeneral, march: u.march }))));
  console.log('GENERAL', JSON.stringify(out.steps.at(-1)?.snapshot.general));
}

main().catch(err => { console.error('MEASURE-ERROR', err); process.exitCode = 1; });

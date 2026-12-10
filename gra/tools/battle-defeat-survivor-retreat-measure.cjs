'use strict';
// R-WEB-BATTLE-AFTER-STRIKE-TEST-FIXTURES-AND-MEASURE-Q1 r3: pomiar "ocalali przegranego" (pole, tryb skip) na wielu ziarnach i scenach.
// Uzycie (z gra/): SEEDS=1,2,3 SCENARIOS=bitwa_duza_pole,konnica node tools/battle-defeat-survivor-retreat-measure.cjs
// Wypisuje JSON na wiersz (jeden przypadek) i SUMA: odsetek bitew z >=1 ocalalym przegranego, srednia ocalalych,
// zwyciezcy (atk = gracz, def = AI), srednia dlugosc bitwy (rounds).
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const { resolveChromePath } = require('./_chrome-path.cjs');
const root = path.resolve(__dirname, '..');
const SEEDS = (process.env.SEEDS || '1,2,3,4,5,6,7,8,9,10').split(',').map(Number);
const SCENARIOS = (process.env.SCENARIOS || 'bitwa_duza_pole').split(',');
const MAX_MS = Number(process.env.E2E_MAX_MS || 240000);

(async () => {
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath(), args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const rows = [];
  try {
    for (const sc of SCENARIOS) for (const seed of SEEDS) {
      const page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/battle-defeat-survivor-retreat-browser-entry.html?mode=skip&seed=${seed}&scenario=${sc}`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => window.__e2e?.ready === true, undefined, { timeout: 60000 });
      let timedOut = false;
      try { await page.waitForFunction(() => window.__e2e.done === true, undefined, { timeout: MAX_MS, polling: 500 }); } catch { timedOut = true; }
      const r = await page.evaluate(() => window.__e2e.result);
      await page.close();
      const row = { scenario: sc, seed, timedOut, errors, winner: r && r.winner, isDraw: r && r.isDraw, rounds: r && r.rounds,
        roster: r && r.rosterSizes, loserSurvivors: r && r.loserSurvivorsExported, loserDead: r && r.loserDead,
        atkOnMap: r && r.atkOnMap, defOnMap: r && r.defOnMap };
      rows.push(row);
      console.log(JSON.stringify(row));
    }
  } finally { await browser.close(); await server.close(); }
  const valid = rows.filter(x => !x.timedOut && x.errors.length === 0 && x.winner);
  const bySc = {};
  for (const x of valid) {
    const g = (bySc[x.scenario] = bySc[x.scenario] || { n: 0, withSurv: 0, survSum: 0, roundsSum: 0, winAtk: 0, winDef: 0, draw: 0 });
    g.n++; g.roundsSum += x.rounds;
    if (x.isDraw) { g.draw++; continue; }
    if (x.winner === 'atakujacy') g.winAtk++; else g.winDef++;
    if (x.loserSurvivors > 0) g.withSurv++;
    g.survSum += x.loserSurvivors;
  }
  for (const k of Object.keys(bySc)) { const g = bySc[k]; g.meanRounds = +(g.roundsSum / g.n).toFixed(1); g.meanLoserSurv = +(g.survSum / g.n).toFixed(2); }
  console.log('SUMA ' + JSON.stringify(bySc));
  if (process.env.MEASURE_JSON) fs.writeFileSync(process.env.MEASURE_JSON, JSON.stringify(rows));
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });

'use strict';
/**
 * R-WEB-BATTLE-ENGAGEMENT-LOCK-RANGED-CORE-Q1: pomiar przed/po (AUTO, maksymalna predkosc, wspolczynnik trudnosci 1.05 jak w sondach bitwy).
 * Ta sama sonda dziala na bazie i kandydacie: node tools/battle-engagement-lock-measure.cjs   (z katalogu gra/ drzewa, ktore mierzymy)
 *   BELM_SEEDS=1,2,3,4,5   BELM_OUT=<plik JSON>
 * Metryki: dlugosc bitwy (rundy), ocalali obu stron, odsetek zwarc (ciosy wrecz / (wrecz+dystans)), kroki po ciosie (ruch tej samej jednostki po jej ciosie w tej samej rundzie).
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const { resolveChromePath } = require('./_chrome-path.cjs');
const root = path.resolve(__dirname, '..');
const SEEDS = (process.env.BELM_SEEDS || '1,2,3,4,5').split(',').map(Number);
const SETS = [
  ['rzym_grecja', 'scenario=rzym_grecja'],
  ['konnica', 'scenario=konnica'],
  ['bitwa_duza_pole', 'scenario=bitwa_duza_pole'],
  ['hastati+lucznicy', 'atk=Hastati:8,Łucznik:6,Konnica:4&def=Hastati:14'],
  ['lucznicy-vs-piechota', 'atk=Łucznik:10,Procarz:4&def=Wojownik tyrreński:10'],
  // B3 (salwa hybryd): hybrydy w ataku i w obronie (Hastati, Wojownik germanski, Gaesatae) vs zwykla piechota.
  ['hybrydy', 'atk=Hastati:4,Wojownik germański:3,Gaesatae:2&def=Wojownik tyrreński:8'],
];
// BELM_BASE_SRC=<plik>: zrodlo battleScene.ts podmieniane na plik bazy (pomiar przed/po bez checkoutu).
const belSrc = process.env.BELM_BASE_SRC ? [{ name: 'belm-src', enforce: 'pre', load(id) { return id.includes('battleScene.ts') && !id.includes('?') ? fs.readFileSync(process.env.BELM_BASE_SRC, 'utf8') : null; } }] : [];
(async () => {
  const server = await createServer({ root, plugins: belSrc, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: resolveChromePath(), args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const rows = [];
  try {
    // BELM_SETS=nazwa1,nazwa2 -- ogranicza zestawy (pelny zestaw rzym_grecja/konnica/bitwa_duza_pole trwa godzinami)
    const onlySets = process.env.BELM_SETS ? new Set(process.env.BELM_SETS.split(',')) : null;
    for (const [name, qs] of SETS) if (!onlySets || onlySets.has(name)) for (const seed of SEEDS) {
      const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/battle-engagement-lock-measure-entry.html?${qs}&seed=${seed}&max=280000`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => window.__msReady === true, undefined, { timeout: 60000 });
      await page.waitForFunction(() => window.__ms && window.__ms.done === true, undefined, { timeout: 300000, polling: 1000 });
      const r = await page.evaluate(() => JSON.parse(JSON.stringify(window.__ms)));
      await page.close();
      const tot = r.strikes.melee + r.strikes.ranged;
      const row = { set: name, seed, finished: r.finished, rounds: r.rounds, winner: r.winner, alive0: r.alive0, alive: r.alive, melee: r.strikes.melee, ranged: r.strikes.ranged, contactShare: tot ? +(r.strikes.melee / tot).toFixed(3) : 0, moves: r.moves, postStrikeMoves: r.postStrikeMoves, errors: errors.length };
      rows.push(row); console.log(JSON.stringify(row));
    }
  } finally { await browser.close(); await server.close(); }
  if (process.env.BELM_OUT) fs.writeFileSync(process.env.BELM_OUT, JSON.stringify(rows, null, 1));
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });

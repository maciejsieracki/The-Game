'use strict';
// R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (runda 2 operatora): POMIAR na zywo, zero zmian gry.
// Prawdziwa bitwa 3D w Chromium. Zapisuje SUROWE kroki (_doMove) i PLANY kazdej jednostki w kazdej fali AUTO
// (takze stojacych). Analiza: tools/battle-flee-vs-pursuer-analyze.cjs (liczby tylko z surowego JSON).
// Usage (z gra/): node tools/battle-flee-vs-pursuer-measure.cjs <OUT_JSON>
// Env: FVP_MAX_MS=280000  FVP_SEEDS=1,2,3,4,5  FVP_MODE=skip|watch  FVP_ONLY=<indeks,indeks,...>
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const root = path.resolve(__dirname, '..');
const exe = [process.env.CHROMIUM_PATH, (require('./_chrome-path.cjs').resolveChromePath() || '/usr/bin/chromium')].find(p => p && fs.existsSync(p));
const MAX_MS = Number(process.env.FVP_MAX_MS || 280000);
const SEEDS = (process.env.FVP_SEEDS || '1,2,3,4,5').split(',').map(Number);
const MODE = process.env.FVP_MODE || 'skip';
const OUT = process.argv[2];
if (!OUT) { console.error('usage: node tools/battle-flee-vs-pursuer-measure.cjs <OUT_JSON>'); process.exit(2); }

// Przypadki. teren = ziarno ukladu pola (bf:<teren>); force = rozbicie pierwszej zywej jednostki o tej nazwie od tury forceRound.
// mut=fullflee = MUTACJA KONTROLNA (uciekinier z pelnym ruchem) -- kontrola, czy analiza wykrywa przekroczenie 50%.
const CASES = [
  { name: 'A W14 vs W14 (Rownina)', atk: 'Wojownik:14', def: 'Wojownik:14', teren: 'Rownina' },
  { name: 'B W14 vs W14 (pas pola nadpisany: Las)', atk: 'Wojownik:14', def: 'Wojownik:14', teren: 'Rownina', tiles: 'las' },
  { name: 'C W14 vs W14 (pas pola nadpisany: Wzgorza)', atk: 'Wojownik:14', def: 'Wojownik:14', teren: 'Rownina', tiles: 'wzgorza' },
  { name: 'D K8 (atak) vs W14 (obrona)', atk: 'Konnica:8', def: 'Wojownik:14', teren: 'Rownina' },
  { name: 'E W14 (atak) vs K8 (obrona)', atk: 'Wojownik:14', def: 'Konnica:8', teren: 'Rownina' },
  // Nazwy w hooku/harnessie sa ANGIELSKIE (bu.nazwa): Warrior, Horseman, Archer.
  { name: 'F W14 vs W14, ROZBICIE pierwszego Warrior od tury 2', atk: 'Wojownik:14', def: 'Wojownik:14', teren: 'Rownina', force: 'Warrior', forceRound: 2 },
  { name: 'G W14 vs K8, ROZBICIE Horseman (obrona) od tury 2', atk: 'Wojownik:14', def: 'Konnica:8', teren: 'Rownina', force: 'Horseman', forceRound: 2 },
  { name: 'I K8 (atak) vs W14 (obrona), ROZBICIE Horseman (atak) od tury 2', atk: 'Konnica:8', def: 'Wojownik:14', teren: 'Rownina', force: 'Horseman', forceRound: 2 },
  { name: 'H MUTACJA fullflee: W14 vs W14, ROZBICIE Warrior', atk: 'Wojownik:14', def: 'Wojownik:14', teren: 'Rownina', mut: 'fullflee', force: 'Warrior', forceRound: 2 },
  { name: 'J KONTROLA DETERMINIZMU: powtorzenie A', atk: 'Wojownik:14', def: 'Wojownik:14', teren: 'Rownina' },
  // r4: tryb reczny Z POLECENIAMI GRACZA (attackMove atk przez pole), rozbicie po stronie przeciwnika (def); brod/rzeka; Konnica naturalnie.
  { name: 'L RECZNY+rozkazy: W8 vs W8, ROZBICIE Warrior (def) od tury 2', mode: 'manual', atk: 'Wojownik:8', def: 'Wojownik:8', teren: 'Rownina', force: 'Warrior', forceRound: 2, forceSide: 'def' },
  { name: 'M RECZNY+rozkazy: K8 (atk) vs W14 (def), ROZBICIE Warrior (def) od tury 2', mode: 'manual', atk: 'Konnica:8', def: 'Wojownik:14', teren: 'Rownina', force: 'Warrior', forceRound: 2, forceSide: 'def' },
  { name: 'N BROD: W14 vs W14, ROZBICIE Warrior od tury 2', atk: 'Wojownik:14', def: 'Wojownik:14', teren: 'Rownina', tiles: 'brod', force: 'Warrior', forceRound: 2 },
  { name: 'O RZEKA (brody co 5. wiersz): W14 vs W14, ROZBICIE Warrior od tury 2', atk: 'Wojownik:14', def: 'Wojownik:14', teren: 'Rownina', tiles: 'rzeka', force: 'Warrior', forceRound: 2 },
  { name: 'P KONNICA NATURALNIE: K10 vs K6 (bez wymuszenia)', atk: 'Konnica:10', def: 'Konnica:6', teren: 'Rownina' },
  { name: 'K TRYB RECZNY (FLEE-MANUAL): Warrior rozbity w turze 1', manual: true, atk: 'Wojownik:6', def: 'Wojownik:6', teren: 'Rownina', route: 'Warrior' },
];

(async () => {
  const only = process.env.FVP_ONLY ? new Set(process.env.FVP_ONLY.split(',').map(Number)) : null;
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: exe, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const out = { generatedAt: new Date().toISOString(), mode: MODE, seeds: SEEDS, runs: [] };
  try {
    for (let ci = 0; ci < CASES.length; ci++) {
      if (only && !only.has(ci)) continue;
      const c = CASES[ci];
      for (const seed of SEEDS) {
        const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
        const errors = []; page.on('pageerror', e => errors.push(e.message));
        const qs = new URLSearchParams({ atk: c.atk, def: c.def, seed: String(seed), teren: c.teren, mode: c.mode || MODE });
        if (c.force) { qs.set('force', c.force); qs.set('forceRound', String(c.forceRound)); if (c.forceSide) qs.set('forceSide', c.forceSide); }
        if (c.mut) qs.set('mut', c.mut);
        if (c.tiles) qs.set('tiles', c.tiles);
        // Tryb reczny: istniejacy harness FLEE-MANUAL (battle-flee-manual-browser-entry.ts): route = rozbicie w turze 1, reczne sterowanie (bez rozkazow gracza).
        const entry = c.manual ? 'battle-flee-manual-browser-entry.html' : 'battle-flee-vs-pursuer-browser-entry.html';
        if (c.manual) { qs.delete('mode'); qs.set('route', c.route); qs.set('rounds', '6'); }
        const t0 = Date.now();
        await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/${entry}?${qs}`, { waitUntil: 'load', timeout: 60000 });
        await page.waitForFunction(() => window.__e2e?.ready === true, undefined, { timeout: 60000 });
        let timedOut = false;
        try { await page.waitForFunction(() => window.__e2e.done === true, undefined, { timeout: MAX_MS, polling: 500 }); } catch { timedOut = true; }
        const res = await page.evaluate(() => window.__e2e.result);
        await page.close();
        const run = { idx: ci, case: c.name, atk: c.atk, def: c.def, teren: c.teren, mut: c.mut || null, force: c.force || null,
          seed, timedOut, errors, sec: Math.round((Date.now() - t0) / 1000),
          winner: res ? res.winner : null, rounds: res ? res.round : null, forced: res ? res.forced : null, tiles: res ? res.tiles : null,
          moves: res ? (res.moves || res.log || []) : [], plans: res ? (res.plans || []) : [], adv: res ? (res.adv || []) : [],
          mnoznik: res ? res.mnoznik : null, tilesOverride: res ? res.tilesOverride : null, manual: c.manual ? res : null, snaps: res ? (res.snaps || null) : null, manualInfo: res ? (res.manualInfo || null) : null };
        out.runs.push(run);
        console.log(JSON.stringify({ case: c.name, seed, winner: run.winner, rounds: run.rounds, sec: run.sec, timedOut, errors: errors.length, moves: run.moves.length, plans: run.plans.length }));
      }
      // zapis po kazdym przypadku (odpornosc na przerwanie)
      fs.writeFileSync(OUT, JSON.stringify(out));
    }
  } finally { await browser.close(); await server.close(); }
  fs.writeFileSync(OUT, JSON.stringify(out));
  console.log('WROTE ' + OUT);
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });

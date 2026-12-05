'use strict';
// R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (runda 1): POMIAR na zywo, zero zmian gry.
// Prawdziwa bitwa 3D w Chromium; dla kazdej tury i kazdej jednostki zapisuje liczbe heksow (krokow _doMove).
// Usage (z gra/): node tools/battle-flee-vs-pursuer-measure.cjs <OUT_JSON>
// Env: FVP_MAX_MS=280000  FVP_SEEDS=1,2,3,4,5
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const root = path.resolve(__dirname, '..');
const exe = [process.env.CHROMIUM_PATH, (require('./_chrome-path.cjs').resolveChromePath() || '/usr/bin/chromium')].find(p => p && fs.existsSync(p));
const MAX_MS = Number(process.env.FVP_MAX_MS || 280000);
const SEEDS = (process.env.FVP_SEEDS || '1,2,3,4,5').split(',').map(Number);
const MODE = process.env.FVP_MODE || 'skip'; // skip = przewiniecie (ta sama symulacja); watch = tryb AUTO sceniczny
const OUT = process.argv[2];
if (!OUT) { console.error('usage: node tools/battle-flee-vs-pursuer-measure.cjs <OUT_JSON>'); process.exit(2); }

const CASES = [
  { name: 'Wojownik vs Wojownik (rownina)', atk: 'Wojownik:14', def: 'Wojownik:14' },
  { name: 'Wojownik vs Konnica (rownina)', atk: 'Konnica:8', def: 'Wojownik:14' },
  { name: 'Wojownik (obrona, zrootowany) vs Wojownik 20 (atak)', atk: 'Wojownik:20', def: 'Wojownik:10' },
];

// Podsumowanie jednej bitwy: per uciekinier (routed) i per zwyciezca (nie-zrootowany, strona zwyciezajaca)
function summarize(res) {
  const byUnit = {};
  for (const m of res.moves) {
    const u = (byUnit[m.id] ??= { id: m.id, nazwa: m.nazwa, side: m.side, normal: m.normal, fleeCap: m.fleeCap,
      firstRoutedRound: null, perRound: {}, routedMovesBeforeRoutedFlag: 0 });
    const key = String(m.round);
    u.perRound[key] = (u.perRound[key] ?? 0) + 1;
    if (m.routed && u.firstRoutedRound === null) u.firstRoutedRound = m.round;
  }
  const units = Object.values(byUnit).map(u => ({
    ...u,
    maxPerRound: Math.max(0, ...Object.values(u.perRound)),
    totalSteps: Object.values(u.perRound).reduce((a, b) => a + b, 0),
  }));
  const fleeing = units.filter(u => u.firstRoutedRound !== null);
  const winnerSide = res.winner === 'atakujacy' ? 'atk' : res.winner === 'obronca' ? 'def' : null;
  const winners = units.filter(u => u.side === winnerSide && u.firstRoutedRound === null);
  return { round: res.round, winner: res.winner, fleeing, winners, units };
}

(async () => {
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: exe, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const out = { generatedAt: new Date().toISOString(), runs: [] };
  try {
    for (const c of CASES) {
      for (const seed of SEEDS) {
        const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
        const errors = []; page.on('pageerror', e => errors.push(e.message));
        const qs = `atk=${encodeURIComponent(c.atk)}&def=${encodeURIComponent(c.def)}&seed=${seed}&teren=Rownina&mode=${MODE}`;
        await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/tools/battle-flee-vs-pursuer-browser-entry.html?${qs}`, { waitUntil: 'load', timeout: 60000 });
        await page.waitForFunction(() => window.__e2e?.ready === true, undefined, { timeout: 60000 });
        let timedOut = false;
        try { await page.waitForFunction(() => window.__e2e.done === true, undefined, { timeout: MAX_MS, polling: 500 }); } catch { timedOut = true; }
        const res = await page.evaluate(() => window.__e2e.result);
        await page.close();
        const run = { case: c.name, atk: c.atk, def: c.def, seed, timedOut, errors, summary: res ? summarize(res) : null, rawMoves: res ? res.moves : [] };
        out.runs.push(run);
        if (res) {
          const s = run.summary;
          console.log(JSON.stringify({ case: c.name, seed, winner: s.winner, rounds: s.round, timedOut, errors,
            fleeing: s.fleeing.map(u => ({ id: u.id, nazwa: u.nazwa, normal: u.normal, cap: u.fleeCap, firstRouted: u.firstRoutedRound, maxPerRound: u.maxPerRound, total: u.totalSteps })),
            winners: s.winners.map(u => ({ id: u.id, nazwa: u.nazwa, normal: u.normal, maxPerRound: u.maxPerRound, total: u.totalSteps })) }));
        } else {
          console.log(JSON.stringify({ case: c.name, seed, timedOut, errors, note: 'brak wyniku' }));
        }
      }
    }
  } finally { await browser.close(); await server.close(); }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log('WROTE ' + OUT);
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });

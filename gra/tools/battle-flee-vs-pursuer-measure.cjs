'use strict';
// R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (runda 1, poprawka obrony r2): POMIAR na zywo, zero zmian gry.
// Prawdziwa bitwa 3D w Chromium; dla kazdej tury i kazdej jednostki zapisuje liczbe heksow (krokow _doMove).
// Poprawki wg zarzutow Evaluatora: (1) maxPerRound uciekiniera liczony TYLKO z ruchow zrootowanych (routed=true);
// (3) dodatkowa, NIEZALEZNA od _fleeMovePointsFor kontrola: limit z danych (data/units.json "Ruch w bitwie (heksy)" x
// data/combat-params.json ucieczka.mnoznik_ruchu, floor, min 1) -- porownanie z wartoscia z danych, nie z gry.
// (5) dodatkowe przypadki: konnica i lucznik jako UCIEKAJACY obrońca.
// Usage (z gra/): node tools/battle-flee-vs-pursuer-measure.cjs <OUT_JSON>
// Env: FVP_MAX_MS=280000  FVP_SEEDS=1,2,3,4,5  FVP_MODE=skip|watch
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { createServer } = require('vite');
const root = path.resolve(__dirname, '..');
const unitsRows = JSON.parse(fs.readFileSync(path.join(root, 'data', 'units.json'), 'utf8'));
const combatParams = JSON.parse(fs.readFileSync(path.join(root, 'data', 'combat-params.json'), 'utf8'));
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
  { name: 'Wojownik (atak) vs Konnica (obrona, UCIEKA konnica)', atk: 'Wojownik:14', def: 'Konnica:8' },
  { name: 'Wojownik (atak) vs Lucznik (obrona, UCIEKA lucznik)', atk: 'Wojownik:14', def: 'Lucznik:10' },
  { name: 'Wojownik:20 (atak) vs Konnica:4 (obrona, UCIEKA konnica, przegrywa)', atk: 'Wojownik:20', def: 'Konnica:4' },
];

const MNOZNIK = Number(combatParams.ucieczka.mnoznik_ruchu);
// Limit z DANYCH (niezalezny od gry): floor(bazowy ruch z units.json * mnoznik), min 1.
// Hook zapisuje nazwe ANGIELSKA (ru.bu.nazwa = "Warrior", "Horseman", "Archer"), wiec dopasowanie po kolumnie "Nazwa EN" albo "Jednostka".
function dataFleeCap(nazwa) {
  const row = unitsRows.find(r => r['Nazwa EN'] === nazwa || r['Jednostka'] === nazwa);
  if (!row) return { base: null, cap: null };
  const base = Number(row['Ruch w bitwie (heksy)']);
  return { base, cap: Math.max(1, Math.floor(base * MNOZNIK)) };
}

// Podsumowanie jednej bitwy. Uciekinier = jednostka z co najmniej jednym ruchem routed=true.
// Liczby per tura dla uciekiniera liczone WYLACZNIE z ruchow zrootowanych (poprawka zarzutu 1).
function summarize(res) {
  const byUnit = {};
  for (const m of res.moves) {
    const u = (byUnit[m.id] ??= { id: m.id, nazwa: m.nazwa, side: m.side, normal: m.normal, fleeCap: m.fleeCap,
      firstRoutedRound: null, perRoundAll: {}, perRoundRouted: {} });
    const key = String(m.round);
    u.perRoundAll[key] = (u.perRoundAll[key] ?? 0) + 1;
    if (m.routed) {
      u.perRoundRouted[key] = (u.perRoundRouted[key] ?? 0) + 1;
      if (u.firstRoutedRound === null) u.firstRoutedRound = m.round;
    }
  }
  const units = Object.values(byUnit).map(u => {
    const { base, cap } = dataFleeCap(u.nazwa);
    const routedVals = Object.values(u.perRoundRouted);
    return {
      ...u,
      maxRoutedPerRound: Math.max(0, ...routedVals),
      routedUnitRounds: routedVals.length,
      totalAllSteps: Object.values(u.perRoundAll).reduce((a, b) => a + b, 0),
      totalRoutedSteps: routedVals.reduce((a, b) => a + b, 0),
      dataBase: base,
      dataCap: cap,
      // roznica miedzy mnoznikiem silnika (civ/teren) a danymi: gdy != 0, limit z danych nie jest porownywalny 1:1
      normalVsDataDelta: base === null ? null : u.normal - base,
      // zarzut 3: kontrola niezalezna od gry -- ile rund zrootowanych przekracza limit z danych
      roundsAboveDataCap: cap === null ? null : routedVals.filter(v => v > cap).length,
      // kontrola samoodniesieniowa (dla porownania z raportem): ile rund przekracza fleeCap z gry
      roundsAboveGameCap: routedVals.filter(v => v > u.fleeCap).length,
    };
  });
  const fleeing = units.filter(u => u.firstRoutedRound !== null);
  const winnerSide = res.winner === 'atakujacy' ? 'atk' : res.winner === 'obronca' ? 'def' : null;
  // UWAGA: zwyciezcy STOJACY (bez ruchu w danej turze) nie sa rejestrowani przez hook _doMove -- to znane ograniczenie.
  const winners = units.filter(u => u.side === winnerSide && u.firstRoutedRound === null);
  return { round: res.round, winner: res.winner, fleeing, winners, units };
}

(async () => {
  const server = await createServer({ root, configFile: path.join(root, 'vite.config.ts'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false } });
  await server.listen();
  const browser = await chromium.launch({ headless: true, executablePath: exe, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const out = { generatedAt: new Date().toISOString(), mode: MODE, mnoznik: MNOZNIK, runs: [] };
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
            fleeing: s.fleeing.map(u => ({ id: u.id, nazwa: u.nazwa, normal: u.normal, dataBase: u.dataBase, cap: u.fleeCap, dataCap: u.dataCap,
              firstRouted: u.firstRoutedRound, maxRoutedPerRound: u.maxRoutedPerRound, routedUnitRounds: u.routedUnitRounds,
              roundsAboveGameCap: u.roundsAboveGameCap, roundsAboveDataCap: u.roundsAboveDataCap, totalRoutedSteps: u.totalRoutedSteps })),
            winners: s.winners.map(u => ({ id: u.id, nazwa: u.nazwa, normal: u.normal, maxPerRound: Math.max(0, ...Object.values(u.perRoundAll)), total: u.totalAllSteps })) }));
        } else {
          console.log(JSON.stringify({ case: c.name, seed, timedOut, errors, note: 'brak wyniku' }));
        }
      }
    }
  } finally { await browser.close(); await server.close(); }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log('WROTE ' + OUT);
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });

'use strict';
// R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (runda 4): analiza surowego JSON z battle-flee-vs-pursuer-measure.cjs
// dla przypadkow BEZ planow (tryb reczny z rozkazami gracza, brod/rzeka, Konnica naturalnie). Zero zmian gry.
// Parowanie (przyblizenie, bo w trybie recznym brak planow/celu): uciekinier w rundzie R -> NAJBLIZSZY (Manhattan, pozycje z migawki
// poczatku rundy) zywy NIEUCIEKAJACY wrog; heksy = liczba krokow _doMove tej jednostki w rundzie R (kazdy krok = 1 heks).
// Limit uciekiniera z DANYCH: floor(units.json "Ruch w bitwie (heksy)" x combat-params ucieczka.mnoznik_ruchu), min 1.
// Usage (z gra/): node tools/battle-flee-vs-pursuer-analyze-r4.cjs <RAW_JSON> [<RAW_JSON>...]
const fs = require('node:fs');
const path = require('node:path');
const dataDir = path.resolve(__dirname, '..', 'data');
const units = JSON.parse(fs.readFileSync(path.join(dataDir, 'units.json'), 'utf8'));
const combat = JSON.parse(fs.readFileSync(path.join(dataDir, 'combat-params.json'), 'utf8'));
const MN = Number(combat.ucieczka.mnoznik_ruchu);
const normalOf = n => { const r = units.find(x => x['Nazwa EN'] === n || x['Jednostka'] === n); return r ? Number(r['Ruch w bitwie (heksy)']) : NaN; };
const limit = n => Math.max(1, Math.floor(normalOf(n) * MN));
const man = (a, b) => Math.abs(a.q - b.q) + Math.abs(a.r - b.r);

const cases = {};
for (const f of process.argv.slice(2)) {
  const raw = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const run of raw.runs) (cases[run.case] ??= []).push(run);
}
const out = {};
for (const [name, runs] of Object.entries(cases)) {
  const R = { battles: runs.length, seeds: runs.map(r => r.seed), timeouts: runs.filter(r => r.timedOut).length, pageErrors: runs.reduce((a, r) => a + r.errors.length, 0),
    winners: {}, fleeUnitRounds: 0, fleeMaxHexes: 0, overLimit: 0, fleeHexesDist: {},
    pairs: 0, fleeMore: 0, fleeEqual: 0, fleeLess: 0, fleeMoreReasons: { 'zwyciezca stoi w kontakcie wrecz': 0, 'zwyciezca stoi bez kontaktu': 0, 'zwyciezca idzie, ale mniej': 0 },
    pursuerHexesSum: 0, fleeHexesSum: 0, noEnemyLeft: 0, noSnap: 0,
    winnerMoverCounts: { moved: 0, stood: 0 }, manualInfo: [] };
  for (const run of runs) {
    R.winners[run.winner] = (R.winners[run.winner] || 0) + 1;
    if (run.manualInfo) R.manualInfo.push({ seed: run.seed, ...run.manualInfo });
    const moves = run.moves || [];
    const snaps = run.snaps || {};
    const steps = new Map(); // `${round}|${id}` -> {n, first, routed, nazwa, side}
    for (const m of moves) {
      const k = `${m.round}|${m.id}`;
      const e = steps.get(k) || { n: 0, first: m.from, routed: m.routed, nazwa: m.nazwa, side: m.side, id: m.id, round: m.round };
      e.n++; steps.set(k, e);
    }
    for (const e of steps.values()) {
      if (!e.routed) continue;
      R.fleeUnitRounds++;
      R.fleeMaxHexes = Math.max(R.fleeMaxHexes, e.n);
      R.fleeHexesDist[e.n] = (R.fleeHexesDist[e.n] || 0) + 1;
      if (e.n > limit(e.nazwa)) R.overLimit++;
      const snap = snaps[e.round];
      if (!snap) { R.noSnap++; continue; }
      const me = { q: e.first[0], r: e.first[1] };
      const enemies = snap.filter(u => u.side !== e.side && !u.routed);
      if (!enemies.length) { R.noEnemyLeft++; continue; }
      let best = enemies[0]; for (const u of enemies) if (man(u, me) < man(best, me)) best = u;
      const pe = steps.get(`${e.round}|${best.id}`);
      const pn = pe ? pe.n : 0;
      R.pairs++; R.fleeHexesSum += e.n; R.pursuerHexesSum += pn;
      if (e.n > pn) {
        R.fleeMore++;
        const contact = snap.some(u => u.side !== best.side && !u.routed && man(u, best) === 1);
        if (pn === 0) R.fleeMoreReasons[contact ? 'zwyciezca stoi w kontakcie wrecz' : 'zwyciezca stoi bez kontaktu']++;
        else R.fleeMoreReasons['zwyciezca idzie, ale mniej']++;
      } else if (e.n === pn) R.fleeEqual++; else R.fleeLess++;
    }
    // Zwyciezcy: ile jednostek-rund z ruchem vs bez (z migawek)
    for (const [rn, snap] of Object.entries(snaps)) {
      for (const u of snap) { if (u.routed) continue; if (steps.get(`${rn}|${u.id}`)) R.winnerMoverCounts.moved++; else R.winnerMoverCounts.stood++; }
    }
  }
  R.avgFleeHexes = R.pairs ? +(R.fleeHexesSum / R.pairs).toFixed(2) : null;
  R.avgPursuerHexes = R.pairs ? +(R.pursuerHexesSum / R.pairs).toFixed(2) : null;
  R.fleeMorePct = R.pairs ? +(100 * R.fleeMore / R.pairs).toFixed(1) : null;
  out[name] = R;
}
console.log(JSON.stringify(out, null, 1));

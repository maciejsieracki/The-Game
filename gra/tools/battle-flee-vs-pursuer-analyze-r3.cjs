'use strict';
// R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (runda 3): analiza surowego wyjscia
// battle-flee-vs-pursuer-measure.cjs. Zero zmian gry. Liczby wylacznie z surowego JSON.
// Limit z DANYCH: floor(units.json "Ruch w bitwie (heksy)" x combat-params.json ucieczka.mnoznik_ruchu), min 1.
// Usage (z gra/): node tools/battle-flee-vs-pursuer-analyze-r3.cjs <RAW_JSON>
const fs = require('node:fs');
const path = require('node:path');
const raw = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const dataDir = path.resolve(__dirname, '..', 'data');
const units = JSON.parse(fs.readFileSync(path.join(dataDir, 'units.json'), 'utf8'));
const combat = JSON.parse(fs.readFileSync(path.join(dataDir, 'combat-params.json'), 'utf8'));
const MNOZNIK_DATA = Number(combat.ucieczka.mnoznik_ruchu);
const TERR = ['Rownina', 'Las', 'Wzgorza', 'Rzeka', 'Brod', 'Skaly', 'Mur', 'Brama'];
const rowFor = n => units.find(x => x['Nazwa EN'] === n || x['Jednostka'] === n);
const normalOf = n => { const r = rowFor(n); return r ? Number(r['Ruch w bitwie (heksy)']) : NaN; };
const limitFrom = (normal, mult) => Math.max(1, Math.floor(normal * mult));

const byCase = {};
for (const run of raw.runs) {
  const C = (byCase[run.case] ??= { runs: [], timeouts: 0, errors: 0, tiles: {}, tilesOverride: run.tilesOverride, mnoznik: run.mnoznik });
  C.runs.push(run);
  if (run.timedOut) C.timeouts++;
  C.errors += run.errors.length;
}

const out = {};
for (const [name, C] of Object.entries(byCase)) {
  const row = { battles: C.runs.length, seeds: C.runs.map(r => r.seed), timeouts: C.timeouts, pageErrors: C.errors,
    winners: {}, fleeUnitRounds: 0, fleeSteps: 0, fleeMaxPerRound: 0, breachesDataLimit: 0, breachesRuntimeLimit: 0,
    fleeNormalMismatch: 0, pairs: 0, pairsFleeMoreThanPursuer: 0, pairReasons: {}, holdsWithRoutedAlive: 0,
    holdCauses: {}, holdIntentKinds: {}, terrainShare: {}, mnoznikSeen: new Set() };
  for (const run of C.runs) {
    row.winners[run.winner] = (row.winners[run.winner] || 0) + 1;
    row.mnoznikSeen.add(String(run.mnoznik));
    if (run.tiles) {
      const tot = Object.values(run.tiles).reduce((a, b) => a + b, 0);
      for (const [k, v] of Object.entries(run.tiles)) row.terrainShare[TERR[Number(k)] ?? k] = (row.terrainShare[TERR[Number(k)] ?? k] || 0) + v / tot / C.runs.length;
    }
    // Kroki ucieczki per (jednostka, runda)
    const flee = {};
    for (const m of run.moves) {
      if (!m.routed) continue;
      const key = m.id + '|' + m.round;
      flee[key] ??= { n: m.nazwa, normal: m.normal, steps: 0, round: m.round, id: m.id, side: m.side };
      flee[key].steps++;
    }
    for (const f of Object.values(flee)) {
      row.fleeUnitRounds++;
      row.fleeSteps += f.steps;
      row.fleeMaxPerRound = Math.max(row.fleeMaxPerRound, f.steps);
      const normal = normalOf(f.n);
      if (!Number.isFinite(normal)) { row.fleeNormalMismatch++; continue; }
      if (f.steps > limitFrom(normal, MNOZNIK_DATA)) row.breachesDataLimit++;
      if (f.steps > limitFrom(normal, Number(run.mnoznik ?? MNOZNIK_DATA))) row.breachesRuntimeLimit++;
    }
    // Pary: uciekinier vs najblizszy niebity zwyciezca tej strony w tej samej rundzie (plan).
    const planByRoundId = {};
    for (const p of run.plans) planByRoundId[p.round + '|' + p.id] = p;
    const stepsBy = {};
    for (const m of run.moves) { if (m.routed) continue; const k = m.round + '|' + m.id; stepsBy[k] = (stepsBy[k] || 0) + 1; }
    const plansOfRound = {};
    for (const p of run.plans) (plansOfRound[p.round] ??= []).push(p);
    for (const f of Object.values(flee)) {
      const opp = (plansOfRound[f.round] || []).filter(p => p.side !== f.side && !p.routed);
      const fp = planByRoundId[f.round + '|' + f.id];
      if (!fp) continue;
      let best = null, bd = Infinity;
      for (const p of opp) { const d = Math.abs(p.q - fp.q) + Math.abs(p.r - fp.r); if (d < bd) { bd = d; best = p; } }
      if (!best) continue;
      const pursuerSteps = stepsBy[best.round + '|' + best.id] || 0;
      row.pairs++;
      if (f.steps > pursuerSteps) {
        row.pairsFleeMoreThanPursuer++;
        let reason = best.kind === 'hold' ? 'stoi' : best.kind === 'attack' ? 'cios/walka' : 'krotszy ruch';
        if (best.kind === 'hold' && best.intent) {
          if (best.intent.kind === 'attack' && best.claim) reason = 'stoi: pole pierwszego kroku zajete w fali przez sojusznika';
          else if (best.intent.kind === 'attack') reason = 'stoi: intencja ruchu wyzerowana (brak zajetego pola)';
          else reason = 'stoi: planer bez kroku';
        }
        row.pairReasons[reason] = (row.pairReasons[reason] || 0) + 1;
      }
    }
    // Zwyciezcy stojacy przy zywych rozbitych wrogach: przyczyna wg intencji i rezerwacji fali.
    for (const p of run.plans) {
      if (p.kind !== 'hold' || p.routed) continue;
      if (!(p.routedEnemies > 0)) continue;
      row.holdsWithRoutedAlive++;
      const ik = p.intent ? p.intent.kind : 'brak-intencji';
      row.holdIntentKinds[ik] = (row.holdIntentKinds[ik] || 0) + 1;
      let cause;
      if (p.intent && p.intent.kind === 'attack' && p.claim) cause = p.claim.side === p.side ? 'sojusznik zajal pole pierwszego kroku (ta sama fala)' : 'wrog zajal pole (ta sama fala)';
      else if (p.intent && p.intent.kind === 'attack') cause = 'intencja ataku, ruch wyzerowany (kap arbitrazu lub inna blokada)';
      else cause = 'brak intencji ruchu (' + ik + ')';
      row.holdCauses[cause] = (row.holdCauses[cause] || 0) + 1;
    }
  }
  row.mnoznikSeen = [...row.mnoznikSeen];
  out[name] = row;
}

// Determinizm: ten sam przypadek i ziarno powtorzone (A vs J)
const det = [];
const A = Object.entries(byCase).find(([k]) => k.startsWith('A '));
const J = Object.entries(byCase).find(([k]) => k.startsWith('J '));
if (A && J) {
  for (const ra of A[1].runs) {
    const rj = J[1].runs.find(r => r.seed === ra.seed);
    if (!rj) continue;
    det.push({ seed: ra.seed, sameWinner: ra.winner === rj.winner, sameRounds: ra.rounds === rj.rounds,
      sameMoves: ra.moves.length === rj.moves.length, A: [ra.winner, ra.rounds, ra.moves.length], J: [rj.winner, rj.rounds, rj.moves.length] });
  }
}

const summary = { cases: out, determinism: { pairsCompared: det.length, identicalMoveCount: det.filter(d => d.sameMoves).length,
  identicalWinnerAndRounds: det.filter(d => d.sameWinner && d.sameRounds).length, detail: det } };
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));

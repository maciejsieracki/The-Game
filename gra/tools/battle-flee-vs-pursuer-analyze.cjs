'use strict';
// R-WEB-BATTLE-FLEE-SPEED-VS-PURSUER-REGULAR-UNIT-Q1 (runda 2): analiza surowego wyjscia
// battle-flee-vs-pursuer-measure.cjs. Zero zmian gry. Liczby liczone z rawMoves (kazdy krok _doMove)
// i plans (kazdy plan fali AUTO, takze stojacych), limit z DANYCH (units.json x combat-params.json).
// Usage (z gra/): node tools/battle-flee-vs-pursuer-analyze.cjs <RAW_JSON> [SUMMARY_JSON]
const fs = require('node:fs');
const path = require('node:path');
const raw = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const dataDir = path.resolve(__dirname, '..', 'data');
const units = JSON.parse(fs.readFileSync(path.join(dataDir, 'units.json'), 'utf8'));
const combat = JSON.parse(fs.readFileSync(path.join(dataDir, 'combat-params.json'), 'utf8'));
const MNOZNIK = Number(combat.ucieczka.mnoznik_ruchu);
const rowFor = n => units.find(x => x['Nazwa EN'] === n || x['Jednostka'] === n);
const TERRAIN = ['Rownina', 'Las', 'Wzgorza', 'Rzeka', 'Bród', 'Skały', 'Mur', 'Brama'];

const cases = {};
const dist = (o, k) => { o[k] = (o[k] || 0) + 1; };
for (const run of raw.runs) {
  const C = (cases[run.case] ??= { seeds: [], battles: 0, timeouts: 0, pageErrors: 0, flee: {}, fleeUnitRounds: 0,
    fleeSteps: 0, fleeMax: 0, breaches: 0, pairs: 0, fOutpaces: 0, reasons: {}, holds: 0, holdKinds: {}, holdAdjacent: 0,
    winMoveSteps: 0, winMoveRounds: 0, winMax: 0, winSteps: {}, terrain: {}, forcedNote: null, holdOpen: {} });
  C.seeds.push(run.seed); C.battles++;
  if (run.timedOut) C.timeouts++;
  C.pageErrors += run.errors.length;
  if (run.forced) C.forcedNote = `${run.force} strona ${run.forced.side} od tury ${run.forced.round}`;
  const winSide = run.winner === 'atakujacy' ? 'atk' : run.winner === 'obronca' ? 'def' : null;
  if (run.tiles) {
    const tot = Object.values(run.tiles).reduce((a, b) => a + b, 0);
    for (const [k, v] of Object.entries(run.tiles)) C.terrain[TERRAIN[Number(k)] ?? k] = (C.terrain[TERRAIN[Number(k)] ?? k] || 0) + v / tot / 1;
  }
  // kroki per jednostka i runda (wszystkie oraz zrootowane)
  const U = {};
  for (const m of run.moves) {
    const u = (U[m.id] ??= { nazwa: m.nazwa, side: m.side, normal: m.normal, all: {}, routed: {}, firstRouted: null, from: {} });
    u.all[m.round] = (u.all[m.round] || 0) + 1;
    if (m.routed) {
      u.routed[m.round] = (u.routed[m.round] || 0) + 1;
      if (u.firstRouted === null) u.firstRouted = m.round;
    }
    u.from[m.round] ??= m.from;
  }
  // plany per jednostka i runda (pierwszy wpis w rundzie)
  const P = {};
  for (const p of run.plans) {
    const key = p.id + '@' + p.round;
    if (!P[key]) P[key] = p;
  }
  const planAt = (id, round) => P[id + '@' + round];
  // zwyciezcy: statystyka planow
  for (const p of run.plans) {
    if (p.side !== winSide) continue;
    if (p.kind === 'hold') {
      C.holds++; dist(C.holdKinds, p.kind);
      if (p.adjEnemies > 0) C.holdAdjacent++;
      dist(C.holdOpen, `${p.adjEnemies > 0 ? 'kontakt' : 'bez kontaktu'}; krok ku wrogowi: ${p.openDir}; rozbitych wrogow zywych: ${p.routedEnemies > 0 ? 'tak' : 'nie'}; zatrzask=${p.meleeLatched}`);
    }
  }
  for (const [id, u] of Object.entries(U)) {
    const base = (rowFor(u.nazwa) || {})['Ruch w bitwie (heksy)'];
    const b = Number(base);
    const cap = Number.isFinite(b) ? Math.max(1, Math.floor(b * MNOZNIK)) : null;
    if (u.firstRouted !== null) {
      const key = `${u.nazwa} (strona ${u.side})`;
      const F = (C.flee[key] ??= { normal: u.normal, base: b, cap, unitRounds: 0, steps: 0, max: 0, breaches: 0 });
      for (const [rk, v] of Object.entries(u.routed)) {
        F.unitRounds++; F.steps += v; F.max = Math.max(F.max, v);
        if (cap !== null && v > cap) F.breaches++;
        C.fleeUnitRounds++; C.fleeSteps += v; C.fleeMax = Math.max(C.fleeMax, v);
        if (cap !== null && v > cap) C.breaches++;
        // para: najblizszy zwyciezca w tej rundzie (po pozycji z planu)
        const round = Number(rk);
        const fp = planAt(id, round);
        const fpos = fp ? [fp.q, fp.r] : u.from[round];
        if (!fpos) continue;
        let best = null;
        for (const p of run.plans) {
          if (p.round !== round || p.side !== winSide || p.id === id || p.routed) continue;
          const d = Math.abs(p.q - fpos[0]) + Math.abs(p.r - fpos[1]);
          if (!best || d < best.d) best = { p, d };
        }
        if (!best) continue;
        const wId = best.p.id;
        const wSteps = (U[wId]?.all[round]) || 0;
        C.pairs++;
        if (v > wSteps) C.fOutpaces++;
        const w = best.p;
        let reason;
        if (w.kind === 'attack') reason = 'cios (atak)';
        else if (w.adjEnemies > 0) reason = 'w kontakcie wrecz bez ciosu (sasiad wrogi)';
        else if (w.kind === 'hold') reason = `stoi bez kontaktu, krok ku wrogowi: ${w.openDir}, rozbici wrogowie zywi: ${w.routedEnemies > 0 ? 'tak' : 'nie'}`;
        else if (wSteps < w.moveLeft) reason = `ruch krotszy niz pula, zatrzask=${w.meleeLatched}, krok ku wrogowi: ${w.openDir}`;
        else reason = 'ruch pelna pula';
        if (v > wSteps) dist(C.reasons, reason);
      }
      if (u.normal !== b) F.normalNotBase = true;
    } else if (u.side === winSide) {
      for (const v of Object.values(u.all)) {
        C.winMoveRounds++; C.winMoveSteps += v; C.winMax = Math.max(C.winMax, v);
        dist(C.winSteps, v);
      }
    }
  }
}

const f2 = (s, n) => (n ? (s / n).toFixed(2) : '-');
const summary = {};
for (const [name, C] of Object.entries(cases)) {
  const terr = Object.entries(C.terrain).map(([k, v]) => `${k} ${(100 * v / C.battles).toFixed(0)}%`).join(', ');
  summary[name] = { battles: C.battles, seeds: C.seeds, timeouts: C.timeouts, pageErrors: C.pageErrors, forced: C.forcedNote,
    fleeUnitRounds: C.fleeUnitRounds, fleeAvg: f2(C.fleeSteps, C.fleeUnitRounds), fleeMax: C.fleeMax, breaches: C.breaches,
    pairs: C.pairs, fOutpaces: C.fOutpaces, reasons: C.reasons, holds: C.holds, holdKinds: C.holdKinds, holdAdjacent: C.holdAdjacent,
    winnerAvg: f2(C.winMoveSteps, C.winMoveRounds), winnerMax: C.winMax, winnerStepDist: C.winSteps, terrain: terr };
  console.log(`\n== ${name} | bitwy ${C.battles} (seeds ${C.seeds.join(',')}) | timeouts ${C.timeouts} | pageerrors ${C.pageErrors}${C.forcedNote ? ' | ROZBICIE: ' + C.forcedNote : ''}`);
  console.log(`   teren (udzial heksow, srednio): ${terr}`);
  for (const [k, F] of Object.entries(C.flee)) {
    console.log(`   UCIEKA ${k}: normal=${F.normal} dane_base=${F.base} limit_z_danych=${F.cap} jednostkotur=${F.unitRounds} srednio=${f2(F.steps, F.unitRounds)} max=${F.max} przekroczen=${F.breaches}`);
  }
  console.log(`   ZWYCIEZCA (kroki na jednostkoture z ruchem): ${C.winMoveRounds} szt., srednio ${f2(C.winMoveSteps, C.winMoveRounds)}, max ${C.winMax}`);
  console.log(`   PARY (najblizszy zwyciezca tej samej tury): ${C.pairs}; uciekinier przebyl WIECEJ niz para: ${C.fOutpaces}`);
  console.log(`   POWODY (tury, w ktorych uciekinier > para): ${JSON.stringify(C.reasons)}`);
  console.log(`   PLANY ZWYCIEZCOW stojacych (hold): ${C.holds}, z sasiadem wrogim: ${C.holdAdjacent}, rodzaje: ${JSON.stringify(C.holdKinds)}`);
  console.log(`   STOJACY ZWYCIEZCY wg kroku ku wrogowi: ${JSON.stringify(C.holdOpen)}`);
}
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(summary, null, 1));

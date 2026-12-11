'use strict';
// R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 r5: agregacja wynikow battle-after-strike-test (AS_JSON) per scenariusz i strona.
// Uzycie: node tools/battle-sideways-afterstrike-agg.cjs plik1.json [plik2.json ...]
const fs = require('node:fs');
const files = process.argv.slice(2);
const rows = files.flatMap(f => JSON.parse(fs.readFileSync(f, 'utf8')));
const by = {};
for (const r of rows) {
  const sc = r.label.split('/')[0];
  for (const side of ['atk', 'def']) {
    const k = sc + '|' + side;
    const a = (by[k] ||= { bitew: 0, kont: 0, ruszyl: 0, krokiPoCiosie: 0, zawrocenia: 0, kroki: 0, ku_nast_bez_zysku: 0, front: 0, flank: 0, rear: 0, rounds: 0, wins: 0 });
    a.bitew++;
    const cs = r.conts.filter(c => c.side === side);
    a.kont += cs.length;
    a.ruszyl += cs.filter(c => c.steps.length > 0).length;
    a.krokiPoCiosie += r.postSteps[side];
    a.zawrocenia += r.turnarounds[side];
    a.kroki += r.steps[side];
    a.ku_nast_bez_zysku += r.postStepsTowardNext[side];
    a.front += r.blowsByArc[side].front; a.flank += r.blowsByArc[side].flank; a.rear += r.blowsByArc[side].rear;
    a.rounds += r.rounds || 0;
    if (r.winner === side) a.wins++;
  }
}
console.log('scenariusz|strona', 'bitew kont ruszyl krokiPoCiosie zawrocenia/kroki ku_nast_bez_zysku ciosy(front/bok/tyl) sredniaRund wygrane');
let tot = { atk: { kont: 0, ruszyl: 0, krokiPoCiosie: 0, zawrocenia: 0, kroki: 0, ku: 0, front: 0, flank: 0, rear: 0 }, def: { kont: 0, ruszyl: 0, krokiPoCiosie: 0, zawrocenia: 0, kroki: 0, ku: 0, front: 0, flank: 0, rear: 0 } };
for (const [k, a] of Object.entries(by)) {
  console.log(k, a.bitew, a.kont, a.ruszyl, a.krokiPoCiosie, `${a.zawrocenia}/${a.kroki}`, a.ku_nast_bez_zysku, `${a.front}/${a.flank}/${a.rear}`, (a.rounds / a.bitew).toFixed(1), a.wins);
  const s = k.split('|')[1]; const t = tot[s];
  t.kont += a.kont; t.ruszyl += a.ruszyl; t.krokiPoCiosie += a.krokiPoCiosie; t.zawrocenia += a.zawrocenia; t.kroki += a.kroki; t.ku += a.ku_nast_bez_zysku; t.front += a.front; t.flank += a.flank; t.rear += a.rear;
}
console.log('RAZEM', JSON.stringify(tot));
for (const s of ['atk', 'def']) { const t = tot[s]; const b = t.front + t.flank + t.rear; console.log(s, 'udzial ciosow z boku/tylu', ((t.flank + t.rear) / (b || 1) * 100).toFixed(1) + '%', 'zawrocenia/100 krokow', (t.zawrocenia / (t.kroki || 1) * 100).toFixed(1)); }

'use strict';
// Test czerwony->zielony dla patcha P1 (R-WEB-DIAG-BATTLE-SIEGE-STALL r3, obrona r3, zarzut 1).
// usage: node r3-p1-red-green.cjs <dir-base> <dir-p1>
// Wyniki: base-seedN.json (B7 bez zmian) i p1-seedN.json (B7 + patch P1), zapisane przez drive-r3.cjs
// (mode=skip, siege=1, atkhp=1, defhp=0.04, preset oblezenie_duze, mur zbudowany).
// Asercje. Wynik bitwy na ziarnie 1 NIE jest asercja: remis na ziarnie 1 wynika z reguly muru (raport pkt 7).
//   A1 (ziarna 3,5): atakujacy wygrywa przed runda 40.      Baza: CZERWONA (remis 150). P1: ZIELONA.
//   A2 (ziarna 1,3,5): co najmniej 3 rozne jednostki atakujacego strzelaja i co najmniej 5 strzalow.
//                                                            Baza: CZERWONA (seed 1: 1 strzelec, 4 strzaly).
const fs = require('node:fs');
const path = require('node:path');

const [dirBase, dirP1] = process.argv.slice(2);
if (!dirBase || !dirP1) {
  console.error('usage: node r3-p1-red-green.cjs <dir-base> <dir-p1>');
  process.exit(2);
}
const load = (dir, label, seed) => JSON.parse(fs.readFileSync(path.join(dir, `${label}-seed${seed}.json`), 'utf8'));
const shots = rec => (rec.attacks || []).filter(a => String(a.a).startsWith('atk'));
let failures = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? 'GREEN' : 'RED  '} ${name}: ${detail}`);
  if (!ok) failures++;
};

for (const seed of [3, 5]) {
  for (const [label, dir] of [['base', dirBase], ['p1', dirP1]]) {
    const rec = load(dir, label, seed);
    const ok = rec.r.winner === 'atakujacy' && rec.r.rounds < 40;
    check(`A1 ${label} seed${seed} atakujacy wygrywa przed runda 40`, ok,
      `${rec.r.winner}, ${rec.r.rounds} rund, ${rec.r.atkOnMap}/${rec.r.defOnMap}`);
  }
}
for (const seed of [1, 3, 5]) {
  for (const [label, dir] of [['base', dirBase], ['p1', dirP1]]) {
    const rec = load(dir, label, seed);
    const sh = shots(rec);
    const shooters = new Set(sh.map(a => a.a)).size;
    check(`A2 ${label} seed${seed} strzelcy atakujacego`, shooters >= 3 && sh.length >= 5,
      `${shooters} strzelcow, ${sh.length} strzalow`);
  }
}
console.log(failures === 0 ? 'WYNIK: wszystkie asercje zielone' : `WYNIK: ${failures} asercji czerwonych`);
process.exit(failures === 0 ? 0 : 1);

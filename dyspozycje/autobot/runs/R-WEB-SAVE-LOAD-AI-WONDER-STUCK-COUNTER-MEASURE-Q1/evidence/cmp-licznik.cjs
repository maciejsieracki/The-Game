'use strict';
// Porownanie przebiegow z ai-wonder-stuck-measure.cjs (tura po turze).
// Uzycie: node cmp-licznik.cjs <kontrola.json> <porownywany.json> <etykieta>
const fs = require('fs');
const L = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const ctrl = L(process.argv[2]);
const other = L(process.argv[3]);
const label = process.argv[4] || '';
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const turns = Object.keys(ctrl.perTurn).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
console.log('== ' + label);
for (const t of turns) {
  const a = ctrl.perTurn[t];
  const b = other.perTurn[t];
  if (!a || !b) continue;
  const d = [];
  if (!same(a.cities.map((c) => [c.id, c.ownerId, c.q, c.r]), b.cities.map((c) => [c.id, c.ownerId, c.q, c.r]))) d.push('miasta');
  if (!same(a.units, b.units)) d.push('jednostki');
  if (!same(a.treasury, b.treasury)) d.push('skarb');
  if (!same(a.food, b.food)) d.push('zywnosc');
  if (!same(a.stuck, b.stuck)) d.push('licznik');
  if (!same(a.wq, b.wq)) d.push('kolejka');
  console.log(' tura', t, d.length ? d.join(',') : 'ZGODNE');
}

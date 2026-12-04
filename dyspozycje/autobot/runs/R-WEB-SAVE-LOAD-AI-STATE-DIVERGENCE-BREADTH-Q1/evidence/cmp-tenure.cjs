'use strict';
// cmp-tenure.cjs <a.json> <b.json> : porownanie tura po turze (r3).
// Pola: miasta (id, wlasciciel, q, r), civTypeId wlascicieli (ownerId -> civTypeId), jednostki,
// skarb, zapas zywnosci, licznik sasiedztwa (tenure), relacje (status, zaufanie), traktaty, trasy, meta par.
const fs = require('fs');
const [fa, fb] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(fa, 'utf8'));
const B = JSON.parse(fs.readFileSync(fb, 'utf8'));
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const civMap = (s) => {
  const m = {};
  for (const c of s.cities) if (c.civTypeId != null) (m[c.ownerId] = m[c.ownerId] || new Set()).add(c.civTypeId);
  const o = {};
  for (const k of Object.keys(m).sort((a, b) => a - b)) o[k] = [...m[k]].sort().join('|');
  return o;
};
const diff = (x, y) => {
  const d = [];
  if (!same(x.cities.map((c) => [c.id, c.ownerId, c.q, c.r]), y.cities.map((c) => [c.id, c.ownerId, c.q, c.r]))) d.push('miasta');
  if (!same(civMap(x), civMap(y))) d.push('civTypeId');
  if (!same(x.units, y.units)) d.push('jednostki');
  if (!same(x.treasury, y.treasury)) d.push('skarb');
  if (!same(x.food, y.food)) d.push('zapas-zywnosci');
  if (x.diplo && y.diplo) {
    if (!same(x.diplo.rel, y.diplo.rel)) d.push('relacje(status/zaufanie)');
    if (!same(x.diplo.deals, y.diplo.deals)) d.push('traktaty');
    if (!same(x.diplo.trade, y.diplo.trade)) d.push('trasy');
    if (!same(x.diplo.meta, y.diplo.meta)) d.push('meta-par');
  }
  if (x.tenure && y.tenure && !same(x.tenure, y.tenure)) d.push('licznik-sasiedztwa');
  return d;
};
const turns = Object.keys(A.perTurn).filter((k) => /^\d+$/.test(k) && B.perTurn[k]).map(Number).sort((a, b) => a - b);
const out = turns.map((t) => ({ tura: t, roznice: diff(A.perTurn[t], B.perTurn[t]) }));
console.log(out.map((r) => r.tura + ':' + (r.roznice.join('|') || 'ROWNE')).join('  '));

'use strict';
// Porownanie macierzy zapis/wczytanie (R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1), tura po turze.
// Uzycie: node cmp.cjs [katalog z plikami <komorka>-<run>.json]; domyslnie ./out wzgledem tego pliku.
// Pola: miasta (id/wlasciciel/polozenie), jednostki, skarb, zapas zywnosci, civTypeId wlascicieli.
const fs = require('fs');
const path = require('path');
const dir = process.argv[2] || path.join(__dirname, 'out');
const cells = fs.readdirSync(dir).filter((f) => /-control\.json$/.test(f)).map((f) => f.replace(/-control\.json$/, '')).sort();
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const cityKey = (cs) => cs.map((c) => [c.id, c.ownerId, c.q, c.r]);
const civMap = (snap) => {
  const m = {};
  for (const c of snap.cities) if (c.civTypeId != null) (m[c.ownerId] = m[c.ownerId] || new Set()).add(c.civTypeId);
  const o = {}; for (const k in m) o[k] = [...m[k]].sort().join('|');
  return o;
};
function cmp(a, b) {
  const d = [];
  if (!same(cityKey(a.cities), cityKey(b.cities))) d.push('miasta');
  if (!same(a.units, b.units)) d.push('jednostki');
  if (!same(a.treasury, b.treasury)) d.push('skarb');
  if (!same(a.food, b.food)) d.push('zapas-zywnosci');
  return d;
}
const load = (id, run) => JSON.parse(fs.readFileSync(path.join(dir, `${id}-${run}.json`), 'utf8'));
const rows = [];
for (const id of cells) {
  const c1 = load(id, 'control'); const c2 = load(id, 'control2'); const sv = load(id, 'save');
  const turns = Object.keys(c1.perTurn).filter((k) => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
  const common = turns.filter((t) => c2.perTurn[t] && sv.perTurn[t]);
  rows.push({
    id,
    tury: turns.join(','),
    kontrola1VsKontrola2: common.filter((t) => cmp(c1.perTurn[t], c2.perTurn[t]).length).map((t) => [t, cmp(c1.perTurn[t], c2.perTurn[t])]),
    kontrola1VsZapis: common.filter((t) => cmp(c1.perTurn[t], sv.perTurn[t]).length).map((t) => [t, cmp(c1.perTurn[t], sv.perTurn[t])]),
    civTypeIdWlascicieliRowne: common.every((t) => same(civMap(c1.perTurn[t]), civMap(c2.perTurn[t])) && same(civMap(c1.perTurn[t]), civMap(sv.perTurn[t]))),
    postZapisVsKontrolaT25: sv.post && c1.perTurn[25] ? cmp(c1.perTurn[25], sv.post) : 'NA',
    saved: sv.saveInfo ? sv.saveInfo.saved : null,
    bledy: [c1, c2, sv].reduce((n, r) => n + (r.error ? 1 : 0) + (r.errors || []).length, 0),
  });
}
console.log(JSON.stringify(rows, null, 1));

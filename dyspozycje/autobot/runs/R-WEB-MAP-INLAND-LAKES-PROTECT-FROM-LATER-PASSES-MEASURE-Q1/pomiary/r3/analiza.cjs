// Zestawienie wynikow pomiaru Q1 r3 (czyta out/wyniki.jsonl; linie JSON z entry.ts).
const fs = require('fs');
const path = process.argv[2] || (process.env.VB_K ? process.env.VB_K + '/out/wyniki.jsonl' : 'out/wyniki.jsonl');
const rows = fs.readFileSync(path, 'utf8').split('\n').filter((l) => l.trim().startsWith('{')).map((l) => JSON.parse(l));
const by = {};
for (const r of rows) (by[r.variant] ??= []).push(r);
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
console.log('variant | seed | lakes | lakeHexes | landHexes | landWithFw | riverPaths | protComps | protHexes | ms');
for (const v of Object.keys(by).sort()) {
  for (const r of by[v].sort((a, b) => a.seed - b.seed)) {
    console.log([v, r.seed, r.lakes, r.lakeHexes, r.landHexes, r.landWithFw, r.riverPaths, r.protComps, r.protHexes, r.ms].join(' | '));
  }
}
console.log('\n# srednie po wariancie (ziarna 1-6, bez powtorek)');
console.log('variant | n | sr.lakes | sr.lakeHexes | sr.landHexes | sr.landWithFw | sr.riverPaths | sr.ms');
for (const v of Object.keys(by).sort()) {
  const xs = by[v].filter((r) => r.seed >= 1 && r.seed <= 6 && !/rep/.test(r.variant));
  console.log([v, xs.length, avg(xs.map((r) => r.lakes)).toFixed(2), avg(xs.map((r) => r.lakeHexes)).toFixed(1), avg(xs.map((r) => r.landHexes)).toFixed(1), avg(xs.map((r) => r.landWithFw)).toFixed(1), avg(xs.map((r) => r.riverPaths)).toFixed(1), avg(xs.map((r) => r.ms)).toFixed(0)].join(' | '));
}
console.log('\n# przejscia: liczba wod srodladowych (lakes) po kazdym przejsciu, seed 1..6');
const labels = new Set();
for (const r of rows) for (const e of r.log || []) labels.add(e.label);
for (const v of Object.keys(by).sort()) {
  if (!/-s1$|-s2$|-s3$|-s4$|-s5$|-s6$/.test(by[v][0].variant + '-s' + by[v][0].seed) && by[v].length === 0) continue;
  const xs = by[v].filter((r) => r.seed >= 1 && r.seed <= 6 && !/rep/.test(r.variant)).sort((a, b) => a.seed - b.seed);
  if (!xs.length) continue;
  console.log(v + ': ' + xs.map((r) => 's' + r.seed + '[' + (r.log || []).map((e) => e.label + '=' + e.lakes).join(',') + ']').join('  '));
}

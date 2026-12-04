'use strict';
// usage: node an.cjs <typ>  — tabela riversFill ziarno x baza x r1 x kandydat (z plików scan/*.txt)
const fs = require('fs');
const path = require('path');
const dir = __dirname;
const typ = process.argv[2];
const tags = ['base', 'r1', 'cand'];
const data = {};
for (const t of tags) {
  const f = path.join(dir, t === 'base' ? 'base.txt' : t === 'r1' ? (typ === 'ziemia' ? 'r1z.txt' : 'r1k.txt') : 'cand.txt');
  data[t] = {};
  if (!fs.existsSync(f)) continue;
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
    if (!line.startsWith('RES ')) continue;
    const kv = Object.fromEntries(line.slice(4).split(' ').map((p) => p.split('=')));
    if (kv.typ !== typ) continue;
    data[t][kv.seed] = kv;
  }
}
const seeds = [...new Set(Object.values(data).flatMap((d) => Object.keys(d)))]
  .map(Number).sort((a, b) => a - b);
const med = (xs) => { const s = xs.slice().sort((a, b) => a - b); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };
console.log(`typ=${typ}  (riversFill ms; rzeki = riverHexes/paths/mains; terrHash ==?)`);
console.log('seed | base ms | r1 ms | cand ms | cand/base | cand riv/paths | r1 riv/paths | base riv/paths | terrHash base=cand?');
const rows = [];
for (const s of seeds) {
  const b = data.base[s], r = data.r1[s], c = data.cand[s];
  const f = (x) => (x ? x.riversFill : '-');
  const ratio = b && c ? (Number(c.riversFill) / Number(b.riversFill)).toFixed(2) : '-';
  const rp = (x) => (x ? `${x.riverHexes}/${x.paths}` : '-');
  const th = b && c ? (b.terrHash === c.terrHash ? 'yes' : 'NO') : '-';
  console.log(`${s} | ${f(b)} | ${f(r)} | ${f(c)} | ${ratio} | ${rp(c)} | ${rp(r)} | ${rp(b)} | ${th}`);
  if (b && c) rows.push({ s, b: Number(b.riversFill), r: r ? Number(r.riversFill) : NaN, c: Number(c.riversFill), bRiv: Number(b.riverHexes), cRiv: Number(c.riverHexes), bP: Number(b.paths), cP: Number(c.paths) });
}
if (rows.length) {
  const mb = med(rows.map((x) => x.b));
  const mr = med(rows.map((x) => x.r).filter((x) => !Number.isNaN(x)));
  const mc = med(rows.map((x) => x.c));
  const worst = Math.max(...rows.map((x) => x.c / mb));
  const worstBase = Math.max(...rows.map((x) => x.b / mb));
  console.log(`N=${rows.length} mediana base=${mb} r1=${mr} cand=${mc}; max(cand)/median(base)=${worst.toFixed(2)}; max(base)/median(base)=${worstBase.toFixed(2)}`);
  const rivDelta = rows.map((x) => (x.cRiv - x.bRiv) / x.bRiv);
  console.log(`riverHexes cand vs base: median delta ${(med(rivDelta) * 100).toFixed(1)}%, max |delta| ${(Math.max(...rivDelta.map(Math.abs)) * 100).toFixed(1)}%`);
  const pDelta = rows.map((x) => (x.cP - x.bP) / x.bP);
  console.log(`paths cand vs base: median delta ${(med(pDelta) * 100).toFixed(1)}%, max |delta| ${(Math.max(...pDelta.map(Math.abs)) * 100).toFixed(1)}%`);
}

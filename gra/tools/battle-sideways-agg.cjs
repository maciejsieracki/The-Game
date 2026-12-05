'use strict';
// battle-sideways-agg: aggregates probe JSON (byCaller) into role x {routed|normal} x {pre-contact|contact} tables.
// Usage: node tools/battle-sideways-agg.cjs file.json [file.json ...]
const fs = require('node:fs');
const files = process.argv.slice(2);
const agg = {};
for (const f of files) {
  for (const rep of JSON.parse(fs.readFileSync(f, 'utf8'))) {
    for (const [k, v] of Object.entries(rep.byCaller || {})) {
      const parts = k.split('/');
      const role = parts[0] + '/' + parts[1];
      const routed = parts.includes('ROUTED');
      const contact = parts[parts.length - 1] === 'contact';
      const key = `${role} ${routed ? 'ROUTED' : 'normal'} ${contact ? 'contact' : 'pre-contact'}`;
      const a = (agg[key] ??= { n: 0, fwd: 0, lat: 0, bwd: 0, osc: 0 });
      for (const m of ['n', 'fwd', 'lat', 'bwd', 'osc']) a[m] += v[m];
    }
  }
}
const pct = (x, n) => (n ? (100 * x / n).toFixed(1) + '%' : '-');
console.log('role/side state phase | steps | toward | flat | away | osc');
for (const [k, a] of Object.entries(agg).sort()) {
  console.log(`${k.padEnd(40)} | ${String(a.n).padStart(6)} | ${pct(a.fwd, a.n).padStart(6)} | ${pct(a.lat, a.n).padStart(6)} | ${pct(a.bwd, a.n).padStart(6)} | ${pct(a.osc, a.n).padStart(6)}`);
}
const tot = { n: 0, fwd: 0, lat: 0, bwd: 0, osc: 0 };
for (const [k, a] of Object.entries(agg)) if (k.includes('normal pre-contact') && !k.startsWith('lucznik')) for (const m in tot) tot[m] += a[m];
console.log(`NORMAL pre-contact non-archer TOTAL | ${tot.n} | ${pct(tot.fwd, tot.n)} | ${pct(tot.lat, tot.n)} | ${pct(tot.bwd, tot.n)} | ${pct(tot.osc, tot.n)}`);

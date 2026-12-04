'use strict';
// usage: node prof.cjs <file.cpuprofile> : self-time aggregated per function (and per line)
const fs = require('fs');
const p = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const byId = new Map(p.nodes.map((n) => [n.id, n]));
const dt = p.timeDeltas; const samples = p.samples;
const self = new Map(); const lineSelf = new Map();
for (let i = 0; i < samples.length; i++) {
  const n = byId.get(samples[i]); const d = dt[i] || 0;
  const cf = n.callFrame; const key = `${cf.functionName || '(anon)'} @${(cf.url || '').split('/').pop()}:${cf.lineNumber + 1}`;
  self.set(key, (self.get(key) || 0) + d);
  const lk = `${(cf.url || '').split('/').pop()}:${cf.lineNumber + 1}`;
  lineSelf.set(lk, (lineSelf.get(lk) || 0) + d);
}
const total = [...self.values()].reduce((a, b) => a + b, 0);
const top = (m, k) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, k);
console.log('total sec', (total / 1e6).toFixed(1));
console.log('--- top functions (self) ---');
for (const [k, v] of top(self, 25)) console.log((v / 1e6).toFixed(2).padStart(9), (100 * v / total).toFixed(1).padStart(5) + '%', k);
console.log('--- top lines (self) ---');
for (const [k, v] of top(lineSelf, 25)) console.log((v / 1e6).toFixed(2).padStart(9), (100 * v / total).toFixed(1).padStart(5) + '%', k);

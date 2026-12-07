'use strict';
// Czas wlasny (self-time) per funkcja z pliku .cpuprofile (Node --cpu-prof). Uzycie: node selftime.cjs <plik>
const fs = require('fs');
const prof = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const byId = new Map(prof.nodes.map((n) => [n.id, n]));
const self = new Map();
let total = 0;
for (let i = 0; i < prof.samples.length; i++) {
  const dt = (prof.timeDeltas[i] || 0) / 1e6;
  total += dt;
  const n = byId.get(prof.samples[i]);
  const cf = n.callFrame;
  const key = `${cf.functionName || '(anon)'} ${(cf.url || '').split('/').pop()}:${cf.lineNumber + 1}`;
  self.set(key, (self.get(key) || 0) + dt);
}
const rows = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15);
console.log(`total sampled ${total.toFixed(1)} s`);
for (const [k, v] of rows) console.log(`${v.toFixed(2).padStart(8)} s ${((v / total) * 100).toFixed(1).padStart(5)}%  ${k}`);

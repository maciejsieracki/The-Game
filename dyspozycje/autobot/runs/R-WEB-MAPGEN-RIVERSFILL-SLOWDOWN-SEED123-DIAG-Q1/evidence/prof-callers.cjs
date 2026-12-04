'use strict';
// usage: node callers.cjs <file.cpuprofile> <targetFunctionName> : aggregate time of samples whose stack contains target, by caller chain (first 4 frames above target)
const fs = require('fs');
const p = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const target = process.argv[3];
const byId = new Map(p.nodes.map((n) => [n.id, n]));
const parent = new Map();
for (const n of p.nodes) for (const c of n.children || []) parent.set(c, n.id);
const fname = (id) => { const cf = byId.get(id).callFrame; return `${cf.functionName || '(anon)'}:${cf.lineNumber + 1}`; };
const agg = new Map(); let total = 0;
for (let i = 0; i < p.samples.length; i++) {
  let id = p.samples[i]; const d = p.timeDeltas[i] || 0;
  // find whether this sample is inside target
  let x = id; let hit = false; const chain = [];
  while (x !== undefined) {
    const cf = byId.get(x).callFrame;
    if (cf.functionName === target) { hit = true; break; }
    x = parent.get(x);
  }
  if (!hit) continue;
  total += d;
  // chain above target: walk from x up
  let y = parent.get(x); let k = 0; const parts = [];
  while (y !== undefined && k < 4) { parts.push(fname(y)); y = parent.get(y); k++; }
  const key = parts.join(' <- ');
  agg.set(key, (agg.get(key) || 0) + d);
}
console.log('total in target sec', (total / 1e6).toFixed(1));
for (const [k, v] of [...agg.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20)) console.log((v / 1e6).toFixed(2).padStart(8), k);

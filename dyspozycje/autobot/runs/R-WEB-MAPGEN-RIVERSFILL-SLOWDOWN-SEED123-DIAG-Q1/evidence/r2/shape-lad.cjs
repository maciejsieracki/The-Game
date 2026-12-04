'use strict';
// usage: node shape.cjs <dump.json> — metryki kształtu lądu: udział lądu, masy, dominanta, bboxFill, coast/sqrt(A)
const d = require(process.argv[2]);
const WATER = new Set(['morze', 'plytkie_morze', 'laka']);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
const land = new Set();
for (const k of Object.keys(d)) if (!WATER.has(d[k][0])) land.add(k);
const seen = new Set();
const masses = [];
for (const k of land) {
  if (seen.has(k)) continue;
  const q = [k];
  seen.add(k);
  let h = 0;
  let n = 0;
  while (h < q.length) {
    const c = q[h++];
    n++;
    const [a, b] = c.split(',').map(Number);
    for (const [dq, dr] of DIRS) {
      const nk = `${a + dq},${b + dr}`;
      if (land.has(nk) && !seen.has(nk)) { seen.add(nk); q.push(nk); }
    }
  }
  masses.push(n);
}
masses.sort((x, y) => y - x);
let qmin = Infinity; let qmax = -Infinity; let rmin = Infinity; let rmax = -Infinity; let coast = 0;
for (const k of land) {
  const [q, r] = k.split(',').map(Number);
  qmin = Math.min(qmin, q); qmax = Math.max(qmax, q); rmin = Math.min(rmin, r); rmax = Math.max(rmax, r);
  for (const [dq, dr] of DIRS) {
    const nk = `${q + dq},${r + dr}`;
    if (!land.has(nk)) { coast++; break; }
  }
}
const L = land.size;
const A = (qmax - qmin + 1) * (rmax - rmin + 1);
console.log(JSON.stringify({
  landShare: +(L / Object.keys(d).length).toFixed(4),
  masses: masses.length,
  dominant: +(masses[0] / L).toFixed(4),
  bboxFill: +(L / A).toFixed(4),
  coastRatio: +(coast / Math.sqrt(L)).toFixed(4),
}));

// analiza przenikań w rydwanie (bez scalania): punkty powierzchni części A wewnątrz brył B
import * as esbuild from '/tmp/claude-0/s/652261097068/scratchpad/gk3/deps/node_modules/esbuild/lib/main.js';
const D = '/tmp/claude-0/s/652261097068/scratchpad/gk3/deps/node_modules';
await esbuild.build({ entryPoints: ['coll-entry.ts'], bundle: true, format: 'esm', platform: 'node', outfile: 'coll-bundle.mjs', logLevel: 'error',
  plugins: [{ name: 's', setup(b) {
    b.onResolve({ filter: /unitStaticMerge$/ }, () => ({ path: process.cwd() + '/stub-merge.ts' }));
    b.onResolve({ filter: /^three$/ }, () => ({ path: D + '/three/build/three.module.js' }));
  } }] });
const { collect } = await import(process.cwd() + '/coll-bundle.mjs');
const M = collect();
for (const m of M) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const t of m.tris) for (let k = 0; k < 9; k++) { lo[k % 3] = Math.min(lo[k % 3], t[k]); hi[k % 3] = Math.max(hi[k % 3], t[k]); }
  m.lo = lo; m.hi = hi;
  m.open = /:1$/.test(m.key.split('|')[0]) && m.key.startsWith('cy:');
}
const DIRS = [[0.5773, 0.5771, 0.5776], [-0.71, 0.11, 0.69], [0.13, -0.93, 0.34]];
function hits(o, d, tris) {
  let n = 0;
  for (const t of tris) {
    const e1x = t[3] - t[0], e1y = t[4] - t[1], e1z = t[5] - t[2], e2x = t[6] - t[0], e2y = t[7] - t[1], e2z = t[8] - t[2];
    const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x;
    const det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-12) continue;
    const tx = o[0] - t[0], ty = o[1] - t[1], tz = o[2] - t[2];
    const u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
    const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
    const v = (d[0] * qx + d[1] * qy + d[2] * qz) / det; if (v < 0 || u + v > 1) continue;
    if ((e2x * qx + e2y * qy + e2z * qz) / det > 1e-7) n++;
  }
  return n;
}
const inside = (p, m) => {
  for (let k = 0; k < 3; k++) if (p[k] < m.lo[k] || p[k] > m.hi[k]) return false;
  let v = 0; for (const d of DIRS) v += hits(p, d, m.tris) & 1; return v >= 2;
};
const STEP = 0.02;
function samples(m) {
  const out = [];
  for (const t of m.tris) {
    const a = t.slice(0, 3), b = t.slice(3, 6), c = t.slice(6, 9);
    const L = Math.max(Math.hypot(...a.map((x, i) => x - b[i])), Math.hypot(...a.map((x, i) => x - c[i])), Math.hypot(...b.map((x, i) => x - c[i])));
    const n = Math.max(1, Math.ceil(L / STEP));
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) out.push([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * i / n + (c[k] - a[k]) * j / n));
  }
  return out;
}
export const SETS = {
  held: (m) => /javelin<driver/.test(m.tag),
  quiver: (m) => /quiver/.test(m.tag),
};
const which = process.argv.slice(2);
for (const [name, sel] of Object.entries(SETS)) {
  if (which.length && !which.includes(name)) continue;
  const A = M.filter(sel), B = M.filter((m) => !sel(m) && !m.open);
  const res = {};
  let total = 0, pts = 0;
  for (const a of A) {
    for (const p of samples(a)) {
      pts++;
      for (const b of B) if (inside(p, b)) {
        const k = `${b.tag} | ${b.key.slice(0, 40)}`;
        (res[k] ??= { n: 0, ex: p.map((x) => +x.toFixed(3)), a: a.key.slice(0, 30) }).n++; total++;
      }
    }
  }
  console.log(`== ${name}: części ${A.length}, punkty ${pts}, trafienia ${total}`);
  for (const [k, v] of Object.entries(res).sort((x, y) => y[1].n - x[1].n)) console.log('  ', v.n, k, 'A=', v.a, 'np.', v.ex.join(','));
}

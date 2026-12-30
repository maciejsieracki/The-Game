import * as esbuild from '/tmp/claude-0/s/652261097068/scratchpad/gk3/deps/node_modules/esbuild/lib/main.js';
const D = '/tmp/claude-0/s/652261097068/scratchpad/gk3/deps/node_modules';
export async function load(src, name) {
  await esbuild.build({ entryPoints: ['/tmp/claude-0/s/652261097068/scratchpad/gk3-r3/entry.ts'], bundle: true, format: 'esm', platform: 'node', outfile: `/tmp/claude-0/s/652261097068/scratchpad/gk3-r3/${name}.mjs`, logLevel: 'error', nodePaths: [D],
    plugins: [{ name: 's', setup(b) {
      b.onResolve({ filter: /^SRC\// }, (a) => ({ path: src + '/' + a.path.slice(4) + '.ts' }));
      b.onResolve({ filter: /unitStaticMerge$/ }, () => ({ path: '/tmp/claude-0/s/652261097068/scratchpad/gk3-r3/stub.ts' }));
      b.onResolve({ filter: /^three$/ }, () => ({ path: D + '/three/build/three.module.js' }));
    } }] });
  return (await import(`/tmp/claude-0/s/652261097068/scratchpad/gk3-r3/${name}.mjs`)).collect;
}
export function bbox(m) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const t of m.tris) for (let k = 0; k < 9; k++) { lo[k % 3] = Math.min(lo[k % 3], t[k]); hi[k % 3] = Math.max(hi[k % 3], t[k]); }
  m.lo = lo; m.hi = hi;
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
export const inside = (p, m) => {
  for (let k = 0; k < 3; k++) if (p[k] < m.lo[k] || p[k] > m.hi[k]) return false;
  let v = 0; for (const d of DIRS) v += hits(p, d, m.tris) & 1; return v >= 2;
};
/** distance point-triangle (Ericson) */
export function distTri(p, t) {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const a = t.slice(0, 3), b = t.slice(3, 6), c = t.slice(6, 9);
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a);
  const at = (u, v) => Math.hypot(a[0] + ab[0] * u + ac[0] * v - p[0], a[1] + ab[1] * u + ac[1] * v - p[1], a[2] + ab[2] * u + ac[2] * v - p[2]);
  const d1 = dot(ab, ap), d2 = dot(ac, ap);
  if (d1 <= 0 && d2 <= 0) return at(0, 0);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return at(1, 0);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return at(0, 1);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return at(1 - w, w); }
  const den = 1 / (va + vb + vc);
  return at(vb * den, vc * den);
}
export function dist(p, m, cap = 0.05) {
  for (let k = 0; k < 3; k++) if (p[k] < m.lo[k] - cap || p[k] > m.hi[k] + cap) return cap;
  let d = cap; for (const t of m.tris) d = Math.min(d, distTri(p, t));
  return d;
}

import { load, bbox, inside, dist } from './lib.mjs';
import * as THREE from '/tmp/claude-0/s/652261097068/scratchpad/gk3/deps/node_modules/three/build/three.module.js';
const src = process.argv[2] ?? '/tmp/claude-0/s/652261097068/gk-G3/gra/src/render';
const collect = await load(src, 'b-reins');
export const M = collect('rydwan'); M.forEach(bbox);
export const isRein = (m) => m.key.startsWith('sw:') && (m.key.includes('"w":0.014,"seg":') || m.key.includes('"w":0.012,"seg":'));
export const isHalter = (m) => m.ox && (m.key.includes('"w":0.016,"t":0.01') || m.key.startsWith('lf:[[-0.022'));
export const isHead = (m) => m.ox && m.pos[2] > 1.3 && !isHalter(m) && !m.key.startsWith('lf:');
export function check(pts, label, r = 0.012) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const L = c.getLength(), n = 500, hosts = {}; let ins = 0;
  for (let i = 0; i <= n; i++) {
    const q = c.getPointAt(i / n).toArray();
    let any = false;
    for (const m of M) {
      if (isRein(m)) continue;
      const k = `${m.ox ? 'ox' + m.ox : m.fn} ${isHalter(m) ? 'KANTAR ' : ''}${m.key.slice(0, 38)}`;
      const isIn = inside(q, m), d = isIn ? 0 : dist(q, m, r);
      if (isIn || d < r - 0.001) { const h = (hosts[k] ??= { in: 0, touch: 0, from: i / n, to: i / n }); if (isIn) h.in++; else h.touch++; h.to = i / n; }
      if (isIn && !isHalter(m)) any = true;
    }
    if (any) ins++;
  }
  console.log(label, 'len', L.toFixed(3), 'punkty osi w bryłach (bez kantara):', ins, '/', n + 1);
  for (const [k, h] of Object.entries(hosts)) console.log('    ', k, 'oś w środku', h.in, 'styk', h.touch, 't', h.from.toFixed(2), '-', h.to.toFixed(2));
}
if (process.argv[1].endsWith('reins.mjs')) {
  for (const r of M.filter(isRein)) {
    const pts = JSON.parse(r.key.slice(3, r.key.indexOf(':{')));
    check(pts, 'lejca ' + JSON.stringify(pts), r.key.includes('"w":0.014') ? 0.014 : 0.012);
  }
}

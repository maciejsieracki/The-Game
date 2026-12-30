import { load, bbox } from './lib.mjs';
const collect = await load(process.argv[2] ?? '/tmp/claude-0/s/652261097068/gk-G3/gra/src/render', 'b-hair');
for (const u of ['egipt', 'sumer']) {
  const M = collect(u);
  // układ głowy: yaw 0.5, x-rot -0.02, środek (0, 1.72, 0.015)
  const toHead = ([x, y, z]) => { x -= 0; y -= 1.72; z -= 0.015; const c = Math.cos(-0.5), s = Math.sin(-0.5); const X = c * x + s * z, Z = -s * x + c * z; const cx = Math.cos(0.02), sx = Math.sin(0.02); return [X, cx * y - sx * Z, sx * y + cx * Z]; };
  const res = {};
  for (const m of M) {
    if (!m.isHead || m.tint === '"owner"' || m.tint === '"ownerDk"') continue;
    for (const t of m.tris) for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4 - i; j++) {
      const p = toHead([0, 1, 2].map((k) => t[k] + (t[3 + k] - t[k]) * i / 4 + (t[6 + k] - t[k]) * j / 4));
      const [x, y, z] = p;
      if (u === 'egipt') {
        if (y < 0.13 || y > 0.207 || z > 0.2) continue;
        const k = (y - 0.125) / 0.087, a = 0.368 - 0.01 * k, b = 0.338 - 0.01 * k;
        const r = Math.pow(Math.pow(Math.abs(x / a), 3.6) + Math.pow(Math.abs((z + 0.022) / b), 3.6), 1 / 3.6);
        if (r > 1.001) { const key = m.key.slice(0, 60) + ' ' + m.tint; const e = (res[key] ??= { n: 0, max: 0, at: null }); e.n++; if (r > e.max) { e.max = r; e.at = p.map((v) => +v.toFixed(3)); } }
      }
    }
  }
  if (u === 'egipt') for (const [k, v] of Object.entries(res).sort((a, b) => b[1].max - a[1].max).slice(0, 10)) console.log(v.n, v.max.toFixed(3), JSON.stringify(v.at), k);
}

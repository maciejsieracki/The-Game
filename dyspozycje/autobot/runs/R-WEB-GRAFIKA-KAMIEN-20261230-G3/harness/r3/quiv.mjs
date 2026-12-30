import { load, bbox, inside, dist } from './lib.mjs';
const src = process.argv[2] ?? '/tmp/claude-0/s/652261097068/gk-G3/gra/src/render';
const collect = await load(src, 'b-quiv');
const STEP = 0.015;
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
for (const u of ['egipt', 'sumer']) {
  const M = collect(u); M.forEach(bbox);
  const isStrap = (m) => m.key.includes('"w":0.03,"t":0.012') || m.key.startsWith('rb:0.075:0.032');
  const Q = M.filter((m) => /quiver/.test(m.fn) && !isStrap(m));
  const B = M.filter((m) => !/quiver/.test(m.fn) && !m.key.startsWith('cy:0.') );
  const H = M.filter((m) => m.isHead);
  const res = {}; let tot = 0, head = 0, ymax = -9;
  for (const a of Q) for (const p of samples(a)) {
    ymax = Math.max(ymax, p[1]);
    for (const b of B) if (inside(p, b)) {
      const k = `${b.isHead ? 'GŁOWA ' : ''}${b.fn.split('<processT')[0]} ${b.key.slice(0, 40)} ${b.tint}`;
      (res[k] ??= { n: 0, ex: p.map((x) => +x.toFixed(3)), a: a.fn.split('<')[0] + ' ' + a.key.slice(0, 24) }).n++; tot++; if (b.isHead) head++;
    }
  }
  // najmniejszy odstęp kołczana od części głowy
  let gap = 0.2, at = '';
  for (const a of Q) for (let i = 0; i < a.tris.length; i++) for (const p of [a.tris[i].slice(0, 3)]) for (const h of H) { const d = dist(p, h, gap); if (d < gap) { gap = d; at = h.key.slice(0, 30) + ' @ ' + p.map((x) => x.toFixed(3)); } }
  console.log(`== ${u}: części kołczana ${Q.length}, trafienia ${tot}, w głowie ${head}, najwyższy punkt ${ymax.toFixed(3)}, min odstęp od głowy ${gap.toFixed(3)} ${at}`);
  for (const [k, v] of Object.entries(res).sort((x, y) => y[1].n - x[1].n)) console.log('  ', v.n, k, '| A=', v.a, 'np.', v.ex.join(','));
}

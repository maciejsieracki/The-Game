import { M, isRein, isHalter } from './reins.mjs';
import { inside } from './lib.mjs';
for (const r of M.filter(isRein)) {
  const res = {}; let n = 0;
  for (const t of r.tris) for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12 - i; j++) {
    const p = [0, 1, 2].map((k) => t[k] + (t[3 + k] - t[k]) * i / 12 + (t[6 + k] - t[k]) * j / 12); n++;
    for (const m of M) if (!isRein(m) && inside(p, m)) { const k = (isHalter(m) ? 'KANTAR ' : '') + (m.ox ? 'wół ' + m.ox : m.fn.split('<processT')[0]) + ' ' + m.key.slice(0, 26); res[k] = (res[k] || 0) + 1; }
  }
  console.log(r.key.slice(3, r.key.indexOf(':{')), 'punkty powierzchni', n, JSON.stringify(res));
}

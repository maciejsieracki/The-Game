'use strict';
// Zbiorcze tabele z runs.jsonl. Uzycie: node summ.cjs <dir1> [dir2 ...]
const fs = require('fs');
const path = require('path');
const recs = [];
for (const d of process.argv.slice(2)) {
  const f = path.join(d, 'runs.jsonl');
  if (!fs.existsSync(f)) continue;
  for (const line of fs.readFileSync(f, 'utf8').split('\n')) if (line.trim()) recs.push({ dir: path.basename(d), ...JSON.parse(line) });
}
const groups = {};
for (const r of recs) {
  const k = r.dir + '|' + r.type + '|' + r.level;
  (groups[k] = groups[k] || []).push(r);
}
const avg = (a) => (a.reduce((s, x) => s + x, 0) / a.length);
const out = [];
out.push('| eksperyment | typ | poziom | n | rzek (sr.) | pól rzek (sr.) | główne | średnie | małe | krótkie | masy 5–8 (sr.) / z rzeką | masy 9–56 / z rzeką | masy ≥57 / z rzeką | rzek na masę 9–56 | rzek na masę ≥57 | ms (sr.) |');
out.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const k of Object.keys(groups).sort()) {
  const g = groups[k]; const [dir, type, level] = k.split('|');
  const cl = (i, f) => avg(g.map((r) => r.classes[i][f]));
  const kind = (n) => avg(g.map((r) => r.kinds[n] || 0));
  const per = (i) => { const m = cl(i, 'masses'); return m ? avg(g.map((r) => r.classes[i].paths / Math.max(1, r.classes[i].masses))) : NaN; };
  out.push(`| ${dir} | ${type} | ${level} | ${g.length} | ${avg(g.map((r) => r.nPaths)).toFixed(1)} | ${avg(g.map((r) => r.pathHexes)).toFixed(0)} | ${kind('main').toFixed(1)} | ${kind('medium').toFixed(1)} | ${kind('tributary').toFixed(1)} | ${kind('short').toFixed(1)} | ${cl(0, 'masses').toFixed(1)} / ${cl(0, 'withRiver').toFixed(1)} | ${cl(1, 'masses').toFixed(1)} / ${cl(1, 'withRiver').toFixed(1)} | ${cl(2, 'masses').toFixed(1)} / ${cl(2, 'withRiver').toFixed(1)} | ${per(1).toFixed(2)} | ${per(2).toFixed(2)} | ${avg(g.map((r) => r.ms)).toFixed(0)} |`);
}
out.push('');
out.push('E5: porownanie hashy pol (terenBazowy / nakladka / wioska) miedzy poziomami tego samego ziarna i typu (out-base):');
out.push('| typ | ziarno | hashTeren Mało=Norm=Dużo? | hashNakl | hashWioska | rzeki (Mało/Norm/Dużo) |');
out.push('|---|---|---|---|---|---|');
const base = recs.filter((r) => ['kontynenty', 'pangea', 'wyspy'].includes(r.type) && r.dir === r.type);
const byTS = {};
for (const r of base) (byTS[r.type + '|' + r.seed] = byTS[r.type + '|' + r.seed] || {})[r.level] = r;
for (const k of Object.keys(byTS).sort()) {
  const o = byTS[k]; const [type, seed] = k.split('|');
  const L = ['low', 'medium', 'high'].map((l) => o[l]).filter(Boolean);
  if (L.length < 3) continue;
  const same = (f) => (new Set(L.map((x) => x[f]))).size === 1 ? 'TAK' : 'NIE';
  out.push(`| ${type} | ${seed} | ${same('hashTeren')} | ${same('hashNakl')} | ${same('hashWioska')} | ${L.map((x) => x.nPaths).join(' / ')} |`);
}
console.log(out.join('\n'));

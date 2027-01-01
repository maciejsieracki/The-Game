import { readFileSync, writeFileSync } from 'node:fs';
const D = process.argv[2];
const PROBE = String.raw`    { const ex = (s) => String(s).replace(/(\d+) hex\b/g, (m, n) => { const k = Number(n); const f = k === 1 ? 'heks' : (k % 10 >= 2 && k % 10 <= 4 && !(k % 100 >= 12 && k % 100 <= 14)) ? 'heksy' : 'heksów'; return n + ' ' + f; }); if (a !== b && ex(a) === b) process.stderr.write('H5PROBE\t' + mod + '\t' + label + '\n'); }` + '\n';
for (const h of ['level1a', 'c4', 'level2', 'cycles', 'hud-empire']) {
  const src = readFileSync(`${D}/run-${h}.mjs`, 'utf8').split('\n');
  const i = src.findIndex((l) => l === '    if (isApprovedText(a, b)) {');
  if (i < 0) throw new Error('anchor ' + h);
  src.splice(i, 0, PROBE.replace(/\n$/, ''));
  writeFileSync(`${D}/zz-probe-${h}.mjs`, src.join('\n'));
  console.log(h, 'inserted at', i + 1);
}

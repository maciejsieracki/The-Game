'use strict';
/**
 * save-load-continuity-aa-compare.cjs -- SAVEMAT r4: porownanie dwoch NIEZALEZNYCH ciaglych biegow A (A==A').
 * Uzycie: node tools/save-load-continuity-aa-compare.cjs <stateA.json> <stateA2.json> --save 3 [--out wynik.txt]
 * Porownuje per tura znormalizowane zrzuty (units+cities, effPP) BAJT W BAJT (JSON.stringify) i sha256.
 * Kod wyjscia 0 = wszystkie rowne i >= 10 tur.
 */
const fs = require('fs');
const crypto = require('crypto');
const args = process.argv.slice(2);
const sv = Number((args[args.indexOf('--save') + 1]) || 3);
const outI = args.indexOf('--out');
const files = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--save' && args[i - 1] !== '--out');
const [fa, fb] = files;
const ra = JSON.parse(fs.readFileSync(fa, 'utf8')).refs.find((r) => r.save === sv);
const rb = JSON.parse(fs.readFileSync(fb, 'utf8')).refs.find((r) => r.save === sv);
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex').slice(0, 16);
const lines = [`A  = ${fa}`, `A' = ${fb}`, `zapis t${sv}; migawka A sha=${sha(ra.snap)} A' sha=${sha(rb.snap)} (rowna: ${ra.snap === rb.snap})`];
const n = Math.min(ra.dumps.length, rb.dumps.length);
let equal = 0;
for (let i = 0; i < n; i++) {
  const sa = JSON.stringify(ra.dumps[i]); const sb = JSON.stringify(rb.dumps[i]);
  const eq = sa === sb && ra.turns[i] === rb.turns[i];
  if (eq) equal++;
  lines.push(`tura ${ra.turns[i]} / ${rb.turns[i]}: ${eq ? 'ROWNE' : 'ROZNE'} bajtow=${sa.length}/${sb.length} sha=${sha(sa)}/${sha(sb)}`);
}
lines.push(`WYNIK: ${equal}/${n} tur rownych bajt w bajt; ${equal === n && n >= 10 ? 'PASS (>=10 tur)' : 'FAIL/NIEWYSTARCZAJACO'}`);
const text = lines.join('\n') + '\n';
process.stdout.write(text);
if (outI >= 0) fs.writeFileSync(args[outI + 1], text);
process.exitCode = equal === n && n >= 10 ? 0 : 1;

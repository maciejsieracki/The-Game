'use strict';
// Agregacja wierszy [COALDBG] (JSON per tura, tylko gdy stan koalicji jest pusty) -> histogram powodow nieutworzenia koalicji.
// Uzycie: node agg-coaldbg.cjs <coaldbg.jsonl>
// Plik wypelnia kopia harnessu (tools/ai-economy-measure-run.cjs) z przechwytem console 'COALDBG' -> coaldbg.jsonl.
const fs = require('fs');
const f = process.argv[2];
const rows = fs.readFileSync(f, 'utf8').split('\n')
  .filter(l => l.trim().startsWith('{'))
  .map(l => JSON.parse(l.trim()));
const hist = {};
let maxRatio = 0, maxT = null, zeroMax = 0, zeroT = null;
for (const r of rows) {
  hist[r.powod] = (hist[r.powod] || 0) + 1;
  const kand = r.kand || [];
  const zero = kand.filter(c => c.zaufanie <= 0).length;
  if (zero > zeroMax) { zeroMax = zero; zeroT = r.t; }
  const sily = kand.map(c => c.sila).sort((a, b) => b - a);
  const ratio = r.playerSila > 0 ? ((sily[0] || 0) + (sily[1] || 0)) / r.playerSila : 0;
  if (ratio > maxRatio) { maxRatio = ratio; maxT = r.t; }
}
const out = {
  wiersze: rows.length,
  zakresTur: rows.length ? [rows[0].t, rows[rows.length - 1].t] : null,
  histogramPowodow: hist,
  maksKandZZaufaniemZero: { liczba: zeroMax, tura: zeroT },
  maksStosunekDwochNajsilniejszychDoGracza: { wartosc: Number(maxRatio.toFixed(3)), tura: maxT },
};
console.log(JSON.stringify(out, null, 2));

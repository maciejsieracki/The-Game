'use strict';
// Agregacja tabeli K4 z plikow JSON wygenerowanych przez bm-measure.cjs.
// Uzycie: node bm-analyze.cjs <cand-shim0.json> <base-shim1.json> [base-shim0.json]
const fs = require('node:fs');
const files = process.argv.slice(2);
const recs = [];
for (const f of files) for (const r of JSON.parse(fs.readFileSync(f, 'utf8'))) recs.push(r);
const mean = xs => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : NaN);
const f2 = v => (Number.isNaN(v) ? 'n/a' : v.toFixed(2));
const groups = new Map();
for (const r of recs) {
  const key = `${r.scen} | ${r.mode} | ${r.tag} shim=${r.shim}`;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(r);
}
console.log('| scenariusz | tryb rozkazow | wersja | n | koniec: wygrana obrony / ataku / limit tur | tury (srednia) | rozkazy gracza (sr.) | ciosy gracza (sr.) | ciosy komputera (sr.) | zywi gracz (sr.) | zywi komputer (sr.) |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
for (const [key, rs] of groups) {
  const [scen, mode, ver] = key.split(' | ');
  const won = { obronca: 0, atakujacy: 0, capped: 0, other: 0 };
  for (const r of rs) {
    if (r.result?.capped) won.capped++;
    else if (r.result?.winner === 'obronca') won.obronca++;
    else if (r.result?.winner === 'atakujacy' || r.result?.winner === 'napastnik') won.atakujacy++;
    else won.other++;
  }
  console.log(`| ${scen} | ${mode} | ${ver} | ${rs.length} | ${won.atakujacy} / ${won.obronca} / ${won.capped}${won.other ? ` (inne ${won.other})` : ''} | ${f2(mean(rs.map(r => r.roundsLast ?? 0)))} | ${f2(mean(rs.map(r => r.playerOrders)))} | ${f2(mean(rs.map(r => r.strikesAtk)))} | ${f2(mean(rs.map(r => r.strikesDef)))} | ${f2(mean(rs.map(r => r.atkAliveEnd ?? NaN)))} | ${f2(mean(rs.map(r => r.defAliveEnd ?? NaN)))} |`);
}
console.log('');
console.log('Ziarna (seed) na wersje: ' + [...new Set(recs.map(r => `${r.tag}/shim${r.shim}`))].map(t => `${t}: ${[...new Set(recs.filter(r => `${r.tag}/shim${r.shim}` === t).map(r => r.seed))].join(',')}`).join('; '));
const errs = recs.filter(r => r.errors && r.errors.length).length;
console.log(`Bledy strony (pageerror) w przebiegach: ${errs}; przebiegi z timedOut: ${recs.filter(r => r.timedOut).length}`);

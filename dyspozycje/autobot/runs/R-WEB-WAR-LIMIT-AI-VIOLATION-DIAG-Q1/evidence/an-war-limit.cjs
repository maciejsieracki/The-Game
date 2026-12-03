const fs = require('fs');
const f = process.argv[2];
const rows = fs.readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(r => r.turn !== undefined);
let maxEpAI = 0, maxNatAI = 0, maxEpGracz = 0, maxNatGracz = 0;
const naruszenia = [];
const late = [];
let gracz = 0;
for (const r of rows) {
  gracz = r.diplo.gracz;
  const cnt = {};
  const wars = r.diplo.pairs.filter(p => p.status === 'wojna');
  for (const p of wars) {
    for (const o of [p.a, p.b]) {
      cnt[o] = cnt[o] || { epoki: 0, naturalna: 0 };
      cnt[o][p.typWojny === 'epoki' ? 'epoki' : 'naturalna']++;
    }
  }
  for (const o of Object.keys(cnt)) {
    const c = cnt[o];
    if (+o === gracz) { maxNatGracz = Math.max(maxNatGracz, c.naturalna); maxEpGracz = Math.max(maxEpGracz, c.epoki); continue; }
    maxEpAI = Math.max(maxEpAI, c.epoki); maxNatAI = Math.max(maxNatAI, c.naturalna);
    if (c.epoki > 1 || c.naturalna > 1) naruszenia.push({ t: r.turn, owner: +o, epoki: c.epoki, naturalna: c.naturalna });
  }
  if (r.turn >= 55) late.push({ t: r.turn, pary: wars.map(p => p.a + '-' + p.b + ':' + (p.typWojny || 'naturalna') + (p.aiAi ? '' : '(gracz)')) });
}
console.log(JSON.stringify({ wiersze: rows.length, tury: [rows[0].turn, rows[rows.length - 1].turn], gracz, maxEpAI, maxNatAI, maxEpGracz, maxNatGracz, naruszeniaAI: naruszenia.length, naruszenia }));
console.log(JSON.stringify(late));

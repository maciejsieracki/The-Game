'use strict';
const fs = require('fs');
const S = process.argv[2];
const med = z => (z.length ? z[z.length >> 1] : null);
for (const s of [4242, 1337, 7, 2026]) {
  const a = fs.readFileSync(S + '/runs/kand-' + s + '/seed' + s + '.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
  const b = fs.readFileSync(S + '/runs/base-' + s + '/seed' + s + '.jsonl', 'utf8').trim().split('\n').map(JSON.parse);
  const diffTurns = [];
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const x = Object.assign({}, a[i]), y = Object.assign({}, b[i]);
    delete x.sec; delete y.sec;
    if (JSON.stringify(x) !== JSON.stringify(y)) diffTurns.push(a[i].turn);
  }
  const ka = a.map(r => r.sec).filter(v => typeof v === 'number').sort((p, q) => p - q);
  const kb = b.map(r => r.sec).filter(v => typeof v === 'number').sort((p, q) => p - q);
  console.log('seed', s, 'rows', a.length, b.length, 'turnsDiffer', diffTurns.length, diffTurns.slice(0, 10).join(','),
    'kandMed', med(ka), 'kandMax', ka[ka.length - 1], 'baseMed', med(kb), 'baseMax', kb[kb.length - 1]);
  for (const [name, r] of [['kand', a], ['base', b]]) {
    const L = r.find(x => { const p = x.owners.find(o => o.owner === 0); return p && p.miasta === 0; });
    if (!L) continue;
    const idx = r.indexOf(L);
    const prev = r[idx - 1], cur = L;
    const gained = cur.owners.filter(o => o.owner > 0 && o.miasta > (prev.owners.find(p => p.owner === o.owner) || { miasta: 0 }).miasta)
      .map(o => o.owner + '(+' + (o.miasta - (prev.owners.find(p => p.owner === o.owner) || { miasta: 0 }).miasta) + ')');
    console.log('  ', name, 'strata miasta gracza T' + cur.turn, 'AI zyskujace miasto w tej turze:', gained.join(' ') || 'brak');
  }
}

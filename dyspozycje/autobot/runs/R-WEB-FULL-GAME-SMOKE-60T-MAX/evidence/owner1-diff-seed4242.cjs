'use strict';
const fs = require('fs');
const S = process.argv[2];
const L = f => fs.readFileSync(f, 'utf8').trim().split('\n').map(JSON.parse);
const a = L(S + '/runs/kand-4242/seed4242.jsonl'), c = L(S + '/runs/base-4242/seed4242.jsonl');
for (const t of [55, 56]) {
  const x = a.find(r => r.turn === t), y = c.find(r => r.turn === t);
  const ox = x.owners.find(o => o.owner === 1), oy = y.owners.find(o => o.owner === 1);
  console.log('T', t, 'owner1 kand miasta', ox.miasta, 'jw', ox.jednostkiWojskowe, 'cw', ox.jednostkiCywilne, 'sumaLudkow', ox.sumaLudkow, 'garrisonPieniadz', ox.utrzymanieGarnizonuPieniadz, 'wars', JSON.stringify(x.wars).slice(0, 150));
  console.log('T', t, 'owner1 base miasta', oy.miasta, 'jw', oy.jednostkiWojskowe, 'cw', oy.jednostkiCywilne, 'sumaLudkow', oy.sumaLudkow, 'garrisonPieniadz', oy.utrzymanieGarnizonuPieniadz, 'wars', JSON.stringify(y.wars).slice(0, 150));
  const idsX = new Set(ox.miastaWojsko.map(c => c.cityId + ':' + c.wojsko));
  const idsY = new Set(oy.miastaWojsko.map(c => c.cityId + ':' + c.wojsko));
  console.log('  only kand', [...idsX].filter(v => !idsY.has(v)).join(' ') || '-', '| only base', [...idsY].filter(v => !idsX.has(v)).join(' ') || '-');
}

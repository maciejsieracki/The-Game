'use strict';
// usage: node dump.cjs <bundle.cjs> <seed> <typ> <out.json>
const fs = require('fs');
const [, , BUNDLE, SEED, TYP, OUT] = process.argv;
const M = require(BUNDLE);
const density = { rivers: 'medium', forest: 'medium', desert: 'medium', relief: 'medium' };
const map = M.generujSwiat(Number(SEED), 'standardowy', TYP, { worldDensity: density });
const out = {};
for (const k of Object.keys(map.hexes)) {
  const h = map.hexes[k];
  out[k] = [h.terenBazowy, h.rzeka && h.rzeka.obecna ? 1 : 0, h.nakladka || ''];
}
fs.writeFileSync(OUT, JSON.stringify(out));
console.log('dumped', Object.keys(out).length);

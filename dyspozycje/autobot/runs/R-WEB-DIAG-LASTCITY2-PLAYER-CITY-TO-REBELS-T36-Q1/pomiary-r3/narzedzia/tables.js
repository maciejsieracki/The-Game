'use strict';
// node tables.js <run.json>... : tabela tura -> stan Memfis (pop, szPct, porPct, band, grace, garnizon, barbarzyncy<=5/<=1 hex, wrogowie(inne)<=5, wzrostUlamkowy, nakarmione, poziomRacji)
const fs = require('fs');
const hd = (a, b) => (Math.abs(a.q - b.q) + Math.abs((-a.q - a.r) - (-b.q - b.r)) + Math.abs(a.r - b.r)) / 2;
const mode = process.env.MODE || 'full';
for (const f of process.argv.slice(2)) {
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  const label = f.split('/').slice(-2)[0] + ' s' + j.seed;
  console.log(`\n### ${label} done=${j.done}`);
  console.log('| T | pop | szPct | porPct | pasmo | lask | garn | barb<=5 | barb<=1 | inni<=5 | wzrUlam | nakarm | racja |');
  console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  let barbT5 = 0, barbT1 = 0, maxBarb5 = 0;
  for (const p of j.perTurn) {
    const hc = (p.humanCities || []).find((c) => c.cityId === 'city0') || {};
    const dc = p.dump && p.dump.cities ? p.dump.cities.find((c) => c.id === 'city0') : null;
    if (!dc) continue;
    const g = (p.units || []).filter((u) => u.q === dc.q && u.r === dc.r).length;
    const near = ((p.enemies && p.enemies.near) || []).filter((u) => hd(u, dc) <= 5);
    const barb = near.filter((u) => u.ownerId === -1);
    const b1 = barb.filter((u) => hd(u, dc) <= 1).length;
    if (barb.length) barbT5++; if (b1) barbT1++; if (barb.length > maxBarb5) maxBarb5 = barb.length;
    const show = mode === 'full' ? (p.turn >= 26 || p.turn % 5 === 0 || p.turn === 1) : true;
    if (show) console.log(`| ${p.turn} | ${hc.population} | ${hc.szPct} | ${hc.porPct} | ${hc.bandLabel} | ${hc.revoltGraceRemaining} | ${g} | ${barb.length} | ${b1} | ${near.length - barb.length} | ${dc.wzrostUlamkowy !== undefined ? +dc.wzrostUlamkowy.toFixed(2) : '-'} | ${dc.nakarmione} | ${dc.poziomRacji} |`);
  }
  console.log(`podsumowanie: tury z barbarzynca<=5hex: ${barbT5}/${j.perTurn.length}; tury z barbarzynca<=1hex: ${barbT1}; max barbarzyncow<=5hex: ${maxBarb5}`);
}

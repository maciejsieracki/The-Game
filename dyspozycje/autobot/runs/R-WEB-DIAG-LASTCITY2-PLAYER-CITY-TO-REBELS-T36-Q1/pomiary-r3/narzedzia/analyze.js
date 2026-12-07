'use strict';
// Analiza surowych JSON z runner.cjs: tabela tura -> stan Memfis (miasto gracza, ownerId 0).
const fs = require('fs');
const files = process.argv.slice(2);
const dist = (a, b) => (Math.abs(a.q - b.q) + Math.abs((-a.q - a.r) - (-b.q - b.r)) + Math.abs(a.r - b.r)) / 2;
for (const f of files) {
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  console.log(`\n=== ${f.split('/').slice(-2).join('/')} | done=${j.done} err=${(j.error || '').slice(0, 80)} | taxSet=${JSON.stringify(j.taxSet || null)} taxGet=${JSON.stringify(j.taxGetAfter || null)}`);
  console.log('turn pop szPct prawPct porPct band grace garr enemies5 owner(-99?) taxLine osiedle units(players)');
  let prevOwner = null;
  for (const p of j.perTurn) {
    const hc = (p.humanCities || []).find((c) => c.cityId === 'city0') || (p.humanCities || [])[0];
    const dumpCity = p.dump && p.dump.cities ? p.dump.cities.find((c) => c.id === 'city0') : null;
    const cq = dumpCity ? dumpCity.q : null;
    const cr = dumpCity ? dumpCity.r : null;
    const units = p.units || [];
    const garr = units.filter((u) => cq !== null && dist(u, { q: cq, r: cr }) === 0).length;
    let en5 = 'NIE_ZMIERZONO';
    if (p.enemies && p.enemies.near && cq !== null) {
      const list = p.enemies.near.filter((u) => dist(u, { q: cq, r: cr }) <= 5);
      en5 = list.length + (list.length ? ':' + [...new Set(list.map((u) => u.typeId + '/o' + u.ownerId))].join(',') : '');
    }
    const ownerChange = (p.owner || []).filter((o) => o.cityId === 'city0');
    const ownerTxt = ownerChange.length ? ownerChange.map((o) => `${o.turn}:${o.oldOwner}->${o.newOwner}`).join(';') : '-';
    const tax = hc && hc.szLines ? (hc.szLines.find((l) => l.id === 'wysokie_podatki') || {}).value : undefined;
    const osi = hc && hc.szLines ? (hc.szLines.find((l) => l.id === 'osiedle') || {}).value : undefined;
    const row = [p.turn, hc ? hc.population : '-', hc ? hc.szPct : '-', hc ? hc.prawPct : '-', hc ? hc.porPct : '-',
      hc ? hc.bandLabel : '-', hc ? hc.revoltGraceRemaining : '-', garr, en5, ownerTxt,
      tax === undefined ? '-' : +tax.toFixed(2), osi === undefined ? '-' : osi, units.length];
    console.log(row.join(' '));
    prevOwner = ownerTxt;
  }
}

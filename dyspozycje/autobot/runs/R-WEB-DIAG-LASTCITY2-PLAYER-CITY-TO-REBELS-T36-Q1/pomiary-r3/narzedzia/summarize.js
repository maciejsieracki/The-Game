'use strict';
// Skrót serii: node summarize.js <run.json>...  -> jeden wiersz na przebieg + zdarzenia garnizonu.
const fs = require('fs');
const hd = (a, b) => (Math.abs(a.q - b.q) + Math.abs((-a.q - a.r) - (-b.q - b.r)) + Math.abs(a.r - b.r)) / 2;
const rows = [];
for (const f of process.argv.slice(2)) {
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  const label = f.split('/').slice(-2)[0];
  let minPor = 1e9, minPorT = 0, maxPop = 0, maxPopT = 0, bunt = null, lastTurn = 0, lastGarr = null;
  let maxGrace = 0;
  const garrEv = [];
  let prevGarr = null;
  for (const p of j.perTurn) {
    lastTurn = p.turn;
    const hc = (p.humanCities || []).find((c) => c.cityId === 'city0');
    const dc = p.dump && p.dump.cities ? p.dump.cities.find((c) => c.id === 'city0') : null;
    if (hc && typeof hc.porPct === 'number') {
      if (hc.porPct < minPor) { minPor = hc.porPct; minPorT = p.turn; }
      if (hc.population > maxPop) { maxPop = hc.population; maxPopT = p.turn; }
      if (hc.revoltGraceRemaining != null && hc.revoltGraceRemaining > maxGrace) maxGrace = hc.revoltGraceRemaining;
    }
    const ch = (p.owner || []).find((o) => o.cityId === 'city0' && o.newOwner === -99);
    if (ch && !bunt) bunt = { turn: ch.turn, path: ch.path, porPct: ch.porPct, pop: ch.population };
    if (dc && dc.ownerId !== 0 && !bunt) bunt = { turn: p.turn, path: 'dump.ownerId=' + dc.ownerId };
    if (dc) {
      const g = (p.units || []).filter((u) => u.q === dc.q && u.r === dc.r).length;
      if (prevGarr !== null && g !== prevGarr) {
        const near = ((p.enemies && p.enemies.near) || []).filter((u) => hd(u, dc) <= 5);
        garrEv.push(`T${p.turn}: garnizon ${prevGarr}->${g}; wrogow<=5hex: ${near.length}${near.length ? ' (' + [...new Set(near.map((u) => u.typeId + '/o' + u.ownerId))].join(',') + ')' : ''}; w<=1hex: ${near.filter((u) => hd(u, dc) <= 1).length}`);
      }
      prevGarr = g; lastGarr = g;
    }
  }
  const uf = [];
  for (const p of j.perTurn) for (const o of ((p.unitFlow || {}).owners || [])) if (o.owner === 0 && (o.zniknieteBezPrzyczyny || Object.keys(o.zniknietePrzyczyny || {}).length)) uf.push(`T${p.turn}:${JSON.stringify(o.zniknietePrzyczyny)}+bezPrzyczyny${o.zniknieteBezPrzyczyny}`);
  rows.push({ label, seed: j.seed, done: j.done, err: (j.error || '').slice(0, 60), lastTurn, bunt: bunt ? JSON.stringify(bunt) : 'brak do T' + lastTurn, minPor: minPor === 1e9 ? null : `${minPor}@T${minPorT}`, maxPop: `${maxPop}@T${maxPopT}`, maxGrace, garrLast: lastGarr, garrEv, uf: uf.slice(0, 6), actions: (j.actions || []).length });
}
for (const r of rows) {
  console.log(`${r.label} s${r.seed} done=${r.done} lastT=${r.lastTurn} bunt=${r.bunt} minPor=${r.minPor} maxPop=${r.maxPop} maxGrace=${r.maxGrace} garrLast=${r.garrLast} actions=${r.actions} ${r.err}`);
  r.garrEv.forEach((e) => console.log('    ' + e));
  if (r.uf.length) console.log('    unitFlow(gracz): ' + r.uf.join(' | '));
}

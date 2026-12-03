const fs = require('fs');
// Uzycie: node table-from-trace.cjs run-4242-trace.trim.json.gz (plik .gz lub surowy JSON)
const zlib = require('zlib');
const raw = fs.readFileSync(process.argv[2]);
const T = JSON.parse((process.argv[2].endsWith('.gz') ? zlib.gunzipSync(raw) : raw).toString('utf8'));
const pt = T.perTurn;
const get = (p, id) => p.cities.find(c => c.id === id);
// first appearance of each city id (new city founded)
const first = {};
for (const p of pt) for (const c of p.cities) if (first[c.id] === undefined) first[c.id] = p.turn;
const newCities = Object.entries(first).filter(([id, t]) => t > 1).map(([id, t]) => {
  const c = get(pt[t - 1], id); return `T${t}:${c.name}(o${c.owner})`;
});
console.log('NEW CITIES (first seen after T1):', newCities.join(', '));
const rows = [];
rows.push('| T | Xi\'an pop | Xi\'an frac | Xi\'an racja | Xi\'an cap | Xi\'an Spichlerz | Xi\'an %/tura | Xi\'an zdarzenia | Pekin owner | Pekin pop | Pekin frac | Pekin racja | Pekin cap | Pekin Spichlerz | Pekin %/tura | Pekin zdarzenia |');
rows.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (let i = 0; i < pt.length; i++) {
  const p = pt[i], t = p.turn;
  const tr = p.trace || [];
  const gx = tr.find(e => e.t === 'grow' && e.cityId === 'city3');
  const gp = tr.find(e => e.t === 'grow' && e.cityId === 'city5');
  const x = get(p, 'city3'), y = get(p, 'city5');
  const evX = [];
  if (gx) {
    if (gx.wzrost) evX.push(`wzrost ${gx.popPrzed}→${gx.popPo}`);
    else evX.push(`bez wzrostu (${gx.popPo})`);
  }
  const xPrev = i > 0 ? get(pt[i - 1], 'city3') : null;
  if (xPrev && x.pop < (gx ? gx.popPo : x.pop)) evX.push(`założenie miasta (${gx.popPo}→${x.pop}, nowe miasto: ${newCities.filter(s => s.startsWith('T' + t + ':')).map(s => s.split(':')[1]).join('/') || 'brak'})`);
  const evP = [];
  if (gp) {
    if (gp.wzrost) evP.push(`wzrost ${gp.popPrzed}→${gp.popPo}`);
    else evP.push(`bez wzrostu (${gp.popPo})`);
  }
  const yPrev = i > 0 ? get(pt[i - 1], 'city5') : null;
  if (gp && y.pop < gp.popPo) evP.push(`założenie miasta (${gp.popPo}→${y.pop}, nowe miasto: ${newCities.filter(s => s.startsWith('T' + t + ':')).map(s => s.split(':')[1]).join('/') || 'brak'})`);
  rows.push(`| ${t} | ${x.pop} | ${x.frac.toFixed(4)} | ${x.racja} | ${gx ? gx.cap : '-'} | ${gx ? gx.maSp : '-'} | ${gx ? gx.pct.toFixed(2) : '-'} | ${evX.join('; ') || '-'} | ${y.owner} | ${y.pop} | ${y.frac.toFixed(4)} | ${y.racja} | ${gp ? gp.cap : '-'} | ${gp ? gp.maSp : '-'} | ${gp ? gp.pct.toFixed(2) : '-'} | ${evP.join('; ') || '-'} |`);
}
console.log(rows.join('\n'));

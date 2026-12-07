const fs = require('fs');
const S = '/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad/q-inland';
const out = [];
out.push('| ziarno | heksów różnych (terren/rzeka) | rec: woda | nodel: woda | nodel: heksy jezior (getLakeHexSet) | nodel: jezior przy rzece | nodel: składowe jezior (rozmiary) |');
out.push('|---|---|---|---|---|---|---|');
const WATER = new Set(['morze', 'plytkie_morze', 'wybrzeze']);
for (let seed = 1; seed <= 6; seed++) {
  const fr = S + '/dump/rec-' + seed + '.json';
  const fn = S + '/dump/nodel-' + seed + '.json';
  if (!fs.existsSync(fr) || !fs.existsSync(fn)) { out.push(`| ${seed} | brak pliku | | | | | |`); continue; }
  const R = JSON.parse(fs.readFileSync(fr, 'utf8'));
  const N = JSON.parse(fs.readFileSync(fn, 'utf8'));
  let diff = 0; let wR = 0; let wN = 0;
  for (const k of Object.keys(R.dump)) {
    if (R.dump[k] !== N.dump[k]) diff++;
    const tr = R.dump[k].split('|')[0];
    const tn = N.dump[k].split('|')[0];
    if (WATER.has(tr)) wR++;
    if (WATER.has(tn)) wN++;
  }
  const lakes = new Set(N.lakes);
  // składowe jezior w nodel
  const seen = new Set(); const sizes = []; let nearRiver = 0;
  const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
  for (const k of lakes) {
    if (seen.has(k)) continue;
    const comp = [k]; seen.add(k);
    for (let i = 0; i < comp.length; i++) {
      const [q, r] = comp[i].split(',').map(Number);
      for (const [dq, dr] of D) {
        const nk = `${q + dq},${r + dr}`;
        if (lakes.has(nk) && !seen.has(nk)) { seen.add(nk); comp.push(nk); }
      }
    }
    sizes.push(comp.length);
    if (comp.some((ck) => { const [q, r] = ck.split(',').map(Number); return D.some(([dq, dr]) => (N.dump[`${q + dq},${r + dr}`] || '').split('|')[1] === '1') || (N.dump[ck] || '').split('|')[1] === '1'; })) nearRiver += comp.length;
  }
  out.push(`| ${seed} | ${diff} | ${wR} | ${wN} | ${lakes.size} | ${nearRiver} | ${sizes.sort((a, b) => b - a).join(', ') || '-'} |`);
}
process.stdout.write(out.join('\n') + '\n');

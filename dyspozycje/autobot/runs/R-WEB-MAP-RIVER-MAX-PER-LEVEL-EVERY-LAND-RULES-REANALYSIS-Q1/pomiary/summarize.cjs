'use strict';
// Agregacja wyników rivers-measure.cjs: tabela per klasa masy × poziom × typ × rozmiar (uśrednione po ziarnach).
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, 'out');
const CLASSES = [['maleńka<=8', 0, 8], ['mała 9-79', 9, 79], ['średnia 80-399', 80, 399], ['duża 400-1999', 400, 1999], ['kontynent>=2000', 2000, 1e9]];
const LEVELS = ['Mało', 'Normalnie', 'Dużo'];
const rows = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : 'n/a');
const lines = [];
lines.push('## Tabela A: mapy (średnia po ziarnach 42/7/123)');
lines.push('');
lines.push('| rozmiar | typ | poziom | ziarna | land (pola) | masy | ścieżki rzek | masy BEZ rzeki | masy ≤8 pól | gen s (śr.) |');
lines.push('|---|---|---|---|---|---|---|---|---|---|');
const groupsA = {};
for (const r of rows) {
  const k = [r.size, r.typ, r.rivers].join('|');
  (groupsA[k] = groupsA[k] || []).push(r);
}
for (const size of ['Mały', 'Standardowy']) for (const typ of ['kontynenty', 'pangea', 'wyspy']) for (const lvl of LEVELS) {
  const g = groupsA[[size, typ, lvl].join('|')] || [];
  if (!g.length) { lines.push(`| ${size} | ${typ} | ${lvl} | — | NIE ZMIERZONO | | | | | |`); continue; }
  const noRiver = g.map((r) => r.masses.filter((m) => !m.rivers).length);
  const le8 = g.map((r) => r.masses.filter((m) => m.size <= 8).length);
  lines.push(`| ${size} | ${typ} | ${lvl} | ${g.map((r) => r.seed).join('/')} | ${f2(mean(g.map((r) => r.landHexes)))} | ${f2(mean(g.map((r) => r.nMasses)))} | ${f2(mean(g.map((r) => r.nRiverPaths)))} | ${f2(mean(noRiver))} | ${f2(mean(le8))} | ${f2(mean(g.map((r) => r.genMs / 1000)))} |`);
}
lines.push('');
lines.push('## Tabela B: per klasa masy × poziom × typ × rozmiar (wartości średnie po masach i ziarnach)');
lines.push('');
lines.push('| rozmiar | typ | poziom | klasa masy | n mas | rzek/masę | % mas bez rzeki | pokrycie ≤1 | pokrycie ≤2 | dł. rzek/masę |');
lines.push('|---|---|---|---|---|---|---|---|---|---|');
for (const size of ['Mały', 'Standardowy']) for (const typ of ['kontynenty', 'pangea', 'wyspy']) for (const lvl of LEVELS) {
  const g = groupsA[[size, typ, lvl].join('|')] || [];
  if (!g.length) continue;
  for (const [name, lo, hi] of CLASSES) {
    const ms = g.flatMap((r) => r.masses.filter((m) => m.size >= lo && m.size <= hi));
    if (!ms.length) continue;
    lines.push(`| ${size} | ${typ} | ${lvl} | ${name} | ${ms.length} | ${f2(mean(ms.map((m) => m.rivers)))} | ${f2(100 * mean(ms.map((m) => (m.rivers ? 0 : 1))))} | ${f2(mean(ms.map((m) => m.cov1)))} | ${f2(mean(ms.map((m) => m.cov2)))} | ${f2(mean(ms.map((m) => m.riverLen)))} |`);
  }
}
lines.push('');
lines.push('## Tabela C: kinds rzek per poziom (suma po mapach, średnio na mapę)');
lines.push('');
lines.push('| rozmiar | typ | poziom | main | medium | short | tributary |');
lines.push('|---|---|---|---|---|---|---|');
for (const size of ['Mały', 'Standardowy']) for (const typ of ['kontynenty', 'pangea', 'wyspy']) for (const lvl of LEVELS) {
  const g = groupsA[[size, typ, lvl].join('|')] || [];
  if (!g.length) continue;
  const kk = (key) => f2(mean(g.map((r) => r.masses.reduce((a, m) => a + (m.kinds[key] || 0), 0))));
  lines.push(`| ${size} | ${typ} | ${lvl} | ${kk('main')} | ${kk('medium')} | ${kk('short')} | ${kk('tributary')} |`);
}
fs.writeFileSync(path.join(__dirname, 'summary.md'), lines.join('\n') + '\n');
console.log(lines.join('\n'));

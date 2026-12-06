'use strict';
// Porównanie kandydat (out/) vs main (out-main/): tabela per rozmiar × typ × poziom (średnia po ziarnach 42/7/123)
// oraz per-mapa surowe liczby (do cytowania w raporcie). Zapis: summary-compare.md.
const fs = require('fs');
const path = require('path');
const DIRS = { cand: path.join(__dirname, 'out'), main: path.join(__dirname, 'out-main') };
const load = (d) => fs.readdirSync(d).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')));
const rows = { cand: load(DIRS.cand), main: load(DIRS.main) };
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : 'n/a');
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : 'n/a');
const LEVELS = ['Mało', 'Normalnie', 'Dużo'];
const out = [];
out.push('## Tabela D: kandydat 0d3b4cdf0 vs main 64c151a51 (średnia po ziarnach 42/7/123; Duży: tylko ziarno 42)');
out.push('');
out.push('| rozmiar | typ | poziom | ziarna | masy | ścieżki rzek K | ścieżki rzek M | masy BEZ rzeki K | masy BEZ rzeki M | gen s K | gen s M | load1 K (śr.) | load1 M (śr.) |');
out.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const sizes = ['Mały', 'Standardowy', 'Duży'];
const types = ['kontynenty', 'pangea', 'wyspy', 'ziemia'];
const key = (r) => [r.size, r.typ, r.rivers].join('|');
const group = (arr) => arr.reduce((m, r) => { (m[key(r)] = m[key(r)] || []).push(r); return m; }, {});
const gc = group(rows.cand);
const gm = group(rows.main);
const noRiver = (r) => r.masses.filter((m) => !m.rivers).length;
for (const size of sizes) for (const typ of types) for (const lvl of LEVELS) {
  const k = [size, typ, lvl].join('|');
  const c = gc[k] || []; const m = gm[k] || [];
  if (!c.length && !m.length) continue;
  const f = (g, fn) => (g.length ? f1(mean(g.map(fn))) : 'NIE ZMIERZONO');
  out.push(`| ${size} | ${typ} | ${lvl} | ${c.map((r) => r.seed).join('/') || '—'} / ${m.map((r) => r.seed).join('/') || '—'} | ${f(c, (r) => r.nMasses)} | ${f(c, (r) => r.nRiverPaths)} | ${f(m, (r) => r.nRiverPaths)} | ${f(c, noRiver)} | ${f(m, noRiver)} | ${f(c, (r) => r.genMs / 1000)} | ${f(m, (r) => r.genMs / 1000)} | ${f2(mean(c.map((r) => r.load.loadAvg1Before)))} | ${f2(mean(m.map((r) => r.load.loadAvg1Before)))} |`);
}
out.push('');
out.push('## Tabela E: surowe mapy (wszystkie zmierzone; K = kandydat, M = main)');
out.push('');
out.push('| plik | ziarno | masy | masy <=8 | BEZ rzeki | ścieżki | orphan | genMs | load1 przed | git |');
out.push('|---|---|---|---|---|---|---|---|---|---|');
for (const side of ['cand', 'main']) {
  for (const r of rows[side].sort((a, b) => (a.size + a.typ + a.rivers + a.seed).localeCompare(b.size + b.typ + b.rivers + b.seed))) {
    out.push(`| ${side.toUpperCase()} ${r.size} ${r.typ} ${r.rivers} | ${r.seed} | ${r.nMasses} | ${r.masses.filter((m) => m.size <= 8).length} | ${noRiver(r)} | ${r.nRiverPaths} | ${r.orphanPaths} | ${r.genMs} | ${f2(r.load.loadAvg1Before)} | ${String(r.git).slice(0, 9)} |`);
  }
}
fs.writeFileSync(path.join(__dirname, 'summary-compare.md'), out.join('\n') + '\n');
console.log(out.slice(0, 60).join('\n'));

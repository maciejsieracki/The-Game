'use strict';
// Tabela (b) w rozbiciu na ziarno: klasa masy × poziom × typ × rozmiar × ziarno, dla kandydata (out/) i main (out-main/).
// Zapis: summary-by-seed.md. Liczby = średnie po masach danej klasy w JEDNEJ mapie (ziarno).
const fs = require('fs');
const path = require('path');
const CLASSES = [['<=8', 0, 8], ['9-79', 9, 79], ['80-399', 80, 399], ['400-1999', 400, 1999], ['>=2000', 2000, 1e9]];
const LEVELS = ['Mało', 'Normalnie', 'Dużo'];
const load = (d) => fs.readdirSync(d).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')));
const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const f1 = (x) => (Number.isFinite(x) ? x.toFixed(1) : 'n/a');
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : 'n/a');
const out = ['## Tabela B-seed: klasa masy × poziom × typ × rozmiar × ziarno (K = kandydat 0d3b4cdf0, M = main 64c151a51)', '',
  '| rozmiar | typ | poziom | ziarno | klasa (pola) | n mas K | rzek/masę K | % BEZ rzeki K | pokrycie≤1 K | pokrycie≤2 K | n mas M | rzek/masę M | % BEZ rzeki M | pokrycie≤1 M |',
  '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
const sides = { K: load(path.join(__dirname, 'out')), M: load(path.join(__dirname, 'out-main')) };
const find = (arr, size, typ, lvl, seed) => arr.find((r) => r.size === size && r.typ === typ && r.rivers === lvl && r.seed === seed);
for (const size of ['Mały', 'Standardowy', 'Duży']) for (const typ of ['kontynenty', 'pangea', 'wyspy', 'ziemia']) for (const lvl of LEVELS) for (const seed of [42, 7, 123]) {
  const k = find(sides.K, size, typ, lvl, seed);
  const m = find(sides.M, size, typ, lvl, seed);
  if (!k && !m) continue;
  for (const [name, lo, hi] of CLASSES) {
    const pick = (r) => (r ? r.masses.filter((x) => x.size >= lo && x.size <= hi) : []);
    const mk = pick(k); const mm = pick(m);
    if (!mk.length && !mm.length) continue;
    const cell = (ms, fn) => (ms.length ? fn(ms) : '—');
    out.push(`| ${size} | ${typ} | ${lvl} | ${seed} | ${name} | ${cell(mk, (x) => x.length)} | ${cell(mk, (x) => f1(mean(x.map((m1) => m1.rivers))))} | ${cell(mk, (x) => f1(100 * mean(x.map((m1) => (m1.rivers ? 0 : 1)))))} | ${cell(mk, (x) => f2(mean(x.map((m1) => m1.cov1))))} | ${cell(mk, (x) => f2(mean(x.map((m1) => m1.cov2))))} | ${cell(mm, (x) => x.length)} | ${cell(mm, (x) => f1(mean(x.map((m1) => m1.rivers))))} | ${cell(mm, (x) => f1(100 * mean(x.map((m1) => (m1.rivers ? 0 : 1)))))} | ${cell(mm, (x) => f2(mean(x.map((m1) => m1.cov1))))} |`);
  }
}
fs.writeFileSync(path.join(__dirname, 'summary-by-seed.md'), out.join('\n') + '\n');
console.log(`rows=${out.length - 4}`);

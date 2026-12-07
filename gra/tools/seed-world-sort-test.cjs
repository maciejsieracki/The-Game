'use strict';
/**
 * seed-world-sort-test.cjs -- R-WEB-SAVELOAD-SEED1-WORLD-NONDETERMINISM-DIAG-Q1 (runda 3).
 * Mikro-test: czy Array.prototype.sort z komparatorem `a.d - b.d || rand() * 2 - 1` (gen-helpers.ts:10066, 11465)
 * jest deterministyczny przy tym samym wejsciu i tym samym strumieniu rand -- w trakcie rozgrzewania JIT.
 * Uzycie: node tools/seed-world-sort-test.cjs [iteracje] [flagi node np. --no-opt przez NODE_OPTIONS]
 */
function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const N = Number(process.argv[2] || 200000);
const base = [];
for (let i = 0; i < 8; i++) base.push({ q: 10 + i, r: 20 + (i % 3), d: 1 + (i % 2) });
function once(seed) {
  const rand = mulberry32(seed);
  const arr = base.map((o) => ({ ...o }));
  let calls = 0;
  arr.sort((a, b) => { calls++; return a.d - b.d || rand() * 2 - 1; });
  return calls + ':' + arr.map((o) => o.q).join(',');
}
const ref = once(12345);
let mismatches = 0;
const seen = new Map();
for (let i = 0; i < N; i++) {
  const r = once(12345);
  if (r !== ref) { mismatches++; seen.set(r, (seen.get(r) || 0) + 1); }
}
console.log(JSON.stringify({ N, ref, mismatches, variants: [...seen.entries()].slice(0, 5), node: process.version }));

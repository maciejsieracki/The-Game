'use strict';
/**
 * R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (r5): metryka "najdalszy punkt lądu od rzeki" (w heksach).
 * Użycie: node river-farthest-land.cjs <katalog-gra> <w> <h> <seed> <typ> <landFraction> [rivers=high]
 * Dla każdego heksa lądu: odległość (krokami po heksach LĄDU tej samej masy) do najbliższego heksa z rzeką.
 * Masy bez żadnej rzeki liczone osobno (landNoRiver). Wypisuje jedną linię JSON.
 */
const fs = require('fs');
const path = require('path');
const GRA = path.resolve(process.argv[2]);
const [w, h, seed, typ, lf, rivers] = process.argv.slice(3);
const esbuild = require(path.join(GRA, 'node_modules', 'esbuild'));
const tag = `${process.pid}`;
const ENTRY = path.join(GRA, 'tools', `.river-farthest-entry-${tag}.ts`);
const BUNDLE = path.join(GRA, 'tools', `.river-farthest-bundle-${tag}.cjs`);
fs.writeFileSync(ENTRY, `export { generateMap } from '../src/map/generator';
export { groupLandMassKeys } from '../src/map/gen-helpers';
`, 'utf8');
esbuild.buildSync({
  entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  outfile: BUNDLE, absWorkingDir: GRA, loader: { '.ts': 'ts', '.json': 'json' }, logLevel: 'silent',
});
const M = require(BUNDLE);
fs.unlinkSync(ENTRY);
const W = Number(w);
const H = Number(h);
const t0 = Date.now();
const map = M.generateMap(W, H, Number(seed), typ, {
  mapSizeMenuLabel: 'Standardowy',
  landFraction: Number(lf),
  worldDensity: { rivers: rivers || 'high', forest: 'medium', desert: 'medium', relief: 'medium' },
});
const ms = Date.now() - t0;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
const masses = M.groupLandMassKeys(map.hexes);
let maxDist = 0;
let maxWhere = null;
let sum = 0;
let n = 0;
let landNoRiver = 0;
let massesNoRiver = 0;
const all = [];
for (const mass of masses) {
  const set = new Set(mass);
  const dist = new Map();
  const queue = [];
  for (const k of mass) {
    if (map.hexes[k] && map.hexes[k].rzeka && map.hexes[k].rzeka.obecna) {
      dist.set(k, 0);
      queue.push(k);
    }
  }
  if (queue.length === 0) {
    landNoRiver += mass.length;
    massesNoRiver++;
    continue;
  }
  for (let i = 0; i < queue.length; i++) {
    const k = queue[i];
    const [q, r] = k.split(',').map(Number);
    for (const [dq, dr] of DIRS) {
      const nk = `${q + dq},${r + dr}`;
      if (set.has(nk) && !dist.has(nk)) {
        dist.set(nk, dist.get(k) + 1);
        queue.push(nk);
      }
    }
  }
  for (const [k, d] of dist) {
    all.push(d);
    sum += d;
    n++;
    if (d > maxDist) { maxDist = d; maxWhere = k; }
  }
}
all.sort((a, b) => a - b);
const p = (x) => all[Math.min(all.length - 1, Math.floor(all.length * x))];
const far = (t) => all.filter((d) => d > t).length;
console.log(JSON.stringify({
  w: W, h: H, seed: Number(seed), typ, rivers: rivers || 'high',
  landHexes: masses.reduce((a, m) => a + m.length, 0),
  paths: (map.riverPaths ?? []).length,
  maxDistFromRiver: maxDist, maxWhere, meanDist: Number((sum / n).toFixed(2)),
  p50: p(0.5), p90: p(0.9), p99: p(0.99),
  landFartherThan5: far(5), landFartherThan8: far(8), landFartherThan12: far(12),
  massesNoRiver, landHexesInMassesNoRiver: landNoRiver, ms,
}));
fs.unlinkSync(BUNDLE);

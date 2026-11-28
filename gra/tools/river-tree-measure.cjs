'use strict';
/**
 * Pomiar struktury rzek (R-WEB-MAP-RIVER-GEN-SEP1-Q1):
 *   node tools/river-tree-measure.cjs <w> <h> <seed> [kind]
 * Wypisuje jedną linię JSON: liczby main/medium/tributary, stosunki, udział lądu pod rzekami, najgorszy odstęp ujść, czas.
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');
const GRA = path.resolve(__dirname, '..');
const tag = String(process.pid);
const entry = path.join(__dirname, `.river-tree-measure-entry-${tag}.ts`);
const bundle = path.join(__dirname, `.river-tree-measure-bundle-${tag}.cjs`);
fs.writeFileSync(entry,
  `export { generateMap } from '../src/map/generator';
export { assertRiverPathAdjacent, worstMainRiverCoastMouthGapOnMass, oceanConnectedWaterKeys, groupLandMassKeys } from '../src/map/gen-helpers';`, 'utf8');
esbuild.buildSync({
  entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: GRA, logLevel: 'silent',
});
const M = require(bundle);
const [, , W, H, SEED, KIND] = process.argv;
const w = +W, h = +H, seed = +SEED, kind = KIND || 'kontynenty';
const origInfo = console.info;
console.info = () => {};
console.warn = () => {};
const t0 = Date.now();
const map = M.generateMap(w, h, seed, kind, {
  mapSizeMenuLabel: 'Standardowy',
  worldDensity: { rivers: 'medium', forest: 'medium', desert: 'medium', relief: 'medium' },
});
const ms = Date.now() - t0;
console.info = origInfo;
const kinds = {};
const hexSet = new Set();
map.riverPaths.forEach((p, i) => {
  const k = map.riverPathKinds[i];
  kinds[k] = (kinds[k] || 0) + 1;
  for (const c of p) hexSet.add(c.q + ',' + c.r);
});
let land = 0;
for (const hx of Object.values(map.hexes)) {
  const t = hx.terenBazowy;
  if (t !== 'morze' && t !== 'plytkie_morze') land++;
}
const main = kinds.main || 0;
const med = kinds.medium || 0;
const tri = kinds.tributary || 0;
let adj = 0;
for (const p of map.riverPaths) if (!M.assertRiverPathAdjacent(p)) adj++;
let worstGap = 0;
const ocean = M.oceanConnectedWaterKeys(map.hexes, w, h);
for (const mass of M.groupLandMassKeys(map.hexes).filter((m) => m.length >= 8)) {
  const r = M.worstMainRiverCoastMouthGapOnMass(new Set(mass), map.hexes, map.riverPaths, map.riverPathKinds ?? [], w, h, ocean, 7);
  if (r.worstGap > worstGap) worstGap = r.worstGap;
}
console.log(JSON.stringify({
  w, h, seed, kind, ms, main, med, tri, short: kinds.short || 0,
  perMain: main ? +(med / main).toFixed(2) : null,
  perMed: med ? +(tri / med).toFixed(2) : null,
  riverHexShare: +(hexSet.size / Math.max(1, land)).toFixed(3), land, nonAdj: adj, worstMouthGap: worstGap,
}));
try { fs.unlinkSync(bundle); fs.unlinkSync(entry); } catch { /* ok */ }

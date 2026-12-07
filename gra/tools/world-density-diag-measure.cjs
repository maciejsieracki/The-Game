'use strict';
/** DIAG (R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1): pomiar pustyni i rzek per tier, ziarno, rozmiar. */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const ENTRY = path.resolve(__dirname, '.world-density-diag-entry.ts');
const BUNDLE = path.resolve(__dirname, '.world-density-diag-bundle.cjs');
fs.writeFileSync(ENTRY, `
export { generujSwiat } from '../src/map/generator';
export { TerenBazowy, Nakladka } from '../src/types/hex';
`, 'utf8');
esbuild.buildSync({
  entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs',
  target: 'node18', outfile: BUNDLE, logLevel: 'silent', resolveExtensions: ['.ts', '.js', '.json'],
});
const M = require(BUNDLE);
const sizes = (process.env.WD_SIZES || 'maly,standardowy').split(',');
const seeds = (process.env.WD_SEEDS || '1,7,42,99,2026').split(',').map(Number);
const tiers = (process.env.WD_TIERS || 'low,medium,high').split(',');
const preset = (t) => ({ resources: 'medium', rivers: t, desert: t, forest: 'medium', relief: 'medium' });
for (const size of sizes) for (const seed of seeds) for (const t of tiers) {
  const t0 = Date.now();
  const map = M.generujSwiat(seed, size, 'kontynenty', { worldDensity: preset(t), mapSizeMenuLabel: size === 'maly' ? 'Mały' : 'Standardowy' });
  const ms = Date.now() - t0;
  let des = 0, riv = 0;
  for (const h of Object.values(map.hexes)) {
    if (h.terenBazowy === M.TerenBazowy.Pustynia) des++;
    if (h.rzeka && h.rzeka.obecna) riv++;
  }
  const paths = map.riverPaths?.length ?? 0;
  console.log(JSON.stringify({ size, seed, tier: t, des, rivHexes: riv, paths, ms }));
}

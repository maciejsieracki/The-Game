'use strict';
/* DIAG (R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1): tabela pomiarów gęstości.
 * Użycie: node tools/world-density-diag-table.cjs <rozmiar: maly|standardowy> <tryb: all|rivers|desert>
 * Tylko odczyt generatora (zero zmian w src/data). Wypisuje CSV na stdout. */
const path = require('path');
const fs = require('fs');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));
const rozmiar = process.argv[2] || 'maly';
const mode = process.argv[3] || 'all';
const entry = `
export { generujSwiat } from '../src/map/generator';
export { resolveWorldGenNumbers, DEFAULT_WORLD_DENSITY, riverMinPathLengthForTier } from '../src/map/newGameMapDefaults';
export { TerenBazowy, Nakladka } from '../src/types/hex';
`;
const bundle = path.join(process.env.DIAG_OUT || '/tmp', 'world-density-diag-bundle-' + process.pid + '.cjs');
esbuild.buildSync({
  stdin: { contents: entry, resolveDir: __dirname, sourcefile: 'diag-entry.ts', loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: bundle, logLevel: 'silent',
  resolveExtensions: ['.ts', '.js', '.json'],
});
const M = require(bundle);
const SEEDS = [1, 7, 42, 99, 2026];
const TIERS = ['low', 'medium', 'high'];
const LABEL = { low: 'Mało', medium: 'Normalnie', high: 'Dużo' };
const menu = rozmiar === 'maly' ? 'Mały' : 'Standardowy';
const preset = (res, riv, des) => ({ resources: res, rivers: riv, desert: des, forest: 'medium', relief: 'medium' });
function measure(map) {
  const hx = Object.values(map.hexes);
  let riverLen = 0;
  for (const p of map.riverPaths || []) riverLen += p.length;
  const desert = hx.filter(h => h.terenBazowy === M.TerenBazowy.Pustynia).length;
  return { paths: (map.riverPaths || []).length, riverHexes: riverLen, desert };
}
process.stdout.write('size,mode,seed,tier,riverPaths,riverHexSum,desertHexes,riverMinLen\n');
for (const seed of SEEDS) {
  for (const tier of TIERS) {
    let p;
    if (mode === 'all') p = preset(tier, tier, tier);
    else if (mode === 'rivers') p = preset('medium', tier, 'medium');
    else p = preset('medium', 'medium', tier);
    const opts = { worldDensity: p, mapSizeMenuLabel: menu };
    const t0 = Date.now();
    const map = M.generujSwiat(seed, rozmiar, 'kontynenty', opts);
    const m = measure(map);
    process.stdout.write([rozmiar, mode, seed, LABEL[tier], m.paths, m.riverHexes, m.desert,
      M.riverMinPathLengthForTier(p.rivers), 'ms=' + (Date.now() - t0)].join(',') + '\n');
  }
}
fs.unlinkSync(bundle);

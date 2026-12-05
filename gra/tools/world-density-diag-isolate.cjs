'use strict';
/* DIAG (R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1, runda 2, zarzut 3):
 * izolacja mechanizmu rzek dla tieru „Dużo”. Tylko odczyt generatora: zmiana parametrów
 * riverMinPathLengthForTier('high') i riverGridCellSizeForTier('high') następuje WYŁĄCZNIE
 * w kopii źródła budowanej przez esbuild (plugin onLoad), bez zmian w gra/src.
 * Użycie: DIAG_OUT=<katalog> [ISO_TRACE_CAP_HIGH=<n>] node tools/world-density-diag-isolate.cjs <maly|standardowy> <minLen> <grid> <seedy-przecinkami>
 * Wynik CSV na stdout. Tier 'high' = Dużo; reszta suwaków (rzeki) ustawiona na tier 'high'. */
const path = require('path');
const fs = require('fs');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const rozmiar = process.argv[2] || 'maly';
const minLen = Number(process.argv[3] || 35);
const grid = Number(process.argv[4] || 5);
const seeds = (process.argv[5] || '1,7,42,99,2026').split(',').map(Number);
const outDir = process.env.DIAG_OUT || '/tmp';

const entry = `
export { generujSwiat } from '../src/map/generator';
export { TerenBazowy } from '../src/types/hex';
`;
const bundle = path.join(outDir, 'world-density-isolate-bundle-' + process.pid + '.cjs');

// ISO_TRACE_CAP_HIGH (opcjonalnie): próg akceptacji śladu siatki dla 'high' (cap w
// riverGridTraceMinLen i resolveRiverMapParams: 'high' ? 8 : 6). Domyślnie 8 = stan bazy.
const traceCapHigh = process.env.ISO_TRACE_CAP_HIGH ? Number(process.env.ISO_TRACE_CAP_HIGH) : null;

function patchDefaults(src) {
  const a = "if (tier === 'high') return 35;";
  const b = "if (tier === 'high') return 5;";
  const ca = src.split(a).length - 1;
  const cb = src.split(b).length - 1;
  if (ca !== 1 || cb !== 1) throw new Error('patch miss: minLen count=' + ca + ' grid count=' + cb);
  let out = src.replace(a, `if (tier === 'high') return ${minLen};`)
    .replace(b, `if (tier === 'high') return ${grid};`);
  if (traceCapHigh !== null) {
    const c = "tier === 'high' ? 8 : 6";
    const cc = out.split(c).length - 1;
    if (cc !== 2) throw new Error('patch miss: trace cap count=' + cc);
    out = out.split(c).join(`tier === 'high' ? ${traceCapHigh} : 6`);
  }
  return out;
}

const plugin = {
  name: 'isolate-river-high',
  setup(build) {
    build.onLoad({ filter: /newGameMapDefaults\.ts$/ }, (args) => {
      const src = fs.readFileSync(args.path, 'utf8');
      return { contents: patchDefaults(src), loader: 'ts', resolveDir: path.dirname(args.path) };
    });
  },
};

(async () => {
  await esbuild.build({
    stdin: { contents: entry, resolveDir: __dirname, sourcefile: 'isolate-entry.ts', loader: 'ts' },
    bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: bundle, logLevel: 'silent',
    resolveExtensions: ['.ts', '.js', '.json'], plugins: [plugin],
  });
  const M = require(bundle);
  const menu = rozmiar === 'maly' ? 'Mały' : 'Standardowy';
  const preset = { resources: 'high', rivers: 'high', desert: 'high', forest: 'medium', relief: 'medium' };
  process.stdout.write('size,minLen,grid,seed,riverPaths,riverHexSum\n');
  for (const seed of seeds) {
    const map = M.generujSwiat(seed, rozmiar, 'kontynenty', { worldDensity: preset, mapSizeMenuLabel: menu });
    let len = 0;
    for (const p of map.riverPaths || []) len += p.length;
    process.stdout.write([rozmiar, minLen, grid, seed, (map.riverPaths || []).length, len].join(',') + '\n');
  }
  fs.unlinkSync(bundle);
})().catch((e) => { process.stderr.write(String(e && e.stack || e) + '\n'); process.exit(1); });

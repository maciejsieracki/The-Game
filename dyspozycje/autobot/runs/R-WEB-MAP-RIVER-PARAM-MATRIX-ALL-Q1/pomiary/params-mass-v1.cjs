'use strict';
// R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1 (obrona r2): pomiar rozkladu mas lądu typ x rozmiar x ziarno.
// Wywoluje REALNE generateMap z gra/src (bundle esbuild, gra nie jest zmieniana).
// Uzycie: ESBUILD_PATH=<esbuild/lib/main.js> node params-mass-v1.cjs <katalog-gra> <katalog-bundla-poza-repo> <plik-wyjscia.json> [filtr]
// Filtr (opcjonalny): typy=pangea,ziemia;rozmiary=malenki;ziarna=42  (domyslnie wszystko: 4 typy x 6 rozmiarow x 3 ziarna)
const path = require('path');
const fs = require('fs');
const esbuild = require(process.env.ESBUILD_PATH);
const here = __dirname;
const [gra, bundleDir, outFile, filterArg] = process.argv.slice(2);
const bundle = path.join(bundleDir, 'params-mass-bundle-v1.cjs');
esbuild.buildSync({
  entryPoints: [path.join(here, 'params-mass-entry-v1.ts')], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: gra, logLevel: 'silent',
});
const M = require(bundle);
const filt = {};
if (filterArg) for (const part of filterArg.split(';')) { const [k, v] = part.split('='); filt[k] = v.split(','); }
const TYPES = filt.typy || ['pangea', 'kontynenty', 'wyspy', 'ziemia'];
const SIZES = filt.rozmiary || Object.keys(M.ROZMIAR_DIMS);
const SEEDS = (filt.ziarna || ['42', '7', '123']).map(Number);
const median = (a) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
const rows = [];
for (const typ of TYPES) for (const size of SIZES) for (const seed of SEEDS) {
  const [w, h] = M.ROZMIAR_DIMS[size];
  const t0 = Date.now();
  const map = M.generateMap(w, h, seed, typ);
  const ms = Date.now() - t0;
  const masses = M.groupLandMassKeys(map.hexes).map((g) => g.length);
  const sorted = [...masses].sort((a, b) => b - a);
  const row = {
    typ, rozmiar: size, dims: [w, h], ziarno: seed,
    liczbaMas: masses.length, lad: masses.reduce((a, b) => a + b, 0), najwieksza: sorted[0] || 0,
    druga: sorted[1] || 0, mediana: median(masses), top5: sorted.slice(0, 5),
    masMniejszychNiz57: masses.filter((m) => m < 57).length, czasMs: ms,
  };
  rows.push(row);
  process.stderr.write(`${typ} ${size} ${seed}: masy=${row.liczbaMas} lad=${row.lad} najw=${row.najwieksza} czas=${ms}ms\n`);
}
fs.writeFileSync(outFile, JSON.stringify({ filtr: filterArg || 'pelny', wiersze: rows }, null, 2) + '\n');

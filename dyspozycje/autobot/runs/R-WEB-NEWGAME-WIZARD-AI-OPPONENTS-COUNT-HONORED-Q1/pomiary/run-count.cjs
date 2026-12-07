'use strict';
// Buduje bundle pomiaru (esbuild z gra/node_modules) do katalogu tymczasowego sesji i uruchamia go.
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '../../../../..');
const esbuild = require(path.join(ROOT, 'gra/node_modules/esbuild'));
const OUTDIR = process.env.CIV_OUTDIR || path.join(require('os').tmpdir(), 'civ-count-measure');
fs.mkdirSync(OUTDIR, { recursive: true });
const OUT = path.join(OUTDIR, 'count-bundle.cjs');
esbuild.buildSync({
  entryPoints: [path.join(__dirname, 'count-entry.ts')],
  bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: OUT,
  absWorkingDir: path.join(ROOT, 'gra'), loader: { '.ts': 'ts', '.json': 'json' }, logLevel: 'silent',
});
require(OUT);

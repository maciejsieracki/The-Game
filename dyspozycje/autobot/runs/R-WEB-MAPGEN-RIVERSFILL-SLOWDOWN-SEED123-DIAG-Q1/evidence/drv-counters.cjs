'use strict';
// usage: node drvc.cjs <instrumentedGraDir> <seed> <typ> [sizeLabel] [rivers]  (prints timings + G counters)
const path = require('path');
const fs = require('fs');
const esbuild = require('/home/user/The-Game/.claude/worktrees/wf_59e632c5-c1b-1/gra/node_modules/esbuild');
const [gra, seed, typ, size = 'Standardowy', rivers = 'medium'] = process.argv.slice(2);
const here = __dirname;
const entry = path.join(here, 'centry-' + path.basename(gra) + '.ts');
const bundle = path.join(here, 'cbundle-' + path.basename(gra) + '.cjs');
fs.writeFileSync(entry, `export { generujSwiat, rozmiarFromMenuLabel} from '${gra}/src/map/generator';\nexport { defaultCivTypesFromMapLabel, defaultMiastaPanstwaFromMapLabel } from '${gra}/src/map/newGameMapDefaults';\nexport { G } from '${gra}/src/map/gen-helpers';\n`);
esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18', loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: gra, logLevel: 'silent' });
const M = require(bundle);
const t0 = Date.now();
const map = M.generujSwiat(Number(seed), M.rozmiarFromMenuLabel(size), typ, {
  worldDensity: { rivers, forest: 'medium', desert: 'medium', relief: 'medium' },
  mapSizeMenuLabel: size, difficulty: 'normal',
  civTypesCount: M.defaultCivTypesFromMapLabel(size), cityStatesCount: M.defaultMiastaPanstwaFromMapLabel(size),
});
const t = map.mapGenTimings || {};
console.log(JSON.stringify({ gra: path.basename(gra), seed: Number(seed), typ, riversFill: t.riversFill, riversMain: t.riversMain, wall: Date.now() - t0, G: M.G }));

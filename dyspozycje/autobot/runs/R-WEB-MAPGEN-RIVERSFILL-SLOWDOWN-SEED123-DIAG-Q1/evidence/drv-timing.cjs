'use strict';
// usage: node drv.cjs <graDir> <seed> <typ> [sizeLabel=Standardowy] [rivers=medium]
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const esbuild = require('/home/user/The-Game/.claude/worktrees/wf_59e632c5-c1b-1/gra/node_modules/esbuild');
const [gra, seed, typ, size = 'Standardowy', rivers = 'medium'] = process.argv.slice(2);
const here = __dirname;
const name = path.basename(path.dirname(gra)) + '-' + path.basename(gra);
const entry = path.join(here, 'entry-' + path.basename(gra) + '.ts');
const bundle = path.join(here, 'bundle-' + path.basename(gra) + '.cjs');
fs.writeFileSync(entry, `export { generujSwiat, rozmiarFromMenuLabel } from '${gra}/src/map/generator';\nexport { defaultCivTypesFromMapLabel, defaultMiastaPanstwaFromMapLabel } from '${gra}/src/map/newGameMapDefaults';\n`);
if (!fs.existsSync(bundle) || process.env.REBUILD) {
  esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18', loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: gra, logLevel: 'silent' });
}
const M = require(bundle);
const rozmiar = M.rozmiarFromMenuLabel(size);
const t0 = Date.now();
const map = M.generujSwiat(Number(seed), rozmiar, typ, {
  worldDensity: { rivers, forest: 'medium', desert: 'medium', relief: 'medium' },
  mapSizeMenuLabel: size, difficulty: 'normal',
  civTypesCount: M.defaultCivTypesFromMapLabel(size), cityStatesCount: M.defaultMiastaPanstwaFromMapLabel(size),
});
const wall = Date.now() - t0;
const t = map.mapGenTimings || {};
const keys = Object.keys(map.hexes).sort();
const hash = crypto.createHash('md5').update(keys.map((k) => k + ':' + JSON.stringify(map.hexes[k])).join('|')).digest('hex').slice(0, 12);
console.log(JSON.stringify({ name, typ, seed: Number(seed), size, rivers, wall, riversMain: t.riversMain, riversFill: t.riversFill, total: t.total, hash }));

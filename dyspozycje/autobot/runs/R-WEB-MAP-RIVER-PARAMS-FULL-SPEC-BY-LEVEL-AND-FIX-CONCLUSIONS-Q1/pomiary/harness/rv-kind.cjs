'use strict';
// Liczy rodzaje rzek (main/medium/tributary/short) wg klasy masy, na której leży pierwszy heks ścieżki.
// Uzycie: node rv-kind.cjs <granDir> <type> <level> <seed> ; env ESBUILD_PATH, SIZE
const path = require('path');
const gra = process.argv[2];
const type = process.argv[3];
const level = process.argv[4];
const seed = Number(process.argv[5]);
const esbuild = require(process.env.ESBUILD_PATH);
const bundle = path.join(require('os').tmpdir(), 'rv-kind-' + process.pid + '.cjs');
esbuild.buildSync({
  entryPoints: [path.join(gra, '.rv-entry.ts')], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: gra, logLevel: 'silent',
});
const M = require(bundle);
const map = M.generujSwiat(seed, M.rozmiarFromMenuLabel(process.env.SIZE || 'Standardowy'), type, {
  worldDensity: { ...M.DEFAULT_WORLD_DENSITY, rivers: level }, mapSizeMenuLabel: process.env.SIZE || 'Standardowy',
  landFraction: 0.30, difficulty: 'hard', civTypesCount: 14, cityStatesCount: 2, villageRewardsEnabled: true,
});
const masses = M.groupLandMassKeys(map.hexes);
const massOf = new Map();
for (const m of masses) for (const x of m) massOf.set(x, m.length);
const bucket = (n) => (n == null ? 'woda' : n <= 4 ? '1-4' : n <= 8 ? '5-8' : n <= 56 ? '9-56' : '>=57');
const table = {};
(map.riverPaths || []).forEach((p, i) => {
  const kind = (map.riverPathKinds || [])[i];
  const b = bucket(massOf.get(p[0].q + ',' + p[0].r));
  const key = kind + '|' + b;
  table[key] = (table[key] || 0) + 1;
});
console.log(JSON.stringify({ type, level, seed, size: process.env.SIZE || 'Standardowy', table }, null, 0));

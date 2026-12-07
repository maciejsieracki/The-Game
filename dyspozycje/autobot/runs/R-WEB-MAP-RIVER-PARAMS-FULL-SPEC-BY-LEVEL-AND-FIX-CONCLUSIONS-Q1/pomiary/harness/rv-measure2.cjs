'use strict';
// Pomiar rzek. Uzycie: node rv-measure.cjs <granDir> <outDir> <seeds,...> <types,...> <levels,...>
// levels: low|medium|high. Wynik: <outDir>/runs.jsonl (jedna linia na mape).
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const gra = process.argv[2];
const outDir = process.argv[3];
const seeds = process.argv[4].split(',').map(Number);
const types = process.argv[5].split(',');
const levels = process.argv[6].split(',');
const esbuild = require(process.env.ESBUILD_PATH);
const bundle = path.join(outDir, 'rv-bundle-' + process.pid + '.cjs');
esbuild.buildSync({
  entryPoints: [path.join(gra, '.rv-entry.ts')], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: gra, logLevel: 'silent',
});
const M = require(bundle);
const md5 = (s) => crypto.createHash('md5').update(s).digest('hex');
const CLASSES = [[5, 8], [9, 56], [57, 1e9]];
const cls = (n) => CLASSES.findIndex(([a, b]) => n >= a && n <= b);
const outFile = path.join(outDir, 'runs.jsonl');
for (const type of types) {
  for (const seed of seeds) {
    for (const level of levels) {
      const t0 = Date.now();
      const wd = { ...M.DEFAULT_WORLD_DENSITY, rivers: level };
      const map = M.generujSwiat(seed, M.rozmiarFromMenuLabel(process.env.SIZE || 'Standardowy'), type, {
        worldDensity: wd, mapSizeMenuLabel: process.env.SIZE || 'Standardowy', landFraction: 0.30, difficulty: 'hard',
        civTypesCount: 14, cityStatesCount: 2, villageRewardsEnabled: true,
      });
      const ms = Date.now() - t0;
      const hexes = map.hexes;
      const paths = map.riverPaths || [];
      const kinds = map.riverPathKinds || [];
      const riverKey = new Map();
      paths.forEach((p, i) => p.forEach((h) => riverKey.set(h.q + ',' + h.r, i)));
      const masses = M.groupLandMassKeys(hexes);
      const c = CLASSES.map(() => ({ masses: 0, withRiver: 0, paths: 0 }));
      for (const m of masses) {
        const k = cls(m.length);
        if (k < 0) continue;
        c[k].masses++;
        if (m.some((x) => riverKey.has(x))) c[k].withRiver++;
      }
      const massOf = new Map();
      for (const m of masses) for (const x of m) massOf.set(x, m.length);
      for (const p of paths) {
        const k = cls(massOf.get(p[0].q + ',' + p[0].r) ?? 0);
        if (k >= 0) c[k].paths++;
      }
      const kc = {};
      kinds.forEach((k) => { kc[k] = (kc[k] || 0) + 1; });
      const hashOf = (f) => md5(Object.keys(hexes).sort().map((k) => k + ':' + JSON.stringify(hexes[k][f])).join('|'));
      const rec = {
        type, seed, level, ms,
        nMasses5: masses.filter((m) => m.length >= 5).length,
        nPaths: paths.length,
        pathHexes: paths.reduce((s, p) => s + p.length, 0),
        kinds: kc, classes: c,
        hashTeren: hashOf('terenBazowy'), hashNakl: hashOf('nakladka'), hashWioska: hashOf('wioska'), hashLand: md5(masses.flat().sort().join('|')), size: process.env.SIZE || 'Standardowy',
      };
      fs.appendFileSync(outFile, JSON.stringify(rec) + '\n');
      console.log(JSON.stringify({ type, seed, level, ms, nPaths: rec.nPaths }));
    }
  }
}

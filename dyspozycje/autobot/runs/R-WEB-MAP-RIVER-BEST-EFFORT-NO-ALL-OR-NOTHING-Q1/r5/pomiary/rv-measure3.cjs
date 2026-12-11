'use strict';
// Pomiar rzek (r4). Uzycie: node rv-measure3.cjs <granDir> <outFile> <seeds,...> <types,...> <levels,...>
// env: SIZE (etykieta menu), ESBUILD_PATH. Wynik: jedna linia JSON na mape w <outFile>.
const path = require('path');
const fs = require('fs');
const os = require('os');
const gra = process.argv[2];
const outFile = process.argv[3];
const seeds = process.argv[4].split(',').map(Number);
const types = process.argv[5].split(',');
const levels = process.argv[6].split(',');
const esbuild = require(process.env.ESBUILD_PATH);
const bundle = path.join(path.dirname(outFile), 'rv3-bundle-' + process.pid + '.cjs');
fs.writeFileSync(path.join(gra, '.rv3-entry.ts'),
  "export { generujSwiat, rozmiarFromMenuLabel } from './src/map/generator';\n"
  + "export { DEFAULT_WORLD_DENSITY } from './src/map/newGameMapDefaults';\n"
  + "export * as H from './src/map/gen-helpers';\n");
esbuild.buildSync({
  entryPoints: [path.join(gra, '.rv3-entry.ts')], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: gra, logLevel: 'silent',
});
const M = require(bundle);
const H = M.H;
const SIZE = process.env.SIZE || 'Standardowy';
const CLASSES = [[5, 8], [9, 56], [57, 1e9]];
const cls = (n) => CLASSES.findIndex(([a, b]) => n >= a && n <= b);
const origInfo = console.info; const origWarn = console.warn;
for (const type of types) {
  for (const seed of seeds) {
    for (const level of levels) {
      if (H.getRiverHierarchyRemovedStats) H.getRiverHierarchyRemovedStats(true);
      if (H.getRiverAttemptStats) H.getRiverAttemptStats(true);
      if (H.getRiverBranchClearanceStats) H.getRiverBranchClearanceStats(true);
      const load0 = os.loadavg()[0];
      console.info = () => {}; console.warn = () => {};
      const t0 = Date.now();
      const wd = { ...M.DEFAULT_WORLD_DENSITY, rivers: level };
      const map = M.generujSwiat(seed, M.rozmiarFromMenuLabel(SIZE), type, {
        worldDensity: wd, mapSizeMenuLabel: SIZE, landFraction: 0.30, difficulty: 'hard',
        civTypesCount: 14, cityStatesCount: 2, villageRewardsEnabled: true,
      });
      const ms = Date.now() - t0;
      console.info = origInfo; console.warn = origWarn;
      const load1 = os.loadavg()[0];
      const hexes = map.hexes;
      const paths = map.riverPaths || [];
      const kinds = map.riverPathKinds || [];
      const riverKey = new Map();
      paths.forEach((p, i) => p.forEach((h) => riverKey.set(h.q + ',' + h.r, i)));
      const masses = H.groupLandMassKeys(hexes);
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
      // Drzewa: glowna z >= 4 srednimi i kazda srednia z >= 4 malymi = kompletne (cel 1:4:16).
      const cellsOf = (i) => new Set(paths[i].map((h) => h.q + ',' + h.r));
      const medOf = new Map(); const smallOf = new Map();
      kinds.forEach((k, i) => {
        if (k !== 'medium' && k !== 'tributary') return;
        const start = paths[i][0]; const sk = start.q + ',' + start.r;
        const parentKind = k === 'medium' ? 'main' : 'medium';
        for (let j = 0; j < paths.length; j++) {
          if (kinds[j] !== parentKind) continue;
          if (cellsOf(j).has(sk)) {
            const map2 = k === 'medium' ? medOf : smallOf;
            map2.set(j, (map2.get(j) || 0) + 1); break;
          }
        }
      });
      let completeTrees = 0; let partialTrees = 0;
      kinds.forEach((k, i) => {
        if (k !== 'main') return;
        let ok = (medOf.get(i) || 0) >= 4;
        if (ok) {
          // wszystkie srednie tej glownej maja >= 4 male
          const mainCells = cellsOf(i);
          kinds.forEach((k2, j) => {
            if (k2 !== 'medium') return;
            const st = paths[j][0];
            if (mainCells.has(st.q + ',' + st.r) && (smallOf.get(j) || 0) < 4) ok = false;
          });
        }
        if (ok) completeTrees++; else partialTrees++;
      });
      const rec = {
        type, seed, level, size: SIZE, ms, load0, load1,
        nPaths: paths.length, pathHexes: paths.reduce((s, p) => s + p.length, 0),
        kinds: kc, classes: c, completeTrees, partialTrees,
        removed: H.getRiverHierarchyRemovedStats ? H.getRiverHierarchyRemovedStats(true) : null,
        clearance: H.getRiverBranchClearanceStats ? H.getRiverBranchClearanceStats(true) : null,
        attempts: H.getRiverAttemptStats ? H.getRiverAttemptStats(true) : null,
      };
      fs.appendFileSync(outFile, JSON.stringify(rec) + '\n');
      console.log(JSON.stringify({ type, seed, level, ms, nPaths: rec.nPaths, load: load1 }));
    }
  }
}
try { fs.unlinkSync(path.join(gra, '.rv3-entry.ts')); fs.unlinkSync(bundle); } catch (e) { /* ok */ }

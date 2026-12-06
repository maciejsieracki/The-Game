'use strict';
// Pomiar rzek per masa lądu (R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-RULES-REANALYSIS-Q1).
// Uzycie: node rivers-measure.cjs <outDir> <sizeLabel> <typ> <seed> <riversLabel>
// Bundluje generator esbuildem (jak gra/tools/seed-world-node.cjs), generuje JEDNA mapę,
// zapisuje JSON z metrykami per masa lądu.
const path = require('path');
const fs = require('fs');
const WT = '/home/user/The-Game/.claude/worktrees/wf_818f6788-7be-1';
const esbuild = require(WT + '/gra/node_modules/esbuild');
const GRA = WT + '/gra';
const SCR = process.env.SCRATCH || '/tmp/claude-0/-home-user-The-Game/cbf4a126-dca3-5f50-bfb0-2a747b18a590/scratchpad';
const [outDir, sizeLabel, typ, seedS, riversLabel] = process.argv.slice(2);
fs.mkdirSync(SCR, { recursive: true });
const entry = path.join(SCR, 'rv-entry-' + process.pid + '.ts');
const bundle = path.join(SCR, 'rv-bundle-' + process.pid + '.cjs');
fs.writeFileSync(entry, `export { generujSwiat, rozmiarFromMenuLabel } from '${GRA}/src/map/generator';
export { worldGenerationPresetFromLabels } from '${GRA}/src/map/newGameMapDefaults';\n`);
esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: GRA, logLevel: 'silent' });
const M = require(bundle);
const seed = Number(seedS);
const wd = M.worldGenerationPresetFromLabels({ resources: 'Normalnie', rivers: riversLabel, desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' });
const genOpts = { worldDensity: wd, mapSizeMenuLabel: sizeLabel, landFraction: 0.30, difficulty: 'hard', civTypesCount: 14, cityStatesCount: 2, villageRewardsEnabled: true };
const t0 = Date.now();
const map = M.generujSwiat(seed, M.rozmiarFromMenuLabel(sizeLabel), typ, genOpts);
const genMs = Date.now() - t0;
const WATER = new Set(['morze', 'plytkie_morze']);
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
const hexes = map.hexes;
const keyOf = (q, r) => q + ',' + r;
const isLand = (k) => !!hexes[k] && !WATER.has(hexes[k].terenBazowy);
const massOf = new Map();
const masses = [];
for (const k of Object.keys(hexes)) {
  if (!isLand(k) || massOf.has(k)) continue;
  const id = masses.length;
  const cells = [];
  const stack = [k];
  massOf.set(k, id);
  while (stack.length) {
    const c = stack.pop();
    cells.push(c);
    const [q, r] = c.split(',').map(Number);
    for (const [dq, dr] of DIRS) {
      const n = keyOf(q + dq, r + dr);
      if (isLand(n) && !massOf.has(n)) { massOf.set(n, id); stack.push(n); }
    }
  }
  masses.push(cells);
}
const paths = map.riverPaths || [];
const kinds = map.riverPathKinds || [];
const riverHexKeys = new Set();
const perMass = masses.map(() => ({ rivers: 0, kinds: {}, riverLen: 0 }));
let orphanPaths = 0;
for (let i = 0; i < paths.length; i++) {
  const p = paths[i];
  if (!p || !p.length) continue;
  for (const h of p) riverHexKeys.add(keyOf(h.q, h.r));
  const m = massOf.get(keyOf(p[0].q, p[0].r));
  if (m === undefined) { orphanPaths++; continue; }
  const kd = kinds[i] || 'main';
  perMass[m].rivers++;
  perMass[m].kinds[kd] = (perMass[m].kinds[kd] || 0) + 1;
  perMass[m].riverLen += p.length;
}
// pokrycie: BFS wielosrodkowe od heksów rzek (do odległości 2) po wszystkich heksach
const dist = new Map();
let frontier = [...riverHexKeys];
for (const k of frontier) dist.set(k, 0);
for (let d = 1; d <= 2; d++) {
  const next = [];
  for (const c of frontier) {
    const [q, r] = c.split(',').map(Number);
    for (const [dq, dr] of DIRS) {
      const n = keyOf(q + dq, r + dr);
      if (hexes[n] && !dist.has(n)) { dist.set(n, d); next.push(n); }
    }
  }
  frontier = next;
}
const masses_out = masses.map((cells, m) => {
  let c1 = 0; let c2 = 0;
  for (const c of cells) {
    const d = dist.get(c);
    if (d !== undefined && d <= 1) c1++;
    if (d !== undefined && d <= 2) c2++;
  }
  const p = perMass[m];
  return { size: cells.length, rivers: p.rivers, kinds: p.kinds, riverLen: p.riverLen,
    cov1: +(cells.length ? c1 / cells.length : 0).toFixed(3), cov2: +(cells.length ? c2 / cells.length : 0).toFixed(3) };
});
const landTotal = masses.reduce((a, m) => a + m.length, 0);
const out = { size: sizeLabel, typ, seed, rivers: riversLabel, genMs, mapW: map.szerokoscQ, mapH: map.wysokoscR,
  landHexes: landTotal, nMasses: masses.length, nRiverPaths: paths.length, orphanPaths,
  nRiverHexes: riverHexKeys.size, masses: masses_out };
fs.mkdirSync(outDir, { recursive: true });
const fname = path.join(outDir, [sizeLabel, typ, seed, riversLabel].join('_').replace(/[^\w-]+/g, '-') + '.json');
fs.writeFileSync(fname, JSON.stringify(out));
fs.rmSync(entry, { force: true });
fs.rmSync(bundle, { force: true });
console.log(JSON.stringify({ file: fname, genMs, nMasses: masses.length, landHexes: landTotal, nRiverPaths: paths.length,
  orphanPaths, massesWithoutRiver: masses_out.filter((m) => !m.rivers).length,
  masesLe8: masses_out.filter((m) => m.size <= 8).length }));

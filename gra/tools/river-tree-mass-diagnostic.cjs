'use strict';
/**
 * Targeted Q40 tree feasibility diagnostic. This is not an acceptance test and changes no gates.
 * It builds one Continents 168x120 s42 map, then repeats tree-only generation on isolated copies
 * of final land masses. `--full-sweep` runs 12 default and 12 wider-search trials for mass 265,
 * plus four default trials for 145 and 83; default mode runs one deterministic case per setting.
 * `--backtrack` adds a 512-expansion-per-main complete-subtree search, capped at 2048 expansions
 * per mass, for mass 265.
 * `--all-main-candidates` tests every ranked outlet once at minLen=25 for masses 145 and 83.
 */
const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');
const GRA = path.resolve(__dirname, '..');
const entry = path.join(__dirname, `.river-tree-mass-diagnostic-entry-${process.pid}.ts`);
const bundle = path.join(__dirname, `.river-tree-mass-diagnostic-bundle-${process.pid}.cjs`);
fs.writeFileSync(entry, `export { generateMap } from '../src/map/generator';
export {
  generateRivers, groupLandMassKeys, clearRiverMarks, setRiverTreeSearchTuningOverride,
} from '../src/map/gen-helpers';
export { resolveRiverMapParams } from '../src/map/newGameMapDefaults';
export { TerenBazowy } from '../src/types/hex';`);
esbuild.buildSync({
  entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, logLevel: 'silent',
});
const M = require(bundle);
function mulberry32(a) {
  return () => {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function cloneIsolated(hexes, keys) {
  const keep = new Set(keys);
  const copy = structuredClone(hexes);
  for (const [k, h] of Object.entries(copy)) {
    if (!keep.has(k) && h.terenBazowy !== M.TerenBazowy.Morze
      && h.terenBazowy !== M.TerenBazowy.PlytkieMorze) h.terenBazowy = M.TerenBazowy.Morze;
  }
  M.clearRiverMarks(copy);
  return copy;
}
function countKinds(kinds) {
  return kinds.reduce((a, k) => (a[k] = (a[k] ?? 0) + 1, a), {});
}
const W = 168, H = 120, MAP_SEED = 42;
const oldInfo = console.info, oldWarn = console.warn;
console.info = () => {}; console.warn = () => {};
const snapshotArg = process.argv.find((arg) => arg.startsWith('--snapshot='));
let map;
try {
  map = snapshotArg ? JSON.parse(fs.readFileSync(snapshotArg.slice('--snapshot='.length), 'utf8'))
    : M.generateMap(W, H, MAP_SEED, 'kontynenty', {
    mapSizeMenuLabel: 'Standardowy', landFraction: 0.3,
    worldDensity: { rivers: 'medium', forest: 'medium', desert: 'medium', relief: 'medium' },
  });
} finally { console.info = oldInfo; console.warn = oldWarn; }
const masses = M.groupLandMassKeys(map.hexes).sort((a, b) => b.length - a.length);
const targets = masses.map((keys, index) => ({ keys, size: keys.length, rank: index + 1 }))
  .filter((m) => [265, 145, 83].includes(m.size));
const massArg = process.argv.find((arg) => arg.startsWith('--mass='));
const requestedMass = massArg ? Number(massArg.slice('--mass='.length)) : null;
if (requestedMass != null) {
  for (let i = targets.length - 1; i >= 0; i--) if (targets[i].size !== requestedMass) targets.splice(i, 1);
}
console.log(`source map=continents 168x120 seed=42; target masses=${targets.map(m => `${m.size}(rank${m.rank})`).join(', ')}`);
const paramsBase = M.resolveRiverMapParams('medium', W, H);
console.log(`resolved medium main minLen=${paramsBase.minLen}, maxLen=${paramsBase.maxLen}`);
const fullSweep = process.argv.includes('--full-sweep');
const backtrack = process.argv.includes('--backtrack');
const allMainCandidates = process.argv.includes('--all-main-candidates');
for (const target of targets) {
  const runs = [];
  const repeats = fullSweep ? (target.size === 265 ? 12 : 4) : 1;
  for (let rep = 0; rep < repeats; rep++) {
    runs.push({ rep, name: 'base-12x6', branchTrials: 12, buildAttempts: 6, minLen: paramsBase.minLen });
    if (fullSweep && target.size === 265) {
      runs.push({ rep, name: 'search-24x12', branchTrials: 24, buildAttempts: 12, minLen: paramsBase.minLen });
    }
  }
  // One paired parameter diagnosis, same deterministic RNG, to expose main-length gating.
  runs.push({ rep: 0, name: 'main-minLen-12', branchTrials: 12, buildAttempts: 6, minLen: 12 });
  if (process.argv.includes('--compact-classes')) {
    // Controlled calibration classes. Defaults preserve production geometry; these overrides
    // are passed only into the isolated mass fixture by setRiverTreeSearchTuningOverride.
    const minLen = target.size === 83 ? 19 : paramsBase.minLen;
    runs.push({ rep: 0, name: `compact-main${minLen}-medium6-small2`, branchTrials: 12, buildAttempts: 6,
      minLen, mediumNet: [6, 6], smallNet: [2, 2], mediumSameGap: 4, mediumOppGap: 2,
      maxMainCandidates: Number.MAX_SAFE_INTEGER, backtrackBudget: 2048, backtrackBudgetPerMain: 512, replaceGreedy: true });
    runs.push({ rep: 0, name: `compact-main${minLen}-medium5-small2`, branchTrials: 12, buildAttempts: 6,
      minLen, mediumNet: [5, 5], smallNet: [2, 2], mediumSameGap: 3, mediumOppGap: 1,
      mediumAnchorSeaDist: 2, maxMainCandidates: Number.MAX_SAFE_INTEGER, backtrackBudget: 2048, backtrackBudgetPerMain: 512, replaceGreedy: true });
    runs.push({ rep: 0, name: `compact-main${minLen}-medium3-small1`, branchTrials: 12, buildAttempts: 6,
      minLen, mediumNet: [3, 3], smallNet: [1, 1], mediumSameGap: 2, mediumOppGap: 0,
      smallSameGap: 1, smallOppGap: 0, mediumAnchorSeaDist: 1,
      maxMainCandidates: Number.MAX_SAFE_INTEGER, backtrackBudget: 2048, backtrackBudgetPerMain: 512, replaceGreedy: true });
  }
  if (process.argv.includes('--deep-compact') && target.size === 265) {
    runs.push({ rep: 0, name: 'deep-compact-main25-medium3-small1-gap2/0-anchor1', branchTrials: 12, buildAttempts: 6,
      minLen: paramsBase.minLen, mediumNet: [3, 3], smallNet: [1, 1], mediumSameGap: 2, mediumOppGap: 0,
      smallSameGap: 1, smallOppGap: 0, mediumAnchorSeaDist: 1,
      maxMainCandidates: Number.MAX_SAFE_INTEGER, backtrackBudget: 8192, backtrackBudgetPerMain: 2048, replaceGreedy: true });
  }
  if (backtrack && target.size === 265) {
    runs.push({
      rep: 0, name: 'backtracking-512-per-main', branchTrials: 12, buildAttempts: 6,
      minLen: paramsBase.minLen, maxMainCandidates: 22,
      backtrackBudget: 2048, backtrackBudgetPerMain: 512, replaceGreedy: true,
    });
  }
  if (backtrack && target.size === 145) {
    runs.push({
      rep: 0, name: 'backtracking-512-per-main', branchTrials: 12, buildAttempts: 6,
      minLen: paramsBase.minLen, maxMainCandidates: Number.MAX_SAFE_INTEGER,
      backtrackBudget: 2048, backtrackBudgetPerMain: 512, replaceGreedy: true,
    });
  }
  if (allMainCandidates && (target.size === 145 || target.size === 83)) {
    runs.push({
      rep: 0, name: 'all-ranked-main-candidates', branchTrials: 12, buildAttempts: 6,
      minLen: paramsBase.minLen, maxMainCandidates: Number.MAX_SAFE_INTEGER,
    });
  }
  for (const run of runs) {
    const hexes = cloneIsolated(map.hexes, target.keys);
    M.setRiverTreeSearchTuningOverride({
      branchTrials: run.branchTrials, buildAttempts: run.buildAttempts,
      maxMainCandidates: run.maxMainCandidates,
      mediumNet: run.mediumNet, smallNet: run.smallNet,
      mediumSameGap: run.mediumSameGap, mediumOppGap: run.mediumOppGap,
      mediumAnchorSeaDist: run.mediumAnchorSeaDist,
      smallSameGap: run.smallSameGap, smallOppGap: run.smallOppGap,
      backtrackBudget: run.backtrackBudget, backtrackBudgetPerMain: run.backtrackBudgetPerMain,
      replaceGreedy: run.replaceGreedy,
    });
    const diagnostics = [];
    const params = { ...paramsBase, minLen: run.minLen };
    const seed = (MAP_SEED + 1) * 1000 + target.size * 10 + run.rep;
    const t0 = Date.now();
    const result = M.generateRivers(hexes, W, H, mulberry32(seed), {
      riversTier: 'medium', worldTyp: 'kontynenty', riverParams: params,
      onTreeDiagnostics: (entry) => diagnostics.push(entry),
    });
    console.log(JSON.stringify({
      mass: target.size, rank: target.rank, run: run.name, seed,
      elapsedMs: Date.now() - t0, paths: countKinds(result.kinds),
      diagnostics: diagnostics.find((d) => d.massSize === target.size),
    }));
  }
}
M.setRiverTreeSearchTuningOverride(null);
try { fs.unlinkSync(entry); fs.unlinkSync(bundle); } catch { /* diagnostic cleanup */ }

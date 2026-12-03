'use strict';
/**
 * Exhaustive, bounded main-route feasibility check for Q40 compact-mass diagnosis.
 * Defaults to final land mass 83 on Continents 168x120 seed 42. A snapshot JSON with `{hexes}` may
 * be supplied via --snapshot=/path to skip the one map generation. Search is deterministic.
 */
const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');
const GRA = path.resolve(__dirname, '..');
const entry = path.join(__dirname, `.river-tree-route-feasibility-entry-${process.pid}.ts`);
const bundle = path.join(__dirname, `.river-tree-route-feasibility-bundle-${process.pid}.cjs`);
fs.writeFileSync(entry, `export {
  buildSeaDistanceField, groupLandMassKeys, pathEndsAtSea, riverPathViolatesTurnWindow,
  assertRiverPathAdjacent, clearRiverMarks,
} from '../src/map/gen-helpers';
export { resolveRiverMapParams } from '../src/map/newGameMapDefaults';
export { TerenBazowy } from '../src/types/hex';`);
esbuild.buildSync({
  entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, logLevel: 'silent',
});
const M = require(bundle);
const W = 168, H = 120, MAP_SEED = 42, TARGET_MASS = 83;
const snapshotArg = process.argv.find((arg) => arg.startsWith('--snapshot='));
const capArg = process.argv.find((arg) => arg.startsWith('--max-nodes='));
const searchCap = capArg ? Number(capArg.slice('--max-nodes='.length)) : 1_000_000;
const targetArg = process.argv.find((arg) => arg.startsWith('--collect-length='));
const collectLen = targetArg ? Number(targetArg.slice('--collect-length='.length)) : null;
const limitArg = process.argv.find((arg) => arg.startsWith('--collect-limit='));
const collectLimit = limitArg ? Number(limitArg.slice('--collect-limit='.length)) : 0;
const collectedRoutes = [];
let hexes;
if (snapshotArg) {
  const snapshot = JSON.parse(fs.readFileSync(snapshotArg.slice('--snapshot='.length), 'utf8'));
  hexes = snapshot.hexes;
} else {
  const oldInfo = console.info, oldWarn = console.warn;
  console.info = () => {}; console.warn = () => {};
  try {
    hexes = M.generateMap(W, H, MAP_SEED, 'kontynenty', {
      mapSizeMenuLabel: 'Standardowy', landFraction: 0.3,
      worldDensity: { rivers: 'medium', forest: 'medium', desert: 'medium', relief: 'medium' },
    }).hexes;
  } finally { console.info = oldInfo; console.warn = oldWarn; }
}
M.clearRiverMarks(hexes);
const masses = M.groupLandMassKeys(hexes).sort((a, b) => b.length - a.length);
const mass = masses.find((cells) => cells.length === TARGET_MASS);
if (!mass) throw new Error(`expected a final land mass of ${TARGET_MASS} hexes`);
const land = new Set(mass);
const seaDist = M.buildSeaDistanceField(hexes);
const dirs = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const relief = new Set([M.TerenBazowy.Wzgorza, M.TerenBazowy.Gory]);
const minLen = M.resolveRiverMapParams('medium', W, H).minLen;
function dirIndex(a, b) { return dirs.findIndex(([dq, dr]) => b.q - a.q === dq && b.r - a.r === dr); }
function signedDelta(lastDir, nextDir) {
  const raw = (nextDir - lastDir + 6) % 6;
  return raw <= 3 ? raw : raw - 6;
}
function candidates(path, relaxHardMeander) {
  const cur = path[path.length - 1];
  const curD = seaDist.get(`${cur.q},${cur.r}`) ?? 0;
  const out = [];
  for (const [dq, dr] of dirs) {
    const next = { q: cur.q + dq, r: cur.r + dr };
    const key = `${next.q},${next.r}`;
    if (!land.has(key) || path.some((p) => p.q === next.q && p.r === next.r)) continue;
    if (relief.has(hexes[key]?.terenBazowy)) continue; // tree main uses allowReliefTraversal=false
    const nextD = seaDist.get(key) ?? 0;
    if (path.length >= 1 && nextD < 2) continue;
    if (path.length < 8 && !relaxHardMeander && nextD < curD) continue;
    const stepDir = dirIndex(cur, next);
    if (stepDir < 0) continue;
    if (path.length >= 2) {
      const segmentDirs = [];
      for (let i = 0; i < path.length - 1; i++) segmentDirs.push(dirIndex(path[i], path[i + 1]));
      const turn = signedDelta(segmentDirs[segmentDirs.length - 1], stepDir);
      if (Math.abs(turn) > 1) continue;
      segmentDirs.push(stepDir);
      const turns = [];
      for (let i = 1; i < segmentDirs.length; i++) turns.push(signedDelta(segmentDirs[i - 1], segmentDirs[i]));
      if (Math.abs(turns.slice(-6).reduce((sum, d) => sum + d, 0)) > 1) continue;
    }
    out.push(next);
  }
  out.sort((a, b) => {
    const ad = seaDist.get(`${a.q},${a.r}`) ?? 0, bd = seaDist.get(`${b.q},${b.r}`) ?? 0;
    const freeDegree = (p) => dirs.filter(([dq, dr]) => {
      const k = `${p.q + dq},${p.r + dr}`;
      return land.has(k) && !pathKeys.has(k);
    }).length;
    return bd - ad || freeDegree(b) - freeDegree(a) || a.r - b.r || a.q - b.q;
  });
  return out;
}
// All valid coastal land starts; deterministic order includes every mouth the tree generator accepts.
const starts = mass.map((key) => {
  const [q, r] = key.split(',').map(Number);
  return { q, r, d: seaDist.get(key) ?? 999 };
}).filter((p) => p.d >= 1 && p.d <= 2).sort((a, b) => a.d - b.d || a.r - b.r || a.q - b.q);
let expanded = 0, maxLength = 0, longestPath = [], foundPath = null;
let pathKeys = new Set();
function dfs(path) {
  expanded++;
  if (path.length > maxLength) { maxLength = path.length; longestPath = path.slice(); }
  if (collectLen != null && path.length >= collectLen) {
    if (path.length === collectLen && collectedRoutes.length < collectLimit) collectedRoutes.push(path.slice());
    return false;
  }
  if (path.length >= minLen) { foundPath = path.slice(); return true; }
  if (expanded >= searchCap) return false;
  pathKeys = new Set(path.map((p) => `${p.q},${p.r}`));
  let next = candidates(path, false);
  // Match growRiverFromCoastInland: relax hard-meander only if strict candidates are exhausted.
  if (next.length === 0 && path.length < 8) next = candidates(path, true);
  for (const p of next) {
    path.push(p);
    if (dfs(path)) return true;
    path.pop();
    if (expanded >= searchCap) return false;
  }
  return false;
}
for (const start of starts) {
  if (dfs([start])) break;
  if (expanded >= searchCap) break;
}
const route = foundPath ?? longestPath;
const routeKeys = new Set(route.map((p) => `${p.q},${p.r}`));
const routeInlandToMouth = route.slice().reverse();
const distanceProfile = route.map((p) => seaDist.get(`${p.q},${p.r}`) ?? null);
// Exact theoretical distinct-land-cell lower bound under current minimum branch lengths.
const mediumTailCells = 4 * 6;
const tributaryTailCells = 4 * 4 * 2;
const mainLandCells = minLen;
const minimumTreeLandCells = mainLandCells + mediumTailCells + tributaryTailCells;
// Maximum medium attachment count on the longest route, before testing branch direction/terrain.
const attachable = route.map((p, i) => ({ i, d: seaDist.get(`${p.q},${p.r}`) ?? 0 }))
  .filter(({ i, d }) => i > 0 && i < route.length - 1 && d >= 3);
const anchorOptions = attachable.flatMap(({ i }) => [{ i, side: -1 }, { i, side: 1 }]);
let maxSeparatedAnchors = 0, bestAnchors = [];
function anchorDfs(start, chosen) {
  if (chosen.length > maxSeparatedAnchors) { maxSeparatedAnchors = chosen.length; bestAnchors = chosen.slice(); }
  for (let j = start; j < anchorOptions.length; j++) {
    const candidate = anchorOptions[j];
    if (chosen.some((other) => Math.abs(candidate.i - other.i) < (candidate.side === other.side ? 5 : 2))) continue;
    anchorDfs(j + 1, chosen.concat([candidate]));
  }
}
anchorDfs(0, []);
const report = {
  source: snapshotArg ? snapshotArg.slice('--snapshot='.length) : `generated continents ${W}x${H} seed ${MAP_SEED}`,
  massSize: mass.length, validCoastalStarts: starts.length, minLen, searchCap, expanded,
  exhaustive: expanded < searchCap && !foundPath,
  foundRouteAtMinLen: !!foundPath, longestLength: maxLength,
  pathIsAdjacent: route.length > 0 && M.assertRiverPathAdjacent(route),
  pathTurnWindowValid: route.length > 0 && !M.riverPathViolatesTurnWindow(route),
  pathEndsAtSea: route.length > 0 && M.pathEndsAtSea(hexes, routeInlandToMouth, W, H),
  pathUnique: routeKeys.size === route.length,
  routeMouthToInland: route,
  ...(collectLen != null ? { collectedRoutes, collectLen, collectLimit } : {}),
  distanceProfile,
  theoreticalLandBudget: {
    main: mainLandCells, mediumBranchTails: mediumTailCells, tributaryTails: tributaryTailCells,
    totalMinimum: minimumTreeLandCells, landAvailable: mass.length,
    spare: mass.length - minimumTreeLandCells,
  },
  longestRouteMediumAnchors: attachable.map(({ i }) => i),
  maxSeparatedMediumAnchorsIgnoringPathGrowth: maxSeparatedAnchors,
  exampleAnchorIndicesAndSides: bestAnchors,
};
console.log(JSON.stringify(report, null, 2));
try { fs.unlinkSync(entry); fs.unlinkSync(bundle); } catch { /* diagnostic cleanup */ }
if (expanded >= searchCap) process.exitCode = 2;

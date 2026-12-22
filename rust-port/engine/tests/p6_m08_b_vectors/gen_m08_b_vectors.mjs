// P6.M08-B - generator wektorow z URUCHOMIONEGO kodu weba (pin 07d2fbd72) dla topUpRiverGridCoverage (:11935-:12079).
//
// Uzycie (katalog tymczasowy poza repo, zakaz buildu w gra/):
//   git archive -o <DIR>/pin.tar 07d2fbd72 gra/src ; tar -x -f <DIR>/pin.tar -C <DIR>
//   node --experimental-strip-types gen_m08_b_vectors.mjs <DIR>/gra/src/map/gen-helpers.ts \
//        <DIR>/gra/src/types/hex.ts <DIR>/gra/src/map/newGameMapDefaults.ts <wyjscie.json>
//
// Czesc wspolna (lista funkcji wyciaganych DOSLOWNIE z pinu, PRNG, syntetyczne mapy) = kopia gen_e2_b_vectors.mjs
// (M07E2-B) + `topUpRiverGridCoverage`. Przypadek: generateRivers (faza bazowa, ziarno `seed ^ 0x55aa`) albo brak rzek,
// potem topUpRiverGridCoverage z `rand` = mulberry32(seed) (licznik `rc`); zapis: sciezki, rodzaje, diff znacznikow
// rzek wzgledem stanu PRZED topUp, wynik `placed`.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const SEEDS = [0x6e2a0001, 0x6e2a0002, 0x6e2a0003];
const PIN = '07d2fbd72';
const MAP_R = 4;
const N_MAPS = 40;
const BIG_W = 168;
const BIG_H = 120;

const [, , srcArg, hexArg, defArg, outArg] = process.argv;
if (!srcArg || !hexArg || !defArg || !outArg) {
  console.error('usage: node --experimental-strip-types gen_m08_b_vectors.mjs <gen-helpers.ts> <types/hex.ts> <newGameMapDefaults.ts> <out.json>');
  process.exit(2);
}

const lines = fs.readFileSync(srcArg, 'utf8').split('\n');
const hexSrc = fs.readFileSync(hexArg, 'utf8');

function extractFrom(lines, prefix, kind) {
  const i = lines.findIndex((l) => l.startsWith(prefix));
  if (i < 0) throw new Error(`brak w pinie: ${prefix}`);
  const out = [];
  for (let j = i; j < lines.length; j++) {
    out.push(lines[j]);
    if (kind === 'fn' && lines[j] === '}') break;
    if (kind === 'const' && lines[j].trimEnd().endsWith(';')) break;
  }
  return out.join('\n');
}

const extract = (prefix, kind) => extractFrom(lines, prefix, kind);
const defLines = fs.readFileSync(defArg, 'utf8').split('\n');
const extractDef = (prefix, kind) => extractFrom(defLines, prefix, kind);

const enumStart = hexSrc.indexOf('export enum TerenBazowy {');
if (enumStart < 0) throw new Error('brak enum TerenBazowy w pinie');
const enumBody = hexSrc.slice(enumStart, hexSrc.indexOf('}', enumStart));
const tbEntries = {};
for (const m of enumBody.matchAll(/(\w+)\s*=\s*'([^']+)'/g)) tbEntries[m[1]] = m[2];
const tbStub = `const TerenBazowy = ${JSON.stringify(tbEntries)};`;

// Dosłowny wycinek ustawien generateRivers (pin :11712-:11809) jako funkcja pomocnicza testow per funkcja.
function setupSrc() {
  const g = extract('export function generateRivers', 'fn');
  const a = g.indexOf('  const { seaDist, oceanConnected, openOceanDist }');
  const b = g.indexOf('  const report = ');
  if (a < 0 || b < 0) throw new Error('brak wycinka generateRivers');
  return 'export function __setupGen(hexes: any, width: number, height: number, rand: () => number, riverParams: any) {\n'
    + '  const minLen = riverParams.minLen; const maxLen = riverParams.maxLen;\n'
    + g.slice(a, b)
    + '  return { seaDist, oceanConnected, openOceanDist, riverPaths, riverKinds, usedSources, masses, riverPerf, gridCtx, minSourceSep, feederMinSourceSep, mainKeysCache, mainSepIndex };\n}';
}

const parts = [
  'export type RiverCoord = { q: number; r: number };',
  'const RIVER_PROFILE_ON = false; function rpNow(): number { return 0; } function rpEnsure(): any { return { aStarCalls: 0, aStarMs: 0 }; }',
  'export type RiverPathKind = "main" | "medium" | "short" | "tributary";',
  'export type Hex = any; type ContinentCenterSquare = any; type GridSourcePlaceCtx = any; type MediumTributaryGrowOpts = any; type DensityTier = "low" | "medium" | "high";',
  tbStub,
  extract('export const HEX_DIRECTIONS', 'const'),
  extract('export const RIVER_TURN_WINDOW_HEX', 'const'),
  extract('export const RIVER_TURN_WINDOW_MAX_SUM', 'const'),
  extract('export const RIVER_MIN_MAIN_LEN', 'const'),
  extract('export const RIVER_MIN_INLAND_FROM_SEA', 'const'),
  extract('export const CONTINENT_CENTER_SQUARE_SIZE', 'const'),
  extract('export const MAIN_RIVER_MIN_PATH_SEP', 'const'),
  extract('export const MEDIUM_TRIBUTARY_SPACING_HEX', 'const'),
  extract('export const MEDIUM_TRIBUTARY_MIN_NET_LEN', 'const'),
  extract('const RIVER_SPATIAL_CELL', 'const'),
  extract('export class RiverHexSpatialIndex', 'fn'),
  extract('export function hexKey', 'fn'),
  extract('function parseHexKey', 'fn'),
  extract('function hexAxialDistance', 'fn'),
  extract('function isWaterTerrainLocal', 'fn'),
  extract('export function isDryLandTerrain', 'fn'),
  extract('function isReliefTerrain', 'fn'),
  extract('function canRiverFlowThrough', 'fn'),
  extract('function isRiverLandTerrain', 'fn'),
  extract('function riverHexDirDelta', 'fn'),
  extract('function neighborDirIndex', 'fn'),
  extract('function signedRiverDirDelta', 'fn'),
  extract('function pathSegmentDirs', 'fn'),
  extract('function pathSignedTurnDeltas', 'fn'),
  extract('function riverStepDir', 'fn'),
  extract('function sameRiverDir', 'fn'),
  extract('function reconstructRiverPath', 'fn'),
  extract('export function riverSegmentUnitVector', 'fn'),
  extract('export function riverPathHasSharpUTurn', 'fn'),
  extract('export function riverPathViolatesTurnWindow', 'fn'),
  extract('export function sanitizeRiverPath', 'fn'),
  extract('export function repairRiverPathAdjacency', 'fn'),
  extract('function sanitizeRiverTurnWindow', 'fn'),
  extract('function canReceiveRiverYieldMark', 'fn'),
  extract('function markRiverEdge(', 'fn'),
  extract('function markRiverEdgePair', 'fn'),
  extract('function riverHexCornerStep', 'fn'),
  extract('function walkRiverHexPerimeter', 'fn'),
  extract('function riverCornersAlongHexEdges', 'fn'),
  extract('function riverEdgeBetweenCorners', 'fn'),
  extract('function riverTransitEdgeIndices', 'fn'),
  extract('function simplifyRiverRenderPath', 'fn'),
  extract('function markRiverTransitEdgesOnPath', 'fn'),
  extract('export function computeLandMassCentroid', 'fn'),
  extract('export function continentCenterSquare', 'fn'),
  extract('export function hexDistanceToCenterSquare', 'fn'),
  extract('function scoreRiverStepTowardCentroid', 'fn'),
  extract('function scoreRiverStepTowardCenterSquare', 'fn'),
  extract('function scoreRiverStepTowardLandCenter', 'fn'),
  extract('function estimateLandCentroidFromSeed', 'fn'),
  extract('export function pathEndsAtSea', 'fn'),
  extract('export function oceanConnectedWaterKeys', 'fn'),
  extract('export function buildSeaDistanceField', 'fn'),
  extract('function findRiverMeanderStep', 'fn'),
  extract('function injectRiverMeanders', 'fn'),
  extract('function extendRiverToMinimumLength', 'fn'),
  extract('function isRiverWindowTurnAllowed', 'fn'),
  extract('export function riverGrowStepPassesSep', 'fn'),
  extract('export function nearestRiverHexDistance', 'fn'),
  extract('export function countMediumInlandLandHexes', 'fn'),
  extract('function isReliefRiverSource', 'fn'),
  extract('function markRiverPath', 'fn'),
  extract('function riverSegmentEdgeMarks', 'fn'),
  extract('function trimRiverPathRings', 'fn'),
  extract('function appendJunctionDownstreamHex', 'fn'),
  extract('function tributaryTouchesOceanReachable', 'fn'),
  extract('function pathTouchesMainNetwork', 'fn'),
  extract('function isMediumJoinTargetHex', 'fn'),
  extract('function isHexWrapTriplet', 'fn'),
  extract('export function trimMediumJoinHexWrap', 'fn'),
  extract('export function trimMediumBranchHexWrap', 'fn'),
  extract('function pickPerpDirTowardLandCenter', 'fn'),
  extract('function mainFlowDirIndex', 'fn'),
  extract('export function perpendicularHexDirections', 'fn'),
  extract('function localMainFlowDirAt', 'fn'),
  extract('function trimMediumTailAlongMain', 'fn'),
  extract('function finalizeTributaryPath', 'fn'),
  extract('function mediumPathEndHasRiverJunction', 'fn'),
  extract('function mediumEndsOrphanOnFlatLand', 'fn'),
  extract('function collectMediumTributaryGrowCandidates', 'fn'),
  extract('export function growMediumTributaryFromMain', 'fn'),
  extract('export function mediumPathStartsOnMain', 'fn'),
  extract('export function mediumTributaryNetHexCount', 'fn'),
  extract('function generateMediumTributariesFromMainRivers', 'fn'),
  extract('function buildMediumRouteTargetKeys', 'fn'),
  extract('function traceMediumRiver', 'fn'),
  extract('function finalizeMediumPath', 'fn'),
  extract('function finalizeShortPath', 'fn'),
  extract('function networkDownstreamNeighbor', 'fn'),
  extract('export function stripRiverMarksFromOpenSea', 'fn'),
  extract('export function clearRiverMarks', 'fn'),
  extract('function tributaryCountForLength', 'fn'),
  extract('function aStarRiverToTarget', 'fn'),
  extract('function findTributarySource', 'fn'),
  extract('function traceTributary', 'fn'),
  extract('function addTributariesForMainRiver', 'fn'),
  extract('function collectRiverHexKeys', 'fn'),
  extract('export function collectPathHexKeysForKinds', 'fn'),
  extract('export function buildOceanReachableRiverHexKeys', 'fn'),
  extract('export function collectRiverPathHexKeys', 'fn'),
  extract('function isTooCloseToRiverSource', 'fn'),
  extract('export function syncRiverEdgeBonusHexes', 'fn'),
  extract('function inferMapDimsFromHexes', 'fn'),
  extract('export const SHORT_RIVER_MAX_DIST_FROM_MEDIUM', 'const'),
  extract('export const MAIN_RIVER_GRID_STRIDE', 'const'),
  extract('export function cellHasRiverHex', 'fn'),
  extract('function coverageCellIndex', 'fn'),
  extract('function isSparseMainCoverageCell', 'fn'),
  extract('function isNonMainRiverKind', 'fn'),
  extract('export function landHexesByCoverageCell', 'fn'),
  extract('export function riverCoverageCellSize', 'fn'),
  extract('export function riverTributaryCellSize', 'fn'),
  extract('export function verifyRiverNetworkConnectivity', 'fn'),
  extract('export function pruneOrphanRiverPaths', 'fn'),
  extract('export function pathReachesRealSea', 'fn'),
  extract('export function pruneRiversNotReachingRealSea', 'fn'),
  extract('export function ensureRiverOutlets', 'fn'),
  extract('function scrubStrayRiverHexMarks', 'fn'),
  extract('function riverEdgeMarkedBoth', 'fn'),
  extract('export function checkRiverEdgeContinuity', 'fn'),
  extract('export function checkTributaryJunctions', 'fn'),
  extract('function pruneInvalidShortRiverPaths', 'fn'),
  extract('export function pruneInvalidMediumRiverPaths', 'fn'),
  extract('export function checkNoRiverRings', 'fn'),
  extract('export function countRiverOutletsToSea', 'fn'),
  extract('export function medianRiverPathLength', 'fn'),
  extractDef('export const RIVER_REF_AREA', 'const'),
  extractDef('export function riverMapAreaScale', 'fn'),
  extractDef('export function riverMinPathLengthForTier', 'fn'),
  extractDef('export function riverGridCellSizeForTier', 'fn'),
  extractDef('function clamp(', 'fn'),
  extractDef('export function resolveRiverMapParams', 'fn'),
  extract('export function mediumTributaryMinNetLen', 'fn'),
  extract('export function mediumTributarySpacingHex', 'fn'),
extract('class RiverAStarOpenHeap', 'fn'),
extract('export const RIVER_HARD_MEANDER_LEN', 'const'),
extract('export const RIVER_MOUTH_TAIL_LEN', 'const'),
extract('export function buildOpenOceanDistanceField', 'fn'),
extract('export function riverPathRespectsSeaBuffer', 'fn'),
extract('export function traceRiver(', 'fn'),
extract('function aStarRiverToSea', 'fn'),
extract('function canRiverDrainStep', 'fn'),
extract('function capRiverQuotas', 'fn'),
extract('function collectCoastInlandGrowCandidates', 'fn'),
extract('function collectFoothillRiverSources', 'fn'),
extract('function collectInlandDrainGrowCandidates', 'fn'),
extract('function collectPlainSpringSources', 'fn'),
extract('function collectRiverSources', 'fn'),
extract('function estimateLandCentroidFromMouth', 'fn'),
extract('function extendRiverToWybrzeze', 'fn'),
extract('function finishRiverMouthAtSea', 'fn'),
extract('function greedyRiverDrainToSea', 'fn'),
extract('function growRiverFromCoastInland', 'fn'),
extract('function growRiverInlandBeforeDrainage', 'fn'),
extract('function isRiverDrainageGoal', 'fn'),
extract('function pickSpreadRiverSources', 'fn'),
extract('function traceRiverForGridFill', 'fn'),
extract('function traceRiverFromCoast', 'fn'),
  extract('export function hexDistanceAxial', 'fn'),
  extract('function countMorseNeighbors', 'fn'),
  extract('function isCoastalLandHex(', 'fn'),
  extract('function rankNetworkJunctionCandidates(', 'fn'),
  extract('function isPathTooCloseToRiverHexes(', 'fn'),
  extract('export function cellHasRiverSourceInCell', 'fn'),
  extract('export function pathHasValidRiverOutlet', 'fn'),
  extract('function buildGridRouteCandidates(', 'fn'),
  extract('function pickPhase2Route', 'fn'),
  extract('function pickGeographicLongestRoute', 'fn'),
  extract('function collectMassCoastalLandKeys(', 'fn'),
  extract('function collectMassOceanCoastalLandKeys(', 'fn'),
  extract('function buildCoastalAdjacency', 'fn'),
  extract('function largestCoastalComponent', 'fn'),
  extract('function coveredCoastalKeysFromMainRivers', 'fn'),
  extract('function coastalMouthDistances', 'fn'),
  extract('function worstCoastalMouthGap', 'fn'),
  extract('function farthestUncoveredCoastalHexes', 'fn'),
  extract('export function worstMainRiverCoastMouthGapOnMass', 'fn'),
  extract('function topUpMainRiverCoastMouthGapsOnce', 'fn'),
  extract('function topUpMainRiverCoastMouthGaps(', 'fn'),
  extract('function riverTraceBudgetForSeaDist', 'fn'),
  extract('function tryPlaceMainRiverAtMouth', 'fn'),
  extract('function addPathKeysToSet', 'fn'),
  extract('function finalizeMainRiverPath', 'fn'),
  extract('export function groupLandMassKeys', 'fn'),
  extract('export const MAIN_RIVER_COAST_MOUTH_MAX_GAP', 'const'),
  extractDef('export function mapSizeLabelFromDims', 'fn'),
  extract('export function mainRiverCoastMouthMaxGapForDims', 'fn'),
  extract('export function buildRiverFieldCache', 'fn'),
  extract('export function refillMainRiverCoastMouthGapsOnMap', 'fn'),
  extract('function setMassRiverTargets', 'fn'),
  extract('function collectCoastMouthCandidates', 'fn'),
  extract('function tryPlaceMainRiverFromCoast', 'fn'),
  extract('function tryPlaceGridSource', 'fn'),
  extract('export function landMassHasMainRiver', 'fn'),
  extract('export function cellHasMainRiverSource', 'fn'),
  extract('function cellHasMainRiver(', 'fn'),
  extract('function cellHasRiverSource(', 'fn'),
  extract('export function minLandHexesForRiverCell', 'fn'),
  extract('export const RIVER_PROXIMITY_MAX_DIST', 'const'),
  extract('export function riverProximityMaxDist', 'fn'),
  extract('function riverProximityEnforceTarget', 'fn'),
  extract('function isPangeaSingleMass', 'fn'),
  extract('function buildRiverPerfCtx', 'fn'),
  extract('const HUGE_LAND_MASS_HEXES', 'const'),
  extract('const LARGE_MAP_TOTAL_LAND_HEXES', 'const'),
  extract('const LARGE_MAP_MASS_HEXES', 'const'),
  extract('function riverRoundProfile', 'fn'),
  extract('function idleBreakLimit', 'fn'),
  extract('function massRiverCoveragePasses', 'fn'),
  extract('function riverProximityMaxRounds', 'fn'),
  extract('function effectiveTopUpPasses', 'fn'),
  extract('function effectiveFeederPasses', 'fn'),
  extract('function riverAggressivePerf', 'fn'),
  extract('function pangeaBootstrapRiverTarget', 'fn'),
  extract('function pangeaMaxGridCellsToProcess', 'fn'),
  extract('function pangeaBootstrapMaxConsecutiveFails', 'fn'),
  extract('function pangeaBootstrapMouthMinSep', 'fn'),
  extract('function pangeaCoastRiverGrowthCap', 'fn'),
  extract('function expandRiverSourceCandidates', 'fn'),
  extract('function riverGridCellAvgSeaDist', 'fn'),
  extract('function ensurePangeaInteriorMainRivers', 'fn'),
  extract('function dryPatchEnforceMaxRounds', 'fn'),
  extract('function proximityMopRounds', 'fn'),
  extract('function cellEligibleForRiverPlacement', 'fn'),
  extract('function isRiverProximityWalkTerrain', 'fn'),
  extract('function computeRiverProximityStats', 'fn'),
  extract('export function maxLandHexDistanceToRiver', 'fn'),
  extract('function findFarthestLandFromRiver', 'fn'),
  extract('function trySubdivideDryPatch', 'fn'),
  extract('export function assertRiverGridCoverage', 'fn'),
  extract('export function riverGridCoverageRatio', 'fn'),
  extract('function countRiverGridCellsNeeded', 'fn'),
  extract('function bfsNearestRiverHexOnLowland', 'fn'),
  extract('function bfsLowlandRiverPath', 'fn'),
  extract('function tryForceCellRiverConnection', 'fn'),
  extract('export const MAX_DRY_LOWLAND_PATCH_HEXES', 'const'),
  extract('function isDryLandWithoutRiver', 'fn'),
  extract('function isDryLowlandPatchHex', 'fn'),
  extract('export function maxDryLowlandPatchSize', 'fn'),
  extract('function tryDrainDryPatchFromRelief', 'fn'),
  extract('function tryForceRiverThroughDryPatch', 'fn'),
  extract('function fillDryLowlandPatches', 'fn'),
  extract('function enforceMaxDryLowlandPatches', 'fn'),
  extract('function findAllOversizedDryLandPatches', 'fn'),
  extract('function findLargestDryLowlandPatch', 'fn'),
  extract('function enforceHardRiverGridStarts', 'fn'),
  extract('function listUnfilledRiverGridCells', 'fn'),
  extract('function ensureRiverGridAndProximity', 'fn'),
  extract('function bootstrapMainRiversFromCoast', 'fn'),
  extract('function generatePhase1MainRivers', 'fn'),
  extract('function generatePhase3ShortRivers', 'fn'),
  extract('function ensureMassRiverGridCoverage', 'fn'),
  extract('export function generateRivers', 'fn'),
  extract('export function topUpRiverGridCoverage', 'fn'),
  'let __PHASE = "main+medium"; export function __setPhase(p: string) { __PHASE = p; }',
  'function isRiverGenMainOnly() { return __PHASE === "main"; } function isRiverGenFull() { return __PHASE === "all"; }',
  setupSrc(),
].map((s) => s.replace(/^function /m, 'export function '));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm08-b-'));
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}\n');
const tsFile = path.join(tmp, 'web-m08-b.ts');
fs.writeFileSync(tsFile, parts.join('\n\n') + '\n');
const web = await import(pathToFileURL(tsFile).href);

const FULL = process.env.E2B_BIG !== '0';

// ---- PRNG scenariuszy (mulberry32) -------------------------------------------------------
let st = 0;
function seedRng(s) { st = s >>> 0; }
function rnd() {
  st = (st + 0x6d2b79f5) >>> 0;
  let t = st;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
function mulberryCounted(seed) {
  let s = seed >>> 0;
  let n = 0;
  const f = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    n++;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.count = () => n;
  return f;
}

// ---- syntetyczne mapy swiata (typy: pangea / kontynenty / wyspy) ---------------------------
const TCODE = { morze: 0, plytkie_morze: 1, laka: 2, rownina: 3, pustynia: 4, wzgorza: 5, gory: 6, polarny: 7 };
function genWorld(type, W, H) {
  const md = Math.min(W, H);
  const centers = [];
  const nC = type === 'pangea' ? 1 : type === 'kontynenty' ? 3 : 9;
  for (let i = 0; i < nC; i++) {
    const rad = type === 'pangea' ? md * 0.42 : type === 'kontynenty' ? md * 0.26 : md * 0.11;
    centers.push({ x: W * (0.2 + 0.6 * rnd()), y: H * (0.2 + 0.6 * rnd()), rad: rad * (0.8 + 0.4 * rnd()) });
  }
  if (type === 'pangea') { centers[0].x = W / 2; centers[0].y = H / 2; }
  const waves = [];
  for (let i = 0; i < 6; i++) waves.push({ a: rnd() * 6.283, fx: 0.05 + rnd() * 0.25, fy: 0.05 + rnd() * 0.25, amp: 0.05 + rnd() * 0.12 });
  const reliefW = [];
  for (let i = 0; i < 4; i++) reliefW.push({ a: rnd() * 6.283, fx: 0.08 + rnd() * 0.3, fy: 0.08 + rnd() * 0.3 });
  const list = [];
  for (let r = 0; r < H; r++) {
    for (let q = 0; q < W; q++) {
      const x = q + r * 0.5 - H * 0.25;
      const y = r * 0.866 * (W / (H * 0.866 + 1e-9)) * (H / W);
      let sc = -1;
      for (const c of centers) {
        const dx = (x - c.x) / c.rad; const dy = (r - c.y) / c.rad;
        sc = Math.max(sc, 1 - Math.hypot(dx, dy));
      }
      for (const w of waves) sc += w.amp * Math.sin(w.a + q * w.fx + r * w.fy);
      const border = q < 2 || r < 2 || q >= W - 2 || r >= H - 2;
      let t;
      if (border || sc <= 0) t = sc > -0.08 ? 'plytkie_morze' : 'morze';
      else if (rnd() < 0.012) t = 'plytkie_morze';
      else {
        let n = 0;
        for (const w of reliefW) n += Math.sin(w.a + q * w.fx + r * w.fy);
        n /= reliefW.length;
        if (n > 0.55) t = 'gory';
        else if (n > 0.38) t = 'wzgorza';
        else if (n < -0.62) t = 'pustynia';
        else if (r < 3 || r >= H - 3) t = 'polarny';
        else t = rnd() < 0.55 ? 'laka' : 'rownina';
      }
      list.push({ k: `${q},${r}`, q, r, t });
      void y;
    }
  }
  return list;
}
function hexesObj(list) {
  const o = {};
  for (const h of list) o[h.k] = { q: h.q, r: h.r, terenBazowy: h.t, nakladka: 'brak' };
  return o;
}
function riverSnapshot(hexes, list) {
  return list.map((h) => {
    const hx = hexes[h.k];
    return [hx.rzeka?.obecna ? 1 : 0, [...(hx.rzeka?.krawedzie ?? [])]];
  });
}
function packDiff(list, before, hexes) {
  const after = riverSnapshot(hexes, list);
  const d = [];
  for (let i = 0; i < list.length; i++) {
    if (JSON.stringify(before[i]) !== JSON.stringify(after[i])) {
      const e = after[i][1];
      d.push([i, after[i][0], e.length ? Number(e.map((x) => x + 1).join('')) : 0]);
    }
  }
  return d;
}
const flatP = (objs) => objs.flatMap((p) => [p.q, p.r]);

const maps = [];
const cases = [];
const stats = {};
const bump = (k, n = 1) => { stats[k] = (stats[k] ?? 0) + n; };
const T0 = Date.now();

function addMap(type, W, H) {
  maps.push({ type, w: W, h: H, list: genWorld(type, W, H) });
  return maps.length - 1;
}

let __lastT = Date.now();
function stateOut(out, m, base, hx, paths, kinds, rand) {
  const now = Date.now(); console.error('  case', out.fn, maps[m].type, maps[m].w, 'ms', now - __lastT); __lastT = now;
  out.paths = paths.map(flatP);
  out.kinds = [...kinds];
  out.d = packDiff(maps[m].list, base, hx);
  out.rc = rand.count();
  return out;
}

// generateRivers na mapie (z wybrana faza), zwraca stan
function runGenerate(m, seed, tier, phase, extra = {}) {
  const M = maps[m];
  const hx = hexesObj(M.list);
  const base = riverSnapshot(hx, M.list);
  web.__setPhase(phase);
  const rand = mulberryCounted(seed);
  const t = Date.now();
  const res = web.generateRivers(hx, M.w, M.h, rand, { riversTier: tier, ...extra });
  const ms = Date.now() - t;
  return { hx, base, res, rand, ms };
}

// stan bazowy dla testow per funkcja: (opcjonalnie) generateRivers w fazie `basePhase`, potem swieze __setupGen
// z dopisanymi sciezkami bazowymi (riverPaths/riverKinds), rand = nowy mulberry z `seed`.
function setupFor(m, seed, tier, basePhase) {
  const M = maps[m];
  let hx;
  let basePaths = [];
  let baseKinds = [];
  if (basePhase) {
    const g = runGenerate(m, seed ^ 0x55aa, tier, basePhase);
    hx = g.hx; basePaths = g.res.paths; baseKinds = g.res.kinds;
  } else {
    hx = hexesObj(M.list);
  }
  const base = riverSnapshot(hx, M.list);
  const rand = mulberryCounted(seed);
  const params = web.resolveRiverMapParams(tier, M.w, M.h);
  const S = web.__setupGen(hx, M.w, M.h, rand, params);
  for (let i = 0; i < basePaths.length; i++) { S.riverPaths.push(basePaths[i]); S.riverKinds.push(baseKinds[i]); }
  return { M, hx, base, rand, params, S, nBase: basePaths.length };
}
const TIERS = ['medium', 'high', 'low'];
const PHASES = ['main+medium', 'all', 'main'];
const PROFILES = ['normal', 'large-map', 'huge-mass', 'pangea'];
const PLACE_MODES = [undefined, 'main-only', 'medium', 'short'];

const SEEDS_T = [0x6e8b0001, 0x6e8b0002];
const BASES = ['main+medium', 'all', 'main', null];

// generateRivers (faza bazowa) + topUpRiverGridCoverage; stan bazowy = po generateRivers.
function runTopUp(m, seed, tier, basePhase, extra) {
  const M = maps[m];
  const hx = hexesObj(M.list);
  let paths = []; let kinds = [];
  if (basePhase) {
    web.__setPhase(basePhase);
    const g = web.generateRivers(hx, M.w, M.h, mulberryCounted(seed ^ 0x55aa), { riversTier: tier });
    paths = g.paths; kinds = g.kinds;
  }
  const nBase = paths.length;
  const base = riverSnapshot(hx, M.list);
  const rand = mulberryCounted(seed);
  const t = Date.now();
  const params = extra.paramsMaxLen ? { ...web.resolveRiverMapParams(tier, M.w, M.h), maxLen: extra.paramsMaxLen } : undefined;
  const placed = web.topUpRiverGridCoverage(hx, M.w, M.h, paths, kinds, rand, tier, 4, extra.maxLen, params);
  const ms = Date.now() - t;
  return { hx, base, paths, kinds, rand, placed, nBase, ms };
}

function perSeedT(seed, si) {
  seedRng(seed);
  const small = [];
  for (const type of ['pangea', 'kontynenty', 'wyspy']) {
    small.push(addMap(type, 40, 30));
    small.push(addMap(type, 64, 44));
  }
  let gi = 0;
  for (const m of small) {
    for (let k = 0; k < 3; k++) {
      const tier = TIERS[(gi + si) % 3];
      const basePhase = BASES[(gi + k + si) % 4];
      const maxLen = k === 2 ? 12 + ((gi * 5) % 30) : undefined;
      gi++;
      const cseed = (seed + gi * 7919) >>> 0;
      const r = runTopUp(m, cseed, tier, basePhase, { maxLen, paramsMaxLen: k === 1 && gi % 2 ? 30 : undefined });
      cases.push(stateOut({ fn: 'topup', m, seed: cseed, tier, basePhase, maxLen: maxLen ?? null, paramsMaxLen: (k === 1 && gi % 2) ? 30 : null, placed: r.placed, nBase: r.nBase }, m, r.base, r.hx, r.paths, r.kinds, r.rand));
      bump('topup'); bump(`topup_${maps[m].type}`); bump(`topup_base_${basePhase}`);
      if (r.placed > 0) bump('topup_placed');
      console.error(Date.now() - T0, 'topup', maps[m].type, maps[m].w, basePhase, r.ms, 'ms placed', r.placed);
    }
  }
  if (FULL) {
    const type = si === 0 ? 'kontynenty' : 'wyspy';
    const m = addMap(type, 168, 120);
    const cseed = (seed + 0xb16) >>> 0;
    const r = runTopUp(m, cseed, 'medium', 'main+medium', {});
    cases.push(stateOut({ fn: 'topup', m, seed: cseed, tier: 'medium', basePhase: 'main+medium', maxLen: null, paramsMaxLen: null, placed: r.placed, nBase: r.nBase, big: 1 }, m, r.base, r.hx, r.paths, r.kinds, r.rand));
    bump('topup_big');
    console.error(Date.now() - T0, 'topup BIG', type, r.ms, 'ms placed', r.placed);
  }
}
SEEDS_T.forEach((s, i) => perSeedT(s, i));

// ---- Targeted vectors (label `tg`): cases that kill constant mutations surviving the generic set (found by a search
// over random maps with the web code mutated: T1 `m.length >= 5` -> `>= 6` (5-hex islet), T4 default `maxLen = 40` -> 30).
function islet5(M, gs) {
  const q0 = M.w - 10; const r0 = 3 + (gs % Math.max(1, M.h - 12));
  const isle = new Set([`${q0 + 3},${r0 + 2}`, `${q0 + 4},${r0 + 2}`, `${q0 + 2},${r0 + 2}`, `${q0 + 3},${r0 + 1}`, `${q0 + 3},${r0 + 3}`]);
  const tt = ['laka', 'rownina', 'wzgorza'][gs % 3];
  for (const h of M.list) {
    if (h.q >= q0 && h.q < q0 + 7 && h.r >= r0 && h.r < r0 + 5) h.t = isle.has(h.k) ? (h.k === `${q0 + 3},${r0 + 2}` ? tt : 'laka') : 'plytkie_morze';
  }
}
function addTg(tg, c) {
  seedRng(c.gseed);
  maps.push({ type: c.type, w: c.w, h: c.h, list: genWorld(c.type, c.w, c.h) });
  const m = maps.length - 1;
  if (c.isle) islet5(maps[m], c.gseed);
  const r = runTopUp(m, c.seed, c.tier, c.basePhase, { maxLen: c.maxLen ?? undefined });
  cases.push(stateOut({ fn: 'topup', tg, m, seed: c.seed, tier: c.tier, basePhase: c.basePhase, maxLen: c.maxLen ?? null, paramsMaxLen: null, placed: r.placed, nBase: r.nBase }, m, r.base, r.hx, r.paths, r.kinds, r.rand));
  bump('tg_' + tg);
}
addTg('T1', { type: 'pangea', w: 24, h: 20, gseed: 4195786334, tier: 'high', basePhase: 'all', maxLen: 20, seed: 3440041603, isle: true });
addTg('T4', { type: 'kontynenty', w: 80, h: 56, gseed: 150408875, tier: 'low', basePhase: null, maxLen: null, seed: 2745963868 });
addTg('T5', { type: 'wyspy', w: 80, h: 56, gseed: 2361420849, tier: 'high', basePhase: 'main', maxLen: null, seed: 2225615708 });
addTg('T6', { type: 'kontynenty', w: 40, h: 30, gseed: 1923109647, tier: 'low', basePhase: 'main+medium', maxLen: null, seed: 4003987918 });

const mapOut = (M) => ({ type: M.type, w: M.w, h: M.h, h_: M.list.flatMap((h) => [h.q, h.r, TCODE[h.t]]) });
const smallCases = cases.filter((c) => !c.big);
const bigCases = cases.filter((c) => c.big);
const bigMaps = [...new Set(bigCases.map((c) => c.m))];
const doc = { format: 'p6-m08-b-v1', pin: PIN, seeds: SEEDS_T, terrain_codes: TCODE, stats, maps: maps.map((M, i) => (bigMaps.includes(i) ? null : mapOut(M))), cases: smallCases };
fs.writeFileSync(outArg, JSON.stringify(doc) + '\n');
if (bigCases.length > 0) {
  const bigDoc = { format: 'p6-m08-b-big-v1', pin: PIN, terrain_codes: TCODE, maps: bigMaps.map((i) => mapOut(maps[i])), cases: bigCases.map((c) => ({ ...c, m: bigMaps.indexOf(c.m) })) };
  fs.writeFileSync(outArg.replace(/\.json$/, '-big.json'), JSON.stringify(bigDoc) + '\n');
}
console.log(JSON.stringify({ cases: cases.length, stats, bytes: fs.statSync(outArg).size, ms: Date.now() - T0 }));

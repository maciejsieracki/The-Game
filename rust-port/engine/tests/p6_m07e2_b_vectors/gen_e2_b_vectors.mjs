// P6.M07E2-B - generator wektorow z URUCHOMIONEGO kodu weba (pin 07d2fbd72).
//
// Uzycie (katalog tymczasowy poza repo, zakaz buildu w gra/):
//   git archive -o <DIR>/pin.tar 07d2fbd72 gra/src ; tar -x -f <DIR>/pin.tar -C <DIR>
//   node --experimental-strip-types gen_e2_b_vectors.mjs <DIR>/gra/src/map/gen-helpers.ts \
//        <DIR>/gra/src/types/hex.ts <DIR>/gra/src/map/newGameMapDefaults.ts <wyjscie.json>
//
// Skrypt wyciaga DOSLOWNIE tekst funkcji/stalych z pinu (po nazwie; lista jak w M07E2-A + funkcje B), uruchamia i zapisuje
// wyniki. Pokryte (pin): enforceHardRiverGridStarts :10981, listUnfilledRiverGridCells :11148, ensureRiverGridAndProximity
// :11172, bootstrapMainRiversFromCoast :11271, generatePhase1MainRivers :11362, generatePhase3ShortRivers :11498,
// ensureMassRiverGridCoverage :11547, generateRivers :11683-:11928. `isRiverGenMainOnly/isRiverGenFull` (riverGenSwitch.ts)
// = przelacznik fazy ustawiany przez skrypt (web: URL/localStorage, domyslnie 'main+medium').
// Kontekst `gridCtx` dla testow per funkcja = DOSLOWNY wycinek ustawien z generateRivers (od `buildRiverFieldCache` do
// definicji `gridCtx`). `rand()` = mulberry32 z ziarna przypadku + licznik wywolan (`rc`).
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
  console.error('usage: node --experimental-strip-types gen_e2_a_vectors.mjs <gen-helpers.ts> <types/hex.ts> <newGameMapDefaults.ts> <out.json>');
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
  'let __PHASE = "main+medium"; export function __setPhase(p: string) { __PHASE = p; }',
  'function isRiverGenMainOnly() { return __PHASE === "main"; } function isRiverGenFull() { return __PHASE === "all"; }',
  setupSrc(),
].map((s) => s.replace(/^function /m, 'export function '));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm07e2-b-'));
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}\n');
const tsFile = path.join(tmp, 'web-e2-b.ts');
fs.writeFileSync(tsFile, parts.join('\n\n') + '\n');
const web = await import(pathToFileURL(tsFile).href);

const SEEDS_B = [0x6e2b0001, 0x6e2b0002];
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

function perSeed(seed, si) {
  seedRng(seed);
  const small = [];
  for (const type of ['pangea', 'kontynenty', 'wyspy']) {
    small.push(addMap(type, 40, 30));
    small.push(addMap(type, 64, 44));
  }
  // ---- generateRivers ----
  console.error(Date.now() - T0, 'SECTION generateRivers', cases.length);
  let gi = 0;
  for (const m of small) {
    for (let k = 0; k < 2; k++) {
      const tier = TIERS[(gi + si) % 3];
      const phase = PHASES[(gi + k + si) % 3];
      gi++;
      const cseed = (seed + gi * 7919) >>> 0;
      const g = runGenerate(m, cseed, tier, phase);
      cases.push(stateOut({ fn: 'generate', m, seed: cseed, tier, phase }, m, g.base, g.hx, g.res.paths, g.res.kinds, g.rand));
      bump('generate'); bump(`generate_${maps[m].type}`); bump(`generate_${phase}`);
      if (g.res.kinds.includes('medium')) bump('generate_medium'); if (g.res.kinds.includes('short')) bump('generate_short');
      if (g.res.kinds.includes('tributary')) bump('generate_tributary');
      console.error(Date.now() - T0, 'generate', maps[m].type, maps[m].w, maps[m].h, phase, g.ms, 'ms paths', g.res.paths.length);
    }
  }
  if (FULL) {
    for (const type of si === 0 ? ['pangea', 'kontynenty'] : ['wyspy', 'kontynenty']) {
      const m = addMap(type, 168, 120);
      const cseed = (seed + 0xb16) >>> 0;
      const phase = si === 0 ? 'main+medium' : 'all';
      const g = runGenerate(m, cseed, 'medium', phase);
      cases.push(stateOut({ fn: 'generate', m, seed: cseed, tier: 'medium', phase, big: 1 }, m, g.base, g.hx, g.res.paths, g.res.kinds, g.rand));
      bump('generate_big');
      console.error(Date.now() - T0, 'generate BIG', type, phase, g.ms, 'ms paths', g.res.paths.length);
    }
  }

  // ---- listUnfilledRiverGridCells ----
  console.error(Date.now() - T0, 'SECTION listUnfilledRiverGridCells', cases.length);
  for (const m of small) {
    const utier = pick(TIERS);
    const ubase = pick([null, 'main']);
    const P = setupFor(m, (seed + m * 31) >>> 0, utier, ubase);
    for (const [mi, mass] of P.S.masses.slice(0, 3).entries()) {
      const cellSize = pick([P.params.mainCell, P.params.tributaryCell, 3]);
      const minInland = pick([undefined, 1, 2, 3]);
      const res = minInland === undefined
        ? web.listUnfilledRiverGridCells(new Set(mass), P.hx, cellSize, P.S.seaDist)
        : web.listUnfilledRiverGridCells(new Set(mass), P.hx, cellSize, P.S.seaDist, minInland);
      cases.push({ fn: 'unfilled', m, mi, seed: (seed + m * 31) >>> 0, tier: utier, basePhase: ubase, mass: mass.length, cellSize, minInland: minInland ?? null, cells: res.map((c) => c.flat()) });
      bump('unfilled'); if (res.length > 0) bump('unfilled_nonempty');
    }
  }

  // ---- bootstrapMainRiversFromCoast ----
  console.error(Date.now() - T0, 'SECTION bootstrapMainRiversFromCoast', cases.length);
  for (const m of small) {
    for (let k = 0; k < 2; k++) {
      const cseed = (seed + m * 101 + k) >>> 0;
      const tier = pick(TIERS);
      const basePhase = pick([null, null, 'main']);
      const P = setupFor(m, cseed, tier, basePhase);
      const mass = P.S.masses[0];
      if (!mass) continue;
      const massSet = new Set(mass);
      const ctx = { ...P.S.gridCtx, placeMode: 'main-only' };
      web.setMassRiverTargets(P.hx, massSet, ctx);
      const maxRivers = pick([Infinity, 1, 3, 8]);
      const soft = pick([undefined, 2, 4, 100]);
      let attempts = 0;
      const placed = web.bootstrapMainRiversFromCoast(massSet, P.S.seaDist, ctx, maxRivers, () => { attempts++; }, soft);
      cases.push(stateOut({ fn: 'bootstrap', m, seed: cseed, tier, basePhase, maxRivers: Number.isFinite(maxRivers) ? maxRivers : null, soft: soft ?? null, placed, attempts }, m, P.base, P.hx, P.S.riverPaths, P.S.riverKinds, P.rand));
      bump('bootstrap'); if (placed > 0) bump('bootstrap_placed');
    }
  }

  // ---- generatePhase1MainRivers (masa 0 i 1) ----
  console.error(Date.now() - T0, 'SECTION generatePhase1MainRivers', cases.length);
  for (const m of small) {
    const cseed = (seed + m * 211) >>> 0;
    const tier = pick(TIERS);
    const P = setupFor(m, cseed, tier, null);
    let placedAll = [];
    let attempts = 0;
    for (const mass of P.S.masses.slice(0, 2)) {
      const massSet = new Set(mass);
      web.setMassRiverTargets(P.hx, massSet, P.S.gridCtx);
      placedAll.push(web.generatePhase1MainRivers(P.hx, massSet, P.S.seaDist, P.S.riverPaths, P.S.riverKinds, P.S.usedSources, P.S.gridCtx, P.params.maxLen, P.params, P.S.riverPerf, () => { attempts++; }));
    }
    cases.push(stateOut({ fn: 'phase1', m, seed: cseed, tier, placed: placedAll, attempts }, m, P.base, P.hx, P.S.riverPaths, P.S.riverKinds, P.rand));
    bump('phase1');
  }

  // ---- ensureMassRiverGridCoverage ----
  console.error(Date.now() - T0, 'SECTION ensureMassRiverGridCoverage', cases.length);
  for (const m of small) {
    for (let k = 0; k < 3; k++) {
      const cseed = (seed + m * 307 + k) >>> 0;
      const tier = pick(TIERS);
      const basePhase = pick([null, 'main']);
      const P = setupFor(m, cseed, tier, basePhase);
      const mass = P.S.masses[0];
      if (!mass) continue;
      const massSet = new Set(mass);
      const variant = k;
      const tryMode = pick(PLACE_MODES);
      const ctx = { ...P.S.gridCtx, placeMode: variant === 0 ? 'main-only' : tryMode };
      web.setMassRiverTargets(P.hx, massSet, ctx);
      const tryPlace = (q, r) => web.tryPlaceGridSource(ctx, q, r, massSet);
      const o = {
        sparseMainOnly: variant === 0 ? true : rnd() < 0.3,
        requireRiverHex: variant === 2 ? true : undefined,
        gridStride: pick([undefined, 1, 2, 3]),
        reliefSourceBonus: pick([undefined, 0, 8]),
        expandSourceRadius: pick([undefined, 1, 2]),
        minInlandFromSea: pick([undefined, 1, 2]),
        gridCtx: variant === 0 || rnd() < 0.4 ? ctx : undefined,
        acceptLen: pick([undefined, 2, 4, P.S.gridCtx.minLen]),
        maxCellsToProcess: pick([undefined, 3, 12]),
        skipHeavyFallback: pick([undefined, false, true]),
        coastOnlyMain: variant === 0 ? rnd() < 0.5 : rnd() < 0.15,
      };
      const cellSz = pick([P.params.mainCell, P.params.tributaryCell]);
      const placed = web.ensureMassRiverGridCoverage(P.hx, massSet, cellSz, P.S.seaDist, P.S.riverPaths, P.S.riverKinds, P.S.usedSources, tryPlace, P.rand, P.params.maxLen, o);
      const oo = {};
      for (const [kk, v] of Object.entries(o)) oo[kk] = kk === 'gridCtx' ? (v ? 1 : 0) : (v === undefined ? null : v);
      cases.push(stateOut({ fn: 'ensure_mass', m, seed: cseed, tier, basePhase, mode: ctx.placeMode ?? null, cell: cellSz, o: oo, placed }, m, P.base, P.hx, P.S.riverPaths, P.S.riverKinds, P.rand));
      bump('ensure_mass'); if (placed > 0) bump('ensure_mass_placed');
    }
  }

  // ---- generatePhase3ShortRivers ----
  console.error(Date.now() - T0, 'SECTION generatePhase3ShortRivers', cases.length);
  for (const m of small) {
    const cseed = (seed + m * 401) >>> 0;
    const tier = pick(TIERS);
    const P = setupFor(m, cseed, tier, 'main+medium');
    const passes = pick([1, 2, 3]);
    const res = [];
    for (const mass of P.S.masses.slice(0, 2)) {
      res.push(web.generatePhase3ShortRivers(new Set(mass), P.params.tributaryCell, P.S.seaDist, P.S.gridCtx, P.params.feederMinLen, P.S.feederMinSourceSep, passes));
    }
    cases.push(stateOut({ fn: 'phase3', m, seed: cseed, tier, passes, placed: res }, m, P.base, P.hx, P.S.riverPaths, P.S.riverKinds, P.rand));
    bump('phase3'); if (res.some((x) => x > 0)) bump('phase3_placed');
  }

  // ---- enforceHardRiverGridStarts ----
  console.error(Date.now() - T0, 'SECTION enforceHardRiverGridStarts', cases.length);
  for (const m of small) {
    for (let k = 0; k < 2; k++) {
      const cseed = (seed + m * 503 + k) >>> 0;
      const tier = pick(TIERS);
      const basePhase = k === 0 ? null : pick(['main', 'main+medium']);
      const P = setupFor(m, cseed, tier, basePhase);
      const mi = k === 0 ? 0 : Math.floor(rnd() * P.S.masses.length);
      const mass = P.S.masses[mi];
      if (!mass) continue;
      const massSet = new Set(mass);
      const mode = pick(PLACE_MODES);
      const large = rnd() < 0.3;
      const ctx = { ...P.S.gridCtx, placeMode: mode, largeMapPerf: large };
      web.setMassRiverTargets(P.hx, massSet, ctx);
      const a = {
        cell: pick([P.params.mainCell, P.params.tributaryCell]), relief: pick([0, 8]), expand: pick([1, 2]),
        minInland: pick([1, 2]), sep: pick([2, 4]), accept: pick([3, 5]),
      };
      const placed = web.enforceHardRiverGridStarts(P.hx, massSet, a.cell, P.S.seaDist, P.S.riverPaths, ctx, P.params.maxLen, a.relief, a.expand, a.minInland, a.sep, a.accept);
      cases.push(stateOut({ fn: 'enforce_hard', m, mi, seed: cseed, tier, basePhase, mass: mass.length, mode: mode ?? null, large: large ? 1 : 0, a, placed }, m, P.base, P.hx, P.S.riverPaths, P.S.riverKinds, P.rand));
      bump('enforce_hard'); if (placed > 0) bump('enforce_hard_placed'); if (!basePhase) bump('enforce_hard_bootstrap');
    }
  }

  // ---- ensureRiverGridAndProximity ----
  console.error(Date.now() - T0, 'SECTION ensureRiverGridAndProximity', cases.length);
  for (const m of small) {
    for (let k = 0; k < 2; k++) {
      const cseed = (seed + m * 607 + k) >>> 0;
      const tier = pick(TIERS);
      const basePhase = pick([null, 'main', 'main+medium']);
      const P = setupFor(m, cseed, tier, basePhase);
      const mass = P.S.masses[0];
      if (!mass) continue;
      const massSet = new Set(mass);
      const mode = pick(PLACE_MODES);
      const ctx = { ...P.S.gridCtx, placeMode: mode };
      web.setMassRiverTargets(P.hx, massSet, ctx);
      const cell = pick([P.params.mainCell, P.params.tributaryCell]);
      const prox = pick([undefined, 3, 5, 8]);
      const prof = pick([undefined, ...PROFILES]);
      const t = Date.now();
      const placed = prof !== undefined
        ? web.ensureRiverGridAndProximity(P.hx, massSet, cell, P.S.seaDist, ctx, prox, prof)
        : (prox !== undefined ? web.ensureRiverGridAndProximity(P.hx, massSet, cell, P.S.seaDist, ctx, prox) : web.ensureRiverGridAndProximity(P.hx, massSet, cell, P.S.seaDist, ctx));
      cases.push(stateOut({ fn: 'ensure_prox', m, seed: cseed, tier, basePhase, mode: mode ?? null, cell, prox: prox ?? null, prof: prof ?? null, placed }, m, P.base, P.hx, P.S.riverPaths, P.S.riverKinds, P.rand));
      bump('ensure_prox'); if (placed > 0) bump('ensure_prox_placed');
      console.error(Date.now() - T0, 'ensure_prox', Date.now() - t, 'ms');
    }
  }
}

SEEDS_B.forEach((s, i) => perSeed(s, i));


// ---- Wektory celowane (Obrona R2): zabijaja mutacje stalych A1-A5 (M07E2-A) i B1/B3/B4/B5/B10 (M07E2-B) ----------
// Mapy recznie budowane (`customMap`) albo wyspy (`islandMap`); parametry znalezione przeszukiwaniem: web z mutacja vs
// web bez mutacji daje rozny wynik (sciezki/rodzaje/diff/rc). `tg` = etykieta mutacji. `fn: 'tgt'` = wywolanie
// bezposrednie funkcji (op) z kontekstem `gridCtx` + nadpisaniami (maxLen, allowRelief, placeMode), `pre` = sciezki
// main oznaczone `markRiverPath` i dopisane do `riverPaths`, `preMark` = tylko oznaczone (bez wpisu w `riverPaths`).
function customMap(W, H, tf, borderT) {
  const list = [];
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) {
    const border = q < 2 || r < 2 || q >= W - 2 || r >= H - 2;
    list.push({ k: `${q},${r}`, q, r, t: border ? (borderT ? borderT(q, r) : 'plytkie_morze') : tf(q, r) });
  }
  maps.push({ type: 'custom', w: W, h: H, list });
  return maps.length - 1;
}
// setup with pre-marked main paths and optional maxLen override
function tgtSetup(m, seed, tier, basePhase, pre, preMark) {
  const M = maps[m];
  let hx; let basePaths = []; let baseKinds = [];
  if (basePhase) { const g = runGenerate(m, seed ^ 0x55aa, tier, basePhase); hx = g.hx; basePaths = g.res.paths; baseKinds = g.res.kinds; }
  else hx = hexesObj(M.list);
  const prePaths = (pre ?? []).map((f) => { const p = []; for (let i = 0; i < f.length; i += 2) p.push({ q: f[i], r: f[i + 1] }); return p; });
  for (const p of prePaths) web.markRiverPath(hx, p);
  for (const f of preMark ?? []) { const p = []; for (let i = 0; i < f.length; i += 2) p.push({ q: f[i], r: f[i + 1] }); web.markRiverPath(hx, p); }
  const base = riverSnapshot(hx, M.list);
  const rand = mulberryCounted(seed);
  const params = web.resolveRiverMapParams(tier, M.w, M.h);
  const S = web.__setupGen(hx, M.w, M.h, rand, params);
  for (let i = 0; i < basePaths.length; i++) { S.riverPaths.push(basePaths[i]); S.riverKinds.push(baseKinds[i]); }
  for (const p of prePaths) { S.riverPaths.push(p); S.riverKinds.push('main'); }
  return { M, hx, base, rand, params, S };
}
function runTgt(c) {
  const P = tgtSetup(c.m, c.seed, c.tier, c.basePhase, c.pre, c.preMark);
  const mass = P.S.masses[c.mi ?? 0];
  const massSet = new Set(mass);
  const ctx = { ...P.S.gridCtx, placeMode: c.mode ?? undefined };
  if (c.maxLen != null) ctx.maxLen = c.maxLen;
  if (c.allowRelief != null) ctx.allowReliefTraversal = c.allowRelief;
  web.setMassRiverTargets(P.hx, massSet, ctx);
  const land = []; for (let i = 0; i < (c.land ?? []).length; i += 2) land.push([c.land[i], c.land[i + 1]]);
  let ret;
  if (c.op === 'force') ret = web.tryForceCellRiverConnection(ctx, land, massSet) ? 1 : 0;
  else if (c.op === 'drain') ret = web.tryDrainDryPatchFromRelief(ctx, land, massSet) ? 1 : 0;
  else if (c.op === 'enforce_dry') { web.enforceMaxDryLowlandPatches(massSet, ctx, c.prof ?? 'normal'); ret = web.maxDryLowlandPatchSize(massSet, P.hx); }
  else if (c.op === 'ensure_prox') ret = c.prof != null ? web.ensureRiverGridAndProximity(P.hx, massSet, c.cell, P.S.seaDist, ctx, c.prox, c.prof) : web.ensureRiverGridAndProximity(P.hx, massSet, c.cell, P.S.seaDist, ctx, c.prox);
  else throw new Error('op ' + c.op);
  const out = { ...c, ret };
  out.paths = P.S.riverPaths.map(flatP); out.kinds = [...P.S.riverKinds]; out.d = packDiff(P.M.list, P.base, P.hx); out.rc = P.rand.count();
  return out;
}
function caseBootstrap(m, cseed, tier, basePhase, maxRivers, soft, mi = 0) {
  const P = setupFor(m, cseed, tier, basePhase);
  const mass = P.S.masses[mi]; if (!mass) return null;
  const massSet = new Set(mass);
  const ctx = { ...P.S.gridCtx, placeMode: 'main-only' };
  web.setMassRiverTargets(P.hx, massSet, ctx);
  let attempts = 0;
  const placed = web.bootstrapMainRiversFromCoast(massSet, P.S.seaDist, ctx, maxRivers, () => { attempts++; }, soft);
  return stateOut({ fn: 'bootstrap', m, seed: cseed, tier, basePhase, maxRivers: Number.isFinite(maxRivers) ? maxRivers : null, soft: soft ?? null, placed, attempts }, m, P.base, P.hx, P.S.riverPaths, P.S.riverKinds, P.rand);
}
function caseEnforceHard(m, cseed, tier, basePhase, mi, mode, large, a) {
  const P = setupFor(m, cseed, tier, basePhase);
  const mass = P.S.masses[mi]; if (!mass) return null;
  const massSet = new Set(mass);
  const ctx = { ...P.S.gridCtx, placeMode: mode, largeMapPerf: large };
  web.setMassRiverTargets(P.hx, massSet, ctx);
  const placed = web.enforceHardRiverGridStarts(P.hx, massSet, a.cell, P.S.seaDist, P.S.riverPaths, ctx, P.params.maxLen, a.relief, a.expand, a.minInland, a.sep, a.accept);
  return stateOut({ fn: 'enforce_hard', m, mi, seed: cseed, tier, basePhase, mass: mass.length, mode: mode ?? null, large: large ? 1 : 0, a, placed }, m, P.base, P.hx, P.S.riverPaths, P.S.riverKinds, P.rand);
}
function casePhase1(m, cseed, tier) {
  const P = setupFor(m, cseed, tier, null);
  const placedAll = []; let attempts = 0;
  for (const mass of P.S.masses.slice(0, 2)) {
    const massSet = new Set(mass);
    web.setMassRiverTargets(P.hx, massSet, P.S.gridCtx);
    placedAll.push(web.generatePhase1MainRivers(P.hx, massSet, P.S.seaDist, P.S.riverPaths, P.S.riverKinds, P.S.usedSources, P.S.gridCtx, P.params.maxLen, P.params, P.S.riverPerf, () => { attempts++; }));
  }
  return stateOut({ fn: 'phase1', m, seed: cseed, tier, placed: placedAll, attempts }, m, P.base, P.hx, P.S.riverPaths, P.S.riverKinds, P.rand);
}
function caseEnsureProx(m, cseed, tier, basePhase, mode, cell, prox, prof) {
  const P = setupFor(m, cseed, tier, basePhase);
  const mass = P.S.masses[0]; if (!mass) return null;
  const massSet = new Set(mass);
  const ctx = { ...P.S.gridCtx, placeMode: mode };
  web.setMassRiverTargets(P.hx, massSet, ctx);
  const placed = prof !== undefined
    ? web.ensureRiverGridAndProximity(P.hx, massSet, cell, P.S.seaDist, ctx, prox, prof)
    : (prox !== undefined ? web.ensureRiverGridAndProximity(P.hx, massSet, cell, P.S.seaDist, ctx, prox) : web.ensureRiverGridAndProximity(P.hx, massSet, cell, P.S.seaDist, ctx));
  return stateOut({ fn: 'ensure_prox', m, seed: cseed, tier, basePhase, mode: mode ?? null, cell, prox: prox ?? null, prof: prof ?? null, placed }, m, P.base, P.hx, P.S.riverPaths, P.S.riverKinds, P.rand);
}
function islandMap(W, H, pm, seed) {
  seedRng(seed);
  const cx = W / 2, cy = H / 2, rad = Math.min(W, H) * 0.42;
  const ph = rnd() * 6.28;
  return customMap(W, H, (q, r) => {
    const d = Math.hypot((q - cx) / (W * 0.45), (r - cy) / (H * 0.45)) + 0.08 * Math.sin(ph + q * 0.3 + r * 0.2);
    if (d > 1) return d > 1.08 ? 'morze' : 'plytkie_morze';
    const x = rnd();
    return x < pm * 0.6 ? 'gory' : x < pm ? 'wzgorza' : x < pm + (1 - pm) * 0.5 ? 'laka' : 'rownina';
  }, () => 'morze');
}

function addTgt(tg, c) { const o = runTgt(c); o.tg = tg; cases.push(o); bump('tg_' + tg); console.error(Date.now() - T0, 'tgt', tg, c.op, 'ret', o.ret); }
function addTgCase(tg, o) { if (!o) throw new Error('brak przypadku ' + tg); o.tg = tg; cases.push(o); bump('tg_' + tg); console.error(Date.now() - T0, 'tg', tg, o.fn); }
{
  // A1/A2: tryForceCellRiverConnection — pas nizin 124x7, rzeka przy lewym brzegu, cel w odleglosci D.
  const m = customMap(124, 7, () => 'laka');
  const pre = [[5, 3, 4, 3, 3, 3, 2, 3, 1, 3]];
  addTgt('A1', { fn: 'tgt', op: 'force', m, seed: 0x6e2c0000 + 90, tier: 'medium', basePhase: null, pre, maxLen: 66, mode: 'medium', land: [95, 3] });
  const seaHexes = maps[m].list.filter((h) => h.t !== 'laka').map((h) => [h.q, h.r]);
  addTgt('A2', { fn: 'tgt', op: 'force', m, seed: 0x6e2c0000 + 101, tier: 'medium', basePhase: null, pre, maxLen: 200, mode: 'medium', land: [106, 3, ...seaHexes.slice(0, 442).flat()] });
}
{
  // A3: jw., sciana z oznaczonych heksow rzeki (preMark) wymusza objazd A* o dlugosci budzetu.
  const H = 22;
  const m = customMap(90, H, () => 'laka', (q, r) => (q < 2 && r === 3 ? 'plytkie_morze' : 'morze'));
  const wall = []; for (let r = 2; r <= H - 4; r++) wall.push(20, r);
  addTgt('A3', { fn: 'tgt', op: 'force', m, seed: 0x6e2c1000 + 23, tier: 'medium', basePhase: null, pre: [[5, 3, 4, 3, 3, 3, 2, 3, 1, 3]], preMark: [wall], maxLen: 5, mode: 'medium', land: [28, 3] });
}
{
  // A4: tryDrainDryPatchFromRelief — wzgorze w odleglosci == maxLen od rzeki.
  const H = 31; const mid = 15;
  const m = customMap(60, H, (q, r) => (q === 20 && r === mid ? 'wzgorza' : 'laka'), (q, r) => (q < 2 && r === mid ? 'plytkie_morze' : 'morze'));
  addTgt('A4', { fn: 'tgt', op: 'drain', m, seed: 0x6e2c2000 + 15, tier: 'medium', basePhase: null, pre: [[5, mid, 4, mid, 3, mid, 2, mid, 1, mid]], maxLen: 15, land: [20, mid] });
}
{
  // A5: enforceMaxDryLowlandPatches (profil pangea) — wymaga 6 przebiegow fill.
  const m = customMap(30, 24, () => 'laka');
  addTgt('A5', { fn: 'tgt', op: 'enforce_dry', m, seed: 0x6e2c3000 + 30, tier: 'medium', basePhase: null, pre: [], prof: 'pangea' });
}
{
  // B3: ensureRiverGridAndProximity — pasy rzek co 4 rzedy, najwiekszy suchy plat = MAX_DRY_LOWLAND_PATCH_HEXES + 5.
  const W = 19; const H = 13;
  const m = customMap(W, H, (q, r) => (q === 3 && (r - 3) % 4 === 1 ? 'wzgorza' : 'laka'));
  const pre = [];
  for (let r = 2; r <= H - 3; r += 4) { const f = []; for (let q = W - 3; q >= 1; q--) f.push(q, r); pre.push(f); }
  addTgt('B3', { fn: 'tgt', op: 'ensure_prox', m, seed: 0x6e2c4000 + W * 100 + 2, tier: 'medium', basePhase: null, pre, cell: 5, prox: 3, prof: 'normal' });
}
{
  // B10: generatePhase1MainRivers na jednej masie (pangea) przy areaScale w [2, 3) (mapa 290x279, wyspa 24x18).
  const q0 = 120; const r0 = 120; const iw = 24; const ih = 18;
  const m = customMap(290, 279, (q, r) => {
    if (q < q0 || q >= q0 + iw || r < r0 || r >= r0 + ih) return 'morze';
    if (q === q0 || r === r0 || q === q0 + iw - 1 || r === r0 + ih - 1) return 'plytkie_morze';
    const x = (q * 13 + r * 7) % 17; return x === 0 ? 'wzgorza' : x === 1 ? 'gory' : x < 9 ? 'laka' : 'rownina';
  }, () => 'morze');
  addTgCase('B10', casePhase1(m, 0x6e2c5000 + iw, 'medium'));
}
{
  // B5: bootstrapMainRiversFromCoast z maxRivers=2 — pula ujsc maxRivers+12 osiagana na gorzystej wyspie 64x44.
  const m = islandMap(64, 44, 0.7, 0x6e2c6000 + 64 * 7 + 70);
  addTgCase('B5', caseBootstrap(m, 0x6e2c7000 + 21 * 17, 'low', null, 2, undefined));
}
{
  // B1: enforceHardRiverGridStarts, bootstrap pierwszej rzeki — pas ladu 3 rzedy (wszystkie heksy przy brzegu),
  // gory w ukladzie bez sasiadujacych nizin + korytarz nizin; komorka 12 ma >= 24 kandydatow, sukces dopiero na 24.
  const cell = 12; const s = 12; const r0 = 22; const wd = 3;
  const m = customMap(70, 44, (q, r) => {
    if (!(r >= r0 && r < r0 + wd && q >= cell && q < cell * 5)) return 'morze';
    if (r === r0 && q >= s && q < s + 10) return 'laka';
    return ((q + 2 * r) % 3 + 3) % 3 === 0 ? 'laka' : 'gory';
  }, () => 'morze');
  addTgCase('B1', caseEnforceHard(m, 0x6e2c8000 + s, 'medium', null, 0, undefined, false, { cell, relief: 0, expand: 1, minInland: 1, sep: 2, accept: 3 }));
}
{
  // B4: ensureRiverGridAndProximity — najwieksza masa = wyspa 16x12 w jeziorze bez polaczenia z oceanem (rzeka nie
  // moze dojsc do morza: force/through zawodza), petla land.slice(0, 10) dochodzi do 10. proby.
  const W = 30; const H = 24; const iw = 16; const ih = 12; const q0 = 15 - iw / 2; const r0 = 12 - ih / 2;
  const m = customMap(W, H, (q, r) => {
    if (q < 3 || q >= W - 3 || r < 3 || r >= H - 3) return 'laka';
    if (q >= q0 && q < q0 + iw && r >= r0 && r < r0 + ih) return 'laka';
    return 'plytkie_morze';
  }, () => 'morze');
  addTgCase('B4', caseEnsureProx(m, 0x6e2ca000 + iw + 5, 'medium', null, undefined, 5, 3, undefined));
}

// Duze mapy (168x120) w osobnym pliku `<wyjscie>-big.json` (wlasna lista map, `m` przenumerowane).
const mapOut = (M) => ({ type: M.type, w: M.w, h: M.h, h_: M.list.flatMap((h) => [h.q, h.r, TCODE[h.t]]) });
const smallCases = cases.filter((c) => !c.big);
const bigCases = cases.filter((c) => c.big);
const bigMaps = [...new Set(bigCases.map((c) => c.m))];
const doc = { format: 'p6-m07e2-b-v1', pin: PIN, seeds: SEEDS_B, terrain_codes: TCODE, stats, maps: maps.map((M, i) => (bigMaps.includes(i) ? null : mapOut(M))), cases: smallCases };
fs.writeFileSync(outArg, JSON.stringify(doc) + '\n');
if (bigCases.length > 0) {
  const bigDoc = { format: 'p6-m07e2-b-big-v1', pin: PIN, terrain_codes: TCODE, maps: bigMaps.map((i) => mapOut(maps[i])), cases: bigCases.map((c) => ({ ...c, m: bigMaps.indexOf(c.m) })) };
  fs.writeFileSync(outArg.replace(/\.json$/, '-big.json'), JSON.stringify(bigDoc) + '\n');
}
console.log(JSON.stringify({ cases: cases.length, stats, bytes: fs.statSync(outArg).size, ms: Date.now() - T0 }));

// P6.M07E2-A - generator wektorow z URUCHOMIONEGO kodu weba (pin 07d2fbd72).
//
// Uzycie (katalog tymczasowy poza repo, zakaz buildu w gra/):
//   git archive -o <DIR>/pin.tar 07d2fbd72 gra/src ; tar -x -f <DIR>/pin.tar -C <DIR>
//   node --experimental-strip-types gen_e2_a_vectors.mjs <DIR>/gra/src/map/gen-helpers.ts \
//        <DIR>/gra/src/types/hex.ts <DIR>/gra/src/map/newGameMapDefaults.ts <wyjscie.json>
//
// Skrypt wyciaga DOSLOWNIE tekst funkcji/stalych z pinu (po nazwie), uruchamia i zapisuje wyniki. Pokryte: pin
// :10532-:10970 - bfsLowlandRiverPath, tryForceCellRiverConnection, isDryLandWithoutRiver, isDryLowlandPatchHex,
// maxDryLowlandPatchSize, tryDrainDryPatchFromRelief, tryForceRiverThroughDryPatch, fillDryLowlandPatches,
// enforceMaxDryLowlandPatches, findAllOversizedDryLandPatches, findLargestDryLowlandPatch.
// Domkniecia `ctx.push*` to deterministyczne funkcje testowe (akceptacja wg (len+sq+sr+off) % mod; `rej` = rodzaje zawsze odrzucane). `rand()` =
// mulberry32 z ziarna zapisanego w przypadku + licznik wywolan (`rc`).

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
].map((s) => s.replace(/^function /m, 'export function '));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm07e2-a-'));
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}\n');
const tsFile = path.join(tmp, 'web-e2-a.ts');
fs.writeFileSync(tsFile, parts.join('\n\n') + '\n');
const web = await import(pathToFileURL(tsFile).href);

// ---- PRNG ------------------------------------------------------------------------------
let st = 0;
function seedRng(s) { st = s >>> 0; }
function rnd() {
  st = (st + 0x6d2b79f5) >>> 0;
  let t = st;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const inDom = (q, r) => Math.abs(q) <= MAP_R && Math.abs(r) <= MAP_R && Math.abs(q + r) <= MAP_R;
const keyOf = (q, r) => `${q},${r}`;

const TERRAIN_KEYS = [
  'morze', 'morze', 'plytkie_morze', 'plytkie_morze', 'laka', 'laka', 'laka',
  'rownina', 'rownina', 'pustynia', 'wzgorza', 'gory', 'polarny',
];
const OVERLAYS = ['brak', 'brak', 'las', 'las', 'zloze_rudy', 'zloze_gliny', 'zloze_konia'];

function riverField(pObecna, maxEdges) {
  const u = rnd();
  if (u < pObecna) {
    const k = ri(1, maxEdges);
    const edges = [];
    while (edges.length < k) {
      const e = ri(0, 5);
      if (!edges.includes(e)) edges.push(e);
    }
    return { obecna: true, krawedzie: edges };
  }
  if (u < pObecna + 0.04) return { obecna: false, krawedzie: [] };
  return null;
}

function randomMap(pObecna, maxEdges) {
  const hexes = [];
  for (let q = -MAP_R; q <= MAP_R; q++) {
    for (let r = -MAP_R; r <= MAP_R; r++) {
      if (!inDom(q, r)) continue;
      if (rnd() < 0.06) continue;
      const t = pick(TERRAIN_KEYS);
      const n = pick(OVERLAYS);
      const z = rnd() < 0.1;
      hexes.push({ k: keyOf(q, r), q, r, t, n, z, rz: riverField(pObecna, maxEdges) });
    }
  }
  return hexes;
}

// duza mapa 168x120 (kolumny q 0..167, wiersze r 0..119): kontynent ladowy w srodku, morze na brzegach
function bigMap() {
  const hexes = [];
  for (let r = 0; r < BIG_H; r++) {
    for (let q = 0; q < BIG_W; q++) {
      const edge = q < 8 || r < 6 || q >= BIG_W - 8 || r >= BIG_H - 6;
      let t;
      if (edge) t = rnd() < 0.5 ? 'morze' : 'plytkie_morze';
      else t = rnd() < 0.12 ? pick(['morze', 'plytkie_morze']) : pick(['laka', 'laka', 'rownina', 'pustynia', 'wzgorza', 'gory']);
      hexes.push({ k: keyOf(q, r), q, r, t, n: pick(OVERLAYS), z: rnd() < 0.05, rz: riverField(0.04, 2) });
    }
  }
  return hexes;
}

function hexesObj(list) {
  const o = {};
  for (const h of list) {
    o[h.k] = {
      q: h.q, r: h.r, terenBazowy: h.t, nakladka: h.n,
      zloze: h.z ? { typ: 'test' } : undefined,
      rzeka: h.rz === null ? undefined : { obecna: h.rz.obecna, krawedzie: [...h.rz.krawedzie] },
    };
  }
  return o;
}
function riverSnapshot(hexes, list) {
  return list.map((h) => {
    const hx = hexes[h.k];
    return [h.k, hx ? (hx.rzeka?.obecna ? 1 : 0) : 0, hx ? [...(hx.rzeka?.krawedzie ?? [])] : []];
  });
}
function diffSnapshot(before, after) {
  const d = [];
  for (let i = 0; i < before.length; i++) {
    if (JSON.stringify(before[i]) !== JSON.stringify(after[i])) d.push(after[i]);
  }
  return d;
}


function randomPath(len, mode, dom = inDom, start = null) {
  const p = [start ?? [ri(-MAP_R, MAP_R), ri(-MAP_R, MAP_R)]];
  while (!dom(p[0][0], p[0][1])) p[0] = [ri(-2, 2), ri(-2, 2)];
  for (let k = 0; k < len; k++) {
    const [cq, cr] = p[p.length - 1];
    if (mode === 'jump' && rnd() < 0.2) {
      const nq = cq + ri(-2, 2);
      const nr = cr + ri(-2, 2);
      if (dom(nq, nr)) { p.push([nq, nr]); continue; }
    }
    if (mode === 'loop' && p.length > 3 && rnd() < 0.2) {
      const [bq, br] = p[ri(0, p.length - 2)];
      p.push([bq, br]);
      continue;
    }
    let ok = false;
    for (let t = 0; t < 10 && !ok; t++) {
      const [dq, dr] = pick(DIRS);
      if (dom(cq + dq, cr + dr)) { p.push([cq + dq, cr + dr]); ok = true; }
    }
    if (!ok) break;
  }
  return p;
}
const flat = (p) => p.flatMap(([q, r]) => [q, r]);
const toObjs = (p) => p.map(([q, r]) => ({ q, r }));
const flatObjs = (o) => o.flatMap((h) => [h.q, h.r]);
const keySetOf = (p) => p.map(([q, r]) => keyOf(q, r));

// ---- B: dziedzina prostokatna 9x9 (q,r w 0..8) - oceanConnectedWaterKeys dziala na krawedzi ----
const W = 9;
const H = 9;
const inRect = (q, r) => q >= 0 && q < W && r >= 0 && r < H;
const rectKeys = [];
for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) rectKeys.push(keyOf(q, r));
const LAND_MIX = ['laka', 'laka', 'laka', 'laka', 'rownina', 'rownina', 'rownina', 'pustynia', 'wzgorza', 'gory', 'plytkie_morze', 'morze'];

function rectMap(pRiver) {
  const hexes = [];
  for (let q = 0; q < W; q++) {
    for (let r = 0; r < H; r++) {
      const border = q === 0 || r === 0 || q === W - 1 || r === H - 1;
      const t = border && rnd() < 0.7 ? pick(['morze', 'plytkie_morze']) : pick(LAND_MIX);
      hexes.push({ k: keyOf(q, r), q, r, t, n: pick(OVERLAYS), z: rnd() < 0.05, rz: riverField(pRiver, 2) });
    }
  }
  return hexes;
}
const isWaterT = (t) => t === 'morze' || t === 'plytkie_morze';

const maps = [];
const oceans = [];
const cases = [];
const stats = {};
const bump = (k, n = 1) => { stats[k] = (stats[k] ?? 0) + n; };
const mapObj = (m) => hexesObj(maps[m]);
const landOf = (m) => maps[m].filter((h) => !isWaterT(h.t));
const randLand = (m) => pick(landOf(m));
const sortedArr = (s) => [...s].sort();
// diff rzek (z diffSnapshot) -> [indeksHeksaNaLiscieMapy, obecna, kodKrawedzi]; kod = cyfry (krawedz+1) w kolejnosci wstawiania
const keyIdxCache = new Map();
function packDiff(m, d) {
  let idx = keyIdxCache.get(m);
  if (!idx) { idx = new Map(maps[m].map((h, i) => [h.k, i])); keyIdxCache.set(m, idx); }
  return d.map(([k, ob, edges]) => [idx.get(k), ob, edges.length ? Number(edges.map((e) => e + 1).join('')) : 0]);
}
const flatP = (objs) => objs.flatMap((p) => [p.q, p.r]);

// rand z logiem (te same wartosci odtwarza strona Rust)
function logRand() {
  const log = [];
  const f = () => { const v = rnd(); log.push(v * 4294967296); return v; };
  return { f, log };
}

// scena: mapa + zaznaczone sciezki (web.markRiverPath) -> diff, sciezki, rodzaje
const scenes = [];
function borderDist(q, r) { return Math.min(q, r, W - 1 - q, H - 1 - r); }
function towardSea(p, maxExtra) {
  for (let k = 0; k < maxExtra; k++) {
    const [cq, cr] = p[p.length - 1];
    if (borderDist(cq, cr) === 0) break;
    const opts = DIRS.map(([dq, dr]) => [cq + dq, cr + dr]).filter(([q, r]) => inRect(q, r) && borderDist(q, r) < borderDist(cq, cr));
    if (!opts.length) break;
    p.push(pick(opts));
  }
  return p;
}
function makeScene(m, nPaths, lenLo, lenHi, opts = {}) {
  const hx = mapObj(m);
  const base = riverSnapshot(hx, maps[m]);
  const paths = [];
  const kinds = [];
  for (let i = 0; i < nPaths; i++) {
    let p;
    let kind;
    if (i === 0) {
      const s0 = randLand(m);
      p = randomPath(ri(lenLo, lenHi), 'walk', inRect, [s0.q, s0.r]);
      if (rnd() < 0.75) towardSea(p, 8);
      kind = 'main';
    } else {
      const startOnPrev = rnd() < 0.7;
      const s0 = startOnPrev ? pick(paths[ri(0, paths.length - 1)]) : (() => { const h = randLand(m); return [h.q, h.r]; })();
      p = randomPath(ri(lenLo, lenHi), ['walk', 'walk', 'loop'][i % 3], inRect, s0);
      kind = i === 1 && rnd() < 0.7 ? 'medium' : ['main', 'medium', 'short', 'tributary', 'medium'][ri(0, 4)];
    }
    web.markRiverPath(hx, toObjs(p));
    paths.push(p);
    kinds.push(kind);
  }
  const mk = diffSnapshot(base, riverSnapshot(hx, maps[m]));
  return { m, hx, paths, kinds, mk, snap: riverSnapshot(hx, maps[m]) };
}
function sceneOut(sc, kindsOverride) {
  if (!kindsOverride && sc._idx !== undefined) return sc._idx;
  const idx = scenes.length;
  scenes.push({ m: sc.m, mk: packDiff(sc.m, sc.mk), paths: sc.paths.map(flat), kinds: kindsOverride ?? sc.kinds });
  if (!kindsOverride) sc._idx = idx;
  return idx;
}
const sceneObjs = (s) => s.paths.map(toObjs);
function oceanPick(m, hx) {
  if (rnd() < 0.3) {
    const arr = maps[m].filter((h) => isWaterT(h.t) && rnd() < 0.6).map((h) => h.k);
    return { set: new Set(arr), json: arr };
  }
  return { set: web.oceanConnectedWaterKeys(hx, W, H), json: 'conn' };
}
function hexToPathsOf(pathsObjs) {
  const hp = new Map();
  pathsObjs.forEach((pp, pi) => { for (const p of pp) { const k = keyOf(p.q, p.r); const s = hp.get(k) ?? new Set(); s.add(pi); hp.set(k, s); } });
  return hp;
}


// ============================================================================================
// M07D-A: cele - walidacja/przycinanie/bramki/pokrycie komorek (pin :8493-:9096)
// ============================================================================================
const rj = (log) => log;
const dirIdxOf = (a, b) => DIRS.findIndex(([dq, dr]) => a[0] + dq === b[0] && a[1] + dr === b[1]);
const hexDist = (a, b) => { const dq = a[0] - b[0]; const dr = a[1] - b[1]; return (Math.abs(dq) + Math.abs(dr) + Math.abs(dq + dr)) / 2; };

function cloneHx(hx) {
  const o = {};
  for (const [k, h] of Object.entries(hx)) {
    o[k] = { ...h, rzeka: h.rzeka === undefined ? undefined : { obecna: h.rzeka.obecna, krawedzie: [...h.rzeka.krawedzie] } };
  }
  return o;
}

// sciezka: start + kierunek + dlugosc, wobble = szansa skretu +-1; konczy na wyjsciu z prostokata
function straightFrom(start, dirI, len, wobble) {
  const p = [start];
  let d = dirI;
  for (let k = 0; k < len; k++) {
    if (rnd() < wobble) d = (d + (rnd() < 0.5 ? 1 : 5)) % 6;
    const [cq, cr] = p[p.length - 1];
    const nq = cq + DIRS[d][0]; const nr = cr + DIRS[d][1];
    if (!inRect(nq, nr)) break;
    p.push([nq, nr]);
  }
  return p;
}
// sciezka zachlanna od `from` do `to` (konczy NA `to`), z losowym rozstrzyganiem remisow
function walkToward(from, to, wobble) {
  const p = [from];
  for (let g = 0; g < 30; g++) {
    const cur = p[p.length - 1];
    if (cur[0] === to[0] && cur[1] === to[1]) break;
    let opts = DIRS.map(([dq, dr]) => [cur[0] + dq, cur[1] + dr]).filter(([q, r]) => inRect(q, r));
    const dmin = Math.min(...opts.map((o) => hexDist(o, to)));
    let best = opts.filter((o) => hexDist(o, to) === dmin);
    if (rnd() < wobble) best = opts.filter((o) => hexDist(o, to) <= dmin + 1);
    p.push(pick(best));
  }
  return p;
}
function toBorder(start, wobble) {
  const p = [start];
  for (let g = 0; g < 14; g++) {
    const [cq, cr] = p[p.length - 1];
    if (borderDist(cq, cr) === 0) break;
    const opts = DIRS.map(([dq, dr]) => [cq + dq, cr + dr]).filter(([q, r]) => inRect(q, r) && borderDist(q, r) < borderDist(cq, cr));
    const alt = DIRS.map(([dq, dr]) => [cq + dq, cr + dr]).filter(([q, r]) => inRect(q, r) && borderDist(q, r) === borderDist(cq, cr));
    p.push(rnd() < wobble && alt.length ? pick(alt) : pick(opts));
  }
  return p;
}

function buildScene(m, paths, kinds, tweak) {
  const hx = mapObj(m);
  const base = riverSnapshot(hx, maps[m]);
  for (const p of paths) web.markRiverPath(hx, toObjs(p));
  if (tweak) tweak(hx);
  return { m, hx, paths, kinds, mk: diffSnapshot(base, riverSnapshot(hx, maps[m])) };
}

const landInner = (m, bd = 2) => landOf(m).filter((h) => borderDist(h.q, h.r) >= bd);

// scena "bogata": main(y) + srednie / krotkie / doplywy w roznych stylach
function richScene(m, prof) {
  const paths = []; const kinds = [];
  let inner = landInner(m, prof.mainShort ? 3 : 2);
  if (!inner.length) inner = landInner(m, 2);
  if (!inner.length) return null;
  const nMain = prof.mains ?? ri(1, 2);
  for (let i = 0; i < nMain; i++) {
    const s0 = pick(inner);
    let p;
    if (prof.mainShort && rnd() < 0.7) p = straightFrom([s0.q, s0.r], ri(0, 5), ri(2, 3), 0.1);
    else if (rnd() < (prof.mainSea ?? 0.8)) p = toBorder([s0.q, s0.r], 0.15);
    else p = straightFrom([s0.q, s0.r], ri(0, 5), ri(5, 12), 0.12);
    if (p.length >= 2) { paths.push(p); kinds.push('main'); }
  }
  if (!paths.length) return null;
  const mainHexes = () => paths.filter((_, i) => kinds[i] === 'main').flat();
  const nMed = prof.mediums ?? ri(0, 4);
  for (let k = 0; k < nMed; k++) {
    const style = ri(0, 4);
    const mh = mainHexes();
    const a = pick(mh);
    let p;
    if (style === 0) { // start na main, w bok
      p = straightFrom(a, ri(0, 5), ri(4, 10), 0.12);
    } else if (style === 1) { // start poza siecia, uchodzi w main
      const off = straightFrom(a, ri(0, 5), ri(4, 8), 0.1).pop();
      p = walkToward(off, a, 0.1);
    } else if (style === 2) { // oxbow na starcie
      const i = ri(0, 5); const sgn = rnd() < 0.5 ? 2 : 4;
      const b = [a[0] + DIRS[i][0], a[1] + DIRS[i][1]];
      const d2 = DIRS[(i + sgn) % 6];
      const c = [b[0] + d2[0], b[1] + d2[1]];
      p = [a, b, c];
      if (!p.every(([q, r]) => inRect(q, r))) p = [a];
      else p = p.concat(straightFrom(c, ri(0, 5), ri(3, 8), 0.1).slice(1));
    } else if (style === 3) { // do morza, dotyka main
      p = toBorder(straightFrom(a, ri(0, 5), ri(2, 4), 0.1).pop(), 0.1);
      p = [a].concat(p);
    } else { // losowy spacer
      const s0 = pick(inner);
      p = randomPath(ri(2, 9), ['walk', 'walk', 'loop'][k % 3], inRect, [s0.q, s0.r]);
    }
    if (p.length >= 1 && rnd() < 0.2) p = p.slice(0, ri(1, p.length));
    paths.push(p); kinds.push('medium');
  }
  const nShort = prof.shorts ?? ri(0, 2);
  for (let k = 0; k < nShort; k++) {
    const meds = paths.filter((_, i) => kinds[i] === 'medium' && paths[i].length);
    const base = meds.length ? pick(meds.flat()) : pick(paths.flat());
    const far = rnd() < 0.3 ? ri(5, 8) : ri(1, 4);
    const off = straightFrom(base, ri(0, 5), far, 0.1).pop();
    let p = walkToward(off, base, 0.1);
    if (rnd() < 0.4) p = p.slice(0, Math.max(1, p.length - ri(1, 3)));
    paths.push(p); kinds.push(rnd() < 0.8 ? 'short' : 'tributary');
  }
  if (rnd() < 0.15) { const s0 = pick(inner); paths.push(randomPath(ri(3, 8), 'walk', inRect, [s0.q, s0.r])); kinds.push('tributary'); }
  if (rnd() < 0.05) { paths.push([]); kinds.push('medium'); } // pusta sciezka
  return { paths, kinds };
}

function sceneFrom(m, rs, tweak) {
  return buildScene(m, rs.paths, rs.kinds, tweak);
}
const ringTweak = (m) => (hx) => {
  for (let k = ri(1, 3); k > 0; k--) {
    const h = pick(maps[m]);
    const n = ri(3, 6);
    const e = [];
    while (e.length < n) { const x = ri(0, 5); if (!e.includes(x)) e.push(x); }
    hx[h.k].rzeka = { obecna: true, krawedzie: e };
  }
};
const seaMarkTweak = (m) => (hx) => {
  for (const h of maps[m]) if ((h.t === 'morze' || h.t === 'plytkie_morze') && rnd() < 0.15 && h.rz === null) hx[h.k].rzeka = { obecna: rnd() < 0.8, krawedzie: [ri(0, 5)] };
};
function genScene(m, prof) {
  for (let t = 0; t < 8; t++) {
    const rs = richScene(m, prof);
    if (!rs) continue;
    const r = rnd();
    const tweak = r < 0.08 ? ringTweak(m) : r < 0.16 ? seaMarkTweak(m) : undefined;
    return sceneFrom(m, rs, tweak);
  }
  return null;
}
const oceanOf = (m, hx) => oceanPick(m, hx);
const sumOut = (paths, kinds) => ({ p: paths.map(flatObjs), k: kinds });
const packD = (m, before, hx) => packDiff(m, diffSnapshot(before, riverSnapshot(hx, maps[m])));
const kindCount = (kinds, k) => kinds.filter((x) => x === k).length;


// ============================================================================================
// M07D-B: kandydaci tras / luki ujsc (pin :9097-:9714) - cele i przypadki
// ============================================================================================
const mapDims = new Map(); // indeks mapy -> [w, h]
const dimsOfMap = (m) => mapDims.get(m) ?? [W, H];

// mulberry32 z licznikiem wywolan (te same wartosci odtwarza strona Rust z ziarna)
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
const newSeed = () => Math.floor(rnd() * 4294967296) >>> 0;

const LAND_T = ['laka', 'laka', 'laka', 'rownina', 'rownina', 'pustynia', 'wzgorza', 'gory'];
// mapa "kontynent": elipsa ladu z szumem na brzegu, jeziora wewnetrzne, rzadkie rzeki w danych
function blobMap(w, h, spec = {}) {
  const ax = spec.ax ?? 0.8;
  const ay = spec.ay ?? 0.8;
  const noise = spec.noise ?? 0.3;
  const lake = spec.lake ?? 0.02;
  const hexes = [];
  for (let q = 0; q < w; q++) {
    for (let r = 0; r < h; r++) {
      const nx = ((q + 0.5) / w) * 2 - 1;
      const ny = ((r + 0.5) / h) * 2 - 1;
      const d = (nx * nx) / (ax * ax) + (ny * ny) / (ay * ay);
      const edge = q < 1 || r < 1 || q >= w - 1 || r >= h - 1;
      let t;
      if (!edge && d + (rnd() - 0.5) * noise < 1) t = rnd() < lake ? 'morze' : pick(LAND_T);
      else t = rnd() < 0.7 ? 'morze' : 'plytkie_morze';
      hexes.push({ k: keyOf(q, r), q, r, t, n: 'brak', z: false, rz: riverField(0.004, 2) });
    }
  }
  return hexes;
}
function addMap(list, w, h) {
  maps.push(list);
  mapDims.set(maps.length - 1, [w, h]);
  return maps.length - 1;
}

const ptsObj = (p) => p.map(([q, r]) => ({ q, r }));
const fromObjs = (o) => o.map((c) => [c.q, c.r]);
const mapOrder = (m) => maps[m].map((h) => h.k);

// scena z glownymi rzekami od ujscia w glab ladu (konce przy wybrzezu, kolejnosc od zrodla do ujscia)
function inlandMains(m, hx, sd, n, lenLo, lenHi) {
  const [w, h] = dimsOfMap(m);
  const mouths = maps[m].filter((x) => !isWaterT(x.t) && sd.get(x.k) === 1);
  const paths = [];
  if (!mouths.length) return paths;
  for (let i = 0; i < n; i++) {
    const s0 = pick(mouths);
    const p = [[s0.q, s0.r]];
    const len = ri(lenLo, lenHi);
    for (let k = 0; k < len; k++) {
      const [cq, cr] = p[p.length - 1];
      const cd = sd.get(keyOf(cq, cr)) ?? 0;
      const opts = DIRS.map(([dq, dr]) => [cq + dq, cr + dr]).filter(([q, r]) => q >= 0 && r >= 0 && q < w && r < h && hx[keyOf(q, r)] && !isWaterT(hx[keyOf(q, r)].terenBazowy) && !p.some(([a, b]) => a === q && b === r));
      if (!opts.length) break;
      const up = opts.filter(([q, r]) => (sd.get(keyOf(q, r)) ?? 0) > cd);
      p.push(rnd() < 0.75 && up.length ? pick(up) : pick(opts));
    }
    if (p.length >= 2) paths.push(p.reverse());
  }
  return paths;
}
function blobScene(m, prof = {}) {
  const hx = mapObj(m);
  const base = riverSnapshot(hx, maps[m]);
  const sd = web.buildSeaDistanceField(hx);
  const paths = [];
  const kinds = [];
  const mains = inlandMains(m, hx, sd, prof.mains ?? ri(0, 6), prof.lenLo ?? 3, prof.lenHi ?? 14);
  for (const p of mains) {
    paths.push(p);
    kinds.push('main');
  }
  // dla scen z siecia: srednie / doplywy startujace na main (w glab)
  const nMed = prof.mediums ?? ri(0, 2);
  for (let i = 0; i < nMed && paths.length; i++) {
    const a = pick(paths[ri(0, paths.length - 1)]);
    const p = [a];
    for (let k = ri(2, 7); k > 0; k--) {
      const [cq, cr] = p[p.length - 1];
      const opts = DIRS.map(([dq, dr]) => [cq + dq, cr + dr]).filter(([q, r]) => hx[keyOf(q, r)] && !isWaterT(hx[keyOf(q, r)].terenBazowy) && !p.some(([x, y]) => x === q && y === r));
      if (!opts.length) break;
      p.push(pick(opts));
    }
    if (p.length >= 2) {
      paths.push(p);
      kinds.push(rnd() < 0.7 ? 'medium' : 'tributary');
    }
  }
  for (const p of paths) web.markRiverPath(hx, ptsObj(p));
  return { m, hx, paths, kinds, mk: diffSnapshot(base, riverSnapshot(hx, maps[m])) };
}

// ---- budowa kontekstu weba (GridSourcePlaceCtx) -----------------------------------------------
function webCtx(sc, o) {
  const [w, h] = dimsOfMap(sc.m);
  const hx = o.hx;
  const ocean = web.oceanConnectedWaterKeys(hx, w, h);
  const seaDist = web.buildSeaDistanceField(hx);
  const openOceanDist = web.buildOpenOceanDistanceField(hx, w, h, ocean);
  const rand = mulberryCounted(o.seed);
  const paths = sc.paths.map(ptsObj);
  const kinds = [...sc.kinds];
  const massKeys = o.massKeys ?? maps[sc.m].filter((x) => !isWaterT(x.t)).map((x) => x.k);
  const ctx = {
    hexes: hx, width: w, height: h, riverPaths: paths, riverKinds: kinds, usedSources: new Set(),
    seaDist, openOceanDist, oceanConnected: ocean, rand,
    minLen: o.minLen, maxLen: o.maxLen, acceptLen: o.acceptLen, sourceSep: o.sourceSep, traceMinLen: o.traceMinLen,
    traceOptsBase: { hardMeanderLen: o.hardMeander, mouthTailLen: o.mouthTail },
    seaBufferOpts: { minInland: o.sbInland, mouthTail: o.sbTail },
    pushMain: () => { throw new Error('pushMain nie powinno byc wolane'); },
    pushTributary: () => false,
    relaxSeaBuffer: o.relax, allowReliefTraversal: o.relief, placeMode: o.mode, targetRiverKinds: o.target,
    pangeaSingleMass: o.pangea, largeMapPerf: o.large,
  };
  if (o.cache) ctx.mainKeysCache = new Set(o.cache);
  if (o.centroid) ctx.massCentroid = web.computeLandMassCentroid(hx, massKeys);
  if (o.square) ctx.massCenterSquare = web.continentCenterSquare(hx, massKeys, o.square);
  return { ctx, rand, ocean, seaDist, paths, kinds, massKeys };
}
function ctxParams() {
  const minLen = ri(3, 9);
  return {
    seed: newSeed(),
    minLen, maxLen: ri(8, 40), acceptLen: ri(2, Math.max(2, minLen)), sourceSep: ri(2, 9), traceMinLen: ri(2, 6),
    hardMeander: pick([4, 6, 8, 8]), mouthTail: pick([3, 5, 5, 7]), sbInland: pick([1, 2, 2, 3]), sbTail: pick([3, 5, 5]),
    relax: pick([undefined, undefined, false, true]), relief: pick([undefined, undefined, true, false]),
    centroid: rnd() < 0.5, square: pick([0, 0, 3, 5, 7]),
    pangea: rnd() < 0.2, large: rnd() < 0.3,
  };
}
const paramsOut = (o) => ({
  seed: o.seed, minLen: o.minLen, maxLen: o.maxLen, acceptLen: o.acceptLen, sourceSep: o.sourceSep, traceMinLen: o.traceMinLen,
  hardMeander: o.hardMeander, mouthTail: o.mouthTail, sbInland: o.sbInland, sbTail: o.sbTail,
  relax: o.relax ?? null, relief: o.relief ?? null, centroid: !!o.centroid, square: o.square || null,
  pangea: o.pangea, large: o.large, mode: o.mode ?? null, target: o.target ?? null,
});
const sortedEntries = (m) => [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = ri(0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function massOrder(m, kind) {
  const land = maps[m].filter((x) => !isWaterT(x.t)).map((x) => x.k);
  let keys = land;
  if (kind === 1) keys = shuffled(land);
  else if (kind === 2) keys = shuffled(land).slice(0, Math.max(1, Math.floor(land.length * (0.4 + rnd() * 0.5))));
  else if (kind === 3) keys = shuffled(land.concat(['999,999', '-5,-5']));
  else if (kind === 4) keys = shuffled(land.concat(maps[m].filter((x) => x.t === 'plytkie_morze').map((x) => x.k)));
  return keys;
}

// klucze "q,r" zapisane jako indeksy na liscie heksow mapy (nieznane klucze zostaja tekstem)
const kmapCache = new Map();
function kmap(m) {
  let km = kmapCache.get(m);
  if (!km) { km = new Map(maps[m].map((h, i) => [h.k, i])); kmapCache.set(m, km); }
  return km;
}
// maska "caly lad w kolejnosci mapy" zapisana jako null (strona Rust odtwarza ja z terenu)
function massOut(m, order) {
  const land = maps[m].filter((x) => !isWaterT(x.t)).map((x) => x.k);
  if (order.length === land.length && order.every((k, i) => k === land[i])) return null;
  return E(m, order);
}
const E1 = (m, k) => (kmap(m).has(k) ? kmap(m).get(k) : k);
const E = (m, arr) => arr.map((k) => E1(m, k));
const EA = (m, entries) => entries.map(([k, v]) => [E1(m, k), Array.isArray(v) ? E(m, v) : v]);


// nadpisania seaDist na heksach ogonow tras main (aktywuje filtry `pd > 2` / `pd > 3` z coveredCoastalKeys...)
function perturbSea(m, sdAll, pathsObj, kinds) {
  const over = [];
  const sdp = new Map(sdAll);
  pathsObj.forEach((p, i) => {
    if (kinds[i] !== 'main') return;
    for (const c of p.slice(-6)) {
      if (rnd() < 0.6) {
        const k = keyOf(c.q, c.r);
        const v = ri(0, 6);
        sdp.set(k, v);
        over.push([k, v]);
      }
    }
  });
  return { sdp, over };
}

// ============================================================================================
// M07E1-B: cele i przypadki (pin :10196-:10530 bez :10473)
// ============================================================================================
// areaScale jako tekst: serde_json bez `float_roundtrip` potrafi rozjechac f64 o 1 ulp; strona Rust parsuje tekst dokladnie
const paramsJson = (p) => ({ ...p, areaScale: String(p.areaScale) });
const PROFILES = ['normal', 'large-map', 'huge-mass', 'pangea'];
const flatPairs = (pairs) => pairs.flatMap(([q, r]) => [q, r]);
const coverageCells = (m, massKeys, cs) => [...web.landHexesByCoverageCell(new Set(massKeys), cs).values()];
const numStr = (v) => (v === undefined ? null : v);

function installMainPusher(ctx, hasCache) {
  ctx.pushMain = (path, sq, sr) => {
    const tgt = hasCache ? ctx.mainKeysCache : null;
    if (tgt && web.isPathTooCloseToRiverHexes(path, tgt, web.MAIN_RIVER_MIN_PATH_SEP)) return false;
    const fin = web.finalizeMainRiverPath(ctx.hexes, path, ctx.width, ctx.height, ctx.oceanConnected);
    if (!fin) return false;
    ctx.riverPaths.push(fin);
    ctx.riverKinds.push('main');
    ctx.usedSources.add(web.hexKey(sq, sr));
    web.markRiverPath(ctx.hexes, fin);
    if (tgt) web.addPathKeysToSet(fin, tgt);
    return true;
  };
}
function makePusher(ctx, kind, log) {
  return (path, sq, sr) => {
    const ok = (path.length + sq + sr) % 3 !== 0;
    log.push([kind, flatObjs(path), sq, sr, ok ? 1 : 0]);
    if (ok) {
      ctx.riverPaths.push(path.map((p) => ({ q: p.q, r: p.r })));
      ctx.riverKinds.push(kind);
      web.markRiverPath(ctx.hexes, path);
    }
    return ok;
  };
}
function rejectPusher(kind, log) {
  return (path, sq, sr) => { log.push([kind, flatObjs(path), sq, sr, 0]); return false; };
}

// atrapa `tryForceCellRiverConnection` (E2): zapis wywolania, opcjonalne rand(), akceptacja wg licznika
function makeForce(spec, log) {
  let n = 0;
  return (ctx, land, massSet) => {
    const idx = n++;
    if (spec.useRand) ctx.rand();
    const lq = land.length ? land[0][0] : 0;
    const lr = land.length ? land[0][1] : 0;
    const ok = spec.mod > 0 && (idx * 5 + lq + lr + spec.off) % spec.mod === 0;
    log.push(['force', flatPairs(land), massSet.size, ok ? 1 : 0]);
    return ok;
  };
}

const rectBases = [];
const blobBases = [];
const ctxBlobSpecs = [];

function riverScenesForProx(m, i) {
  const useBlob = blobBases.includes(m);
  if (useBlob) return blobScene(m, { mains: ri(0, 5), mediums: ri(0, 3), lenLo: 3, lenHi: 14 });
  return genScene(m, { mediums: ri(0, 3), mainSea: 0.5 }) ?? buildScene(m, [], [], undefined);
}


// ============================================================================================
// M07E2-A: cele i przypadki (pin :10532-:10970)
// ============================================================================================
const bitsOf = (arr) => arr.map((b) => (b ? '1' : '0')).join('');

// wzrost spojnego "plata" z losowego pola ladu (BFS po ladzie, losowa kolejnosc sasiadow)
function growComp(m, hx, n) {
  const lands = landOf(m);
  if (!lands.length) return null;
  const s = pick(lands);
  const seen = new Set([s.k]);
  const queue = [[s.q, s.r]];
  const comp = [];
  while (queue.length && comp.length < n) {
    const [cq, cr] = queue.shift();
    comp.push([cq, cr]);
    for (const [dq, dr] of shuffled(DIRS)) {
      const nk = keyOf(cq + dq, cr + dr);
      const h = hx[nk];
      if (h && !isWaterT(h.terenBazowy) && !seen.has(nk)) { seen.add(nk); queue.push([cq + dq, cr + dr]); }
    }
  }
  return comp;
}

// akceptacja pushera: spec.mod === 0 -> zawsze; inaczej (len+sq+sr+off) % mod != 0
function specPusher(ctx, kind, log, spec) {
  return (path, sq, sr) => {
    const ok = spec.rej.includes(kind) ? false : (spec.mod === 0 ? true : (path.length + sq + sr + spec.off) % spec.mod !== 0);
    log.push([kind, flatObjs(path), sq, sr, ok ? 1 : 0]);
    if (ok) {
      ctx.riverPaths.push(path.map((p) => ({ q: p.q, r: p.r })));
      ctx.riverKinds.push(kind);
      web.markRiverPath(ctx.hexes, path);
      ctx.usedSources.add(web.hexKey(sq, sr));
    }
    return ok;
  };
}

function mkRun(sc, m, extra = {}) {
  const massKind = extra.massKind ?? pick([0, 0, 0, 1, 2, 4]);
  const massKeys = massOrder(m, massKind);
  const o = { ...ctxParams(), hx: cloneHx(sc.hx), mode: pick([undefined, 'auto', 'main-only', 'medium', 'short', 'auto']), target: undefined };
  if (extra.large !== undefined) o.large = extra.large;
  const cacheKeys = rnd() < 0.4 ? [...web.collectPathHexKeysForKinds(sc.paths.map(ptsObj), sc.kinds, ['main'])] : null;
  o.cache = cacheKeys;
  const before = riverSnapshot(o.hx, maps[m]);
  const { ctx, rand, paths, kinds } = webCtx(sc, { ...o, massKeys });
  const used0 = [];
  if (rnd() < 0.3) for (let k = ri(1, 4); k > 0; k--) used0.push(pick(landOf(m)).k);
  for (const k of used0) ctx.usedSources.add(k);
  const log = [];
  const spec = {
    mod: pick([0, 2, 3, 3, 4, 5, 7]), off: ri(0, 6), hasMedium: rnd() < 0.7, hasShort: rnd() < 0.7,
    rej: rnd() < 0.35 ? pick([['main'], ['medium', 'short'], ['tributary'], ['main', 'medium'], ['main', 'tributary'], ['main', 'medium', 'short', 'tributary'], ['medium', 'short', 'tributary']]) : [],
  };
  ctx.pushMain = specPusher(ctx, 'main', log, spec);
  ctx.pushTributary = specPusher(ctx, 'tributary', log, spec);
  if (spec.hasMedium) ctx.pushMedium = specPusher(ctx, 'medium', log, spec);
  if (spec.hasShort) ctx.pushShort = specPusher(ctx, 'short', log, spec);
  return { m, sc, massKeys, o, cacheKeys, before, ctx, rand, paths, kinds, used0, log, spec };
}
function runOut(fn, r, ret, extra) {
  return {
    fn, sc: sceneOut(r.sc), mass: massOut(r.m, r.massKeys), o: paramsOut(r.o), cache: r.cacheKeys ? E(r.m, r.cacheKeys) : null,
    used0: E(r.m, r.used0), p: r.spec, ...extra, ret, log: r.log, paths: r.paths.map(flatObjs), kinds: r.kinds,
    used: E(r.m, [...r.ctx.usedSources].sort()), d: packD(r.m, r.before, r.o.hx), rc: r.rand.count(),
  };
}
const SAME_SCALARS = (ctx, snap) => ctx.acceptLen === snap.a && ctx.sourceSep === snap.s && ctx.relaxSeaBuffer === snap.x && ctx.allowReliefTraversal === snap.l;
const scalars = (ctx) => ({ a: ctx.acceptLen, s: ctx.sourceSep, x: ctx.relaxSeaBuffer, l: ctx.allowReliefTraversal });


const SCALE = Number(process.env.E2_SCALE ?? 1);
const T0 = Date.now();
function perSeedE2(seed) {
  seedRng(seed);
  const rectBase = maps.length;
  for (let i = 0; i < 40; i++) maps.push(rectMap(i % 5 === 0 ? 0.08 : 0.02));
  const rectOf = (i) => rectBase + (i % 40);
  for (let i = 0; i < 40; i++) rectBases.push(rectBase + i);
  const blobIdx = [];
  for (let i = 0; i < 6; i++) {
    const m = addMap(blobMap(30, 22, { ax: 0.55 + rnd() * 0.4, ay: 0.55 + rnd() * 0.4, noise: 0.15 + rnd() * 0.35, lake: pick([0, 0.02, 0.06]) }), 30, 22);
    blobIdx.push(m);
    blobBases.push(m);
  }
  const blobOf = (i) => blobIdx[i % blobIdx.length];
  const sceneFor = (m, i, mains) => (blobBases.includes(m)
    ? blobScene(m, { mains: mains ?? ri(0, 3), mediums: ri(0, 2), lenLo: 3, lenHi: 14 })
    : (genScene(m, { mediums: ri(0, 3), mainSea: 0.5 }) ?? buildScene(m, [], [], undefined)));

  console.error(Date.now()-T0, ' predykaty na heksach', cases.length);
  // ---- predykaty na heksach + metryki platow (czyste) -------------------------------------------------
  for (let i = 0; i < Math.ceil(100 * SCALE); i++) {
    const m = i % 2 ? blobOf(i) : rectOf(i);
    const sc = sceneFor(m, i);
    if (!sc) continue;
    const hx = cloneHx(sc.hx);
    const massKind = pick([0, 0, 1, 2, 3, 4]);
    const massKeys = massOrder(m, massKind);
    const dry = maps[m].map((h) => web.isDryLandWithoutRiver(hx[h.k]));
    const low = maps[m].map((h) => web.isDryLowlandPatchHex(hx[h.k]));
    const asSet = rnd() < 0.5;
    const mx = web.maxDryLowlandPatchSize(asSet ? new Set(massKeys) : massKeys, hx);
    const maxHex = pick([0, 1, 3, 6, 10, 25]);
    const over = web.findAllOversizedDryLandPatches(new Set(massKeys), hx, maxHex);
    const largest = web.findLargestDryLowlandPatch(new Set(massKeys), hx);
    cases.push({
      fn: 'patches', sc: sceneOut(sc), mass: massOut(m, massKeys), dry: bitsOf(dry), low: bitsOf(low), asSet: asSet ? 1 : 0, mx,
      maxHex, over: over.map(flatPairs), largest: largest ? flatPairs(largest) : null, undef: web.isDryLandWithoutRiver(undefined) ? 1 : 0,
    });
    bump('patches'); if (mx > 0) bump('patches_mx_pos'); if (mx > 25) bump('patches_mx_big'); if (over.length > 1) bump('patches_over_multi');
    if (largest === null) bump('patches_largest_null'); else bump('patches_largest');
    if (massKind === 3) bump('patches_unknown_keys');
  }

  console.error(Date.now()-T0, ' bfsLowlandRiverPath', cases.length);
  // ---- bfsLowlandRiverPath ----------------------------------------------------------------------------
  for (let i = 0; i < Math.ceil(160 * SCALE); i++) {
    const m = i % 2 ? blobOf(i) : rectOf(i);
    const sc = sceneFor(m, i);
    if (!sc) continue;
    const hx = cloneHx(sc.hx);
    const massKind = pick([0, 0, 1, 2, 4]);
    const massKeys = massOrder(m, massKind);
    const lands = landOf(m);
    if (!lands.length) continue;
    const s0 = pick(lands);
    const t0 = rnd() < 0.1 ? s0 : (rnd() < 0.5 ? pick(lands) : (() => { const c = growComp(m, hx, ri(2, 12)); const l = c[c.length - 1]; return { q: l[0], r: l[1] }; })());
    const maxLen = pick([1, 2, 3, 5, 8, 15, 40, 120]);
    const allow = pick([undefined, undefined, true, false]);
    const path = allow === undefined
      ? web.bfsLowlandRiverPath(hx, s0.q, s0.r, t0.q, t0.r, new Set(massKeys), maxLen)
      : web.bfsLowlandRiverPath(hx, s0.q, s0.r, t0.q, t0.r, new Set(massKeys), maxLen, allow);
    cases.push({
      fn: 'bfsl', sc: sceneOut(sc), mass: massOut(m, massKeys), s: [s0.q, s0.r], t: [t0.q, t0.r], maxLen, allow: numStr(allow), path: flatObjs(path),
    });
    bump('bfsl'); if (path.length === 0) bump('bfsl_empty'); else bump('bfsl_found');
    if (path.length > 1 && path.length === maxLen) bump('bfsl_trunc'); if (allow === true && path.length > 2) bump('bfsl_allow');
    if (s0.k === t0.k) bump('bfsl_same');
  }

  console.error(Date.now()-T0, ' tryForceCellRiverConne', cases.length);
  // ---- tryForceCellRiverConnection ------------------------------------------------------------------
  for (let i = 0; i < Math.ceil(200 * SCALE); i++) {
    const useBlob = i % 2 === 0;
    const m = useBlob ? blobOf(i) : rectOf(i);
    const sc = useBlob ? blobScene(m, { mains: ri(1, 4), mediums: ri(0, 3) }) : genScene(m, { mediums: ri(0, 3) });
    if (!sc) continue;
    const r = mkRun(sc, m);
    const comp = growComp(m, r.o.hx, pick([1, 2, 4, 8, 14, 30]));
    if (!comp) continue;
    if (rnd() < 0.08) comp.push([-4, -4]);
    const snap = scalars(r.ctx);
    const ret = web.tryForceCellRiverConnection(r.ctx, comp, new Set(r.massKeys));
    const out = runOut('force', r, ret ? 1 : 0, { comp: flatPairs(comp) });
    out.sameScalars = SAME_SCALARS(r.ctx, snap) ? 1 : 0;
    cases.push(out);
    bump('force'); if (ret) bump('force_ok'); else bump('force_no');
    if (r.rand.count() > 0) bump('force_rand'); if (r.log.length === 0) bump('force_nopush');
    const kinds0 = r.log.map((l) => l[0]);
    if (kinds0.includes('medium')) bump('force_try_medium'); if (kinds0.includes('short')) bump('force_try_short'); if (kinds0.includes('main')) bump('force_try_main');
    if (kinds0.filter((k) => k === 'tributary').length) bump('force_try_trib'); if (r.log.some((l) => l[4])) bump('force_push_acc'); if (r.log.length > 1) bump('force_multi');
    if (r.o.relief === false) bump('force_relief_false'); if (r.o.relief === undefined) bump('force_relief_undef');
  }

  console.error(Date.now()-T0, ' tryDrainDryPatchFromRe', cases.length);
  // ---- tryDrainDryPatchFromRelief -------------------------------------------------------------------
  for (let i = 0; i < Math.ceil(120 * SCALE); i++) {
    const useBlob = i % 2 === 0;
    const m = useBlob ? blobOf(i) : rectOf(i);
    const sc = useBlob ? blobScene(m, { mains: ri(0, 3), mediums: ri(0, 2) }) : genScene(m, { mediums: ri(0, 3) });
    if (!sc) continue;
    const r = mkRun(sc, m);
    const comp = growComp(m, r.o.hx, pick([2, 5, 10, 20, 40, 80]));
    if (!comp) continue;
    const snap = scalars(r.ctx);
    const ret = web.tryDrainDryPatchFromRelief(r.ctx, comp, new Set(r.massKeys));
    const out = runOut('drain', r, ret ? 1 : 0, { comp: flatPairs(comp) });
    out.sameScalars = SAME_SCALARS(r.ctx, snap) ? 1 : 0;
    cases.push(out);
    bump('drain'); if (ret) bump('drain_ok'); else bump('drain_no');
    if (r.rand.count() > 0) bump('drain_rand'); const k0 = r.log.map((l) => l[0]);
    if (ret && k0[k0.length - 1] === 'main') bump('drain_ok_main'); if (ret && k0[k0.length - 1] === 'medium') bump('drain_ok_medium');
    if (r.log.length > 1) bump('drain_multi');
  }

  console.error(Date.now()-T0, ' tryForceRiverThroughDr', cases.length);
  // ---- tryForceRiverThroughDryPatch -----------------------------------------------------------------
  for (let i = 0; i < Math.ceil(120 * SCALE); i++) {
    const useBlob = i % 2 === 0;
    const m = useBlob ? blobOf(i) : rectOf(i);
    const sc = useBlob ? blobScene(m, { mains: ri(0, 3), mediums: ri(0, 2) }) : genScene(m, { mediums: ri(0, 3) });
    if (!sc) continue;
    const r = mkRun(sc, m);
    const comp = growComp(m, r.o.hx, pick([2, 5, 10, 20, 40, 80]));
    if (!comp) continue;
    const snap = scalars(r.ctx);
    const ret = web.tryForceRiverThroughDryPatch(r.ctx, comp, new Set(r.massKeys));
    const out = runOut('through', r, ret ? 1 : 0, { comp: flatPairs(comp) });
    out.sameScalars = SAME_SCALARS(r.ctx, snap) ? 1 : 0;
    cases.push(out);
    bump('through'); if (ret) bump('through_ok'); else bump('through_no');
    if (r.rand.count() > 0) bump('through_rand'); const k0 = r.log.map((l) => l[0]);
    if (k0.includes('medium')) bump('through_try_medium'); if (k0.includes('short')) bump('through_try_short'); if (r.log.length > 1) bump('through_multi');
    if (r.o.large) bump('through_large');
  }

  console.error(Date.now()-T0, ' fillDryLowlandPatches', cases.length);
  // ---- fillDryLowlandPatches ------------------------------------------------------------------------
  for (let i = 0; i < Math.ceil(100 * SCALE); i++) {
    const m = i % 2 ? blobOf(i) : rectOf(i);
    const sc = sceneFor(m, i, ri(0, 2));
    if (!sc) continue;
    const r = mkRun(sc, m, { massKind: pick([0, 0, 0, 1, 2]) });
    const minPatch = pick([1, 2, 4, 4, 10, 26]);
    const maxPasses = pick([0, 1, 2, 3, 6, 10]);
    const all = rnd() < 0.4;
    const snap = scalars(r.ctx);
    const placed = web.fillDryLowlandPatches(new Set(r.massKeys), r.ctx, minPatch, maxPasses, all);
    const out = runOut('fill', r, placed, { minPatch, maxPasses, all: all ? 1 : 0 });
    out.sameScalars = SAME_SCALARS(r.ctx, snap) ? 1 : 0;
    cases.push(out);
    bump('fill'); if (placed > 0) bump('fill_placed'); if (placed > 1) bump('fill_multi'); if (all) bump('fill_all');
    if (r.rand.count() > 0) bump('fill_rand'); if (placed === 0 && r.log.length > 0) bump('fill_rejected');
  }

  console.error(Date.now()-T0, ' enforceMaxDryLowlandPa', cases.length);
  // ---- enforceMaxDryLowlandPatches ------------------------------------------------------------------
  for (let i = 0; i < Math.ceil(60 * SCALE); i++) {
    const m = blobOf(i);
    const sc = sceneFor(m, i, ri(0, 2));
    if (!sc) continue;
    const r = mkRun(sc, m, { massKind: pick([0, 0, 0, 1, 2]) });
    const profile = pick(PROFILES);
    const before0 = web.maxDryLowlandPatchSize(new Set(r.massKeys), r.o.hx);
    const snap = scalars(r.ctx);
    const omitProfile = rnd() < 0.2;
    if (omitProfile) web.enforceMaxDryLowlandPatches(new Set(r.massKeys), r.ctx); else web.enforceMaxDryLowlandPatches(new Set(r.massKeys), r.ctx, profile);
    // zapisujemy faktycznie uzyty profil (pominiety argument = domyslny 'normal')
    const out = runOut('enforce', r, 0, { profile: omitProfile ? 'normal' : profile, omit: omitProfile ? 1 : 0 });
    out.sameScalars = SAME_SCALARS(r.ctx, snap) ? 1 : 0;
    out.maxBefore = before0;
    out.maxAfter = web.maxDryLowlandPatchSize(new Set(r.massKeys), r.o.hx);
    cases.push(out);
    bump('enforce'); if (before0 > 25) bump('enforce_oversized_before'); if (out.maxAfter > 25) bump('enforce_oversized_after'); else bump('enforce_ok_after');
    if (out.maxAfter < before0) bump('enforce_reduced'); if (r.log.some((l) => l[4])) bump('enforce_push_acc'); if (r.log.length > 8) bump('enforce_many');
    if (r.rand.count() > 0) bump('enforce_rand');
  }
}

for (const s of SEEDS) perSeedE2(s);

const TCODE = { morze: 0, plytkie_morze: 1, laka: 2, rownina: 3, pustynia: 4, wzgorza: 5, gory: 6, polarny: 7 };
const mapsOut = maps.map((list, mi) => ({
  w: dimsOfMap(mi)[0], h: dimsOfMap(mi)[1],
  h_: list.flatMap((h) => [h.q, h.r, TCODE[h.t]]),
  rz: list.flatMap((h, i) => (h.rz === null ? [] : [[i, h.rz.obecna ? 1 : 0, h.rz.krawedzie]])),
}));
const doc = {
  format: 'p6-m07e2-a-v1', pin: PIN, seeds: SEEDS, terrain_codes: TCODE, stats, maps: mapsOut, scenes, cases,
};
fs.writeFileSync(outArg, JSON.stringify(doc) + '\n');
console.log(JSON.stringify({ cases: cases.length, scenes: scenes.length, stats, bytes: fs.statSync(outArg).size }));

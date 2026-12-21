// P6.M07E1-A - generator wektorow z URUCHOMIONEGO kodu weba (pin 07d2fbd72).
//
// Uzycie (katalog tymczasowy poza repo, zakaz buildu w gra/):
//   git archive -o <DIR>/pin.tar 07d2fbd72 gra/src ; tar -x -f <DIR>/pin.tar -C <DIR>
//   node --experimental-strip-types gen_e1_a_vectors.mjs <DIR>/gra/src/map/gen-helpers.ts \
//        <DIR>/gra/src/types/hex.ts <DIR>/gra/src/map/newGameMapDefaults.ts <wyjscie.json>
//
// Skrypt wyciaga DOSLOWNIE tekst funkcji/stalych z pinu (po nazwie, do domykajacej klamry na
// poziomie zerowym; profiler rzek `RIVER_PROFILE_ON`/rpNow/rpEnsure zastapiony atrapami - wylaczony w webie
// przez domyslna konfiguracje, bez wplywu na wynik), uruchamia je i zapisuje wyniki. Pokryte: pin :9715-:10194
// (refill luk ujsc, cele masy, kandydaci ujsc, tryPlaceMainRiverFromCoast, tryPlaceGridSource, komorki,
// profil perf/Pangea) oraz expandRiverSourceCandidates (:10473). Domkniecia `ctx.push*` w webie sa tu
// deterministycznymi funkcjami testowymi (zapisywane wywolania), strona Rust ma ich odpowiedniki.
// `rand()` = mulberry32 z ziarna zapisanego w przypadku + licznik wywolan (`rc`).
// Trzy ziarna (SEEDS): mapy 9x9 + "kontynenty" 30x22 na ziarno; dodatkowo mapy 168x120 i 76x52.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SEEDS = [0x6e1a0001, 0x6e1a0002, 0x6e1a0003];
const PIN = '07d2fbd72';
const MAP_R = 4;
const N_MAPS = 40;
const BIG_W = 168;
const BIG_H = 120;

const [, , srcArg, hexArg, defArg, outArg] = process.argv;
if (!srcArg || !hexArg || !defArg || !outArg) {
  console.error('usage: node --experimental-strip-types gen_e1_a_vectors.mjs <gen-helpers.ts> <types/hex.ts> <newGameMapDefaults.ts> <out.json>');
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
].map((s) => s.replace(/^function /m, 'export function '));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm07e1-a-'));
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}\n');
const tsFile = path.join(tmp, 'web-e1-a.ts');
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
// M07E1-A: cele i przypadki (pin :9715-:10194 + expandRiverSourceCandidates :10473)
// ============================================================================================
const PROFILES = ['normal', 'large-map', 'huge-mass', 'pangea'];
const flatPairs = (pairs) => pairs.flatMap(([q, r]) => [q, r]);
const coverageCells = (m, massKeys, cs) => [...web.landHexesByCoverageCell(new Set(massKeys), cs).values()];

// domkniecie `ctx.pushMain` jak w refill/gen-helpers: odrzuca zbyt bliskie, finalizuje, dopisuje, znakuje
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
// deterministyczne domkniecie testowe `push*`: zapis wywolania, akceptacja (len+sq+sr)%3 != 0, dopisanie trasy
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

function perSeedA(seed) {
  seedRng(seed);
  const rectBase = maps.length;
  for (let i = 0; i < 40; i++) maps.push(rectMap(i % 5 === 0 ? 0.08 : 0.02));
  const rectOf = (i) => rectBase + (i % 40);
  const blobIdx = [];
  for (let i = 0; i < 6; i++) {
    blobIdx.push(addMap(blobMap(30, 22, { ax: 0.55 + rnd() * 0.4, ay: 0.55 + rnd() * 0.4, noise: 0.15 + rnd() * 0.35, lake: pick([0, 0.02, 0.06]) }), 30, 22));
  }
  const blobOf = (i) => blobIdx[i % blobIdx.length];

  // ---- profil perf (czyste) --------------------------------------------------------------
  const SIZES = [0, 1, 4, 5, 299, 300, 799, 800, 1199, 1200, 1999, 2000, 2400, 4799, 4800, 6000, 12000, 40000];
  const AREAS = [0.3, 0.9, 1, 1.34, 1.35, 1.36, 1.8, 2.5, 3.6];
  for (let i = 0; i < 260; i++) {
    const nm = pick([0, 1, 1, 1, 2, 3, 5]);
    const masses = [];
    for (let k = 0; k < nm; k++) masses.push(pick(SIZES));
    const area = pick(AREAS);
    const perf = web.buildRiverPerfCtx(masses.map((n) => new Array(n).fill('x')), area);
    const size = pick(SIZES.concat([ri(0, 9000)]));
    const base = ri(0, 30);
    const prof = web.riverRoundProfile(size, perf);
    cases.push({
      fn: 'perf', masses, area, size, base,
      ctx: [perf.pangeaSingleMass ? 1 : 0, perf.largeMapPerf ? 1 : 0, perf.totalLandHexes, perf.maxMassSize],
      prof,
      idle: PROFILES.map((p) => web.idleBreakLimit(p, size)),
      idleProf: web.idleBreakLimit(prof, size),
      passes: PROFILES.map((p) => web.massRiverCoveragePasses(size, p)),
      passesDef: web.massRiverCoveragePasses(size),
      passesProf: web.massRiverCoveragePasses(size, prof),
      rounds: PROFILES.map((p) => web.riverProximityMaxRounds(size, p)),
      roundsDef: web.riverProximityMaxRounds(size),
      roundsProf: web.riverProximityMaxRounds(size, prof),
      topUp: web.effectiveTopUpPasses(base, perf),
      feeder: web.effectiveFeederPasses(base, perf),
      aggr: web.riverAggressivePerf(perf) ? 1 : 0,
    });
    bump('perf'); bump('perf_prof_' + prof);
    if (perf.pangeaSingleMass) bump('perf_pangea');
    if (perf.largeMapPerf) bump('perf_large');
  }

  // ---- stale Pangea + progi komorek (czyste) ------------------------------------------------
  for (let i = 0; i < 160; i++) {
    const area = pick([0.25, 1.25, 0.1, 3.75, 0.5, 2.25, rnd() * 6 + 0.1, rnd() * 3 + 0.2]);
    const land = pick([undefined, 0, 1, 449, 450, 5000, 20000, ri(0, 60000)]);
    const w = pick([ri(20, 400), ri(300, 800)]);
    const h = pick([ri(20, 300), ri(300, 700)]);
    const baseMaxLen = ri(0, 120);
    const minDim = ri(10, 200);
    const cell = ri(1, 40);
    const target = land === undefined ? web.pangeaBootstrapRiverTarget(area) : web.pangeaBootstrapRiverTarget(area, land);
    cases.push({
      fn: 'pangea', area, land: land ?? null, w, h, baseMaxLen, minDim, cell,
      target,
      grid: String(web.pangeaMaxGridCellsToProcess(new Set(), cell, 1, area)),
      fails: web.pangeaBootstrapMaxConsecutiveFails(area),
      sep: web.pangeaBootstrapMouthMinSep(w, h),
      cap: web.pangeaCoastRiverGrowthCap(baseMaxLen, minDim),
      minLand: web.minLandHexesForRiverCell(cell),
      prox: web.riverProximityMaxDist(cell),
      enforce: web.riverProximityEnforceTarget(cell),
    });
    bump('pangea');
    bump('pangea_sep_' + web.pangeaBootstrapMouthMinSep(w, h));
    if (land !== undefined && land > 0 && target > 22) bump('pangea_target_land');
  }

  // ---- komorki: landMassHasMainRiver / cellHasMainRiverSource / cellHasMainRiver / cellHasRiverSource ---
  for (let i = 0; i < 170; i++) {
    const useBlob = i % 2 === 0;
    const m = useBlob ? blobOf(i) : rectOf(i);
    const sc = useBlob ? blobScene(m, { mains: ri(0, 5), mediums: ri(0, 2) }) : genScene(m, {});
    if (!sc) continue;
    let kinds = sc.kinds;
    if (i % 5 === 0) kinds = kinds.slice(0, ri(0, kinds.length));
    const massKeys = massOrder(m, pick([0, 0, 1, 2, 3]));
    const cs = pick([2, 3, 5, 10]);
    const cl = coverageCells(m, massKeys, cs);
    let cell = cl.length ? pick(cl) : [];
    { const withSrc = sc.paths.filter((p) => p.length); if (rnd() < 0.3 && withSrc.length) cell = cell.concat([pick(withSrc)[0]]); }
    if (rnd() < 0.15) cell = cell.concat([[ri(-3, 40), ri(-3, 40)]]);
    const pathsObj = sc.paths.map(ptsObj);
    const mass = rnd() < 0.5 ? massKeys : massKeys.slice(0, ri(0, massKeys.length));
    const out = {
      mass: web.landMassHasMainRiver(mass, pathsObj, kinds) ? 1 : 0,
      src: web.cellHasMainRiverSource(cell, pathsObj, kinds) ? 1 : 0,
      dep: web.cellHasMainRiver(cell, pathsObj, kinds) ? 1 : 0,
      anyMain: web.cellHasRiverSource(cell, pathsObj) ? 1 : 0,
    };
    cases.push({ fn: 'cells', sc: sceneOut(sc, kinds), massArg: E(m, mass), cell: flatPairs(cell), out });
    bump('cells'); if (out.mass) bump('cells_mass_true'); else bump('cells_mass_false');
    if (out.src) bump('cells_src_true'); else bump('cells_src_false');
    if (out.anyMain) bump('cells_any_true');
  }

  // ---- expandRiverSourceCandidates --------------------------------------------------------------
  for (let i = 0; i < 130; i++) {
    const m = i % 2 ? blobOf(i) : rectOf(i);
    const massKeys = massOrder(m, pick([0, 0, 1, 2, 3]));
    const cl = coverageCells(m, massKeys, pick([2, 3, 5, 8]));
    let land = cl.length ? pick(cl) : [];
    if (rnd() < 0.25) land = land.concat([[ri(-2, 12), ri(-2, 12)]]);
    if (rnd() < 0.15 && land.length) land = land.concat([land[0]]);
    const radius = pick([undefined, undefined, 1, 2, 3, 0]);
    const set = new Set(massKeys);
    const out = radius === undefined ? web.expandRiverSourceCandidates(land, set) : web.expandRiverSourceCandidates(land, set, radius);
    cases.push({ fn: 'expand', m, mass: massOut(m, massKeys), land: flatPairs(land), radius: radius ?? null, out: flatPairs(out) });
    bump('expand'); bump('expand_out', out.length); if (out.length > land.length) bump('expand_grew');
  }

  // ---- collectCoastMouthCandidates --------------------------------------------------------------
  for (let i = 0; i < 130; i++) {
    const m = i % 2 ? blobOf(i) : rectOf(i);
    const hx = mapObj(m);
    const sd = web.buildSeaDistanceField(hx);
    const dropKeys = [];
    if (i % 4 === 0) for (const [k] of sd) if (rnd() < 0.3) dropKeys.push(k);
    for (const k of dropKeys) sd.delete(k);
    const massKeys = massOrder(m, 0);
    const cl = coverageCells(m, massKeys, pick([3, 5, 10]));
    let cells = cl.length ? pick(cl) : [];
    if (rnd() < 0.3) cells = cells.concat([[ri(-3, 40), ri(-3, 40)]]);
    if (rnd() < 0.3) cells = maps[m].filter(() => rnd() < 0.3).map((h) => [h.q, h.r]);
    const maxSea = pick([undefined, undefined, 1, 2, 3, 5]);
    const out = maxSea === undefined ? web.collectCoastMouthCandidates(cells, hx, sd) : web.collectCoastMouthCandidates(cells, hx, sd, maxSea);
    cases.push({ fn: 'mouths', m, drop: E(m, dropKeys), cells: flatPairs(cells), maxSea: maxSea ?? null, out: out.map((c) => [c.q, c.r, c.d]) });
    bump('mouths'); bump('mouths_out', out.length); if (out.length) bump('mouths_nonempty');
  }

  // ---- setMassRiverTargets ----------------------------------------------------------------------
  for (let i = 0; i < 90; i++) {
    const m = i % 2 ? blobOf(i) : rectOf(i);
    const hx = mapObj(m);
    let order = massOrder(m, pick([0, 0, 1, 2, 3]));
    if (i % 13 === 0) order = maps[m].filter((h) => isWaterT(h.t)).map((h) => h.k);
    const ctx = {};
    web.setMassRiverTargets(hx, new Set(order), ctx);
    const sq = ctx.massCenterSquare;
    cases.push({
      fn: 'targets', m, mass: massOut(m, order),
      centroid: ctx.massCentroid ? [String(ctx.massCentroid.q), String(ctx.massCentroid.r)] : null,
      square: sq ? { keys: E(m, [...sq.keys]), bbox: [sq.bbox.qMin, sq.bbox.qMax, sq.bbox.rMin, sq.bbox.rMax], centroid: [String(sq.centroid.q), String(sq.centroid.r)] } : null,
    });
    bump('targets'); if (ctx.massCentroid) bump('targets_some'); else bump('targets_null');
    if (sq && sq.keys.size > 1) bump('targets_square');
  }

  // ---- tryPlaceMainRiverFromCoast ----------------------------------------------------------------
  for (let i = 0; i < 170; i++) {
    const m = blobOf(i + 2);
    const sc = blobScene(m, { mains: ri(0, 4), mediums: ri(0, 1), lenLo: 3, lenHi: 12 });
    const massKeys = massOrder(m, pick([0, 0, 1, 2]));
    const o = { ...ctxParams(), hx: cloneHx(sc.hx), mode: undefined, target: undefined };
    o.minLen = ri(3, 8); o.maxLen = ri(10, 36); o.acceptLen = ri(2, o.minLen);
    const variant = pick(['alias', 'alias', 'sep', 'sep', 'none', 'sepnocache']);
    const hasCache = variant === 'alias' || variant === 'sep';
    const mainKeys0 = [...web.collectPathHexKeysForKinds(sc.paths.map(ptsObj), sc.kinds, ['main'])];
    const cacheKeys = hasCache ? mainKeys0.concat(rnd() < 0.4 ? [keyOf(ri(0, 29), ri(0, 21))] : []) : null;
    o.cache = cacheKeys;
    const before = riverSnapshot(o.hx, maps[m]);
    const { ctx, rand, paths, kinds } = webCtx(sc, { ...o, massKeys });
    installMainPusher(ctx, hasCache);
    const massSet = new Set(massKeys);
    const cl = coverageCells(m, massKeys, pick([3, 5, 8, 12]));
    const land = cl.length ? pick(cl) : [];
    const argKeys = variant === 'sep' || variant === 'sepnocache' ? mainKeys0.concat(rnd() < 0.3 ? [keyOf(ri(0, 29), ri(0, 21))] : []) : null;
    const argSet = argKeys ? new Set(argKeys) : undefined;
    const soft = pick([undefined, undefined, 2, 3, 5, 1]);
    const ok = web.tryPlaceMainRiverFromCoast(ctx, land, massSet, argSet, soft);
    cases.push({
      fn: 'from_coast', sc: sceneOut(sc), mass: massOut(m, massKeys), o: paramsOut(o), variant,
      cache: cacheKeys ? E(m, cacheKeys) : null, arg: argKeys ? E(m, argKeys) : null,
      land: flatPairs(land), soft: soft ?? null, ok: ok ? 1 : 0,
      paths: paths.map(flatObjs), kinds, used: E(m, [...ctx.usedSources].sort()),
      cacheOut: ctx.mainKeysCache ? E(m, [...ctx.mainKeysCache].sort()) : null,
      argOut: argSet ? E(m, [...argSet].sort()) : null,
      d: packD(m, before, o.hx), rc: rand.count(),
    });
    bump('from_coast'); bump('from_coast_' + variant); if (ok) { bump('from_coast_ok'); bump('from_coast_ok_' + variant); }
    if (o.pangea) bump('from_coast_pangea'); if (o.large) bump('from_coast_large'); if (o.pangea && ok) bump('from_coast_pangea_ok');
    bump('from_coast_rand_calls', rand.count());
  }

  // ---- tryPlaceGridSource ---------------------------------------------------------------------------
  for (let i = 0; i < 260; i++) {
    const useBlob = i % 2 === 0;
    const m = useBlob ? blobOf(i) : rectOf(i);
    const sc = useBlob ? blobScene(m, { mains: ri(0, 4), mediums: ri(0, 3) }) : genScene(m, { mediums: ri(0, 3) });
    if (!sc) continue;
    const massKind = pick([0, 0, 1, 2]);
    const massKeys = massKind === 0 ? undefined : massOrder(m, massKind);
    const mode = pick([undefined, 'auto', 'main-only', 'medium', 'short', 'auto', 'medium', 'short', 'main-only']);
    const o = { ...ctxParams(), hx: cloneHx(sc.hx), mode, target: undefined };
    o.minLen = ri(3, 8); o.maxLen = ri(10, 36); o.acceptLen = ri(2, o.minLen); o.sourceSep = pick([0, 1, 2, 3, 5, 9]);
    const hasCache = rnd() < 0.5;
    const cacheKeys = hasCache ? [...web.collectPathHexKeysForKinds(sc.paths.map(ptsObj), sc.kinds, ['main'])] : null;
    o.cache = cacheKeys;
    const before = riverSnapshot(o.hx, maps[m]);
    const { ctx, rand, paths, kinds } = webCtx(sc, { ...o, massKeys });
    const land = landOf(m);
    if (!land.length) continue;
    const used0 = [];
    if (rnd() < 0.5) for (let k = ri(1, 4); k > 0; k--) used0.push(pick(land).k);
    for (const k of used0) ctx.usedSources.add(k);
    let s0 = pick(land);
    const sp = rnd();
    if (sp < 0.1 && used0.length) { const q = used0[0].split(',').map(Number); s0 = { q: q[0], r: q[1] }; }
    else if (sp < 0.2) s0 = pick(maps[m]);
    else if (sp < 0.25) s0 = { q: -3, r: -3 };
    const hasMedium = rnd() < 0.6;
    const hasShort = rnd() < 0.6;
    const log = [];
    ctx.pushMain = makePusher(ctx, 'main', log);
    ctx.pushTributary = makePusher(ctx, 'tributary', log);
    if (hasMedium) ctx.pushMedium = makePusher(ctx, 'medium', log);
    if (hasShort) ctx.pushShort = makePusher(ctx, 'short', log);
    const ret = web.tryPlaceGridSource(ctx, s0.q, s0.r, massKeys ? new Set(massKeys) : undefined);
    cases.push({
      fn: 'grid_src', sc: sceneOut(sc), mass: massKeys ? (massOut(m, massKeys) ?? 'all') : null, o: paramsOut(o),
      cache: cacheKeys ? E(m, cacheKeys) : null, used0: E(m, used0), s: [s0.q, s0.r], hasMedium: hasMedium ? 1 : 0, hasShort: hasShort ? 1 : 0,
      ret: ret ? 1 : 0, log, paths: paths.map(flatObjs), kinds, used: E(m, [...ctx.usedSources].sort()),
      d: packD(m, before, o.hx), rc: rand.count(),
    });
    const md = mode ?? 'undef';
    bump('grid_src'); bump('grid_src_mode_' + md); if (ret) { bump('grid_src_ok'); bump('grid_src_ok_' + md); }
    for (const l of log) bump('grid_src_push_' + l[0] + (l[4] ? '_acc' : '_rej'));
    if (log.length === 0) bump('grid_src_nopush');
    bump('grid_src_rand_calls', rand.count());
  }

  // ---- refillMainRiverCoastMouthGapsOnMap -------------------------------------------------------------
  for (let i = 0; i < 70; i++) {
    const m = blobOf(i + 1);
    const sc = blobScene(m, { mains: ri(0, 6), mediums: ri(0, 2), lenLo: 3, lenHi: 14 });
    const [w, h] = dimsOfMap(m);
    const tier = pick(['low', 'medium', 'high']);
    const params = web.resolveRiverMapParams(tier, w, h);
    const minLen = pick([undefined, undefined, ri(3, 8)]);
    const seedUsed = newSeed();
    const rr = mulberryCounted(seedUsed);
    const hx = cloneHx(sc.hx);
    const before = riverSnapshot(hx, maps[m]);
    const paths = sc.paths.map(ptsObj);
    const kinds = [...sc.kinds];
    const placed = minLen === undefined
      ? web.refillMainRiverCoastMouthGapsOnMap(hx, w, h, paths, kinds, rr, params)
      : web.refillMainRiverCoastMouthGapsOnMap(hx, w, h, paths, kinds, rr, params, minLen);
    cases.push({
      fn: 'refill', sc: sceneOut(sc), tier, params, minLen: minLen ?? null, seed: seedUsed,
      placed, paths: paths.map(flatObjs), kinds, d: packD(m, before, hx), rc: rr.count(),
    });
    bump('refill'); bump('refill_placed', placed); if (placed > 0) bump('refill_some'); else bump('refill_none');
    if (placed >= 2) bump('refill_multi');
    bump('refill_rand_calls', rr.count()); bump('refill_tier_' + tier);
  }

  // ---- refill na malych mapach: prostokaty 9x9 oraz mapy z wyspami 4-12 heksow (filtr mas >= 5) ----
  function islandsMap(w, h, sizes) {
    const landSet = new Set();
    const forbid = new Set();
    const nb = (q, r) => DIRS.map(([dq, dr]) => [q + dq, r + dr]);
    const okCell = (q, r) => q >= 1 && r >= 1 && q <= w - 2 && r <= h - 2;
    for (const sz of sizes) {
      for (let t = 0; t < 300; t++) {
        const q0 = ri(1, w - 2); const r0 = ri(1, h - 2);
        if (forbid.has(keyOf(q0, r0))) continue;
        const cells = [[q0, r0]];
        const mine = new Set([keyOf(q0, r0)]);
        for (let g = 0; g < 80 && cells.length < sz; g++) {
          const [cq, cr] = pick(cells);
          const [nq, nr] = pick(nb(cq, cr));
          const nk = keyOf(nq, nr);
          if (!okCell(nq, nr) || mine.has(nk) || forbid.has(nk)) continue;
          cells.push([nq, nr]); mine.add(nk);
        }
        if (cells.length < sz) continue;
        for (const [q, r] of cells) {
          landSet.add(keyOf(q, r));
          forbid.add(keyOf(q, r));
          for (const [aq, ar] of nb(q, r)) forbid.add(keyOf(aq, ar));
        }
        break;
      }
    }
    const hexes = [];
    for (let q = 0; q < w; q++) {
      for (let r = 0; r < h; r++) {
        const k = keyOf(q, r);
        const t = landSet.has(k) ? pick(['laka', 'laka', 'rownina', 'wzgorza']) : (rnd() < 0.7 ? 'morze' : 'plytkie_morze');
        hexes.push({ k, q, r, t, n: 'brak', z: false, rz: null });
      }
    }
    return hexes;
  }
  const smallRefill = (m, sc, minLen) => {
    const [w, h] = dimsOfMap(m);
    const tier = pick(['low', 'medium', 'high']);
    const params = web.resolveRiverMapParams(tier, w, h);
    const seedUsed = newSeed();
    const rr = mulberryCounted(seedUsed);
    const hx = cloneHx(sc.hx);
    const before = riverSnapshot(hx, maps[m]);
    const paths = sc.paths.map(ptsObj);
    const kinds = [...sc.kinds];
    const sizes = web.groupLandMassKeys(hx).map((g) => g.length);
    const placed = minLen === undefined
      ? web.refillMainRiverCoastMouthGapsOnMap(hx, w, h, paths, kinds, rr, params)
      : web.refillMainRiverCoastMouthGapsOnMap(hx, w, h, paths, kinds, rr, params, minLen);
    cases.push({
      fn: 'refill', sc: sceneOut(sc), tier, params, minLen: minLen ?? null, seed: seedUsed,
      placed, paths: paths.map(flatObjs), kinds, d: packD(m, before, hx), rc: rr.count(),
    });
    bump('refill_small'); bump('refill_small_placed', placed); if (placed > 0) bump('refill_small_some');
    for (const n of sizes) if (n >= 4 && n <= 9) bump('refill_mass_' + n);
    for (let k = 0; k < sizes.length; k++) if (sizes[k] >= 6 && sizes[k] <= 7 && placed > 0) bump('refill_small_isle_placed');
  };
  for (let i = 0; i < 60; i++) {
    const m = rectOf(i + 3);
    const sc = (i % 3 === 0 ? null : genScene(m, { mediums: 0, mainSea: 0.9, mains: ri(0, 2) })) ?? buildScene(m, [], [], undefined);
    smallRefill(m, sc, pick([undefined, 3, 4]));
  }
  for (let i = 0; i < 8; i++) {
    const sizes = [4, 5, 5, 6, 6, 7, 7, 8, 9, 12].filter(() => rnd() < 0.8);
    const wh = pick([[14, 14], [20, 16], [26, 20]]);
    const m = addMap(islandsMap(wh[0], wh[1], sizes), wh[0], wh[1]);
    const sc = buildScene(m, [], [], undefined);
    smallRefill(m, sc, pick([undefined, 3, 3, 4]));
  }
}

for (const s of SEEDS) perSeedA(s);

// ---- duze mapy: 168x120, 76x52 oraz 230x165 (large-map perf: areaScale >= 1.35) -----------------------
seedRng(SEEDS[2] ^ 0x168122);
const bigSpecs = [[168, 120, 4, 6, 3, 2], [76, 52, 6, 10, 3, 3], [230, 165, 1, 2, 1, 1]];
const bigIdxs = [];
for (const [bw, bh, nFrom, nGrid, nRefill, nTarg] of bigSpecs) {
  const m = addMap(blobMap(bw, bh, { ax: 0.78, ay: 0.78, noise: 0.25, lake: 0.01 }), bw, bh);
  bigIdxs.push(m);
  const tag = 'big' + bw;
  const massKeysAll = maps[m].filter((x) => !isWaterT(x.t)).map((x) => x.k);
  for (let i = 0; i < nTarg; i++) {
    const hx = mapObj(m);
    const ctx = {};
    web.setMassRiverTargets(hx, new Set(massKeysAll), ctx);
    const sq = ctx.massCenterSquare;
    cases.push({
      fn: 'targets', m, mass: null,
      centroid: ctx.massCentroid ? [String(ctx.massCentroid.q), String(ctx.massCentroid.r)] : null,
      square: sq ? { keys: E(m, [...sq.keys]), bbox: [sq.bbox.qMin, sq.bbox.qMax, sq.bbox.rMin, sq.bbox.rMax], centroid: [String(sq.centroid.q), String(sq.centroid.r)] } : null,
    });
    bump(tag + '_targets');
  }
  for (let i = 0; i < nFrom; i++) {
    const sc = blobScene(m, { mains: ri(0, 6), mediums: 0, lenLo: 8, lenHi: 30 });
    const o = { ...ctxParams(), hx: cloneHx(sc.hx), mode: undefined, target: undefined };
    o.large = i % 2 === 0; o.pangea = i % 3 === 0; o.minLen = ri(4, 9); o.maxLen = ri(20, 60); o.acceptLen = ri(2, o.minLen);
    const variant = pick(['alias', 'sep', 'none']);
    const hasCache = variant === 'alias' || variant === 'sep';
    const mainKeys0 = [...web.collectPathHexKeysForKinds(sc.paths.map(ptsObj), sc.kinds, ['main'])];
    o.cache = hasCache ? mainKeys0 : null;
    const before = riverSnapshot(o.hx, maps[m]);
    const { ctx, rand, paths, kinds } = webCtx(sc, { ...o, massKeys: massKeysAll });
    installMainPusher(ctx, hasCache);
    const cl = coverageCells(m, massKeysAll, 10).filter((c) => c.length > 20);
    const land = pick(cl);
    const argKeys = variant === 'sep' ? mainKeys0 : null;
    const argSet = argKeys ? new Set(argKeys) : undefined;
    const soft = pick([undefined, 3]);
    const ok = web.tryPlaceMainRiverFromCoast(ctx, land, new Set(massKeysAll), argSet, soft);
    cases.push({
      fn: 'from_coast', sc: sceneOut(sc), mass: null, o: paramsOut(o), variant,
      cache: hasCache ? E(m, mainKeys0) : null, arg: argKeys ? E(m, argKeys) : null,
      land: flatPairs(land), soft: soft ?? null, ok: ok ? 1 : 0,
      paths: paths.map(flatObjs), kinds, used: E(m, [...ctx.usedSources].sort()),
      cacheOut: ctx.mainKeysCache ? E(m, [...ctx.mainKeysCache].sort()) : null,
      argOut: argSet ? E(m, [...argSet].sort()) : null,
      d: packD(m, before, o.hx), rc: rand.count(),
    });
    bump(tag + '_from_coast'); if (ok) bump(tag + '_from_coast_ok');
  }
  for (let i = 0; i < nGrid; i++) {
    const sc = blobScene(m, { mains: ri(1, 6), mediums: ri(0, 3), lenLo: 8, lenHi: 30 });
    const mode = pick([undefined, 'medium', 'auto', 'main-only', 'short']);
    const o = { ...ctxParams(), hx: cloneHx(sc.hx), mode, target: undefined };
    o.large = i % 2 === 0; o.minLen = ri(5, 10); o.maxLen = ri(20, 60); o.acceptLen = ri(3, o.minLen); o.sourceSep = pick([2, 3, 5]);
    const cacheKeys = i % 2 ? [...web.collectPathHexKeysForKinds(sc.paths.map(ptsObj), sc.kinds, ['main'])] : null;
    o.cache = cacheKeys;
    const before = riverSnapshot(o.hx, maps[m]);
    const { ctx, rand, paths, kinds } = webCtx(sc, { ...o, massKeys: massKeysAll });
    const land = landOf(m).filter((x) => x.q > 6 && x.r > 6);
    const s0 = pick(land);
    const log = [];
    ctx.pushMain = makePusher(ctx, 'main', log);
    ctx.pushTributary = makePusher(ctx, 'tributary', log);
    ctx.pushMedium = makePusher(ctx, 'medium', log);
    ctx.pushShort = makePusher(ctx, 'short', log);
    const ret = web.tryPlaceGridSource(ctx, s0.q, s0.r, i % 3 === 0 ? undefined : new Set(massKeysAll));
    cases.push({
      fn: 'grid_src', sc: sceneOut(sc), mass: i % 3 === 0 ? null : 'all', o: paramsOut(o),
      cache: cacheKeys ? E(m, cacheKeys) : null, used0: [], s: [s0.q, s0.r], hasMedium: 1, hasShort: 1,
      ret: ret ? 1 : 0, log, paths: paths.map(flatObjs), kinds, used: E(m, [...ctx.usedSources].sort()),
      d: packD(m, before, o.hx), rc: rand.count(),
    });
    bump(tag + '_grid_src'); if (ret) bump(tag + '_grid_src_ok');
  }
  for (let i = 0; i < nRefill; i++) {
    const sc = blobScene(m, { mains: ri(0, 8), mediums: 0, lenLo: 8, lenHi: 30 });
    const tier = pick(['low', 'medium', 'high']);
    const params = web.resolveRiverMapParams(tier, bw, bh);
    const seedUsed = newSeed();
    const rr = mulberryCounted(seedUsed);
    const hx = cloneHx(sc.hx);
    const before = riverSnapshot(hx, maps[m]);
    const paths = sc.paths.map(ptsObj);
    const kinds = [...sc.kinds];
    const placed = web.refillMainRiverCoastMouthGapsOnMap(hx, bw, bh, paths, kinds, rr, params);
    cases.push({
      fn: 'refill', sc: sceneOut(sc), tier, params, minLen: null, seed: seedUsed,
      placed, paths: paths.map(flatObjs), kinds, d: packD(m, before, hx), rc: rr.count(),
    });
    bump(tag + '_refill'); bump(tag + '_refill_placed', placed); bump(tag + '_refill_rand_calls', rr.count());
  }
}

const TCODE = { morze: 0, plytkie_morze: 1, laka: 2, rownina: 3, pustynia: 4, wzgorza: 5, gory: 6, polarny: 7 };
const mapsOut = maps.map((list, mi) => ({
  w: dimsOfMap(mi)[0], h: dimsOfMap(mi)[1],
  h_: list.flatMap((h) => [h.q, h.r, TCODE[h.t]]),
  rz: list.flatMap((h, i) => (h.rz === null ? [] : [[i, h.rz.obecna ? 1 : 0, h.rz.krawedzie]])),
}));
const doc = {
  format: 'p6-m07e1-a-v1', pin: PIN, seeds: SEEDS, big: bigIdxs, terrain_codes: TCODE, stats, maps: mapsOut, scenes, cases,
};
fs.writeFileSync(outArg, JSON.stringify(doc) + '\n');
console.log(JSON.stringify({ cases: cases.length, scenes: scenes.length, stats, bytes: fs.statSync(outArg).size }));

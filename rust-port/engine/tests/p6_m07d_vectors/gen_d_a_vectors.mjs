// P6.M07D-A - generator wektorow z URUCHOMIONEGO kodu weba (pin 07d2fbd72).
//
// Uzycie (katalog tymczasowy poza repo, zakaz buildu w gra/):
//   git archive -o <DIR>/pin.tar 07d2fbd72 gra/src ; tar -x -f <DIR>/pin.tar -C <DIR>
//   node --experimental-strip-types gen_d_a_vectors.mjs <DIR>/gra/src/map/gen-helpers.ts \
//        <DIR>/gra/src/types/hex.ts <DIR>/gra/src/map/newGameMapDefaults.ts <wyjscie.json>
//
// Skrypt wyciaga DOSLOWNIE tekst funkcji/stalych z pinu (po nazwie, do domykajacej klamry na
// poziomie zerowym), uruchamia je i zapisuje wyniki. Wszystkie `out`/`d` pochodza z weba.
// Trzy ziarna (SEEDS) po 40 map (domena |q|,|r|,|q+r| <= 4) + jedna mapa 168x120 (ziarno 3).
// Format: `maps` (indeksowane przez `m`), `cases` z polem `fn`.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SEEDS = [0x6d07c001, 0x6d07c002, 0x6d07c003];
const PIN = '07d2fbd72';
const MAP_R = 4;
const N_MAPS = 40;
const BIG_W = 168;
const BIG_H = 120;

const [, , srcArg, hexArg, defArg, outArg] = process.argv;
if (!srcArg || !hexArg || !defArg || !outArg) {
  console.error('usage: node --experimental-strip-types gen_d_a_vectors.mjs <gen-helpers.ts> <types/hex.ts> <newGameMapDefaults.ts> <out.json>');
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
].map((s) => s.replace(/^function /m, 'export function '));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm07d-a-'));
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}\n');
const tsFile = path.join(tmp, 'web-d-a.ts');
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

function perSeed(seed) {
  seedRng(seed);
  const base = maps.length;
  for (let i = 0; i < 40; i++) maps.push(rectMap(i % 5 === 0 ? 0.08 : 0.02));
  const mOf = (i) => base + (i % 40);

  // pruneOrphanRiverPaths / pruneRiversNotReachingRealSea / ensureRiverOutlets
  for (let i = 0; i < 330; i++) {
    const m = mOf(i);
    const fnName = ['orphan', 'not_reach', 'ensure'][i % 3];
    const prof = fnName === 'not_reach' ? { mainSea: 0.3, mains: ri(1, 3), mainShort: true } : fnName === 'ensure' && i % 2 === 0 ? { mainShort: true, mediums: ri(1, 3), shorts: ri(0, 2) } : i % 4 === 0 ? { mainSea: 0.4 } : i % 4 === 1 ? { mediums: ri(1, 4) } : {};
    const sc = genScene(m, prof);
    if (!sc) continue;
    let kinds = sc.kinds;
    if (i % 17 === 0) kinds = kinds.slice(0, ri(0, kinds.length)); // kinds krotsze niz paths
    const hx = cloneHx(sc.hx);
    const before = riverSnapshot(hx, maps[m]);
    const paths = sc.paths.map(toObjs);
    let res;
    if (fnName === 'orphan') res = web.pruneOrphanRiverPaths(hx, paths, kinds, W, H);
    else if (fnName === 'not_reach') res = web.pruneRiversNotReachingRealSea(hx, paths, kinds, W, H);
    else res = web.ensureRiverOutlets(hx, paths, kinds, W, H);
    const so = sceneOut(sc, kinds);
    cases.push({ fn: fnName, sc: so, out: sumOut(res.paths, res.kinds), d: packD(m, before, hx) });
    bump(fnName);
    const lost = sc.paths.length - res.paths.length;
    if (lost > 0) bump(fnName + '_dropped'); else bump(fnName + '_kept_all');
    if (res.paths.length) bump(fnName + '_some_left');
    bump(fnName + '_paths_in', sc.paths.length); bump(fnName + '_paths_out', res.paths.length);
  }
  // pathReachesRealSea
  for (let i = 0; i < 120; i++) {
    const m = mOf(i);
    const sc = genScene(m, {});
    if (!sc) continue;
    const idx = ri(0, sc.paths.length - 1);
    const dims = rnd() < 0.5;
    const useGoal = rnd() < 0.4;
    const oc = useGoal ? oceanPick(m, sc.hx) : null;
    const withEmpty = rnd() < 0.1;
    const path = withEmpty ? [] : sc.paths[idx];
    const out = web.pathReachesRealSea(sc.hx, toObjs(path), dims ? W : undefined, dims ? H : undefined, oc ? oc.set : undefined);
    cases.push({ fn: 'reach_sea', sc: sceneOut(sc), p: flat(path), dims, ocean: oc ? oc.json : null, out });
    bump('reach_sea'); if (out) bump('reach_sea_true'); else bump('reach_sea_false');
  }
  // pruneInvalidShortRiverPaths
  for (let i = 0; i < 200; i++) {
    const m = mOf(i);
    const sc = genScene(m, { shorts: ri(1, 3), mediums: i % 6 === 0 ? 0 : ri(1, 3) });
    if (!sc) continue;
    const oc = oceanPick(m, sc.hx);
    const hx = cloneHx(sc.hx);
    const before = riverSnapshot(hx, maps[m]);
    const res = web.pruneInvalidShortRiverPaths(hx, sc.paths.map(toObjs), sc.kinds, W, H, oc.set);
    cases.push({ fn: 'short', sc: sceneOut(sc), ocean: oc.json, out: sumOut(res.paths, res.kinds), d: packD(m, before, hx) });
    bump('short'); const sIn = kindCount(sc.kinds, 'short'); const sOut = kindCount(res.kinds, 'short');
    bump('short_in', sIn); bump('short_kept', sOut); if (sOut < sIn) bump('short_dropped_case'); if (res.paths.length === sc.paths.length && sIn > 0) bump('short_none_dropped');
  }
  // pruneInvalidMediumRiverPaths
  for (let i = 0; i < 450; i++) {
    const m = mOf(i);
    const sc = genScene(m, { mediums: ri(1, 5), shorts: ri(0, 1), mainSea: 0.85 });
    if (!sc) continue;
    const useOcean = rnd() < 0.5;
    const oc = useOcean ? oceanPick(m, sc.hx) : null;
    let kinds = sc.kinds;
    if (i % 23 === 0) kinds = kinds.slice(0, ri(0, kinds.length));
    const hx = cloneHx(sc.hx);
    const before = riverSnapshot(hx, maps[m]);
    const paths = sc.paths.map(toObjs);
    const res = web.pruneInvalidMediumRiverPaths(hx, paths, kinds, W, H, oc ? oc.set : undefined);
    cases.push({
      fn: 'medium', sc: sceneOut(sc, kinds), ocean: oc ? oc.json : null,
      out: sumOut(res.paths, res.kinds), mut: paths.map(flatObjs), d: packD(m, before, hx),
    });
    bump('medium'); const mIn = kindCount(kinds, 'medium'); const mOut = kindCount(res.kinds, 'medium');
    bump('medium_in', mIn); bump('medium_kept', mOut); if (mOut < mIn) bump('medium_dropped_case'); if (mOut > 0) bump('medium_kept_case');
    if (paths.some((p, k) => p.length !== sc.paths[k].length)) bump('medium_trimmed_case');
    if (mOut === mIn && mIn > 0) bump('medium_all_kept_case');
  }
  // bramki: edge continuity / tributary junctions / rings / outlets / median / verify
  for (let i = 0; i < 250; i++) {
    const m = mOf(i);
    const sc = genScene(m, i % 3 === 0 ? { mainSea: 0.3, mainShort: true } : i % 3 === 2 ? { mainSea: 0.3 } : {});
    if (!sc) continue;
    const dims = rnd() < 0.5;
    const so = sc.paths.map(toObjs);
    const ec = web.checkRiverEdgeContinuity(so, sc.hx);
    const tj = web.checkTributaryJunctions(so, sc.kinds, sc.hx, dims ? W : undefined, dims ? H : undefined);
    const nr = web.checkNoRiverRings(sc.hx, so);
    const oc = web.countRiverOutletsToSea(sc.hx, so, sc.kinds, W, H);
    const vc = web.verifyRiverNetworkConnectivity(sc.hx, so, sc.kinds, W, H);
    const med = [
      web.medianRiverPathLength(so), web.medianRiverPathLength(so, sc.kinds), web.medianRiverPathLength(so, sc.kinds, true),
      web.medianRiverPathLength(so, undefined, true),
    ];
    cases.push({ fn: 'checks', sc: sceneOut(sc), dims, ec, tj, nr, oc, vc, med });
    bump('checks'); if (!ec.ok) bump('ec_fail'); else bump('ec_ok'); if (!tj.ok) bump('tj_fail'); else bump('tj_ok'); if (!nr.ok) bump('nr_fail'); else bump('nr_ok'); if (oc > 0) bump('outlets_gt0');
    if (!vc.connected) bump('vc_disc'); else bump('vc_conn'); if (med[0] > 0) bump('med_pos'); if (med[2] > 0) bump('med_mains_pos');
    // riverEdgeMarkedBoth
    for (let k = 0; k < 2; k++) {
      const a = pick(maps[m]); const adj = rnd() < 0.8;
      const [dq, dr] = pick(DIRS);
      const b = adj ? [a.q + dq, a.r + dr] : [ri(0, W - 1), ri(0, H - 1)];
      if (sc.paths.length && rnd() < 0.6) { const pp = pick(sc.paths.filter((x) => x.length >= 2).concat([[[a.q, a.r], [a.q + 1, a.r]]])); const j = ri(1, pp.length - 1); cases.push({ fn: 'edge_both', sc: sceneOut(sc), a: pp[j - 1], b: pp[j], out: web.riverEdgeMarkedBoth(sc.hx, { q: pp[j - 1][0], r: pp[j - 1][1] }, { q: pp[j][0], r: pp[j][1] }) }); bump('edge_both'); continue; }
      const out = web.riverEdgeMarkedBoth(sc.hx, { q: a.q, r: a.r }, { q: b[0], r: b[1] });
      cases.push({ fn: 'edge_both', sc: sceneOut(sc), a: [a.q, a.r], b, out }); bump('edge_both'); if (out) bump('edge_both_true');
    }
  }
  // pokrycie komorek: czyste funkcje
  for (let i = 0; i < 160; i++) {
    const n = ri(0, 40);
    const keys = new Set();
    for (let k = 0; k < n; k++) keys.add(keyOf(ri(-12, 30), ri(-12, 30)));
    const cs = [1, 2, 3, 4, 5, 7, 10, 15][i % 8];
    const cells = web.landHexesByCoverageCell(keys, cs);
    const out = [...cells.entries()];
    cases.push({ fn: 'cells', keys: [...keys], cs, out });
    bump('cells'); bump('cells_n', out.length);
    for (const [, land] of out.slice(0, 3)) {
      const stride = [1, 2, 3, 0, 4][i % 5];
      cases.push({ fn: 'sparse', land, cs, stride, out: web.isSparseMainCoverageCell(land.map(([q, r]) => [q, r]), cs, stride) });
      bump('sparse'); if (stride === 1) bump('sparse_default');
    }
    cases.push({ fn: 'sparse', land: [], cs, stride: 1, out: web.isSparseMainCoverageCell([], cs) });
  }
  for (let i = 0; i < 100; i++) {
    const m = mOf(i);
    const sc = genScene(m, {});
    if (!sc) continue;
    const land = [];
    for (let k = ri(0, 6); k > 0; k--) land.push([ri(-1, W), ri(-1, H)]);
    if (rnd() < 0.4 && sc.paths[0]) land.push(pick(sc.paths[0]));
    cases.push({ fn: 'cell_has', sc: sceneOut(sc), land, out: web.cellHasRiverHex(land, sc.hx) });
    bump('cell_has'); if (land.length && cases[cases.length - 1].out) bump('cell_has_true');
  }
}

for (const s of SEEDS) perSeed(s);

// ---- czyste: rozmiary komorek -----------------------------------------------------------------
for (const tier of ['low', 'medium', 'high']) {
  cases.push({ fn: 'cell_size', tier, dims: null, cov: web.riverCoverageCellSize(tier), trib: web.riverTributaryCellSize(tier) });
  bump('cell_size');
  for (const [w, h] of [[168, 120], [9, 9], [240, 168], [60, 40], [30, 20], [100, 80], [320, 200], [12, 300]]) {
    cases.push({ fn: 'cell_size', tier, dims: [w, h], cov: web.riverCoverageCellSize(tier, w, h), trib: web.riverTributaryCellSize(tier, w, h) });
    bump('cell_size');
  }
}
cases.push({ fn: 'consts', short: web.SHORT_RIVER_MAX_DIST_FROM_MEDIUM, stride: web.MAIN_RIVER_GRID_STRIDE });

// ---- duza mapa 168x120 ------------------------------------------------------------------------
seedRng(SEEDS[2] ^ 0x168121);
const bigIdx = maps.length;
const big = (() => {
  const hexes = [];
  for (let r = 0; r < BIG_H; r++) {
    for (let q = 0; q < BIG_W; q++) {
      const edge = q < 8 || r < 6 || q >= BIG_W - 8 || r >= BIG_H - 6;
      let t;
      if (edge) t = rnd() < 0.5 ? 'morze' : 'plytkie_morze';
      else t = rnd() < 0.04 ? pick(['morze', 'plytkie_morze']) : pick(['laka', 'laka', 'laka', 'rownina', 'rownina', 'pustynia', 'wzgorza', 'gory']);
      hexes.push({ k: keyOf(q, r), q, r, t, n: 'brak', z: false, rz: riverField(0.002, 2) });
    }
  }
  return hexes;
})();
maps.push(big);
const bigDom = (q, r) => q >= 8 && q < BIG_W - 8 && r >= 6 && r < BIG_H - 6;
const bigLandIn = big.filter((h) => !isWaterT(h.t) && h.q > 20 && h.q < 148 && h.r > 15 && h.r < 105);
function bigWalk(start, dirI, len, wobble) {
  const p = [start]; let d = dirI;
  for (let k = 0; k < len; k++) {
    if (rnd() < wobble) d = (d + (rnd() < 0.5 ? 1 : 5)) % 6;
    const [cq, cr] = p[p.length - 1];
    const nq = cq + DIRS[d][0]; const nr = cr + DIRS[d][1];
    if (nq < 0 || nr < 0 || nq >= BIG_W || nr >= BIG_H) break;
    p.push([nq, nr]);
  }
  return p;
}
function bigScene() {
  const hx = hexesObj(big);
  const base = riverSnapshot(hx, big);
  const paths = []; const kinds = [];
  for (let i = 0; i < 2; i++) {
    const s0 = pick(bigLandIn);
    paths.push(bigWalk([s0.q, s0.r], ri(0, 5), ri(30, 60), 0.1)); kinds.push('main');
  }
  for (let i = 0; i < 4; i++) {
    const a = pick(paths[ri(0, 1)]);
    paths.push(bigWalk(a, ri(0, 5), ri(6, 14), 0.1)); kinds.push(i % 3 === 2 ? 'short' : 'medium');
  }
  for (const p of paths) web.markRiverPath(hx, toObjs(p));
  return { m: bigIdx, hx, paths, kinds, mk: diffSnapshot(base, riverSnapshot(hx, big)) };
}
const bigOcean = web.oceanConnectedWaterKeys(hexesObj(big), BIG_W, BIG_H);
for (let i = 0; i < 24; i++) {
  const sc = bigScene();
  const fnName = ['orphan', 'medium', 'ensure', 'checks'][i % 4];
  const hx = cloneHx(sc.hx);
  const before = riverSnapshot(hx, big);
  const paths = sc.paths.map(toObjs);
  const so = sceneOut(sc);
  if (fnName === 'checks') {
    const ec = web.checkRiverEdgeContinuity(paths, hx);
    const tj = web.checkTributaryJunctions(paths, sc.kinds, hx, BIG_W, BIG_H);
    const nr = web.checkNoRiverRings(hx, paths);
    const oc = web.countRiverOutletsToSea(hx, paths, sc.kinds, BIG_W, BIG_H);
    const vc = web.verifyRiverNetworkConnectivity(hx, paths, sc.kinds, BIG_W, BIG_H);
    const med = [web.medianRiverPathLength(paths), web.medianRiverPathLength(paths, sc.kinds), web.medianRiverPathLength(paths, sc.kinds, true), web.medianRiverPathLength(paths, undefined, true)];
    cases.push({ fn: 'checks', sc: so, dims: true, ec, tj, nr, oc, vc, med });
    bump('big_checks');
    continue;
  }
  let res; let mut = null;
  if (fnName === 'orphan') res = web.pruneOrphanRiverPaths(hx, paths, sc.kinds, BIG_W, BIG_H);
  else if (fnName === 'ensure') res = web.ensureRiverOutlets(hx, paths, sc.kinds, BIG_W, BIG_H);
  else { res = web.pruneInvalidMediumRiverPaths(hx, paths, sc.kinds, BIG_W, BIG_H, i % 8 === 1 ? bigOcean : undefined); mut = paths.map(flatObjs); }
  const c = { fn: fnName, sc: so, out: sumOut(res.paths, res.kinds), d: packDiff(bigIdx, diffSnapshot(before, riverSnapshot(hx, big))) };
  if (fnName === 'medium') { c.ocean = i % 8 === 1 ? 'conn' : null; c.mut = mut; }
  cases.push(c);
  bump('big_' + fnName); bump('big_' + fnName + '_out', res.paths.length);
}
for (let i = 0; i < 12; i++) {
  const sc = bigScene();
  const hx = cloneHx(sc.hx);
  const before = riverSnapshot(hx, big);
  const res = web.pruneInvalidShortRiverPaths(hx, sc.paths.map(toObjs), sc.kinds, BIG_W, BIG_H, bigOcean);
  cases.push({ fn: 'short', sc: sceneOut(sc), ocean: 'conn', out: sumOut(res.paths, res.kinds), d: packDiff(bigIdx, diffSnapshot(before, riverSnapshot(hx, big))) });
  bump('big_short');
}
{ // duze komorki pokrycia
  const keys = big.filter((h) => !isWaterT(h.t)).map((h) => h.k);
  for (const cs of [5, 10, 15]) {
    const out = [...web.landHexesByCoverageCell(new Set(keys), cs).entries()];
    cases.push({ fn: 'cells', keys, cs, out }); bump('big_cells');
  }
}

const TCODE = { morze: 0, plytkie_morze: 1, laka: 2, rownina: 3, pustynia: 4, wzgorza: 5, gory: 6, polarny: 7 };
const mapsOut = maps.map((list) => ({
  h: list.flatMap((h) => [h.q, h.r, TCODE[h.t]]),
  rz: list.flatMap((h, i) => (h.rz === null ? [] : [[i, h.rz.obecna ? 1 : 0, h.rz.krawedzie]])),
}));
const doc = {
  format: 'p6-m07d-a-v1', pin: PIN, seeds: SEEDS, rect: { w: W, h: H }, big: { index: bigIdx, w: BIG_W, h: BIG_H },
  terrain_codes: TCODE, stats, maps: mapsOut, scenes, cases,
};
fs.writeFileSync(outArg, JSON.stringify(doc) + '\n');
console.log(JSON.stringify({ cases: cases.length, scenes: scenes.length, stats, bytes: fs.statSync(outArg).size }));

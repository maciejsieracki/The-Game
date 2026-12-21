// P6.M07C-B - generator wektorow z URUCHOMIONEGO kodu weba (pin 07d2fbd72).
//
// Uzycie (katalog tymczasowy poza repo, zakaz buildu w gra/):
//   git archive -o <DIR>/pin.tar 07d2fbd72 gra/src ; tar -x -f <DIR>/pin.tar -C <DIR>
//   node --experimental-strip-types gen_c_b_vectors.mjs <DIR>/gra/src/map/gen-helpers.ts \
//        <DIR>/gra/src/types/hex.ts <wyjscie.json>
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

const [, , srcArg, hexArg, outArg] = process.argv;
if (!srcArg || !hexArg || !outArg) {
  console.error('usage: node --experimental-strip-types gen_c_b_vectors.mjs <gen-helpers.ts> <types/hex.ts> <out.json>');
  process.exit(2);
}

const lines = fs.readFileSync(srcArg, 'utf8').split('\n');
const hexSrc = fs.readFileSync(hexArg, 'utf8');

function extract(prefix, kind) {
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

const enumStart = hexSrc.indexOf('export enum TerenBazowy {');
if (enumStart < 0) throw new Error('brak enum TerenBazowy w pinie');
const enumBody = hexSrc.slice(enumStart, hexSrc.indexOf('}', enumStart));
const tbEntries = {};
for (const m of enumBody.matchAll(/(\w+)\s*=\s*'([^']+)'/g)) tbEntries[m[1]] = m[2];
const tbStub = `const TerenBazowy = ${JSON.stringify(tbEntries)};`;

const parts = [
  'export type RiverCoord = { q: number; r: number };',
  'export type RiverPathKind = "main" | "medium" | "short" | "tributary";',
  'export type Hex = any; type ContinentCenterSquare = any; type GridSourcePlaceCtx = any; type MediumTributaryGrowOpts = any;',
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
  extract('export function mediumTributaryMinNetLen', 'fn'),
  extract('export function mediumTributarySpacingHex', 'fn'),
].map((s) => s.replace(/^function /m, 'export function '));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm07c-b-'));
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}\n');
const tsFile = path.join(tmp, 'web-c-b.ts');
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

const rj = (log) => log; // log rand (pelna precyzja)
function perSeed(seed) {
  seedRng(seed);
  const base = maps.length;
  for (let i = 0; i < 40; i++) maps.push(rectMap(i % 5 === 0 ? 0.1 : 0.03));
  const mOf = (i) => base + (i % 40);

  // networkDownstreamNeighbor
  for (let i = 0; i < 200; i++) {
    const m = mOf(i);
    const sc = makeScene(m, ri(1, 3), 4, 10);
    const jp = pick(sc.paths.flat().length ? sc.paths.flat() : [[4, 4]]);
    const approach = rnd() < 0.2 ? null : (() => { const [dq, dr] = pick(DIRS); return { q: jp[0] + dq, r: jp[1] + dr }; })();
    const usePaths = rnd() < 0.7;
    const out = web.networkDownstreamNeighbor(sc.hx, { q: jp[0], r: jp[1] }, approach ?? undefined, usePaths ? sceneObjs(sc) : undefined);
    cases.push({ fn: 'ndn', sc: sceneOut(sc), j: jp, ap: approach ? [approach.q, approach.r] : null, up: usePaths, out: out ? [out.q, out.r] : null });
    bump('ndn'); if (out) bump('ndn_some');
  }
  // finalizeTributaryPath / finalizeShortPath / finalizeMediumPath
  for (let i = 0; i < 340; i++) {
    const m = mOf(i);
    const sc = makeScene(m, ri(1, 3), 5, 12);
    const oc = oceanPick(m, sc.hx);
    const flavor = i % 5;
    let p;
    if (flavor >= 2 && sc.paths[0].length) {
      const mp = sc.paths[0];
      const s0 = mp[ri(0, mp.length - 1)];
      p = randomPath(ri(4, 12), 'walk', inRect, s0);
      if (flavor === 4 && rnd() < 0.6) { const tp = sc.paths[ri(0, sc.paths.length - 1)]; if (tp.length) p.push(pick(tp)); }
    } else {
      const s0 = randLand(m);
      p = randomPath(ri(2, 12), ['walk', 'walk', 'loop'][i % 3], inRect, [s0.q, s0.r]);
      if (flavor === 0 && rnd() < 0.7) { const tp = sc.paths[ri(0, sc.paths.length - 1)]; if (tp.length) p.push(pick(tp)); }
    }
    const o = toObjs(p);
    const common = { sc: sceneOut(sc), p: flat(p), ocean: oc.json };
    const t1 = web.finalizeTributaryPath(sc.hx, o, sceneObjs(sc), sc.kinds, W, H, oc.set);
    cases.push({ fn: 'fin_trib', ...common, out: t1 === null ? null : flatObjs(t1) });
    const t2 = web.finalizeShortPath(sc.hx, o, sceneObjs(sc), sc.kinds, W, H, oc.set);
    cases.push({ fn: 'fin_short', ...common, out: t2 === null ? null : flatObjs(t2) });
    const t3 = web.finalizeMediumPath(sc.hx, o, sceneObjs(sc), sc.kinds, W, H, oc.set);
    cases.push({ fn: 'fin_medium', ...common, out: t3 === null ? null : flatObjs(t3) });
    bump('fin_trib'); bump('fin_short'); bump('fin_medium');
    if (t1) bump('fin_trib_some'); if (t2) bump('fin_short_some'); if (t3) bump('fin_medium_some');
  }
  // buildOceanReachableRiverHexKeys, collectPathHexKeysForKinds, collectRiverPathHexKeys, route targets
  for (let i = 0; i < 200; i++) {
    const m = mOf(i);
    const sc = makeScene(m, ri(1, 4), 4, 12);
    const hasOcean = rnd() < 0.6;
    const oc = oceanPick(m, sc.hx);
    const so = sceneObjs(sc);
    let kinds = sc.kinds;
    if (rnd() < 0.25) kinds = kinds.slice(0, ri(0, kinds.length));
    const reached = web.buildOceanReachableRiverHexKeys(sc.hx, so, kinds, W, H, hasOcean ? oc.set : undefined);
    const allowSets = [['main'], ['medium'], ['main', 'medium'], ['short', 'tributary'], ['main', 'medium', 'short', 'tributary']];
    const allowed = allowSets[i % allowSets.length];
    cases.push({
      fn: 'reach', sc: sceneOut(sc, kinds), hasOcean, ocean: oc.json, out: sortedArr(reached),
      allowed, ckeys: sortedArr(web.collectPathHexKeysForKinds(so, kinds, allowed)),
      pkeys: sortedArr(web.collectRiverPathHexKeys(so)), rhex: sortedArr(web.collectRiverHexKeys(sc.hx)),
    });
    bump('reach'); if (reached.size) bump('reach_some');
    const rt = web.buildMediumRouteTargetKeys(sc.hx, so, sc.kinds, W, H, oc.set);
    cases.push({ fn: 'route', sc: sceneOut(sc), ocean: oc.json, out: sortedArr(rt) });
    bump('route');
  }
  // mediumPathEndHasRiverJunction + mediumEndsOrphanOnFlatLand
  for (let i = 0; i < 340; i++) {
    const m = mOf(i);
    const sc = makeScene(m, ri(1, 4), 3, 10);
    const so = sceneObjs(sc);
    const hp = hexToPathsOf(so);
    const e = rnd() < 0.7 ? pick(sc.paths.flat()) : [ri(0, W - 1), ri(0, H - 1)];
    const pathIndex = ri(0, sc.paths.length);
    const end = { q: e[0], r: e[1] };
    const other = web.collectRiverPathHexKeys(so);
    if (rnd() < 0.3) other.add(keyOf(ri(0, W - 1), ri(0, H - 1)));
    const sep = ri(2, 4);
    const jn = web.mediumPathEndHasRiverJunction(end, pathIndex, hp, sc.hx);
    const orph = web.mediumEndsOrphanOnFlatLand(sc.hx, end, pathIndex, hp, other, sep);
    cases.push({ fn: 'junction', sc: sceneOut(sc), e, pi: pathIndex, sep, extra: [...other].filter((k) => !so.some((pp) => pp.some((x) => keyOf(x.q, x.r) === k))), j: jn, orphan: orph });
    bump('junction'); if (jn) bump('junction_true'); if (orph) bump('orphan_true'); else bump('orphan_false');
  }
  // collectMediumTributaryGrowCandidates + growMediumTributaryFromMain
  for (let i = 0; i < 400; i++) {
    const m = mOf(i);
    const sc = makeScene(m, ri(2, 4), 6, 14);
    const so = sceneObjs(sc);
    const mainKeys = web.collectPathHexKeysForKinds(so, sc.kinds, ['main']);
    const block = web.collectRiverPathHexKeys(so);
    const parentKeys = new Set(sc.paths[0].map(([q, r]) => keyOf(q, r)));
    const sepBlock = new Set([...block].filter((k) => !parentKeys.has(k)));
    const sepIdxOn = rnd() < 0.5;
    const sepIndex = sepIdxOn ? web.RiverHexSpatialIndex.fromKeys(block) : null;
    const sqSize = rnd() < 0.4 ? ri(2, 5) : null;
    const square = sqSize === null ? null : web.continentCenterSquare(sc.hx, maps[m].map((h) => h.k), sqSize);
    const centroid = rnd() < 0.5 ? null : { q: ri(0, 16) / 2, r: ri(0, 16) / 2 };
    const minNet = ri(2, 5);
    const sep = ri(1, 3);
    const s0 = pick(sc.paths[0]);
    const startKey = keyOf(s0[0], s0[1]);
    const pdir = pick(DIRS);
    const wp = randomPath(ri(0, 6), 'walk', inRect, s0);
    const cur = wp[wp.length - 1];
    const rl = logRand();
    const candOut = web.collectMediumTributaryGrowCandidates({
      hexes: sc.hx, path: toObjs(wp), cur: { q: cur[0], r: cur[1] }, startKey, preferredDir: pdir,
      blockRiverKeys: block, sepBlockKeys: sepBlock, sepIndex: sepIndex ?? undefined, minPathSep: sep,
      mainKeys, minNetLen: minNet, landCentroid: centroid, landCenterSquare: square, rand: rl.f,
    });
    cases.push({
      fn: 'grow_cands', sc: sceneOut(sc), sepIdx: sepIdxOn, sq: sqSize, c: centroid ? [centroid.q, centroid.r] : null,
      minNet, sep, pdir, wp: flat(wp), rl: rl.log, out: candOut.map((c) => [c.q, c.r, String(c.score), c.junction]), // wynik jako tekst: serde_json bez float_roundtrip myli sie o 1 ulp
    });
    bump('grow_cands'); bump('grow_cands_items', candOut.length); bump('grow_cands_junction', candOut.filter((c) => c.junction).length);

    const flow = web.localMainFlowDirAt(toObjs(sc.paths[0]), ri(0, sc.paths[0].length - 1));
    const perps = flow ? web.perpendicularHexDirections(flow) : [];
    const dir = perps.length ? pick(perps) : pdir;
    const maxLen = ri(5, 16);
    const useSea = rnd() < 0.8;
    const sd = useSea ? web.buildSeaDistanceField(sc.hx) : undefined;
    const parentOn = rnd() < 0.7;
    const rl2 = logRand();
    const grown = web.growMediumTributaryFromMain(
      sc.hx, s0[0], s0[1], dir, maxLen, block, sep, rl2.f, mainKeys, sd, minNet, square,
      parentOn ? parentKeys : undefined, sepIndex,
    );
    cases.push({
      fn: 'grow', sc: sceneOut(sc), parentOn, sepIdx: sepIdxOn, sq: sqSize, minNet, sep, s: s0, dir, maxLen, sea: useSea,
      rl: rl2.log, out: flatObjs(grown),
    });
    bump('grow'); if (grown.length >= 3) bump('grow_ge3'); if (grown.length >= 2 && block.has(keyOf(grown[grown.length - 1].q, grown[grown.length - 1].r)) && !mainKeys.has(keyOf(grown[grown.length - 1].q, grown[grown.length - 1].r))) bump('grow_junction_end'); if (grown.length >= 2 && block.has(keyOf(grown[grown.length - 1].q, grown[grown.length - 1].r)) && web.mediumTributaryNetHexCount(grown, mainKeys) === minNet) bump('grow_junction_net_eq'); if (web.mediumTributaryNetHexCount(grown, mainKeys) >= minNet) bump('grow_net_ok');
  }
  // a* / traceMediumRiver / traceTributary / findTributarySource
  for (let i = 0; i < 200; i++) {
    const m = mOf(i);
    const sc = makeScene(m, ri(1, 3), 5, 12);
    const so = sceneObjs(sc);
    const s0 = randLand(m);
    const tp = pick(sc.paths.flat());
    const maxLen = ri(4, 16);
    const srcKey = keyOf(s0.q, s0.r);
    const relief = rnd() < 0.2;
    const a = web.aStarRiverToTarget(sc.hx, s0.q, s0.r, tp[0], tp[1], maxLen, srcKey, relief);
    cases.push({ fn: 'astar', sc: sceneOut(sc), s: [s0.q, s0.r], t: tp, maxLen, relief, out: flatObjs(a) });
    bump('astar'); if (a.length >= 3) bump('astar_ge3');
    const sd = web.buildSeaDistanceField(sc.hx);
    const rl = logRand();
    const minLenM = ri(3, 6);
    const tm = web.traceMediumRiver(sc.hx, s0.q, s0.r, tp[0], tp[1], maxLen, sd, rl.f, minLenM);
    cases.push({ fn: 'trace_medium', sc: sceneOut(sc), s: [s0.q, s0.r], t: tp, maxLen, minLen: minLenM, rl: rl.log, out: flatObjs(tm) });
    bump('trace_medium'); if (tm.length) bump('trace_medium_some');
    const rl2 = logRand();
    const tt = web.traceTributary(sc.hx, s0.q, s0.r, tp[0], tp[1], maxLen, sd, rl2.f);
    cases.push({ fn: 'trace_trib', sc: sceneOut(sc), s: [s0.q, s0.r], t: tp, maxLen, rl: rl2.log, out: flatObjs(tt) });
    bump('trace_trib'); if (tt.length) bump('trace_trib_some');
    const used = new Set();
    for (let k = ri(0, 4); k > 0; k--) used.add(keyOf(ri(0, W - 1), ri(0, H - 1)));
    const mp = sc.paths[0];
    const mainKeys = new Set(mp.map(([q, r]) => keyOf(q, r)));
    const j = pick(mp);
    const rl3 = logRand();
    const lo = [3, 3, 2, 1][i % 4];
    const hi = [8, 6, 5, 4][i % 4];
    const fs = web.findTributarySource(sc.hx, { q: j[0], r: j[1] }, mainKeys, used, rl3.f, lo, hi);
    cases.push({ fn: 'find_src', sc: sceneOut(sc), j, used: sortedArr(used), lo, hi, rl: rl3.log, out: fs });
    bump('find_src'); if (fs) bump('find_src_some');
  }
  // generateMediumTributariesFromMainRivers (pushMedium = finalizeMediumPath + mark)
  for (let i = 0; i < 140; i++) {
    const m = mOf(i);
    const sc = makeScene(m, 1, 12, 22);
    const hx = sc.hx;
    const paths = sceneObjs(sc);
    const kinds = [...sc.kinds];
    const ocean = web.oceanConnectedWaterKeys(hx, W, H);
    const before = riverSnapshot(hx, maps[m]);
    const massAll = rnd() < 0.7;
    const mass = new Set(massAll ? maps[m].filter((h) => !isWaterT(h.t)).map((h) => h.k) : sc.paths[0].filter(() => rnd() < 0.8).map(([q, r]) => keyOf(q, r)));
    const sqSize = rnd() < 0.5 ? ri(2, 5) : null;
    const square = sqSize === null ? null : web.continentCenterSquare(hx, maps[m].map((h) => h.k), sqSize);
    const cacheOn = rnd() < 0.4;
    const usedOn = rnd() < 0.3;
    const usedInit = usedOn ? [keyOf(ri(0, W - 1), ri(0, H - 1))] : null;
    const sd = web.buildSeaDistanceField(hx);
    const rl = logRand();
    const pushes = [];
    const ctx = {
      hexes: hx, width: W, height: H, riverPaths: paths, riverKinds: kinds, seaDist: sd, rand: rl.f,
      largeMapPerf: rnd() < 0.2, massCenterSquare: square,
      mainKeysCache: cacheOn ? web.collectPathHexKeysForKinds(paths, kinds, ['main']) : undefined,
      usedMediumSpawnKeys: usedOn ? new Set(usedInit) : undefined,
      pushMedium: (path, sq, sr) => {
        const fin = web.finalizeMediumPath(hx, path, paths, kinds, W, H, ocean);
        pushes.push([sq, sr, fin ? 1 : 0]);
        if (!fin) return false;
        paths.push(fin); kinds.push('medium');
        web.markRiverPath(hx, fin);
        return true;
      },
    };
    const maxLen = ri(6, 14);
    const sep = ri(2, 3);
    const placed = web.generateMediumTributariesFromMainRivers(ctx, mass, maxLen, sep);
    cases.push({
      fn: 'gen_medium', sc: sceneOut(sc), mass: sortedArr(mass), sq: sqSize, cache: cacheOn, usedInit,
      large: ctx.largeMapPerf, maxLen, sep, rl: rl.log, pushes, placed,
      outPaths: paths.map(flatObjs), outKinds: kinds, d: packDiff(m, diffSnapshot(before, riverSnapshot(hx, maps[m]))),
      used: sortedArr(ctx.usedMediumSpawnKeys),
    });
    bump('gen_medium'); bump('gen_medium_placed', placed); bump('gen_medium_pushes', pushes.length);
  }
  for (let i = 0; i < 170; i++) {
    const m = mOf(i);
    const sc = makeScene(m, ri(1, 3), 9, 22);
    const hx = sc.hx;
    const paths = sceneObjs(sc);
    const kinds = [...sc.kinds];
    const oc = oceanPick(m, hx);
    const before = riverSnapshot(hx, maps[m]);
    const used = new Set();
    for (let k = ri(0, 3); k > 0; k--) used.add(keyOf(ri(0, W - 1), ri(0, H - 1)));
    const usedInit = sortedArr(used);
    const sd = web.buildSeaDistanceField(hx);
    const rl = logRand();
    const maxLen = ri(6, 20);
    const minSep = [3, 4, 5, 2.5, 6][i % 5];
    const scale = [1, 1, 0.5, 2, 1.5][i % 5];
    const rmin = [3, 3, 2, 3, 1][i % 5];
    const rmax = [8, 8, 6, 5, 4][i % 5];
    web.addTributariesForMainRiver(hx, paths[0], sd, rl.f, maxLen, paths, kinds, used, minSep, W, H, oc.set, scale, rmin, rmax);
    cases.push({
      fn: 'add_trib', sc: sceneOut(sc), ocean: oc.json, usedInit, maxLen, minSep, scale, rmin, rmax, rl: rl.log,
      outPaths: paths.map(flatObjs), outKinds: kinds, d: packDiff(m, diffSnapshot(before, riverSnapshot(hx, maps[m]))), used: sortedArr(used),
    });
    bump('add_trib'); bump('add_trib_new', paths.length - sc.paths.length);
  }
  // strip / clear
  for (let i = 0; i < 50; i++) {
    const m = mOf(i);
    const sc = makeScene(m, ri(0, 2), 3, 8);
    const hx = sc.hx;
    for (const h of maps[m]) if (h.t === 'morze' && rnd() < 0.3) hx[h.k].rzeka = { obecna: rnd() < 0.8, krawedzie: [ri(0, 5)] };
    const full = riverSnapshot(hx, maps[m]);
    const dFull = diffSnapshot(riverSnapshot(mapObj(m), maps[m]), full);
    const n = web.stripRiverMarksFromOpenSea(hx);
    const afterStrip = riverSnapshot(hx, maps[m]);
    cases.push({ fn: 'strip', m, st: packDiff(m, dFull), n, d: packDiff(m, diffSnapshot(full, afterStrip)) });
    web.clearRiverMarks(hx);
    cases.push({ fn: 'clear', m, st: packDiff(m, dFull), d: packDiff(m, diffSnapshot(full, riverSnapshot(hx, maps[m]))) });
    bump('strip'); bump('clear'); bump('strip_n', n);
  }
  for (let i = 0; i < 120; i++) {
    const len = ri(0, 70);
    const sc = [1, 0.5, 1.5, 2, 0.7, 1.2, 0.3, 0.25, 0.75, 3][i % 10];
    cases.push({ fn: 'trib_count', len, scale: sc, out: web.tributaryCountForLength(len, sc) });
    bump('trib_count');
  }
  for (let i = 0; i < 120; i++) {
    const used = new Set();
    for (let k = ri(0, 6); k > 0; k--) used.add(keyOf(ri(-3, 12), ri(-3, 12)));
    const q = ri(-3, 12); const r = ri(-3, 12); const sep = [0, 1, 2, 2.5, 3, 4, -1][i % 7];
    cases.push({ fn: 'too_close', used: sortedArr(used), q, r, sep, out: web.isTooCloseToRiverSource(q, r, used, sep) });
    bump('too_close');
  }
}

for (const s of SEEDS) perSeed(s);

// ---- duza mapa 168x120 (ziarno 3) ---------------------------------------------------------
seedRng(SEEDS[2] ^ 0x168120);
const bigIdx = maps.length;
const big = (() => {
  const hexes = [];
  for (let r = 0; r < BIG_H; r++) {
    for (let q = 0; q < BIG_W; q++) {
      const edge = q < 8 || r < 6 || q >= BIG_W - 8 || r >= BIG_H - 6;
      let t;
      if (edge) t = rnd() < 0.5 ? 'morze' : 'plytkie_morze';
      else t = rnd() < 0.06 ? pick(['morze', 'plytkie_morze']) : pick(['laka', 'laka', 'laka', 'rownina', 'rownina', 'pustynia', 'wzgorza', 'gory']);
      hexes.push({ k: keyOf(q, r), q, r, t, n: 'brak', z: false, rz: riverField(0.004, 2) });
    }
  }
  return hexes;
})();
maps.push(big);
const bigDom = (q, r) => q >= 0 && q < BIG_W && r >= 0 && r < BIG_H;
const bigHx0 = hexesObj(big);
const bigOceanSet = web.oceanConnectedWaterKeys(bigHx0, BIG_W, BIG_H);
const bigSea = web.buildSeaDistanceField(bigHx0);
const bigLand = big.filter((h) => !isWaterT(h.t));
function bigScene(nPaths, lo, hi) {
  const hx = hexesObj(big);
  const base = riverSnapshot(hx, big);
  const paths = []; const kinds = [];
  for (let i = 0; i < nPaths; i++) {
    const s = pick(bigLand.filter((h) => h.q > 20 && h.q < 148 && h.r > 15 && h.r < 105));
    const p = randomPath(ri(lo, hi), 'walk', bigDom, [s.q, s.r]);
    web.markRiverPath(hx, toObjs(p));
    paths.push(p); kinds.push(i === 0 ? 'main' : 'medium');
  }
  return { m: bigIdx, hx, paths, kinds, mk: diffSnapshot(base, riverSnapshot(hx, big)) };
}
const bigSq = web.continentCenterSquare(hexesObj(big), big.map((h) => h.k), 5);
for (let i = 0; i < 12; i++) {
  const sc = bigScene(2, 40, 70);
  const so = sc.paths.map(toObjs);
  const hx = sc.hx;
  const before = riverSnapshot(hx, big);
  const paths = so.map((x) => [...x]);
  const kinds = [...sc.kinds]; kinds[1] = 'main';
  sc.kinds = [...kinds];
  const rl = logRand();
  const mass = new Set(sc.paths.flat().map(([q, r]) => keyOf(q, r)));
  const pushes = [];
  const ctx = {
    hexes: hx, width: BIG_W, height: BIG_H, riverPaths: paths, riverKinds: kinds, seaDist: bigSea, rand: rl.f,
    largeMapPerf: i % 2 === 0, massCenterSquare: i % 3 === 0 ? bigSq : null,
    pushMedium: (path, sq, sr) => {
      const fin = web.finalizeMediumPath(hx, path, paths, kinds, BIG_W, BIG_H, bigOceanSet);
      pushes.push([sq, sr, fin ? 1 : 0]);
      if (!fin) return false;
      paths.push(fin); kinds.push('medium'); web.markRiverPath(hx, fin);
      return true;
    },
  };
  const placed = web.generateMediumTributariesFromMainRivers(ctx, mass, 14, 3);
  cases.push({
    fn: 'gen_medium', sc: sceneOut(sc), mass: sortedArr(mass), sq: i % 3 === 0 ? 5 : null,
    cache: false, usedInit: null, large: i % 2 === 0, maxLen: 14, sep: 3, rl: rl.log, pushes, placed,
    outPaths: paths.map(flatObjs), outKinds: kinds, d: packDiff(bigIdx, diffSnapshot(before, riverSnapshot(hx, big))), used: sortedArr(ctx.usedMediumSpawnKeys),
  });
  bump('gen_medium_big'); bump('gen_medium_big_placed', placed);
}
for (let i = 0; i < 12; i++) {
  const sc = bigScene(1, 30, 90);
  const hx = sc.hx;
  const paths = sc.paths.map(toObjs); const kinds = [...sc.kinds];
  const before = riverSnapshot(hx, big);
  const used = new Set();
  const rl = logRand();
  web.addTributariesForMainRiver(hx, paths[0], bigSea, rl.f, 30, paths, kinds, used, 4, BIG_W, BIG_H, bigOceanSet, 1, 3, 8);
  cases.push({
    fn: 'add_trib', sc: sceneOut(sc), ocean: 'conn', usedInit: [], maxLen: 30, minSep: 4, scale: 1, rmin: 3, rmax: 8, rl: rl.log,
    outPaths: paths.map(flatObjs), outKinds: kinds, d: packDiff(bigIdx, diffSnapshot(before, riverSnapshot(hx, big))), used: sortedArr(used),
  });
  bump('add_trib_big'); bump('add_trib_big_new', paths.length - 1);
}
for (let i = 0; i < 30; i++) {
  const sc = bigScene(2, 20, 50);
  const so = sc.paths.map(toObjs);
  const s0 = pick(bigLand);
  const tp = pick(sc.paths[0]);
  const rl = logRand();
  const tt = web.traceTributary(sc.hx, s0.q, s0.r, tp[0], tp[1], 40, bigSea, rl.f);
  cases.push({ fn: 'trace_trib', sc: sceneOut(sc), s: [s0.q, s0.r], t: tp, maxLen: 40, rl: rl.log, out: flatObjs(tt) });
  bump('trace_trib_big');
  const a = web.aStarRiverToTarget(sc.hx, s0.q, s0.r, tp[0], tp[1], 60, keyOf(s0.q, s0.r), false);
  cases.push({ fn: 'astar', sc: sceneOut(sc), s: [s0.q, s0.r], t: tp, maxLen: 60, relief: false, out: flatObjs(a) });
  bump('astar_big');
  const reached = web.buildOceanReachableRiverHexKeys(sc.hx, so, sc.kinds, BIG_W, BIG_H, bigOceanSet);
  cases.push({ fn: 'reach', sc: sceneOut(sc), hasOcean: true, ocean: 'conn', out: sortedArr(reached), allowed: ['main'], ckeys: sortedArr(web.collectPathHexKeysForKinds(so, sc.kinds, ['main'])), pkeys: sortedArr(web.collectRiverPathHexKeys(so)), rhex: sortedArr(web.collectRiverHexKeys(sc.hx)) });
  bump('reach_big');
}
for (let i = 0; i < 10; i++) {
  const sc = bigScene(2, 30, 60);
  const so = sc.paths.map(toObjs);
  const p = randomPath(ri(8, 20), 'walk', bigDom, pick(sc.paths[0]));
  const o = toObjs(p);
  for (const [name, f] of [['fin_trib', web.finalizeTributaryPath], ['fin_short', web.finalizeShortPath], ['fin_medium', web.finalizeMediumPath]]) {
    const out = f(sc.hx, o, so, sc.kinds, BIG_W, BIG_H, bigOceanSet);
    cases.push({ fn: name, sc: sceneOut(sc), p: flat(p), ocean: 'conn', out: out === null ? null : flatObjs(out) });
    bump(name + '_big'); if (out) bump(name + '_big_some');
  }
}

// kompakcja: mapy jako [q, r, kodTerenu], rzeki rzadko jako [indeks, obecna, krawedzie]
const TCODE = { morze: 0, plytkie_morze: 1, laka: 2, rownina: 3, pustynia: 4, wzgorza: 5, gory: 6, polarny: 7 };
const mapsOut = maps.map((list) => ({
  h: list.flatMap((h) => [h.q, h.r, TCODE[h.t]]),
  rz: list.flatMap((h, i) => (h.rz === null ? [] : [[i, h.rz.obecna ? 1 : 0, h.rz.krawedzie]])),
}));
const doc = {
  format: 'p6-m07c-b-v1', pin: PIN, seeds: SEEDS, rect: { w: W, h: H }, big: { index: bigIdx, w: BIG_W, h: BIG_H },
  terrain_codes: TCODE, stats, maps: mapsOut, scenes, cases,
};
fs.writeFileSync(outArg, JSON.stringify(doc) + '\n');
console.log(JSON.stringify({ cases: cases.length, scenes: scenes.length, stats, bytes: fs.statSync(outArg).size }));

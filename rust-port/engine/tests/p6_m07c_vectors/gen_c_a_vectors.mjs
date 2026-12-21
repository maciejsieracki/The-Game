// P6.M07C-A - generator wektorow z URUCHOMIONEGO kodu weba (pin 07d2fbd72).
//
// Uzycie (katalog tymczasowy poza repo, zakaz buildu w gra/):
//   git archive -o <DIR>/pin.tar 07d2fbd72 gra/src ; tar -x -f <DIR>/pin.tar -C <DIR>
//   node --experimental-strip-types gen_c_a_vectors.mjs <DIR>/gra/src/map/gen-helpers.ts \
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
  console.error('usage: node --experimental-strip-types gen_c_a_vectors.mjs <gen-helpers.ts> <types/hex.ts> <out.json>');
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
  'export type Hex = any;',
  tbStub,
  extract('export const HEX_DIRECTIONS', 'const'),
  extract('export const RIVER_TURN_WINDOW_HEX', 'const'),
  extract('export const RIVER_TURN_WINDOW_MAX_SUM', 'const'),
  extract('export const RIVER_MIN_MAIN_LEN', 'const'),
  extract('export const CONTINENT_CENTER_SQUARE_SIZE', 'const'),
  extract('function hexAxialDistance', 'fn'),
  extract('export function hexKey', 'fn'),
  extract('function parseHexKey', 'fn'),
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
  extract('export function pathEndsAtSea', 'fn'),
  extract('export function syncRiverEdgeBonusHexes', 'fn'),
  extract('function markRiverPath', 'fn'),
  extract('function riverSegmentEdgeMarks', 'fn'),
  extract('function trimRiverPathRings', 'fn'),
  extract('function finalizeMainRiverPath', 'fn'),
  extract('function appendJunctionDownstreamHex', 'fn'),
  extract('function tributaryTouchesOceanReachable', 'fn'),
  extract('function pathTouchesMainNetwork', 'fn'),
  extract('function isMediumJoinTargetHex', 'fn'),
  extract('function isHexWrapTriplet', 'fn'),
  extract('export function riverPathHasJoinHexWrap', 'fn'),
  extract('export function riverPathHasBranchHexWrap', 'fn'),
  extract('export function trimMediumJoinHexWrap', 'fn'),
  extract('export function trimMediumBranchHexWrap', 'fn'),
  extract('function pickPerpDirTowardLandCenter', 'fn'),
  extract('function mainFlowDirIndex', 'fn'),
  extract('export function perpendicularHexDirections', 'fn'),
  extract('function localMainFlowDirAt', 'fn'),
].map((s) => s.replace(/^function /m, 'export function '));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm07c-a-'));
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}\n');
const tsFile = path.join(tmp, 'web-c-a.ts');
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

const maps = [];
const cases = [];
const stats = {};
const bump = (k) => { stats[k] = (stats[k] ?? 0) + 1; };

function perSeed(seed, seedIdx) {
  seedRng(seed);
  const base = maps.length;
  for (let i = 0; i < N_MAPS; i++) {
    // co trzecia mapa gesta w rzeki (krawedzie do 4) -> aktywuje limity pierscieni
    const dense = i % 3 === 0;
    maps.push(randomMap(dense ? 0.55 : 0.2, dense ? 4 : 3));
  }
  const objs = (m) => hexesObj(maps[m]);

  // syncRiverEdgeBonusHexes (maxPasses 0..3)
  for (let i = 0; i < 500; i++) {
    const m = base + (i % N_MAPS);
    const list = maps[m];
    const hx = hexesObj(list);
    const passes = [2, 2, 1, 3, 0][i % 5];
    const before = riverSnapshot(hx, list);
    web.syncRiverEdgeBonusHexes(hx, passes);
    cases.push({ fn: 'sync', m, passes, d: diffSnapshot(before, riverSnapshot(hx, list)) });
    bump('sync');
  }
  // markRiverPath + riverSegmentEdgeMarks
  for (let i = 0; i < 600; i++) {
    const m = base + (i % N_MAPS);
    const list = maps[m];
    const mode = ['walk', 'walk', 'jump', 'loop'][i % 4];
    const p = randomPath(ri(0, 14), mode);
    const hx = hexesObj(list);
    const before = riverSnapshot(hx, list);
    web.markRiverPath(hx, toObjs(p));
    cases.push({ fn: 'mark_path', m, p: flat(p), d: diffSnapshot(before, riverSnapshot(hx, list)) });
    bump('mark_path');
  }
  for (let i = 0; i < 800; i++) {
    const m = base + (i % N_MAPS);
    const a = pick(maps[m]);
    const b = i % 4 === 0 ? { q: ri(-5, 5), r: ri(-5, 5) } : (() => { const [dq, dr] = pick(DIRS); return { q: a.q + dq, r: a.r + dr }; })();
    const out = web.riverSegmentEdgeMarks(objs(m), { q: a.q, r: a.r }, b);
    cases.push({ fn: 'seg_marks', m, a: [a.q, a.r], b: [b.q, b.r], out: out.map((x) => [x.key, x.edge]) });
    bump('seg_marks');
  }
  // trimRiverPathRings (mapy gestsze w rzeki)
  for (let i = 0; i < 1200; i++) {
    const m = base + (i % N_MAPS);
    const mode = ['walk', 'walk', 'jump', 'loop'][i % 4];
    const p = randomPath(ri(0, 16), mode);
    const out = web.trimRiverPathRings(objs(m), toObjs(p));
    cases.push({ fn: 'trim_rings', m, p: flat(p), out: flatObjs(out) });
    bump('trim_rings');
  }
  // finalizeMainRiverPath: ocean = losowy podzbior kluczy wodnych
  for (let i = 0; i < 500; i++) {
    const m = base + (i % N_MAPS);
    const list = maps[m];
    const mode = ['walk', 'walk', 'walk', 'loop'][i % 4];
    const p = randomPath(ri(0, 16), mode);
    const ocean = list.filter((h) => (h.t === 'morze' || h.t === 'plytkie_morze') && rnd() < 0.6).map((h) => h.k);
    const out = web.finalizeMainRiverPath(objs(m), toObjs(p), 2 * MAP_R + 1, 2 * MAP_R + 1, new Set(ocean));
    cases.push({ fn: 'finalize_main', m, p: flat(p), ocean, out: out === null ? null : flatObjs(out) });
    bump('finalize_main');
  }
  // appendJunctionDownstreamHex
  for (let i = 0; i < 1200; i++) {
    const p = randomPath(ri(0, 8), 'walk');
    const last = p[p.length - 1];
    let down;
    const u = rnd();
    if (u < 0.15) down = null;
    else if (u < 0.75) { const [dq, dr] = pick(DIRS); down = [last[0] + dq, last[1] + dr]; }
    else down = [last[0] + ri(-3, 3), last[1] + ri(-3, 3)];
    const out = web.appendJunctionDownstreamHex(toObjs(p), down === null ? undefined : { q: down[0], r: down[1] });
    cases.push({ fn: 'append_junction', p: flat(p), down, out: flatObjs(out) });
    bump('append_junction');
  }
  // tributaryTouchesOceanReachable, pathTouchesMainNetwork, isMediumJoinTargetHex
  for (let i = 0; i < 500; i++) {
    const p = randomPath(ri(0, 8), 'walk');
    const sets = [];
    const n = ri(0, 14);
    for (let k = 0; k < n; k++) sets.push(keyOf(ri(-5, 5), ri(-5, 5)));
    if (p.length && rnd() < 0.3) sets.push(...keySetOf([pick(p)]));
    const set2 = [];
    const n2 = ri(0, 14);
    for (let k = 0; k < n2; k++) set2.push(keyOf(ri(-5, 5), ri(-5, 5)));
    cases.push({ fn: 'trib_touches', p: flat(p), reached: sets, out: web.tributaryTouchesOceanReachable(toObjs(p), new Set(sets)) });
    cases.push({ fn: 'touches_main', p: flat(p), main: sets, out: web.pathTouchesMainNetwork(toObjs(p), new Set(sets)) });
    const q = ri(-4, 4); const r = ri(-4, 4);
    cases.push({ fn: 'join_target', q, r, main: sets, net: set2, out: web.isMediumJoinTargetHex(q, r, new Set(sets), new Set(set2)) });
    bump('trib_touches'); bump('touches_main'); bump('join_target');
  }
  // isHexWrapTriplet + riverPathHasJoinHexWrap/BranchHexWrap + trimMedium*HexWrap
  for (let i = 0; i < 1200; i++) {
    const mode = ['walk', 'walk', 'jump', 'loop'][i % 4];
    const p = randomPath(ri(1, 9), mode);
    // wymus czeste trojki owijajace heks: czesc sciezek konstruowana z a, a+d1, a+d1+d2 (d2 = d1 +-2)
    if (i % 3 === 0 && p.length >= 2) {
      const a = p[0]; const d1 = ri(0, 5); const d2 = (d1 + (rnd() < 0.5 ? 2 : 4)) % 6;
      const b = [a[0] + DIRS[d1][0], a[1] + DIRS[d1][1]];
      const c = [b[0] + DIRS[d2][0], b[1] + DIRS[d2][1]];
      p.splice(0, 3, a, b, c);
    }
    const pick1 = () => (p.length && rnd() < 0.5 ? keySetOf([pick(p)]) : [keyOf(ri(-5, 5), ri(-5, 5))]);
    const main = [...pick1(), ...pick1(), ...(rnd() < 0.5 ? keySetOf([p[0]]) : [])];
    const net = [...pick1(), ...(rnd() < 0.4 ? keySetOf([p[p.length - 1]]) : [])];
    const ms = new Set(main); const ns = new Set(net);
    const o = toObjs(p);
    cases.push({
      fn: 'wrap', p: flat(p), main, net,
      join: web.riverPathHasJoinHexWrap(o, ms, ns),
      branch: web.riverPathHasBranchHexWrap(o, ms),
      tjoin: flatObjs(web.trimMediumJoinHexWrap(o, ms, ns)),
      tbranch: flatObjs(web.trimMediumBranchHexWrap(o, ms)),
    });
    bump('wrap');
    if (p.length >= 3) {
      cases.push({ fn: 'triplet', a: p[0], b: p[1], c: p[2], out: web.isHexWrapTriplet({ q: p[0][0], r: p[0][1] }, { q: p[1][0], r: p[1][1] }, { q: p[2][0], r: p[2][1] }) });
      bump('triplet');
    }
  }
  // perp: mainFlowDirIndex / perpendicularHexDirections / localMainFlowDirAt / pickPerp
  for (let i = 0; i < 400; i++) {
    const fd = i % 5 === 0 ? [ri(-2, 2), ri(-2, 2)] : pick(DIRS);
    cases.push({ fn: 'flow_idx', fd, idx: web.mainFlowDirIndex(fd), perp: web.perpendicularHexDirections(fd) });
    bump('flow_idx');
  }
  for (let i = 0; i < 800; i++) {
    const p = randomPath(ri(0, 8), ['walk', 'jump'][i % 2]);
    const idx = ri(0, p.length + 1);
    cases.push({ fn: 'local_flow', p: flat(p), idx, out: web.localMainFlowDirAt(toObjs(p), idx) });
    bump('local_flow');
  }
  for (let i = 0; i < 800; i++) {
    const m = base + (i % N_MAPS);
    const list = maps[m];
    const sqSize = i % 3 === 0 ? ri(2, 5) : null;
    const sq = sqSize === null ? null : web.continentCenterSquare(objs(m), list.map((h) => h.k), sqSize);
    const centroid = i % 4 === 0 ? null : { q: ri(-8, 8) / 2, r: ri(-8, 8) / 2 };
    const nd = ri(0, 3) === 0 ? [DIRS[ri(0, 5)]] : (rnd() < 0.1 ? [] : web.perpendicularHexDirections(pick(DIRS)));
    const sq0 = ri(-4, 4); const sr0 = ri(-4, 4);
    const tog = ri(0, 9);
    const out = web.pickPerpDirTowardLandCenter(nd, sq0, sr0, sq, centroid, tog);
    cases.push({ fn: 'pick_perp', m, sq: sqSize, c: centroid ? [centroid.q, centroid.r] : null, dirs: nd, q: sq0, r: sr0, tog, out });
    bump('pick_perp');
  }
}

SEEDS.forEach((s, i) => perSeed(s, i));

// ---- mapa 168x120 (ziarno 3) -------------------------------------------------------------
seedRng(SEEDS[2] ^ 0x168120);
const bigIdx = maps.length;
const big = bigMap();
maps.push(big);
const bigDom = (q, r) => q >= 0 && q < BIG_W && r >= 0 && r < BIG_H;
const bigObj = () => hexesObj(big);
const bigOcean = big.filter((h) => (h.t === 'morze' || h.t === 'plytkie_morze') && rnd() < 0.8).map((h) => h.k);
{
  const hx = bigObj();
  const before = riverSnapshot(hx, big);
  web.syncRiverEdgeBonusHexes(hx, 2);
  cases.push({ fn: 'sync', m: bigIdx, passes: 2, d: diffSnapshot(before, riverSnapshot(hx, big)) });
  bump('sync_big');
}
for (let i = 0; i < 40; i++) {
  const mode = ['walk', 'jump', 'loop', 'walk'][i % 4];
  const p = randomPath(ri(5, 60), mode, bigDom, [ri(20, 140), ri(15, 100)]);
  {
    const hx = bigObj();
    const before = riverSnapshot(hx, big);
    web.markRiverPath(hx, toObjs(p));
    cases.push({ fn: 'mark_path', m: bigIdx, p: flat(p), d: diffSnapshot(before, riverSnapshot(hx, big)) });
    bump('mark_path_big');
  }
  const out = web.trimRiverPathRings(bigObj(), toObjs(p));
  cases.push({ fn: 'trim_rings', m: bigIdx, p: flat(p), out: flatObjs(out) });
  bump('trim_rings_big');
  const fin = web.finalizeMainRiverPath(bigObj(), toObjs(p), BIG_W, BIG_H, new Set(bigOcean));
  cases.push({ fn: 'finalize_main', m: bigIdx, w: BIG_W, h: BIG_H, p: flat(p), ocean: 'big', out: fin === null ? null : flatObjs(fin) });
  bump('finalize_main_big');
}
for (let i = 0; i < 40; i++) {
  const sqSize = i % 2 === 0 ? 5 : null;
  const sq = sqSize === null ? null : web.continentCenterSquare(bigObj(), big.map((h) => h.k), sqSize);
  const centroid = { q: 84 + ri(-20, 20) / 2, r: 60 + ri(-20, 20) / 2 };
  const nd = web.perpendicularHexDirections(pick(DIRS));
  const q0 = ri(10, 150); const r0 = ri(10, 110);
  const tog = ri(0, 9);
  cases.push({ fn: 'pick_perp', m: bigIdx, sq: sqSize, c: [centroid.q, centroid.r], dirs: nd, q: q0, r: r0, tog, out: web.pickPerpDirTowardLandCenter(nd, q0, r0, sq, centroid, tog) });
  bump('pick_perp_big');
}

const doc = {
  format: 'p6-m07c-a-v1', pin: PIN, seeds: SEEDS, domain_r: MAP_R, big: { index: bigIdx, w: BIG_W, h: BIG_H },
  stats, big_ocean: bigOcean, maps, cases,
};
fs.writeFileSync(outArg, JSON.stringify(doc) + '\n');
console.log(JSON.stringify({ cases: cases.length, stats, bytes: fs.statSync(outArg).size }));

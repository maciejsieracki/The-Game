// R-CLAUDE-MAPGEN-M08-C-20261221 - vector generator from RUNNING web code (pin 07d2fbd72).
//
// Usage (temp dir outside the repo, no build in gra/):
//   git archive 07d2fbd72 gra/src gra/data | tar -x -C <DIR>
//   node --experimental-strip-types gen_m08_c_vectors.mjs <DIR>/gra/src/map/gen-helpers.ts \
//        <DIR>/gra/src/types/hex.ts <DIR>/gra/data/map-gen-params.json <out.json>
//
// The script extracts the LITERAL text of the functions from the pin (by name, up to the closing brace at column 0):
// ensureDepositGridCoverage, forestGridCoverageRatio, ensureForestGridCoverage, stripDepositsFromWater,
// relocateForestHorses, countDepositsOnWater (gen-helpers.ts:12479-12680) plus their web dependencies
// (groupLandMassKeys, landHexesByCoverageCell, cell size helpers, capMountainRangeClusterSize and its flood fills,
// the whole deposit block :12080-:12474 from M08-A). The ONLY change of web text: a call counter
// (`globalThis.__rc++`) in `mulberry32`, with no effect on results. `rand()` handed to the functions under test is
// a mulberry32 stream from the case seed with its own call counter (`rc`).
// Map rows: [q, r, terrainKey, overlayKey, zloze|null, zlozeMinEra|null, river 0/1]; `diff` = list of
// [row_index, terrain, overlay, zloze, minEra] changes against the input state. Floats are strings (bitwise compare).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SEEDS = [0x6d08c001, 0x6d08c002, 0x6d08c003];
const PIN = '07d2fbd72';

const [, , srcArg, hexArg, dataArg, outArg] = process.argv;
if (!srcArg || !hexArg || !dataArg || !outArg) {
  console.error('usage: node --experimental-strip-types gen_m08_c_vectors.mjs <gen-helpers.ts> <types/hex.ts> <map-gen-params.json> <out.json>');
  process.exit(2);
}

const lines = fs.readFileSync(srcArg, 'utf8').split('\n');
const hexSrc = fs.readFileSync(hexArg, 'utf8');
const paramsRaw = JSON.parse(fs.readFileSync(dataArg, 'utf8'));

function extractFrom(prefix, kind) {
  const i = lines.findIndex((l) => l.startsWith(prefix));
  if (i < 0) throw new Error(`missing in pin: ${prefix}`);
  const out = [];
  for (let j = i; j < lines.length; j++) {
    out.push(lines[j]);
    if (kind === 'fn' && lines[j] === '}') break;
    if (kind === 'const' && lines[j].trimEnd().endsWith(';')) break;
  }
  return out.join('\n');
}
const extract = (prefix, kind) => extractFrom(prefix, kind);

function enumStub(name) {
  const s = hexSrc.indexOf(`export enum ${name} {`);
  if (s < 0) throw new Error(`missing enum ${name}`);
  const body = hexSrc.slice(s, hexSrc.indexOf('}', s));
  const e = {};
  for (const m of body.matchAll(/(\w+)\s*=\s*'([^']+)'/g)) e[m[1]] = m[2];
  return { stub: `const ${name} = ${JSON.stringify(e)};`, map: e };
}
const tb = enumStub('TerenBazowy');
const nk = enumStub('Nakladka');

const iBlockStart = lines.findIndex((l) => l.startsWith('export type HexWithZloze'));
const iBlockEnd = lines.findIndex((l) => l.startsWith('export function ensureDepositGridCoverage'));
if (iBlockStart < 0 || iBlockEnd < 0) throw new Error('missing deposit block');
let blockStartLine = iBlockStart;
while (blockStartLine > 0 && !lines[blockStartLine - 1].startsWith('// ====')) blockStartLine--;
const depositBlock = lines.slice(blockStartLine, iBlockEnd).join('\n');

const mulberryText = extract('export function mulberry32', 'fn')
  .replace('return () => {', 'return () => {\n    (globalThis as any).__rc++;');

const rarityStub = `
const FALLBACK_DEPOSIT_RARITY: Record<string, number> = {
  miedz: 0.10, zelazo: 0.08, glina: 0.30, konie: 0.10, wegiel: 0,
  owce: 0.08, bydlo: 0.07, sol: 0.12, zloto: 0.03, cyna: 0.02,
};
const RAW_DEPOSIT_RULES = ${JSON.stringify(paramsRaw.deposit_rules ?? null)};
export function mapGenAllDepositRarities(): Record<string, number> {
  const out = { ...FALLBACK_DEPOSIT_RARITY } as Record<string, number>;
  const rules = RAW_DEPOSIT_RULES as Record<string, { rarity?: number }> | null;
  if (rules) {
    for (const [id, row] of Object.entries(rules)) {
      if (typeof row?.rarity === 'number' && row.rarity >= 0) out[id] = row.rarity;
    }
  }
  return out;
}`;

const parts = [
  'export type Hex = any;',
  tb.stub,
  nk.stub,
  rarityStub,
  extract('export const HEX_DIRECTIONS', 'const'),
  extract('export function hexDistanceAxial', 'fn'),
  extract('export function hexKey', 'fn'),
  extract('function parseHexKey', 'fn'),
  extract('function isWaterTerrainLocal', 'fn'),
  extract('export function isDryLandTerrain', 'fn'),
  extract('function countMorseNeighbors', 'fn'),
  extract('function isCoastalLandHex(', 'fn'),
  mulberryText,
  extract('export function groupLandMassKeys', 'fn'),
  extract('export function landHexesByCoverageCell', 'fn'),
  extract('export function ironCoverageCellSize', 'fn'),
  extract('export function fairPlayResourceCellSize', 'fn'),
  extract('export function forestCoverageCellSize', 'fn'),
  extract('export function minLandHexesForFairPlayCell', 'fn'),
  extract('export function minLandHexesForReliefCell', 'fn'),
  extract('function eligibleReliefLandCount', 'fn'),
  extract('function eligibleDepositLandCount', 'fn'),
  extract('function cellCanHostDepositPackage', 'fn'),
  extract('function eligibleForestLandCount', 'fn'),
  extract('function isForestEligibleTerrain', 'fn'),
  extract('function isDepositProtectedFromOverflowCap', 'fn'),
  extract('const MAX_MOUNTAIN_RANGE_CLUSTER_SIZE', 'const'),
  extract('function findSameTerrainClusters', 'fn'),
  extract('function connectedComponentsWithin', 'fn'),
  extract('function capMountainRangeClusterSize', 'fn'),
  depositBlock,
  extract('export function ensureDepositGridCoverage', 'fn'),
  extract('export function forestGridCoverageRatio', 'fn'),
  extract('export function ensureForestGridCoverage', 'fn'),
  extract('export function stripDepositsFromWater', 'fn'),
  extract('export function relocateForestHorses', 'fn'),
  extract('export function countDepositsOnWater', 'fn'),
].map((s) => s.replace(/^function /m, 'export function ').replace(/^const (BASE_DEPOSIT_RULES|_depositRarities|MAX_MOUNTAIN_RANGE_CLUSTER_SIZE)/m, 'export const $1'));

let program = parts.join('\n\n') + '\n';
program = program.replace(/^function /gm, 'export function ');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm08-c-'));
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}\n');
const tsFile = path.join(tmp, 'web-m08c.ts');
fs.writeFileSync(tsFile, program);
globalThis.__rc = 0;
const web = await import(pathToFileURL(tsFile).href);

// ---- case generator PRNG --------------------------------------------------------------------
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

function makeRand(seed) {
  let s = seed >>> 0;
  const c = { n: 0 };
  const fn = () => {
    c.n++;
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { fn, c };
}

const LAND_T = ['laka', 'laka', 'rownina', 'rownina', 'rownina', 'pustynia', 'wzgorza', 'wzgorza', 'gory', 'polarny'];
const OVERLAYS_DEP = ['zloze_gliny', 'zloze_rudy', 'zloze_konia', 'zloze_owiec', 'zloze_bydla', 'zloze_lamy'];
const PRESET_ZLOZA = ['miedz', 'zelazo', 'sol', 'glina', 'Miedz', ' zelazo ', 'ZELAZO', '', 'zloto', 'owce', 'konie', 'Konie'];

// Generic rectangular map builder. opts: w,h, riverP, forestP, depP (overlay deposit), zlozeP, offQ, offR, blobs,
// islands (list of [x0,y0,w,h] land blocks; everything else sea), seaEdge.
function buildRect(o) {
  const w = o.w, h = o.h;
  const grid = [];
  for (let y = 0; y < h; y++) {
    const row = [];
    for (let x = 0; x < w; x++) {
      let land;
      if (o.islands) land = o.islands.some(([x0, y0, iw, ih]) => x >= x0 && x < x0 + iw && y >= y0 && y < y0 + ih);
      else land = !(x < 3 || y < 3 || x >= w - 3 || y >= h - 3);
      let t;
      if (!land) t = rnd() < 0.35 ? 'plytkie_morze' : 'morze';
      else if (rnd() < (o.lakeP ?? 0.06)) t = rnd() < 0.5 ? 'plytkie_morze' : 'morze';
      else t = pick(LAND_T);
      row.push(t);
    }
    grid.push(row);
  }
  // blobs of mountains / hills larger than the cluster cap (random-walk growth)
  for (let b = 0; b < (o.blobs ?? 0); b++) {
    const terr = rnd() < 0.5 ? 'gory' : 'wzgorza';
    let x = ri(4, w - 5), y = ri(4, h - 5);
    const n = ri(12, 30);
    for (let i = 0; i < n; i++) {
      if (grid[y][x] !== 'morze' && grid[y][x] !== 'plytkie_morze') grid[y][x] = terr;
      const d = pick([[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]);
      x = Math.max(0, Math.min(w - 1, x + d[0]));
      y = Math.max(0, Math.min(h - 1, y + d[1]));
    }
  }
  const rows = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = grid[y][x];
      const water = t === 'morze' || t === 'plytkie_morze';
      let ov = 'brak';
      const u = rnd();
      if (water) {
        if (u < (o.waterJunkP ?? 0.04)) ov = pick(['las', 'zloze_gliny', 'zloze_konia', 'zloze_rudy']);
      } else if (u < (o.forestP ?? 0.25)) ov = 'las';
      else if (u < (o.forestP ?? 0.25) + (o.depP ?? 0.04)) ov = pick(OVERLAYS_DEP);
      let z = null;
      if (rnd() < (water ? (o.waterJunkP ?? 0.04) : (o.zlozeP ?? 0.04))) z = pick(PRESET_ZLOZA);
      const me = rnd() < 0.08 ? pick([0, 1, 2, 3, 5]) : null;
      const river = !water && rnd() < (o.riverP ?? 0.1) ? 1 : 0;
      rows.push([x + (o.offQ ?? 0), y + (o.offR ?? 0), t, ov, z, me, river]);
    }
  }
  return rows;
}

function shuffled(rows) {
  const a = rows.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildHexes(rows) {
  const hexes = {};
  for (const [q, r, t, n, z, me, rz] of rows) {
    const h = { coords: { q, r }, q, r, terenBazowy: t };
    h.nakladka = n;
    if (z !== null) h.zloze = z;
    if (me !== null) h.zlozeMinEra = me;
    h.rzeka = rz ? { obecna: true, krawedzie: [0] } : { obecna: false, krawedzie: [] };
    hexes[`${q},${r}`] = h;
  }
  return hexes;
}
const rowKeys = (rows) => rows.map((r) => `${r[0]},${r[1]}`);
const snapRow = (h) => [
  h.terenBazowy, h.nakladka,
  h.zloze === undefined ? null : h.zloze,
  h.zlozeMinEra === undefined ? null : String(h.zlozeMinEra),
];
const snapshot = (hexes, keys) => keys.map((k) => snapRow(hexes[k]));
function diff(before, after) {
  const d = [];
  for (let i = 0; i < before.length; i++) {
    if (JSON.stringify(before[i]) !== JSON.stringify(after[i])) d.push([i, ...after[i]]);
  }
  return d;
}
function hexesToRows(hexes, keys) {
  return keys.map((k) => {
    const h = hexes[k];
    return [h.q, h.r, h.terenBazowy, h.nakladka, h.zloze === undefined ? null : h.zloze,
      h.zlozeMinEra === undefined ? null : h.zlozeMinEra, h.rzeka.obecna ? 1 : 0];
  });
}

// ---- maps ----------------------------------------------------------------------------------------
const maps = [];
function addMap(rows, kind, extra = {}) { maps.push({ kind, rows, ...extra }); return maps.length - 1; }

// deposit coverage maps (rivers + mountain blobs); a river-poor variant makes cells unable to host a package
seedRng(SEEDS[0]);
const depMaps = [];
depMaps.push(addMap(buildRect({ w: 44, h: 38, riverP: 0.12, blobs: 4 }), 'rect'));
depMaps.push(addMap(shuffled(buildRect({ w: 40, h: 34, riverP: 0.3, blobs: 5, zlozeP: 0.01 })), 'rect-shuffled'));
depMaps.push(addMap(buildRect({ w: 50, h: 40, riverP: 0.012, blobs: 3 }), 'rect-few-rivers'));
depMaps.push(addMap(buildRect({
  w: 62, h: 46, riverP: 0.15, blobs: 4,
  islands: [[3, 3, 30, 22], [36, 4, 20, 18], [5, 28, 14, 12], [24, 30, 5, 3], [40, 30, 3, 2]],
}), 'islands'));
depMaps.push(addMap(buildRect({ w: 42, h: 36, riverP: 0.14, blobs: 6, offQ: -21, offR: -18 }), 'rect-negative'));
seedRng(SEEDS[1]);
depMaps.push(addMap(shuffled(buildRect({ w: 46, h: 36, riverP: 0.2, blobs: 7, depP: 0.1, zlozeP: 0.1 })), 'rect-dense'));
depMaps.push(addMap(buildRect({ w: 90, h: 70, riverP: 0.05, blobs: 10, zlozeP: 0.02 }), 'big'));
// pre-placed deposits (placeDeposits output) as the realistic input state
for (const [mi, seed, rm, bm] of [[0, 4242, 1, 1], [3, 99, 2, 1], [4, 12345, 1, 3], [5, 777, 3, 2]]) {
  const rows = maps[mi].rows;
  const hexes = buildHexes(rows);
  web.placeDeposits(hexes, seed, undefined, rm, bm);
  depMaps.push(addMap(hexesToRows(hexes, rowKeys(rows)), 'after-place', { from: mi, seed }));
}

// forest coverage maps: low forest density, scratch noise
seedRng(SEEDS[2]);
const forMaps = [];
forMaps.push(addMap(buildRect({ w: 44, h: 36, riverP: 0.05, forestP: 0.02, blobs: 2 }), 'forest-sparse'));
forMaps.push(addMap(shuffled(buildRect({ w: 36, h: 32, riverP: 0.05, forestP: 0.0, depP: 0.02, blobs: 3 })), 'forest-none-shuffled'));
forMaps.push(addMap(buildRect({
  w: 60, h: 44, riverP: 0.05, forestP: 0.04, blobs: 3,
  islands: [[3, 3, 26, 20], [32, 4, 22, 16], [6, 28, 12, 10], [28, 28, 4, 3]],
}), 'forest-islands'));
forMaps.push(addMap(buildRect({ w: 40, h: 34, riverP: 0.05, forestP: 0.06, blobs: 2, offQ: -20, offR: -17 }), 'forest-negative'));
forMaps.push(addMap(buildRect({ w: 80, h: 60, riverP: 0.05, forestP: 0.01, blobs: 6 }), 'forest-big'));

// horse maps
function horseMap(w, h, plainsP, horseP, shuffle, noPlains = false) {
  const rows = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const edge = x < 2 || y < 2 || x >= w - 2 || y >= h - 2;
      let t; let ov = 'brak'; let z = null;
      if (edge) t = rnd() < 0.4 ? 'plytkie_morze' : 'morze';
      else {
        const u = rnd();
        if (u < plainsP && !noPlains) t = 'rownina';
        else t = pick(noPlains ? ['laka', 'wzgorza', 'gory', 'pustynia', 'laka'] : ['laka', 'wzgorza', 'gory', 'pustynia', 'rownina', 'laka']);
        if (rnd() < 0.3) ov = 'las';
        if (t === 'rownina' && rnd() < 0.15) ov = pick(['zloze_gliny', 'zloze_konia', 'zloze_rudy']);
        if (rnd() < 0.05) z = pick(['miedz', 'sol', 'glina']);
      }
      const forestHorse = !edge && ov === 'las' && rnd() < horseP;
      if (forestHorse) z = pick(['konie', 'konie', 'konie', 'Konie', ' konie']);
      if (edge && rnd() < 0.05) { ov = 'las'; z = 'konie'; } // horse on forest on WATER (web counts it as displaced)
      rows.push([x, y, t, ov, z, rnd() < 0.1 ? pick([0, 2]) : null, !edge && rnd() < 0.2 ? 1 : 0]);
    }
  }
  return shuffle ? shuffled(rows) : rows;
}
seedRng(SEEDS[0] ^ 0x1234);
const horseMaps = [];
horseMaps.push(addMap(horseMap(24, 18, 0.35, 0.3, false), 'horses'));
horseMaps.push(addMap(horseMap(22, 16, 0.05, 0.5, true, true), 'horses-tight-shuffled'));
horseMaps.push(addMap(horseMap(26, 20, 0.04, 0.45, false), 'horses-tight'));
horseMaps.push(addMap(horseMap(30, 24, 0.0, 0.5, false, true), 'horses-no-room'));
horseMaps.push(addMap(horseMap(40, 30, 0.2, 0.4, true), 'horses-big-shuffled'));
for (let i = 0; i < 8; i++) horseMaps.push(addMap(horseMap(ri(8, 14), ri(8, 12), pick([0.02, 0.1, 0.3]), pick([0.2, 0.6]), i % 2 === 1), 'horses-small'));


// tiny masses: exactly 7 / 8 / 9 land hexes (boundary of the `>= 8` mass filter and of the min-land per cell),
// each with one river hex; one sea hex per gap, every mass inside one cell for every cell size
function tinyMap() {
  const land = new Map();
  const add = (q0, r0, w, h, skip = []) => {
    for (let r = 0; r < h; r++) for (let q = 0; q < w; q++) if (!skip.some(([a, b]) => a === q && b === r)) land.set(`${q0 + q},${r0 + r}`, 1);
  };
  add(1, 1, 4, 2); // 8
  add(25, 25, 4, 2, [[3, 1]]); // 7
  add(30, 6, 3, 3); // 9
  const rows = [];
  for (let r = 0; r < 40; r++) for (let q = 0; q < 40; q++) {
    const k = `${q},${r}`;
    if (!land.has(k)) { rows.push([q, r, rnd() < 0.5 ? 'morze' : 'plytkie_morze', 'brak', null, null, 0]); continue; }
    const t = pick(['laka', 'rownina', 'rownina', 'wzgorza']);
    rows.push([q, r, t, q === 25 && r === 25 ? 'las' : 'brak', null, null, (q === 2 && r === 1) || (q === 26 && r === 26) || (q === 31 && r === 7) ? 1 : 0]);
  }
  return rows;
}
seedRng(SEEDS[2] ^ 0x77);
const tiny = addMap(tinyMap(), 'tiny-masses');

// ---- cases ------------------------------------------------------------------------------------------
const cases = [];
const TIERS = ['low', 'medium', 'high'];
const massKeysOf = (hexes, keys) => keys.filter((k) => !web.isWaterTerrainLocal(hexes[k].terenBazowy));

// ensureDepositGridCoverage
for (const mi of [...depMaps, tiny]) {
  const rows = maps[mi].rows;
  const keys = rowKeys(rows);
  const tiers = maps[mi].kind === 'big' ? ['medium', 'low'] : TIERS;
  for (const tier of tiers) {
    for (let rep = 0; rep < (maps[mi].kind === 'big' ? 1 : 2); rep++) {
      const hexes = buildHexes(rows);
      const before = snapshot(hexes, keys);
      const seed = (SEEDS[rep % 3] + mi * 131 + TIERS.indexOf(tier)) >>> 0;
      const rg = makeRand(seed);
      let fixed; let err = null;
      try { fixed = web.ensureDepositGridCoverage(hexes, tier, null, null, 0, rg.fn); } catch (e) { err = String(e); }
      const after = snapshot(hexes, keys);
      cases.push({
        fn: 'ensureDeposit', map: mi, tier, seed, fixed: fixed ?? null, err, rc: rg.c.n, diff: diff(before, after),
        waterJunk: web.countDepositsOnWater(hexes),
      });
    }
  }
}

// forestGridCoverageRatio (default / explicit cell sizes / dups / empty)
for (const mi of [...forMaps, ...depMaps.slice(0, 5), tiny]) {
  const rows = maps[mi].rows;
  const keys = rowKeys(rows);
  const hexes = buildHexes(rows);
  const land = massKeysOf(hexes, keys);
  for (const mode of ['default', 'c5', 'c10', 'c15', 'c3', 'dups', 'dupsAll', 'empty', 'half']) {
    let mass = land;
    if (mode === 'dups') mass = land.concat(land.slice(0, 30), land.slice(-12));
    if (mode === 'dupsAll') mass = land.concat(land);
    if (mode === 'empty') mass = [];
    if (mode === 'half') mass = land.filter((_, i) => i % 2 === 0);
    const cs = { default: undefined, c5: 5, c10: 10, c15: 15, c3: 3, dups: 10, dupsAll: 5, empty: 10, half: 5 }[mode];
    const ratio = cs === undefined ? web.forestGridCoverageRatio(mass, hexes) : web.forestGridCoverageRatio(mass, hexes, cs);
    cases.push({
      fn: 'forestRatio', map: mi, mode, cellSize: cs ?? null, massKeys: maps[mi].kind === 'big' || maps[mi].kind === 'forest-big' ? null : mass,
      massOf: mode, ratio: String(ratio),
    });
  }
}

// ensureForestGridCoverage (tiers x scratch modes)
for (const mi of [...forMaps, ...depMaps.slice(0, 6), tiny]) {
  const rows = maps[mi].rows;
  const keys = rowKeys(rows);
  for (const tier of TIERS) {
    for (const smode of ['full', 'partial', 'none']) {
      if (maps[mi].kind.endsWith('big') && (smode !== 'full' || tier === 'high')) continue;
      const hexes = buildHexes(rows);
      const before = snapshot(hexes, keys);
      const scratchList = [];
      const scratch = new Map();
      if (smode !== 'none') {
        for (const k of keys) {
          if (smode === 'partial' && rnd() < 0.4) continue;
          const v = Math.round(rnd() * 100) / 100 * (rnd() < 0.5 ? 1 : 0.15);
          scratch.set(k, { forNoise: v });
          scratchList.push([k, v]);
        }
      }
      const seed = (SEEDS[mi % 3] + mi * 17 + TIERS.indexOf(tier) * 5 + (smode === 'full' ? 0 : smode === 'partial' ? 1 : 2)) >>> 0;
      const rg = makeRand(seed);
      const fixed = web.ensureForestGridCoverage(hexes, scratch, tier, null, null, 0, rg.fn);
      const after = snapshot(hexes, keys);
      const mass = massKeysOf(hexes, keys);
      cases.push({
        fn: 'ensureForest', map: mi, tier, smode, scratch: scratchList, seed, fixed, rc: rg.c.n,
        diff: diff(before, after),
        ratioAfter: String(web.forestGridCoverageRatio(mass, hexes, web.forestCoverageCellSize(tier))),
      });
    }
  }
}

// stripDepositsFromWater + countDepositsOnWater (all maps with water junk)
for (const mi of [...depMaps, ...forMaps, ...horseMaps]) {
  const rows = maps[mi].rows;
  const keys = rowKeys(rows);
  const hexes = buildHexes(rows);
  const before = snapshot(hexes, keys);
  const countBefore = web.countDepositsOnWater(hexes);
  const n = web.stripDepositsFromWater(hexes);
  const after = snapshot(hexes, keys);
  cases.push({
    fn: 'strip', map: mi, countBefore, n, countAfter: web.countDepositsOnWater(hexes), diff: diff(before, after),
  });
}

// relocateForestHorses
for (const mi of [...horseMaps, ...depMaps.slice(0, 3), ...depMaps.slice(-4)]) {
  const rows = maps[mi].rows;
  const keys = rowKeys(rows);
  const hexes = buildHexes(rows);
  const before = snapshot(hexes, keys);
  const moved = web.relocateForestHorses(hexes);
  const after = snapshot(hexes, keys);
  // second call: idempotence / nothing left to move (or no room)
  const moved2 = web.relocateForestHorses(hexes);
  cases.push({ fn: 'horses', map: mi, moved, moved2, diff: diff(before, after) });
}

const outObj = {
  pin: PIN,
  consts: {
    maxMountainCluster: web.MAX_MOUNTAIN_RANGE_CLUSTER_SIZE,
    fairPlayCell: TIERS.map((t) => web.fairPlayResourceCellSize(t)),
    forestCell: TIERS.map((t) => web.forestCoverageCellSize(t)),
  },
  maps: maps.map((m) => ({ kind: m.kind, rows: m.rows })),
  cases,
};
fs.writeFileSync(outArg, JSON.stringify(outObj));
console.log(`maps=${maps.length} cases=${cases.length}`);

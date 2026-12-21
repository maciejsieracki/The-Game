// P6.M13-A - generator wektorow z URUCHOMIONEGO kodu weba (pin 07d2fbd72): computeStartPositions.
//
// Uzycie (katalog tymczasowy poza repo, zakaz buildu w gra/):
//   git archive -o <DIR>/pin.tar 07d2fbd72 gra/src ; tar -x -f <DIR>/pin.tar -C <DIR>
//   node --experimental-strip-types gen_m13_vectors.mjs <DIR>/gra/src/map/gen-helpers.ts \
//        <DIR>/gra/src/types/hex.ts <wyjscie.json>
//
// Skrypt wyciaga DOSLOWNIE tekst funkcji z pinu (po nazwie, do domykajacej klamry na poziomie zerowym):
// mulberry32 (z wstawka licznika `globalThis.__rc++`, bez wplywu na wynik), hexKey, hexDistanceAxial,
// isLandTerrain, computeStartPositions (+ interfejs StartPosition, usuwany przez strip-types).
// Format: maps[i].rows = [q, r, teren]; cases[] = {map, seed, opts|null, rc, out:[[q,r],...]}.
// Kolejnosc wierszy mapy = kolejnosc wstawiania do `hexes` (JS: Object.keys), wiec testuje tez sortowanie kluczy.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SEEDS = [0x6d13a001, 0x6d13a002, 0x6d13a003];
const PIN = '07d2fbd72';

const [, , srcArg, hexArg, outArg] = process.argv;
if (!srcArg || !hexArg || !outArg) {
  console.error('usage: node --experimental-strip-types gen_m13_vectors.mjs <gen-helpers.ts> <types/hex.ts> <out.json>');
  process.exit(2);
}

const lines = fs.readFileSync(srcArg, 'utf8').split('\n');
const hexSrc = fs.readFileSync(hexArg, 'utf8');

function extract(prefix) {
  const i = lines.findIndex((l) => l.startsWith(prefix));
  if (i < 0) throw new Error(`brak w pinie: ${prefix}`);
  const out = [];
  for (let j = i; j < lines.length; j++) {
    out.push(lines[j]);
    if (lines[j] === '}') break;
  }
  return out.join('\n');
}

function enumStub(name) {
  const s = hexSrc.indexOf(`export enum ${name} {`);
  if (s < 0) throw new Error(`brak enum ${name}`);
  const body = hexSrc.slice(s, hexSrc.indexOf('}', s));
  const e = {};
  for (const m of body.matchAll(/(\w+)\s*=\s*'([^']+)'/g)) e[m[1]] = m[2];
  return { stub: `const ${name} = ${JSON.stringify(e)};`, map: e };
}
const tb = enumStub('TerenBazowy');

const mulberryText = extract('export function mulberry32')
  .replace('return () => {', 'return () => {\n    (globalThis as any).__rc++;');
// interfejs StartPosition (7 wierszy) - tekst z pinu
const iSP = lines.findIndex((l) => l.startsWith('export interface StartPosition'));
if (iSP < 0) throw new Error('brak StartPosition');
const startPositionText = lines.slice(iSP, lines.findIndex((l, j) => j > iSP && l === '}') + 1).join('\n');

const program = [
  'export type Hex = any;',
  tb.stub,
  mulberryText,
  extract('export function hexDistanceAxial'),
  extract('export function hexKey'),
  extract('export function isLandTerrain'),
  startPositionText,
  extract('export function computeStartPositions'),
].join('\n\n') + '\n';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm13-a-'));
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}\n');
const tsFile = path.join(tmp, 'web-m13.ts');
fs.writeFileSync(tsFile, program);
globalThis.__rc = 0;
const web = await import(pathToFileURL(tsFile).href);

// ---- PRNG generatora przypadkow ----------------------------------------------------------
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

const TERRAIN_KEYS = ['morze', 'plytkie_morze', 'laka', 'rownina', 'pustynia', 'wzgorza', 'gory', 'polarny'];
const LAND_KEYS = ['laka', 'rownina', 'pustynia', 'wzgorza'];

function rowTerrain(landP) {
  const u = rnd();
  if (u < landP) return pick(LAND_KEYS);
  return pick(['morze', 'plytkie_morze', 'gory', 'polarny']);
}

function hexMap(R, landP, hole) {
  const rows = [];
  for (let q = -R; q <= R; q++) {
    for (let r = -R; r <= R; r++) {
      if (Math.abs(q + r) > R) continue;
      if (rnd() < hole) continue;
      rows.push([q, r, rowTerrain(landP)]);
    }
  }
  return rows;
}
function rectMap(w, h, landP) {
  const rows = [];
  for (let r = 0; r < h; r++) for (let q = 0; q < w; q++) rows.push([q, r, rowTerrain(landP)]);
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
  for (const [q, r, t] of rows) {
    hexes[`${q},${r}`] = { coords: { q, r }, terenBazowy: t };
  }
  return hexes;
}
// enum TerenBazowy w pinie: klucze JS (Laka..) -> wartosci tekstowe ('laka'..); wiersze uzywaja wartosci
const tbValues = new Set(Object.values(tb.map));
for (const k of TERRAIN_KEYS) if (!tbValues.has(k)) throw new Error(`enum bez wartosci ${k}`);

// ---- mapy ------------------------------------------------------------------------------------
const maps = [];
function addMap(rows, kind) { maps.push({ kind, rows }); return maps.length - 1; }

seedRng(SEEDS[0]);
addMap([], 'empty');
addMap([[0, 0, 'morze'], [1, 0, 'gory'], [0, 1, 'polarny'], [1, 1, 'plytkie_morze']], 'no-land');
addMap([[3, -2, 'laka']], 'one-land');
addMap([[0, 0, 'laka'], [1, 0, 'rownina'], [2, 0, 'pustynia'], [3, 0, 'wzgorza']], 'four-land-line');
addMap([[0, 0, 'laka'], [0, 1, 'laka'], [0, 2, 'laka'], [0, 3, 'laka'], [0, 4, 'laka'], [0, 5, 'laka'], [0, 6, 'laka']], 'line7');
// ujemne wspolrzedne i sortowanie kluczy: -10,5 < -2,3 < 3,-7 itd.
addMap(shuffled([[-10, 5, 'laka'], [-2, 3, 'rownina'], [3, -7, 'pustynia'], [-2, -3, 'wzgorza'], [10, 10, 'laka'], [9, 11, 'laka'], [-2, 10, 'laka'], [100, -1, 'laka'], [-100, 1, 'laka'], [2, 2, 'laka']]), 'neg-coords');
for (let i = 0; i < 14; i++) addMap(hexMap(ri(2, 7), pick([0.15, 0.4, 0.7, 0.95]), pick([0, 0.05, 0.2])), 'small');
for (const s of SEEDS) {
  seedRng(s ^ 0x55);
  addMap(rectMap(30, 22, 0.55), 'rect');
  addMap(shuffled(rectMap(26, 20, 0.35)), 'rect-shuffled');
  addMap(rectMap(12, 9, 0.9), 'rect-small');
}
seedRng(SEEDS[1] ^ 0x77);
addMap(rectMap(168, 120, 0.45), 'big');

// ---- przypadki -------------------------------------------------------------------------------
const SEED_VALUES = [0, 1, 12345, 0xffffffff, -5, 2 ** 33 + 7, 3000000000, 1.5, 0x9e3779b9, 0x85ebca6b, -2147483648, 1e20, -1e10, 0.9, 4294967296, 2147483648];
const OPTS = [
  null, {}, { minCount: 1 }, { minCount: 0 }, { minCount: 3 }, { minCount: 8 }, { minCount: 20 }, { minCount: 200 },
  { minDist: 0 }, { minDist: 1 }, { minDist: 3 }, { minDist: 8 }, { minDist: 12 }, { minDist: 40 },
  { absMinDist: 0 }, { absMinDist: 1 }, { absMinDist: 3 }, { absMinDist: 6 }, { absMinDist: 9 },
  { minCount: 6, minDist: 7, absMinDist: 4 }, { minCount: 10, minDist: 3, absMinDist: 1 },
  { minCount: 4, minDist: 2, absMinDist: 5 }, { minCount: 50, minDist: 10, absMinDist: 2 },
  { minCount: 2, minDist: 6 }, { minDist: -1 }, { absMinDist: -2, minCount: 30 },
];

const cases = [];
function runCase(mi, seed, opts) {
  const hexes = buildHexes(maps[mi].rows);
  globalThis.__rc = 0;
  const out = opts === null ? web.computeStartPositions(hexes, seed) : web.computeStartPositions(hexes, seed, opts);
  const rc = globalThis.__rc;
  cases.push({ map: mi, seed, opts, rc, out: out.map((p) => [p.q, p.r]) });
}

for (let mi = 0; mi < maps.length; mi++) {
  const kind = maps[mi].kind;
  if (kind === 'big') {
    for (const s of [SEEDS[0], 0, -5, 1.5]) runCase(mi, s, null);
    runCase(mi, SEEDS[1], { minCount: 30, minDist: 12, absMinDist: 4 });
    runCase(mi, SEEDS[2], { minCount: 600, minDist: 5, absMinDist: 2 });
    continue;
  }
  const reps = ['small', 'rect', 'rect-shuffled', 'rect-small'].includes(kind) ? 9 : 5;
  for (let k = 0; k < reps; k++) runCase(mi, pick(SEED_VALUES), pick(OPTS));
  // zawsze: ustawienia domyslne dla kilku ziaren
  for (const s of [0, 1, SEEDS[0]]) runCase(mi, s, null);
}

const outObj = { pin: PIN, maps: maps.map((m) => ({ kind: m.kind, rows: m.rows })), cases };
fs.writeFileSync(outArg, JSON.stringify(outObj));
console.log(`maps=${maps.length} cases=${cases.length}`);

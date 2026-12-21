// P6.M13-B - generator wektorow z URUCHOMIONEGO kodu weba (pin 07d2fbd72): gra/src/map/villages.ts.
//
// Uzycie (katalog tymczasowy poza repo, zakaz buildu w gra/):
//   git archive -o <DIR>/pin.tar 07d2fbd72 gra/src ; tar -x -f <DIR>/pin.tar -C <DIR>
//   node --experimental-strip-types gen_m13b_vectors.mjs <DIR>/gra/src/map/villages.ts \
//        <DIR>/gra/src/map/gen-helpers.ts <DIR>/gra/src/types/hex.ts <wyjscie.json>
//
// villages.ts jest uruchamiany DOSLOWNIE (tylko: usuniete wiersze `import`, stub enuma TerenBazowy,
// doslowna kopia hexDistanceAxial z gen-helpers.ts, oraz wstawka licznika `globalThis.__rc++` w lcgNext,
// bez wplywu na wynik). Liczby niebedace liczbami skonczonymi sa zapisane jako teksty "NaN"/"Infinity"/
// "-Infinity"; wyniki zmiennoprzecinkowe jako 16-znakowy hex bitow IEEE-754 (porownanie bitowe).
// Format: maps[i].rows = [q, r, teren, owned(0/1)] (kolejnosc = kolejnosc wstawiania do `hexes`);
// cases[] = {map, seed, cities, camps, opts|null, rc, out:[[q,r],...]}; fn[] = przypadki funkcji liczbowych.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SEEDS = [0x6d13b001, 0x6d13b002, 0x6d13b003];
const PIN = '07d2fbd72';

const [, , villagesArg, helpersArg, hexArg, outArg] = process.argv;
if (!villagesArg || !helpersArg || !hexArg || !outArg) {
  console.error('usage: node --experimental-strip-types gen_m13b_vectors.mjs <villages.ts> <gen-helpers.ts> <types/hex.ts> <out.json>');
  process.exit(2);
}

const hexSrc = fs.readFileSync(hexArg, 'utf8');
const helperLines = fs.readFileSync(helpersArg, 'utf8').split('\n');
let villagesSrc = fs.readFileSync(villagesArg, 'utf8');

function extractFn(prefix) {
  const i = helperLines.findIndex((l) => l.startsWith(prefix));
  if (i < 0) throw new Error(`brak w pinie: ${prefix}`);
  const out = [];
  for (let j = i; j < helperLines.length; j++) {
    out.push(helperLines[j]);
    if (helperLines[j] === '}') break;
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

// villages.ts: bez importow (typy usuwa strip-types, enum i hexDistanceAxial wstawiamy nizej) + licznik LCG
villagesSrc = villagesSrc.split('\n').filter((l) => !/^import\s/.test(l)).join('\n');
const lcgHead = 'function lcgNext(state: number): [number, number] {';
if (!villagesSrc.includes(lcgHead)) throw new Error('brak lcgNext w pinie');
villagesSrc = villagesSrc.replace(lcgHead, `${lcgHead}\n  (globalThis as any).__rc++;`);

const program = [
  'type GameDifficulty = "easy" | "normal" | "hard";',
  'type Hex = any;',
  tb.stub,
  extractFn('export function hexDistanceAxial'),
  villagesSrc,
].join('\n\n') + '\n';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm13-b-'));
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}\n');
const tsFile = path.join(tmp, 'web-villages.ts');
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
const tbValues = new Set(Object.values(tb.map));
for (const k of TERRAIN_KEYS) if (!tbValues.has(k)) throw new Error(`enum bez wartosci ${k}`);
const ALL_TERRAIN_WEIGHTED = ['laka', 'laka', 'rownina', 'rownina', 'wzgorza', 'pustynia', 'gory', 'polarny', 'morze', 'plytkie_morze'];

function rowOf(q, r, ownedP) {
  return [q, r, pick(ALL_TERRAIN_WEIGHTED), rnd() < ownedP ? 1 : 0];
}
function hexMap(R, ownedP, hole) {
  const rows = [];
  for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) {
    if (Math.abs(q + r) > R) continue;
    if (rnd() < hole) continue;
    rows.push(rowOf(q, r, ownedP));
  }
  return rows;
}
function rectMap(w, h, ownedP) {
  const rows = [];
  for (let r = 0; r < h; r++) for (let q = 0; q < w; q++) rows.push(rowOf(q, r, ownedP));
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
  for (const [q, r, t, o] of rows) {
    hexes[`${q},${r}`] = { coords: { q, r }, terenBazowy: t, wlasciciel: o ? 7 : null };
  }
  return hexes;
}

// ---- mapy ------------------------------------------------------------------------------------
const maps = [];
function addMap(rows, kind) { maps.push({ kind, rows }); return maps.length - 1; }

seedRng(SEEDS[0]);
addMap([], 'empty');
addMap([[0, 0, 'morze', 0], [1, 0, 'gory', 0], [0, 1, 'polarny', 0], [1, 1, 'plytkie_morze', 0], [2, 0, 'pustynia', 0]], 'only-excluded');
addMap([[0, 0, 'laka', 1], [1, 0, 'rownina', 1], [2, 0, 'wzgorza', 1]], 'all-owned');
addMap([[3, -2, 'laka', 0]], 'one-land');
addMap([[0, 0, 'laka', 0], [1, 0, 'rownina', 0], [2, 0, 'wzgorza', 0], [3, 0, 'laka', 0]], 'four-land-line');
addMap([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((r) => [0, r, 'laka', 0]), 'line11');
addMap([[0, 0, 'laka', 0], [1, 0, 'pustynia', 0], [2, 0, 'wzgorza', 1], [3, 0, 'gory', 0], [4, 0, 'polarny', 0], [5, 0, 'morze', 0], [6, 0, 'plytkie_morze', 0], [7, 0, 'rownina', 0]], 'one-of-each');
addMap(shuffled([[-10, 5, 'laka', 0], [-2, 3, 'rownina', 0], [3, -7, 'wzgorza', 0], [-2, -3, 'wzgorza', 0], [10, 10, 'laka', 0], [9, 11, 'laka', 0], [-2, 10, 'laka', 0], [100, -1, 'laka', 0], [-100, 1, 'laka', 0], [2, 2, 'laka', 0]]), 'neg-coords');
for (let i = 0; i < 14; i++) addMap(hexMap(ri(2, 8), pick([0, 0.1, 0.4]), pick([0, 0.05, 0.2])), 'small');
for (const s of SEEDS) {
  seedRng(s ^ 0x55);
  addMap(rectMap(30, 22, pick([0, 0.08])), 'rect');
  addMap(shuffled(rectMap(26, 20, 0.05)), 'rect-shuffled');
  addMap(rectMap(12, 9, 0), 'rect-small');
}
seedRng(SEEDS[1] ^ 0x77);
addMap(rectMap(168, 120, 0.03), 'big');

// ---- helpery zapisu liczb ---------------------------------------------------------------------
const enc = (x) => (Number.isFinite(x) ? x : Number.isNaN(x) ? 'NaN' : x > 0 ? 'Infinity' : '-Infinity');
const f64 = new Float64Array(1);
const u64 = new BigUint64Array(f64.buffer);
const bits = (x) => { f64[0] = x; return u64[0].toString(16).padStart(16, '0'); };
const encOpts = (o) => {
  if (o === null) return null;
  const out = {};
  for (const [k, v] of Object.entries(o)) out[k] = enc(v);
  return out;
};

// ---- przypadki placeVillages ----------------------------------------------------------------
const SEED_VALUES = [0, 1, 12345, 0xffffffff, -5, 2 ** 33 + 7, 3000000000, 1.5, 0x9e3779b9, 0x85ebca6b, -2147483648, 1e20, -1e10, 0.9, 4294967296, 2147483648, NaN, Infinity, -Infinity, 2 ** 53 + 2, -(2 ** 32) - 3];
const OPTS = [
  null, {}, { targetCount: 0 }, { targetCount: 1 }, { targetCount: 5 }, { targetCount: 12 }, { targetCount: 40 }, { targetCount: 500 },
  { targetCount: 3.9 }, { targetCount: -4 }, { targetCount: NaN }, { targetCount: Infinity }, { targetCount: -Infinity },
  { minDistFromCity: 0 }, { minDistFromCity: 1 }, { minDistFromCity: 5 }, { minDistFromCity: 2.5, targetCount: 30 }, { minDistFromCity: Infinity },
  { spacing: 0 }, { spacing: 1 }, { spacing: 2 }, { spacing: 5 }, { spacing: 3.5, targetCount: 20 }, { spacing: -1, targetCount: 15 }, { spacing: NaN, targetCount: 10 },
  { landHexPerVillage: 1 }, { landHexPerVillage: 7 }, { landHexPerVillage: 0 }, { landHexPerVillage: 20, targetCount: NaN }, { landHexPerVillage: 1000 },
  { landHexPerVillage: 3, spacing: 4, minDistFromCity: 4 }, { targetCount: 8, spacing: 2, minDistFromCity: 2 },
];

function randomSites(rows, n, forbidDup) {
  const out = [];
  if (rows.length === 0 || n === 0) return out;
  for (let k = 0; k < n; k++) {
    const row = pick(rows);
    out.push({ q: row[0] + (rnd() < 0.15 ? ri(-3, 3) : 0), r: row[1] + (rnd() < 0.15 ? ri(-3, 3) : 0) });
  }
  return out;
}

const cases = [];
function runCase(mi, seed, opts, nCities, nCamps) {
  const rows = maps[mi].rows;
  const hexes = buildHexes(rows);
  const cities = randomSites(rows, nCities);
  const camps = randomSites(rows, nCamps);
  globalThis.__rc = 0;
  const out = opts === null
    ? web.placeVillages(hexes, cities, camps, seed)
    : web.placeVillages(hexes, cities, camps, seed, opts);
  const rc = globalThis.__rc;
  cases.push({ map: mi, seed: enc(seed), cities, camps, opts: encOpts(opts), rc, out: out.map((p) => [p.q, p.r]) });
}

for (let mi = 0; mi < maps.length; mi++) {
  const kind = maps[mi].kind;
  if (kind === 'big') {
    for (const s of [SEEDS[0], 0, -5, 1.5]) runCase(mi, s, null, 6, 3);
    runCase(mi, SEEDS[1], { targetCount: 300 }, 24, 10);
    runCase(mi, SEEDS[2], { targetCount: 2000, spacing: 2, minDistFromCity: 2 }, 12, 0);
    runCase(mi, SEEDS[0], { landHexPerVillage: 50 }, 12, 4);
    continue;
  }
  const reps = ['small', 'rect', 'rect-shuffled', 'rect-small'].includes(kind) ? 11 : 6;
  for (let k = 0; k < reps; k++) runCase(mi, pick(SEED_VALUES), pick(OPTS), ri(0, 6), ri(0, 4));
  // zawsze: ustawienia domyslne dla kilku ziaren, z miastami/obozami i bez
  for (const s of [0, 1, SEEDS[0]]) runCase(mi, s, null, ri(0, 4), ri(0, 3));
  runCase(mi, SEEDS[1], { targetCount: 1000 }, 0, 0);
}

// ---- przypadki funkcji liczbowych (bity f64) --------------------------------------------------
const NUMS = [0, 1, 2, 3, 5, 12, 100, 1e6, -1, -7, 0.4, 0.5, 1.5, 2.999, -0.5, -0, 1e20, 2 ** 53, NaN, Infinity, -Infinity, 12.7];
const fn = [];
for (const a of NUMS) for (const b of NUMS) fn.push({ f: 'expected', a: enc(a), b: enc(b), out: bits(web.expectedStartCityCount(a, b)) });
for (const d of [undefined, 'easy', 'normal', 'hard']) {
  fn.push({ f: 'mult', d: d ?? null, out: bits(web.villageHutsPerCityMultiplier(d)) });
  for (const a of NUMS) fn.push({ f: 'target', a: enc(a), d: d ?? null, out: bits(web.targetVillageHutCount(a, d)) });
}
const consts = {
  landHexPerVillage: web.VILLAGE_LAND_HEX_PER_VILLAGE,
  minDistFromCity: web.VILLAGE_MIN_DIST_FROM_CITY,
  minSpacing: web.VILLAGE_MIN_SPACING,
  hutsPerCity: web.VILLAGE_HUTS_PER_CITY,
};

const outObj = { pin: PIN, maps: maps.map((m) => ({ kind: m.kind, rows: m.rows })), cases, fn, consts };
fs.writeFileSync(outArg, JSON.stringify(outObj));
console.log(`maps=${maps.length} cases=${cases.length} fn=${fn.length}`);

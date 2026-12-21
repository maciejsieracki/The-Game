// P6.M08-A - generator wektorow z URUCHOMIONEGO kodu weba (pin 07d2fbd72).
//
// Uzycie (katalog tymczasowy poza repo, zakaz buildu w gra/):
//   git archive -o <DIR>/pin.tar 07d2fbd72 gra/src gra/data ; tar -x -f <DIR>/pin.tar -C <DIR>
//   node --experimental-strip-types gen_m08_vectors.mjs <DIR>/gra/src/map/gen-helpers.ts \
//        <DIR>/gra/src/types/hex.ts <DIR>/gra/data/map-gen-params.json <wyjscie.json>
//
// Skrypt wyciaga DOSLOWNIE tekst funkcji/blokow z pinu (po nazwie, do domykajacej klamry na poziomie zerowym);
// cały blok zloz (`export type HexWithZloze` .. przed `export function ensureDepositGridCoverage`, czyli
// gen-helpers.ts:12080-12474 w pinie) jest wyciety jednym kawalkiem. JEDYNA zmiana tekstu weba: licznik wywolan
// `rand()` strumienia `placeDeposits` (wstawka `globalThis.__rc++` w `mulberry32`), bez wplywu na wynik.
// `mapGenAllDepositRarities` (map-gen-params-loader.ts:245) to atrapa z FALLBACK + `deposit_rules` z pliku danych.
// Pokryte: placeDeposits (wiele ziaren/mnoznikow/regul), predykaty regul, hexCanAcceptDeposit,
// hexCarriesDepositType, cellCarriesDepositType, prepareTerrainForDeposit (10 id), pickDepositBootstrapHex,
// pickDepositForceHex, forceDepositInCell, cellHasForest, depositGridCoverageRatio.
// `rand()` funkcji wymuszania = mulberry32 z ziarna przypadku + licznik wywolan (`rc`).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const SEEDS = [0x6d08a001, 0x6d08a002, 0x6d08a003];
const PIN = '07d2fbd72';

const [, , srcArg, hexArg, dataArg, outArg] = process.argv;
if (!srcArg || !hexArg || !dataArg || !outArg) {
  console.error('usage: node --experimental-strip-types gen_m08_vectors.mjs <gen-helpers.ts> <types/hex.ts> <map-gen-params.json> <out.json>');
  process.exit(2);
}

const lines = fs.readFileSync(srcArg, 'utf8').split('\n');
const hexSrc = fs.readFileSync(hexArg, 'utf8');
const paramsRaw = JSON.parse(fs.readFileSync(dataArg, 'utf8'));

function extractFrom(prefix, kind) {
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
const extract = (prefix, kind) => extractFrom(prefix, kind);

function enumStub(name) {
  const s = hexSrc.indexOf(`export enum ${name} {`);
  if (s < 0) throw new Error(`brak enum ${name}`);
  const body = hexSrc.slice(s, hexSrc.indexOf('}', s));
  const e = {};
  for (const m of body.matchAll(/(\w+)\s*=\s*'([^']+)'/g)) e[m[1]] = m[2];
  return { stub: `const ${name} = ${JSON.stringify(e)};`, map: e };
}
const tb = enumStub('TerenBazowy');
const nk = enumStub('Nakladka');

// blok zloz: od `export type HexWithZloze` do (bez) `export function ensureDepositGridCoverage`
const iBlockStart = lines.findIndex((l) => l.startsWith('export type HexWithZloze'));
const iBlockEnd = lines.findIndex((l) => l.startsWith('export function ensureDepositGridCoverage'));
if (iBlockStart < 0 || iBlockEnd < 0) throw new Error('brak bloku zloz');
// cofnij sie przed komentarz dokumentacyjny `/** ... */` poprzedzajacy typ (zachowuje caly blok)
let blockStartLine = iBlockStart;
while (blockStartLine > 0 && !lines[blockStartLine - 1].startsWith('// ====')) blockStartLine--;
const depositBlock = lines.slice(blockStartLine, iBlockEnd).join('\n')
  // typy: usuniecie anotacji TS nieobslugiwanych przez strip-types? (strip-types usuwa typy) - bez zmian
  ;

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
  extract('export function hexKey', 'fn'),
  extract('function parseHexKey', 'fn'),
  extract('function isWaterTerrainLocal', 'fn'),
  extract('export function isDryLandTerrain', 'fn'),
  extract('function countMorseNeighbors', 'fn'),
  extract('function isCoastalLandHex(', 'fn'),
  mulberryText,
  extract('export function landHexesByCoverageCell', 'fn'),
  extract('export function minLandHexesForFairPlayCell', 'fn'),
  extract('export function minLandHexesForReliefCell', 'fn'),
  extract('function eligibleReliefLandCount', 'fn'),
  extract('function eligibleDepositLandCount', 'fn'),
  extract('function cellCanHostDepositPackage', 'fn'),
  depositBlock,
].map((s) => s.replace(/^function /m, 'export function ').replace(/^const (BASE_DEPOSIT_RULES|_depositRarities)/m, 'export const $1'));

// eksport prywatnych funkcji bloku zloz (kazda zaczyna sie od `function ` w kolumnie 0)
let program = parts.join('\n\n') + '\n';
program = program.replace(/^function /gm, 'export function ');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'm08-a-'));
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}\n');
const tsFile = path.join(tmp, 'web-m08.ts');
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

// rand() przypadku (strumien mulberry32 z ziarna) + licznik
function makeRand(seed) {
  let s = seed >>> 0;
  const st2 = { n: 0 };
  const fn = () => {
    st2.n++;
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return { fn, st: st2 };
}

const TERRAIN_KEYS = ['morze', 'plytkie_morze', 'laka', 'rownina', 'pustynia', 'wzgorza', 'gory', 'polarny'];
const OVERLAYS = ['brak', 'las', 'zloze_gliny', 'zloze_rudy', 'zloze_konia', 'zloze_owiec', 'zloze_bydla', 'zloze_lamy'];
const DEP_IDS = ['miedz', 'zelazo', 'glina', 'konie', 'wegiel', 'owce', 'bydlo', 'sol', 'zloto', 'cyna'];
const RULE_IDS = web.DEPOSIT_RULES.map((r) => r.id);

// wiersz: [q, r, terrainKey, overlayKey, zloze|null, minEra|null, river 0/1]
const PRESET_ZLOZA = ['miedz', 'zelazo', 'sol', 'glina', 'Miedz', ' zelazo ', 'ZELAZO', '', 'zloto', 'owce'];

function rowTerrain(landBias) {
  const u = rnd();
  if (u < 0.10) return 'morze';
  if (u < 0.16) return 'plytkie_morze';
  if (landBias) return pick(['laka', 'laka', 'rownina', 'rownina', 'pustynia', 'wzgorza', 'wzgorza', 'gory', 'gory', 'polarny']);
  return pick(TERRAIN_KEYS);
}
function rowOverlay() {
  const u = rnd();
  if (u < 0.55) return 'brak';
  if (u < 0.80) return 'las';
  return pick(OVERLAYS.slice(2));
}
function presetZloze() {
  if (rnd() < 0.06) return pick(PRESET_ZLOZA);
  return null;
}
function presetMinEra() {
  const u = rnd();
  if (u < 0.85) return null;
  return pick([0, 1, 2, 3, 5]);
}

function smallMap() {
  const rows = [];
  const R = 4;
  for (let q = -R; q <= R; q++) {
    for (let r = -R; r <= R; r++) {
      if (Math.abs(q + r) > R) continue;
      if (rnd() < 0.05) continue;
      rows.push([q, r, rowTerrain(false), rowOverlay(), presetZloze(), presetMinEra(), rnd() < 0.18 ? 1 : 0]);
    }
  }
  return rows;
}

// mapa prostokatna w x h: morze na brzegu (wybrzeze dla soli), srodek ladowy z jeziorami
function rectMap(w, h, riverP) {
  const rows = [];
  for (let r = 0; r < h; r++) {
    for (let q = 0; q < w; q++) {
      const edge = q < 3 || r < 3 || q >= w - 3 || r >= h - 3;
      let t;
      if (edge) t = rnd() < 0.4 ? 'plytkie_morze' : 'morze';
      else t = rowTerrain(true);
      const ov = t === 'morze' || t === 'plytkie_morze' ? (rnd() < 0.02 ? 'las' : 'brak') : rowOverlay();
      rows.push([q, r, t, ov, presetZloze(), presetMinEra(), !edge && rnd() < riverP ? 1 : 0]);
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
    const h = {
      coords: { q, r }, q, r,
      terenBazowy: t,
    };
    h.nakladka = n;
    if (z !== null) h.zloze = z;
    if (me !== null) h.zlozeMinEra = me;
    h.rzeka = rz ? { obecna: true, krawedzie: [0] } : { obecna: false, krawedzie: [] };
    hexes[`${q},${r}`] = h;
  }
  return hexes;
}

const snapRow = (h) => [
  h.terenBazowy, h.nakladka,
  h.zloze === undefined ? null : h.zloze,
  h.zlozeMinEra === undefined ? null : String(h.zlozeMinEra),
];
function snapshot(hexes, keys) { return keys.map((k) => snapRow(hexes[k])); }
function diff(before, after) {
  const d = [];
  for (let i = 0; i < before.length; i++) {
    if (JSON.stringify(before[i]) !== JSON.stringify(after[i])) d.push([i, ...after[i]]);
  }
  return d;
}

// ---- mapy ------------------------------------------------------------------------------------
const maps = [];
function addMap(rows, kind) { maps.push({ kind, rows }); return maps.length - 1; }

seedRng(SEEDS[0]);
for (let i = 0; i < 18; i++) addMap(smallMap(), 'small');
for (const s of SEEDS) {
  seedRng(s ^ 0x55);
  addMap(rectMap(30, 22, 0.16), 'rect');
  addMap(shuffled(rectMap(26, 20, 0.30)), 'rect-shuffled');
}
seedRng(SEEDS[1] ^ 0x77);
const BIG = addMap(rectMap(168, 120, 0.05), 'big');

// ---- przypadki -------------------------------------------------------------------------------
const cases = [];
const ratioOf = (x) => String(x);

function runPlace(mi, seed, rm, bm, ruleOverrides) {
  const rows = maps[mi].rows;
  const hexes = buildHexes(rows);
  const keys = rows.map((r) => `${r[0]},${r[1]}`);
  const before = snapshot(hexes, keys);
  let rules;
  if (ruleOverrides) {
    rules = ruleOverrides.map(([id, rar]) => ({ ...web.DEPOSIT_RULES.find((r) => r.id === id), rarity: rar }));
  }
  globalThis.__rc = 0;
  const counts = rules === undefined
    ? web.placeDeposits(hexes, seed, undefined, rm, bm)
    : web.placeDeposits(hexes, seed, rules, rm, bm);
  const rc = globalThis.__rc;
  const after = snapshot(hexes, keys);
  return {
    fn: 'placeDeposits', map: mi, seed, rm, bm, rules: ruleOverrides ?? null,
    counts: Object.entries(counts), rc, diff: diff(before, after),
  };
}

const SEED_VALUES = [0, 1, 12345, 0xffffffff, -5, 2 ** 33 + 7, 3000000000, 1.5, 0x9e3779b9];
for (let mi = 0; mi < maps.length; mi++) {
  if (maps[mi].kind === 'big') continue;
  const reps = maps[mi].kind === 'small' ? 2 : 3;
  for (let k = 0; k < reps; k++) {
    const seed = pick(SEED_VALUES);
    const rm = pick([1, 1, 2.5, 0.5, 4]);
    const bm = pick([1, 1, 0.7, 3, 10]);
    cases.push(runPlace(mi, seed, rm, bm, undefined));
  }
  // reguly niestandardowe: odwrocona kolejnosc, rzadkosc 1 (rzut zawsze udany), tylko sol, tylko glina
  cases.push(runPlace(mi, 777 + mi, 1, 1, [['sol', 1], ['miedz', 1], ['glina', 0.5]]));
  cases.push(runPlace(mi, 31 + mi, 1, 1, [['zloto', 0.9], ['cyna', 1], ['wegiel', 1], ['konie', 0.3], ['zelazo', 1]]));
}
cases.push(runPlace(BIG, 20261221, 1, 1, undefined));
cases.push(runPlace(BIG, 4242, 3, 1, undefined));

// predykaty regul (po mapie)
for (let mi = 0; mi < maps.length; mi++) {
  if (maps[mi].kind === 'big') continue;
  const rows = maps[mi].rows;
  const hexes = buildHexes(rows);
  const keys = rows.map((r) => `${r[0]},${r[1]}`);
  const allowed = RULE_IDS.map((id) => {
    const rule = web.DEPOSIT_RULES.find((r) => r.id === id);
    return keys.map((k) => (rule.allowedOn(hexes[k]) ? '1' : '0')).join('');
  });
  const coastal = keys.map((k) => (web.isCoastalLandHex(hexes, hexes[k].q, hexes[k].r) ? '1' : '0')).join('');
  const canAccept = RULE_IDS.map((id) => {
    const rule = web.DEPOSIT_RULES.find((r) => r.id === id);
    return keys.map((k) => (web.hexCanAcceptDeposit(hexes[k], rule) ? '1' : '0')).join('');
  });
  const carries = DEP_IDS.map((id) => keys.map((k) => {
    try { return web.hexCarriesDepositType(hexes[k], id) ? '1' : '0'; } catch { return 'E'; }
  }).join(''));
  const blocks = OVERLAYS.map((o) => (web.nakladkaBlocksDepositSpawn(o) ? '1' : '0')).join('');
  cases.push({ fn: 'predicates', map: mi, ruleIds: RULE_IDS, allowed, coastal, canAccept, carries, blocks });
}

// helper: losowa komorka (lista [q,r], takze brakujace w mapie i woda)
function randomCell(mi) {
  const rows = maps[mi].rows;
  const n = ri(1, Math.min(14, rows.length));
  const cell = [];
  for (let i = 0; i < n; i++) {
    if (rnd() < 0.06) cell.push([ri(-20, 200), ri(-20, 130)]);
    else { const r = pick(rows); cell.push([r[0], r[1]]); }
  }
  return cell;
}
function rowsKeys(mi) { return maps[mi].rows.map((r) => `${r[0]},${r[1]}`); }

function synthRule(id) {
  const found = web.DEPOSIT_RULES.find((r) => r.id === id);
  if (found) return found;
  return { id, nakladka: null, allowedOn: () => true, rarity: 0 };
}

for (let mi = 0; mi < maps.length; mi++) {
  if (maps[mi].kind === 'big') continue;
  const keys = rowsKeys(mi);
  const reps = maps[mi].kind === 'small' ? 5 : 8;
  for (let rep = 0; rep < reps; rep++) {
    const cell = randomCell(mi);
    const seed = (SEEDS[rep % 3] + mi * 977 + rep) >>> 0;

    // cellCarriesDepositType + cellHasForest
    {
      const hexes = buildHexes(maps[mi].rows);
      const res = DEP_IDS.map((id) => { try { return web.cellCarriesDepositType(cell, hexes, id) ? '1' : '0'; } catch { return 'E'; } });
      cases.push({ fn: 'cellCarries', map: mi, cell, res, forest: web.cellHasForest(cell, hexes) });
    }
    // prepareTerrainForDeposit: 10 id na pierwszym heksie komorki (lub losowym)
    {
      const [q, r] = cell[0];
      const out = DEP_IDS.map((id) => {
        const hexes = buildHexes(maps[mi].rows);
        const h = hexes[`${q},${r}`];
        if (!h) return null;
        web.prepareTerrainForDeposit(h, synthRule(id));
        return snapRow(h);
      });
      cases.push({ fn: 'prepareTerrain', map: mi, q, r, out });
    }
    // pickDepositBootstrapHex / pickDepositForceHex / forceDepositInCell
    for (const id of DEP_IDS) {
      for (const which of ['bootstrap', 'force', 'inCell']) {
        const hexes = buildHexes(maps[mi].rows);
        const before = snapshot(hexes, keys);
        const rg = makeRand(seed + DEP_IDS.indexOf(id));
        let result;
        try {
          if (which === 'bootstrap') result = web.pickDepositBootstrapHex(cell, hexes, synthRule(id), rg.fn);
          else if (which === 'force') result = web.pickDepositForceHex(cell, hexes, synthRule(id), rg.fn);
          else result = web.forceDepositInCell(cell, hexes, id, rg.fn);
        } catch { result = 'E'; }
        const after = snapshot(hexes, keys);
        cases.push({
          fn: which, map: mi, cell, id, seed: seed + DEP_IDS.indexOf(id), result: result ?? null,
          rc: rg.st.n, diff: diff(before, after),
        });
      }
    }
  }
}

// forceDepositInCell wielokrotnie w tej samej komorce (pakiet fair play) na mapach prostokatnych
for (let mi = 0; mi < maps.length; mi++) {
  if (maps[mi].kind !== 'rect' && maps[mi].kind !== 'rect-shuffled') continue;
  const keys = rowsKeys(mi);
  const hexes = buildHexes(maps[mi].rows);
  const before = snapshot(hexes, keys);
  const massKeys = keys.filter((k) => !web.isWaterTerrainLocal(hexes[k].terenBazowy));
  const cellSize = pick([4, 5, 6, 8]);
  const cells = [...web.landHexesByCoverageCell(new Set(massKeys), cellSize).values()];
  const rg = makeRand(SEEDS[mi % 3] + mi);
  const trace = [];
  for (const land of cells) {
    for (const id of web.FAIR_PLAY_DEPOSIT_IDS) {
      trace.push(web.forceDepositInCell(land, hexes, id, rg.fn) ? 1 : 0);
    }
  }
  const after = snapshot(hexes, keys);
  const ratio = web.depositGridCoverageRatio(massKeys, hexes, cellSize);
  cases.push({
    fn: 'forceAllCells', map: mi, cellSize, seed: SEEDS[mi % 3] + mi, massKeys: null, trace, rc: rg.st.n,
    diff: diff(before, after), ratio: ratioOf(ratio),
  });
}

// depositGridCoverageRatio: po placeDeposits, rozne cellSize / required / duplikaty
for (let mi = 0; mi < maps.length; mi++) {
  const kind = maps[mi].kind;
  if (kind === 'small') continue;
  const keys = rowsKeys(mi);
  for (const cellSize of (kind === 'big' ? [6, 12] : [2, 3, 4, 5, 8])) {
    for (const mode of ['default', 'custom', 'dups', 'dupsAll', 'owce', 'empty', 'before']) {
      const hexes = buildHexes(maps[mi].rows);
      if (mode !== 'before') web.placeDeposits(hexes, 99 + mi, undefined, mode === 'custom' ? 6 : 3, 4);
      let massKeys = keys.filter((k) => !web.isWaterTerrainLocal(hexes[k].terenBazowy));
      if (mode === 'dups') massKeys = massKeys.concat(massKeys.slice(0, 25), massKeys.slice(-10));
      if (mode === 'dupsAll') massKeys = massKeys.concat(massKeys);
      let required;
      if (mode === 'custom') required = ['konie', 'sol', 'zloto'];
      else if (mode === 'owce') required = ['zelazo', 'owce'];
      else if (mode === 'empty') required = [];
      let ratio;
      try {
        ratio = ratioOf(required === undefined
          ? web.depositGridCoverageRatio(massKeys, hexes, cellSize)
          : web.depositGridCoverageRatio(massKeys, hexes, cellSize, required));
      } catch { ratio = 'E'; }
      // stan wejsciowy: ten sam, zrekonstruowany po stronie Rust przez placeDeposits (to samo ziarno) albo "before"
      cases.push({
        fn: 'ratio', map: mi, cellSize, mode, placeSeed: mode === 'before' ? null : 99 + mi,
        placeRm: mode === 'custom' ? 6 : 3, placeBm: 4, massKeys: kind === 'big' ? null : massKeys,
        required: required ?? null, ratio,
      });
    }
  }
}

// stale
const consts = {
  fairPlay: [...web.FAIR_PLAY_DEPOSIT_IDS],
  rarities: web.DEPOSIT_RULES.map((r) => [r.id, String(r.rarity), r.requiresCoastalLand === true, r.nakladka]),
  hasPresetEmpty: true,
};

const outObj = {
  pin: PIN,
  maps: maps.map((m) => ({ kind: m.kind, rows: m.rows })),
  consts,
  cases,
};
fs.writeFileSync(outArg, JSON.stringify(outObj));
console.log(`maps=${maps.length} cases=${cases.length}`);

// D5-152 OBOZY-PARYTET-SEEDY: vector generator for barbarian camps taken from the WEB code.
//
// Source of truth: `gra/src/game/barbarians.ts` at the pin (default 07d2fbd72), read ONLY via
// `git show <pin>:<path>`. The functions `spawnCamps`, `tickCamps` and their helpers are extracted
// from the TypeScript AST and transpiled; nothing is re-typed by hand. Helpers that live in other
// web modules (`hexDistance`, `keyOf`, `isWaterTerrain` from units/setup.ts; `TerenBazowy` from
// types/hex.ts) are extracted the same way.
//
// Run (from anywhere; the TypeScript module is taken from TYPESCRIPT_MODULE, or from the
// frontend node_modules when present):
//   node rust-port/engine/tests/barbarian_camps_gen_web_vectors.mjs [--pin <sha>] > rust-port/engine/tests/fixtures/barbarian_camps_web_vectors_07d2fbd72.json
//
// The output JSON carries the complete input (tiles, cities, camps, units, params) AND the web
// output for each case. The Rust test reads the same JSON, so the inputs cannot drift apart.

import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..', '..');
const frontend = path.join(repo, 'src-tauri', 'frontend-v2');
const require = createRequire(import.meta.url);

const pinFlag = process.argv.indexOf('--pin');
const PIN = pinFlag >= 0 ? process.argv[pinFlag + 1] : '07d2fbd72';
const tsModule =
  process.env.TYPESCRIPT_MODULE ?? path.join(frontend, 'node_modules', 'typescript');
const ts = require(tsModule);

function show(rel) {
  return execFileSync('git', ['-C', repo, 'show', `${PIN}:${rel}`], {
    maxBuffer: 1 << 28,
  }).toString('utf8');
}

// Extracts the named top-level declarations (function, const, enum) from a web file and returns
// transpiled JavaScript with `export` removed. Missing names are an error, never a silent skip.
function extract(rel, names) {
  const text = show(rel);
  const sf = ts.createSourceFile(path.basename(rel), text, ts.ScriptTarget.ES2020, true);
  const wanted = new Set(names);
  const found = new Set();
  const parts = [];
  for (const st of sf.statements) {
    let name;
    if (ts.isFunctionDeclaration(st) || ts.isEnumDeclaration(st)) name = st.name?.text;
    else if (ts.isVariableStatement(st)) {
      const d = st.declarationList.declarations[0];
      name = d && d.name.getText(sf);
    }
    if (name && wanted.has(name)) {
      found.add(name);
      parts.push(st.getText(sf).replace(/^export /, ''));
    }
  }
  const missing = names.filter(n => !found.has(n));
  if (missing.length) throw new Error(`${rel}: not found: ${missing.join(', ')}`);
  return parts.join('\n');
}

const js = (code) =>
  ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.None, target: ts.ScriptTarget.ES2020 },
  }).outputText;

const helpers = [
  js(extract('gra/src/units/setup.ts', ['hexDistance', 'keyOf', 'isWaterTerrain'])),
  js(extract('gra/src/types/hex.ts', ['TerenBazowy'])),
].join('\n');

const barbSrc = extract('gra/src/game/barbarians.ts', [
  'HEX_NEIGHBORS',
  'lcgNext',
  'isImpassableTerrain',
  'campHexIsCleared',
  'isFreeLand',
  'freeAdjacentHex',
  'freeAdjacentWaterHex',
  'countCampLivingUnits',
  'spawnCamps',
  'tickCamps',
]);

const web = new Function(
  `${helpers}\n${js(barbSrc)}\nreturn { spawnCamps, tickCamps, TerenBazowy };`,
)();
const { spawnCamps, tickCamps, TerenBazowy: T } = web;

// Flat camp parameters (the same values are set explicitly on the Rust side).
const PARAMS = {
  startTurn: 5,
  maxCamps: 3,
  minDistFromCity: 3,
  campSpacing: 4,
  spawnInterval: 2,
  unitsPerCamp: 2,
  campControlRadius: 2,
  aggroRadius: 6,
  retreatHpFrac: 0.3,
  unitTypeId: 'Wojownik',
  orphanedChaseTurnLimit: 10,
};

// Deterministic terrain from (seed, q, r). Every base terrain of the web, including
// Polarny (tundra), is produced so that the comparison covers all of them.
function hash3(seed, q, r) {
  let h = (seed ^ Math.imul(q, 73856093) ^ Math.imul(r, 19349663)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}
function terrainFor(seed, q, r, noTundra = false) {
  const m = hash3(seed, q, r) % 20;
  if (m === 0) return T.Morze;
  if (m === 1) return T.PlytkieMorze;
  if (m === 2) return T.Gory;
  if (m === 3 || m === 4) return noTundra ? T.Rownina : T.Polarny;
  if (m === 5) return T.Pustynia;
  if (m === 6 || m === 7) return T.Wzgorza;
  if (m === 8) return T.Laka;
  return T.Rownina;
}
function ownerFor(seed, q, r) {
  return (hash3(seed ^ 0x9e3779b9, q, r) >>> 8) % 13 === 0 ? 1 : null;
}

// Builds a web GameMap. `order` sets the insertion order of `hexes`, which the web code depends on
// (Object.keys order drives the candidate shuffle in spawnCamps).
function buildMap(tiles, order) {
  const hexes = {};
  const list = order === 'r-outer' ? [...tiles].sort((a, b) => a.r - b.r || a.q - b.q) : tiles;
  for (const t of list) {
    hexes[`${t.q},${t.r}`] = {
      coords: { q: t.q, r: t.r },
      terenBazowy: t.terrain,
      wlasciciel: t.owner,
    };
  }
  return { hexes };
}

function rectTiles(seed, qMin, qMax, rMin, rMax, flat, noTundra = false) {
  const out = [];
  for (let q = qMin; q <= qMax; q++) {
    for (let r = rMin; r <= rMax; r++) {
      out.push({
        q,
        r,
        terrain: flat ? T.Rownina : terrainFor(seed, q, r, noTundra),
        owner: flat ? null : ownerFor(seed, q, r),
      });
    }
  }
  return out;
}

const SEEDS = [1, 42, 7777, 2654435769, 4000000000];
const cases = [];

// Group A: spawn placement on mixed terrain, insertion order q-outer (same as the Rust BTreeMap order).
for (const seed of SEEDS) {
  const tiles = rectTiles(seed, -8, 8, -6, 6, false);
  const cities = [{ id: 7, q: 0, r: 0 }, { id: 8, q: -6, r: 4 }];
  cases.push({
    kind: 'spawn',
    name: `spawn-mixed-seed-${seed}`,
    seed,
    order: 'q-outer',
    tiles,
    cities,
    existing: [],
    params: PARAMS,
  });
}

// Group A2: the same seeds without Polarny (tundra). Isolates candidate order, shuffle and spacing:
// with tundra present the candidate list differs (web isImpassableTerrain excludes only water and
// Gory), so the shuffle maps to different hexes. See the known-divergence test on the Rust side.
for (const seed of SEEDS) {
  cases.push({
    kind: 'spawn',
    name: `spawn-no-tundra-seed-${seed}`,
    seed,
    order: 'q-outer',
    tiles: rectTiles(seed, -8, 8, -6, 6, false, true),
    cities: [{ id: 7, q: 0, r: 0 }, { id: 8, q: -6, r: 4 }],
    existing: [],
    params: PARAMS,
  });
}

// Group B: the same seed with the reverse insertion order, to record the web's dependence on it.
cases.push({
  kind: 'spawn',
  name: 'spawn-no-tundra-seed-42-r-outer-insertion',
  seed: 42,
  order: 'r-outer',
  tiles: rectTiles(42, -8, 8, -6, 6, false, true),
  cities: [{ id: 7, q: 0, r: 0 }, { id: 8, q: -6, r: 4 }],
  existing: [],
  params: PARAMS,
});

// Group C: existing camps reduce the free slots and constrain spacing.
cases.push({
  kind: 'spawn',
  name: 'spawn-with-existing-camp-no-tundra-seed-7777',
  seed: 7777,
  order: 'q-outer',
  tiles: rectTiles(7777, -8, 8, -6, 6, false, true),
  cities: [{ id: 7, q: 0, r: 0 }],
  existing: [{ id: 'bc_1_0', q: 5, r: 3, spawnCooldown: 0 }],
  params: PARAMS,
});

// Group D: tick cases on a flat grassland map (all land) so the ring rules are the only variable.
const flatTiles = rectTiles(0, -5, 5, -5, 5, true);
const ringUnits = [
  [1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1],
].map(([dq, dr], i) => ({ id: `f${i}`, q: dq, r: dr, owner: 0 }));
const tickCases = [
  { name: 'tick-cooldown-counts-down', camps: [{ id: 'bc_1_0', q: 0, r: 0, spawnCooldown: 2 }], barbUnits: [], allUnits: [] },
  { name: 'tick-ready-spawns-on-ring1', camps: [{ id: 'bc_1_0', q: 0, r: 0, spawnCooldown: 0 }], barbUnits: [], allUnits: [] },
  {
    name: 'tick-cap-holds-at-zero',
    camps: [{ id: 'bc_1_0', q: 0, r: 0, spawnCooldown: 0 }],
    barbUnits: [
      { id: 'b1', q: 1, r: 0, campId: 'bc_1_0' },
      { id: 'b2', q: 0, r: 1, campId: 'bc_1_0' },
    ],
    allUnits: null, // filled below with barbUnits
  },
  {
    name: 'tick-ring1-blocked-ring2-order',
    camps: [{ id: 'bc_1_0', q: 0, r: 0, spawnCooldown: 0 }],
    barbUnits: [],
    allUnits: ringUnits,
  },
  {
    name: 'tick-legacy-unit-without-camp-id-counts-by-radius',
    camps: [{ id: 'bc_1_0', q: 0, r: 0, spawnCooldown: 0 }],
    barbUnits: [{ id: 'b1', q: 2, r: 0 }, { id: 'b2', q: 0, r: 3 }],
    allUnits: null,
  },
];
for (const tc of tickCases) {
  if (tc.allUnits === null) {
    tc.allUnits = tc.barbUnits.map(u => ({ id: u.id, q: u.q, r: u.r, owner: -1 }));
  }
  cases.push({
    kind: 'tick',
    name: tc.name,
    order: 'q-outer',
    tiles: flatTiles,
    camps: tc.camps,
    barbUnits: tc.barbUnits,
    allUnits: tc.allUnits,
    params: PARAMS,
  });
}

// Group E: tick on mixed-terrain maps from every seed. The camp sits on a land hex at the origin and
// is ready to spawn, so the ring-1 candidate choice of tickCamps runs on the seeded terrain.
// The `-no-tundra` variants contain no Polarny, so they test tick logic alone. The tundra variants
// keep Polarny on the seeded map: whether they agree with the port depends on whether a Polarny hex
// is the first free ring-1 candidate, so the Rust side pins each seed's outcome explicitly and does
// not assume parity for them.
for (const seed of SEEDS) {
  for (const noTundra of [true, false]) {
    const tiles = rectTiles(seed, -5, 5, -5, 5, false, noTundra).map(t =>
      t.q === 0 && t.r === 0 ? { ...t, terrain: T.Rownina, owner: null } : t,
    );
    cases.push({
      kind: 'tick',
      name: `tick-mixed-seed-${seed}${noTundra ? '-no-tundra' : ''}`,
      order: 'q-outer',
      tiles,
      camps: [{ id: 'bc_1_0', q: 0, r: 0, spawnCooldown: 0 }],
      barbUnits: [],
      allUnits: [],
      params: PARAMS,
    });
  }
}

// Group F: ring-1 first candidate is Polarny (tundra). Web isImpassableTerrain keeps Polarny passable,
// so tickCamps picks the first neighbour in HEX_NEIGHBORS order, (+1,0), which is tundra here.
cases.push({
  kind: 'tick',
  name: 'tick-ring1-first-candidate-tundra',
  order: 'q-outer',
  tiles: flatTiles.map(t => (t.q === 1 && t.r === 0 ? { ...t, terrain: T.Polarny } : t)),
  camps: [{ id: 'bc_1_0', q: 0, r: 0, spawnCooldown: 0 }],
  barbUnits: [],
  allUnits: [],
  params: PARAMS,
});

// Group G: naval camp (web TEMAT #15). Web tickCamps spawns on the adjacent water hex (+1,0) and keeps
// the camp; the Rust tick_camps skips naval camps entirely (legacy save data).
cases.push({
  kind: 'tick',
  name: 'tick-naval-camp-spawns-on-adjacent-water',
  order: 'q-outer',
  tiles: flatTiles.map(t => (t.q === 1 && t.r === 0 ? { ...t, terrain: T.PlytkieMorze } : t)),
  camps: [{ id: 'bc_1_0', q: 0, r: 0, spawnCooldown: 0, naval: true }],
  barbUnits: [],
  allUnits: [],
  params: PARAMS,
});

// Run the web code for every case and attach its output.
for (const c of cases) {
  const map = buildMap(c.tiles, c.order);
  if (c.kind === 'spawn') {
    const cityLike = c.cities.map(x => ({ q: x.q, r: x.r }));
    const out = spawnCamps(map, c.existing, cityLike, c.params, c.seed);
    c.web = { camps: out.map(x => ({ id: x.id, q: x.q, r: x.r, spawnCooldown: x.spawnCooldown })) };
  } else {
    const out = tickCamps(c.camps, c.barbUnits, c.allUnits, map, c.params);
    c.web = {
      camps: out.camps.map(x => ({ id: x.id, q: x.q, r: x.r, spawnCooldown: x.spawnCooldown })),
      spawns: out.spawns.map(s => ({ campId: s.campId, q: s.q, r: s.r, typeId: s.typeId, embarked: s.embarked === true })),
    };
  }
}

process.stdout.write(
  `${JSON.stringify(
    {
      pin: PIN,
      note: 'Generated by rust-port/engine/tests/barbarian_camps_gen_web_vectors.mjs from gra/src/game/barbarians.ts at the pin. Do not edit by hand.',
      cases: cases.map(({ kind, name, seed, order, tiles, cities, existing, camps, barbUnits, allUnits, params, web }) => ({
        kind, name, seed: seed ?? null, order, tiles, cities: cities ?? null,
        existing: existing ?? null, camps: camps ?? null, barbUnits: barbUnits ?? null,
        allUnits: allUnits ?? null, params, web,
      })),
    },
    null,
    1,
  )}\n`,
);

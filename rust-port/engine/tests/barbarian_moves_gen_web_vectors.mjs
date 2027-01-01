// D5-153 BARBARZYNCY-RUCH-SEEDY: vector generator for barbarian MOVEMENT and ATTACK decisions taken from the WEB code.
//
// Source of truth: `decideBarbarianMoves` in `gra/src/game/barbarians.ts` at the pin (default 07d2fbd72).
// Unlike the camp generator (AST extraction of a few functions), this one loads the real web module graph
// on demand: every relative import is read with `git archive <pin> gra/src gra/data` into a temporary tree,
// transpiled with the TypeScript compiler, and executed in Node. Nothing is re-typed by hand. Non-relative
// imports (three.js and other browser packages) are replaced by inert stubs; the decision path does not use them.
//
// Scenario: a flat map of plains (`Rownina`, movement cost 1 in both models), two barbarian camps, four
// barbarian units (one wounded, one orphaned), three static player units (one defender on a city, the rest
// free) and two player cities. Each seed runs 20 turns. Player units never move; barbarian moves are applied
// to the state, attacks remove the target. Every step records the INPUT state and the WEB commands; the Rust
// test replays the same inputs and compares its own commands with the recorded ones.
//
// Run (from anywhere; TypeScript is taken from TYPESCRIPT_MODULE or from the frontend node_modules):
//   TYPESCRIPT_MODULE=/path/to/typescript node rust-port/engine/tests/barbarian_moves_gen_web_vectors.mjs \
//     > rust-port/engine/tests/fixtures/barbarian_moves_web_vectors_07d2fbd72.json
//
// Output JSON: `params` (flat barbarian parameters), `map` (bounds, all plains) and `scenarios`, each a list of
// steps `{ turn, barbUnits, enemies, cities, camps, expected }`. The Rust test reads the same JSON.

import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..', '..');
const frontend = path.join(repo, 'src-tauri', 'frontend-v2');
const require = createRequire(import.meta.url);

const pinFlag = process.argv.indexOf('--pin');
const PIN = pinFlag >= 0 ? process.argv[pinFlag + 1] : '07d2fbd72';
const tsModule = process.env.TYPESCRIPT_MODULE ?? path.join(frontend, 'node_modules', 'typescript');
const ts = require(tsModule);

// ---------------------------------------------------------------------------
// Web module loader (transpile on demand, stub non-relative packages).
// ---------------------------------------------------------------------------

const treeRoot = fs.mkdtempSync(path.join(os.tmpdir(), `civ-barb-moves-${PIN}-`));
const archive = execFileSync('git', ['-C', repo, 'archive', PIN, 'gra/src', 'gra/data'], { maxBuffer: 1 << 30 });
execFileSync('tar', ['-x', '-C', treeRoot], { input: archive });
const SRC = path.join(treeRoot, 'gra', 'src');

function inertStub() {
  const stub = new Proxy(function () {}, {
    get: (_t, key) => (key === Symbol.toPrimitive ? () => 0 : key === 'then' ? undefined : stub),
    apply: () => stub,
    construct: () => stub,
  });
  return stub;
}

const loaded = new Map();
function loadWebModule(file) {
  if (loaded.has(file)) return loaded.get(file).exports;
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;
  const module = { exports: {} };
  loaded.set(file, module);
  const req = spec => {
    if (!spec.startsWith('.')) return inertStub();
    const base = path.resolve(path.dirname(file), spec);
    if (spec.endsWith('.json')) return JSON.parse(fs.readFileSync(base, 'utf8'));
    for (const candidate of [`${base}.ts`, path.join(base, 'index.ts')]) {
      if (fs.existsSync(candidate)) return loadWebModule(candidate);
    }
    throw new Error(`web import not found: ${spec} from ${path.relative(SRC, file)}`);
  };
  new Function('require', 'module', 'exports', '__filename', '__dirname', code)(
    req, module, module.exports, file, path.dirname(file),
  );
  return module.exports;
}

const barb = loadWebModule(path.join(SRC, 'game', 'barbarians.ts'));
const hexModule = loadWebModule(path.join(SRC, 'types', 'hex.ts'));
const T = hexModule.TerenBazowy;

// ---------------------------------------------------------------------------
// Scenario construction (deterministic per seed).
// ---------------------------------------------------------------------------

const MAP = { qMin: -4, qMax: 12, rMin: -4, rMax: 8 };
const TURNS = 20;
const PLAYER_OWNER = 0;
const SEEDS = [1, 2, 3, 4];

// Same flat parameter set the Rust test uses (values set explicitly on both sides).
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

// Small deterministic PRNG (mulberry32); the same seed always gives the same scenario.
function rngFor(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));

function buildHexes() {
  const hexes = {};
  for (let q = MAP.qMin; q <= MAP.qMax; q++) {
    for (let r = MAP.rMin; r <= MAP.rMax; r++) {
      hexes[`${q},${r}`] = { coords: { q, r }, terenBazowy: T.Rownina, rzeka: { obecna: false } };
    }
  }
  return hexes;
}

function buildInitialScenario(seed) {
  const rng = rngFor(seed * 7919 + 17);
  const occupied = new Set();
  const take = (q, r) => {
    occupied.add(`${q},${r}`);
    return { q, r };
  };
  const freeNear = (cq, cr, radius) => {
    for (let guard = 0; guard < 500; guard++) {
      const q = cq + between(rng, -radius, radius);
      const r = cr + between(rng, -radius, radius);
      if (!occupied.has(`${q},${r}`) && `${q},${r}` in hexes) return take(q, r);
    }
    throw new Error(`no free hex near ${cq},${cr}`);
  };
  const hexes = buildHexes();
  const camps = [
    { id: '1', ...take(between(rng, 0, 3), between(rng, 0, 3)), spawnCooldown: 0 },
    { id: '2', ...take(between(rng, 4, 6), between(rng, -2, 2)), spawnCooldown: 0 },
  ];
  const cities = [
    { id: '301', ...take(between(rng, 7, 10), between(rng, 0, 4)), ownerId: PLAYER_OWNER },
    { id: '302', ...take(between(rng, 7, 10), between(rng, -3, 1)), ownerId: PLAYER_OWNER },
  ];
  const barbUnits = [
    { id: '101', campId: '1', healthFrac: 1 },
    { id: '102', campId: '1', healthFrac: 0.2 },
    { id: '103', campId: '2', healthFrac: 1 },
    { id: '104', healthFrac: 1 },
  ].map(u => ({
    id: u.id,
    ownerId: -1,
    typeId: PARAMS.unitTypeId,
    category: 'military',
    ruch: 1,
    ruchLeft: 1,
    healthFrac: u.healthFrac,
    ...(u.campId !== undefined ? { campId: u.campId } : {}),
    ...freeNear(u.campId === '2' ? camps[1].q : camps[0].q, u.campId === '2' ? camps[1].r : camps[0].r, 2),
  }));
  const enemies = [
    // Defender standing on the first city hex (the city itself is already occupied in `take`).
    { id: '201', q: cities[0].q, r: cities[0].r, hp: 10, hpMax: 10 },
    { id: '202', ...freeNear(between(rng, 4, 8), between(rng, -2, 4), 1), hp: 10, hpMax: 10 },
    { id: '203', ...freeNear(between(rng, 4, 8), between(rng, -2, 4), 1), hp: 10, hpMax: 10 },
  ].map(e => ({ ...e, ownerId: PLAYER_OWNER, typeId: 'Wojownik', category: 'military', ruch: 1, ruchLeft: 1 }));
  return { hexes, barbUnits, enemies, cities, camps };
}

// ---------------------------------------------------------------------------
// Run the web decision over 20 turns; record inputs and web commands.
// ---------------------------------------------------------------------------

function snapshotUnit(u) {
  return {
    id: u.id,
    q: u.q,
    r: u.r,
    ...(u.healthFrac !== undefined ? { healthFrac: u.healthFrac } : {}),
    ...(u.campId !== undefined ? { campId: u.campId } : {}),
  };
}

function runScenario(seed) {
  const init = buildInitialScenario(seed);
  const map = { szerokoscQ: 20, wysokoscR: 14, hexes: init.hexes, seed, riverPaths: [] };
  let barbUnits = init.barbUnits;
  let enemies = init.enemies;
  const cities = init.cities;
  const camps = init.camps;
  const steps = [];
  for (let step = 0; step < TURNS; step++) {
    const turn = PARAMS.startTurn + 1 + step;
    for (const u of barbUnits) u.ruchLeft = 1;
    const input = {
      turn,
      barbUnits: barbUnits.map(snapshotUnit),
      enemies: enemies.map(e => ({ id: e.id, q: e.q, r: e.r, ownerId: e.ownerId })),
      cities: cities.map(c => ({ id: c.id, q: c.q, r: c.r, ownerId: c.ownerId })),
      camps: camps.map(c => ({ id: c.id, q: c.q, r: c.r, spawnCooldown: c.spawnCooldown })),
    };
    const commands = barb.decideBarbarianMoves(barbUnits, enemies, cities, camps, map, PARAMS, undefined, 'normal', turn, undefined);
    input.expected = commands.map(c =>
      c.type === 'move'
        ? { kind: 'move', unitId: c.unitId, q: c.toQ, r: c.toR }
        : { kind: 'attack', unitId: c.unitId, targetUnitId: c.targetUnitId },
    );
    steps.push(input);
    // Apply the web commands: a move takes a free hex, an attack removes the target unit.
    for (const c of commands) {
      const unit = barbUnits.find(u => u.id === c.unitId);
      if (unit === undefined) continue;
      if (c.type === 'move') {
        const taken = [...barbUnits, ...enemies].some(o => o !== unit && o.q === c.toQ && o.r === c.toR);
        if (!taken) {
          unit.q = c.toQ;
          unit.r = c.toR;
        }
      } else {
        enemies = enemies.filter(e => e.id !== c.targetUnitId);
      }
    }
  }
  return steps;
}

const scenarios = SEEDS.map(seed => ({ seed, steps: runScenario(seed) }));
const out = {
  pin: PIN,
  generator: 'rust-port/engine/tests/barbarian_moves_gen_web_vectors.mjs',
  params: PARAMS,
  map: { ...MAP, terrain: 'Plains' },
  scenarios,
};
fs.rmSync(treeRoot, { recursive: true, force: true });
process.stdout.write(`${JSON.stringify(out, null, 1)}\n`);

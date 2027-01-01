// R-CLAUDE-R3D-D1-BITWA-POCISKI-20261231: generator of the projectile flight
// vectors of `battle_projectiles_web.rs`: every kind of projectile of the web
// battle at several moments of its flight (model, position, quaternion).
//
// The generator EXECUTES the pin `07d2fbd72` text (files from `git show`, not
// from the working tree); the SHA-256 of every excerpt is written to `sources`
// in vectors.json, so `--check` fails on any drift of the pin text:
// - `gra/src/battle/battleScene.ts`: the projectile factory and its classifier,
//   the launch and tick methods (`_doRangedAttack`, `_tickProjectiles`,
//   `_attackWallTile`, `_spawnCatapultBoulder`, `_fireOneTower`) and the small
//   helpers and constants they read;
// - `gra/src/battle/battle-terrain.ts` (`BTerrain`);
// - `gra/src/game/city-towers.ts` (`pickTowerTarget`).
// The methods run on a harness object: a three.js `Scene`, a tile grid, a
// virtual clock (`vNow`), a `requestAnimationFrame` queue. Sounds, HUD, blows
// and the ammunition bar are stubs (not part of the flight).
//
// TypeScript is stripped with `typescript` (`transpileModule`); three.js is the
// version of the pin (0.169.0). Both are taken from `THREE_DIR` / `TYPESCRIPT_JS`,
// or resolved from this file, e.g. from `<web_compare work dir>/gra/node_modules`:
//   THREE_DIR=$WORK/gra/node_modules/three \
//   TYPESCRIPT_JS=$WORK/gra/node_modules/typescript/lib/typescript.js \
//   node rust-port/renderer/tests/battle_projectiles_gen.mjs [--check]

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PIN = '07d2fbd72';
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(HERE, 'battle_projectiles_vectors');
const OUT = join(OUT_DIR, 'vectors.json');
const CHECK = process.argv.includes('--check');
const requireHere = createRequire(import.meta.url);
const ts = requireHere(process.env.TYPESCRIPT_JS ?? requireHere.resolve('typescript'));
const threeDir = process.env.THREE_DIR ?? dirname(requireHere.resolve('three/package.json'));
const THREE = requireHere(join(threeDir, 'build', 'three.cjs'));
if (THREE.REVISION !== '169') {
  console.error(`three.js r${THREE.REVISION}, the pin uses r169`);
  process.exit(2);
}

const show = (path) => execFileSync('git', ['show', `${PIN}:${path}`], { cwd: HERE, encoding: 'utf8', maxBuffer: 64 << 20 });
const sha256 = (text) => createHash('sha256').update(text).digest('hex');
const sources = {};
const files = new Map();
const lines = (path) => {
  if (!files.has(path)) files.set(path, show(path).split('\n'));
  return files.get(path);
};

// The text from line `from` (which must start with `sig`) to the first later
// line equal to `end` (`null` = that line alone).
function excerpt(path, from, sig, end) {
  const all = lines(path);
  if (!all[from - 1].trimStart().startsWith(sig)) {
    console.error(`signature drift at ${path}:${from}: ${all[from - 1]}`);
    process.exit(2);
  }
  let to = from;
  if (end !== null) while (all[to - 1] !== end) to++;
  const body = all.slice(from - 1, to).join('\n');
  sources[`${path}:${from}-${to}`] = sha256(body);
  return body;
}

const BS = 'gra/src/battle/battleScene.ts';
const top = (from, sig, end) => excerpt(BS, from, sig, end);
const helpers = [
  top(315, 'export const enum Dir', '}'),
  top(326, 'const DIR_DELTA', '];'),
  top(347, 'export function facingToward', '}'),
  top(359, 'export function facingFromTo', '}'),
  top(755, 'const TILE_S', null),
  top(1012, 'const RANGED_FLY_MS', null),
  top(1013, 'const RANGED_GAP_MS', null),
  top(1254, 'const HILL_LIFT', null),
  top(1268, 'const HILL_SUMMIT_Y', null),
  top(1270, 'const RIVER_DROP', null),
  top(1648, 'function normName', '}'),
  top(1661, 'function projectileKind', '}'),
  top(1684, 'function makeProjectileMesh', '}'),
  top(1780, 'function cellToWorld', '}'),
  top(1887, 'function tileTopY', '}'),
  top(1927, 'function dirYaw', '}'),
  top(20716, 'function lerp', null),
  excerpt('gra/src/battle/battle-terrain.ts', 37, 'export const enum BTerrain', '}'),
  excerpt('gra/src/game/city-towers.ts', 141, 'export function pickTowerTarget', '}'),
].join('\n');
const methods = [
  top(4223, 'private _fireOneTower', '  }'),
  top(7540, 'private _attackWallTile', '  }'),
  top(7571, 'private _spawnCatapultBoulder', '  }'),
  top(9179, 'private _doRangedAttack', '  }'),
  top(9326, 'private _tickProjectiles', '  }'),
].join('\n');

const source = `${helpers}
class Harness {
${methods}
}
return { Harness, projectileKind, BTerrain, RANGED_FLY_MS };`;
const js = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, isolatedModules: true },
}).outputText.replace(/^export /gm, '');

let frames = [];
const raf = (cb) => frames.push(cb);
const unitRowStat = () => 0;
const { Harness, projectileKind, BTerrain, RANGED_FLY_MS } = new Function(
  'THREE', 'requestAnimationFrame', 'unitRowStat', js,
)(THREE, raf, unitRowStat);

// ------------------------------------------------------------ dumps

const hx = (v) => {
  const b = Buffer.alloc(8);
  b.writeDoubleBE(v);
  return b.toString('hex');
};
const hxs = (list) => list.map(hx);
// FNV-1a of the f32 bytes, a value under 1e-12 as 0 (`hash` of battle_entry.ts).
function fnv(a) {
  const bytes = new Uint8Array(Float32Array.from(a, (v) => (Math.abs(v) < 1e-12 ? 0 : v)).buffer);
  let h = 0x811c9dc5;
  for (const x of bytes) h = Math.imul(h ^ x, 0x01000193) >>> 0;
  return h;
}
function dumpModel(root) {
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    meshes.push({
      vertices: o.geometry.getAttribute('position').count,
      positions: fnv(o.geometry.getAttribute('position').array),
      color: m.color.getHex(),
      metalness: m.metalness,
      roughness: m.roughness,
      cast: o.castShadow,
      world: hxs(o.matrixWorld.elements),
    });
  });
  return meshes;
}
const state = (o) => ({ p: hxs(o.position.toArray()), q: hxs(o.quaternion.toArray()) });

// ------------------------------------------------------------ harness

const COLS = 8;
const ROWS = 8;
function harness(tiles) {
  const grid = new Array(COLS * ROWS).fill(BTerrain.Plains);
  for (const [c, r, t] of tiles) grid[r * COLS + c] = t;
  const h = new Harness();
  Object.assign(h, {
    scene: new THREE.Scene(),
    terrainMap: { cols: COLS, rows: ROWS, at: (c, r) => grid[r * COLS + c] },
    projectiles: [],
    vNow: 0,
    timers: [],
    finished: false,
    busy: false,
    log: [],
    wallTileHp: new Map(),
    atk: [],
    towerRange: 7,
    siegeWallCol: 5,
    _now() { return this.vNow; },
    _schedule(ms) { this.timers.push(ms); },
    _sfxShot() {},
    _sfxCatapultImpact() {},
    _updateAmmoBar() {},
  });
  return h;
}

// Moments of a flight of `dur` ms from `t0`: fractions of it, the landing and
// after it.
const MOMENTS = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 0.999, 1, 1.1];
const T0 = 1000;
const moments = (dur) => MOMENTS.map((f) => T0 + dur * f);

// Flights over flat ground, up a hill, down into a river, diagonally and onto
// the shooter's own tile (no direction: the group keeps its rotation).
const GEOMETRIES = [
  { id: 'flat', tiles: [], from: [1, 2], to: [6, 2] },
  { id: 'uphill', tiles: [[6, 3, BTerrain.Hills]], from: [1, 3], to: [6, 3] },
  { id: 'downhill', tiles: [[2, 1, BTerrain.Hills], [3, 6, BTerrain.River]], from: [2, 1], to: [3, 6] },
  { id: 'diagonal', tiles: [[6, 6, BTerrain.Ford]], from: [6, 6], to: [1, 0] },
  { id: 'same-tile', tiles: [], from: [4, 4], to: [4, 4] },
];
// `[category, name]` of one shooter per kind, and the siege machine against a unit.
const SHOOTERS = [
  ['lucznik', 'Łucznik'], // i18n-allow: units.json type
  ['oszczepnik', 'Oszczepnik'], // i18n-allow: units.json type
  ['legionista', 'Hastati'],
  ['procarz', 'Procarz'], // i18n-allow: units.json type
  ['katapulta', 'Katapulta'], // i18n-allow: units.json type
];

function shot([category, name], g) {
  const h = harness(g.tiles);
  const attacker = {
    q: g.from[0], r: g.from[1], facing: 1, ammoLeft: Infinity,
    group: { rotation: { y: 0 } }, bu: { kategoria: category, nazwa: name, stats: { Jednostka: name } },
  };
  h.vNow = T0;
  h._doRangedAttack(attacker, { q: g.to[0], r: g.to[1] }, () => {});
  const p = h.projectiles[0];
  const out = {
    category, name, kind: projectileKind(attacker.bu), geometry: g.id, tiles: g.tiles, from: g.from, to: g.to,
    points: [hxs(p.from.toArray()), hxs(p.to.toArray())], model: dumpModel(p.mesh), start: state(p.mesh), samples: [],
  };
  for (const t of moments(RANGED_FLY_MS)) {
    h._tickProjectiles(t);
    out.samples.push([hx(t), h.projectiles.length ? state(p.mesh) : null]);
  }
  return out;
}

const TOWERS = [
  { typ: 'Distance', jednostka: 'Oszczepnik' }, // i18n-allow: units.json values
  { typ: 'Distance', jednostka: 'Łucznik' }, // i18n-allow: units.json values
  { typ: 'Slinger', jednostka: 'Procarz' }, // i18n-allow: units.json values
];
function towerShot(row, tiles, target) {
  const h = harness(tiles);
  h.atk = [{ q: target[0], r: target[1], dead: false, fadingOut: false, routed: false, removed: false, bu: { hp: 10, nazwa: 'x' } }];
  const t = { row: target[1], mesh: null, destroyed: false };
  h.vNow = T0;
  h._fireOneTower(t, { Typ: row.typ, Jednostka: row.jednostka }, row.jednostka, 10);
  const p = h.projectiles[0];
  const out = {
    ...row, tiles, wallCol: h.siegeWallCol, row: t.row, target,
    points: [hxs(p.from.toArray()), hxs(p.to.toArray())], model: dumpModel(p.mesh), start: state(p.mesh), samples: [],
  };
  for (const at of moments(RANGED_FLY_MS)) {
    h._tickProjectiles(at);
    out.samples.push([hx(at), h.projectiles.length ? state(p.mesh) : null]);
  }
  return out;
}

function stone(tiles, catapult, wallRow) {
  const h = harness(tiles);
  const ru = { q: catapult[0], r: catapult[1], acted: false, bu: { stats: {} } };
  h.vNow = T0;
  frames = [];
  h._attackWallTile(ru, wallRow, () => {});
  const mesh = h.scene.children[0];
  const out = {
    tiles, catapult, wallCol: h.siegeWallCol, wallRow, model: dumpModel(mesh), start: state(mesh), samples: [],
  };
  for (const at of moments(700)) {
    h.vNow = at;
    const due = frames;
    frames = [];
    for (const cb of due) cb();
    out.samples.push([hx(at), mesh.parent ? state(mesh) : null]);
  }
  return out;
}

const vectors = {
  pin: PIN,
  t0: T0,
  sources,
  shots: SHOOTERS.flatMap((s) => GEOMETRIES.map((g) => shot(s, g))),
  towers: TOWERS.flatMap((row) => [
    towerShot(row, [], [2, 4]),
    towerShot(row, [[3, 3, BTerrain.Hills]], [3, 3]),
    towerShot(row, [[4, 6, BTerrain.Ford]], [4, 6]),
  ]),
  stones: [
    stone([], [1, 4], 2),
    stone([[2, 1, BTerrain.Hills]], [2, 1], 6),
    stone([[0, 5, BTerrain.River]], [0, 5], 5),
  ],
};
const text = `${JSON.stringify(vectors)}\n`;
if (CHECK) {
  if (readFileSync(OUT, 'utf8') !== text) {
    console.error(`${OUT} differs from the pin`);
    process.exit(1);
  }
  console.log('battle projectile vectors match the pin');
} else {
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(OUT, text);
  console.log(`wrote ${OUT}: ${vectors.shots.length} shots, ${vectors.towers.length} tower shots, ${vectors.stones.length} stones`);
}

// R-CLAUDE-R3D-D1-BITWA-MACHINY-20261231: generator of the siege machine motion
// vectors of `battle_machines_web.rs`: the ram lunge and the catapult stone at
// several moments (position, quaternion), and what `_attackWallTile` reads of
// the catapult (never `group`: the web moves no part of the catapult model).
//
// The generator EXECUTES the pin `07d2fbd72` text (from `git show`, not from
// the working tree); the SHA-256 of every excerpt is written to `sources` in
// vectors.json, so `--check` fails on any drift of the pin text. The methods
// run on a harness object: a three.js `Scene`, a flat tile grid, a virtual
// clock, a `requestAnimationFrame` queue; sounds, HUD and damage are stubs.
//
// TypeScript is stripped with `typescript` (`transpileModule`); three.js is the
// version of the pin (0.169.0), taken from `THREE_DIR` / `TYPESCRIPT_JS` or
// resolved from this file, e.g. from `<web_compare work dir>/gra/node_modules`:
//   THREE_DIR=$WORK/gra/node_modules/three \
//   TYPESCRIPT_JS=$WORK/gra/node_modules/typescript/lib/typescript.js \
//   node rust-port/renderer/tests/battle_machines_gen.mjs [--check]

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PIN = '07d2fbd72';
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(HERE, 'battle_machines_vectors');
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

const BS = 'gra/src/battle/battleScene.ts';
const show = (path) => execFileSync('git', ['show', `${PIN}:${path}`], { cwd: HERE, encoding: 'utf8', maxBuffer: 64 << 20 });
const sources = {};
const files = new Map();
// The text from line `from` (which must start with `sig`) to the first later
// line equal to `end` (`null` = that line alone).
function excerpt(path, from, sig, end) {
  if (!files.has(path)) files.set(path, show(path).split('\n'));
  const all = files.get(path);
  if (!all[from - 1].trimStart().startsWith(sig)) {
    console.error(`signature drift at ${path}:${from}: ${all[from - 1]}`);
    process.exit(2);
  }
  let to = from;
  if (end !== null) while (all[to - 1] !== end) to++;
  const body = all.slice(from - 1, to).join('\n');
  sources[`${path}:${from}-${to}`] = createHash('sha256').update(body).digest('hex');
  return body;
}
const top = (from, sig, end) => excerpt(BS, from, sig, end);
const helpers = [
  top(315, 'export const enum Dir', '}'),
  top(326, 'const DIR_DELTA', '];'),
  top(755, 'const TILE_S', null),
  top(1254, 'const HILL_LIFT', null),
  top(1268, 'const HILL_SUMMIT_Y', null),
  top(1270, 'const RIVER_DROP', null),
  top(1780, 'function cellToWorld', '}'),
  top(1887, 'function tileTopY', '}'),
  top(1927, 'function dirYaw', '}'),
  excerpt('gra/src/battle/battle-terrain.ts', 37, 'export const enum BTerrain', '}'),
].join('\n');
const methods = [
  top(7310, 'private _attackGate', '  }'),
  top(7339, 'private _animateRam', '  }'),
  top(7540, 'private _attackWallTile', '  }'),
  top(7571, 'private _spawnCatapultBoulder', '  }'),
].join('\n');

const source = `${helpers}
class Harness {
${methods}
}
return { Harness, BTerrain, cellToWorld, dirYaw };`;
const js = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, isolatedModules: true },
}).outputText.replace(/^export /gm, '');

let frames = [];
const raf = (cb) => frames.push(cb);
const { Harness, BTerrain, cellToWorld, dirYaw } = new Function(
  'THREE', 'requestAnimationFrame', 'unitRowStat', js,
)(THREE, raf, () => 0);

const hx = (v) => {
  const b = Buffer.alloc(8);
  b.writeDoubleBE(v);
  return b.toString('hex');
};
const state = (o) => ({ p: o.position.toArray().map(hx), q: o.quaternion.toArray().map(hx) });

// The siege board of the pin: wall column 40, gate rows 76 and 77.
const WALL_COL = 40;
const GATE_ROW = 77;
const T0 = 1000;

function harness() {
  const h = new Harness();
  Object.assign(h, {
    scene: new THREE.Scene(),
    terrainMap: { at: () => BTerrain.Plains },
    vNow: T0,
    finished: false,
    gateOpen: false,
    gateHp: 400,
    siegeGateCol: WALL_COL,
    siegeGateRow: GATE_ROW,
    siegeWallCol: WALL_COL,
    wallTileHp: new Map(),
    _now() { return this.vNow; },
    _schedule() {},
    _siegeStructureDamage() { return 14; },
    _sfxRamImpact() {},
    _sfxCatapultImpact() {},
    _breachGate() {},
    _updateSiegeHud() {},
  });
  return h;
}

const run = (h, t) => {
  h.vNow = t;
  const due = frames;
  frames = [];
  for (const cb of due) cb();
};

// `[offset from the start, battle finished]`.
const RAM_MOMENTS = [0, 16, 48, 96, 144, 160, 176, 240, 304, 319, 320, 336].map((d) => [d, false]);
const FINISHED_MOMENTS = [[96, false], [160, true], [176, true]];
const STONE_MOMENTS = [0, 16, 96, 224, 350, 448, 608, 672, 699, 700, 720];

function ram([col, row], facing, moments) {
  const h = harness();
  const group = new THREE.Group();
  const at = cellToWorld(col, row);
  group.position.set(at.x, 0, at.z);
  group.rotation.y = dirYaw(facing);
  const out = { cell: [col, row], facing, start: state(group), samples: [] };
  frames = [];
  h._attackGate({ group }, () => {});
  for (const [d, finished] of moments) {
    h.finished = finished;
    run(h, T0 + d);
    out.samples.push([d, finished, state(group)]);
  }
  return out;
}

function stone([col, row], wallRow) {
  const h = harness();
  const reads = new Set();
  const ru = new Proxy({ q: col, r: row, acted: false, bu: { stats: {} } }, {
    get(target, key) {
      reads.add(String(key));
      return target[key];
    },
  });
  frames = [];
  h._attackWallTile(ru, wallRow, () => {});
  const mesh = h.scene.children[0];
  const out = { cell: [col, row], wallRow, reads: [...reads].sort(), start: state(mesh), samples: [] };
  for (const d of STONE_MOMENTS) {
    run(h, T0 + d);
    out.samples.push([d, mesh.parent ? state(mesh) : null]);
  }
  return out;
}

const vectors = {
  pin: PIN,
  t0: T0,
  sources,
  // The two gate tiles from the west and one diagonal approach.
  rams: [ram([39, 76], 1, RAM_MOMENTS), ram([39, 77], 1, RAM_MOMENTS), ram([37, 74], 0, RAM_MOMENTS)],
  finished: ram([39, 76], 1, FINISHED_MOMENTS),
  stones: [stone([35, 79], 79), stone([33, 81], 81), stone([37, 80], 80)],
};
const text = `${JSON.stringify(vectors)}\n`;
if (CHECK) {
  if (readFileSync(OUT, 'utf8') !== text) {
    console.error(`${OUT} differs from the pin`);
    process.exit(1);
  }
  console.log('siege machine vectors match the pin');
} else {
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(OUT, text);
  console.log(`wrote ${OUT}: ${vectors.rams.length + 1} rams, ${vectors.stones.length} stones`);
}

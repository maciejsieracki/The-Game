// D4 relief seeds - map vectors from the RUNNING web code (pin 07d2fbd72), explicit configs.
// Topic: R-CLAUDE-D4-RELIEF-SEEDY-20261223. Consumers: ../p6_d4_relief_seeds.rs and the sweep in the run dir.
//
// Usage (temporary directories outside the repo; no build inside gra/):
//   git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <DIR>
//   npm i --prefix <TOOL> esbuild
//   TOOL=<TOOL> node gen_relief_seeds.mjs <DIR>/gra/src <configs.json> <out.json>
// Optional env DUMP=<dir>: writes the canonical part texts of every case as <dir>/web-<name>-<part>.txt.
//
// configs.json: [{ "name": "...", "size": "Malenki|Mały|Standardowy", "typ": "kontynenty|pangea|wyspy|ziemia",
//                  "seed": 555001, "land": 40, "density": { "relief": "high" } }, ...]
// `land` is the land share in percent (genOpts.landFraction = land / 100); `density` overrides
// the medium default of the world density tiers (resources, rivers, desert, forest, relief).
//
// genOpts are built the way `main.ts` (applyMenuParams + doStartGame) builds them for a wizard
// game with the given size/density/land and the other wizard fields left at their defaults
// (difficulty normal, city states and civ types from the size label, villages on). The map comes
// from `generujSwiat(seed, rozmiar, typ, genOpts)`, the call `map/genWorker.ts` makes, with the
// default river switch. rand() calls are counted without touching the sources (as in
// gen_d4_golden_maps.mjs).
//
// Canonical serialisation and hashes: identical to gen_d4_golden_maps.mjs and to
// p6_d4_golden_maps_vectors/golden.rs (FNV-1a 64 per part; full = FNV-1a 64 of "#<part>\n<text>" blocks).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const [, , srcArg, configsArg, outArg] = process.argv;
if (!srcArg || !configsArg || !outArg || !process.env.TOOL) {
  console.error('usage: TOOL=<dir with node_modules> node gen_relief_seeds.mjs <gra/src> <configs.json> <out.json>');
  process.exit(2);
}
const srcDir = path.resolve(srcArg);
const tool = createRequire(path.join(path.resolve(process.env.TOOL), 'noop.js'));
const esbuild = tool('esbuild');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'd4-relief-'));
const configs = JSON.parse(fs.readFileSync(configsArg, 'utf8'));

const countRand = {
  name: 'count-rand',
  setup(b) {
    const helpers = path.join(srcDir, 'map', 'gen-helpers.ts');
    b.onResolve({ filter: /^\.\/gen-helpers$/ }, (a) => (
      a.importer === path.join(srcDir, 'map', 'generator.ts') ? { path: 'gen-helpers-counted', namespace: 'counted' } : undefined
    ));
    b.onLoad({ filter: /.*/, namespace: 'counted' }, () => ({
      contents: `export * from ${JSON.stringify(helpers)};
import { mulberry32 as real } from ${JSON.stringify(helpers)};
export function mulberry32(seed) {
  globalThis.__d4streams++;
  const next = real(seed);
  return () => { globalThis.__d4rand++; return next(); };
}`,
      loader: 'js', resolveDir: srcDir,
    }));
  },
};

const outfile = path.join(tmp, 'map.mjs');
await esbuild.build({
  stdin: {
    contents: `
export { generujSwiat, rozmiarFromMenuLabel } from './map/generator';
export * from './map/newGameMapDefaults';`,
    resolveDir: srcDir, loader: 'ts',
  },
  bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'error', plugins: [countRand],
  define: { 'import.meta.env': '{}', 'import.meta.glob': '__viteGlobStub' },
  banner: { js: 'const __viteGlobStub = () => ({});' },
});
const web = await import(pathToFileURL(outfile).href);

function startGameGenOpts(c) {
  const worldDensity = { ...web.DEFAULT_WORLD_DENSITY, ...(c.density ?? {}) };
  return {
    worldDensity,
    mapSizeMenuLabel: c.size,
    landFraction: c.land / 100,
    difficulty: 'normal',
    civTypesCount: web.defaultCivTypesFromMapLabel(c.size),
    cityStatesCount: web.clampMiastaPanstwaCount(web.defaultMiastaPanstwaFromMapLabel(c.size)),
    villageRewardsEnabled: true,
  };
}

function fnv1a64(text) {
  let hi = 0xcbf29ce4;
  let lo = 0x84222325;
  for (const byte of Buffer.from(text, 'utf8')) {
    lo = (lo ^ byte) >>> 0;
    const low = lo * 0x1b3;
    hi = (Math.imul(hi, 0x1b3) + Math.floor(low / 0x100000000) + ((lo << 8) >>> 0)) >>> 0;
    lo = low >>> 0;
  }
  return hi.toString(16).padStart(8, '0') + lo.toString(16).padStart(8, '0');
}
if (fnv1a64('a') !== 'af63dc4c8601ec8c' || fnv1a64('foobar') !== '85944171f73967e8') throw new Error('fnv1a64');

function canonicalParts(map, randCalls) {
  const entries = Object.entries(map.hexes);
  const perHex = (f) => entries.map(([k, h]) => `${k}=${f(h)}\n`).join('');
  if (map.riverPaths.length !== map.riverPathKinds.length) throw new Error('riverPathKinds length');
  return {
    keys: entries.map(([k]) => `${k}\n`).join(''),
    terrain: perHex((h) => h.terenBazowy),
    overlay: perHex((h) => h.nakladka),
    rivers: perHex((h) => `${h.rzeka.obecna ? 1 : 0}:${h.rzeka.krawedzie.join(',')}`),
    deposits: perHex((h) => `${h.zloze ?? ''}:${h.zlozeMinEra ?? ''}`),
    villages: perHex((h) => (h.wioska.istnieje ? 1 : 0)),
    riverPaths: map.riverPaths.map((p, i) => `${map.riverPathKinds[i]}:${p.map((c) => `${c.q},${c.r}`).join(';')}\n`).join(''),
    starts: map.startPositions.map((p) => `${p.q},${p.r}\n`).join(''),
    randCalls: `${randCalls}\n`,
  };
}

const quiet = console.info;
const out = [];
for (const [i, c] of configs.entries()) {
  const genOpts = startGameGenOpts(c);
  globalThis.__d4rand = 0;
  globalThis.__d4streams = 0;
  console.info = () => {};
  const t0 = Date.now();
  let map;
  try {
    map = web.generujSwiat(c.seed, web.rozmiarFromMenuLabel(c.size), c.typ, genOpts);
  } finally {
    console.info = quiet;
  }
  const ms = Date.now() - t0;
  if (globalThis.__d4streams !== 1) throw new Error(`${c.name}: mulberry32 streams ${globalThis.__d4streams}`);
  if (map.seed !== c.seed) throw new Error(`${c.name}: seed`);
  const parts = canonicalParts(map, globalThis.__d4rand);
  const hashes = Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, fnv1a64(v)]));
  const full = fnv1a64(Object.entries(parts).map(([k, v]) => `#${k}\n${v}`).join(''));
  if (process.env.DUMP) {
    for (const [k, v] of Object.entries(parts)) {
      fs.writeFileSync(path.join(process.env.DUMP, `web-${c.name}-${k}.txt`), v);
    }
  }
  out.push({
    name: c.name, typ: c.typ, seed: c.seed, width: map.szerokoscQ, height: map.wysokoscR,
    genOpts, full, parts: hashes, randCalls: globalThis.__d4rand,
  });
  fs.writeFileSync(outArg, `${JSON.stringify({ pin: PIN, cases: out }, null, 1)}\n`);
  console.log(`${i} ${c.name} ${c.size} ${c.typ}/${c.seed} land=${c.land}: ${ms} ms, full=${full}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`ok: ${out.length} cases -> ${outArg}`);

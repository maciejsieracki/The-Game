// D4 golden maps, large sizes (240x168, 336x238, 672x476) - hash generator from the RUNNING web code
// (pin below, sources unmodified). Topic: R-CLAUDE-D4-DUZE-MAPY-SEEDY-20261230.
// Consumer: ../p6_d4_golden_large.rs. Wizard driving, canonical serialisation and FNV-1a 64 hashes
// are the same as in ../p6_d4_golden_maps_vectors/gen_d4_golden_maps.mjs (see its header).
//
// Usage (temporary directories outside the repo; no build inside gra/):
//   git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <DIR>
//   npm i --prefix <TOOL> esbuild jsdom
//   one map per process (web maps of these sizes take minutes to hours):
//     TOOL=<TOOL> node --max-old-space-size=8000 gen_d4_golden_large.mjs <DIR>/gra/src case <caseDir> <size> <typ>
//   with OPTS_ONLY=1 only the wizard runs and genOpts are printed (no map);
//   then build the three vector files from the computed case files:
//     node gen_d4_golden_large.mjs - assemble <caseDir> <vectorsDir>
//   A combination without a case file must have its reason in NOT_COMPUTED below, otherwise
//   assembling fails: nothing is skipped silently.
//
// Sizes are menu labels of the wizard: 'Duży', 'Ogromny', 'Super Huge' (web key superogromny).
// Seed of a case = SEEDS[index of the world type], the same seed list as the smaller golden maps.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const TYPES = ['kontynenty', 'pangea', 'wyspy', 'ziemia'];
const TYPE_LABELS = { kontynenty: 'Kontynenty', pangea: 'Pangea', wyspy: 'Wyspy', ziemia: 'Ziemia' };
const SIZES = ['Duży', 'Ogromny', 'Super Huge'];
const DIMS = { 'Duży': [240, 168], Ogromny: [336, 238], 'Super Huge': [672, 476] };
const SEEDS = [17, 4711, 86420, 314159];
// "<width>x<height> <typ>" -> reason why the web map was not computed.
const NOT_COMPUTED = {};

const [, , srcArg, mode, caseDir, sizeOrOut, typArg] = process.argv;
const caseFile = (w, h, typ) => path.join(caseDir, `${w}x${h}-${typ}-${SEEDS[TYPES.indexOf(typ)]}.json`);

if (mode === 'assemble') {
  for (const size of SIZES) {
    const [w, h] = DIMS[size];
    const lines = TYPES.map((typ, i) => {
      const file = caseFile(w, h, typ);
      const reason = NOT_COMPUTED[`${w}x${h} ${typ}`];
      if (fs.existsSync(file)) {
        if (reason) throw new Error(`${w}x${h} ${typ}: computed, but listed in NOT_COMPUTED`);
        return fs.readFileSync(file, 'utf8').trim();
      }
      if (!reason) throw new Error(`${w}x${h} ${typ}: no case file and no reason`);
      return JSON.stringify({ typ, seed: SEEDS[i], width: w, height: h, notComputed: reason });
    });
    const out = path.join(sizeOrOut, `web-d4-${w}x${h}.json`);
    fs.writeFileSync(out, `{"pin":"${PIN}","size":"${size}","cases":[\n${lines.join(',\n')}\n]}\n`);
    console.log(out);
  }
  process.exit(0);
}

const size = sizeOrOut;
if (mode !== 'case' || !SIZES.includes(size) || !TYPES.includes(typArg) || !process.env.TOOL) {
  console.error('usage: see the header of this file');
  process.exit(2);
}
const srcDir = path.resolve(srcArg);
const tool = createRequire(path.join(path.resolve(process.env.TOOL), 'noop.js'));
const esbuild = tool('esbuild');
const { JSDOM } = tool('jsdom');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'd4-golden-large-'));
const typ = typArg;
const seed = SEEDS[TYPES.indexOf(typ)];

const assetStub = {
  name: 'asset-stub',
  setup(b) {
    b.onResolve({ filter: /\?(url|raw|inline)$|\.(png|jpe?g|webp|svg|css|glb|mp3|ogg)$/ }, (a) => ({ path: a.path, namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export default "";', loader: 'js' }));
  },
};
const helpers = path.join(srcDir, 'map', 'gen-helpers.ts');
const countRand = {
  name: 'count-rand',
  setup(b) {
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

async function bundle(name, contents, plugins) {
  const outfile = path.join(tmp, `${name}.mjs`);
  await esbuild.build({
    stdin: { contents, resolveDir: srcDir, loader: 'ts' },
    bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'error', plugins,
    // Vite-only macros (icon lists of the wizard); no effect on game parameters.
    define: { 'import.meta.env': '{}', 'import.meta.glob': '__viteGlobStub' },
    banner: { js: 'const __viteGlobStub = () => ({});' },
  });
  return import(pathToFileURL(outfile).href);
}

// --- 1. wizard -> genOpts ------------------------------------------------------------------------

function pickOption(document, optionLabels, wanted) {
  // The arrow control whose current value is one of `optionLabels`.
  const find = () => [...document.querySelectorAll('.srow .sctl')]
    .find((c) => optionLabels.includes(c.querySelector('.sv').textContent));
  const at = optionLabels.indexOf(find().querySelector('.sv').textContent);
  const n = optionLabels.length;
  const right = (optionLabels.indexOf(wanted) - at + n) % n;
  const [arrow, clicks] = right <= n - right ? [1, right] : [0, n - right];
  for (let i = 0; i < clicks; i++) find().querySelectorAll('button.arr')[arrow].click();
  if (find().querySelector('.sv').textContent !== wanted) throw new Error(`wizard: ${wanted} not selected`);
}

// One window for all cases: the wizard module keeps its root element. Preferences are cleared, so
// every case starts from the defaults.
const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/', pretendToBeVisual: true });

function wizardParams(ui, sizeLabels, typeLabels, typ) {
  dom.window.localStorage.clear();
  const keep = {};
  const globals = {
    window: dom.window, document: dom.window.document, localStorage: dom.window.localStorage,
    HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, Node: dom.window.Node,
    MutationObserver: dom.window.MutationObserver,
    setInterval: () => 0, setTimeout: () => 0, // the "generating" step only animates
  };
  for (const [k, v] of Object.entries(globals)) { keep[k] = globalThis[k]; globalThis[k] = v; }
  try {
    const { document } = dom.window;
    let params;
    ui.showNewGameFlow({ onStart: (p) => { params = p; } });
    document.querySelector('.cta-hero').click();
    document.querySelector('.nav .nb.next').click(); // epoch
    document.querySelector('.nav .nb.next').click(); // civilisation
    pickOption(document, sizeLabels, size);
    pickOption(document, typeLabels, TYPE_LABELS[typ]);
    document.querySelector('.nav .nb.next').click(); // start
    if (!params) throw new Error('wizard: onStart not called');
    if (params.mapSize !== size || params.typSwiata !== typ) throw new Error('wizard: wrong map');
    return params;
  } finally {
    Object.assign(globalThis, keep);
  }
}

const MAIN_TS = fs.readFileSync(path.join(srcDir, 'main.ts'), 'utf8').replace(/\r\n/g, '\n');
for (const anchor of [
  "_menuMapSize = params.mapSize || 'Standardowy';",
  '_menuCivTypesCount = params.civTypesCount || defaultCivTypesFromMapLabel(_menuMapSize);',
  `: clampMiastaPanstwaCount(
          params.cityStatesCount
          || parseInt(String(params.rivals), 10)
          || defaultMiastaPanstwaFromMapLabel(_menuMapSize),
        );`,
  '_menuWorldDensity = params.worldDensity ?? { ...DEFAULT_WORLD_DENSITY };',
  "'Normalny': 'normal',",
  `newMap = await generujSwiatAsync(newSeed, rozmiar, _menuTypSwiata, {
          worldDensity: _menuWorldDensity,
          mapSizeMenuLabel: _menuMapSize,
          landFraction: (params.landFractionPercent ?? 30) / 100,
          difficulty: _menuDifficulty,
          civTypesCount: _menuCivTypesCount,
          cityStatesCount: _menuCityStates,
          villageRewardsEnabled: params.villageRewardsEnabled ?? true,
        },`,
]) {
  if (!MAIN_TS.includes(anchor)) throw new Error(`main.ts anchor missing: ${anchor}`);
}

/** main.ts applyMenuParams + doStartGame @pin, reduced to the generator options. */
function startGameGenOpts(params, web) {
  const difficulty = { 'Łatwy': 'easy', 'Normalny': 'normal', 'Trudny': 'hard' }[params.difficulty] ?? 'normal';
  if (params.advanced?.cityStateDifficultyOverride === 'off') throw new Error('unexpected default: city states off');
  const mapSize = params.mapSize || 'Standardowy';
  return {
    worldDensity: params.worldDensity ?? { ...web.DEFAULT_WORLD_DENSITY },
    mapSizeMenuLabel: mapSize,
    landFraction: (params.landFractionPercent ?? 30) / 100,
    difficulty,
    civTypesCount: params.civTypesCount || web.defaultCivTypesFromMapLabel(mapSize),
    cityStatesCount: web.clampMiastaPanstwaCount(
      params.cityStatesCount || parseInt(String(params.rivals), 10) || web.defaultMiastaPanstwaFromMapLabel(mapSize),
    ),
    villageRewardsEnabled: params.villageRewardsEnabled ?? true,
  };
}

// --- 2. canonical serialisation + hashes ---------------------------------------------------------

function fnv1a64(text) {
  // Two 32-bit halves instead of BigInt; prime 2^40 + 0x1b3.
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

// --- run -----------------------------------------------------------------------------------------

const quiet = console.info;
const web = await bundle('map', `
export { generujSwiat, rozmiarFromMenuLabel, ROZMIAR_MENU_LABELS } from './map/generator';
export * from './map/newGameMapDefaults';`, [countRand]);
const ui = await bundle('ui', "export { showNewGameFlow } from './ui/newGameFlow';", [assetStub]);

const params = wizardParams(ui, [...web.ROZMIAR_MENU_LABELS], Object.values(TYPE_LABELS), typ);
const genOpts = startGameGenOpts(params, web);
if (process.env.OPTS_ONLY) {
  console.log(`${size} ${typ}/${seed}: ${JSON.stringify(genOpts)}`);
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(0);
}
globalThis.__d4rand = 0;
globalThis.__d4streams = 0;
console.info = () => {};
const t0 = Date.now();
let phase = '';
// genWorker.ts passes a progress callback too; it only reports (phase timings go to stderr).
const map = web.generujSwiat(seed, web.rozmiarFromMenuLabel(size), typ, genOpts, (label) => {
  if (label !== phase) {
    phase = label;
    process.stderr.write(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${label}\n`);
  }
});
const ms = Date.now() - t0;
console.info = quiet;
if (globalThis.__d4streams !== 1) throw new Error(`mulberry32 streams: ${globalThis.__d4streams}`);
if (map.seed !== seed) throw new Error('seed');
const [w, h] = DIMS[size];
if (map.szerokoscQ !== w || map.wysokoscR !== h) throw new Error(`size ${map.szerokoscQ}x${map.wysokoscR}`);
const parts = canonicalParts(map, globalThis.__d4rand);
const hashes = Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, fnv1a64(v)]));
const full = fnv1a64(Object.entries(parts).map(([k, v]) => `#${k}\n${v}`).join(''));
const hexes = Object.values(map.hexes);
const counts = {
  hexes: hexes.length,
  riverHexes: hexes.filter((x) => x.rzeka.obecna).length,
  deposits: hexes.filter((x) => x.zloze != null).length,
  villages: hexes.filter((x) => x.wioska.istnieje).length,
  riverPaths: map.riverPaths.length,
  starts: map.startPositions.length,
  randCalls: globalThis.__d4rand,
};
if (process.env.DUMP) fs.writeFileSync(path.join(process.env.DUMP, `web-${w}x${h}-${typ}-${seed}.json`), JSON.stringify(parts));
fs.writeFileSync(caseFile(w, h, typ), `${JSON.stringify({ typ, seed, width: w, height: h, genOpts, full, parts: hashes, counts })}\n`);
console.log(`${size} ${typ}/${seed}: ${ms} ms, full=${full}, ${JSON.stringify(genOpts)}, ${JSON.stringify(counts)}`);
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(0);

// D4 biome and climate statistics - vectors from the RUNNING web code (pin below, sources unmodified).
// Topic: R-CLAUDE-D4-BIOMY-KLIMAT-20261224. Consumer: ../p6_d4_biome_stats.rs.
//
// Usage (temporary directories outside the repo; no build inside gra/):
//   git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <DIR>
//   npm i --prefix <TOOL> esbuild jsdom
//   TOOL=<TOOL> node gen_biome_stats.mjs <DIR>/gra/src <out.json> <size>/<typ>/<seed>...
// size: Malenki|Mały|Standardowy; typ: kontynenty|pangea|wyspy|ziemia. The committed file uses the
// arguments listed in COMMITTED_CASES (run without cases to get exactly that file). The output is
// rewritten after every map. Optional DUMP=<dir>: canonical part texts as web-<name>-<part>.txt.
//
// genOpts: the real wizard `ui/newGameFlow.ts` in jsdom with empty preferences (map size and world type
// picked with the arrows, everything else left at its default); main.ts genOpts lines are anchored.
// Wizard driver, rand() counting, canonical serialisation and hashes: as in
// ../p6_d4_golden_maps_vectors/gen_d4_golden_maps.mjs (described there).
//
// Statistics of the final map, per case:
//   bands[b][c] = number of hexes of column c in latitude band b, b = floor(r * BANDS / height);
//   total[c]    = the same for the whole map (counted on its own).
//   Columns: see COLUMNS; `las_*` = hexes with overlay `las` on that terrain. Forest on any other
//   terrain stops the script (the web allows it on these three only: gen-helpers.ts isForestEligibleTerrain).
//   climate     = desert and polar hexes per web climate band (climateBandAt), report only.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const TYPE_LABELS = { kontynenty: 'Kontynenty', pangea: 'Pangea', wyspy: 'Wyspy', ziemia: 'Ziemia' };
const SIZES = ['Malenki', 'Mały', 'Standardowy'];
const BANDS = 10;
const TERRAINS = ['morze', 'plytkie_morze', 'laka', 'rownina', 'pustynia', 'wzgorza', 'gory', 'polarny'];
const FOREST_TERRAINS = ['laka', 'rownina', 'wzgorza'];
const COLUMNS = [...TERRAINS, ...FOREST_TERRAINS.map((t) => `las_${t}`)];
const COMMITTED_CASES = Object.keys(TYPE_LABELS).flatMap((typ) => [
  `Malenki/${typ}/23057`, `Malenki/${typ}/246803`, `Malenki/${typ}/577721`, `Mały/${typ}/91807`,
]);

const [, , srcArg, outArg, ...caseArgs] = process.argv;
if (!srcArg || !outArg || !process.env.TOOL) {
  console.error('usage: TOOL=<dir with node_modules> node gen_biome_stats.mjs <gra/src> <out.json> [<size>/<typ>/<seed>...]');
  process.exit(2);
}
const CASES = (caseArgs.length ? caseArgs : COMMITTED_CASES).map((arg) => {
  const [size, typ, seedText] = arg.split('/');
  const seed = Number(seedText);
  if (!SIZES.includes(size) || !(typ in TYPE_LABELS) || !Number.isInteger(seed) || seed <= 0) throw new Error(`bad case ${arg}`);
  return { size, typ, seed };
});
const srcDir = path.resolve(srcArg);
const tool = createRequire(path.join(path.resolve(process.env.TOOL), 'noop.js'));
const esbuild = tool('esbuild');
const { JSDOM } = tool('jsdom');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'd4-biome-'));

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

function wizardParams(ui, sizeLabels, typeLabels, size, typ) {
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

// --- 3. statistics -------------------------------------------------------------------------------

function biomeStats(map, height, typ, web) {
  const bands = Array.from({ length: BANDS }, () => COLUMNS.map(() => 0));
  const total = COLUMNS.map(() => 0);
  const climate = { pustynia: {}, polarny: {} };
  for (const [key, hex] of Object.entries(map.hexes)) {
    const r = Number(key.split(',')[1]);
    const band = bands[Math.floor((r * BANDS) / height)];
    const add = (column) => {
      const c = COLUMNS.indexOf(column);
      if (c < 0) throw new Error(`${key}: unexpected ${column}`);
      band[c] += 1;
      total[c] += 1;
    };
    add(hex.terenBazowy);
    if (hex.nakladka === 'las') add(`las_${hex.terenBazowy}`);
    if (hex.terenBazowy in climate) {
      const zone = web.climateBandAt(0, r, height, typ === 'ziemia');
      const counts = climate[hex.terenBazowy];
      counts[zone] = (counts[zone] ?? 0) + 1;
    }
  }
  return { bands, total, climate };
}

// --- run -----------------------------------------------------------------------------------------

const quiet = console.info;
const web = await bundle('map', `
export { generujSwiat, rozmiarFromMenuLabel, ROZMIAR_MENU_LABELS } from './map/generator';
export { climateBandAt } from './map/gen-helpers';
export * from './map/newGameMapDefaults';`, [countRand]);
const ui = await bundle('ui', "export { showNewGameFlow } from './ui/newGameFlow';", [assetStub]);

const lines = [];
for (const { size, typ, seed } of CASES) {
  const name = `${size}-${typ}-${seed}`;
  const params = wizardParams(ui, [...web.ROZMIAR_MENU_LABELS], Object.values(TYPE_LABELS), size, typ);
  const genOpts = startGameGenOpts(params, web);
  globalThis.__d4rand = 0;
  globalThis.__d4streams = 0;
  console.info = () => {};
  const t0 = Date.now();
  const map = web.generujSwiat(seed, web.rozmiarFromMenuLabel(size), typ, genOpts);
  const ms = Date.now() - t0;
  console.info = quiet;
  if (globalThis.__d4streams !== 1) throw new Error(`mulberry32 streams: ${globalThis.__d4streams}`);
  if (map.seed !== seed) throw new Error('seed');
  const parts = canonicalParts(map, globalThis.__d4rand);
  const hashes = Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, fnv1a64(v)]));
  const full = fnv1a64(Object.entries(parts).map(([k, v]) => `#${k}\n${v}`).join(''));
  if (process.env.DUMP) {
    for (const [k, v] of Object.entries(parts)) fs.writeFileSync(path.join(process.env.DUMP, `web-${name}-${k}.txt`), v);
  }
  const stats = biomeStats(map, map.wysokoscR, typ, web);
  lines.push(JSON.stringify({ name, typ, seed, width: map.szerokoscQ, height: map.wysokoscR, genOpts, full, parts: hashes, ...stats }));
  fs.writeFileSync(outArg, `{"pin":"${PIN}","columns":${JSON.stringify(COLUMNS)},"cases":[\n${lines.join(',\n')}\n]}\n`);
  console.log(`${name}: ${ms} ms, full=${full}, total=${stats.total}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`ok: ${lines.length} cases -> ${outArg}`);
process.exit(0);

// D4 POSTEP-GENERACJI - progress vectors (sequence of reportMapGenPhase events) from the RUNNING web code.
// Derived from gen_d4_golden_maps.mjs (same wizard, genOpts and hashes); the run section is new.
// D4 golden maps - hash generator from the RUNNING web code (pin below, sources unmodified).
// Topic: R-CLAUDE-D4-MAPA-ZLOTA-SEEDY-20261223. Consumers: ../p6_d4_golden_maps*.rs.
//
// Usage (temporary directories outside the repo; no build inside gra/):
//   git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <DIR>
//   npm i --prefix <TOOL> esbuild jsdom
//   TOOL=<TOOL> node gen_d4_golden_maps.mjs <DIR>/gra/src <out.json> <Malenki|Mały|Standardowy> [typ/seed]
// Without `typ/seed` the whole file of that map size is written; with it only that case (one line
// of the file, for a quick re-check).
//
// 1. genOpts: the real wizard `ui/newGameFlow.ts` runs in jsdom with empty preferences. The driver
//    clicks through it, picks map size and world type with the arrow buttons (shortest way from the
//    default option) and presses "Rozpocznij grę"; `onStart` gives the real `NewGameParams`.
//    `main.ts` (applyMenuParams + doStartGame) cannot run in node, so its few genOpts lines are
//    repeated in `startGameGenOpts`; the script fails if those lines are not in the pinned main.ts.
// 2. Map: `generujSwiat(seed, rozmiar, typ, genOpts)`, the call made by `map/genWorker.ts`, with the
//    default river switch (no location/localStorage in node: enabled, phase `main+medium`).
// 3. rand() calls are counted without touching the sources: `mulberry32` imported by
//    `map/generator.ts` is resolved to a module that re-exports gen-helpers with a counting wrapper.
//
// Canonical serialisation (UTF-8, "\n" after every line, hexes in Object.keys order):
//   keys         <q,r>
//   terrain      <q,r>=<terenBazowy>
//   overlay      <q,r>=<nakladka>
//   rivers       <q,r>=<0|1 rzeka.obecna>:<rzeka.krawedzie joined with ",">
//   deposits     <q,r>=<zloze or "">:<zlozeMinEra or "">
//   villages     <q,r>=<0|1 wioska.istnieje>
//   riverPaths   <kind>:<q,r joined with ";">      (path order)
//   starts       <q,r>                             (startPositions order)
//   randCalls    <number>
// Part hash = FNV-1a 64 of the part text (16 lowercase hex digits). Full hash = FNV-1a 64 of all
// parts in the order above, each preceded by the line "#<part name>".

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const TYPES = ['kontynenty', 'pangea', 'wyspy', 'ziemia'];
const TYPE_LABELS = { kontynenty: 'Kontynenty', pangea: 'Pangea', wyspy: 'Wyspy', ziemia: 'Ziemia' };
const SIZES = ['Malenki', 'Mały', 'Standardowy'];
const SEEDS = [17, 4711, 86420, 314159, 765432];

const [, , srcArg, outArg, size, only] = process.argv;
const RIVER_MODE = process.env.RIVER_MODE || 'default';
if (!['default', 'main', 'all', 'off'].includes(RIVER_MODE)) throw new Error(`RIVER_MODE: ${RIVER_MODE}`);
if (!srcArg || !outArg || !SIZES.includes(size) || !process.env.TOOL) {
  console.error('usage: TOOL=<dir with node_modules> node gen_d4_golden_maps.mjs <gra/src> <out.json> <Malenki|Mały|Standardowy> [typ/seed]');
  process.exit(2);
}
const srcDir = path.resolve(srcArg);
const tool = createRequire(path.join(path.resolve(process.env.TOOL), 'noop.js'));
const esbuild = tool('esbuild');
const { JSDOM } = tool('jsdom');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'd4-golden-'));

// Latin-square rotation: every world type occurs at every size.
const sizeIdx = SIZES.indexOf(size);
const CASES = SEEDS.map((seed, i) => ({ seed, typ: TYPES[(i + sizeIdx) % TYPES.length] }))
  .filter((c) => !only || only === `${c.typ}/${c.seed}`);
if (CASES.length === 0) throw new Error(`no case ${only} at ${size}`);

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

// --- run (D4 POSTEP-GENERACJI: sequence of reportMapGenPhase callbacks, same maps as the golden set) ---

const quiet = console.info;
const web = await bundle('map', `
export { generujSwiat, rozmiarFromMenuLabel, ROZMIAR_MENU_LABELS } from './map/generator';
export { setRiverGenEnabledOverride, setRiverGenPhaseOverride } from './map/riverGenSwitch';
export * from './map/newGameMapDefaults';`, [countRand]);
const ui = await bundle('ui', "export { showNewGameFlow } from './ui/newGameFlow';", [assetStub]);

// Web phase label (faza argument of onProgress, mapGenProgress.ts MAP_GEN_PHASE_LABELS + generator.ts:849) -> key.
const KEY_BY_LABEL = {
  'Przygotowanie siatki': 'prep',
  'Klimat i teren bazowy': 'terrain',
  'Ląd i ocean': 'landSea',
  'Relief (góry i wzgórza)': 'relief',
  'Płytkie morze': 'coast',
  'Rzeki — główne': 'riversMain',
  'Rzeki — uzupełnianie': 'riversFill',
  'Las i roślinność': 'forest',
  'Złoża mineralne': 'deposits',
  'Pozycje startowe': 'starts',
  'Gotowe': 'done',
};
const cases = [];
for (const { typ, seed } of CASES) {
  const params = wizardParams(ui, [...web.ROZMIAR_MENU_LABELS], Object.values(TYPE_LABELS), typ);
  const genOpts = startGameGenOpts(params, web);
  globalThis.__d4rand = 0;
  globalThis.__d4streams = 0;
  const progress = [];
  // RIVER_MODE: river switch of the web (riverGenSwitch.ts overrides, as genWorker sets them). `default` = none.
  if (RIVER_MODE !== 'default') {
    web.setRiverGenEnabledOverride(RIVER_MODE !== 'off');
    web.setRiverGenPhaseOverride(RIVER_MODE === 'main' ? 'main' : RIVER_MODE === 'all' ? 'all' : null);
  }
  console.info = () => {};
  const t0 = Date.now();
  const map = web.generujSwiat(
    seed,
    web.rozmiarFromMenuLabel(size),
    typ,
    genOpts,
    (faza, pct, phaseNum, phaseTotal) => {
      if (!(faza in KEY_BY_LABEL)) throw new Error(`unknown phase label: ${faza}`);
      progress.push({ key: KEY_BY_LABEL[faza], pct, phaseNum, phaseTotal });
    },
  );
  const ms = Date.now() - t0;
  web.setRiverGenEnabledOverride(null);
  web.setRiverGenPhaseOverride(null);
  console.info = quiet;
  if (globalThis.__d4streams !== 1) throw new Error(`mulberry32 streams: ${globalThis.__d4streams}`);
  if (map.seed !== seed) throw new Error('seed');
  const parts = canonicalParts(map, globalThis.__d4rand);
  const full = fnv1a64(Object.entries(parts).map(([k, v]) => `#${k}\n${v}`).join(''));
  const last = progress[progress.length - 1];
  if (!last || last.key !== 'done' || last.pct !== 100) throw new Error('last progress event is not done 100');
  cases.push({
    typ, seed, width: map.szerokoscQ, height: map.wysokoscR, genOpts, full, randCalls: globalThis.__d4rand, progress,
  });
  console.log(`${size} ${typ}/${seed}: ${ms} ms, full=${full}, events=${progress.length}, randCalls=${globalThis.__d4rand}`);
}
if (!process.env.OUT) throw new Error('OUT (output file) is required');
fs.writeFileSync(process.env.OUT, `${JSON.stringify({ pin: PIN, size, riverMode: RIVER_MODE, cases }, null, 1)}\n`);

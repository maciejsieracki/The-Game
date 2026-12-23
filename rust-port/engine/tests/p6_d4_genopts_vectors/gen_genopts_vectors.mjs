// R-CLAUDE-D4-GENOPTS-GENERATE-20261223 - session map vectors from the RUNNING web (pin 07d2fbd72).
//
// Usage (temporary directory outside the repo; no build inside gra/):
//   git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <DIR>
//   ESBUILD=<path to node_modules/esbuild> node gen_genopts_vectors.mjs <DIR>/gra/src <out.json>
//
// Input of every case = the new-game wizard DTO (`NewGameParams`). The generator arguments are built by
// the web code itself: the statements of `applyMenuParams` and the `generujSwiatAsync(...)` arguments of
// `doStartGame` are cut out of the pinned `main.ts` by text anchors (each anchor must be unique) and
// compiled unchanged. The wizard's default land share (slider not touched, `landFractionCustom: false`)
// comes from the web `defaultLandFractionPercentForTyp`, as in `newGameFlow.ts` `syncAdvLandFromWorldType`.
// The map comes from `generujSwiat` (what `genWorker.ts` runs), default river switch.
// The only patch in the generator is a counter around `rand` (as in `gen_m18_b_vectors.mjs`).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const [, , srcDir, outArg] = process.argv;
if (!srcDir || !outArg) {
  console.error('usage: ESBUILD=<esbuild module dir> node gen_genopts_vectors.mjs <gra/src> <out.json>');
  process.exit(2);
}

// ---- web code under test --------------------------------------------------------------------------

const genPath = path.join(srcDir, 'map', 'generator.ts');
let gen = fs.readFileSync(genPath, 'utf8');
const RAND = 'const rand = mulberry32(effectiveSeed);';
if (gen.split(RAND).length !== 2) throw new Error('rand anchor not unique');
gen = gen.replace(
  RAND,
  'const __rand0 = mulberry32(effectiveSeed); const rand = () => { (globalThis as any).__rc++; return __rand0(); };',
);
fs.writeFileSync(path.join(srcDir, 'map', 'generator.genopts.ts'), gen);

const main = fs.readFileSync(path.join(srcDir, 'main.ts'), 'utf8');
/** Text from the unique `start` anchor through the first `end` after it (both included). */
function cut(start, end) {
  const parts = main.split(start);
  if (parts.length !== 2) throw new Error(`anchor found ${parts.length - 1}x: ${start}`);
  const stop = parts[1].indexOf(end);
  if (stop < 0) throw new Error(`end anchor missing: ${end}`);
  return start + parts[1].slice(0, stop + end.length);
}
const CALL = 'newMap = await generujSwiatAsync(newSeed, rozmiar, _menuTypSwiata, {';
const callArgs = cut(CALL, 'villageRewardsEnabled: params.villageRewardsEnabled ?? true,\n        }')
  .slice(CALL.length - 1);
const harness = `
import { generujSwiat, rozmiarFromMenuLabel } from './map/generator.genopts';
import {
  clampMiastaPanstwaCount, DEFAULT_WORLD_DENSITY, defaultCivTypesFromMapLabel,
  defaultLandFractionPercentForTyp, defaultMiastaPanstwaFromMapLabel, typSwiataFromMenuLabel,
} from './map/newGameMapDefaults';
type TypSwiata = any;
export {
  defaultCivTypesFromMapLabel, defaultLandFractionPercentForTyp, defaultMiastaPanstwaFromMapLabel,
  DEFAULT_WORLD_DENSITY,
};
export function callArguments(params: any) {
  let _menuTypSwiata: any, _menuEpochId: any, _menuDifficulty: any, _menuMapSize: any;
  let _menuCivTypesCount: any, _menuSelectedAiCivIds: any, _menuCityStates: any, _menuRivals: any;
  let _menuWorldDensity: any, _gameSeed: any;
  ${cut("const VALID_TYP: TypSwiata[] = ['kontynenty', 'pangea', 'wyspy', 'ziemia'];\n      const resolveTypSwiata", '_menuDifficulty = diff;')}
  ${cut('const csOverrideRaw = params.advanced?.cityStateDifficultyOverride;', '\n')}
  ${cut("_menuMapSize = params.mapSize || 'Standardowy';", '_menuWorldDensity = params.worldDensity ?? { ...DEFAULT_WORLD_DENSITY };')}
  ${cut('const rozmiar = rozmiarFromMenuLabel(_menuMapSize);\n      const newSeed = params.seed > 0', '_gameSeed = newSeed;')}
  const genOpts = ${callArgs};
  return { seed: newSeed, rozmiar, typ: _menuTypSwiata, genOpts };
}
export const run = (a: any) => generujSwiat(a.seed, a.rozmiar, a.typ, a.genOpts);
`;

const esbuild = await import(pathToFileURL(path.join(process.env.ESBUILD ?? 'esbuild', 'lib', 'main.js')).href);
const outFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'genopts-')), 'gen.mjs');
await esbuild.build({
  stdin: { contents: harness, resolveDir: srcDir, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: outFile, logLevel: 'error',
});
const web = await import(pathToFileURL(outFile).href);

// ---- wizard settings ------------------------------------------------------------------------------

/** Wizard DTO with untouched defaults; `over` = what the player changed. */
function wizard(typSwiata, seed, over = {}) {
  const mapSize = 'Malenki';
  const landFractionCustom = over.landFractionPercent !== undefined;
  const landFractionPercent = over.landFractionPercent ?? web.defaultLandFractionPercentForTyp(typSwiata);
  return {
    civId: 'rzymianie', epochId: 'kamien', difficulty: 'Normalny', mapSize, typSwiata, seed,
    civTypesCount: web.defaultCivTypesFromMapLabel(mapSize),
    cityStatesCount: web.defaultMiastaPanstwaFromMapLabel(mapSize),
    worldDensity: { ...web.DEFAULT_WORLD_DENSITY },
    villageRewardsEnabled: true,
    ...over,
    landFractionPercent,
    advanced: { landFractionPercent, landFractionCustom },
  };
}
const density = (t) => ({ resources: t, rivers: t, desert: t, forest: t, relief: t });
const CASES = [
  ['default-kontynenty', wizard('kontynenty', 1234)],
  ['default-pangea', wizard('pangea', 1234)],
  ['default-wyspy', wizard('wyspy', 1234)],
  ['default-ziemia', wizard('ziemia', 1234)],
  ['density-low', wizard('kontynenty', 1234, { worldDensity: density('low') })],
  ['density-high', wizard('kontynenty', 1234, { worldDensity: density('high') })],
  ['density-mixed', wizard('wyspy', 987654, {
    worldDensity: { resources: 'high', rivers: 'low', desert: 'high', forest: 'low', relief: 'medium' },
  })],
  ['land-50', wizard('kontynenty', 1234, { landFractionPercent: 50 })],
  ['land-30-pangea', wizard('pangea', 1234, { landFractionPercent: 30 })],
  ['difficulty-easy', wizard('kontynenty', 1234, { difficulty: 'Łatwy' })],
  ['difficulty-hard', wizard('kontynenty', 1234, { difficulty: 'Trudny' })],
  ['villages-off', wizard('kontynenty', 1234, { villageRewardsEnabled: false })],
  ['civ-types-6', wizard('kontynenty', 1234, { civTypesCount: 6 })],
  ['city-states-1', wizard('kontynenty', 1234, { cityStatesCount: 1 })],
];

// ---- output ---------------------------------------------------------------------------------------

const T_CODE = {
  morze: 'S', plytkie_morze: 's', laka: 'L', rownina: 'R', pustynia: 'P', wzgorza: 'W', gory: 'G', polarny: 'X',
};
const O_CODE = {
  brak: '.', las: 'F', zloze_gliny: 'c', zloze_rudy: 'o', zloze_konia: 'h', zloze_owiec: 'w', zloze_bydla: 'b', zloze_lamy: 'l',
};
const cases = [];
for (const [name, params] of CASES) {
  const args = web.callArguments(params);
  globalThis.__rc = 0;
  const info = console.info;
  console.info = () => {};
  const t0 = Date.now();
  let map;
  try {
    map = web.run(args);
  } finally {
    console.info = info;
  }
  const webMs = Date.now() - t0;
  const keys = Object.keys(map.hexes);
  let terrain = '';
  let overlay = '';
  let river = '';
  const edges = [];
  const deposits = [];
  const villages = [];
  keys.forEach((k, i) => {
    const h = map.hexes[k];
    const t = T_CODE[h.terenBazowy];
    const o = O_CODE[h.nakladka];
    if (!t || !o) throw new Error(`unknown code ${h.terenBazowy}/${h.nakladka}`);
    terrain += t;
    overlay += o;
    river += h.rzeka?.obecna ? '1' : '0';
    if (h.rzeka?.obecna && h.rzeka.krawedzie?.length) edges.push(`${i}:${h.rzeka.krawedzie.join(',')}`);
    if (h.zloze != null || h.zlozeMinEra != null) deposits.push(`${i}:${h.zloze ?? ''}:${h.zlozeMinEra ?? ''}`);
    if (h.wioska?.istnieje) villages.push(k);
  });
  cases.push({
    name, params, genOpts: args.genOpts, rozmiar: args.rozmiar, seed: map.seed,
    keysFirst: keys[0], keysLast: keys[keys.length - 1], count: keys.length, randCalls: globalThis.__rc,
    terrain, overlay, river, edges, deposits, villages,
    paths: map.riverPaths.map((p) => p.map((c) => `${c.q},${c.r}`).join(';')),
    kinds: map.riverPathKinds,
    starts: map.startPositions.map((p) => `${p.q},${p.r}`),
  });
  console.log(`${name}: ${webMs} ms, villages=${villages.length}, deposits=${deposits.length}, genOpts=${JSON.stringify(args.genOpts)}`);
}
fs.writeFileSync(outArg, `{"pin":"${PIN}","cases":[\n${cases.map((c) => JSON.stringify(c)).join(',\n')}\n]}\n`);
console.log(`ok: ${cases.length} cases -> ${outArg}`);

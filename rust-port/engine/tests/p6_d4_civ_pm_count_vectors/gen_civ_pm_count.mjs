// R-CLAUDE-D4-CIV-PM-COUNT-20261230 - civilization-type and city-state counts from the RUNNING web.
// Consumer: ../p6_d4_civ_pm_count.rs.
//
// Usage (temporary directory outside the repo; no build inside gra/):
//   git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <DIR>
//   ESBUILD=<path to node_modules/esbuild> node gen_civ_pm_count.mjs <DIR>/gra/src <out.json>
//
// No web source is changed. `main.ts` cannot run in node, so its statements are cut out by unique text
// anchors and compiled verbatim:
//   - `applyMenuParams`: the two counts (and the map size label);
//   - the `generujSwiatAsync(...)` arguments of `doStartGame`: the generator input;
//   - `buildClusterStartPlan({...})` of `applyClusterStartPlan`: the start of the game.
//
// `counts` cases: wizard DTO -> numbers built by the web, plus `starts` = whether the web cluster plan
// runs with them or throws (the game does not start then). `games` cases: full new game, villages of the
// generated map and the start plan.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const [, , srcArg, outArg] = process.argv;
if (!srcArg || !outArg) {
  console.error('usage: ESBUILD=<esbuild module dir> node gen_civ_pm_count.mjs <gra/src> <out.json>');
  process.exit(2);
}
const srcDir = path.resolve(srcArg);

// ---- web code under test --------------------------------------------------------------------------

const main = fs.readFileSync(path.join(srcDir, 'main.ts'), 'utf8').replace(/\r\n/g, '\n');
/** Text from the unique `start` anchor through the first `end` after it (both included). */
function cut(start, end) {
  const parts = main.split(start);
  if (parts.length !== 2) throw new Error(`anchor found ${parts.length - 1}x: ${start}`);
  const stop = parts[1].indexOf(end);
  if (stop < 0) throw new Error(`end anchor missing: ${end}`);
  return start + parts[1].slice(0, stop + end.length);
}
const MAP_CALL = 'newMap = await generujSwiatAsync(newSeed, rozmiar, _menuTypSwiata, {';
const mapCallArgs = cut(MAP_CALL, 'villageRewardsEnabled: params.villageRewardsEnabled ?? true,\n        }')
  .slice(MAP_CALL.length - 1);
const PLAN_CALL = 'applyClusterStartPlan(_menuCivId, newSeed, _menuCityStates, {';
const planCallOpts = cut(PLAN_CALL, 'humanDistanceMode: params.humanDistanceMode,\n      }').slice(PLAN_CALL.length - 1);
const harness = `
import { generujSwiat, rozmiarFromMenuLabel } from './map/generator';
import {
  aktywneTypyFromMapLabel, clampMiastaPanstwaCount, DEFAULT_WORLD_DENSITY, defaultCivTypesFromMapLabel,
  defaultMiastaPanstwaFromMapLabel, typSwiataFromMenuLabel,
} from './map/newGameMapDefaults';
import { buildClusterStartPlan } from './game/cluster-start';
type TypSwiata = any;
export { generujSwiat };
export function newGame(params: any, data: any) {
  let _menuTypSwiata: any, _menuEpochId: any, _menuDifficulty: any, _menuMapSize: any;
  let _menuCivTypesCount: any, _menuSelectedAiCivIds: any, _menuCityStates: any, _menuRivals: any;
  let _menuWorldDensity: any, _gameSeed: any, _menuCivId: any;
  ${cut("const VALID_TYP: TypSwiata[] = ['kontynenty', 'pangea', 'wyspy', 'ziemia'];\n      const resolveTypSwiata", '_menuDifficulty = diff;')}
  ${cut('const csOverrideRaw = params.advanced?.cityStateDifficultyOverride;', '\n')}
  ${cut("_menuCivId = params.civId || 'rzymianie';", '\n')}
  ${cut("_menuMapSize = params.mapSize || 'Standardowy';", '_menuWorldDensity = params.worldDensity ?? { ...DEFAULT_WORLD_DENSITY };')}
  ${cut('const rozmiar = rozmiarFromMenuLabel(_menuMapSize);\n      const newSeed = params.seed > 0', '_gameSeed = newSeed;')}
  const genOpts = ${mapCallArgs};
  const applyClusterStartPlan = (map: any, playerCivId: any, seed: any, rywaleNaKlaster: any, opts: any) => {
    ${cut('const plan = buildClusterStartPlan({\n        map,\n        civs: data.civs,', '\n      });')}
    return plan;
  };
  return {
    civ: _menuCivTypesCount, cityStates: _menuCityStates, rivals: _menuRivals,
    seed: newSeed, rozmiar, typ: _menuTypSwiata, genOpts,
    plan: (map: any) => applyClusterStartPlan(map, _menuCivId, newSeed, _menuCityStates, ${planCallOpts}),
  };
}
`;
const esbuild = await import(pathToFileURL(path.join(process.env.ESBUILD ?? 'esbuild', 'lib', 'main.js')).href);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'd4cpm-'));
const bundle = path.join(tmp, 'web.mjs');
await esbuild.build({
  stdin: { contents: harness, resolveDir: srcDir, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: bundle, logLevel: 'error',
  define: { 'import.meta.env': '{}' },
});
const web = await import(pathToFileURL(bundle).href);
fs.rmSync(tmp, { recursive: true, force: true });
const readData = (f) => JSON.parse(fs.readFileSync(path.join(srcDir, '..', 'data', f), 'utf8'));
const data = { civs: readData('civs.json'), cityNamesPools: readData('city-names-pools.json') };
const print = console.log;
console.log = console.info = console.warn = () => {};

// ---- input ----------------------------------------------------------------------------------------

/** Wizard DTO of a small continents map; `over` replaces fields, `undefined` removes one. */
function wizard(over = {}, override = null) {
  const params = {
    civId: 'rzymianie', epochId: 'kamien', difficulty: 'Normalny', mapSize: 'Malenki', typSwiata: 'kontynenty',
    seed: 1234, civTypesCount: 3, cityStatesCount: 2,
    worldDensity: { resources: 'medium', rivers: 'medium', desert: 'medium', forest: 'medium', relief: 'medium' },
    villageRewardsEnabled: true, landFractionPercent: 30,
    advanced: { landFractionPercent: 30, landFractionCustom: false, cityStateDifficultyOverride: override },
    ...over,
  };
  return JSON.parse(JSON.stringify(params));
}

const countCases = [];
const add = (name, over, override) => countCases.push([name, wizard(over, override)]);
for (const mapSize of ['Maleńki', 'Malenki', 'Mały', 'Średni', 'Standardowy', 'Duży', 'Ogromny', 'Super', 'xx', '', undefined]) { // i18n-allow: map size labels sent by the web wizard
  add(`defaults-${mapSize}`, { mapSize, civTypesCount: undefined, cityStatesCount: undefined });
}
// The web takes the default without the start epoch (Stone Age), whatever epoch the game starts in.
for (const epochId of ['braz', 'zelazo']) {
  for (const mapSize of ['Malenki', 'Standardowy', 'Super']) {
    add(`defaults-${epochId}-${mapSize}`, { epochId, mapSize, civTypesCount: undefined, cityStatesCount: undefined });
  }
}
const label = (v) => (v === undefined ? 'missing' : JSON.stringify(v));
for (const v of [undefined, null, 0, false, '', 1, 3, 5, 8, 9, 15, 16, 100, 65535, 65536, 70000, 1e12,
  '5', ' 4 ', '1e1', '0x5', '7.0', 'Infinity', true, -1, 'abc', '0', '-2', ' ', 'inf', 'nan', '-Infinity']) {
  add(`civ-${label(v)}`, { civTypesCount: v });
}
for (const v of [undefined, null, 0, false, '', 1, 9, 10, 15, 100000, -3, 2.7, 0.5, 1e21, '4', '0', 'abc', ' ',
  '0x5', '0X8', '0b11', '0o7', '1e1', '-0x5', '0x', 'Infinity', true]) {
  add(`states-${label(v)}`, { cityStatesCount: v });
}
for (const v of ['0', '2', '7', '12', '-3', 'abc', '3.9', '0x5', '', 0, 2.7, 12, -4, 1e21, null]) {
  add(`rivals-${label(v)}`, { cityStatesCount: undefined, rivals: v });
}
add('states-win-over-rivals', { cityStatesCount: 3, rivals: '8' });
add('states-zero-rivals-used', { cityStatesCount: 0, rivals: '8' });
add('off-slider-6', { cityStatesCount: 6, rivals: '6' }, 'off');
add('off-slider-15', { cityStatesCount: 15 }, 'off');
add('off-rivals-only', { cityStatesCount: undefined, rivals: '7' }, 'off');
add('off-nothing', { cityStatesCount: undefined }, 'off');
add('off-text', { cityStatesCount: 'abc' }, 'off');
for (const override of ['easy', 'normal', 'hard', 'OFF', '']) add(`override-${label(override)}`, {}, override);

const gameCases = [
  ['game-off-slider', wizard({ cityStatesCount: 6, rivals: '6' }, 'off')],
  ['game-off-no-counts', wizard({ cityStatesCount: undefined }, 'off')],
  ['game-civ-missing', wizard({ civTypesCount: undefined })],
  ['game-civ-zero', wizard({ civTypesCount: 0 })],
  ['game-civ-text', wizard({ civTypesCount: '4' })],
  ['game-civ-over-roster', wizard({ civTypesCount: 100 })],
  ['game-states-default', wizard({ cityStatesCount: undefined, rivals: '0' })],
  ['game-states-from-rivals', wizard({ cityStatesCount: 0, rivals: '2' })],
  ['game-states-over-max', wizard({ cityStatesCount: 15 })],
];

// ---- run ------------------------------------------------------------------------------------------

/**
 * Value of the port's `u16` field for a web count: JS `Number()`, saturated at the field's maximum.
 * A count that makes the web village target infinite is not modelled by the port (see
 * `civ_types_count_or_zero`): the `civ-"Infinity"` case covers the counts only, not the villages.
 */
const portCount = (v) => Math.min(Number(v), 65535);

const probe = web.newGame(wizard(), data);
const probeMap = web.generujSwiat(probe.seed, probe.rozmiar, probe.typ, probe.genOpts);

const counts = countCases.map(([name, params]) => {
  const game = web.newGame(params, data);
  let starts = true;
  try {
    game.plan(probeMap);
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    starts = false;
  }
  const out = { name, params, starts };
  if (starts) {
    out.civTypesCount = portCount(game.civ);
    out.cityStatesCount = game.cityStates;
    out.rivals = game.rivals;
  }
  return out;
});

const games = gameCases.map(([name, params]) => {
  const game = web.newGame(params, data);
  const map = web.generujSwiat(game.seed, game.rozmiar, game.typ, game.genOpts);
  const plan = game.plan(map);
  const villages = Object.values(map.hexes)
    .filter((h) => h.wioska?.istnieje)
    .sort((a, b) => a.coords.r - b.coords.r || a.coords.q - b.coords.q)
    .map((h) => [h.coords.q, h.coords.r]);
  return {
    name, params,
    civTypesCount: portCount(game.civ), cityStatesCount: game.cityStates,
    villages,
    start: [plan.playerStartHex.q, plan.playerStartHex.r],
    aiOwners: [...plan.aiOwnerCivMap],
    spawnCities: plan.spawnCities.map((c) => [c.q, c.r, c.ownerId, c.name]),
    pendingRivals: plan.pendingSameTypeRivals,
    pendingRivalOwners: plan.pendingSameTypeRivalOwnerIds,
  };
});

const lines = (items) => items.map((c) => JSON.stringify(c)).join(',\n');
fs.writeFileSync(outArg, `{"pin":"${PIN}","counts":[\n${lines(counts)}\n],"games":[\n${lines(games)}\n]}\n`);
for (const c of counts) {
  print(`${c.name}: ${c.starts ? `civ=${c.civTypesCount} states=${c.cityStatesCount}` : 'web does not start'}`);
}
for (const g of games) {
  print(`${g.name}: civ=${g.civTypesCount} states=${g.cityStatesCount} villages=${g.villages.length} `
    + `ai=${g.aiOwners.length} pending=${g.pendingRivals}`);
}
print(`ok: ${counts.length} counts, ${games.length} games -> ${outArg}`);

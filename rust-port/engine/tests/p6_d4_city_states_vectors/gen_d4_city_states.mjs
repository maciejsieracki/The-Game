// R-CLAUDE-D4-MIASTA-PANSTWA-ROZMIESZCZENIE - city states of a new session (positions, owners, count)
// from the RUNNING web code (pin 07d2fbd72). Consumer: ../p6_d4_city_states.rs.
//
// Usage (temporary directories outside the repo; no build inside gra/):
//   git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <DIR>
//   npm i --prefix <TOOL> esbuild three            (versions of gra/package.json)
//   export ESBUILD=<TOOL>/node_modules/esbuild
//   node gen_d4_city_states.mjs <DIR>/gra/src <out.json>            committed test vectors
//   node gen_d4_city_states.mjs <DIR>/gra/src <out.json> --sweep    wider measurement, not committed
//   Rust side of the measurement: D4_CITY_STATE_VECTORS=<out.json> cargo test ... city_states
//
// Input of a case = the new-game wizard DTO (`NewGameParams`). No web source is changed. `main.ts` cannot
// run in node, so its statements are cut out of the pinned file and executed unchanged:
//   - `applyMenuParams`: difficulty, the two city-state difficulty axes, the city-state count, civ types;
//   - the `generujSwiatAsync(...)` arguments of `doStartGame`: the generator input;
//   - the closures of the start, in the order of the game (CLOSURES): `applyClusterStartPlan` ->
//     `tryFoundPlayerCityAt` -> `spawnPendingSameTypeRivals` -> `spawnPendingForeignClusters` ->
//     `grantCityStateStartUnits`.
// Every function they import comes from the real modules. Only the closure variables of main.ts are
// supplied: STATE (game state), NOOP (render, HUD, fog, economy, player and major-AI units; none of them
// reads or writes a city position, a city owner or the owner registry) and a unit recorder. A free
// identifier that is in neither list throws, so nothing is stubbed silently.
//
// `mapHash` = FNV-1a over terrain, forest and river (row-major): proves the port starts from the same map.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const DIFFICULTIES = ['Łatwy', 'Normalny', 'Trudny']; // i18n-allow: difficulty labels sent by the wizard
// "City-state difficulty" of the wizard: not set (derived from the game difficulty), three levels, off.
const OVERRIDES = [null, 'easy', 'normal', 'hard', 'off'];
const TYPES = ['kontynenty', 'pangea', 'wyspy', 'ziemia'];
// Committed matrix: per world type one seed and two player civs, one of each `ai_profil_obronna` value of
// civ-matrix.json (babilonia, asyria, fenicjanie have 0; they enter in the Bronze Age).
const MATRIX = [
  ['kontynenty', 1234, [['rzymianie', 'kamien'], ['babilonia', 'braz']]],
  ['pangea', 777, [['grecy', 'kamien'], ['asyria', 'braz']]],
  ['wyspy', 31337, [['egipt', 'kamien'], ['fenicjanie', 'braz']]],
  ['ziemia', 4242, [['chinczycy', 'kamien'], ['asyria', 'braz']]],
];

const [, , srcArg, outArg, mode] = process.argv;
if (!srcArg || !outArg || !process.env.ESBUILD) {
  console.error('usage: see the header');
  process.exit(2);
}
const srcDir = path.resolve(srcArg);
const esbuild = await import(pathToFileURL(path.join(process.env.ESBUILD, 'lib', 'main.js')).href);

// ---- web code under test --------------------------------------------------------------------------

const main = fs.readFileSync(path.join(srcDir, 'main.ts'), 'utf8').replace(/\r\n/g, '\n');
const mainLines = main.split('\n');
/** Text from the unique `start` anchor through the first `end` after it (both included). */
function cut(start, end) {
  const parts = main.split(start);
  if (parts.length !== 2) throw new Error(`anchor found ${parts.length - 1}x: ${start}`);
  const stop = parts[1].indexOf(end);
  if (stop < 0) throw new Error(`end anchor missing: ${end}`);
  return start + parts[1].slice(0, stop + end.length);
}
function extractFn(name) {
  const hits = mainLines.flatMap((l, i) => (l.startsWith(`    function ${name}(`) ? [i] : []));
  if (hits.length !== 1) throw new Error(`${name}: expected 1 declaration, found ${hits.length}`);
  let end = hits[0] + 1;
  while (mainLines[end] !== '    }') end++;
  return mainLines.slice(hits[0], end + 1).join('\n');
}

const MAP_CALL = 'newMap = await generujSwiatAsync(newSeed, rozmiar, _menuTypSwiata, {';
const mapCallArgs = cut(MAP_CALL, 'villageRewardsEnabled: params.villageRewardsEnabled ?? true,\n        }')
  .slice(MAP_CALL.length - 1);
const menuHarness = `
import { rozmiarFromMenuLabel } from './map/generator';
import {
  clampMiastaPanstwaCount, DEFAULT_WORLD_DENSITY, defaultCivTypesFromMapLabel,
  defaultLandFractionPercentForTyp, defaultMiastaPanstwaFromMapLabel, typSwiataFromMenuLabel,
} from './map/newGameMapDefaults';
import { cityStateDifficultyFromGameDifficulty } from './game/city-state-difficulty';
import { startRevealRadiusForDifficulty } from './map/startScoring';
import { HUMAN_OWNER_PRIMARY } from './game/human-seats';
type TypSwiata = any;
export function newGame(params: any) {
  let _menuTypSwiata: any, _menuEpochId: any, _menuDifficulty: any, _menuMapSize: any;
  let _menuCivTypesCount: any, _menuSelectedAiCivIds: any, _menuCityStates: any, _menuRivals: any;
  let _menuWorldDensity: any, _gameSeed: any, startRevealRadius: any, _menuCivId: any;
  let _menuCityStateDifficulty: any, _menuCityStateDifficultyVsPlayer: any, _menuCitySupport: any;
  let _menuCivIdByOwner: any;
  ${cut("const VALID_TYP: TypSwiata[] = ['kontynenty', 'pangea', 'wyspy', 'ziemia'];\n      const resolveTypSwiata", '_menuRivals = _menuCityStates;')}
  ${cut('_menuWorldDensity = params.worldDensity ?? { ...DEFAULT_WORLD_DENSITY };', '\n')}
  ${cut('const rozmiar = rozmiarFromMenuLabel(_menuMapSize);\n      const newSeed = params.seed > 0', '_gameSeed = newSeed;')}
  return {
    genOpts: ${mapCallArgs},
    seed: newSeed, rozmiar, typ: _menuTypSwiata, startRevealRadius,
    _menuCivId, _menuCivIdByOwner, _menuDifficulty, _menuEpochId, _menuMapSize, _menuCivTypesCount,
    _menuCityStates, _menuCityStateDifficulty, _menuCityStateDifficultyVsPlayer,
  };
}
`;
// `HUMAN_OWNER_PRIMARY` lives in the module main.ts imports it from.
const humanModule = /^import \{[^}]*\bHUMAN_OWNER_PRIMARY\b[^}]*\} from '(\.\/[^']+)';/m.exec(main);
if (!humanModule) throw new Error('HUMAN_OWNER_PRIMARY import');
const harnessSource = menuHarness.replace("from './game/human-seats'", `from '${humanModule[1]}'`);

const CLOSURES = [
  'applyClusterStartPlan', 'resolveFoundCityName', 'tryFoundPlayerCityAt', 'canFoundPlayerCityAt',
  'spawnPendingSameTypeRivals', 'spawnPendingForeignClusters', 'grantDifficultyStartBonusesForMajorCapital',
  'grantCityStateStartUnits', 'civTypeForOwner', 'aiDiffLevelForOwner', 'isCityStateOwner',
  'isAwaitingFirstPlayerCity', 'isInStartReveal', 'playerStartHexFor',
];
const NOOP = [
  'setupAiOwnerEpoch', 'resetDiplomaticDiscoveryUiState', 'setDiploRelation', 'getWiarygodnosc',
  'applyWiarygodnoscD4ToRelation', 'initEmpireFoodStates', 'initOwnerDefaultPodzialHandlu',
  'initOwnerDefaultCityFields', 'initUlepszeniaEmpireByOwner', 'applyAiAllocationProfiles',
  'ensureCitySaveDefaults', 'reconcileAllWorkedTiles', 'buildAllTerritoryNodes', 'finalizeCityFounding',
  'seedCityOwnerDefaults', 'applyLiveSafeRationForCity', 'refreshFog', '_cityRenderOpts', 'exitBuildMode',
  'hideCityPanelFull', 'clearPlayerUnitSelection', 'updateHud', 'refreshD1bHud', 'showHintMessage',
  'reconcileAllOwnerErasFromResearch', 'initDiplomaticContactSnapshot', 'initAllAiMajorSameCivRelations',
  'grantStartingScout', 'grantPlayerStartUnits', 'aiSeedPodzialHandlu', 'foundingTerritoryOpts',
  'hideHexPanel',
];
const { code: closureJs } = await esbuild.transform(CLOSURES.map(extractFn).join('\n'), { loader: 'ts' });

// Imports of main.ts used by the closures: taken from the same modules as in main.ts.
const imports = new Map();
for (const m of main.matchAll(/^import \{([^}]*)\} from '(\.\/[^']+)';/gm)) {
  for (const raw of m[1].replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').split(',')) {
    const spec = raw.trim();
    if (!spec || spec.startsWith('type ')) continue;
    const [name, alias = name] = spec.split(/\s+as\s+/);
    if (new RegExp(`(?<![\\w.])${alias}\\b`).test(closureJs) && !NOOP.includes(alias)) imports.set(alias, [name, m[2]]);
  }
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'd4cs-'));
const bundle = path.join(tmp, 'web.mjs');
await esbuild.build({
  stdin: {
    contents: [
      harnessSource,
      "export { generujSwiat } from './map/generator';",
      "export { defaultCivTypesFromMapLabel, defaultMiastaPanstwaFromMapLabel, maxCivTypesForStartEpoch } from './map/newGameMapDefaults';",
      "export { civIdsAvailableAtGameEpoch } from './game/civ-entry-epoch';",
      "export { loadGameData } from './data/loader';",
      ...[...imports].map(([alias, [name, file]]) => `export { ${name} as main_${alias} } from '${file}';`),
    ].join('\n'),
    resolveDir: srcDir,
    loader: 'ts',
  },
  nodePaths: [path.dirname(process.env.ESBUILD)], // `three`, pulled in by game/ai.ts -> render/improvements
  bundle: true, format: 'esm', platform: 'node', outfile: bundle, logLevel: 'error',
  define: { 'import.meta.env': '{}' },
});
const web = await import(pathToFileURL(bundle).href);
fs.rmSync(tmp, { recursive: true, force: true });
const say = (text) => process.stderr.write(`${text}\n`);
for (const k of ['info', 'warn', 'log']) console[k] = () => {};
const data = web.loadGameData();
const roster = data.civs.cywilizacje;

// ---- cases ----------------------------------------------------------------------------------------

function wizard({ civ, epoch, difficulty, override, typ, seed, size = 'Malenki', land = 30, states }) {
  if (!web.civIdsAvailableAtGameEpoch(roster, epoch).includes(civ)) throw new Error(`${civ} not in ${epoch}`);
  return {
    civId: civ, epochId: epoch, difficulty, mapSize: size, typSwiata: typ, seed,
    civTypesCount: Math.min(
      web.defaultCivTypesFromMapLabel(size, epoch, roster), web.maxCivTypesForStartEpoch(epoch, roster),
    ),
    cityStatesCount: states ?? web.defaultMiastaPanstwaFromMapLabel(size),
    worldDensity: { resources: 'medium', rivers: 'medium', desert: 'medium', forest: 'medium', relief: 'medium' },
    villageRewardsEnabled: true,
    landFractionPercent: land,
    advanced: { landFractionPercent: land, landFractionCustom: true, cityStateDifficultyOverride: override },
    selectedAiCivIds: [],
  };
}

const caseName = (p) =>
  [p.typSwiata, p.seed, p.mapSize, p.civId, p.difficulty, p.advanced.cityStateDifficultyOverride ?? 'auto',
    p.cityStatesCount].join('/');

function matrixCases() {
  const out = [];
  for (const [typ, seed, civs] of MATRIX) {
    for (const [civ, epoch] of civs) {
      for (const difficulty of DIFFICULTIES) {
        for (const override of OVERRIDES) {
          out.push(wizard({ civ, epoch, difficulty, override, typ, seed }));
        }
      }
    }
  }
  return out;
}

const EPOCH_OF = Object.fromEntries(roster.map((c) => [c.ikonaId, c.epokaWejscia]));
/** Every player civ on two seeds of every world type, every difficulty pair, and a bigger map. */
function sweepCases() {
  const out = [];
  for (const typ of TYPES) {
    for (const seed of [11, 2024]) {
      for (const civ of Object.keys(EPOCH_OF)) {
        out.push(wizard({ civ, epoch: EPOCH_OF[civ], difficulty: 'Normalny', override: null, typ, seed }));
      }
      for (const difficulty of DIFFICULTIES) {
        for (const override of OVERRIDES) {
          out.push(wizard({ civ: 'fenicjanie', epoch: 'braz', difficulty, override, typ, seed }));
          // The largest count the wizard offers on this size is clamped to 9 by the game.
          out.push(wizard({ civ: 'rzymianie', epoch: 'kamien', difficulty, override, typ, seed, states: 9 }));
        }
      }
      for (const [civ, epoch] of [['slowianie', 'zelazo'], ['babilonia', 'braz']]) {
        out.push(wizard({ civ, epoch, difficulty: 'Trudny', override: 'hard', typ, seed, size: 'Mały' })); // i18n-allow: wizard labels
      }
    }
  }
  return out;
}

// ---- run ------------------------------------------------------------------------------------------

const T_CODE = {
  morze: 'S', plytkie_morze: 's', laka: 'L', rownina: 'R', pustynia: 'P', wzgorza: 'W', gory: 'G', polarny: 'X',
};
function mapHash(map) {
  let h = 0x811c9dc5;
  const feed = (ch) => { h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0; };
  for (let r = 0; r < map.wysokoscR; r++) {
    for (let q = 0; q < map.szerokoscQ; q++) {
      const x = map.hexes[`${q},${r}`];
      feed(T_CODE[x.terenBazowy]);
      feed(x.nakladka === 'las' ? 'F' : '.');
      feed(x.rzeka?.obecna ? '1' : '0');
    }
  }
  return h;
}

/** A new-game session of the web closures; `units` records every unit the closures spawn. */
function webSession(game, map) {
  const state = {
    data, map, cities: [], units: [], turn: 1, playerPracaPool: 0, _lastPraca: 0,
    player: { civType: game._menuCivId, era: 1, ruchSwiataPace: 'krotki' },
    _menuCivId: game._menuCivId, _menuCivTypesCount: game._menuCivTypesCount,
    _menuMapSize: game._menuMapSize, _menuEpochId: game._menuEpochId, _menuDifficulty: game._menuDifficulty,
    _menuCityStateDifficulty: game._menuCityStateDifficulty,
    _menuCityStateDifficultyVsPlayer: game._menuCityStateDifficultyVsPlayer, _menuCityLimitBase: 10,
    _menuCivIdByOwner: game._menuCivIdByOwner,
    humanSeats: { humanOwnerIds: [0], activeHumanOwnerId: 0 },
    ME: () => 0, isMeSafe: (o) => o === 0, isHuman: (o) => o === 0, isBarbarian: (o) => o < 0,
    isAiImprovementOwner: (o) => o > 0,
    startRevealRadius: game.startRevealRadius,
    cityRenderer: { sync() {} },
    secondHumanCivIdForRivals: undefined, secondPlayerOwnerIdForRivals: null,
    ownerDefaultPodzialPracy: new Map(), ownerDefaultOkolicaFocus: new Map(),
    ownerDefaultBudowaProfil: new Map(), ownerDefaultPoziomRacji: new Map(),
    negotiationTable: [], warEventLog: [],
  };
  // Remaining closure variables: collections that are only cleared/filled, and plain assignments.
  const lazy = new Set();
  for (const m of closureJs.matchAll(/(?<![\w.])(\w+)\.(clear|has|set|add|get)\(/g)) lazy.add(m[1]);
  for (const m of closureJs.matchAll(/^\s+(\w+) = /gm)) lazy.add(m[1]);
  for (const name of lazy) {
    if (name in state || imports.has(name)) continue;
    if (new RegExp(`(?<![\\w.])(const|let) ${name}\\b`).test(closureJs)) continue;
    const isSet = new RegExp(`(?<![\\w.])${name}\\.add\\(`).test(closureJs)
      || new RegExp(`(const|let) ${name}\\b[^\\n]*new Set`).test(main);
    state[name] = isSet ? new Set() : new Map();
  }
  for (const alias of imports.keys()) state[alias] = web[`main_${alias}`];
  for (const name of NOOP) state[name] = () => ({});
  state.spawnDifficultyBonusUnit = (ownerId, typeId, q, r) => { state.units.push({ ownerId, typeId, q, r }); };
  const env = new Proxy(state, { has: (t, k) => k in t, get: (t, k) => (k === Symbol.unscopables ? undefined : t[k]) });
  const make = new Function('env', `with (env) {\n${closureJs}\nreturn { applyClusterStartPlan, tryFoundPlayerCityAt };\n}`);
  return { state, fns: make(env) };
}

const maps = new Map(); // JSON of (size, type, seed, genOpts) -> map
const results = new Map(); // JSON of a result -> index
const rows = [];
const started = Date.now();
const cases = mode === '--sweep' ? sweepCases() : matrixCases();
for (const params of cases) {
  const game = web.newGame(params);
  const key = JSON.stringify([game.seed, game.rozmiar, game.typ, game.genOpts]);
  if (!maps.has(key)) maps.set(key, web.generujSwiat(game.seed, game.rozmiar, game.typ, game.genOpts));
  const map = maps.get(key);
  const { state, fns } = webSession(game, map);
  fns.applyClusterStartPlan(game._menuCivId, game.seed, game._menuCityStates, {
    skipRenderRefresh: true, preferredCivIds: [],
  });
  const start = { ...state.playerStartHex };
  if (!fns.tryFoundPlayerCityAt(start.q, start.r)) throw new Error(`${caseName(params)}: web refuses the start`);
  const cityStateOwners = new Set([...state.simplifiedDiplomacyOwners, ...state.typCityCopyOwners]);
  const sorted = (set) => [...set].sort((a, b) => a - b);
  const result = JSON.stringify({
    civTypesCount: game._menuCivTypesCount,
    cityStatesCount: game._menuCityStates,
    cityStateDifficulty: game._menuCityStateDifficulty,
    cityStateDifficultyVsPlayer: game._menuCityStateDifficultyVsPlayer,
    mapHash: mapHash(map),
    start: [start.q, start.r],
    // Founding order: [owner, q, r, name, city state at start]
    cities: state.cities.map((c) => [c.ownerId, c.q, c.r, c.name, !!c.startCityState]),
    // [owner, civ, display name] of the AI registry
    owners: [...state.aiOwnerCivMap].sort((a, b) => a[0] - b[0])
      .map(([o, civ]) => [o, civ, state.ownerDisplayName.get(o)]),
    simplifiedDiplomacyOwners: sorted(state.simplifiedDiplomacyOwners),
    typCityCopyOwners: sorted(state.typCityCopyOwners),
    clusterCapitalOwnerIds: sorted(state.clusterCapitalOwnerIds),
    // [owner, q, r] of every start unit of a city-state owner
    cityStateUnits: state.units.filter((u) => cityStateOwners.has(u.ownerId)).map((u) => [u.ownerId, u.q, u.r]),
  });
  if (!results.has(result)) results.set(result, results.size);
  rows.push(JSON.stringify({ name: caseName(params), params, result: results.get(result) }));
  if (rows.length % 30 === 0) say(`${rows.length}/${cases.length} cases, ${maps.size} maps, ${Date.now() - started} ms`);
}
fs.writeFileSync(outArg, `{"pin":"${PIN}",\n"results":[\n${[...results.keys()].join(',\n')}\n],\n"cases":[\n${rows.join(',\n')}\n]}\n`);
say(`ok: ${rows.length} cases, ${maps.size} maps, ${results.size} distinct results, ${Date.now() - started} ms -> ${outArg}`);

// R-CLAUDE-D4-NAZWY-MIAST-KLASTER - start city name vectors from the RUNNING web code (pin 07d2fbd72).
//
// Usage (temporary directory outside the repo; no build inside gra/):
//   git archive 07d2fbd72 gra/src gra/data | tar -x -C <DIR>
//   ESBUILD=<path to node_modules/esbuild> node gen_d4_start_city_names_vectors.mjs <DIR>/gra/src <out.json>
//   (`esbuild` and `three`, version of gra/package.json, in the same node_modules)
//
// Two layers per case:
//   plan   - `buildClusterSpawnPlan` (map/cluster-spawn.ts), names of the slots;
//   cities - the cities that exist after the player founds the first city on `playerStartHex`.
//            The closures of main.ts (CLOSURES below) are cut out of the pinned file and executed
//            unchanged: `applyClusterStartPlan` -> `tryFoundPlayerCityAt` -> `spawnPendingSameTypeRivals`
//            -> `spawnPendingForeignClusters` -> `grantDifficultyStartBonusesForMajorCapital`.
//            Every function they import comes from the real modules. Only the closure variables of
//            main.ts are supplied here: STATE (game state) and NOOP (render, HUD, fog, units,
//            economy defaults; none of them reads or writes a city name). A free identifier that is in neither
//            list throws, so nothing can be stubbed silently.
//
// `mapHash` = FNV-1a over terrain, forest and river (row-major): proves the port scores the same map.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const MEDIUM = { resources: 'medium', rivers: 'medium', desert: 'medium', forest: 'medium', relief: 'medium' };
const T_CODE = {
  morze: 'S', plytkie_morze: 's', laka: 'L', rownina: 'R', pustynia: 'P', wzgorza: 'W', gory: 'G', polarny: 'X',
};

// size, world type, seed, land %, player civ, epoch, difficulty; optional: density, player-picked AI
// civs, city states per cluster. Name pools overlap e.g. for sumer/babilonia/asyria (Ur, Kisz,
// Nippur...), hetyci/asyria (Karkemisz), grecy/egipt (Teby).
// Densities: at least one tier differs from `medium`. With all tiers `medium` the port session drops
// `worldDensity` (`session_gen_opts`), so its map can differ from the web one by a few hexes (topic
// R-CLAUDE-D4-GENOPTS-GENERATE). Rejected for that reason with all-medium tiers:
// Malenki/wyspy/42/30%, Mały/wyspy/808/30%, Mały/ziemia/4242/30%, Standardowy/kontynenty/1234/30%.
const CASES = [
  ['Malenki', 'kontynenty', 1234, 30, 'grecy', 'kamien', 'normal', { relief: 'low' }],
  ['Malenki', 'pangea', 987654, 50, 'rzymianie', 'zelazo', 'hard', { relief: 'high' }, ['sumer', 'babilonia']],
  ['Malenki', 'wyspy', 42, 30, 'grecy', 'braz', 'normal', { desert: 'low' }, ['egipt']],
  ['Malenki', 'ziemia', 77, 30, 'sumer', 'zelazo', 'easy', { forest: 'high' }, ['babilonia']],
  ['Malenki', 'wyspy', 555001, 40, 'egipt', 'zelazo', 'normal', { rivers: 'high', desert: 'low' }],
  ['Mały', 'kontynenty', 31337, 40, 'egipt', 'zelazo', 'normal', { desert: 'high', forest: 'low' }, ['asyria', 'fenicjanie']],
  ['Mały', 'pangea', 2024, 30, 'grecy', 'zelazo', 'hard', { desert: 'high' }, ['babilonia', 'sumer', 'asyria']],
  ['Mały', 'wyspy', 808, 30, 'rzymianie', 'zelazo', 'normal', { desert: 'low' }],
  ['Mały', 'ziemia', 4242, 30, 'grecy', 'braz', 'hard', { forest: 'low' }, ['hetyci', 'asyria', 'celtowie']],
  // 7 cities per cluster: the 7th Babylonian name is Uruk, already taken by the player capital.
  ['Standardowy', 'kontynenty', 1234, 30, 'sumer', 'zelazo', 'normal', { forest: 'low' }, ['babilonia']],
];

const CLOSURES = [
  'applyClusterStartPlan', 'resolveFoundCityName', 'tryFoundPlayerCityAt', 'canFoundPlayerCityAt',
  'spawnPendingSameTypeRivals', 'spawnPendingForeignClusters', 'grantDifficultyStartBonusesForMajorCapital',
  'civTypeForOwner', 'aiDiffLevelForOwner', 'isCityStateOwner', 'isAwaitingFirstPlayerCity',
];
const NOOP = [
  'setupAiOwnerEpoch', 'resetDiplomaticDiscoveryUiState', 'setDiploRelation', 'getWiarygodnosc',
  'applyWiarygodnoscD4ToRelation', 'initEmpireFoodStates', 'initOwnerDefaultPodzialHandlu',
  'initOwnerDefaultCityFields', 'initUlepszeniaEmpireByOwner', 'applyAiAllocationProfiles',
  'ensureCitySaveDefaults', 'reconcileAllWorkedTiles', 'buildAllTerritoryNodes', 'finalizeCityFounding',
  'seedCityOwnerDefaults', 'applyLiveSafeRationForCity', 'refreshFog', '_cityRenderOpts', 'exitBuildMode',
  'hideCityPanelFull', 'clearPlayerUnitSelection', 'updateHud', 'refreshD1bHud', 'showHintMessage',
  'reconcileAllOwnerErasFromResearch', 'initDiplomaticContactSnapshot', 'initAllAiMajorSameCivRelations',
  'grantStartingScout', 'grantCityStateStartUnits', 'grantPlayerStartUnits', 'spawnDifficultyBonusUnit',
  'aiSeedPodzialHandlu', 'foundingTerritoryOpts', 'hideHexPanel',
];

const [, , srcDir, outArg] = process.argv;
if (!srcDir || !outArg || !process.env.ESBUILD) {
  console.error('usage: ESBUILD=<esbuild module dir> node gen_d4_start_city_names_vectors.mjs <gra/src> <out.json>');
  process.exit(2);
}
const esbuild = await import(pathToFileURL(path.join(process.env.ESBUILD, 'lib', 'main.js')).href);

const mainText = fs.readFileSync(path.join(srcDir, 'main.ts'), 'utf8');
const mainLines = mainText.split('\n');
function extractFn(name) {
  const hits = mainLines.flatMap((l, i) => (l.startsWith(`    function ${name}(`) ? [i] : []));
  if (hits.length !== 1) throw new Error(`${name}: expected 1 declaration, found ${hits.length}`);
  let end = hits[0] + 1;
  while (mainLines[end] !== '    }') end++;
  return mainLines.slice(hits[0], end + 1).join('\n');
}
const closureTs = CLOSURES.map(extractFn).join('\n');
const { code: closureJs } = await esbuild.transform(closureTs, { loader: 'ts' });

// Imports of main.ts used by the closures: taken from the same modules as in main.ts.
const imports = new Map();
for (const m of mainText.matchAll(/^import \{([^}]*)\} from '(\.\/[^']+)';/gm)) {
  for (const raw of m[1].replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').split(',')) {
    const spec = raw.trim();
    if (!spec || spec.startsWith('type ')) continue;
    const [name, alias = name] = spec.split(/\s+as\s+/);
    if (new RegExp(`(?<![\\w.])${alias}\\b`).test(closureJs) && !NOOP.includes(alias)) imports.set(alias, [name, m[2]]);
  }
}
const outFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'd4cn-')), 'web.mjs');
await esbuild.build({
  stdin: {
    contents: [
      "export { generujSwiat, rozmiarFromMenuLabel } from './map/generator.ts';",
      "export { defaultCivTypesFromMapLabel, defaultMiastaPanstwaFromMapLabel } from './map/newGameMapDefaults.ts';",
      "export { buildClusterSpawnPlan } from './map/cluster-spawn.ts';",
      "export { cityStateDifficultyFromGameDifficulty } from './game/city-state-difficulty.ts';",
      "export { loadGameData } from './data/loader.ts';",
      ...[...imports].map(([alias, [name, file]]) => `export { ${name} as main_${alias} } from '${file}';`),
    ].join('\n'),
    resolveDir: srcDir,
    loader: 'ts',
  },
  nodePaths: [path.dirname(process.env.ESBUILD)], // `three`, pulled in by game/ai.ts -> render/improvements
  bundle: true, format: 'esm', platform: 'node', outfile: outFile, logLevel: 'error',
});
const web = await import(pathToFileURL(outFile).href);
const log = console.log;
for (const k of ['info', 'warn', 'log']) console[k] = () => {};
const data = web.loadGameData();
const { civs, cityNamesPools: pools } = data;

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

function foundedCities(s, map) {
  const cityStateDifficulty = web.cityStateDifficultyFromGameDifficulty(s.difficulty);
  const state = {
    data, map, cities: [], units: [], turn: 1, playerPracaPool: 0, _lastPraca: 0,
    player: { civType: s.civ, era: 1, ruchSwiataPace: 'krotki' },
    _menuCivId: s.civ, _menuCivTypesCount: s.civTypes, _menuMapSize: s.size, _menuEpochId: s.epoch,
    _menuDifficulty: s.difficulty, _menuCityStateDifficulty: cityStateDifficulty,
    _menuCityStateDifficultyVsPlayer: s.difficulty, _menuCityLimitBase: 10,
    _menuCivIdByOwner: new Map([[0, s.civ]]),
    humanSeats: { humanOwnerIds: [0], activeHumanOwnerId: 0 },
    ME: () => 0, isMeSafe: (o) => o === 0, isHuman: (o) => o === 0, isBarbarian: (o) => o < 0,
    isAiImprovementOwner: (o) => o > 0,
    isInStartReveal: () => true, // the player founds exactly on playerStartHex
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
      || new RegExp(`(const|let) ${name}\\b[^\\n]*new Set`).test(mainText);
    state[name] = isSet ? new Set() : new Map();
  }
  for (const alias of imports.keys()) state[alias] = web[`main_${alias}`];
  for (const name of NOOP) state[name] = () => ({});
  const env = new Proxy(state, { has: (t, k) => k in t, get: (t, k) => (k === Symbol.unscopables ? undefined : t[k]) });
  const make = new Function('env', `with (env) {\n${closureJs}\nreturn { applyClusterStartPlan, tryFoundPlayerCityAt };\n}`);
  const fns = make(env);
  fns.applyClusterStartPlan(s.civ, s.seed, s.cityStates, { skipRenderRefresh: true, preferredCivIds: s.preferred });
  const { q, r } = state.playerStartHex;
  if (!fns.tryFoundPlayerCityAt(q, r)) throw new Error('web refuses the first city on playerStartHex');
  return state.cities.map((c) => [c.ownerId, c.q, c.r, c.name]);
}

const cases = CASES.map(([size, typ, seed, land, civ, epoch, difficulty, density = {}, preferred = [], cityStatesArg]) => {
  const s = {
    size, typ, seed, civ, epoch, difficulty, preferred,
    civTypes: web.defaultCivTypesFromMapLabel(size, epoch, civs.cywilizacje),
    cityStates: cityStatesArg ?? web.defaultMiastaPanstwaFromMapLabel(size),
    density: { ...MEDIUM, ...density }, landPercent: land,
  };
  const map = web.generujSwiat(seed, web.rozmiarFromMenuLabel(size), typ, {
    worldDensity: s.density, mapSizeMenuLabel: size, landFraction: land / 100, difficulty,
    civTypesCount: s.civTypes, cityStatesCount: s.cityStates, villageRewardsEnabled: true,
  });
  const hash = mapHash(map);
  const plan = web.buildClusterSpawnPlan({
    map, civs, seed, playerTyp: civ, rywaleNaKlaster: s.cityStates, aktywneTypy: s.civTypes,
    startEpochId: epoch, cityNamesPools: pools, preferredCivIds: preferred,
  });
  const cities = foundedCities(s, map);
  // Overlap evidence: names a per-civilization set gives twice (player capital + slots).
  const typs = [...new Set(plan.slots.map((x) => x.typ))];
  const perCiv = [plan.playerStartCityName, ...typs.flatMap((t) => pools[t].miasta_cywilizacji.slice(0, plan.slots.filter((x) => x.typ === t).length))];
  const overlap = [...new Set(perCiv.filter((n, i) => perCiv.indexOf(n) !== i))];
  log(`${size}/${typ}/${seed}/${land}% ${civ} ${epoch} ${difficulty}: slots=${plan.slots.length} cities=${cities.length} typs=${typs} overlap=${overlap}`);
  return {
    ...s, width: map.szerokoscQ, height: map.wysokoscR, mapHash: hash, overlap,
    planStart: [plan.playerStartHex.q, plan.playerStartHex.r], playerName: plan.playerStartCityName,
    slots: plan.slots.map((x) => [x.ownerId, x.q, x.r, x.typ, x.isClusterCapital, x.nazwaMiasta]),
    cities,
  };
});
fs.writeFileSync(outArg, `{"pin":"${PIN}","cases":[\n${cases.map((c) => JSON.stringify(c)).join(',\n')}\n]}\n`);
log(`ok: ${cases.length} cases -> ${outArg}`);

// R-CLAUDE-D4-RYWALE-FILTR-ODLEGLOSCI - vectors of the start cities and of the distance rejections
// from the RUNNING web code (pin 07d2fbd72).
//
// Usage (temporary directory outside the repo; no build inside gra/):
//   git archive 07d2fbd72 gra/src gra/data | tar -x -C <DIR>
//   export ESBUILD=<path to node_modules/esbuild>   (`three` of gra/package.json in the same node_modules)
//   node gen_d4_rival_distance_vectors.mjs <DIR>/gra/src <out.json>           test vectors (CASES)
//   node gen_d4_rival_distance_vectors.mjs <DIR>/gra/src <out.json> --sweep [regex]
//     measurement (SWEEP, optionally only rows whose `size/type/seed/city states` match), one line per
//     map is appended to <out.json>.partial as soon as the map is done
//   Rust side of the measurement: RIVAL_DISTANCE_VECTORS=<out.json> cargo test ... rival_distance
//
// The closures of main.ts (CLOSURES) are cut out of the pinned file and executed unchanged, in the order
// of the game: `applyClusterStartPlan` -> `tryFoundPlayerCityAt(q, r)` -> `spawnPendingSameTypeRivals` ->
// `spawnPendingForeignClusters` -> `grantDifficultyStartBonusesForMajorCapital`. Every function they
// import comes from the real modules. Only the closure variables of main.ts are supplied: STATE (game
// state) and NOOP (render, HUD, fog, units, economy defaults; none of them reads or writes a city position,
// owner or name). A free identifier that is in neither list throws, so nothing is stubbed silently.
// `foundCityAt` is the real function behind a recorder: it notes every call that returned null together
// with the reason the real `canFoundCity` gives for the same arguments.
//
// `mapHash` = FNV-1a over terrain, forest and river (row-major): proves the port starts from the same map.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const MEDIUM = { resources: 'medium', rivers: 'medium', desert: 'medium', forest: 'medium', relief: 'medium' };
const T_CODE = {
  morze: 'S', plytkie_morze: 's', laka: 'L', rownina: 'R', pustynia: 'P', wzgorza: 'W', gory: 'G', polarny: 'X',
};

// size, world type, seed, land %, player civ, epoch, difficulty, city states per cluster, founding modes.
// City states: 'default' (wizard default), 'max' (last wizard option) or a number (9 = the web clamp).
// Founding modes: 'start' = playerStartHex; the others are allowed hexes of the start circle, picked from
// all hexes on which the web lets the player found the city: 'near' = closest to a planned foreign city,
// 'far' = farthest from all of them, 'rim' = the middle one of those on the rim of the circle.
const CASES = [
  ['Malenki', 'pangea', 777, 40, 'rzymianie', 'zelazo', 'hard', 'default', ['start', 'near', 'far', 'rim']],
  ['Malenki', 'pangea', 1234, 40, 'grecy', 'kamien', 'normal', 'max', ['start', 'near', 'far']],
  ['Malenki', 'pangea', 31337, 40, 'egipt', 'braz', 'easy', 'default', ['start', 'near', 'rim']],
  ['Malenki', 'ziemia', 777, 40, 'rzymianie', 'zelazo', 'hard', 'default', ['start', 'far']],
  // Clamp maximum: five planned cities collide already in the plan, more of them after the founding.
  ['Malenki', 'ziemia', 31337, 40, 'egipt', 'braz', 'easy', 9, ['start', 'rim']],
  ['Malenki', 'wyspy', 777, 40, 'rzymianie', 'zelazo', 'hard', 'default', ['start']],
  // 'near': a foreign capital is founded 3-4 hexes from a city state of the player's own type.
  ['Malenki', 'kontynenty', 1234, 40, 'grecy', 'kamien', 'normal', 'default', ['start', 'near']],
  ['Mały', 'pangea', 777, 40, 'rzymianie', 'zelazo', 'hard', 'max', ['start', 'near']],
];

const SWEEP = [];
const CIVS = [['grecy', 'kamien', 'normal'], ['rzymianie', 'zelazo', 'hard'], ['egipt', 'braz', 'easy']];
for (const size of ['Malenki', 'Mały']) {
  for (const typ of ['kontynenty', 'pangea', 'wyspy', 'ziemia']) {
    [1234, 777, 31337].forEach((seed, i) => {
      for (const cityStates of ['default', 'max', 9]) {
        SWEEP.push([size, typ, seed, 40, ...CIVS[i], cityStates, ['start', 'near', 'far', 'rim']]);
      }
    });
  }
}

const CLOSURES = [
  'applyClusterStartPlan', 'resolveFoundCityName', 'tryFoundPlayerCityAt', 'canFoundPlayerCityAt',
  'spawnPendingSameTypeRivals', 'spawnPendingForeignClusters', 'grantDifficultyStartBonusesForMajorCapital',
  'civTypeForOwner', 'aiDiffLevelForOwner', 'isCityStateOwner', 'isAwaitingFirstPlayerCity',
  'isInStartReveal', 'playerStartHexFor',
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

const [, , srcDir, outArg, mode, filter = ''] = process.argv;
if (!srcDir || !outArg || !process.env.ESBUILD) {
  console.error('usage: ESBUILD=<esbuild module dir> node gen_d4_rival_distance_vectors.mjs <gra/src> <out.json> [--sweep [regex]]');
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
const { code: closureJs } = await esbuild.transform(CLOSURES.map(extractFn).join('\n'), { loader: 'ts' });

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
const outFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'd4rd-')), 'web.mjs');
await esbuild.build({
  stdin: {
    contents: [
      "export { generujSwiat, rozmiarFromMenuLabel } from './map/generator.ts';",
      "export { defaultCivTypesFromMapLabel, defaultMiastaPanstwaFromMapLabel, miastaPanstwaMenuForMapLabel } from './map/newGameMapDefaults.ts';",
      "export { buildClusterSpawnPlan } from './map/cluster-spawn.ts';",
      "export { buildClusterStartPlan } from './game/cluster-start.ts';",
      "export { canFoundCity } from './game/cities.ts';",
      "export { hexDistance } from './units/setup.ts';",
      "export { startRevealRadiusForDifficulty } from './map/startScoring.ts';",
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

/** A new-game session of the web closures; `rejected` fills with the refused foundCityAt calls. */
function webSession(s, map) {
  const rejected = [];
  const state = {
    data, map, cities: [], units: [], turn: 1, playerPracaPool: 0, _lastPraca: 0,
    player: { civType: s.civ, era: 1, ruchSwiataPace: 'krotki' },
    _menuCivId: s.civ, _menuCivTypesCount: s.civTypes, _menuMapSize: s.size, _menuEpochId: s.epoch,
    _menuDifficulty: s.difficulty,
    _menuCityStateDifficulty: web.cityStateDifficultyFromGameDifficulty(s.difficulty),
    _menuCityStateDifficultyVsPlayer: s.difficulty, _menuCityLimitBase: 10,
    _menuCivIdByOwner: new Map([[0, s.civ]]),
    humanSeats: { humanOwnerIds: [0], activeHumanOwnerId: 0 },
    ME: () => 0, isMeSafe: (o) => o === 0, isHuman: (o) => o === 0, isBarbarian: (o) => o < 0,
    isAiImprovementOwner: (o) => o > 0,
    startRevealRadius: web.startRevealRadiusForDifficulty(s.difficulty), // main.ts:44381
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
  const realFoundCityAt = web.main_foundCityAt;
  state.foundCityAt = (q, r, owner, cities, m, name, cityState = false, slot = false) => {
    const city = realFoundCityAt(q, r, owner, cities, m, name, cityState, slot);
    if (!city) {
      const opts = { foundingCityState: cityState, clusterStartSlot: slot };
      rejected.push([owner, q, r, web.canFoundCity(q, r, cities, m, opts).reason]);
    }
    return city;
  };
  const env = new Proxy(state, { has: (t, k) => k in t, get: (t, k) => (k === Symbol.unscopables ? undefined : t[k]) });
  const make = new Function('env', `with (env) {\n${closureJs}\nreturn { applyClusterStartPlan, tryFoundPlayerCityAt, canFoundPlayerCityAt };\n}`);
  const fns = make(env);
  fns.applyClusterStartPlan(s.civ, s.seed, s.cityStates, { skipRenderRefresh: true, preferredCivIds: [] });
  return { state, fns, rejected };
}

function pickHex(kind, s, map) {
  const { state, fns } = webSession(s, map);
  const start = state.playerStartHex;
  if (kind === 'start') return start;
  const planned = state.pendingForeignSpawnCities;
  const nearest = (h) => Math.min(...planned.map((c) => web.hexDistance(h.q, h.r, c.q, c.r)));
  const allowed = [];
  for (let r = 0; r < map.wysokoscR; r++) {
    for (let q = 0; q < map.szerokoscQ; q++) {
      if ((q !== start.q || r !== start.r) && fns.canFoundPlayerCityAt(q, r).ok) allowed.push({ q, r });
    }
  }
  if (allowed.length === 0) return null;
  if (kind === 'rim') {
    const out = (h) => web.hexDistance(h.q, h.r, start.q, start.r);
    const max = Math.max(...allowed.map(out));
    const rim = allowed.filter((h) => out(h) === max);
    return rim[Math.floor(rim.length / 2)];
  }
  const sign = kind === 'near' ? 1 : -1;
  return allowed.reduce((best, h) => (sign * (nearest(h) - nearest(best)) < 0 ? h : best));
}

function measure([size, typ, seed, land, civ, epoch, difficulty, cityStatesArg, modes]) {
  const t0 = Date.now();
  const byWizard = {
    default: web.defaultMiastaPanstwaFromMapLabel(size),
    max: Math.max(...web.miastaPanstwaMenuForMapLabel(size).opts.map(Number)),
  };
  const s = {
    size, typ, seed, civ, epoch, difficulty,
    civTypes: web.defaultCivTypesFromMapLabel(size, epoch, civs.cywilizacje),
    cityStates: byWizard[cityStatesArg] ?? cityStatesArg,
    density: MEDIUM, landPercent: land,
  };
  const map = web.generujSwiat(seed, web.rozmiarFromMenuLabel(size), typ, {
    worldDensity: s.density, mapSizeMenuLabel: size, landFraction: land / 100, difficulty,
    civTypesCount: s.civTypes, cityStatesCount: s.cityStates, villageRewardsEnabled: true,
  });
  const planInput = {
    map, civs, seed, rywaleNaKlaster: s.cityStates, aktywneTypy: s.civTypes,
    startEpochId: epoch, cityNamesPools: pools, preferredCivIds: [],
  };
  const spawn = web.buildClusterSpawnPlan({ ...planInput, playerTyp: civ });
  const plan = web.buildClusterStartPlan({ ...planInput, playerCivId: civ });
  const foundings = [];
  for (const kind of modes) {
    const hex = pickHex(kind, s, map);
    if (!hex) continue;
    const { state, fns, rejected } = webSession(s, map);
    if (!fns.tryFoundPlayerCityAt(hex.q, hex.r)) throw new Error(`web refuses ${hex.q},${hex.r}`);
    foundings.push({
      kind, hex: [hex.q, hex.r],
      cities: state.cities.map((c) => [c.ownerId, c.q, c.r, c.name]),
      rejected,
    });
  }
  const accepted = new Set(plan.spawnCities.map((c) => c.ownerId));
  const result = {
    ...s, width: map.szerokoscQ, height: map.wysokoscR, mapHash: mapHash(map),
    planStart: [plan.playerStartHex.q, plan.playerStartHex.r],
    pendingHexes: plan.pendingSameTypeRivalHexes.map((h) => [h.q, h.r]),
    pendingOwners: plan.pendingSameTypeRivalOwnerIds,
    spawnCities: plan.spawnCities.map((c) => [c.ownerId, c.q, c.r, c.name]),
    planRejected: spawn.slots.filter((x) => !accepted.has(x.ownerId)).map((x) => [x.ownerId, x.q, x.r]),
    foundings,
  };
  const counts = foundings.map((f) => `${f.kind}:${f.cities.length}/-${f.rejected.length}`).join(' ');
  log(`${size}/${typ}/${seed}/${difficulty}/cs${s.cityStates}: plan=${plan.spawnCities.length}/-${result.planRejected.length} ${counts} ${Date.now() - t0}ms`);
  return result;
}

const rowKey = (row) => [row[0], row[1], row[2], row[7]].join('/');
const rows = mode === '--sweep' ? SWEEP.filter((row) => new RegExp(filter).test(rowKey(row))) : CASES;
const partial = `${outArg}.partial`;
fs.writeFileSync(partial, '');
const cases = rows.map((row) => {
  const result = measure(row);
  fs.appendFileSync(partial, `${JSON.stringify(result)}\n`);
  return result;
});
fs.writeFileSync(outArg, `{"pin":"${PIN}","cases":[\n${cases.map((c) => JSON.stringify(c)).join(',\n')}\n]}\n`);
fs.rmSync(partial);
log(`ok: ${cases.length} cases -> ${outArg}`);

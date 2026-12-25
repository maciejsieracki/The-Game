// R-CLAUDE-D4-GRACZ-BEZ-KLASTRA-20261224 - player cluster vectors from the RUNNING web (pin below).
// Consumer: ../p6_d4_player_cluster.rs.
//
// Usage (temporary directories outside the repo; no build inside gra/):
//   git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <DIR>
//   npm i --prefix <TOOL> esbuild
//   ESBUILD=<TOOL>/node_modules/esbuild node gen_player_cluster.mjs <DIR>/gra/src <parts dir> <case name>
//   node gen_player_cluster.mjs --names                        (list of case names)
//   node gen_player_cluster.mjs --join <parts dir> <out.json>  (parts in CASES order -> vector file)
// One process = one map, so a time limit (`timeout 600 node ...`) applies to a single map.
//
// Input of a case = the new-game wizard DTO (`NewGameParams`). No web source is changed. `main.ts`
// cannot run in node, so its statements are cut out by unique text anchors and compiled verbatim:
//   - `applyMenuParams` + the `generujSwiatAsync(...)` arguments of `doStartGame` (generator input);
//   - `buildClusterStartPlan({...})` of `applyClusterStartPlan` (cluster input).
// `foundable` = hexes accepted by the check of `canFoundPlayerCityAt` before the first city, built from
// the same exported functions (`canFoundCity`, `isHexInStartReveal`, `validateFirstPlayerCityPlacement`).
//
// Map part hashes: FNV-1a 64 of the lines `<q,r>=<value>\n` in row-major order (`r`, then `q`):
//   terrain <terenBazowy>, forest <0|1 nakladka == las>, river <0|1>:<edges joined with ",">,
//   deposit <zloze or "">:<zlozeMinEra or "">, village <0|1>.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const OFF = 'off'; // wizard "city-state difficulty: off" = 0 city states
const DEFAULT = 'default'; // untouched wizard: default city-state count of the map size

// [map size, world type, land %, seed, city states]
const CASES = [];
for (const land of [20, 30, 40]) {
  for (const seed of [1, 2, 3]) {
    for (const states of [OFF, DEFAULT]) CASES.push(['Standardowy', 'wyspy', land, seed, states]);
  }
}
CASES.push(['Mały', 'wyspy', 20, 1, OFF], ['Standardowy', 'kontynenty', 20, 1, OFF]);
const nameOf = ([size, typ, land, seed, states]) => `${size}-${typ}-${land}-${seed}-${states}`;

const [, , srcArg, outArg, caseName] = process.argv;
if (srcArg === '--names') {
  console.log(CASES.map(nameOf).join('\n'));
  process.exit(0);
}
if (srcArg === '--join') {
  const lines = CASES.map((c) => fs.readFileSync(path.join(outArg, `${nameOf(c)}.json`), 'utf8').trim());
  fs.writeFileSync(caseName, `{"pin":"${PIN}","cases":[\n${lines.join(',\n')}\n]}\n`);
  console.log(`ok: ${lines.length} cases -> ${caseName}`);
  process.exit(0);
}
const row = CASES.find((c) => nameOf(c) === caseName);
if (!srcArg || !outArg || !row) {
  console.error('usage: see the header');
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
// `applyClusterStartPlan(_menuCivId, newSeed, _menuCityStates, {...})` of `doStartGame`.
const PLAN_CALL = 'applyClusterStartPlan(_menuCivId, newSeed, _menuCityStates, {';
const planCallOpts = cut(PLAN_CALL, 'humanDistanceMode: params.humanDistanceMode,\n      }').slice(PLAN_CALL.length - 1);
const harness = `
import { generujSwiat, rozmiarFromMenuLabel } from './map/generator';
import {
  clampMiastaPanstwaCount, DEFAULT_WORLD_DENSITY, defaultCivTypesFromMapLabel,
  defaultLandFractionPercentForTyp, defaultMiastaPanstwaFromMapLabel, typSwiataFromMenuLabel,
} from './map/newGameMapDefaults';
import { aktywneTypyFromMapLabel } from './map/newGameMapDefaults';
import { buildClusterSpawnPlan } from './map/cluster-spawn';
import { buildClusterStartPlan } from './game/cluster-start';
import { canFoundCity } from './game/cities';
import { isHexInStartReveal, validateFirstPlayerCityPlacement } from './game/first-player-city';
import { computeVisibleAt } from './game/visibility';
import { hexDistance } from './units/setup';
import { startRevealRadiusForDifficulty } from './map/startScoring';
type TypSwiata = any;
export {
  buildClusterSpawnPlan, canFoundCity, computeVisibleAt, DEFAULT_WORLD_DENSITY, defaultCivTypesFromMapLabel,
  defaultLandFractionPercentForTyp, defaultMiastaPanstwaFromMapLabel, generujSwiat, hexDistance,
  isHexInStartReveal, validateFirstPlayerCityPlacement,
};
export function startGame(params: any, data: any) {
  let _menuTypSwiata: any, _menuEpochId: any, _menuDifficulty: any, _menuMapSize: any;
  let _menuCivTypesCount: any, _menuSelectedAiCivIds: any, _menuCityStates: any, _menuRivals: any;
  let _menuWorldDensity: any, _gameSeed: any, startRevealRadius: any, _menuCivId: any;
  ${cut("const VALID_TYP: TypSwiata[] = ['kontynenty', 'pangea', 'wyspy', 'ziemia'];\n      const resolveTypSwiata", 'startRevealRadius = startRevealRadiusForDifficulty(diff);')}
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
    seed: newSeed, rozmiar, typ: _menuTypSwiata, genOpts, startRevealRadius,
    spawnInput: {
      civs: data.civs, seed: newSeed, playerTyp: _menuCivId, rywaleNaKlaster: _menuCityStates,
      aktywneTypy: _menuCivTypesCount || aktywneTypyFromMapLabel(_menuMapSize),
      startEpochId: _menuEpochId || 'kamien', cityNamesPools: data.cityNamesPools,
      preferredCivIds: _menuSelectedAiCivIds,
    },
    plan: (map: any) => applyClusterStartPlan(map, _menuCivId, newSeed, _menuCityStates, ${planCallOpts}),
  };
}
`;
const esbuild = await import(pathToFileURL(path.join(process.env.ESBUILD ?? 'esbuild', 'lib', 'main.js')).href);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'd4pc-'));
const bundle = path.join(tmp, 'web.mjs');
await esbuild.build({
  stdin: { contents: harness, resolveDir: srcDir, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: bundle, logLevel: 'error',
  define: { 'import.meta.env': '{}' },
});
const web = await import(pathToFileURL(bundle).href);
fs.rmSync(tmp, { recursive: true, force: true });

// ---- input ----------------------------------------------------------------------------------------

const [mapSize, typSwiata, landFractionPercent, seed, states] = row;
const params = {
  civId: 'rzymianie', epochId: 'kamien', difficulty: 'Normalny', mapSize, typSwiata, seed,
  civTypesCount: web.defaultCivTypesFromMapLabel(mapSize),
  cityStatesCount: web.defaultMiastaPanstwaFromMapLabel(mapSize),
  worldDensity: { ...web.DEFAULT_WORLD_DENSITY },
  villageRewardsEnabled: true,
  landFractionPercent,
  advanced: {
    landFractionPercent, landFractionCustom: true,
    cityStateDifficultyOverride: states === OFF ? 'off' : null,
  },
};
const readData = (f) => JSON.parse(fs.readFileSync(path.join(srcDir, '..', 'data', f), 'utf8'));
const data = { civs: readData('civs.json'), cityNamesPools: readData('city-names-pools.json') };

// ---- run ------------------------------------------------------------------------------------------

function fnv1a64(text) {
  let h = 0xcbf29ce484222325n;
  for (const byte of Buffer.from(text, 'utf8')) h = ((h ^ BigInt(byte)) * 0x100000001b3n) & 0xffffffffffffffffn;
  return h.toString(16).padStart(16, '0');
}
if (fnv1a64('foobar') !== '85944171f73967e8') throw new Error('fnv1a64');

const warnings = [];
console.warn = (...a) => warnings.push(a.join(' '));
const info = console.info;
console.info = () => {};
const game = web.startGame(params, data);
let t = Date.now();
const map = web.generujSwiat(game.seed, game.rozmiar, game.typ, game.genOpts);
const mapMs = Date.now() - t;
warnings.length = 0;
t = Date.now();
const plan = game.plan(map);
const planMs = Date.now() - t;
const planWarnings = warnings.slice();
const spawn = web.buildClusterSpawnPlan({ map, ...game.spawnInput });
console.info = info;

const rowMajor = Object.values(map.hexes).sort((a, b) => a.coords.r - b.coords.r || a.coords.q - b.coords.q);
const hash = (f) => fnv1a64(rowMajor.map((h) => `${h.coords.q},${h.coords.r}=${f(h)}\n`).join(''));
const pair = (h) => (h ? [h.q, h.r] : null);
const { placement } = plan;
if (JSON.stringify(placement.klastry) !== JSON.stringify(spawn.placement.klastry)) throw new Error('plan not deterministic');

const start = plan.playerStartHex;
const revealed = [...web.computeVisibleAt(start.q, start.r, map, game.startRevealRadius)];
const foundable = rowMajor.filter(({ coords: { q, r } }) => {
  const base = web.canFoundCity(q, r, [], map, { ownerId: 0, ownerEra: 1, gameConfig: { cityLimitBase: 10 } });
  const inReveal = web.isHexInStartReveal(q, r, true, start, game.startRevealRadius, web.hexDistance);
  return web.validateFirstPlayerCityPlacement(q, r, true, inReveal, base.ok, base.reason).ok;
});
const out = {
  name: caseName, params, genOpts: game.genOpts,
  width: map.szerokoscQ, height: map.wysokoscR,
  map: {
    terrain: hash((h) => h.terenBazowy),
    forest: hash((h) => (h.nakladka === 'las' ? 1 : 0)),
    river: hash((h) => `${h.rzeka.obecna ? 1 : 0}:${h.rzeka.krawedzie.join(',')}`),
    deposit: hash((h) => `${h.zloze ?? ''}:${h.zlozeMinEra ?? ''}`),
    village: hash((h) => (h.wioska.istnieje ? 1 : 0)),
  },
  playerTypIndex: placement.playerTypIndex,
  requestedTypes: placement.requestedTypy,
  // [type index, type, centre, [[q, r, is capital], ...], pending city-state hexes of the cluster]
  clusters: placement.klastry.map((k) => [
    k.typIndex, k.typ, pair(k.centrum), k.miasta.map((m) => [m.q, m.r, m.isCapital]),
    (k.pendingStateSlots ?? []).map(pair),
  ]),
  // [owner, q, r, type, is cluster capital, city name] of `buildClusterSpawnPlan`
  slots: spawn.slots.map((s) => [s.ownerId, s.q, s.r, s.typ, !!s.isClusterCapital, s.nazwaMiasta]),
  start: pair(start),
  startCityName: plan.playerStartCityName,
  // `buildClusterStartPlan`: slots accepted by the session
  aiOwners: [...plan.aiOwnerCivMap],
  spawnCities: plan.spawnCities.map((c) => [c.q, c.r, c.ownerId, c.name]),
  pendingRivals: plan.pendingSameTypeRivals,
  pendingRivalHexes: plan.pendingSameTypeRivalHexes.map(pair),
  pendingRivalOwners: plan.pendingSameTypeRivalOwnerIds,
  reveal: { radius: game.startRevealRadius, hexes: revealed.length, foundable: foundable.length },
};
fs.mkdirSync(outArg, { recursive: true });
fs.writeFileSync(path.join(outArg, `${caseName}.json`), `${JSON.stringify(out)}\n`);
console.log(`${caseName}: map ${mapMs} ms, plan ${planMs} ms, clusters ${placement.klastry.length} `
  + `(cities ${placement.klastry.map((k) => k.miasta.length).join('/')}), start ${pair(start)}, `
  + `slots ${spawn.slots.length}, reveal ${JSON.stringify(out.reveal)}, sea start ${map.hexes[`${start.q},${start.r}`]?.terenBazowy}`);
for (const w of planWarnings) console.log(`  warn: ${w}`);

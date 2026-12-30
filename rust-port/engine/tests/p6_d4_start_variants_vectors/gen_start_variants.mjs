// R-CLAUDE-D4-START-WARIANTY-20261230 - start variant vectors from the RUNNING web (pin below).
// Consumer: ../p6_d4_start_variants.rs.
//
// Usage (temporary directories outside the repo; no build inside gra/):
//   git archive 07d2fbd72f758705f8e1d59cc4968027ffbafe75 gra/src gra/data | tar -x -C <DIR>
//   npm i --prefix <TOOL> esbuild
//   ESBUILD=<TOOL>/node_modules/esbuild node gen_start_variants.mjs <DIR>/gra/src <out.json>
//   ESBUILD=... node gen_start_variants.mjs <DIR>/gra/src --draws <out.json>   (RNG call log per case)
//
// Input of a case = the new-game wizard DTO (`NewGameParams`). No web source is changed for the vectors.
// `main.ts` cannot run in node, so its statements are cut out by unique text anchors and compiled
// verbatim: `applyMenuParams` + the `generujSwiatAsync(...)` arguments of `doStartGame` (generator input)
// and `buildClusterStartPlan({...})` of `applyClusterStartPlan` (cluster input).
//
// `--draws` writes no vectors: it wraps `mulberry32` at bundle time and records, per case, the sequence of
// calls as run-length pairs [seed of the stream, number of calls]. Only the calls of the cluster spawn plan
// are recorded (not the map generator).
//
// Matrix (see the Rust test for the coverage argument):
//   epoch (3) x player civ (every civ available in the epoch) x difficulty (3) x opponent set (4),
//   on one Malenki continents map, plus extra cases for other geographies and crowded type counts.
//
// Map part hashes: FNV-1a 64 of the lines `<q,r>=<value>\n` in row-major order (`r`, then `q`):
//   terrain <terenBazowy>, forest <0|1 nakladka == las>, river <0|1>:<edges joined with ",">,
//   deposit <zloze or "">:<zlozeMinEra or "">, village <0|1>.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const EPOCHS = ['kamien', 'braz', 'zelazo'];
const DIFFICULTIES = ['Łatwy', 'Normalny', 'Trudny']; // i18n-allow: difficulty labels as sent by the wizard
const OPPONENTS = ['auto', 'picked', 'one', 'dirty'];
const MATRIX_SEED = 1234;

const [, , srcArg, outArg, drawsOut] = process.argv;
if (!srcArg || !outArg) {
  console.error('usage: see the header');
  process.exit(2);
}
const drawMode = outArg === '--draws';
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
  defaultLandFractionPercentForTyp, defaultMiastaPanstwaFromMapLabel, maxCivTypesForStartEpoch,
  typSwiataFromMenuLabel, aktywneTypyFromMapLabel,
} from './map/newGameMapDefaults';
import { buildClusterSpawnPlan } from './map/cluster-spawn';
import { buildClusterStartPlan } from './game/cluster-start';
import { civIdsAvailableAtGameEpoch } from './game/civ-entry-epoch';
import { aiCivCandidateIds, aiCivSelectionCap, sanitizeAiCivSelection } from './ui/aiCivPicker';
import { startRevealRadiusForDifficulty } from './map/startScoring';
type TypSwiata = any;
export {
  aiCivCandidateIds, aiCivSelectionCap, buildClusterSpawnPlan, civIdsAvailableAtGameEpoch,
  DEFAULT_WORLD_DENSITY, defaultCivTypesFromMapLabel, defaultMiastaPanstwaFromMapLabel, generujSwiat,
  maxCivTypesForStartEpoch, sanitizeAiCivSelection,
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
    seed: newSeed, rozmiar, typ: _menuTypSwiata, genOpts,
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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'd4sv-'));
const bundle = path.join(tmp, 'web.mjs');
const countDraws = {
  name: 'count-draws',
  setup(build) {
    build.onLoad({ filter: /gen-helpers\.ts$/ }, (args) => {
      const src = fs.readFileSync(args.path, 'utf8');
      const needle = 'export function mulberry32(seed: number): () => number {';
      if (!src.includes(needle)) throw new Error('mulberry32 anchor');
      const wrapper = `export function mulberry32(seed: number): () => number {
  const inner = mulberry32Unwrapped(seed);
  return () => {
    const log = (globalThis as any).drawLog;
    if (log) {
      const last = log[log.length - 1];
      if (last && last[0] === seed >>> 0) last[1] += 1; else log.push([seed >>> 0, 1]);
    }
    return inner();
  };
}
function mulberry32Unwrapped(seed: number): () => number {`;
      return { contents: src.replace(needle, wrapper), loader: 'ts' };
    });
  },
};
await esbuild.build({
  stdin: { contents: harness, resolveDir: srcDir, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: bundle, logLevel: 'error',
  define: { 'import.meta.env': '{}' }, plugins: drawMode ? [countDraws] : [],
});
const web = await import(pathToFileURL(bundle).href);
fs.rmSync(tmp, { recursive: true, force: true });
const readData = (f) => JSON.parse(fs.readFileSync(path.join(srcDir, '..', 'data', f), 'utf8'));
const data = { civs: readData('civs.json'), cityNamesPools: readData('city-names-pools.json') };
for (const k of ['info', 'warn', 'log']) console[k] = () => {};
const say = (text) => process.stderr.write(`${text}\n`);

// ---- matrix ---------------------------------------------------------------------------------------

const roster = data.civs.cywilizacje;
const epochPool = (epoch) => web.civIdsAvailableAtGameEpoch(roster, epoch);

/** `civTypesCount` as the wizard sends it: the slider value (the size default) capped by the epoch pool. */
const wizardTypes = (size, epoch) => Math.min(
  web.defaultCivTypesFromMapLabel(size, epoch, roster), web.maxCivTypesForStartEpoch(epoch, roster),
);

/** `selectedAiCivIds` of an opponent set. */
function opponentsOf(kind, epoch, civ, civTypes) {
  const pool = web.aiCivCandidateIds(epochPool(epoch), civ);
  const cap = web.aiCivSelectionCap(civTypes);
  if (kind === 'auto') return [];
  // What the wizard sends after ticking the civs from the end of the list, up to the limit.
  if (kind === 'picked') return web.sanitizeAiCivSelection([...pool].reverse(), pool, cap);
  // One pick only: the remaining foreign slots follow the roster order.
  if (kind === 'one') return web.sanitizeAiCivSelection([pool[pool.length - 2]], pool, cap);
  // Not reachable through the wizard: the player civ, civs outside the pool, duplicates, more than the limit.
  const outside = roster.map((c) => c.ikonaId).filter((id) => !epochPool(epoch).includes(id));
  const [a, b, c] = [pool[pool.length - 1], pool[pool.length - 3], pool[pool.length - 4]];
  return [civ, ...outside.slice(0, 1), 'atlantyda', a, a, b, c];
}

const cases = [];
function addCase(name, { epoch, civ, difficulty, opponents, size = 'Malenki', typ = 'kontynenty', land = 30, seed = MATRIX_SEED, civTypes, states }) {
  const types = civTypes ?? wizardTypes(size, epoch);
  cases.push({
    name,
    params: {
      civId: civ, epochId: epoch, difficulty, mapSize: size, typSwiata: typ, seed,
      civTypesCount: types,
      cityStatesCount: states ?? web.defaultMiastaPanstwaFromMapLabel(size),
      worldDensity: { ...web.DEFAULT_WORLD_DENSITY },
      villageRewardsEnabled: true,
      landFractionPercent: land,
      advanced: { landFractionPercent: land, landFractionCustom: true },
      selectedAiCivIds: opponentsOf(opponents, epoch, civ, types),
    },
  });
}

for (const epoch of EPOCHS) {
  for (const civ of epochPool(epoch)) {
    for (const difficulty of DIFFICULTIES) {
      for (const opponents of OPPONENTS) {
        addCase(`m-${epoch}-${civ}-${difficulty}-${opponents}`, { epoch, civ, difficulty, opponents });
      }
    }
  }
}
// Other geographies on the same small size (world type, land, seed, city-state count), each epoch with an
// auto and a manual set. Bigger sizes are covered by ../p6_d4_start_hex.rs and are too slow here.
for (const [layout, typ, land, seed, states] of [
  ['wyspy', 'wyspy', 20, 808, undefined],
  ['pangea', 'pangea', 40, 2024, 2],
  ['ziemia', 'ziemia', 30, 4242, 6],
]) {
  for (const [epoch, civ] of [['kamien', 'egipt'], ['braz', 'hetyci'], ['zelazo', 'slowianie']]) {
    for (const [difficulty, opponents] of [['Łatwy', 'auto'], ['Trudny', 'picked']]) { // i18n-allow: wizard labels
      addCase(`x-${layout}-${epoch}-${civ}-${difficulty}-${opponents}`,
        { epoch, civ, difficulty, opponents, typ, land, seed, states });
    }
  }
}
// Crowded maps: the type slider at the epoch maximum, and one DTO above the pool (min() branch).
for (const [epoch, civ, civTypes] of [
  ['kamien', 'sumer', 8], ['braz', 'fenicjanie', 14], ['zelazo', 'asyria', 15], ['kamien', 'harappa', 15],
]) {
  for (const opponents of ['auto', 'picked']) {
    addCase(`c-${epoch}-${civ}-${civTypes}-${opponents}`, { epoch, civ, difficulty: 'Normalny', opponents, civTypes });
  }
}

// ---- run ------------------------------------------------------------------------------------------

function fnv1a64(text) {
  let h = 0xcbf29ce484222325n;
  for (const byte of Buffer.from(text, 'utf8')) h = ((h ^ BigInt(byte)) * 0x100000001b3n) & 0xffffffffffffffffn;
  return h.toString(16).padStart(16, '0');
}
if (fnv1a64('foobar') !== '85944171f73967e8') throw new Error('fnv1a64');
const pair = (h) => (h ? [h.q, h.r] : null);

const maps = new Map(); // JSON of (size, type, seed, genOpts) -> { id, map, entry }
const results = new Map(); // JSON of a result -> index
const drawLines = [];
const rows = [];
let started = Date.now();
for (const c of cases) {
  const game = web.startGame(c.params, data);
  const key = JSON.stringify([game.seed, game.rozmiar, game.typ, game.genOpts]);
  if (!maps.has(key)) {
    const map = web.generujSwiat(game.seed, game.rozmiar, game.typ, game.genOpts);
    const rowMajor = Object.values(map.hexes).sort((a, b) => a.coords.r - b.coords.r || a.coords.q - b.coords.q);
    const hash = (f) => fnv1a64(rowMajor.map((h) => `${h.coords.q},${h.coords.r}=${f(h)}\n`).join(''));
    maps.set(key, {
      id: `map${maps.size}`,
      map,
      entry: {
        genOpts: game.genOpts, width: map.szerokoscQ, height: map.wysokoscR,
        hashes: {
          terrain: hash((h) => h.terenBazowy),
          forest: hash((h) => (h.nakladka === 'las' ? 1 : 0)),
          river: hash((h) => `${h.rzeka.obecna ? 1 : 0}:${h.rzeka.krawedzie.join(',')}`),
          deposit: hash((h) => `${h.zloze ?? ''}:${h.zlozeMinEra ?? ''}`),
          village: hash((h) => (h.wioska.istnieje ? 1 : 0)),
        },
      },
    });
    say(`${maps.get(key).id}: ${c.name} ${map.szerokoscQ}x${map.wysokoscR}`);
  }
  const { id, map } = maps.get(key);
  if (drawMode) globalThis.drawLog = [];
  const spawn = web.buildClusterSpawnPlan({ map, ...game.spawnInput });
  const draws = globalThis.drawLog;
  globalThis.drawLog = null;
  if (drawMode) {
    drawLines.push(JSON.stringify([c.name, draws]));
    continue;
  }
  const plan = game.plan(map);
  const { placement } = spawn;
  if (JSON.stringify(placement.klastry) !== JSON.stringify(plan.placement.klastry)) {
    throw new Error(`${c.name}: plan not deterministic`);
  }
  const result = JSON.stringify({
    requestedTypes: placement.requestedTypy,
    playerTypIndex: placement.playerTypIndex,
    // [type index, type, centre, [[q, r, is capital], ...], pending city-state hexes of the cluster]
    clusters: placement.klastry.map((k) => [
      k.typIndex, k.typ, pair(k.centrum), k.miasta.map((m) => [m.q, m.r, m.isCapital]),
      (k.pendingStateSlots ?? []).map(pair),
    ]),
    // [owner, q, r, type, is cluster capital, city name] of `buildClusterSpawnPlan`
    slots: spawn.slots.map((s) => [s.ownerId, s.q, s.r, s.typ, !!s.isClusterCapital, s.nazwaMiasta]),
    // `buildClusterStartPlan`: what the session keeps
    start: pair(plan.playerStartHex),
    startCityName: plan.playerStartCityName,
    aiOwners: [...plan.aiOwnerCivMap].map(([o, civ]) => [o, civ, plan.ownerDisplayName.get(o)]),
    spawnCities: plan.spawnCities.map((s) => [s.q, s.r, s.ownerId, s.name]),
    foreignTypeClusters: plan.foreignTypeClusters.map((g) => [g.typ, g.ownerIds, g.positions.map(pair)]),
    simplifiedDiplomacyOwners: [...plan.simplifiedDiplomacyOwners],
    foreignTypeOwners: [...plan.foreignTypeOwners],
    typCityCopyOwners: [...plan.typCityCopyOwners],
    clusterCapitalOwnerIds: plan.clusterCapitalOwnerIds,
    pendingRivals: plan.pendingSameTypeRivals,
    pendingRivalHexes: plan.pendingSameTypeRivalHexes.map(pair),
    pendingRivalOwners: plan.pendingSameTypeRivalOwnerIds,
  });
  if (!results.has(result)) results.set(result, results.size);
  rows.push(JSON.stringify({ name: c.name, params: c.params, map: id, result: results.get(result) }));
  if (rows.length % 50 === 0) say(`${rows.length}/${cases.length} cases, ${Date.now() - started} ms`);
}

if (drawMode) {
  fs.writeFileSync(drawsOut, `${drawLines.join('\n')}\n`);
  say(`ok: draw logs of ${drawLines.length} cases -> ${drawsOut}`);
  process.exit(0);
}
const mapLines = [...maps.values()].map((m) => `${JSON.stringify(m.id)}:${JSON.stringify(m.entry)}`);
fs.writeFileSync(outArg, `{"pin":"${PIN}",\n"maps":{\n${mapLines.join(',\n')}\n},\n"results":[\n${[...results.keys()].join(',\n')}\n],\n"cases":[\n${rows.join(',\n')}\n]}\n`);
say(`ok: ${rows.length} cases, ${maps.size} maps, ${results.size} distinct results, ${Date.now() - started} ms -> ${outArg}`);

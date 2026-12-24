// R-CLAUDE-R3D-D3-WEJSCIA-MODELI-DTO-20261224: expected 3D model inputs from the web code, EXECUTED from the
// pin `07d2fbd72` (read with `git show` only). Consumer: ../wejscia_modeli_dto.rs.
//
// Needs Node >= 22.18 (type stripping of imported `.ts`). Usage, from any directory of the repository:
//   node rust-port/engine/tests/wejscia_modeli_vectors/gen_wejscia_modeli.mjs          -> writes web.json
//   node rust-port/engine/tests/wejscia_modeli_vectors/gen_wejscia_modeli.mjs --check  -> exit 1 on a difference
//
// Web text, cut by unique anchors and run unchanged:
//   main.ts     ERA_ID_TO_NUM .. empireEpochForOwner, civTypeForOwner, portraitForceCultureIcon,
//               _cityRenderOpts getEra / getCiv / getLevel / getWallKind, hexHasRoadAt;
//   cities.ts   CityRenderer.sync: `const era` .. `const visualKey` (the key that decides a model rebuild);
//   units/setup.ts normalizeForMatch + categoryOf; terrain-improvements.ts normalizeImprovementKey +
//   improvementKeysForHex; road-movement.ts isRoadImprovementKey + hexHasRoad; bronzeCity.ts IKONA_TO_BRONZE +
//   ikonaIdToBronzeCiv.
// Whole modules: city-fortification.ts, road-network.ts, civ-visual.ts, display-names.ts.
// Data: data/civs.json, data/units.json of the pin.
// Stubs: the maps `main.ts` keeps in its closure (owners, cities, built ids), filled per case.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'web.json');
const show = (f) =>
  execFileSync('git', ['show', `${PIN}:gra/${f}`], { cwd: HERE, encoding: 'utf8', maxBuffer: 1 << 28 });

/** Text from the only occurrence of `start` to the first `end` after it (both included). */
function cut(src, start, end) {
  const parts = src.split(start);
  if (parts.length !== 2) throw new Error(`anchor found ${parts.length - 1}x: ${start}`);
  const stop = parts[1].indexOf(end);
  if (stop < 0) throw new Error(`no end for: ${start}`);
  return start + parts[1].slice(0, stop + end.length);
}
const main = show('src/main.ts');
const fn = (start) => cut(main, start, '\n    }\n');
const prop = (start) => cut(main, start, '\n        },\n');
const cities = show('src/render/cities.ts');
const setup = show('src/units/setup.ts');
const improvements = show('src/game/terrain-improvements.ts');
const movement = show('src/map/road-movement.ts');
const bronze = show('src/render/bronzeCity.ts');
const top = (src, start) => cut(src, start, '\n}\n');

const harness = `
import { cityFortificationKind } from './city-fortification.ts';
import { computeRoadMask, roadMaskHasNode, roadMaskIsLonePatch, roadMaskArms } from './road-network.ts';
import { civColorForOwner } from './civ-visual.ts';
import { shouldForceCultureIconForOwner } from './display-names.ts';
type BronzeCiv = string; type CityWallKind = string; type Hex = any; type Nakladka = any;
export { roadMaskHasNode, roadMaskIsLonePatch, roadMaskArms };
${cut(bronze, 'const IKONA_TO_BRONZE', '\n};\n')}
${top(bronze, 'export function ikonaIdToBronzeCiv(')}
${top(setup, 'function normalizeForMatch(')}
${top(setup, 'export function categoryOf(')}
const IMPROVEMENTS: any = ${JSON.stringify(JSON.parse(show('data/terrain-improvements.json')))};
${cut(improvements, 'const LEGACY_KEY_ALIASES', '\n};\n')}
${top(improvements, 'export function normalizeImprovementKey(')}
${top(improvements, 'export function improvementKeysForHex(')}
${top(movement, 'export function isRoadImprovementKey(')}
${top(movement, 'export function hexHasRoad(')}
const GAME_MAP_RENDER_STYLE = 'roblox';
const DEFAULT_CIV_MAP: any = {};
export function world(env: any) {
  const HUMAN = 0;
  const { cities, _menuEpochId } = env;
  const map = env.map ?? { hexes: {} };
  const keyOf = (q: number, r: number) => q + ',' + r;
  const isHuman = (id: number) => id === HUMAN;
  const isMeSafe = isHuman;
  const meNow = () => HUMAN;
  const _menuCivIdByOwner = new Map<number, string>([[HUMAN, env.playerCiv]]);
  const _menuCivId = env.playerCiv, player: any = { civType: env.playerCiv };
  const aiOwnerCivMap = new Map<number, string>(env.aiCivs ?? []);
  const playerStateByHuman = new Map<number, any>();
  const ownerEraByOwner = new Map<number, number>();
  const clusterCapitalOwnerIds = new Set<number>(env.clusterCapitals ?? []);
  const ownerCityStateOpts = () => ({
    simplifiedOwners: new Set<number>(env.simplified ?? []), typCopyOwners: new Set<number>(env.typCopies ?? []), cities,
  });
  const cityBuiltIdsForRender = (id: string) => env.built?.[id] ?? [];
  ${fn('const ERA_ID_TO_NUM: Record<string, number>')}
  ${fn('function gameStartEra(): number {')}
  playerStateByHuman.set(HUMAN, { era: eraNumberFromEpochId(_menuEpochId) });
  ${fn('function empireEpochForOwner(ownerId: number): number {')}
  ${fn('function civTypeForOwner(ownerId: number): string {')}
  ${fn('function portraitForceCultureIcon(ownerId: number): boolean {')}
  ${fn('function hexHasRoadAt(q: number, r: number): boolean {')}
  const options: any = {
    ${cut(main, 'getEra:   (ownerId: number) =>', ',\n')}
    ${cut(main, 'getCiv:   (ownerId: number) =>', ',\n')}
    ${prop('getLevel: (cityId: string) => {')}
    ${prop('getWallKind: (cityId: string) => {')}
  };
  const cityKey = (city: any) => {
    const ownerIndex = city.ownerId;
    ${cut(cities, 'const era     = options?.getEra?.(ownerIndex) ?? 1;', "${wallKind}`;\n")}
    return { era, civ, level, wallKind, visualKey };
  };
  return {
    cityKey,
    color: (o: number) => civColorForOwner(env.civs, o, civTypeForOwner),
    isCityState: portraitForceCultureIcon,
    roadMask: (q: number, r: number) => computeRoadMask(q, r, hexHasRoadAt),
  };
}
`;

const dir = mkdtempSync(join(tmpdir(), 'modele-'));
let web;
try {
  for (const f of ['game/city-fortification', 'map/road-network', 'game/civ-visual', 'game/display-names']) {
    writeFileSync(join(dir, `${f.split('/')[1]}.ts`), show(`src/${f}.ts`));
  }
  writeFileSync(join(dir, 'harness.ts'), harness);
  web = await import(pathToFileURL(join(dir, 'harness.ts')).href);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

const civs = JSON.parse(show('data/civs.json'));
const units = JSON.parse(show('data/units.json'));
const cityOf = (extra) => ({ id: 'c', ownerId: 0, q: 0, r: 0, ...extra });
const cityWith = (env, extra = {}) => {
  const city = cityOf(extra);
  return web.world({ civs, playerCiv: 'grecy', _menuEpochId: 'kamien', cities: [city], ...env }).cityKey(city);
};

// ------------------------------------------------------------------ cities
const level = [0, 1, 2, 3, 5, 9, 10, 11, 12, 25, 40].map((population) => {
  const k = cityWith({}, { population });
  return { population, level: k.level };
});
const walls = [
  [], ['spichlerz'], ['palisada'], ['mury'], ['mury_kamienne'], ['fort'],
  ['palisada', 'mury'], ['mury', 'palisada'], ['palisada', 'fort'], ['spichlerz', 'palisada', 'koszary'],
].map((built) => ({ built, wallKind: cityWith({ built: { c: built } }).wallKind }));
const eras = ['kamien', 'braz', 'zelazo'].map((epochId) => {
  // Human owner and an AI owner without its own entry (web `?? gameStartEra()`).
  const human = cityWith({ _menuEpochId: epochId }).era;
  const ai = cityWith({ _menuEpochId: epochId, aiCivs: [[3, 'egipt']] }, { ownerId: 3 }).era;
  return { epochId, human, ai };
});
const civilizations = civs.cywilizacje.map(({ ikonaId }) => {
  const env = { civs, playerCiv: 'grecy', _menuEpochId: 'kamien', cities: [], aiCivs: [[1, ikonaId]] };
  return { ikonaId, bronzeCiv: cityWith(env, { ownerId: 1 }).civ, color: web.world(env).color(1) };
});
const cityState = [];
for (const simplified of [false, true]) {
  for (const typCopy of [false, true]) {
    for (const clusterCapital of [false, true]) {
      for (const sameCiv of [false, true]) {
        const pick = (b) => (b ? [1] : []);
        const w = web.world({
          civs, playerCiv: 'grecy', _menuEpochId: 'kamien', cities: [], aiCivs: [[1, sameCiv ? 'grecy' : 'egipt']],
          simplified: pick(simplified), typCopies: pick(typCopy), clusterCapitals: pick(clusterCapital),
        });
        cityState.push({ simplified, typCopy, clusterCapital, sameCiv, isCityState: w.isCityState(1) });
      }
    }
  }
}

// ------------------------------------------------------------------ units
const seen = new Set();
const unitTypes = [];
for (const u of units) {
  if (seen.has(u.Jednostka)) continue;
  seen.add(u.Jednostka);
  // Arguments of every spawn site (main.ts:4506, :11211).
  const category = web.categoryOf(u.Jednostka, u['Rola (linia)'] ?? '', u['Super-jednostka'] === 'TAK', u.Typ);
  unitTypes.push({ typeId: u.Jednostka, category });
}

// ------------------------------------------------------------------ roads
const W = 16;
const H = 10;
const star = (q, r) => [[q, r], [q + 1, r], [q + 1, r - 1], [q, r - 1], [q - 1, r], [q - 1, r + 1], [q, r + 1]];
const road = ([q, r]) => [q, r, 'droga', ['droga']];
const layers = [
  [13, 1, 'droga', ['droga']], // lone patch
  ...star(3, 3).map(road), // all six arms in the middle
  [8, 2, 'droga', ['droga']], [9, 2, 'droga', ['droga']], [8, 3, 'droga', ['droga']], [8, 1, 'droga', ['droga']], // node
  [6, 7, 'farma', ['farma', 'droga']], // road under another improvement
  [7, 7, 'droga_brukowana', ['droga_brukowana']], // two road types meet
  [8, 7, 'droga', null], // only the single field
  [9, 7, 'farma', ['farma']], // neighbour without a road: no arm
  [10, 7, 'droga', []], // empty list falls back to the single field
  [0, 0, 'droga', ['droga']], [0, 1, 'droga', ['droga']], [15, 9, 'droga', ['droga']], [15, 8, 'droga', ['droga']], // edges
];
const hexes = {};
for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) hexes[`${q},${r}`] = { ulepszenie: 'brak' };
for (const [q, r, ulepszenie, ulepszenia] of layers) {
  hexes[`${q},${r}`] = ulepszenia === null ? { ulepszenie } : { ulepszenie, ulepszenia };
}
const roadWorld = web.world({ civs, playerCiv: 'grecy', _menuEpochId: 'kamien', cities: [], map: { hexes } });
const mask = [];
for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) mask.push(roadWorld.roadMask(q, r));
const roads = layers.map(([q, r]) => {
  const hex = hexes[`${q},${r}`];
  const m = mask[r * W + q];
  return {
    q, r, keys: web.improvementKeysForHex(hex), hasRoad: web.hexHasRoad(hex),
    arms: web.roadMaskArms(m).length, node: web.roadMaskHasNode(m), lone: web.roadMaskIsLonePatch(m),
  };
});

const text = `${JSON.stringify({
  pin: PIN, level, walls, eras, civilizations, cityState, unitTypes,
  road: { width: W, height: H, layers, mask, roads },
}, null, 1)}\n`;
if (process.argv.includes('--check')) {
  if (readFileSync(OUT, 'utf8') !== text) {
    console.error('web.json differs from the pin');
    process.exit(1);
  }
  console.log('web.json matches the pin');
} else {
  writeFileSync(OUT, text);
  console.log(`written ${OUT}`);
}

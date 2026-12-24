// R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224: render frame values from the web code,
// EXECUTED from the pin `07d2fbd72` (read with `git show` only). Consumer: ../ramka_luki_wartosci.rs.
//
// Needs Node >= 22.15 (`module.registerHooks`, `stripTypeScriptTypes`). Usage, from any directory of the repository:
//   node rust-port/engine/tests/ramka_luki_vectors/gen_ramka_luki.mjs          -> writes web.json
//   node rust-port/engine/tests/ramka_luki_vectors/gen_ramka_luki.mjs --check  -> exit 1 on a difference
//
// Web modules are imported unchanged with everything they import. Code that lives inside `main.ts`,
// `game/ai.ts` and `render/cities.ts` (they import the renderer) is cut by unique anchors and run unchanged: aiDiffLevelForOwner, difficultyCombatMultForOwner,
// isCityStateOwner, the `foundedByOwner` line of resolveSiegeSurrender (:17721), the canFoundCity call of
// canFoundPlayerCityAt, okolicaHexWorkable, the collectWorkedHexOwnerMap call of refreshWorkerFieldOverlay,
// getAiParam, loadDifficultyParams, CityRenderer._cityMapLabel and _isCapitalCity, the owner emblem resolver (:10373)
// with portraitForceCultureIcon, ownerCityStateOpts, civColorFn and civRingHexFn.
// Owner ids are the web ones: 0 = player, 1 = full civilization, 2 and 3 = city-states.

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'web.json');
const TOP = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: HERE, encoding: 'utf8' }).trim();
const git = (...args) => execFileSync('git', args, { cwd: TOP, encoding: 'utf8', maxBuffer: 1 << 28 });
const files = new Set(git('ls-tree', '-r', '--name-only', PIN, 'gra/src', 'gra/data').split('\n'));
const show = (f) => git('show', `${PIN}:gra/${f}`);

/** Text from the only occurrence of `start` to the first `end` after it (both included). */
function cut(src, start, end) {
  const parts = src.split(start);
  if (parts.length !== 2) throw new Error(`anchor found ${parts.length - 1}x: ${start}`);
  const stop = parts[1].indexOf(end);
  if (stop < 0) throw new Error(`no end for: ${start}`);
  return start + parts[1].slice(0, stop + end.length);
}
const main = show('src/main.ts');
const ai = show('src/game/ai.ts');
const fn = (start) => cut(main, start, '\n    }\n');

const harness = `
import { formatCityMapLabel, clearCityStateFlagOnCapture, shouldForceCultureIconForOwner } from './game/display-names';
import { civColorForOwner } from './game/civ-visual';
import { isInTerritory } from './map/territory';
import { armyFieldPower } from './game/unit-power';
import { canFoundCity, wasIndependentCityStateBeforeCapture } from './game/cities';
import {
  applyDifficultyCombatToUnitDef, difficultyCombatMultiplier, qualifiesForMajorAiDifficultyBonus,
} from './game/ai-difficulty-bonus';
import { collectWorkedHexOwnerMap, isLandWorkableHex } from './game/okolica';
type City = any; type CityRenderOptions = any; type GameData = any; type DifficultyParams = any;
const HUMAN_OWNER_PRIMARY = 0;
${cut(ai, 'function getAiParam(', '\n}\n')}
${cut(ai, 'export function loadDifficultyParams(', '\n}\n')}
class CityRenderer {
  ${cut(show('src/render/cities.ts'), 'private _cityMapLabel(', '\n  }\n')}
  ${cut(show('src/render/cities.ts'), 'private _isCapitalCity(', '\n  }\n')}
  isCapital(city: any, options: any) { return this._isCapitalCity(city, options); }
  label(city: any, isCapital: boolean, options: any) { return this._cityMapLabel(city, isCapital, options); }
}
export function world(env: any) {
  const { data, cities, map, _menuDifficulty, _menuCityStateDifficulty } = env;
  const simplifiedDiplomacyOwners = new Set<number>(env.simplified), typCityCopyOwners = new Set<number>(env.typCopies);
  const nodesOf = (list: any[]) => list.map((c: any) => ({ q: c.q, r: c.r, pop: c.population, level: 1, ownerId: c.ownerId }));
  ${fn('function aiDiffLevelForOwner(ownerId: number): 1 | 2 | 3 {')}
  ${fn('function difficultyCombatMultForOwner(ownerId: number): number {')}
  ${fn('function isCityStateOwner(ownerId: number): boolean {')}
  ${fn('function okolicaHexWorkable(q: number, r: number): boolean {')}
  return {
    capture(city: any, newOwner: number) {
      const wasIndependentCityState = wasIndependentCityStateBeforeCapture(city);
      city.ownerId = newOwner;
      clearCityStateFlagOnCapture(city);
      ${cut(main, 'if (!wasIndependentCityState) city.foundedByOwner = false;', '\n')}
    },
    label(city: any) {
      return new CityRenderer().label(city, false, {
        playerOwnerId: 0,
        isCityStateOwner: (o: number) => shouldForceCultureIconForOwner(o, {
          simplifiedOwners: simplifiedDiplomacyOwners, typCopyOwners: typCityCopyOwners, cities,
        }),
      });
    },
    canFound(q: number, r: number) {
      const playerEra = env.era, _menuCityLimitBase = env.limitBase, ME = () => 0;
      const nodes = nodesOf(cities.filter((c: any) => c.ownerId === 0));
      const foundingTerritoryOpts = (_: number) => ({ withinTerritory: (a: number, b: number) => isInTerritory(a, b, nodes) });
      ${cut(main, 'const base = canFoundCity(q, r, cities, map, {', '\n      });\n')}
      return base;
    },
    power(def: any, ownerId: number) {
      return Math.round(armyFieldPower(applyDifficultyCombatToUnitDef(def, difficultyCombatMultForOwner(ownerId))) * 10) / 10;
    },
    ownerSigns(viewer: number, civs: string[], clusterCapitals: number[]) {
      const clusterCapitalOwnerIds = new Set<number>(clusterCapitals), meNow = () => viewer;
      const civTypeForOwner = (o: number) => civs[o]!, empireEpochForOwner = (_: number) => env.era;
      const isBarbarian = (_: number) => false;
      let emblem: any;
      const unitRenderer = { setOwnerEmblemResolver: (f: any) => { emblem = f; } };
      ${fn('function ownerCityStateOpts() {')}
      ${fn('function portraitForceCultureIcon(ownerId: number): boolean {')}
      ${fn('function civColorFn(ownerId: number): number {')}
      ${fn('function civRingHexFn(ownerId: number): string {')}
      ${cut(main, 'unitRenderer.setOwnerEmblemResolver((ownerId: number) => ({', '\n      }));\n')}
      const options = {
        isCityStateOwner: portraitForceCultureIcon,
        getCapitalCityId: (o: number) => cities.find((c: any) => c.ownerId === o).id,
      };
      return cities.map((c: any) => {
        const { isCityState, ringHex } = emblem(c.ownerId);
        return { isCityState, ringHex, isCapital: new CityRenderer().isCapital(c, options) };
      });
    },
    workerFields() {
      const buildAllTerritoryNodes = () => nodesOf(cities), empireEpochForOwner = (_: number) => env.era;
      ${cut(cut(main, 'function refreshWorkerFieldOverlay(): void {', '\n    }\n'), 'const workedByOwner', '\n      });\n')}
      return [...workedByOwner].map(([key, ownerId]: any) => [...key.split(',').map(Number), ownerId]);
    },
  };
}
`;

const HARNESS = 'pin:gra/src/__harness.ts';
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith('pin:')) return { url: specifier, shortCircuit: true };
    if (!context.parentURL?.startsWith('pin:')) return next(specifier, context);
    const base = new URL(specifier, `file:///${context.parentURL.slice(4)}`).pathname.slice(1);
    const hit = [base, `${base}.ts`, `${base}/index.ts`].find((f) => files.has(f));
    if (!specifier.startsWith('.') || !hit) throw new Error(`not in the pin: ${specifier} from ${context.parentURL}`);
    return { url: `pin:${hit}`, shortCircuit: true };
  },
  load(url, context, next) {
    if (!url.startsWith('pin:')) return next(url, context);
    const text = url === HARNESS ? harness : show(url.slice('pin:gra/'.length));
    const source = url.endsWith('.json') ? `export default ${text}` : stripTypeScriptTypes(text, { mode: 'transform' });
    return { format: 'module', source, shortCircuit: true };
  },
});
const web = await import(HARNESS);

const data = { aiParams: JSON.parse(show('data/ai-params.json')), civs: JSON.parse(show('data/civs.json')) };
const units = JSON.parse(show('data/units.json'));
const owners = { simplified: [2], typCopies: [2, 3] };

// ------------------------------------------------------------------ cities: distance, limit, label
const WIDTH = 26;
const HEIGHT = 16;
const map = { hexes: {} };
for (let r = 0; r < HEIGHT; r++) for (let q = 0; q < WIDTH; q++) map.hexes[`${q},${r}`] = { terenBazowy: 'rownina' };
// [first owner, q, r, population, captures: new owners in order]
const CAPITAL = [0, 12, 8, 9, []];
const scenarios = [
  ['city-states next to the player', 10, [CAPITAL, [2, 17, 8, 1, []], [3, 8, 5, 1, []]]],
  ['full civilization in the same places', 10, [CAPITAL, [1, 17, 8, 1, []], [1, 8, 5, 1, []]]],
  ['captured city-state keeps distance 5', 10, [CAPITAL, [2, 17, 8, 1, [0]], [3, 8, 5, 1, [1]]]],
  ['city-state holds a city of a civilization', 10, [CAPITAL, [1, 17, 8, 1, [2]]]],
  ['limit 2: city taken from a civilization is free', 2, [CAPITAL, [1, 17, 8, 1, [0]]]],
  ['limit 2: city taken from a city-state counts', 2, [CAPITAL, [2, 17, 8, 1, [0]]]],
  ['limit 2: own founded city counts', 2, [CAPITAL, [0, 17, 8, 1, []]]],
  ['limit 2: city-state taken after a civilization took it', 2, [CAPITAL, [2, 17, 8, 1, [1, 0]]]],
  ['limit 2: civilization city taken from a city-state', 2, [CAPITAL, [1, 17, 8, 1, [2, 0]]]],
  ['limit 2: city-state retaken by itself, then taken', 2, [CAPITAL, [2, 17, 8, 1, [0, 2, 0]]]],
].map(([name, limitBase, rows]) => {
  const cities = rows.map(([ownerId, q, r, population], i) => ({
    id: `city${i}`, ownerId, q, r, population, name: `Miasto ${i}`, foundedByOwner: true,
    ...(owners.typCopies.includes(ownerId) ? { startCityState: true } : {}),
  }));
  const w = web.world({ data, cities, map, era: 1, limitBase, ...owners });
  cities.forEach((c, i) => rows[i][4].forEach((o) => w.capture(c, o)));
  const found = [];
  for (let r = 0; r < HEIGHT; r++) for (let q = 0; q < WIDTH; q++) if (w.canFound(q, r).ok) found.push([q, r]);
  return {
    name, limitBase,
    cities: cities.map((c, i) => ({
      firstOwner: rows[i][0], q: c.q, r: c.r, population: c.population, captures: rows[i][4], name: c.name,
      label: w.label(c), startCityState: c.startCityState === true, foundedByOwner: c.foundedByOwner,
    })),
    found,
  };
});

// ------------------------------------------------------------------ owners[]: city-state sign, ring, capital crown
// One city per owner; `byOwner` is indexed by the web owner id.
const signCities = [[12, 8], [20, 8], [4, 5], [4, 12]];
const PLAN = { ...owners, clusterCapitals: [1] };
const NO_PLAN = { simplified: [], typCopies: [], clusterCapitals: [] };
const ownerSigns = [
  ['city-state of the player civilization', 0, PLAN, ['rzymianie', 'grecy', 'egipt', 'rzymianie']],
  ['seat 1 looks, player has another civilization', 1, PLAN, ['rzymianie', 'grecy', 'egipt', 'rzymianie']],
  ['seat 1 looks, player has the same civilization', 1, PLAN, ['rzymianie', 'rzymianie', 'egipt', 'rzymianie']],
  ['no start plan', 0, NO_PLAN, ['rzymianie', 'grecy', 'egipt', 'rzymianie']],
].map(([name, viewer, { simplified, typCopies, clusterCapitals }, civs]) => {
  const cities = signCities.map(([q, r], ownerId) => ({ id: `city${ownerId}`, ownerId, q, r, population: 1 }));
  const w = web.world({ data, cities, map, era: 1, simplified, typCopies });
  return { name, viewer, civs, simplified, typCopies, clusterCapitals, byOwner: w.ownerSigns(viewer, civs, clusterCapitals) };
});

// ------------------------------------------------------------------ stacks[].fieldPowerM
const power = [];
for (const typeId of ['Wojownik', 'Procarz', 'Oszczepnik']) {
  const def = units.find((u) => u.Jednostka === typeId);
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const w = web.world({ data, cities: [], _menuDifficulty: difficulty, _menuCityStateDifficulty: 'hard', ...owners });
    power.push({ typeId, difficulty, byOwner: [0, 1, 2, 3].map((o) => w.power(def, o)) });
  }
}

// ------------------------------------------------------------------ overlays.workerFields
// Terrain letters as in the port: P plains, H hills, F plains with a forest, W sea.
const terrain = [];
for (let r = 0; r < HEIGHT; r++) {
  terrain.push(Array.from({ length: WIDTH }, (_, q) => 'PPHFPWPFHP'[(q * 7 + r * 3 + ((q * r) % 5)) % 10]).join(''));
}
const WEB_TERRAIN = { P: ['rownina', 'brak'], H: ['wzgorza', 'brak'], F: ['rownina', 'las'], W: ['morze', 'brak'] };
const rivers = [[11, 7], [12, 7], [13, 7], [18, 8]];
const deposits = [[11, 9, 'miedz'], [17, 7, 'zloto']];
const improvements = [
  [13, 8, 'farma', ['farma']], [11, 9, 'kopalnia', ['kopalnia_miedzi']], [12, 9, 'farma', ['farma', 'droga']],
  [7, 5, 'pastwisko', ['pastwisko']],
];
const fieldMap = { hexes: {}, width: WIDTH, height: HEIGHT };
terrain.forEach((line, r) => [...line].forEach((letter, q) => {
  const [terenBazowy, nakladka] = WEB_TERRAIN[letter];
  fieldMap.hexes[`${q},${r}`] = { terenBazowy, nakladka, rzeka: { obecna: false }, ulepszenie: 'brak' };
}));
for (const [q, r] of rivers) fieldMap.hexes[`${q},${r}`].rzeka.obecna = true;
for (const [q, r, zloze] of deposits) fieldMap.hexes[`${q},${r}`].zloze = zloze;
for (const [q, r, ulepszenie, ulepszenia] of improvements) {
  Object.assign(fieldMap.hexes[`${q},${r}`], { ulepszenie, ulepszenia });
}
const fieldCities = [[0, 12, 8, 9], [0, 15, 8, 4], [1, 20, 5, 12], [2, 8, 5, 1], [3, 2, 13, 3]];
const workerFields = {
  terrain, rivers, deposits, improvements,
  cities: fieldCities,
  fields: web.world({
    data, map: fieldMap, era: 1, ...owners,
    cities: fieldCities.map(([ownerId, q, r, population], i) => ({ id: `city${i}`, ownerId, q, r, population })),
  }).workerFields(),
};

const row = (v) => JSON.stringify(v);
const text = `{
 "pin": "${PIN}",
 "width": ${WIDTH}, "height": ${HEIGHT}, "simplified": ${row(owners.simplified)}, "typCopies": ${row(owners.typCopies)},
 "scenarios": [
${scenarios.map((s) => `  ${row(s)}`).join(',\n')}
 ],
 "signCities": ${row(signCities)},
 "ownerSigns": [
${ownerSigns.map((s) => `  ${row(s)}`).join(',\n')}
 ],
 "power": [
${power.map((p) => `  ${row(p)}`).join(',\n')}
 ],
 "workerFields": ${row(workerFields)}
}
`;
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

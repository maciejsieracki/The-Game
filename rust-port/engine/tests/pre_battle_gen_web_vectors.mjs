// R-CLAUDE-R3D-D3-PREBATTLE-DTO-20261224: generator wektorów podglądu bitwy z KODU WEBA (pin 07d2fbd72).
//
// Wykonywane są prawdziwe funkcje z `gra/src/main.ts` (wycięte z drzewa składni TypeScript, bez przepisywania):
// `openPlayerMapUnitAttackCore` (scenariusz `marched`: `tryLaunchMarchAttack`), `launchIncomingMapFieldBattle` i `launchSiegeStormFromMap`, z całym ciągiem wywołań
// (składy, moc, szanse, miejsce, rozbicie obrony, imię władcy). Obiekt `PreBattleInfo` jest przechwytywany w miejscu
// wywołania `showPreBattle`. Moduły `gra/src/game`, `units`, `map` są ładowane z pinu. Odwołanie do nazwy, której
// generator nie dostarcza, kończy się błędem (żadnych cichych atrap); wywołania czysto wizualne są na liście `NOOP`.
// Etykiety właścicieli (`ownerDiploLabel`) to znaczniki `<owner:ID>`: ich treść ma własny port i testy
// (`playable_owner_labels.rs`).
//
// `cityClick`: co web robi po kliknięciu heksu miasta z celem (`resolveEnemyCityClick`, `map/map-attack-city.ts:106`).
//
// Uruchomienie: node rust-port/engine/tests/pre_battle_gen_web_vectors.mjs [--pin <sha>] [--check]
// Wynik: rust-port/engine/tests/pre_battle_vectors.json (`--check`: tylko porównanie z plikiem).
// Id właścicieli w wektorach są w numeracji portu (człowiek = 1); web dostaje id pomniejszone o 1.

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..', '..');
const require = createRequire(import.meta.url);
const pinFlag = process.argv.indexOf('--pin');
const PIN = pinFlag >= 0 ? process.argv[pinFlag + 1] : '07d2fbd72';
const ts = require(process.env.TYPESCRIPT_MODULE ?? path.join(repo, 'src-tauri', 'frontend-v2', 'node_modules', 'typescript'));

const texts = new Map();
function show(rel) {
  if (!texts.has(rel)) {
    texts.set(rel, execFileSync('git', ['-C', repo, 'show', `${PIN}:${rel}`], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8'));
  }
  return texts.get(rel);
}
const files = new Set(execFileSync('git', ['-C', repo, 'ls-tree', '-r', '--name-only', PIN, 'gra/src', 'gra/data'], { maxBuffer: 1 << 28 }).toString('utf8').split('\n'));
const readJson = rel => JSON.parse(show(rel));

function transpile(source) {
  return ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, alwaysStrict: false },
  }).outputText;
}

// ---- ładowanie modułów z pinu ----
const REAL_DIRS = /^gra\/src\/(game|units|map|types|data)\/|^gra\/src\/ui\/leaderPortraits\.ts$/;
const cache = new Map();
function throwingModule(rel) {
  return new Proxy({}, {
    get: (_t, name) => (name === '__esModule' ? true : () => {
      throw new Error(`generator: wywołanie ${String(name)} z niezaładowanego modułu ${rel}`);
    }),
  });
}
function loadModule(rel) {
  if (cache.has(rel)) return cache.get(rel).exports;
  const mod = { exports: {} };
  cache.set(rel, mod);
  if (!REAL_DIRS.test(rel)) {
    mod.exports = throwingModule(rel);
    return mod.exports;
  }
  // Portrety (`import.meta.glob` Vite) nie są potrzebne: tylko imiona władców.
  const js = transpile(show(rel)).replace(/import\.meta\.glob\([^;]*\)/g, '({})');
  const dir = path.posix.dirname(rel);
  const req = (spec) => {
    const base = path.posix.normalize(path.posix.join(dir, spec));
    if (spec.endsWith('.json')) return { __esModule: true, default: readJson(base) };
    const target = [base, `${base}.ts`, `${base}/index.ts`].find(c => files.has(c));
    return target ? loadModule(target) : throwingModule(spec);
  };
  new Function('require', 'module', 'exports', js)(req, mod, mod.exports);
  return mod.exports;
}
const game = name => loadModule(`gra/src/game/${name}.ts`);

// ---- funkcje i stałe wycięte z main.ts ----
const mainSource = ts.createSourceFile('main.ts', show('gra/src/main.ts'), ts.ScriptTarget.ES2022, true);
const declarations = new Map();
(function visit(node) {
  if (ts.isFunctionDeclaration(node) && node.name && !declarations.has(node.name.text)) {
    declarations.set(node.name.text, node.getText(mainSource));
  }
  if (ts.isVariableStatement(node)) {
    for (const d of node.declarationList.declarations) {
      if (ts.isIdentifier(d.name) && !declarations.has(d.name.text)) declarations.set(d.name.text, node.getText(mainSource));
    }
  }
  ts.forEachChild(node, visit);
})(mainSource);

const FROM_MAIN = [
  'MUR_BONUS_PROC', 'MUR_KAMIENNY_BONUS_PROC', 'CYTADELA_BONUS_PROC', 'BASZTA_BONUS_PROC', 'PALISADA_BONUS_PROC',
  'cityDefenseBonusParams', 'FORTIFY_OBRONA_PROC_FIELD',
  'openPlayerMapUnitAttackCore', 'launchIncomingMapFieldBattle', 'launchSiegeStormFromMap',
  'tryLaunchMarchAttack', 'openPlayerMapUnitAttack', 'playerIsAtWarWith',
  'preBattleSzanseAtkPct', 'preBattleSideFromRoster', 'preBattleUnitFromRuntime', 'cityDefenseBreakdownFor',
  'leaderNameForOwnerId', 'allPowerOwnerIds', 'fieldBattlePlaceInfo', 'terrainLabelPl',
  'collectBattleRoster', 'collectBarbarianAwareBattleRoster',
  'collectSiegeAtkRoster', 'collectSiegeDefRoster', 'siegeRosterOwnerIds', 'cityDefenderOptions', 'cityHasDefenders',
  'completedBuildingIdsForCity', 'appendReadyMachinesToRoster', 'fortifiedCityCaptureBlocked',
  'rosterFieldPowerM', 'rosterSiegeMachinePowerM', 'effectiveDefenderM', 'combatPowerScaledDefFor',
  'fortifyFieldScaledDefFor', 'veteranScaledDefFor', 'unitDefFor', 'lookupUnitDef', 'normFieldVal',
  'unitHealth', 'unitAtak', 'effectiveRuntimeUnitMaxHp', 'unitAttackScore',
  'cityWallStatusAtHex', 'structureDefenseBonusFor', 'unitGetsFortifyBonus', 'builtIdsForGarrisonUnit',
  'difficultyCombatMultForOwner', 'aiDiffLevelForOwner', 'isCityStateOwner',
  'portraitForceCultureIcon', 'ownerCityStateOpts',
].filter((name) => {
  if (declarations.has(name)) return true;
  // Nazwa importowana przez main.ts, nie zadeklarowana: weźmie ją środowisko z modułu.
  return false;
});
const mainCode = transpile(FROM_MAIN.map(name => declarations.get(name)).join('\n')).replace(/^\s*"use strict";/, '');

const NOOP = new Set([
  'showHintMessage', 'hideSiegeMapPanel', 'hidePreBattle', 'syncUnitsRender', 'refreshFog', 'updateHud',
  'clearPlannedMarch',
]);

const units = readJson('gra/data/units.json');
const data = { units, civs: readJson('gra/data/civs.json'), aiParams: readJson('gra/data/ai-params.json') };
const setup = loadModule('gra/src/units/setup.ts');

// Kategoria modelu jak przy tworzeniu jednostki w webie (`categoryOf`, `units/setup.ts:246`).
function categoryOfType(type) {
  const d = units.find(row => row.Jednostka === type);
  return setup.categoryOf(type, String(d['Rola (linia)'] ?? ''), d['Super-jednostka'] === 'TAK', d.Typ);
}

const IMPORTS = [
  'auto-battle-power', 'auto-battle-params', 'unit-power', 'veteran', 'city-defense', 'ai-difficulty-bonus', 'defenseBreakdown',
  'civ-bonuses', 'civ-matrix', 'siegeDefenders', 'siege', 'siegeMachines', 'stack-leader', 'unit-building-bonuses',
  'unit-card-stats', 'barbarians', 'display-names', 'diplomacy-siege-war-gate', 'post-battle-map', 'embarkation',
  'armyMerge', 'combat', 'fortified-city-capture',
].filter(n => files.has(`gra/src/game/${n}.ts`)).map(game);

function environment(s, capture) {
  const web = id => id - 1;
  const cities = s.cities.map(c => ({
    id: String(c.id), ownerId: web(c.owner), name: c.name, q: c.q, r: c.r, population: c.population,
    maMur: c.built.some(b => ['mury', 'mury_kamienne', 'fort', 'palisada'].includes(b)),
    siegeMachines: { ready: [...(c.machines ?? [])], queue: [] },
  }));
  const runtime = s.units.map(u => ({
    id: String(u.id), ownerId: web(u.owner), typeId: u.type, category: categoryOfType(u.type),
    q: u.q, r: u.r, ruch: 1, ruchLeft: 1,
    ...(u.hp === undefined ? {} : { hp: u.hp }),
    ...(u.battlesSurvived === undefined ? {} : { battlesSurvived: u.battlesSurvived }),
    ...(u.ufortyfikowanyWPolu === undefined ? {} : { ufortyfikowanyWPolu: u.ufortyfikowanyWPolu }),
    ...(u.parametryBonusProc === undefined ? {} : { parametryBonusProc: u.parametryBonusProc }),
  }));
  const civ = new Map(s.owners.map(o => [web(o.id), o.civ]));
  const hexes = new Proxy({}, {
    get: (_t, key) => ({
      terenBazowy: s.terrain[key] ?? 'rownina',
      ...(s.improvements?.[key] ? { ulepszenie: s.improvements[key] } : {}),
    }),
  });
  const pairs = list => new Set((list ?? []).map(([a, b]) => [web(a), web(b)].sort((x, y) => x - y).join('_')));
  const wars = pairs(s.wars);
  const allies = pairs(s.alliances);
  const has = (set, a, b) => set.has([a, b].sort((x, y) => x - y).join('_'));
  const cityStates = new Set((s.cityStates ?? []).map(web));
  const env = {
    data, cities, units: runtime, map: { hexes }, turn: s.turn ?? 1,
    cityBuilt: new Map(s.cities.map(c => [String(c.id), c.built])),
    militiaDefOverrides: new Map(),
    miastoParams: readJson('gra/data/miasto-params.json'),
    combatParamsData: readJson('gra/data/combat-params.json'), combatParams: readJson('gra/data/combat-params.json'),
    terrainCombatData: readJson('gra/data/terrain-combat.json'),
    activeBattleUnitIds: new Set(), activeDeals: [],
    aiStartHexes: s.owners.filter(o => o.id !== 1).map(o => ({ ownerId: web(o.id) })),
    simplifiedDiplomacyOwners: cityStates, typCityCopyOwners: new Set(),
    clusterCapitalOwnerIds: new Set(s.owners.filter(o => o.id !== 1 && !cityStates.has(web(o.id))).map(o => web(o.id))),
    _menuDifficulty: s.difficulty, _menuCityStateDifficulty: s.difficulty, _menuCivId: civ.get(0),
    playtestWalkaActive: false, bitwaDuzaActive: false, reachable: new Set(),
    player: { civType: civ.get(0) }, aiOwnerCivMap: new Map([...civ].filter(([id]) => id !== 0)),
    unitRenderer: { clearHighlight() {}, clearPathRoute() {} },
    keyOf: (q, r) => `${q},${r}`, hexDistance: setup.hexDistance, isCivilianUnit: setup.isCivilianUnit,
    civTypeForOwner: id => civ.get(id) ?? 'grecy', meNow: () => 0, ME: () => 0, isMe: id => id === 0,
    civBonusyForOwnerId: id => game('civ-bonuses').civMatrixBonusyForCivKey(civ.get(id)),
    empireEpochForOwner: () => 1,
    ownerDiploLabel: id => `<owner:${id + 1}>`, civLabelForOwner: id => `<owner:${id + 1}>`,
    areEnemyOwners: (a, b) => has(wars, a, b), hasAllianceDealBetween: (a, b) => has(allies, a, b),
    cityAtUnit: u => cities.find(c => c.q === u.q && c.r === u.r) ?? null,
    playerBattleAutomaticOnly: () => false,
    currentVisible: () => ({ has: () => true }),
    loadDifficultyParams: (d, n) => ({ bonusWalka: d.aiParams[`trudnosc_poziom${n}_bonus_walka`].wartosc }),
    leaderNameFromPool: loadModule('gra/src/ui/leaderPortraits.ts').leaderNameFromPool,
    stackGroupIdOfAnchor: game('armyMerge').stackGroupIdOf,
    collectBattleRosterPure: loadModule('gra/src/units/battleRoster.ts').collectBattleRoster,
    collectAtkRosterNearCity: loadModule('gra/src/units/battleRoster.ts').collectAtkRosterNearCity,
    hasCityDefenders: game('siegeDefenders').hasCityDefenders,
    showPreBattle: info => { capture.info = info; },
  };
  return new Proxy(env, {
    has: (_t, name) => typeof name === 'string' && name !== '__result',
    get: (t, name) => {
      if (name === Symbol.unscopables) return undefined;
      if (name in t) return t[name];
      if (NOOP.has(name)) return () => {};
      if (name in globalThis) return globalThis[name];
      const mod = IMPORTS.find(m => name in m);
      if (mod) return mod[name];
      throw new Error(`generator: brak nazwy ${String(name)} w środowisku (scenariusz ${s.name})`);
    },
  });
}

function run(s) {
  const capture = {};
  const env = environment(s, capture);
  const f = new Function('__env', `with (__env) { return (function () { ${mainCode}
    return { openPlayerMapUnitAttackCore, launchIncomingMapFieldBattle, launchSiegeStormFromMap,
      tryLaunchMarchAttack, collectBarbarianAwareBattleRoster, structureDefenseBonusFor, completedBuildingIdsForCity, unitAttackScore }; })(); }`)(env);
  const unit = id => env.units.find(u => u.id === String(id));
  if (s.marched) {
    f.tryLaunchMarchAttack(unit(s.unitId), String(s.targetId));
  } else if (s.route === 'field') {
    f.openPlayerMapUnitAttackCore(unit(s.unitId), unit(s.targetId));
  } else if (s.route === 'incoming') {
    const [a, d] = [unit(s.unitId), unit(s.targetId)];
    f.launchIncomingMapFieldBattle(
      f.collectBarbarianAwareBattleRoster(a, d, 'attacker'), f.collectBarbarianAwareBattleRoster(d, a, 'defender'),
      d.q, d.r, env.map.hexes[env.keyOf(d.q, d.r)].terenBazowy, f.structureDefenseBonusFor(d.q, d.r), '', () => {},
    );
  } else {
    const city = env.cities.find(c => c.id === String(s.cityId));
    f.launchSiegeStormFromMap({ oblegajacyOwnerId: 0, city, atakujacy: unit(s.unitId) });
  }
  if (!capture.info) throw new Error(`generator: web nie pokazał preBattle (${s.name})`);
  const info = capture.info;
  const { effectiveCombatBonusChipTexts, civCombatUnitShapeFromCategory } = game('civ-bonuses');
  // Chipy bonusów: to samo wywołanie co `commanderHtml` (`ui/preBattle.ts:725-728`).
  const side = (p, role) => ({
    ...p,
    ownerId: p.ownerId + 1,
    chips: effectiveCombatBonusChipTexts(
      env.civBonusyForOwnerId(p.ownerId), p.units.map(u => civCombatUnitShapeFromCategory(u.nazwa, u.kategoria)),
      { side: role, terrain: info.teren, isChargeRound: false },
    ),
  });
  const expected = { ...info, atakujacy: side(info.atakujacy, 'attacker'), obronca: side(info.obronca, 'defender') };
  const target = s.route === 'field' ? unit(s.targetId) : null;
  const clicked = s.route === 'incoming' ? undefined
    : env.cities.find(c => (target ? c.q === target.q && c.r === target.r : c.id === String(s.cityId)));
  if (!clicked) return { expected };
  const cityClick = loadModule('gra/src/map/map-attack-city.ts').resolveEnemyCityClick({
    city: clicked, selectedUnit: unit(s.unitId), units: env.units, playerOwnerId: 0,
    attackScoreOf: f.unitAttackScore, getCompletedBuildingIds: f.completedBuildingIdsForCity,
  }).kind;
  return { expected, cityClick };
}

// ---- scenariusze (heks bitwy domyślnie (4,3)) ----
const OWNERS = [{ id: 1, civ: 'grecy' }, { id: 2, civ: 'rzymianie' }, { id: 3, civ: 'grecy' }];
const u = (id, owner, type, q, r, extra = {}) => ({ id, owner, type, q, r, ...extra });
const base = {
  route: 'field', difficulty: 'medium', owners: OWNERS, cities: [], terrain: {}, wars: [[1, 2]], unitId: 11, targetId: 21,
};
const city = (extra = {}) => ({ id: 900, owner: 2, name: 'Twierdza', q: 4, r: 3, population: 3, built: ['palisada'], ...extra });
const storm = { ...base, route: 'storm', targetId: undefined, cityId: 900 };
const SCENARIOS = [
  { ...base, name: 'rowne-sily', units: [u(11, 1, 'Wojownik', 5, 3), u(21, 2, 'Wojownik', 4, 3)] },
  { ...base, name: 'przewaga-atakujacego', units: [u(11, 1, 'Wojownik', 5, 3), u(12, 1, 'Wojownik', 5, 3), u(13, 1, 'Wojownik', 5, 2), u(21, 2, 'Wojownik', 4, 3)] },
  { ...base, name: 'przewaga-obroncy', units: [u(11, 1, 'Wojownik', 5, 3), u(21, 2, 'Wojownik', 4, 3), u(22, 2, 'Włócznik', 4, 3), u(23, 2, 'Łucznik', 3, 3)] },
  { ...base, name: 'wzgorza', terrain: { '4,3': 'wzgorza' }, units: [u(11, 1, 'Wojownik', 5, 3), u(21, 2, 'Wojownik', 4, 3)] },
  { ...base, name: 'wzgorza-i-fort', terrain: { '4,3': 'wzgorza' }, improvements: { '4,3': 'fort' }, units: [u(11, 1, 'Wojownik', 5, 3), u(21, 2, 'Wojownik', 4, 3)] },
  { ...base, name: 'posterunek', improvements: { '4,3': 'posterunek' }, units: [u(11, 1, 'Łucznik', 5, 3), u(21, 2, 'Procarz', 4, 3)] },
  { ...base, name: 'weterani-i-rany', units: [
    u(11, 1, 'Wojownik', 5, 3, { battlesSurvived: 1, hp: 7 }), u(12, 1, 'Łucznik', 5, 3, { battlesSurvived: 2 }),
    u(21, 2, 'Włócznik', 4, 3, { battlesSurvived: 3, parametryBonusProc: 10, hp: 999 }), u(22, 2, 'Wojownik', 4, 3, { battlesSurvived: 1 }), u(23, 2, 'Wojownik', 4, 3)] },
  { ...base, name: 'trudny-ai', difficulty: 'hard', units: [u(11, 1, 'Wojownik', 5, 3), u(21, 2, 'Wojownik', 4, 3), u(22, 2, 'Łucznik', 4, 3)] },
  { ...base, name: 'latwy-ai', difficulty: 'easy', units: [u(11, 1, 'Wojownik', 5, 3), u(21, 2, 'Wojownik', 4, 3)] },
  { ...base, name: 'miasto-panstwo-bez-premii', difficulty: 'hard', cityStates: [3], wars: [[1, 3]], units: [u(11, 1, 'Wojownik', 5, 3), u(21, 3, 'Wojownik', 4, 3)] },
  { ...base, name: 'zwiadowca-oddaje-dowodzenie', units: [u(11, 1, 'Zwiadowca', 5, 3), u(12, 1, 'Łucznik', 5, 3), u(13, 1, 'Wojownik', 5, 3), u(21, 2, 'Wojownik', 4, 3), u(22, 2, 'Zwiadowca', 3, 3), u(23, 2, 'Zwiadowca', 4, 3)] },
  { ...base, name: 'sam-zwiadowca', units: [u(11, 1, 'Zwiadowca', 5, 3), u(21, 2, 'Zwiadowca', 4, 3)] },
  { ...base, name: 'stos-mieszany', units: [
    u(11, 1, 'Włócznik', 5, 3), u(12, 1, 'Procarz', 5, 3), u(13, 1, 'Taran', 5, 3), u(14, 1, 'Oszczepnik', 6, 3), u(15, 1, 'Wojownik', 8, 3),
    u(20, 2, 'Oszczepnik', 3, 4), u(21, 2, 'Wojownik', 4, 3), u(22, 2, 'Rydwan konny', 4, 2), u(24, 3, 'Wojownik', 4, 3)] },
  { ...base, name: 'przy-miescie', cities: [city({ q: 3, r: 3, built: [] })], units: [u(11, 1, 'Wojownik', 5, 3), u(21, 2, 'Wojownik', 4, 3)] },
  { ...base, marched: true, name: 'cel-w-miescie-bez-muru', terrain: { '4,3': 'wzgorza' }, cities: [city({ built: ['garnizon'] })], units: [u(11, 1, 'Wojownik', 5, 3), u(21, 2, 'Wojownik', 4, 3)] },
  { ...base, marched: true, name: 'cel-w-miescie-z-murem', terrain: { '4,3': 'wzgorza' }, cities: [city({ built: ['mury', 'baszta'] })], units: [u(11, 1, 'Wojownik', 5, 3), u(12, 1, 'Wojownik', 5, 3), u(21, 2, 'Wojownik', 4, 3)] },
  { ...base, name: 'przychodzacy-pole', route: 'incoming', difficulty: 'hard', unitId: 21, targetId: 11, units: [u(21, 2, 'Wojownik', 4, 3), u(22, 2, 'Łucznik', 4, 3), u(11, 1, 'Wojownik', 5, 3, { battlesSurvived: 2 })] },
  { ...base, name: 'przychodzacy-obrona-miasta', route: 'incoming', unitId: 21, targetId: 11, cities: [city({ owner: 1, name: 'Ateny', built: ['palisada'] })], units: [u(21, 2, 'Wojownik', 5, 3), u(22, 2, 'Włócznik', 5, 3), u(11, 1, 'Wojownik', 4, 3), u(12, 1, 'Łucznik', 4, 3)] },
  { ...storm, name: 'szturm-palisada', cities: [city()], units: [u(11, 1, 'Wojownik', 5, 3), u(12, 1, 'Wojownik', 5, 3), u(21, 2, 'Wojownik', 4, 3)] },
  { ...storm, name: 'szturm-mur-wzgorza-machiny', difficulty: 'hard', terrain: { '4,3': 'wzgorza' }, cities: [city({ built: ['mury', 'fort'], machines: ['taran', 'wieza'] })], units: [
    u(11, 1, 'Wojownik', 5, 3, { battlesSurvived: 3 }), u(12, 1, 'Łucznik', 4, 4), u(21, 2, 'Włócznik', 4, 3, { battlesSurvived: 1 })] },
  { ...storm, name: 'szturm-milicja', cities: [city({ built: ['palisada', 'garnizon'], population: 5 })], units: [u(11, 1, 'Wojownik', 5, 3), u(12, 1, 'Wojownik', 5, 3)] },
  { ...storm, name: 'szturm-garnizon-i-milicja', cities: [city({ built: ['palisada', 'garnizon'] })], units: [u(11, 1, 'Wojownik', 5, 3), u(21, 2, 'Łucznik', 4, 3)] },
  { ...storm, name: 'szturm-z-sojusznikiem-obroncy', difficulty: 'hard', wars: [[1, 2], [1, 3]], alliances: [[2, 3]], cities: [city()], units: [
    u(11, 1, 'Wojownik', 5, 3), u(31, 3, 'Włócznik', 3, 3, { battlesSurvived: 1 }), u(21, 2, 'Wojownik', 4, 3)] },
];

// Stan, którego port nie zna (luka `ufortyfikowanie`): wartość weba do testu reguły na wstrzykniętej fladze.
const GAP_SCENARIOS = [
  { ...base, name: 'ufortyfikowany-obronca', units: [
    u(11, 1, 'Wojownik', 5, 3), u(12, 1, 'Wojownik', 5, 3), u(21, 2, 'Wojownik', 4, 3, { ufortyfikowanyWPolu: true }), u(22, 2, 'Wojownik', 4, 3)] },
];

const chances = [];
for (const [a, d] of [[0, 0], [0, 5], [5, 0], [-1, 3], [10, 10], [10, 5], [5, 10], [1, 199], [199, 1], [33.3, 66.6], [48.5, 51.5], [0.1, 1000]]) {
  chances.push({ mAtk: a, mDef: d, pct: game('auto-battle-power').autoBattleWinPct(a, d) });
}
const vectors = { pin: PIN, chances, scenarios: SCENARIOS.map(s => ({ input: s, ...run(s) })), gapScenarios: GAP_SCENARIOS.map(s => ({ input: s, ...run(s) })) };
const out = path.join(here, 'pre_battle_vectors.json');
const textOut = `${JSON.stringify(vectors, null, 1)}\n`;
if (process.argv.includes('--check')) {
  if (readFileSync(out, 'utf8') !== textOut) {
    console.error('pre_battle_vectors.json różni się od wyniku kodu weba');
    process.exit(1);
  }
  console.log(`zgodne: ${vectors.scenarios.length} scenariuszy, ${chances.length} szans`);
} else {
  writeFileSync(out, textOut);
  console.log(`zapisano: ${vectors.scenarios.length} scenariuszy, ${chances.length} szans`);
}

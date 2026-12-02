'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const posix = require('node:path').posix;
const ts = require(process.env.TYPESCRIPT_JS);

const pin = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const repo = process.argv[2];
const mutant = process.argv[3] === '--mutant-cs-menu';
const git = (args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
const paths = new Set(git(['ls-tree', '-r', '--name-only', pin, '--', 'gra']).trim().split('\n'));
const raw = new Map();
function read(path) {
  if (!raw.has(path)) {
    raw.set(path, git(['show', `${pin}:${path}`]));
  }
  return raw.get(path);
}
const js = (input, fileName) => ts.transpileModule(input, {
  fileName, compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
}).outputText;
const modules = new Map();
function load(path) {
  if (modules.has(path)) return modules.get(path).exports;
  const module = { exports: {} };
  modules.set(path, module);
  const input = read(path);
  if (path.endsWith('.json')) {
    module.exports = JSON.parse(input);
  } else {
    const requirePinned = (specifier) => {
      assert.ok(specifier.startsWith('.'), `external ${specifier} in ${path}`);
      const base = posix.join(posix.dirname(path), specifier);
      const target = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find(p => paths.has(p));
      assert.ok(target, `unresolved ${specifier} in ${path}`);
      return load(target);
    };
    new Function('module', 'exports', 'require', js(input, path))(module, module.exports, requirePinned);
  }
  return module.exports;
}

const main = 'gra/src/main.ts';
const tree = ts.createSourceFile(main, read(main), ts.ScriptTarget.Latest, true);
function unique(filter) {
  const hits = [];
  const visit = (node) => {
    if (filter(node)) hits.push(node);
    ts.forEachChild(node, visit);
  };
  visit(tree);
  assert.equal(hits.length, 1, 'unique declaration/call in pinned main.ts');
  return hits[0];
}
const fn = (name) => unique(n => ts.isFunctionDeclaration(n) && n.name?.text === name);
const call = (name) => unique(n => ts.isCallExpression(n) && n.expression.getText(tree) === name);
const text = (node) => node.getText(tree);
const line = (node) => tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1;

const apply = fn('applyMenuParams');
const menuStmts = apply.body.statements.filter(s => /^(const (diffMap|diff|csOverrideRaw)\b|_menu(Difficulty|CityStateDifficulty|CityStateDifficultyVsPlayer)\s*=)/.test(text(s)));
assert.equal(menuStmts.length, 6);
const effective = fn('effectiveGameDifficultyForOwner');
const effectiveText = text(effective);
assert.equal(effectiveText.split('_menuCityStateDifficulty,').length, 2);
const effectiveInProbe = mutant ? effectiveText.replace('_menuCityStateDifficulty,', '_menuDifficulty,') : effectiveText;
const binding = call('advanceCityEconomy');
assert.equal(binding.arguments.length, 27);
assert.equal(text(binding.arguments[3]), '_menuDifficulty');
const actualArg = text(binding.arguments[26]);
assert.equal(actualArg, '(oid: number) => effectiveGameDifficultyForOwner(oid)');
const armyBinding = call('setArmyFoodUpkeepResolver');
const restore = fn('restoreGameFromSave');
const restoreStmts = Array.from(restore.body.statements);
const membershipStart = restoreStmts.findIndex(s => text(s) === 'typCityCopyOwners.clear();');
assert.ok(membershipStart >= 0 && text(restoreStmts[membershipStart + 2]).startsWith('if (savedTypCityCopy?.length)'));
const loadParams = fn('newGameParamsForLoad');

const economy = load('gra/src/game/turn-economy.ts');
const upkeep = load('gra/src/game/economy-upkeep.ts');
const empireFood = load('gra/src/game/empire-food.ts');
const diff = load('gra/src/game/city-state-difficulty.ts');
const selector = load('gra/src/game/effective-difficulty-for-owner.ts');
const data = {
  econParams: load('gra/data/econ-params.json'),
  units: load('gra/data/units.json'),
  buildings: load('gra/data/buildings.json'),
  civs: [],
};
const dataDigest = createHash('sha256');
for (const [path, content] of [...raw.entries()].sort(([a], [b]) => a.localeCompare(b, 'en'))) {
  dataDigest.update(path).update('\0').update(content).update('\0');
}
console.log(JSON.stringify({ pin, node: process.version, typescript: ts.version, sourceFiles: raw.size, sourceDigest: dataDigest.digest('hex'), lines: [line(apply), line(effective), line(binding), line(binding.arguments[26]), line(armyBinding), line(loadParams), line(restoreStmts[membershipStart])], mutant }));

const menuAndWiring = new Function(
  'params', 'typCityCopyOwners', 'effectiveGameDifficultyForOwnerPure', 'cityStateDifficultyFromGameDifficulty',
  'setArmyFoodUpkeepResolver', 'loadUpkeepParams', 'data',
  js(`
    let _menuDifficulty, _menuCityStateDifficulty, _menuCityStateDifficultyVsPlayer;
    ${menuStmts.map(text).join('\n')}
    ${effectiveInProbe}
    const _armyFoodUpkeepByLevel = new Map();
    ${text(armyBinding)};
    const args = (cities, map, units, builtByCity) => [cities, map, data, ${text(binding.arguments[3])},
      units, undefined, builtByCity, ...Array(19).fill(undefined), ${actualArg}];
    return { args, menu: _menuDifficulty, cs: _menuCityStateDifficulty, vsPlayer: _menuCityStateDifficultyVsPlayer };
  `, 'pinned-main-slice.ts'),
);
const restoreMembership = new Function('saved', 'cities', js(`
  const typCityCopyOwners = new Set();
  ${restoreStmts.slice(membershipStart, membershipStart + 3).map(text).join('\n')}
  return typCityCopyOwners;
`, 'pinned-save-membership.ts'));
const loadConfig = new Function('saved', js(`${text(loadParams)}\nreturn newGameParamsForLoad(saved);`, 'pinned-save-config.ts'));

const owners = [0, 2, 7];
const emptyMap = { width: 1, height: 1, hexes: {}, tiles: [], cols: 1, rows: 1 };
const units = (typeId, camping = false) => owners.map(ownerId => ({ ownerId, typeId, camping, onOwnTerritory: true }));
const money = (result) => owners.map(owner => result.upkeepByOwner.get(owner).utrzymanieJednostki);
const armyTable = upkeep.buildUnitFoodTable(data.units);
const typical = units('Wojownik');
const camp = units('Wojownik', true);
assert.equal(armyTable.Wojownik, 1);

const variants = [
  { name: 'menu-easy_cs-hard', params: { difficulty: 'Łatwy', advanced: { cityStateDifficultyOverride: 'hard' } }, levels: ['easy','easy','hard'], legacyGold: [4,4,8], campFood: [1.52,1.52,1.24] },
  { name: 'menu-hard_cs-normal', params: { difficulty: 'Trudny', advanced: { cityStateDifficultyOverride: 'normal' } }, levels: ['hard','hard','normal'], legacyGold: [8,8,4], campFood: [1.24,1.24,2] },
  { name: 'equal-normal', params: { difficulty: 'Normalny', advanced: { cityStateDifficultyOverride: 'normal' } }, levels: ['normal','normal','normal'], legacyGold: [4,4,4], campFood: [2,2,2] },
  { name: 'saved-legacy-no-override', params: { difficulty: 'Trudny' }, levels: ['hard','hard','easy'], legacyGold: [8,8,4], campFood: [1.24,1.24,1.52] },
];

for (const v of variants) {
  const legacy = v.name.startsWith('saved-legacy');
  const meta = { newGameParams: { civId: 'grecy', seed: 1, ...v.params } };
  if (!legacy) meta.typCityCopyOwners = [7];
  const saved = JSON.parse(JSON.stringify({ meta, seed: 10 }));
  const params = loadConfig(saved);
  assert.equal(params.seed, 10);
  const membership = restoreMembership(saved, [{ ownerId: 7, startCityState: legacy }]);
  assert.deepEqual([...membership], [7]);
  const context = menuAndWiring(params, membership, selector.effectiveGameDifficultyForOwnerPure,
    diff.cityStateDifficultyFromGameDifficulty, economy.setArmyFoodUpkeepResolver, upkeep.loadUpkeepParams, data);
  const tick = (roster, withoutResolver = false) => {
    const args = context.args([], emptyMap, roster, new Map());
    if (withoutResolver) args.pop();
    return economy.advanceCityEconomy(...args);
  };
  const levels = owners.map(context.args([], emptyMap, [], new Map()).at(-1));
  const fallbackUnits = units('__legacy_type_missing_from_catalog__');
  const legacyGold = money(tick(fallbackUnits));
  const noResolverGold = money(tick(fallbackUnits, true));
  const realGold = money(tick(typical));
  const armyTick = empireFood.advanceEmpireFood(tick(camp), camp, new Map(),
    upkeep.loadUpkeepParams(data.econParams, context.menu),
    empireFood.buildEmpireFoodParams(data.econParams, context.menu), armyTable);
  const campFood = owners.map(owner => armyTick.byOwner.get(owner).kosztArmii);
  console.log(JSON.stringify({ case: v.name, menu: context.menu, cs: context.cs, csVsPlayer: context.vsPlayer,
    owners, levels, legacyGold, noResolverGold, realGold, campFood }));
  assert.deepEqual(legacyGold, v.legacyGold, 'D6 real tick fallback unit upkeep by owner');
  assert.deepEqual(levels, v.levels);
  assert.deepEqual(noResolverGold, owners.map(() => v.legacyGold[0]));
  assert.deepEqual(realGold, [4,4,4]);
  assert.deepEqual(campFood, v.campFood, 'real catalog camping unit on production owner resolver');
}
economy.setArmyFoodUpkeepResolver(null);
assert.equal(loadConfig({}), null);
console.log('D6 PASS');

const runSelection = (save, cities) => {
  const serialized = JSON.parse(JSON.stringify(save));
  const membership = restoreMembership(serialized, cities);
  const context = menuAndWiring(loadConfig(serialized), membership, selector.effectiveGameDifficultyForOwnerPure,
    diff.cityStateDifficultyFromGameDifficulty, economy.setArmyFoodUpkeepResolver, upkeep.loadUpkeepParams, data);
  const ownerLevels = owners.map(context.args([], emptyMap, [], new Map()).at(-1));
  economy.setArmyFoodUpkeepResolver(null);
  return { menu: context.menu, cs: context.cs, csVsPlayer: context.vsPlayer, membership: [...membership], ownerLevels };
};
const unknownOverrideEmptyList = runSelection({
  seed: 10,
  meta: { newGameParams: { civId: 'grecy', difficulty: 'hard',
    advanced: { cityStateDifficultyOverride: 'outside-catalogue' } }, typCityCopyOwners: [] },
}, [{ ownerId: 7, startCityState: true }, { ownerId: 2, startCityState: false }]);
assert.deepEqual(unknownOverrideEmptyList,
  { menu: 'hard', cs: 'easy', csVsPlayer: 'hard', membership: [7], ownerLevels: ['hard', 'hard', 'easy'] });
const explicitOwnerSetWins = runSelection({
  seed: 10,
  meta: { newGameParams: { civId: 'grecy', difficulty: 'hard' }, typCityCopyOwners: [2] },
}, [{ ownerId: 7, startCityState: true }]);
assert.deepEqual(explicitOwnerSetWins,
  { menu: 'hard', cs: 'easy', csVsPlayer: 'hard', membership: [2], ownerLevels: ['hard', 'easy', 'hard'] });
console.log(JSON.stringify({ unknownOverrideEmptyList, explicitOwnerSetWins }));

const allDifficulties = ['easy', 'normal', 'hard'];
const upkeepParams = allDifficulties.map(level => upkeep.loadUpkeepParams(data.econParams, level));
const resourceRatios = allDifficulties.map(level => upkeep.readBuildingResourceUpkeepRatio(data.econParams, level));
const unitCatalog = upkeep.buildUnitUpkeepTable(data.units);
const moneyVaryingUnits = data.units.filter(row => {
  assert.ok(Object.hasOwn(unitCatalog, row.Jednostka), 'real catalog type has price');
  const costs = upkeepParams.map(p => upkeep.unitUpkeep({typeId: row.Jednostka, category: ''}, unitCatalog, p.jednostkaUtrzymanieStd));
  return new Set(costs).size > 1;
});
const moneyVaryingBuildings = data.buildings.filter(row => {
  assert.ok(Number.isFinite(row.utrzymanie), 'real catalog building has price');
  return [1, 2].some(level => new Set(upkeepParams.map(p => upkeep.buildingUpkeep(row, level, p.budynekUtrzymanieFlat))).size > 1);
});
assert.deepEqual(resourceRatios, [1, 1, 1]);
assert.deepEqual(moneyVaryingUnits, []);
assert.deepEqual(moneyVaryingBuildings, []);
console.log(JSON.stringify({ unitCatalog: data.units.length, buildingCatalog: data.buildings.length,
  moneyVaryingUnits: moneyVaryingUnits.length, moneyVaryingBuildings: moneyVaryingBuildings.length,
  buildingFallback: upkeepParams.map(p => p.budynekUtrzymanieFlat), unitFallback: upkeepParams.map(p => p.jednostkaUtrzymanieStd), resourceRatios }));
console.log('D6 EVAL EXTRA PASS');

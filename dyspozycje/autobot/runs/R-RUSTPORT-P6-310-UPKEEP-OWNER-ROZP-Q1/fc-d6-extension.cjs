'use strict';

const { readFileSync } = require('node:fs');

// argv[2] is the Git checkout and argv[3] is the exact published Operator probe.
// The extension reuses its pinned module loader and executes additional call paths.
const probe = readFileSync(process.argv[3], 'utf8');
const extension = String.raw`
const defaults = load('gra/src/map/newGameMapDefaults.ts');
const human = load('gra/src/game/human-owners.ts');
const legacyLoader = new Function('saved', '_gameSeed', 'defaults', 'human', js([
  'const { bundledMapQualityPreset, defaultMiastaPanstwaFromMapLabel, qualityTierToLabel, defaultCivTypesFromMapLabel, DEFAULT_WORLD_DENSITY, defaultLandFractionPercentForTyp } = defaults;',
  'const { HUMAN_OWNER_PRIMARY } = human;',
  text(fn('mapQualityTierFromSave')),
  text(loadParams),
  'return newGameParamsForLoad(saved);',
].join('\n'), 'fc-pinned-legacy-load.ts'));

const saved = JSON.parse(JSON.stringify({
  seed: 12,
  meta: { typCityCopyOwners: [] },
  gracze: [[0, { era: 2 }]],
}));
const defaultsForSave = legacyLoader(saved, 99, defaults, human);
assert.equal(defaultsForSave.difficulty, 'Normalny');
assert.equal(defaultsForSave.seed, 12);
assert.equal(defaultsForSave.epochId, 'braz');
assert.equal(defaultsForSave.advanced, undefined);
assert.equal(legacyLoader({}, 99, defaults, human), null);
const storedWithNoSeed = legacyLoader({ meta: { newGameParams: { civId: 'grecy', difficulty: 'Trudny' } } }, 99, defaults, human);
assert.equal(storedWithNoSeed.seed, 99);
assert.equal(storedWithNoSeed.difficulty, 'Trudny');

const membership = restoreMembership(saved, [{ ownerId: 7, startCityState: true }]);
assert.deepEqual([...membership], [7]);
const contextFor = (params) => menuAndWiring(params, membership, selector.effectiveGameDifficultyForOwnerPure,
  diff.cityStateDifficultyFromGameDifficulty, economy.setArmyFoodUpkeepResolver, upkeep.loadUpkeepParams, data);
const restored = contextFor(defaultsForSave);
assert.deepEqual(owners.map(restored.args([], emptyMap, [], new Map()).at(-1)), ['normal', 'normal', 'normal']);
console.log(JSON.stringify({ case: 'legacy with seed and no newGameParams',
  seed: defaultsForSave.seed, era: defaultsForSave.epochId, membership: [...membership],
  menu: restored.menu, cs: restored.cs, csVsPlayer: restored.vsPlayer,
  seedFallbackOnStoredParams: storedWithNoSeed.seed, missingEverything: 'null' }));

const active = contextFor({ difficulty: 'Łatwy', advanced: { cityStateDifficultyOverride: 'hard' } });
const actualTick = economy.advanceCityEconomy(...active.args([], emptyMap, camp, new Map()));
const menuUpkeep = upkeep.loadUpkeepParams(data.econParams, active.menu);
const params = empireFood.buildEmpireFoodParams(data.econParams, active.menu);
const foodViaDirectCall = () => owners.map(owner => economy.militaryFoodConsumptionWithSpichlerz(camp, owner, menuUpkeep, armyTable));
const foodViaFinalTick = () => {
  const result = empireFood.advanceEmpireFood(actualTick, camp, new Map(), menuUpkeep, params, armyTable);
  return owners.map(owner => result.byOwner.get(owner).kosztArmii);
};
const fromResolver = foodViaDirectCall();
assert.deepEqual(fromResolver, [1.52, 1.52, 1.24]);
assert.deepEqual(foodViaFinalTick(), fromResolver);
economy.setArmyFoodUpkeepResolver(null);
const menuFallback = foodViaDirectCall();
assert.deepEqual(menuFallback, [1.52, 1.52, 1.52]);
assert.deepEqual(foodViaFinalTick(), menuFallback);
console.log(JSON.stringify({ case: 'catalog Wojownik food, direct helper and final empire tick', fromResolver, menuFallback }));
console.log('D6 FINAL CONTROL EXTENSION PASS');
`;

new Function('require', 'process', `${probe}\n${extension}`)(require, process);

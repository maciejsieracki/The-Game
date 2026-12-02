const visibleMemo = variable('visibleDiskMemo');
const ownVisible = new Function(
  'cities', 'units', 'fortNodes', 'ME', 'fortSightSources', 'map', 'citySightRadius', 'computeVisibleAt',
  js([text(visibleMemo.parent.parent), text(fn('visibleDiskKeys')), text(fn('ownPlayerVisibleHexes')),
    'return ownPlayerVisibleHexes();'].join('\n'), 'pin-visibility.ts'),
);
const visibility = game('visibility');
const nearby = game('okolica');
const territory = load('gra/src/map/territory.ts');
const fogMap = structuredClone(map);
fogMap.szerokoscQ = 10;
for (let q = 7; q < 10; q++) {
  for (let r = 0; r < 7; r++) fogMap.hexes[q + ',' + r] = { q, r, terenBazowy: 'rownina', nakladka: 'brak', ulepszenie: 'brak' };
}
function inspect(entry) {
  const visible = ownVisible([entry], [], [], () => 0, () => [], fogMap,
    nearby.citySightRadius, visibility.computeVisibleAt);
  return { stored: entry.kultura, alias: entry.kulturaSkumulowana, rings: runPanel(entry, cp, culture.cityBorderRadius).borderRadius,
    innerHex: visible.has('8,3'), boundaryHex: visible.has('9,3'),
    ownsBoundaryHex: territory.isInTerritory(9, 3, [{ q: entry.q, r: entry.r, pop: entry.population, level: 1 }]) };
}
const calmCity = Object.assign(found(), { kultura: cp.progZasieg1 - 1, kulturaSkumulowana: 999 });
const unrestCity = structuredClone(calmCity);
accrue(calmCity, calm);
accrue(unrestCity, unrest);
const exact = inspect(calmCity);
const below = inspect(unrestCity);
const resumed = inspect(afterLoad);
assert.deepEqual(exact, { stored: 100, alias: 999, rings: 1, innerHex: true, boundaryHex: true, ownsBoundaryHex: false });
assert.deepEqual(below, { stored: 99.9, alias: 999, rings: 0, innerHex: true, boundaryHex: false, ownsBoundaryHex: false });
assert.equal(resumed.boundaryHex, !mutant);
assert.equal(resumed.ownsBoundaryHex, false);
log('evaluator-fog-edge', { lines: [line(visibleMemo), line(fn('ownPlayerVisibleHexes'))], exact, below, resumed });

function afterLegacyFirstGrowth(fed, carry) {
  const entry = Object.assign(structuredClone(legacyRestored), { poziomRacji: 4, wzrostUlamkowy: carry,
    turyBezDoplaty: 0, rationMigratedV114: true });
  const before = entry.population;
  const income = fed ? 10 : 0;
  const cost = before * 2;
  const econ = { perCity: [{
    cityId: entry.id, ownerId: 0, oblegany: false, zywnoscBrutto: income, kosztRacji: cost, bilansLokalny: income - cost,
    zdrowie: 0, ludnoscPrzed: before, ludnoscPo: before,
  }], growth: 0, starved: 0 };
  const efResult = food.advanceEmpireFood(econ, [], new Map([[0, food.freshEmpireFoodState()]]), upkeepParams, foodParams);
  assert.equal(efResult.byOwner.get(0).fedByCityId.get(entry.id), fed);
  population.applyPostCentralPopulationGrowth({ cities: [entry], econ, efResult, map, territoryNodes: [],
    econParams, rationParams, builtByCity: new Map([[entry.id, []]]) });
  return { before, after: entry.population, fed, carryBefore: carry, carryAfter: entry.wzrostUlamkowy };
}
const legacyGrowth = afterLegacyFirstGrowth(true, 0.99);
const legacyHunger = afterLegacyFirstGrowth(false, 0);
assert.equal(legacyGrowth.after, 4.5);
assert.equal(legacyHunger.after, 2.5);
log('evaluator-legacy-edge', { legacyGrowth, legacyHunger });

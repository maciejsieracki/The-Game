'use strict';
/**
 * population-growth-v85-test.cjs — PYTANIE-85 P85-B1 (Q1, Q2, Q6, Q7)
 * Run: node tools/population-growth-v85-test.cjs
 */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA_ROOT = path.resolve(__dirname, '..');
const ENTRY = path.resolve(__dirname, '.population-growth-v85-entry.ts');
const BUNDLE = path.resolve(__dirname, '.population-growth-v85-bundle.cjs');

fs.writeFileSync(ENTRY, `
export {
  applyPostCentralPopulationGrowth,
  applyFractionalGrowthV85,
  applyHungerPenaltyV85,
  buildRationParams,
  computeGrowthPercentV85,
  getCityRationLevel,
  growthGainPerTurnSlots,
  turnsUntilNextCitizen,
  rationFoodCostPerPop,
  rationGrowthPercent,
  clampPoziomRacji,
  WYZYWIENIE_GROWTH_PCT,
  migrateLegacyRationLevel,
} from '../src/game/population-growth-v85';
export { applyPopulationGrowthPace } from '../src/game/population-growth-tempo';
export {
  advanceEmpireFood,
  buildEmpireFoodParams,
  freshEmpireFoodState,
} from '../src/game/empire-food';
`, 'utf8');

esbuild.buildSync({
  entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs',
  target: 'node18', outfile: BUNDLE, absWorkingDir: GRA_ROOT, logLevel: 'silent',
});

const M = require(BUNDLE);
let passed = 0;
let failed = 0;
function ok(cond, label) {
  if (cond) { passed++; } else { failed++; console.error('FAIL:', label); }
}

const rationParams = M.buildRationParams({
  ekonomia_miasta: {
    racje_zywnosc_1: { normal: 1 },
    racje_zywnosc_2: { normal: 2 },
    racje_zywnosc_3: { normal: 3 },
    racje_wzrost_proc_1: { normal: 3 },
    racje_wzrost_proc_2: { normal: 5 },
    racje_wzrost_proc_3: { normal: 7 },
  },
});
const efParams = M.buildEmpireFoodParams({
  ekonomia_miasta: {
    magazyn_centralny_baza_zywnosc: { normal: 500 },
    magazyn_centralny_bonus_zywnosc_na_budynek: { normal: 100 },
  },
});
const econParams = { akweduktProgLudnosci: 4, spichlerzProgLudnosci: 8, akweduktMaxLudnosci: 12 };
const upkeep = { jednostkaUtrzymanieStd: 1, zywnoscJednostkaRuch: 1, zywnoscJednostkaOboz: 0.5 };

// --- Q1: nie nakarmione → wzrost 0 ---
{
  const city = {
    id: 'c1', ownerId: 0, q: 0, r: 0, name: 'Test', population: 5,
    poziomRacji: 4, wzrostUlamkowy: 0, turyBezDoplaty: 0, rationMigratedV114: true,
  };

// V85 owner-selected pace is applied after difficulty/civilization modifiers,
// equally to human and AI cities, and only after food has been resolved.
for (const difficulty of ['easy', 'normal', 'hard']) {
  for (const pace of ['wolny', 'normalny', 'wysoki']) {
    const human = {
      id: `human-${difficulty}-${pace}`, ownerId: 0, q: 0, r: 0, name: 'Human', population: 2,
      poziomRacji: 6, wzrostUlamkowy: 0, turyBezDoplaty: 0, rationMigratedV114: true,
    };
    const ai = {
      id: `ai-${difficulty}-${pace}`, ownerId: 1, q: 1, r: 0, name: 'AI', population: 2,
      poziomRacji: 6, wzrostUlamkowy: 0, turyBezDoplaty: 0, rationMigratedV114: true,
    };
    const cities = [human, ai];
    const perCityRows = cities.map(city => ({ cityId: city.id }));
    const econ = {
      perCity: cities.map(city => ({
        cityId: city.id, ownerId: city.ownerId, oblegany: false, zdrowie: 0,
        ludnoscPrzed: city.population, ludnoscPo: city.population,
      })),
      growth: 0,
      starved: 0,
    };
    const efResult = {
      perOwner: [{
        perCityRows,
        fedByCityId: new Map(cities.map(city => [city.id, true])),
      }],
    };
    const baseFor = city => M.computeGrowthPercentV85({
      population: city.population,
      poziomRacji: city.poziomRacji,
      zdrowie: 0,
      szczescieNetto: 0,
      wealthPoziom: 1,
      spichlerzState: {},
      civKey: null,
      ownerEra: 1,
      isHumanOwner: city.ownerId === 0,
      difficulty,
      rationParams,
    });
    M.applyPostCentralPopulationGrowth({
      cities, econ, efResult, map: { hexes: {} }, territoryNodes: [], econParams, rationParams,
      difficulty, humanOwnerIds: [0], growthPace: pace,
      builtByCity: new Map(cities.map(city => [city.id, []])),
    });
    for (const [index, city] of cities.entries()) {
      const base = baseFor(city).total;
      const expected = M.applyPopulationGrowthPace(base, pace);
      ok(Math.abs(perCityRows[index].wzrostProcent - expected) < 1e-9,
        `${difficulty}/${pace}/${city.ownerId === 0 ? 'human' : 'AI'}: active growth rate uses selected pace after difficulty`);
      ok(Math.abs(city.wzrostUlamkowy - (city.population * expected / 100)) < 1e-9,
        `${difficulty}/${pace}/${city.ownerId === 0 ? 'human' : 'AI'}: fed fractional growth uses paced rate`);
    }
  }
}
  const econ = {
    perCity: [{
      cityId: 'c1', ownerId: 0, oblegany: false,
      zywnoscBrutto: 0, kosztRacji: 10, bilansLokalny: -10,
      zdrowie: 0, ludnoscPrzed: 5, ludnoscPo: 5,
    }],
    growth: 0,
    starved: 0,
  };
  const states = new Map([[0, M.freshEmpireFoodState()]]);
  const ef = M.advanceEmpireFood(econ, [], states, upkeep, efParams);
  const popBefore = city.population;
  const fracBefore = city.wzrostUlamkowy;
  M.applyPostCentralPopulationGrowth({
    cities: [city],
    econ,
    efResult: ef,
    map: { hexes: {} },
    territoryNodes: [],
    econParams,
    rationParams,
    builtByCity: new Map([['c1', []]]),
  });
  ok(city.population === popBefore - 1, 'Q1/Q7: unfed → hunger -1 pop');
  ok(city.wzrostUlamkowy === fracBefore, 'Q1: unfed → no fractional growth');
  ok(!ef.byOwner.get(0).fedByCityId.get('c1'), 'Q1: city not fed');
}

// --- Q7: 1 tura bez dopłaty → −1 pop (explicit) ---
{
  const hunger = M.applyHungerPenaltyV85(4, false, 0);
  ok(hunger.ubytek && hunger.nowaLudnosc === 3, 'Q7: hunger penalty -1 pop');
}

// --- Q2: surplus do centrali przed wojskiem ---
{
  const states = new Map([[0, { zapasyPanstwa: 0, turyUjemnychZapasow: 0 }]]);
  const econ = {
    perCity: [{
      cityId: 'c1', ownerId: 0, oblegany: false,
      zywnoscBrutto: 20, kosztRacji: 4, bilansLokalny: 16,
      zywnoscNetto: 16,
    }],
  };
  const units = [{ ownerId: 0, typeId: 'woj', camping: false }];
  const ef = M.advanceEmpireFood(econ, units, states, upkeep, efParams);
  const t = ef.byOwner.get(0);
  ok(t.spichlerzStolicy === 16, 'Q2: surplus 16 in central before army');
  ok(t.wojsko === 4, 'Q2: army costs 4 after central pool (×2 R-STAWKI × ×2 FALA2)');
  ok(states.get(0).zapasyPanstwa === 12, 'Q2: central ends at 12 (16-4 army)');
}

// --- Q6: cap 500 + magazyn +100 ---
{
  const states = new Map([[0, { zapasyPanstwa: 450, turyUjemnychZapasow: 0 }]]);
  const econ = {
    perCity: [{
      cityId: 'c1', ownerId: 0, oblegany: false,
      zywnoscBrutto: 200, kosztRacji: 0, bilansLokalny: 200,
      zywnoscNetto: 200,
    }],
  };
  const builtByCity = new Map([['c1', ['magazyn']]]);
  const ef = M.advanceEmpireFood(econ, [], states, upkeep, efParams, {}, builtByCity);
  ok(ef.byOwner.get(0).maxCap === 600, 'Q6: cap 500 + 100 magazyn');
  ok(states.get(0).zapasyPanstwa === 600, 'Q6: clamped at 600 (450+200 overflow dropped)');
}

// --- fed city accumulates fractional growth ---
{
  const city = {
    id: 'c2', ownerId: 0, q: 0, r: 0, name: 'Fed', population: 3,
    poziomRacji: 4, wzrostUlamkowy: 0, turyBezDoplaty: 0, rationMigratedV114: true,
  };
  const econ = {
    perCity: [{
      cityId: 'c2', ownerId: 0, oblegany: false,
      zywnoscBrutto: 10, kosztRacji: 6, bilansLokalny: 4,
      zdrowie: 0, ludnoscPrzed: 3, ludnoscPo: 3,
    }],
    growth: 0,
    starved: 0,
  };
  const states = new Map([[0, M.freshEmpireFoodState()]]);
  const ef = M.advanceEmpireFood(econ, [], states, upkeep, efParams);
  M.applyPostCentralPopulationGrowth({
    cities: [city],
    econ,
    efResult: ef,
    map: { hexes: {} },
    territoryNodes: [],
    econParams,
    rationParams,
    builtByCity: new Map([['c2', []]]),
  });
  ok(city.wzrostUlamkowy > 0, 'fed: fractional growth accumulates (3 × 4.5% ≈ 0.135)');
  ok(city.population === 3, 'fed: no whole pop yet below 1.0 frac');
}

// --- R-SPICHLERZ-CAP-LUDNOSCI-ETAP (2026-08-09, ECHO A, runda 2 B1+B2) ---
// Drabinka: bez budynków cap=akweduktProgLudnosci(4 w tym harnessie); ze Spichlerzem
// (I LUB II) cap=spichlerzProgLudnosci(8); z Akweduktem cap=akweduktMaxLudnosci(12).
// Mutant do złapania: derywacja maSpichlerz sprawdzająca WYŁĄCZNIE builtIds.includes
// ('spichlerz') (bez 'spichlerz_ii') — po ulepszeniu do Spichlerz II miasto traci cap 8
// i cofa się do cap=4, więc population:7→8 by się NIE wydarzyło.
{
  // c3: Spichlerz I, population 7 -> powinno urosnąć do 8 (cap=8, nie 4).
  const city = {
    id: 'c3', ownerId: 0, q: 0, r: 0, name: 'SpichlerzI', population: 7,
    poziomRacji: 4, wzrostUlamkowy: 0.7, turyBezDoplaty: 0, rationMigratedV114: true,
  };
  const econ = {
    perCity: [{
      cityId: 'c3', ownerId: 0, oblegany: false,
      zywnoscBrutto: 10, kosztRacji: 6, bilansLokalny: 4,
      zdrowie: 0, ludnoscPrzed: 7, ludnoscPo: 7,
    }],
    growth: 0,
    starved: 0,
  };
  const states = new Map([[0, M.freshEmpireFoodState()]]);
  const ef = M.advanceEmpireFood(econ, [], states, upkeep, efParams);
  M.applyPostCentralPopulationGrowth({
    cities: [city],
    econ,
    efResult: ef,
    map: { hexes: {} },
    territoryNodes: [],
    econParams,
    rationParams,
    builtByCity: new Map([['c3', ['spichlerz']]]),
  });
  ok(city.population === 8, 'Spichlerz I: pop 7 -> 8 (cap ze Spichlerzem, nie 4)');
}

{
  // c4: WYŁĄCZNIE Spichlerz II w builtIds (bez 'spichlerz', jak po realnym ulepszeniu w
  // production.ts/applyCompletedBuildingIds) — population 7 -> powinno urosnąć do 8 tak
  // samo jak z Spichlerzem I. Mutant `builtIds.includes('spichlerz')` (bez 'spichlerz_ii')
  // NIE łapie tego przypadku: cap wróciłby do 4, pop zostałoby 7.
  const city = {
    id: 'c4', ownerId: 0, q: 0, r: 0, name: 'SpichlerzII', population: 7,
    poziomRacji: 4, wzrostUlamkowy: 0.7, turyBezDoplaty: 0, rationMigratedV114: true,
  };
  const econ = {
    perCity: [{
      cityId: 'c4', ownerId: 0, oblegany: false,
      zywnoscBrutto: 10, kosztRacji: 6, bilansLokalny: 4,
      zdrowie: 0, ludnoscPrzed: 7, ludnoscPo: 7,
    }],
    growth: 0,
    starved: 0,
  };
  const states = new Map([[0, M.freshEmpireFoodState()]]);
  const ef = M.advanceEmpireFood(econ, [], states, upkeep, efParams);
  M.applyPostCentralPopulationGrowth({
    cities: [city],
    econ,
    efResult: ef,
    map: { hexes: {} },
    territoryNodes: [],
    econParams,
    rationParams,
    builtByCity: new Map([['c4', ['spichlerz_ii']]]),
  });
  ok(city.population === 8, 'Spichlerz II (bez "spichlerz" w builtIds): pop 7 -> 8 (B1 regresja)');
}

{
  // c5: Spichlerz I, population JUŻ na cap=8 -> wzrost zablokowany (cap realnie capuje,
  // nie tylko podnosi -- łapie mutanta usuwający sprawdzenie górnej granicy).
  const city = {
    id: 'c5', ownerId: 0, q: 0, r: 0, name: 'AtSpichlerzCap', population: 8,
    poziomRacji: 4, wzrostUlamkowy: 0.99, turyBezDoplaty: 0, rationMigratedV114: true,
  };
  const econ = {
    perCity: [{
      cityId: 'c5', ownerId: 0, oblegany: false,
      zywnoscBrutto: 10, kosztRacji: 6, bilansLokalny: 4,
      zdrowie: 0, ludnoscPrzed: 8, ludnoscPo: 8,
    }],
    growth: 0,
    starved: 0,
  };
  const states = new Map([[0, M.freshEmpireFoodState()]]);
  const ef = M.advanceEmpireFood(econ, [], states, upkeep, efParams);
  M.applyPostCentralPopulationGrowth({
    cities: [city],
    econ,
    efResult: ef,
    map: { hexes: {} },
    territoryNodes: [],
    econParams,
    rationParams,
    builtByCity: new Map([['c5', ['spichlerz']]]),
  });
  ok(city.population === 8, 'Spichlerz I przy cap=8: brak dalszego wzrostu do 9');
}

// --- Wyżywienie: tabela wzrostu 2026-07-30 ---
{
  const table = [
    [0, -10], [0.5, -6], [1, -2], [1.5, 0], [2, 1.5], [2.5, 3],
    [3, 3.5], [3.5, 4], [4, 4.5], [4.5, 5], [5, 5.5], [5.5, 6], [6, 7],
  ];
  for (const [level, pct] of table) {
    ok(M.rationGrowthPercent(level, rationParams) === pct, `Wyżywienie ${level} → ${pct}%`);
    ok(M.rationFoodCostPerPop(level, rationParams) === level * 2, `koszt żywności ${level} = ${level * 2} (×2 R-STAWKI)`);
  }
  ok(M.migrateLegacyRationLevel(1) === 2, 'migracja stara racja 1 → Wyżywienie 2');
  ok(M.migrateLegacyRationLevel(2) === 4, 'migracja stara racja 2 → Wyżywienie 4');
  ok(M.migrateLegacyRationLevel(3) === 6, 'migracja stara racja 3 → Wyżywienie 6');
}

{
  ok(M.growthGainPerTurnSlots(1, 13, true, false) === 0.13, 'gainPerTurn: 1 pop × 13% = 0.13');
  ok(M.growthGainPerTurnSlots(1, 13, false, false) === 0, 'gainPerTurn: unfed → 0');
  ok(M.growthGainPerTurnSlots(1, 13, true, true) === 0, 'gainPerTurn: at cap → 0');
  ok(M.turnsUntilNextCitizen(0.26, 0.13) === 6, 'ETA: ceil((1-0.26)/0.13) = 6');
  ok(M.turnsUntilNextCitizen(0.9, 0.13) === 1, 'ETA: ceil((1-0.9)/0.13) = 1');
  ok(M.turnsUntilNextCitizen(1.0, 0.13) === 0, 'ETA: frac >= 1 → 0 turns');
  ok(M.turnsUntilNextCitizen(0.5, 0) === null, 'ETA: zero gain → null');
}

console.log(`population-growth-v85-test: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);

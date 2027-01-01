// Oracle of R-CLAUDE-D6-TURA-EKONOMIA-20261231 (D6-104, K2), web pin 07d2fbd72.
// Runs the real web economy functions of the end of turn on the inputs written by the Rust test
// `dump_ekonomia_inputs` and stores the values after every turn. `main.ts` cannot be imported (it owns the DOM), so
// the order of the calls below follows `runWorldEndTurn` with the line numbers of the pin; every number comes from
// the web functions. The web sources come from `git archive` of the pin into a work directory outside the
// repository (no build and no dev server in gra/).
//
// Usage: node gen-ekonomia.mjs <REPO_ROOT> <WORK_DIR> <ESBUILD_MAIN_JS> <NODE_MODULES>
// Reads ekonomia-inputs.json and writes ekonomia-expected.json next to this file.
//
// D6-105: the scenarios `podzial-*` change the split of Handel through the save (`podzial` in the inputs): the empire
// split, and the local split of the city with the override on and off. The other scenarios keep the web default.
//
// Gaps of the session, left empty here as in the port (report of D6-104): city order multipliers, manual Work tax,
// trade routes, religion, wonders, administrators, manpower healing, army starvation losses.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [repoRoot, workDir, esbuildMain, nodeModules] = process.argv.slice(2);
if (!repoRoot || !workDir || !esbuildMain || !nodeModules) {
  throw new Error('usage: <REPO_ROOT> <WORK_DIR> <ESBUILD_MAIN_JS> <NODE_MODULES>');
}
const here = dirname(fileURLToPath(import.meta.url));
const PIN = execFileSync('git', ['-C', repoRoot, 'rev-parse', '07d2fbd72'], { encoding: 'utf8' }).trim();
rmSync(workDir, { recursive: true, force: true });
mkdirSync(workDir, { recursive: true });
execFileSync('git', ['-C', repoRoot, 'archive', '-o', join(workDir, 'pin.tar'), PIN, 'gra/src', 'gra/data']);
execFileSync('tar', ['-xf', join(workDir, 'pin.tar'), '-C', workDir]);
const esbuild = await import(pathToFileURL(esbuildMain).href);
const built = await esbuild.build({
  stdin: {
    contents: [
      "export { advanceCityEconomy, previewCityEconomy, sumEconomyForPlayerCities, refreshEconomyFoodTotals, recomputeCityFoodBalancesInEcon, militaryFoodConsumptionWithSpichlerz, spichlerzSolArmyBonusActive, buildEconParams } from './turn-economy';",
      "export { advanceEmpireFood, freshEmpireFoodState, buildEmpireFoodParams, autoBalanceRationsToSolvency, autoRaiseRationsForGrowth, maxSafePoziomRacjiForCity, isCityAutoWyzywienieEnabled } from './empire-food';",
      "export { applyPostCentralPopulationGrowth, resolvePopulationMatrixForCiv, getCityRationLevel, ensureCityRationDefaults } from './population-growth-v85';",
      "export { cityPopulationCap, resolvePopulationCapMatrixDelta } from './economy';",
      "export { loadUpkeepParams, buildUnitFoodTable } from './economy-upkeep';",
      "export { cityHasSpichlerzBuilding } from './building-resource-gate';",
      "export { advanceProduction, pracaImperialPoolGain, applyCompletedBuildingIds } from './production';",
      "export { deductBuildingStockCostAcrossCities } from './building-stock-cost';",
      "export { territoryOwnerAt } from '../map/territory';",
      "export { civMatrixParam } from './civ-matrix';",
      "export { civManpowerMatrixMults } from './manpower';",
      "export { computeLostToNearerSiblingByCity } from './okolica';",
      "export { foundCityAt } from './cities';",
      "export { freshOwnerDefaultPodzialHandlu } from './empire-handel-split';",
      "export { freshOwnerDefaultPodzialPracy } from './empire-city-defaults';",
      "export { loadGameData } from '../data/loader';",
    ].join('\n'),
    resolveDir: join(workDir, 'gra/src/game'), loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', loader: { '.json': 'json', '.png': 'dataurl' }, nodePaths: [nodeModules],
});
const bundleFile = join(workDir, 'web-bundle.mjs');
writeFileSync(bundleFile, built.outputFiles[0].text);
const web = await import(pathToFileURL(bundleFile).href);
const data = web.loadGameData();

// Web terrain of the port's playable tiles, as `render_frame::terrain_labels` maps them.
const TERRAIN = {
  Grassland: 'laka', Plains: 'rownina', Hills: 'wzgorza', Mountains: 'gory', // i18n-allow: web terrain keys
  Desert: 'pustynia', Polar: 'polarny', ShallowWater: 'plytkie_morze', Water: 'morze', // i18n-allow: web terrain keys
};
const DIFFICULTY = { 'Łatwy': 'easy', Normalny: 'normal', Trudny: 'hard' };
// The port's start unit kind is the web unit "Wojownik".
const UNIT_TYPE = { Warrior: 'Wojownik' };
const OWNER = 0; // the web human seat

function webMap(s) {
  const hexes = {};
  for (const [q, r, terrain, forest] of s.tiles) {
    const terenBazowy = TERRAIN[terrain];
    const nakladka = forest ? 'las' : 'brak';
    hexes[`${q},${r}`] = { coords: { q, r }, terenBazowy, nakladka, rzeka: { obecna: false } };
  }
  for (const [q, r, river, deposit] of s.features) {
    const hex = hexes[`${q},${r}`];
    if (!hex) continue;
    hex.rzeka = { obecna: river };
    if (deposit !== null) hex.zloze = deposit;
  }
  for (const [q, r, one, many] of s.improvements) {
    const hex = hexes[`${q},${r}`];
    if (!hex) continue;
    if (one !== null) hex.ulepszenie = one;
    if (many !== null) hex.ulepszenia = many;
  }
  return { szerokoscQ: 1000, wysokoscR: 1000, hexes, seed: 1, rzeki: [], riverPaths: [] };
}

// Turns on which the live safe-ration step lowered a level, printed for the report.
const liveClamps = [];

function runScenario(name, s) {
  const difficulty = DIFFICULTY[s.difficulty];
  if (!difficulty) throw new Error(`${name}: unknown difficulty ${s.difficulty}`);
  const map = webMap(s);
  const city = web.foundCityAt(s.city.q, s.city.r, OWNER, [], map, 'city-1');
  if (!city) throw new Error(`${name}: the web refuses to found the city`);
  city.id = '1';
  // D6-105: the split of Handel from the save of the session (`podzial`): owner default `ownerDefault['1']` (the port's
  // human seat 1 is the web seat 0) and the local split of the city `city[id]` (`override`, `podzial`).
  const cityPodzial = s.podzial?.city?.[city.id];
  if (cityPodzial) {
    city.podzialHandluOverride = cityPodzial.override;
    city.podzialHandlu = cityPodzial.podzial;
  }
  city.population = s.city.population;
  if (Object.keys(s.stock).length) city.surowce = { ...s.stock };
  const cities = [city];
  // Other cities only claim their centres and territory; all assertions read the human seat.
  const others = (s.neighbours ?? []).map((n, i) => {
    const other = web.foundCityAt(n.q, n.r, 100 + i, [], map, `other-${i}`);
    if (!other) throw new Error(`${name}: the web refuses a neighbour at ${n.q},${n.r}`);
    return other;
  });
  const cityBuilt = new Map([['1', []]]);
  let prod = {
    kolejka: s.queue.map((item) => ({ kind: item.kind, id: item.id, koszt: item.cost, nazwa: item.id })),
    postep: 0,
  };
  const units = s.units.map(([q, r, kind, typeId], i) => ({ id: `u${i}`, ownerId: OWNER, typeId: typeId ?? UNIT_TYPE[kind], q, r }));
  const civs = new Map([[OWNER, s.civ]]);
  const ownerSplit = s.podzial?.ownerDefault?.['1'];
  const handel = new Map([[OWNER, ownerSplit ? { ...ownerSplit } : web.freshOwnerDefaultPodzialHandlu()]]);
  const pracy = new Map([[OWNER, web.freshOwnerDefaultPodzialPracy()]]);
  const unitFoodTbl = web.buildUnitFoodTable(data.units);
  const foodStates = new Map();
  let treasury = s.treasury;
  let workPool = 0;
  const rows = [];
  for (const techList of s.techsByTurn) {
    const techs = new Set(techList);
    const nodes = cities.map((c) => ({ q: c.q, r: c.r, pop: c.population, level: 1, ownerId: c.ownerId }));
    // main.ts:38233-38246
    const econUnits = units.map((u) => ({
      ownerId: u.ownerId, typeId: u.typeId, camping: false,
      onOwnTerritory: web.territoryOwnerAt(u.q, u.r, nodes) === u.ownerId, inGarnizon: false,
    }));
    // main.ts:38356-38394
    const econ = web.advanceCityEconomy(
      [...cities, ...others], map, data, difficulty, econUnits, new Map(), cityBuilt, 1, techs, civs, new Map(),
      () => 1, () => techs, 'wysoki', new Map(), new Map(), new Map(), new Map(),
      () => false, () => [], () => ({}), handel, undefined, pracy, new Map(), new Map(), () => difficulty,
    );
    // main.ts:38397-38567 (EmpireFood block)
    const upkeepParams = web.loadUpkeepParams(data.econParams, difficulty);
    const efParams = web.buildEmpireFoodParams(data.econParams, difficulty);
    const spichlerz = new Map(cities.map((c) => {
      const t = econ.perCity.find((x) => x.cityId === c.id);
      return [c.id, {
        ceramikaActive: t?.spichlerzCeramika ?? false, solActive: t?.spichlerzSol ?? false,
        maSpichlerzPop: t?.maSpichlerz ?? false, maSpichlerzIIPop: t?.maSpichlerzII ?? false,
      }];
    }));
    const econParamsCap = web.buildEconParams(data, difficulty);
    const popCap = new Map(cities.map((c) => {
      const ids = cityBuilt.get(c.id) ?? [];
      return [c.id, web.cityPopulationCap(ids.includes('akwedukt'), web.cityHasSpichlerzBuilding(ids), econParamsCap,
        web.resolvePopulationCapMatrixDelta(civs.get(c.ownerId) ?? null), ids.includes('spichlerz_ii'))];
    }));
    const food = foodStates.get(OWNER) ?? web.freshEmpireFoodState();
    const army = web.militaryFoodConsumptionWithSpichlerz(econUnits, OWNER, upkeepParams, unitFoodTbl);
    const common = {
      ownerId: OWNER, cities, econ, zapasyPrzed: food.zapasyPanstwa, rationParams: efParams.rationParams,
      spichlerzByCity: spichlerz, kosztArmii: army, popCapByCityId: popCap, onlyAutoManaged: true,
    };
    const balanced = web.autoBalanceRationsToSolvency({ ...common, requireFlowBalance: true });
    const raised = web.autoRaiseRationsForGrowth({ ...common, requireProductionSurplus: true });
    if (balanced.adjusted || raised.adjusted) web.refreshEconomyFoodTotals(econ);
    let clamped = false;
    for (const c of cities) {
      const safe = web.maxSafePoziomRacjiForCity({
        cityId: c.id, ownerId: OWNER, cities, econ, zapasyPrzed: (foodStates.get(OWNER) ?? web.freshEmpireFoodState()).zapasyPanstwa,
        rationParams: efParams.rationParams, spichlerzByCity: spichlerz, popCapByCityId: popCap,
      });
      if (web.getCityRationLevel(c) > safe) { c.poziomRacji = safe; clamped = true; }
    }
    if (clamped) {
      web.recomputeCityFoodBalancesInEcon(econ.perCity, cities, efParams.rationParams, spichlerz);
      web.refreshEconomyFoodTotals(econ);
    }
    // main.ts:38569
    const ef = web.advanceEmpireFood(econ, econUnits, foodStates, upkeepParams, efParams, unitFoodTbl, cityBuilt, () => 1);
    // main.ts:38897-38949 (banking of the human seat)
    const sum = web.sumEconomyForPlayerCities(econ, cities, OWNER);
    treasury += sum.pieniadz;
    const balance = econ.upkeepByOwner.get(OWNER);
    if (balance && balance.utrzymanieRazem > 0) treasury -= balance.utrzymanieRazem;
    const resUpkeep = econ.resourceUpkeepByOwner.get(OWNER);
    if (resUpkeep && Object.keys(resUpkeep).length > 0) web.deductBuildingStockCostAcrossCities(cities, OWNER, resUpkeep);
    // main.ts:39765-39800 (production loop; difficulty multiplier only for a major AI, :9536)
    const tick = econ.perCity.find((t) => t.cityId === city.id);
    const queueEmpty = prod.kolejka.length === 0;
    const gain = web.pracaImperialPoolGain({ doBudynkow: tick.doBudynkow, doPuli: tick.doPuli }, queueEmpty);
    if (gain > 0) workPool += gain;
    const adv = web.advanceProduction(prod, queueEmpty ? 0 : tick.doBudynkow, web.civMatrixParam(s.civ, 'prod_szybkosc_budynku_proc'));
    prod = adv.prod;
    if (adv.overflowToPool > 0) workPool += adv.overflowToPool;
    if (adv.completed) {
      if (adv.completed.kind !== 'budynek') throw new Error(`${name}: only buildings are queued`);
      cityBuilt.set(city.id, web.applyCompletedBuildingIds(cityBuilt.get(city.id), adv.completed.id, data.buildings));
    }
    // main.ts:39930-39955 (population growth; no order state in the session)
    const grown = new Set();
    web.applyPostCentralPopulationGrowth({
      onCityPopulationChanged: (id) => grown.add(id),
      cities, econ, efResult: ef, map, territoryNodes: nodes,
      excludeHexKeysByCity: web.computeLostToNearerSiblingByCity(cities, map),
      econParams: web.buildEconParams(data, difficulty), rationParams: efParams.rationParams, difficulty,
      ownerCivByOwnerId: civs,
      manpowerMaxMultByOwnerId: new Map([[OWNER, web.civManpowerMatrixMults(s.civ).maxMult]]),
      populationMatrixByOwnerId: new Map([[OWNER, web.resolvePopulationMatrixForCiv(s.civ)]]),
      spichlerzByCity: spichlerz, builtByCity: cityBuilt, ownerEraByOwner: new Map([[OWNER, 1]]),
    });
    // main.ts:39959-39961 -> applyLiveSafeRationForCity (:21803), getMaxSafePoziomRacjiForPlayerCity (:21612)
    for (const id of grown) {
      const c = cities.find((x) => x.id === id);
      if (!c || c.ownerId !== OWNER || !web.isCityAutoWyzywienieEnabled(c)) continue;
      web.ensureCityRationDefaults(c);
      const playerCities = cities.filter((x) => x.ownerId === OWNER && !x.oblegane);
      const nodesNow = [...cities, ...others].map((x) => ({ q: x.q, r: x.r, pop: x.population, level: 1, ownerId: x.ownerId }));
      const preview = web.previewCityEconomy(
        playerCities, map, data, difficulty, cityBuilt, 1, techs, civs, new Map(), () => 1, () => techs,
        new Map(), new Map(), nodesNow, new Map(), new Map(), () => false, () => [], () => ({}), handel, pracy,
      );
      const previewSpichlerz = new Map(preview.perCity.map((t) => [t.cityId, {
        ceramikaActive: t.spichlerzCeramika ?? false, solActive: t.spichlerzSol ?? false,
        maSpichlerzPop: t.maSpichlerz ?? false, maSpichlerzIIPop: t.maSpichlerzII ?? false,
      }]));
      const previewCap = new Map(playerCities.map((x) => {
        const ids = cityBuilt.get(x.id) ?? [];
        return [x.id, web.cityPopulationCap(ids.includes('akwedukt'), web.cityHasSpichlerzBuilding(ids),
          web.buildEconParams(data, difficulty), web.resolvePopulationCapMatrixDelta(civs.get(OWNER) ?? null),
          ids.includes('spichlerz_ii'))];
      }));
      const solCityIds = new Set(preview.perCity.filter((t) => t.spichlerzSol).map((t) => t.cityId));
      const armyUnits = units.map((u) => ({
        ownerId: u.ownerId, typeId: u.typeId, camping: false,
        onOwnTerritory: web.territoryOwnerAt(u.q, u.r, nodesNow) === u.ownerId, inGarnizon: false,
      }));
      const armyCost = web.militaryFoodConsumptionWithSpichlerz(armyUnits, OWNER, upkeepParams, unitFoodTbl, {
        solArmyOverride: solCityIds.size > 0 || web.spichlerzSolArmyBonusActive(OWNER), solCityIdsOverride: solCityIds,
      });
      const safe = web.maxSafePoziomRacjiForCity({
        cityId: c.id, ownerId: OWNER, cities, econ: preview,
        zapasyPrzed: foodStates.get(OWNER)?.zapasyPanstwa ?? 0, rationParams: efParams.rationParams,
        spichlerzByCity: previewSpichlerz, kosztArmii: armyCost, popCapByCityId: previewCap,
      });
      if (web.getCityRationLevel(c) > safe) { c.poziomRacji = safe; liveClamps.push(`${name} turn ${rows.length + 1}: ${safe}`); }
    }
    // main.ts:39967-39985 (Work upkeep of terrain improvements)
    const pracaUpkeep = econ.pracaUpkeepByOwner.get(OWNER) ?? 0;
    if (pracaUpkeep > 0) workPool = Math.max(0, workPool - pracaUpkeep);
    rows.push({
      population: city.population, treasury, stock: { ...(city.surowce ?? {}) },
      queue: prod.kolejka.map((i) => i.id), progress: prod.postep, built: cityBuilt.get(city.id),
      work: workPool, stateFood: foodStates.get(OWNER)?.zapasyPanstwa ?? 0, ration: city.poziomRacji,
    });
  }
  return rows;
}

const all = JSON.parse(readFileSync(join(here, 'ekonomia-inputs.json'), 'utf8'));
const scenarios = Object.fromEntries(Object.entries(all).map(([name, s]) => [name, runScenario(name, s)]));
writeFileSync(join(here, 'ekonomia-expected.json'), `${JSON.stringify({ pin: PIN, scenarios }, null, 1)}\n`);
console.log(Object.entries(scenarios).map(([n, r]) => `${n}: ${JSON.stringify(r.at(-1))}`).join('\n'));
console.log(`live ration clamps: ${JSON.stringify(liveClamps)}`);

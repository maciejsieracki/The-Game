// Oracle of R-CLAUDE-D6-TURA-EKONOMIA-20261231 (D6-104), web pin 07d2fbd72: what the city economy adds to the
// treasuries and Work pools in the two turns of the `legacy_gracz` case of `p6_kapitulacja`. The pinned
// vectors of that test run only the siege block, so this file runs `advanceCityEconomy` on the cities that the
// pinned snapshots show before each turn. Banking order of the pin: the tick (`main.ts:38356`) sees the cities
// before the surrender; the siege block (`:38808-38872`) moves them; banking (`:38897-38978`) sums the human
// by the ownership of the tick (`playerEcon`) and each AI that still owns a city; production (`:39765`) puts the
// whole Work of a city with an empty queue into the pool of its owner after the surrender.
//
// Usage: node gen-kapitulacja.mjs <REPO_ROOT> <WORK_DIR> <ESBUILD_MAIN_JS> <NODE_MODULES>
// Reads kapitulacja-inputs.json (written by `dump_kapitulacja_map`) and the pinned vectors of `p6_kapitulacja`,
// writes kapitulacja-expected.json next to this file.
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
      "export { advanceCityEconomy } from './turn-economy';",
      "export { pracaImperialPoolGain } from './production';",
      "export { refreshEconomyFoodTotals, recomputeCityFoodBalancesInEcon, militaryFoodConsumptionWithSpichlerz, buildEconParams } from './turn-economy';",
      "export { advanceEmpireFood, freshEmpireFoodState, buildEmpireFoodParams, autoBalanceRationsToSolvency, autoRaiseRationsForGrowth, maxSafePoziomRacjiForCity } from './empire-food';",
      "export { applyPostCentralPopulationGrowth, resolvePopulationMatrixForCiv, getCityRationLevel } from './population-growth-v85';",
      "export { cityPopulationCap, resolvePopulationCapMatrixDelta } from './economy';",
      "export { loadUpkeepParams, buildUnitFoodTable } from './economy-upkeep';",
      "export { civManpowerMatrixMults } from './manpower';",
      "export { computeLostToNearerSiblingByCity } from './okolica';",
      "export { foundCityAt } from './cities';",
      "export { freshOwnerDefaultPodzialHandlu } from './empire-handel-split';",
      "export { freshOwnerDefaultPodzialPracy } from './empire-city-defaults';",
      "export { aiSeedPodzialHandlu, loadDifficultyParams } from './ai';",
      "export { difficultyProductionMultiplier } from './ai-difficulty-bonus';",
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

const TERRAIN = {
  Grassland: 'laka', Plains: 'rownina', Hills: 'wzgorza', Mountains: 'gory', // i18n-allow: web terrain keys
  Desert: 'pustynia', Polar: 'polarny', ShallowWater: 'plytkie_morze', Water: 'morze', // i18n-allow: web terrain keys
};
const inputs = JSON.parse(readFileSync(join(here, 'kapitulacja-inputs.json'), 'utf8'));
const vectors = JSON.parse(readFileSync(join(here, '../p6_kapitulacja_vectors/vectors.json'), 'utf8'));
const scenario = vectors.tickCases.find((c) => c.name === 'legacy_gracz');

const hexes = {};
for (const [q, r, terrain, forest] of inputs.tiles) {
  const terenBazowy = TERRAIN[terrain];
  const nakladka = forest ? 'las' : 'brak';
  hexes[`${q},${r}`] = { coords: { q, r }, terenBazowy, nakladka, rzeka: { obecna: false } };
}
for (const [q, r, river, deposit] of inputs.features) {
  const hex = hexes[`${q},${r}`];
  if (!hex) continue;
  hex.rzeka = { obecna: river };
  if (deposit !== null) hex.zloze = deposit;
}
for (const [q, r, one, many] of inputs.improvements) {
  const hex = hexes[`${q},${r}`];
  if (!hex) continue;
  if (one !== null) hex.ulepszenie = one;
  if (many !== null) hex.ulepszenia = many;
}
const map = { szerokoscQ: 1000, wysokoscR: 1000, hexes, seed: 1, rzeki: [], riverPaths: [] };

const positions = new Map(scenario.cities.map((c) => [c.id, c]));
const majorBonus = web.difficultyProductionMultiplier(web.loadDifficultyParams(data, 2).bonusProdukcja);
const treasury = {};
const work = {};
// Fields the web keeps on a city between turns (growth, hunger, rations) and the central food states.
const carried = new Map();
const foodStates = new Map();
const unitFoodTbl = web.buildUnitFoodTable(data.units);
const turns = [];
let before = scenario;
for (const after of scenario.out) {
  const cities = before.cities.map((snap) => {
    const base = positions.get(snap.id);
    // The scenario places cities on any hex (here the sea corner of the map), so the founding values come from the web
    // function on a plain land hex and only the position is replaced.
    const land = { ...map, hexes: { '0,0': { coords: { q: 0, r: 0 }, terenBazowy: 'rownina', nakladka: 'brak', rzeka: { obecna: false } } } };
    const city = web.foundCityAt(0, 0, snap.ownerId, [], land, snap.id);
    if (!city) throw new Error(`the web refuses to found ${snap.id}`);
    Object.assign(city, { id: snap.id, q: base.q, r: base.r });
    city.population = snap.population + (carried.get(snap.id)?.popDelta ?? 0);
    Object.assign(city, carried.get(snap.id)?.fields ?? {});
    if (snap.oblegane) city.oblegane = true;
    return city;
  });
  const units = before.units.map((u) => ({ ownerId: u.ownerId, typeId: u.typeId }));
  const civs = new Map([[0, 'grecy'], [101, 'grecy']]);
  const handel = new Map([[0, web.freshOwnerDefaultPodzialHandlu()], [101, web.aiSeedPodzialHandlu()]]);
  const pracy = new Map([[0, web.freshOwnerDefaultPodzialPracy()], [101, web.freshOwnerDefaultPodzialPracy()]]);
  const econ = web.advanceCityEconomy(
    cities, map, data, 'normal', units, new Map(), new Map(), 1, new Set(), civs, new Map(),
    () => 1, () => new Set(), 'wysoki', new Map(), new Map(), new Map(), new Map(),
    () => false, () => [], () => ({}), handel, undefined, pracy, new Map(), new Map(), () => 'normal',
  );
  // EmpireFood block (`main.ts:38397-38569`) for every owner of the tick.
  const upkeepParams = web.loadUpkeepParams(data.econParams, 'normal');
  const efParams = web.buildEmpireFoodParams(data.econParams, 'normal');
  const spichlerz = new Map(cities.map((c) => {
    const t = econ.perCity.find((x) => x.cityId === c.id);
    return [c.id, {
      ceramikaActive: t?.spichlerzCeramika ?? false, solActive: t?.spichlerzSol ?? false,
      maSpichlerzPop: t?.maSpichlerz ?? false, maSpichlerzIIPop: t?.maSpichlerzII ?? false,
    }];
  }));
  const capParams = web.buildEconParams(data, 'normal');
  const popCap = new Map(cities.map((c) => [c.id, web.cityPopulationCap(false, false, capParams,
    web.resolvePopulationCapMatrixDelta('grecy'), false)]));
  const foodUnits = units.map((u) => ({ ...u, camping: false, onOwnTerritory: false }));
  for (const ownerId of new Set(cities.map((c) => c.ownerId))) {
    const food = foodStates.get(ownerId) ?? web.freshEmpireFoodState();
    const army = web.militaryFoodConsumptionWithSpichlerz(foodUnits, ownerId, upkeepParams, unitFoodTbl);
    const human = ownerId === 0;
    const common = {
      ownerId, cities, econ, zapasyPrzed: food.zapasyPanstwa, rationParams: efParams.rationParams,
      spichlerzByCity: spichlerz, kosztArmii: army, popCapByCityId: popCap, onlyAutoManaged: human,
    };
    const balanced = web.autoBalanceRationsToSolvency({ ...common, requireFlowBalance: human });
    const raised = web.autoRaiseRationsForGrowth({ ...common, requireProductionSurplus: human });
    if (balanced.adjusted || raised.adjusted) web.refreshEconomyFoodTotals(econ);
  }
  let clamped = false;
  for (const c of cities.filter((x) => x.ownerId === 0)) {
    const safe = web.maxSafePoziomRacjiForCity({
      cityId: c.id, ownerId: 0, cities, econ, zapasyPrzed: (foodStates.get(0) ?? web.freshEmpireFoodState()).zapasyPanstwa,
      rationParams: efParams.rationParams, spichlerzByCity: spichlerz, popCapByCityId: popCap,
    });
    if (web.getCityRationLevel(c) > safe) { c.poziomRacji = safe; clamped = true; }
  }
  if (clamped) {
    web.recomputeCityFoodBalancesInEcon(econ.perCity, cities, efParams.rationParams, spichlerz);
    web.refreshEconomyFoodTotals(econ);
  }
  const ef = web.advanceEmpireFood(econ, foodUnits, foodStates, upkeepParams, efParams, unitFoodTbl, new Map(), () => 1);
  const ownerAfter = new Map(after.cities.map((c) => [c.id, c.ownerId]));
  const bank = (owner, ids) => {
    let sum = 0;
    for (const t of econ.perCity) if (ids(t)) sum += t.pieniadz;
    const balance = econ.upkeepByOwner.get(owner);
    treasury[owner] = (treasury[owner] ?? 0) + sum;
    if (balance && balance.utrzymanieRazem > 0) treasury[owner] -= balance.utrzymanieRazem;
  };
  const humanCities = new Set(cities.filter((c) => c.ownerId === 0).map((c) => c.id));
  bank(0, (t) => humanCities.has(t.cityId));
  for (const owner of new Set([...ownerAfter.values()].filter((o) => o !== 0))) bank(owner, (t) => t.ownerId === owner);
  for (const t of econ.perCity) {
    const owner = ownerAfter.get(t.cityId);
    const mult = owner === 0 ? 1 : majorBonus;
    const gain = web.pracaImperialPoolGain({ doBudynkow: t.doBudynkow * mult, doPuli: t.doPuli * mult }, true);
    if (gain > 0) work[owner] = (work[owner] ?? 0) + gain;
  }
  // Population growth (`main.ts:39930`) of the cities as the surrender left them.
  const popAfter = new Map(after.cities.map((c) => [c.id, c.population]));
  for (const city of cities) {
    city.ownerId = ownerAfter.get(city.id);
    city.population = popAfter.get(city.id) + (carried.get(city.id)?.popDelta ?? 0);
    city.oblegane = after.cities.find((c) => c.id === city.id).oblegane;
  }
  const civOwners = [0, 101];
  web.applyPostCentralPopulationGrowth({
    cities, econ, efResult: ef, map, territoryNodes: cities.map((c) => ({ q: c.q, r: c.r, pop: c.population, level: 1, ownerId: c.ownerId })),
    excludeHexKeysByCity: web.computeLostToNearerSiblingByCity(cities, map),
    econParams: web.buildEconParams(data, 'normal'), rationParams: efParams.rationParams, difficulty: 'normal',
    ownerCivByOwnerId: civs,
    manpowerMaxMultByOwnerId: new Map(civOwners.map((o) => [o, web.civManpowerMatrixMults('grecy').maxMult])),
    populationMatrixByOwnerId: new Map(civOwners.map((o) => [o, web.resolvePopulationMatrixForCiv('grecy')])),
    spichlerzByCity: spichlerz, builtByCity: new Map(), ownerEraByOwner: new Map(civOwners.map((o) => [o, 1])),
  });
  const population = {};
  for (const city of cities) {
    const popDelta = city.population - popAfter.get(city.id);
    const fields = {};
    for (const key of ['wzrostUlamkowy', 'hungerLossUlamkowy', 'turyBezDoplaty', 'poziomRacji', 'procentRozwoj', 'magazynZywnosci', 'wealthState', 'wealthImmunityRemaining', 'rationMigratedV114']) {
      if (city[key] !== undefined) fields[key] = city[key];
    }
    carried.set(city.id, { popDelta, fields });
    population[city.id] = popDelta;
  }
  turns.push({ treasury: { ...treasury }, work: { ...work }, population });
  before = after;
}
writeFileSync(join(here, 'kapitulacja-expected.json'), `${JSON.stringify({ pin: PIN, turns }, null, 1)}\n`);
console.log(JSON.stringify(turns));

'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const posix = require('node:path').posix;
const ts = require(process.env.TYPESCRIPT_JS);

const pin = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const repo = process.argv[2];
const mutant = process.argv[3] === '--mutant-truncate-culture';
const git = (args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 1 << 26 });
const paths = new Set(git(['ls-tree', '-r', '--name-only', pin, '--', 'gra']).trim().split('\n'));
const raw = new Map();
const read = (path) => {
  if (!raw.has(path)) raw.set(path, git(['show', `${pin}:${path}`]));
  return raw.get(path);
};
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
function unique(filter, root = tree) {
  const hits = [];
  const visit = (node) => {
    if (filter(node)) hits.push(node);
    ts.forEachChild(node, visit);
  };
  visit(root);
  assert.equal(hits.length, 1, 'unique declaration in pinned main.ts');
  return hits[0];
}
const fn = (name) => unique(n => ts.isFunctionDeclaration(n) && n.name?.text === name);
const text = (node) => node.getText(tree);
const line = (node) => tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1;

const variable = (name, root = tree) => unique(n => ts.isVariableDeclaration(n) && n.name.getText(tree) === name, root);
const accrual = variable('ccIn');
const accrualBlock = accrual.parent.parent.parent;
const tick = variable('kulturaTick', accrualBlock).parent.parent;
const accrualStatements = Array.from(accrualBlock.statements);
const cultureStatements = accrualStatements.slice(accrualStatements.indexOf(accrual.parent.parent),
  accrualStatements.indexOf(variable('haKult', accrualBlock).parent.parent) + 1);
assert.deepEqual(cultureStatements.flatMap(s => ts.isVariableStatement(s)
  ? s.declarationList.declarations.map(d => d.name.getText(tree)) : ['culture write']),
['ccIn', 'cultureCivKey', 'cultureModifier', 'cultureGain', 'acc', 'culture write', 'ccOut', 'haKult']);

const restoreFn = fn('restoreGameFromSave');
const snapshotCity = unique(n => ts.isPropertyAssignment(n) && n.name.getText(tree) === 'cities', fn('buildSaveGameSnapshot'));
assert.equal(text(snapshotCity.initializer), 'cities.slice()');
const restoreCities = unique(n => ts.isForOfStatement(n) && text(n.expression) === 'saved.cities', restoreFn);
const resetCities = unique(n => ts.isExpressionStatement(n) && text(n) === 'cities.length = 0;', restoreFn);
const culturePanel = unique(n => ts.isPropertyAssignment(n) && n.name.getText(tree) === 'getCultureState');
const panelTotal = variable('kulturaSuma', culturePanel).parent.parent;
const panelRadius = unique(n => ts.isPropertyAssignment(n) && n.name.getText(tree) === 'borderRadius', culturePanel);

const game = name => load('gra/src/game/' + name + '.ts');
const data = load('gra/src/data/loader.ts').loadGameData();
const cityApi = game('cities');
const culture = game('culture-religion');
const civ = game('civ-matrix');
const order = game('order');
const society = game('society-breakdown');
const economy = game('turn-economy');
const food = game('empire-food');
const population = game('population-growth-v85');
const upkeep = game('economy-upkeep');
const postBattle = game('post-battle-map');
const save = game('save');
const cp = culture.loadCultureParams(data.societyParams, 'normal');
const ownerCivMap = new Map([[0, 'grecy']]);

const runCulture = new Function('city', 'econTick', 'ownerCivMap', 'cp', 'ownCultureShare',
  'civMatrixParam', 'cultureAccrualWithModifier', 'accumulateCulture', 'cultureHappiness',
  js(text(tick) + '\n' + cultureStatements.map(text).join('\n')
    + '\nreturn {kulturaTick, cultureModifier, cultureGain, total: acc.kulturaSkumulowana, rings: acc.nowyZasieg, haKult};', 'accrue.ts'));
const runPanel = new Function('city', 'cp', 'cityBorderRadius',
  js(text(panelTotal) + '\nreturn {' + text(panelRadius) + '};', 'panel.ts'));
const snapshot = new Function('cities', 'return {' + text(snapshotCity) + '};');
const restore = new Function('saved', 'ensureCitySaveDefaults', 'DEFAULT_OKOLICA_TRYB',
  js('const cities = [];\n' + text(resetCities) + '\n' + text(restoreCities) + '\nreturn cities;', 'restore.ts'));

const map = { szerokoscQ: 7, wysokoscR: 7, hexes: {}, riverPaths: [], seed: 1 };
for (let q = 0; q < 7; q++) {
  for (let r = 0; r < 7; r++) map.hexes[q + ',' + r] = { q, r, terenBazowy: 'rownina', nakladka: 'brak', ulepszenie: 'brak' };
}
const found = (owner = 0) => {
  const city = cityApi.foundCityAt(3, 3, owner, [], map, 'D2');
  assert.ok(city);
  assert.equal(city.population, 1);
  return city;
};

const city = Object.assign(found(), { kultura: cp.progZasieg1 - 1, kulturaSkumulowana: 7.25 });
const matrix = load('gra/data/civ-matrix.json');
const civIds = Object.values(matrix.nations || matrix.cywilizacje || {}).map(row => row.typCywilizacji).filter(Boolean);
assert.equal(civIds.length, 15, 'all civs in the pinned matrix');
assert.ok(civIds.every(id => civ.civMatrixParam(id, 'kultura_naplyw_proc') === 0));

const ordParams = order.loadOrderParams(data.societyParams, 'normal');
const civOrderMods = Object.fromEntries(['produkcja', 'pieniadz', 'nauka', 'kultura', 'wzrost'].map(key => {
  const id = 'porzadek_' + key + '_proc';
  return [id, civ.civMatrixParam('grecy', id)];
}));
const priorOrder = (score) => society.computeOrderPctBreakdown({ szPct: score }, { prawPct: score }, ordParams,
  society.loadRevoltParams(data.societyParams, 'normal'));
const calm = priorOrder(75);
const unrest = priorOrder(35);
assert.equal(calm.band, 'spokoj');
assert.equal(unrest.band, 'niepokoj');
const orderMult = (previous) => order.orderEffectsToYieldMults(previous.tier,
  order.orderEffectsWithCivMatrix(previous.effects, civOrderMods));
const built = new Map([[city.id, ['stela']]]);
const economyRow = (entry, tier) => {
  const tick = economy.advanceCityEconomy([entry], map, data, 'normal', [], new Map(), built,
    1, new Set(), ownerCivMap, new Map([[entry.id, orderMult(tier)]]));
  assert.equal(tick.perCity.length, 1);
  return tick.perCity[0];
};
const accrue = (entry, tier) => runCulture(entry, economyRow(entry, tier), ownerCivMap, cp, 1,
  civ.civMatrixParam, culture.cultureAccrualWithModifier, culture.accumulateCulture, culture.cultureHappiness);
assert.equal(economyRow(structuredClone(city), calm).kultura, 1);
assert.equal(orderMult(unrest).kulturaMult, 0.9);
const first = accrue(city, unrest);
assert.equal(first.kulturaTick, 0.9);
assert.equal(first.cultureGain, 0.9);
assert.equal(first.cultureModifier, 0);
assert.equal(first.total, 99.9);
assert.equal(first.rings, 0);
const snapCity = mutant ? { ...city, kultura: Math.trunc(city.kultura) } : city;
const wire = save.serializeGame({ ...snapshot([snapCity]), units: [], seed: map.seed, tura: 5 });
const saved = save.deserializeGame(wire);
const afterLoad = restore(saved, cityApi.ensureCitySaveDefaults, 'auto')[0];
const savedTotal = JSON.parse(wire).cities[0].kultura;
const loadedTotal = afterLoad.kultura;
assert.equal(savedTotal, loadedTotal);
assert.equal(afterLoad.kulturaSkumulowana, 7.25);
const second = accrue(afterLoad, unrest);
const panel = runPanel(afterLoad, cp, culture.cityBorderRadius);

const rationParams = population.buildRationParams(data.econParams, 'normal');
const foodParams = food.buildEmpireFoodParams(data.econParams, 'normal');
const econParams = economy.buildEconParams(data, 'normal');
const upkeepParams = upkeep.loadUpkeepParams(data.econParams, 'normal');
function runPopulation(input, fedInput, carry = 0) {
  const entry = Object.assign(found(), { population: input, poziomRacji: 4, wzrostUlamkowy: carry,
    turyBezDoplaty: 0, rationMigratedV114: true });
  const income = fedInput ? 10 : 0;
  const cost = input * 2;
  const econ = { perCity: [{
    cityId: entry.id, ownerId: 0, oblegany: false, zywnoscBrutto: income, kosztRacji: cost, bilansLokalny: income - cost,
    zdrowie: 0, ludnoscPrzed: input, ludnoscPo: input,
  }], growth: 0, starved: 0 };
  const owners = new Map([[0, food.freshEmpireFoodState()]]);
  const efResult = food.advanceEmpireFood(econ, [], owners, upkeepParams, foodParams);
  population.applyPostCentralPopulationGrowth({ cities: [entry], econ, efResult, map, territoryNodes: [],
    econParams, rationParams, builtByCity: new Map([[entry.id, []]]) });
  const fed = efResult.byOwner.get(0).fedByCityId.get(entry.id);
  assert.equal(fed, fedInput);
  assert.ok(Number.isInteger(entry.population));
  return { before: input, after: entry.population, fed, carryBefore: carry, carryAfter: entry.wzrostUlamkowy,
    hungerDebt: entry.hungerLossUlamkowy, growthPct: econ.perCity[0].wzrostProcent };
}
const pendingGrowth = runPopulation(3, true);
const spentGrowth = runPopulation(3, true, 0.99);
const hunger = runPopulation(4, false);
assert.equal(pendingGrowth.after, 3);
assert.ok(pendingGrowth.carryAfter > 0 && pendingGrowth.carryAfter < 1);
assert.equal(spentGrowth.after, 4);
assert.equal(hunger.after, 3);

const settlerFounded = cityApi.foundCity({ q: 3, r: 3, ownerId: 0 }, [], map, 'D2 settler');
assert.equal(settlerFounded.population, 1);
const villageFounded = cityApi.foundCityFromVillage(3, 3, [], map);
assert.ok(villageFounded.ok);
assert.equal(villageFounded.population, 1);
const conquered = Object.assign(found(1), { maMur: false, population: 10, garnizon: 0 });
postBattle.applyCityCaptureAfterBattle(conquered, [], 0, [], '', {});
assert.equal(conquered.population, 9);
assert.equal(conquered.ownerId, 0);
postBattle.applyCityCaptureAfterBattle(conquered, [], 1, [], '', {});
assert.equal(conquered.population, 9);
assert.equal(conquered.ownerId, 1);

const minimumCapture = Object.assign(found(1), { maMur: false, garnizon: 0 });
postBattle.applyCityCaptureAfterBattle(minimumCapture, [], 0, [], '', {});
assert.equal(minimumCapture.population, 1);

const oldJson = '{"wersja":3,"tura":2,"seed":1,"cities":[{"id":"legacy","ownerId":0,"q":3,"r":3,"name":"D2-legacy","population":3.5}],"units":[],"gracze":[],"humanOwnerIds":[0],"activeHumanOwnerId":0,"exploredByHuman":[]}';
const legacySaved = save.deserializeGame(oldJson);
const legacyRestored = restore(legacySaved, cityApi.ensureCitySaveDefaults, 'auto')[0];
assert.equal(legacySaved.cities[0].population, 3.5);
assert.equal(legacyRestored.population, 3.5);
const legacyReSaved = save.deserializeGame(save.serializeGame({ ...legacySaved, ...snapshot([legacyRestored]) }));
assert.equal(legacyReSaved.cities[0].population, 3.5);

const digest = createHash('sha256');
for (const [path, content] of [...raw.entries()].sort(([a], [b]) => a.localeCompare(b, 'en'))) {
  digest.update(path).update('\0').update(content).update('\0');
}
function log(label, fields) { console.log(label + ' ' + JSON.stringify(fields)); }
log('pin', { pin, node: process.version, typescript: ts.version, blobs: raw.size, sourceDigest: digest.digest('hex'), mutant,
  mainLines: { tick: line(tick), accrual: line(accrual), snapshot: line(snapshotCity), restore: line(restoreCities), panel: line(panelRadius) } });
log('culture', { civsWithoutAccrualModifier: civIds.length, neutralGain: 1, orderBand: unrest.band, orderTier: unrest.tier, porPct: unrest.porPct, unrestFactor: orderMult(unrest).kulturaMult,
  threshold: cp.progZasieg1, first, savedTotal, loadedTotal, unusedAliasPreserved: afterLoad.kulturaSkumulowana, second, panel });
log('population', { founding: { tile: found().population, settler: settlerFounded.population, village: villageFounded.population },
  pendingGrowth, spentGrowth, hunger, capture: [10, 9, 9], ownerChanges: [1, 0, 1], minimumCapture: [1, minimumCapture.population] });
log('legacy-authored-json', { version: legacySaved.wersja, input: 3.5, parsed: legacySaved.cities[0].population,
  restored: legacyRestored.population, rewrittenVersion: legacyReSaved.wersja, rewritten: legacyReSaved.cities[0].population });
if (panel.borderRadius !== 1 || second.rings !== 1 || loadedTotal !== 99.9) {
  console.error('CULTURE-PARITY-FAIL: normal pinned round-trip must preserve 99.9 and unlock ring 1 on the next tick');
  process.exitCode = 1;
} else {
  console.log('CULTURE-PARITY-PASS');
}

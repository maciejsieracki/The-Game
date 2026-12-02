'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const posix = require('node:path').posix;
const ts = require(process.env.TYPESCRIPT_JS);

const pin = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const repo = process.argv[2];
const mutant = process.argv[3] === '--mutant-erase-local-work';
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

const snapshotFn = fn('buildSaveGameSnapshot');
const restoreFn = fn('restoreGameFromSave');
const snapshotCity = unique(n => ts.isPropertyAssignment(n) && n.name.getText(tree) === 'cities', snapshotFn);
const restoreCities = unique(n => ts.isForOfStatement(n) && text(n.expression) === 'saved.cities', restoreFn);
const resetCities = unique(n => ts.isExpressionStatement(n) && text(n) === 'cities.length = 0;', restoreFn);
const records = [
  ['ownerDefaultPodzialHandlu', 'savedHandel', 'migrateHandelSplitOnLoad'],
  ['ownerDefaultPodzialPracy', 'savedPodzialPracy', 'migratePodzialPracyOnLoad'],
  ['ownerDefaultOkolicaFocus', 'savedOkolicaFocus', 'migrateOkolicaFocusOnLoad'],
  ['ownerDefaultBudowaProfil', 'savedBudowaProfil', 'migrateBudowaProfilOnLoad'],
  ['ownerDefaultPoziomRacji', 'savedPoziomRacji', 'migratePoziomRacjiOnLoad'],
];
const savedMaps = records.map(([field]) =>
  unique(n => ts.isPropertyAssignment(n) && n.name.getText(tree) === field, snapshotFn));
const improveField = 'ulepszeniaEmpireByOwner';
const savedImproveMap = unique(n => ts.isPropertyAssignment(n) && n.name.getText(tree) === improveField, snapshotFn);
const restoreImprove = [
  unique(n => ts.isExpressionStatement(n) && text(n) === improveField + '.clear();', restoreFn),
  unique(n => ts.isVariableDeclaration(n) && n.name.getText(tree) === 'savedUlepszenia', restoreFn).parent.parent,
  unique(n => ts.isIfStatement(n) && text(n.expression) === 'savedUlepszenia?.length', restoreFn),
];
const upgradeBuild = unique(n => ts.isExpressionStatement(n) &&
  text(n).startsWith('upgradeBudowaProfilAutoDefaultsOnLoad('), restoreFn);
const restoreMaps = records.flatMap(([field, variable, migrate]) => [
  unique(n => ts.isExpressionStatement(n) && text(n) === field + '.clear();', restoreFn),
  unique(n => ts.isVariableDeclaration(n) && n.name.getText(tree) === variable, restoreFn).parent.parent,
  unique(n => ts.isExpressionStatement(n) && text(n).startsWith(migrate + '('), restoreFn),
]);
const save = load('gra/src/game/save.ts');
const cityApi = load('gra/src/game/cities.ts');
const defaults = load('gra/src/game/empire-city-defaults.ts');
const trade = load('gra/src/game/empire-handel-split.ts');
const ration = load('gra/src/game/population-growth-v85.ts');
const economyPath = 'gra/src/game/turn-economy.ts';
const economy = load(economyPath);
const data = load('gra/src/data/loader.ts').loadGameData();
const helpers = {
  ensureCitySaveDefaults: cityApi.ensureCitySaveDefaults,
  DEFAULT_OKOLICA_TRYB: cityApi.DEFAULT_OKOLICA_TRYB,
  ensureCityRationDefaults: ration.ensureCityRationDefaults,
  isBarbarian: load('gra/src/game/barbarians.ts').isBarbarian,
  upgradeBudowaProfilAutoDefaultsOnLoad: defaults.upgradeBudowaProfilAutoDefaultsOnLoad,
  aiStartHexes: [],
  ...Object.fromEntries(['freshUlepszeniaEmpirePolicy', 'freshUlepszeniaEmpirePolicyForOwner',
    'DEFAULT_ULEPSZENIA_FOCUS', 'DEFAULT_ULEPSZENIA_TRYB', 'clampUlepszeniaPracaPercent',
    'resolveUlepszeniaPracaPercentFromRaw'].map(name => [name, cityApi[name]])),
  migrateProcentRozwojToPoziomRacji: ration.migrateProcentRozwojToPoziomRacji,
  migrateHandelSplitOnLoad: trade.migrateHandelSplitOnLoad,
  ...Object.fromEntries(records.slice(1).map(([, , migrate]) => [migrate, defaults[migrate]])),
};
const names = [...records.map(([field]) => field), improveField];
const snapshot = new Function('cities', ...names, 'return { ' + text(snapshotCity) + ', meta: {'
  + [...savedMaps, savedImproveMap].map(text).join(',\n') + '} };');
const restore = new Function('saved', ...Object.keys(helpers), js(
  'const cities = [];\n' + names.map(name => 'const ' + name + ' = new Map();').join('\n')
  + '\n' + text(resetCities) + '\n' + text(restoreCities)
  + '\n' + text(fn('migrateCityRationsFromSave')) + '\nmigrateCityRationsFromSave();\n'
  + [text(fn('initUlepszeniaEmpireByOwner')), text(fn('isAiImprovementOwner')),
    ...restoreMaps.slice(0, 12).map(text), text(upgradeBuild), ...restoreMaps.slice(12).map(text),
    ...restoreImprove.map(text)].join('\n') + '\nreturn { cities, ' + names.join(',') + ' };',
  'restore.ts'));

const econAst = ts.createSourceFile(economyPath, read(economyPath), ts.ScriptTarget.Latest, true);
const econFn = unique(n => ts.isFunctionDeclaration(n) && n.name?.text === 'advanceCityEconomy', econAst);
const argumentNames = econFn.parameters.map(p => p.name.getText(econAst));
const runEconomy = ({ cities, ownerDefaultPodzialHandlu, ownerDefaultPodzialPracy }) => {
  const values = {
    cities, map, data, difficulty: 'normal', playerEra: 1,
    ownerDefaultPodzialHandluByOwner: ownerDefaultPodzialHandlu,
    ownerDefaultPodzialPracyByOwner: ownerDefaultPodzialPracy,
    builtByCity: new Map(cities.map(city => [city.id, ['stela']])),
  };
  assert.ok(Object.keys(values).every(key => argumentNames.includes(key)));
  return economy.advanceCityEconomy(...argumentNames.map(name => values[name])).perCity;
};

const map = { szerokoscQ: 15, wysokoscR: 7, hexes: {}, riverPaths: [], seed: 1 };
for (let q = 0; q < map.szerokoscQ; q++) {
  for (let r = 0; r < map.wysokoscR; r++) {
    map.hexes[q + ',' + r] = { coords: { q, r }, terenBazowy: 'rownina', nakladka: 'brak', ulepszenie: 'brak' };
  }
}
const foundAt = (q, others = []) => {
  const city = cityApi.foundCityAt(q, 3, 0, others, map, 'D3 ' + q);
  assert.ok(city);
  return Object.assign(city, { population: 3, rationMigratedV114: true, autoWyzywienie: false });
};
const makePair = () => {
  const a = foundAt(3);
  return [a, foundAt(11, [a])];
};
const localTrade = { procentNauka: 0, procentPieniadz: 100, procentLuksus: 0 };
const ownerTrade = { procentNauka: 35, procentPieniadz: 45, procentLuksus: 20 };
const ownerRation = 2.5;
const ownerFocus = 'zywnosc';
const ownerBuild = { budowaFocus: 'zrownowazone', budowaTryb: 'reczny' };
const ownerImprove = { focus: 'zywnosc', tryb: 'reczny', pracaAutoPercent: 25 };
const mapForOwner = value => new Map([[0, value]]);
const ownerMaps = [
  mapForOwner(ownerTrade), mapForOwner({ procentBudynki: 50 }),
  mapForOwner(ownerFocus), mapForOwner(ownerBuild), mapForOwner(ownerRation), mapForOwner(ownerImprove),
];
const localSettings = override => ({
  podzialPracy: { procentBudynki: 100 }, podzialPracyOverride: override,
  podzialHandlu: localTrade, podzialHandluOverride: override,
  poziomRacji: 5, poziomRacjiOverride: override,
  okolicaFocus: 'produkcja', okolicaFocusOverride: override, okolicaTryb: 'auto',
  budowaFocus: 'produkcja', budowaTryb: 'priorytet', budowaFocusOverride: override,
  budowaPriorytetTypow: ['produkcja'], budowaLista: ['stela'],
  ulepszeniaOverride: override, ulepszeniaFocus: 'surowce', ulepszeniaTryb: 'auto', ulepszeniaPracaPercent: 70,
});
const initial = makePair();
initial.forEach((city, i) => Object.assign(city, localSettings(i === 0)));
if (mutant) initial[0].podzialPracy = structuredClone(ownerMaps[1].get(0));
function roundtrip(cities, maps = ownerMaps) {
  const wire = save.serializeGame({ ...snapshot(cities, ...maps), units: [], seed: 1, tura: 5 });
  const raw = JSON.parse(wire);
  const loaded = restore(save.deserializeGame(wire), ...Object.values(helpers));
  assert.equal(loaded.cities.length, 2);
  assert.ok(loaded.cities.every(city => city.ownerId === 0));
  return { raw, loaded };
}
const asRow = t => ({
  city: t.cityId, work: t.praca, toBuild: t.doBudynkow, toPool: t.doPuli,
  trade: [t.nauka, t.pieniadzBrutto, t.luksus],
  food: t.zywnoscBrutto, ration: t.poziomRacji, rationCost: t.kosztRacji,
  besieged: t.oblegany, starving: t.obleganyGlod, bufferInTick: t.magazynPoTurze,
});
const modern = roundtrip(initial);
const policy = (city, loaded) => ({
  ok: defaults.resolveCityOkolicaFocus(city, loaded.ownerDefaultOkolicaFocus.get(0)),
  liveOk: city.okolicaFocus, okMode: city.okolicaTryb,
  build: defaults.resolveCityBudowaProfil(city, loaded.ownerDefaultBudowaProfil.get(0)),
  liveBuild: [city.budowaFocus, city.budowaTryb],
  buildModeEnablesAuto: cityApi.isAutoBudowaTryb(city.budowaTryb),
  ownBuildPriority: city.budowaPriorytetTypow, ownBuildList: city.budowaLista,
  improve: cityApi.resolveEffectiveUlepszenia(city, loaded.ulepszeniaEmpireByOwner.get(0)),
  rationEffective: defaults.resolveCityPoziomRacji(city, loaded.ownerDefaultPoziomRacji.get(0)),
});
const observedPolicy = modern.loaded.cities.map(city => policy(city, modern.loaded));
assert.deepEqual(observedPolicy.map(p => p.rationEffective), [5, 2.5]);
assert.deepEqual(observedPolicy.map(p => p.buildModeEnablesAuto), [true, true]);
assert.deepEqual(observedPolicy.map(p => p.ok), ['produkcja', 'zywnosc']);
assert.deepEqual(observedPolicy.map(p => p.liveOk), ['produkcja', 'produkcja']);
assert.deepEqual(observedPolicy.map(p => p.improve.tryb), ['auto', 'reczny']);
assert.deepEqual(observedPolicy.map(p => p.improve.pracaAutoPercent), [70, 25]);
assert.deepEqual(modern.raw.meta.ulepszeniaEmpireByOwner, [[0, ownerImprove]]);
const current = runEconomy(modern.loaded).map(asRow);
assert.equal(current[0].work, current[1].work);
assert.ok(current[0].work > 0);
assert.deepEqual(current.map(t => t.trade), [[0, 3, 0], [1, 1, 0]]);
assert.deepEqual(current.map(t => t.ration), [5, 5]);
assert.deepEqual(current.map(t => t.rationCost), [30, 30]);
defaults.broadcastOkolicaFocusToOwnerCities(modern.loaded.cities, 0, modern.loaded.ownerDefaultOkolicaFocus.get(0));
defaults.broadcastBudowaProfilToOwnerCities(modern.loaded.cities, 0, modern.loaded.ownerDefaultBudowaProfil.get(0));
const policiesAfterBroadcast = modern.loaded.cities.map(city => policy(city, modern.loaded));
assert.deepEqual(policiesAfterBroadcast.map(p => p.liveOk), ['produkcja', 'zywnosc']);
assert.deepEqual(policiesAfterBroadcast.map(p => p.buildModeEnablesAuto), [true, false]);
defaults.broadcastPoziomRacjiToOwnerCities(modern.loaded.cities, 0, modern.loaded.ownerDefaultPoziomRacji.get(0));
const afterBroadcast = runEconomy(modern.loaded).map(asRow);
assert.deepEqual(afterBroadcast.map(t => t.ration), [5, 2.5]);
assert.deepEqual(afterBroadcast.map(t => t.rationCost), [30, 15]);

const legacy = roundtrip(makePair().map(city => {
  for (const k of Object.keys(localSettings(false))) delete city[k];
  delete city.rationMigratedV114;
  delete city.procentRozwoj;
  return city;
}), names.map(() => new Map()));
const legacyInputs = legacy.loaded.cities.map(city => ({
  workOverride: city.podzialPracyOverride, tradeOverride: city.podzialHandluOverride,
  rationOverride: city.poziomRacjiOverride, ration: city.poziomRacji, food: city.magazynZywnosci,
  policy: policy(city, legacy.loaded),
}));
const legacyTick = runEconomy(legacy.loaded).map(asRow);
assert.ok(legacy.raw.cities.every(c => !('podzialPracy' in c) && !('poziomRacji' in c)));
assert.ok(legacyInputs.every(c => c.workOverride === false && c.tradeOverride === false && c.rationOverride === false && c.food === 0));
assert.equal(legacyTick[0].toBuild, legacyTick[1].toBuild);
assert.equal(legacyTick[0].rationCost, legacyTick[1].rationCost);

const workingInput = makePair();
workingInput[0].okolicaTryb = 'reczny';
workingInput[0].okolicaReczne = { '4,3': 1 };
workingInput[1].okolicaTryb = 'auto';
const working = roundtrip(workingInput);
assert.deepEqual(working.loaded.cities.map(city => city.okolicaTryb), ['reczny', 'auto']);
assert.deepEqual(working.loaded.cities[0].okolicaReczne, { '4,3': 1 });
const workingTick = runEconomy(working.loaded).map(asRow);
assert.ok(workingTick[0].work < workingTick[1].work && workingTick[0].food < workingTick[1].food);

const siegeInput = makePair().map(city => Object.assign(city, { oblegane: true, garnizon: 1 }));
siegeInput[0].magazynZywnosci = { aktualny: 8.5, pojemnosc: 100 };
siegeInput[1].magazynZywnosci = 2.5;
const normalFoodInput = siegeInput.map(city => ({ ...city, oblegane: false, wzrostUlamkowy: 0.375 }));
const normalFood = roundtrip(normalFoodInput);
const normalFoodTick = runEconomy(normalFood.loaded).map(asRow);
assert.deepEqual(normalFoodTick.map(t => t.bufferInTick), [0.375, 0.375]);
assert.deepEqual(normalFood.loaded.cities.map(city => city.magazynZywnosci), [8.5, 2.5]);
const siege = roundtrip(siegeInput);
const storedBeforeSiege = siege.loaded.cities.map(city => city.magazynZywnosci);
const siegeTick = runEconomy(siege.loaded).map(asRow);
assert.deepEqual(storedBeforeSiege, [8.5, 2.5]);
assert.deepEqual(siegeTick.map(t => t.bufferInTick), [4.5, 0]);
assert.deepEqual(siegeTick.map(t => t.starving), [false, true]);
assert.deepEqual(siege.loaded.cities.map(city => city.magazynZywnosci), [4.5, 0]);

for (const q of [3, 11]) {
  for (const [dq, dr] of [[1, 0], [1, -1], [0, -1]]) map.hexes[(q + dq) + ',' + (3 + dr)].terenBazowy = 'wzgorza';
  for (const [dq, dr] of [[-1, 0], [-1, 1], [0, 1]]) map.hexes[(q + dq) + ',' + (3 + dr)].terenBazowy = 'laka';
}
const focusedTick = runEconomy(modern.loaded).map(asRow);
assert.ok(focusedTick[0].work > focusedTick[1].work && focusedTick[0].food < focusedTick[1].food);

const digest = createHash('sha256');
for (const [path, content] of [...raw.entries()].sort(([a], [b]) => a.localeCompare(b, 'en'))) {
  digest.update(path).update('\0').update(content).update('\0');
}
function log(label, fields) { console.log(label + ' ' + JSON.stringify(fields)); }
log('pin', { pin, node: process.version, typescript: ts.version, blobs: raw.size, sourceDigest: digest.digest('hex'), mutant,
  mainLines: { snapshot: line(snapshotCity), restore: line(restoreCities), metadata: [...savedMaps, savedImproveMap].map(line), restoredMetadata: [...restoreMaps, upgradeBuild, ...restoreImprove].map(line) } });
log('local-settings-in-json', modern.raw.cities.map(c => Object.fromEntries(
  Object.keys(localSettings(false)).filter(k => k in c).map(k => [k, c[k]]))));
log('normal-after-real-restore', current);
log('focus-and-ration-resolvers-after-real-restore', observedPolicy);
log('focus-after-real-broadcast', policiesAfterBroadcast);
log('ration-after-real-broadcast', afterBroadcast);
log('auto-working-on-symmetric-mixed-terrain-after-focus-broadcast', focusedTick);
log('manual-vs-auto-worked-tiles-after-restore', { manualAssignments: working.loaded.cities[0].okolicaReczne, workingTick });
log('legacy-missing-city-and-owner-settings', { restored: legacyInputs, tick: legacyTick });
log('legacy-food-bag-and-modern-food-scalar', { raw: siege.raw.cities.map(c => c.magazynZywnosci), storedBeforeSiege, siegeTick, normalFoodTick });
if (current[0].toBuild !== 8 || current[0].toPool !== 0 || current[1].toBuild !== 4 || current[1].toPool !== 4) {
  console.error('D3-LOCAL-WORK-PARITY-FAIL: preserved override must route more work to local construction');
  process.exitCode = 1;
} else {
  console.log('D3-LOCAL-WORK-PARITY-PASS');
}

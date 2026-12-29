'use strict';

// F1038 #9: isolated regression against the checked-out source.
// Uses only a synthetic four-unit fixture. It does not open a campaign save,
// start the game, or claim to reproduce the historical private-save result.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const cp = require('node:child_process');

const REPO = process.env.HP_TEST_REPO || path.resolve(__dirname, '../..');
const HISTORICAL = '0572dd5f35c7035dfd001544c323767c46f65689';
const CURRENT = git('rev-parse', 'HEAD');
function git(...args) {
  return cp.execFileSync('git', ['-C', REPO, ...args], {
    encoding: 'utf8', maxBuffer: 128 * 1024 * 1024,
  }).trim();
}
function source(ref, file) { return git('show', `${ref}:${file}`); }
function liveSource(file) { return fs.readFileSync(path.join(REPO, file), 'utf8'); }
const missingRefs = [HISTORICAL, CURRENT].filter(ref => {
  try { git('cat-file', '-e', `${ref}^{commit}`); return false; } catch { return true; }
});
function declaration(text, name, file) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  let found;
  const visit = n => {
    if (!found && ((ts.isFunctionDeclaration(n) && n.name?.text === name) ||
      (ts.isClassDeclaration(n) && n.name?.text === name))) found = n;
    if (!found) ts.forEachChild(n, visit);
  };
  visit(sf);
  assert.ok(found, `${name} exists in ${file}`);
  return ts.transpileModule(found.getText(sf).replace(/^export\s+/, ''), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
  }).outputText;
}
function declHash(ref, file, name) {
  const code = declaration(source(ref, file), name, file);
  const crypto = require('node:crypto');
  return crypto.createHash('sha256').update(code).digest('hex');
}

let sourceComparison;
if (missingRefs.length) {
  sourceComparison = { status: 'SKIP_HISTORICAL_COMPARISON', missingRefs };
} else {
  const hpFunctions = ['unitHealth', 'activeBattleHpMultiplier', 'effectiveRuntimeUnitMaxHp',
    'syncRuntimeUnitHpState', 'syncAllRuntimeUnitHpState', 'newGameParamsForLoad'];
  const hpFunctionHashes = hpFunctions.map(name => ({ name,
    historicalF1015: declHash(HISTORICAL, 'gra/src/main.ts', name),
    currentCheckout: declHash(CURRENT, 'gra/src/main.ts', name),
  }));
  const historicalCards = JSON.parse(source(HISTORICAL, 'gra/data/units.json'));
  const currentCards = JSON.parse(source(CURRENT, 'gra/data/units.json'));
  assert.equal(historicalCards.length, 75);
  assert.equal(currentCards.length, 75);
  const cardHp = cards => new Map(cards.map(c => [c.Jednostka, c.health]));
  const oldHp = cardHp(historicalCards), newHp = cardHp(currentCards);
  assert.deepEqual([...oldHp.keys()].sort(), [...newHp.keys()].sort(), 'same 75 card names');
  const hpDifferences = [...oldHp].filter(([name, hp]) => newHp.get(name) !== hp)
    .map(([name, oldValue]) => ({ name, historical: oldValue, current: newHp.get(name) }));
  sourceComparison = { status: 'PASS_READ_ONLY_F1015_TO_CURRENT_CHECKOUT', functionHashes: hpFunctionHashes,
    allSixFunctionBodiesIdentical: hpFunctionHashes.every(x => x.historicalF1015 === x.currentCheckout),
    historicalCardCount: historicalCards.length, currentCardCount: currentCards.length,
    cardHpDifferences: hpDifferences };
}

// Extract exact current implementations and run them inside a small isolated VM.
const main = liveSource('gra/src/main.ts');
const stats = liveSource('gra/src/game/unit-card-stats.ts');
const pace = liveSource('gra/src/game/battle-length.ts');
const save = liveSource('gra/src/game/save.ts');
const liveCards = JSON.parse(liveSource('gra/data/units.json'));
const sandbox = vm.createContext({ Math, Number, JSON, Object, Array, Map, Set,
  SAVE_VERSION: 3, units: [], _gameSeed: 1, HUMAN_OWNER_PRIMARY: 0, DEFAULT_WORLD_DENSITY: {},
  normFieldVal: (v, d) => Number.isFinite(Number(v)) ? Number(v) : d,
  unitDefFor: u => liveCards.find(c => c.Jednostka === u.typeId) || {},
  unitParametryBonusFrac: () => 0, veteranCombatBonusFrac: () => 0,
  isValidMapSnapshot: () => false, normalizeAmbushField: () => {},
  migrateLegacyFarmsOnForestInSave: () => {},
  mapQualityTierFromSave: () => 'medium', bundledMapQualityPreset: () => ({ renderQuality: 'medium', mapDetailQuality: 'medium' }),
  defaultMiastaPanstwaFromMapLabel: () => 6, defaultCivTypesFromMapLabel: () => 4,
  qualityTierToLabel: String, defaultLandFractionPercentForTyp: () => 30,
});
function install(text, file, name) {
  vm.runInContext(declaration(text, name, file) + `\nglobalThis[${JSON.stringify(name)}] = ${name};`, sandbox);
}
for (const n of ['roundCardStat']) install(stats, 'unit-card-stats.ts', n);
install(liveSource('gra/src/game/civ-bonuses.ts'), 'civ-bonuses.ts', 'applyMultiplier');
install(stats, 'unit-card-stats.ts', 'effectiveMaxHp');
install(pace, 'battle-length.ts', 'battleLengthMultiplier');
install(main, 'main.ts', 'unitHealth');
install(main, 'main.ts', 'activeBattleHpMultiplier');
install(main, 'main.ts', 'effectiveRuntimeUnitMaxHp');
install(main, 'main.ts', 'syncRuntimeUnitHpState');
install(main, 'main.ts', 'syncAllRuntimeUnitHpState');
install(main, 'main.ts', 'newGameParamsForLoad');
install(save, 'save.ts', 'setAwareReplacer');
install(save, 'save.ts', 'readVersion');
install(save, 'save.ts', 'IncompatibleSaveFormatError');
install(save, 'save.ts', 'serializeGame');
install(save, 'save.ts', 'deserializeGame');
sandbox._menuAdvanced = {};
const synthetic = {
  wersja: 3, tura: 1, seed: 1,
  meta: { newGameParams: { civId: 'test-fixture', advanced: {} } },
  units: [
    { id: 'synthetic-1', typeId: 'Wojownik', hp: 3 },
    { id: 'synthetic-2', typeId: 'Wojownik', hp: 5 },
    { id: 'synthetic-3', typeId: 'Wojownik', hp: 7 },
    { id: 'synthetic-4', typeId: 'Wojownik', hp: 0 },
  ],
};
const paces = [
  { name: 'legacy-missing-pace', field: undefined, multiplier: 1 },
  { name: 'legacy-missing-params', field: undefined, multiplier: 1 },
  { name: 'explicit-x1', field: 'krotka', multiplier: 1 },
  { name: 'explicit-x2', field: 'normalna', multiplier: 2 },
  { name: 'explicit-x4', field: 'dluga', multiplier: 4 },
];
const tests = [];
for (const p of paces) {
  const input = JSON.parse(JSON.stringify(synthetic));
  if (p.name === 'legacy-missing-pace') delete input.meta.newGameParams.advanced.battleLengthPace;
  if (p.name === 'legacy-missing-params') delete input.meta.newGameParams;
  if (p.field !== undefined) input.meta.newGameParams.advanced.battleLengthPace = p.field;
  const params = sandbox.newGameParamsForLoad(input);
  assert.equal(sandbox.battleLengthMultiplier(params.advanced?.battleLengthPace), p.multiplier);
  sandbox._menuAdvanced = params.advanced || {};
  sandbox.units = input.units.map(u => ({ ...u }));
  sandbox.syncAllRuntimeUnitHpState();
  const originalUnits = input.units.map(u => ({ id: u.id, hp: u.hp }));
  const before = sandbox.units.map(u => ({ id: u.id, hp: u.hp, hpMax: u.hpMax }));
  const restored = sandbox.deserializeGame(sandbox.serializeGame({ ...input, units: sandbox.units }));
  sandbox._menuAdvanced = sandbox.newGameParamsForLoad(restored).advanced || {};
  sandbox.units = restored.units.map(u => ({ ...u }));
  sandbox.syncAllRuntimeUnitHpState();
  assert.equal(sandbox.units.length, 4);
  for (let i = 0; i < 4; i++) {
    assert.equal(sandbox.units[i].hp, originalUnits[i].hp, `${p.name}: exact original HP survives serialize/deserialize`);
    assert.equal(sandbox.units[i].hp, before[i].hp, `${p.name}: current HP survives serialize/deserialize`);
    assert.equal(sandbox.units[i].hpMax, before[i].hpMax, `${p.name}: max HP is recomputed consistently`);
    assert.ok(sandbox.units[i].hp < sandbox.units[i].hpMax, `${p.name}: synthetic unit remains wounded`);
    assert.ok(sandbox.units[i].hp >= 0, `${p.name}: HP remains nonnegative`);
  }
  tests.push({ pace: p.name, multiplier: p.multiplier, syntheticWoundedUnits: 4, status: 'PASS' });
}
const result = {
  status: missingRefs.length ? 'BLOCKED_REQUIRED_HISTORICAL_COMPARISON' : 'PASS_ISOLATED_SYNTHETIC_FIXTURE_ONLY',
  syntheticFixtureStatus: 'PASS',
  commits: { historicalF1015: HISTORICAL, currentCheckout: CURRENT },
  liveSourceCheckout: git('rev-parse', 'HEAD'),
  historicalEvidence: {
    reportStatus: 'PASS_ISOLATED_F1015_LEGACY_AND_EXPLICIT_PACE_COPIES',
    reportStates: 'four authentic wounded units; missing pace ×1 and in-memory clone cases ×1/×2/×4',
    saveOpenedOrReplayed: false,
  },
  sourceComparison,
  isolatedCurrentCodeTest: { fixture: 'synthetic four-unit object fixture; no campaign save', cases: tests,
    exercised: ['newGameParamsForLoad', 'battleLengthMultiplier', 'HP sync functions', 'serializeGame', 'deserializeGame'],
    limitations: ['not browser storage or rendered game', 'fixture values are synthetic', 'no historical save bytes were read'] },
};
if (!missingRefs.length) {
  assert.equal(result.sourceComparison.allSixFunctionBodiesIdentical, true);
  assert.deepEqual(result.sourceComparison.cardHpDifferences, []);
} else if (process.env.HP_ALLOW_SYNTHETIC_ONLY !== '1') {
  process.exitCode = 1;
}
console.log(JSON.stringify(result, null, 2));

'use strict';
/**
 * Regression for a capped civ count producing the same menu value twice.
 * Covers the real menu builder and extracted production consumers used to keep,
 * save, restore, and re-clamp the selected value when the epoch changes.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const ts = require('typescript');

const GRA = path.resolve(__dirname, '..');
const TMP = path.join(GRA, '..', 'tmp', 'op12d');
fs.mkdirSync(TMP, { recursive: true });
const entry = path.join(TMP, 'entry.cjs');
const bundlePath = path.join(TMP, 'bundle.cjs');
const flowPath = path.join(GRA, 'src/ui/newGameFlow.ts');
fs.writeFileSync(entry, `
const M = require(${JSON.stringify(path.join(GRA, 'src/map/newGameMapDefaults.ts'))});
const C = require(${JSON.stringify(path.join(GRA, 'data/civs.json'))});
module.exports = { ...M, civs: C.cywilizacje };
`);
esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: bundlePath, logLevel: 'silent' });
const M = require(bundlePath);

function extractFunction(name) {
  const source = fs.readFileSync(flowPath, 'utf8');
  const sf = ts.createSourceFile(flowPath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const node = sf.statements.find(s => ts.isFunctionDeclaration(s) && s.name?.text === name);
  assert.ok(node, `production function ${name} exists`);
  return source.slice(node.pos, node.end);
}
const productionUiFunctions = [
  'function civRosterRows',
  'function syncCivTypesOptions',
  'function applySettingLabel',
  'function applySettingFromPrefs',
  'function saveNewGamePrefs',
].map(name => extractFunction(name.replace(/^function /, ''))).join('\n');
const productionUiJs = ts.transpileModule(productionUiFunctions, { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText;
const buildHarness = new Function(
  'civTypesMenuForMapLabel', 'gameData', 'SETT', 'getPrefsStorage', 'NEWGAME_PREFS_KEY',
  'prefsDirty', 'selEpoch', 'selCiv', 'advOpts', 'selAiCivIds',
  `${productionUiJs}\nreturn { syncCivTypesOptions, applySettingLabel, applySettingFromPrefs, saveNewGamePrefs, setEpoch(e) { selEpoch = e; }, epoch() { return selEpoch; }, dirty() { return prefsDirty; } };`,
);

let passed = 0;
function check(cond, message) { assert.ok(cond, message); passed++; }
const epochs = ['kamien', 'braz', 'zelazo'];
const pool = { kamien: 8, braz: 14, zelazo: 15 };
// Effective expectations after the August max+1 / pool-cap decision and FALA 183's 8×8 default.
const cases = [
  ['Malenki', 'kamien', [2,3,5]], ['Malenki', 'braz', [3,4,6]], ['Malenki', 'zelazo', [3,4,6]],
  ['Mały', 'kamien', [3,4,6]], ['Mały', 'braz', [4,5,7]], ['Mały', 'zelazo', [4,5,7]],
  ['Standardowy', 'kamien', [4,5,7]], ['Standardowy', 'braz', [5,6,8]], ['Standardowy', 'zelazo', [5,6,8]],
  ['Duży', 'kamien', [5,6,8]], ['Duży', 'braz', [8,9,11]], ['Duży', 'zelazo', [9,10,12]],
  ['Ogromny', 'kamien', [6,7,8]], ['Ogromny', 'braz', [10,11,13]], ['Ogromny', 'zelazo', [11,12,14]],
  ['Super Huge', 'kamien', [7,8,8]], ['Super Huge', 'braz', [12,13,14]], ['Super Huge', 'zelazo', [13,14,15]],
];
for (const epoch of epochs) check(M.maxCivTypesForStartEpoch(epoch, M.civs) === pool[epoch], `${epoch} actual roster pool is ${pool[epoch]}`);
for (const [map, epoch, expected] of cases) {
  const triple = M.civTypesTripleForMapLabel(map, epoch);
  check([triple.min, triple.default, triple.max].join(',') === expected.join(','), `${map}/${epoch} limits remain ${expected.join('/')}`);
  check(M.defaultCivTypesFromMapLabel(map, epoch) === expected[1], `${map}/${epoch} default remains ${expected[1]}`);
  const menu = M.civTypesMenuForMapLabel(map, epoch, M.civs);
  const expectedMax = ['Standardowy', 'Duży', 'Ogromny', 'Super Huge'].includes(map) ? pool[epoch] : expected[2];
  const expectedOptions = [...new Set([String(expected[0]), String(expected[1]), String(expectedMax)])];
  check(menu.opts.join(',') === expectedOptions.join(','), `${map}/${epoch} unique options ${expectedOptions.join('/')}`);
  check(menu.opts.length === new Set(menu.opts).size, `${map}/${epoch} has no repeated option`);
  check(menu.domyslny === menu.opts.indexOf(String(expected[1])), `${map}/${epoch} default index still selects ${expected[1]}`);
  check(Number(menu.opts.at(-1)) <= pool[epoch], `${map}/${epoch} menu stays within epoch pool`);
}

// Exercise the exact production sync/prefs functions from newGameFlow.ts without importing/rendering UI.
const SETT = [
  { key: 'map_size', opts: ['Super Huge'], descs: [''], idx: 0 },
  { key: 'civ_types_count', opts: ['7', '8', '8'], descs: ['', '', ''], idx: 2 },
];
let savedPayload = null;
const storage = { setItem(key, value) { check(key === 'wizard-prefs', 'prefs write uses expected key'); savedPayload = JSON.parse(value); } };
const harness = buildHarness(
  M.civTypesMenuForMapLabel,
  () => ({ civs: { cywilizacje: M.civs } }),
  SETT,
  () => storage,
  'wizard-prefs',
  true,
  'kamien',
  'rzymianie',
  {},
  [],
);
harness.syncCivTypesOptions();
const civRow = SETT.find(row => row.key === 'civ_types_count');
check(civRow.opts.join(',') === '7,8', 'sync replaces legacy duplicate option list');
check(civRow.idx === 1 && civRow.opts[civRow.idx] === '8', 'sync preserves selected count by value');
harness.saveNewGamePrefs();
check(savedPayload.settingLabels.civ_types_count === '8', 'save records selected count label');
check(savedPayload.settings.civ_types_count === 1, 'save records the unique option index');
check(harness.dirty() === false, 'successful save clears dirty state');

civRow.idx = 0;
harness.applySettingFromPrefs(savedPayload, 'map_size');
harness.syncCivTypesOptions();
harness.applySettingFromPrefs(savedPayload, 'civ_types_count');
check(civRow.opts[civRow.idx] === '8', 'saved configuration restores selected value after menu rebuild');

harness.setEpoch('braz');
harness.syncCivTypesOptions();
check(civRow.opts.join(',') === '12,13,14', 'epoch change updates available menu options');
check(civRow.opts[civRow.idx] === '12', 'epoch change clamps prior 8 into new range');
harness.setEpoch('kamien');
harness.syncCivTypesOptions();
check(civRow.opts.join(',') === '7,8', 'returning to Stone restores deduplicated options');
check(civRow.opts[civRow.idx] === '8', 'returning to Stone clamps selection to epoch maximum');

// Legacy index-only prefs remain restorable when no saved label exists.
civRow.idx = 0;
harness.applySettingFromPrefs({ settings: { civ_types_count: 1 } }, 'civ_types_count');
check(civRow.opts[civRow.idx] === '8', 'legacy index-only preferences restore the same count');

// The city-state menu is outside the civ-only dedupe change and stays byte-for-byte identical.
const mp = M.miastaPanstwaMenuForMapLabel('Super Huge');
check(mp.opts.join(',') === '8,9,9', 'city-state menu unchanged by civ-only deduplication');

console.log(`PASS ${passed} assertions: 18 size/epoch cases, production selection/save/restore/epoch sync, and city-state non-interference`);

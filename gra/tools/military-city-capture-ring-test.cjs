'use strict';

/** Regression coverage for ownership attribution when a captured city's owner changes. */
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA = path.resolve(__dirname, '..');
const ENTRY = path.join(__dirname, '.military-city-capture-ring-entry.ts');
const BUNDLE = path.join(__dirname, '.military-city-capture-ring-bundle.cjs');
fs.writeFileSync(ENTRY, `export { cityClaimedHexKeys, cityTerritoryRadius, territoryNodeAt, territoryOwnerAt } from '../src/map/territory';\nexport { applyCityCaptureTerritory, snapshotCityCaptureTerritory } from '../src/game/city-capture-territory';\n`);
try {
  esbuild.buildSync({ entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    loader: { '.ts': 'ts', '.json': 'json' }, outfile: BUNDLE, absWorkingDir: GRA, logLevel: 'silent' });
} catch (err) {
  console.error('territory bundle failed:', err.message || err);
  process.exit(1);
}

const { cityClaimedHexKeys, cityTerritoryRadius, territoryNodeAt, territoryOwnerAt,
  applyCityCaptureTerritory, snapshotCityCaptureTerritory } = require(BUNDLE);
let passed = 0;
let failed = 0;
function check(condition, message) {
  if (condition) passed++;
  else { failed++; console.error('FAIL:', message); }
}

const target = { q: 0, r: 0, pop: 11, level: 1, ownerId: 1, cityId: 'captured' };
const sibling = { q: 10, r: 0, pop: 10, level: 1, ownerId: 1, cityId: 'sibling' };
const thirdParty = { q: 20, r: 0, pop: 10, level: 1, ownerId: 2, cityId: 'third-party' };
const protectedFort = {
  q: 0, r: 5, pop: 0, level: 1, ownerId: 3, isFort: true,
  shieldsHex: (q, r, ownerId) => q === 1 && r === 5 && ownerId === 3,
};
const before = [target, sibling, thirdParty, protectedFort];
const candidates = ['0,10', '10,0', '16,0', '1,5', '0,11'];
const ownedByCapturedCity = cityClaimedHexKeys('captured', candidates, before);
check(ownedByCapturedCity.has('0,10'), 'captured city claims its actual pre-capture overlap hex');
check(!ownedByCapturedCity.has('10,0'), 'closer same-owner city keeps its own overlapping hex');
check(!ownedByCapturedCity.has('16,0'), 'closer third-party city keeps its territory');
check(!ownedByCapturedCity.has('1,5'), 'fort shield keeps its own improved hex');
check(territoryNodeAt(0, 10, before)?.cityId === 'captured', 'claim attribution returns the same city that won the territory rule');
check(territoryOwnerAt(0, 10, before) === 1, 'owner API still returns the winning city owner');

const capturedAfter = { ...target, ownerId: 4, pop: 10, captureTerritoryRadius: cityTerritoryRadius(target) };
const after = [capturedAfter, sibling, thirdParty, protectedFort];
check(cityTerritoryRadius({ q: 0, r: 0, pop: 10, level: 1 }) === 10,
  'population loss across pop 11 shrinks the normal radius to 10');
check(cityTerritoryRadius(capturedAfter) === 11,
  'conquest retains the pre-capture radius through the population loss');
check(territoryOwnerAt(0, 11, after) === 4,
  'a formerly owned outer-ring hex now belongs to the conqueror');
check(territoryOwnerAt(10, 0, after) === 1,
  'the sibling city still owns its closer overlapping hex after conquest');
check(territoryOwnerAt(16, 0, after) === 2,
  'the third party still owns its closer overlapping hex after conquest');
check(territoryOwnerAt(1, 5, after) === 3,
  'the fort shield remains with its fort owner after conquest');

const capturedCity = { id: 'captured', q: 0, r: 0, population: 11, ownerId: 1 };
const snapshot = snapshotCityCaptureTerritory(capturedCity, candidates, before);
const placed = new Map([
  ['0,10', ['farm']], ['10,0', ['road']], ['16,0', ['mine']], ['1,5', ['farm']], ['0,11', ['woodcutter']],
]);
const improvementOwners = new Map([['0,10', 1], ['10,0', 1], ['16,0', 2], ['1,5', 3], ['0,11', 1]]);
capturedCity.population = 10;
capturedCity.ownerId = 4;
applyCityCaptureTerritory(capturedCity, 1, 4, snapshot, placed, improvementOwners);
check(capturedCity.captureTerritoryRadius === 11,
  'the transfer helper persists the captured city pre-loss territory radius');
check(JSON.parse(JSON.stringify(capturedCity)).captureTerritoryRadius === 11,
  'a city JSON save/load roundtrip retains its captured territory radius');
check(improvementOwners.get('0,10') === 4,
  'an improvement on a hex actually claimed by the captured city transfers');
check(improvementOwners.get('10,0') === 1,
  'an improvement in the radius but claimed by a sibling city does not transfer');
check(improvementOwners.get('16,0') === 2,
  'a third-party improvement remains with its owner');
check(improvementOwners.get('1,5') === 3,
  'a fort-owned improvement remains with the fort owner');
check(improvementOwners.get('0,11') === 4,
  'an improvement on the outer pre-capture ring transfers after population loss');

const main = fs.readFileSync(path.join(GRA, 'src', 'main.ts'), 'utf8');
const cities = fs.readFileSync(path.join(GRA, 'src', 'game', 'cities.ts'), 'utf8');
const save = fs.readFileSync(path.join(GRA, 'src', 'game', 'save.ts'), 'utf8');
check(/function snapshotCityCaptureTerritory\(/.test(main), 'main snapshots actual territory before armed capture');
check(/applyCapturedCityTerritory\(city, oldOwner, city\.ownerId, captureTerritory\)/.test(main),
  'battle, storm, and empty-city capture share territory transfer');
check(/applyCapturedCityTerritory\(city, oldOwner, newOwner, captureTerritory\)/.test(main),
  'siege surrender applies the same territory transfer');
const battleStart = main.indexOf('function applyCityCaptureToMap(');
const battleEnd = main.indexOf('let cityCaptureRenderSyncFramePending', battleStart);
const battleBody = main.slice(battleStart, battleEnd);
check(battleBody.indexOf('snapshotCityCaptureTerritory(city)') < battleBody.indexOf('applyCityCaptureAfterBattle(')
  && battleBody.indexOf('applyCityCaptureAfterBattle(') < battleBody.indexOf('applyCapturedCityTerritory('),
  'battle snapshot precedes population loss and transfer follows ownership change');
const surrenderStart = main.indexOf('function resolveSiegeSurrender(');
const surrenderEnd = main.indexOf('function endMapSiege(', surrenderStart);
const surrenderBody = main.slice(surrenderStart, surrenderEnd);
check(surrenderBody.indexOf('snapshotCityCaptureTerritory(city)') < surrenderBody.indexOf('applyCapturePopulationLoss(')
  && surrenderBody.indexOf('applyCapturePopulationLoss(') < surrenderBody.indexOf('city.ownerId = newOwner')
  && surrenderBody.indexOf('city.ownerId = newOwner') < surrenderBody.indexOf('applyCapturedCityTerritory('),
  'surrender snapshot precedes population loss and transfer follows ownership change');
check(/captureTerritoryRadius\?: number/.test(cities), 'capture radius is optional and compatible with old city saves');
check(/cities: City\[\]/.test(save) && /obj\.cities as City\[\]/.test(save),
  'the existing city save/load payload preserves the optional capture radius without a format bump');
const cessionStart = main.indexOf('function transferCityByTreaty(');
const cessionEnd = cessionStart >= 0 ? main.indexOf('\n    }\n', cessionStart) : -1;
check(cessionStart >= 0 && cessionEnd > cessionStart
  && !/applyCapturedCityTerritory/.test(main.slice(cessionStart, cessionEnd)),
  'peaceful city cession does not use the military transfer hook');

console.log(`=== military-city-capture-ring-test: ${passed} passed, ${failed} failed ===`);
process.exit(failed > 0 ? 1 : 0);

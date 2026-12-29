'use strict';

// Offline input/measurement contract for a host-side public-UI scenario.
// The save is supplied as a command-line file path; this runner never invents
// or mutates a save and never claims a browser transaction from offline data.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK04/G35/OP/EMPIRE-INPUT/01';
const EXPECTED_COUNTS = new Set([12, 42]);

function check(ok, message) {
  if (!ok) throw new Error(message);
}

function sha256(bytes) {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

function cityIdentity(city, index) {
  check(city && typeof city === 'object' && !Array.isArray(city), `city[${index}] is not an object`);
  const rawId = city.id ?? city.cityId;
  check(typeof rawId === 'string' || (typeof rawId === 'number' && Number.isFinite(rawId)), `city[${index}] has no scalar id`);
  const id = String(rawId);
  check(id.trim().length > 0, `city[${index}] has an empty id`);
  return { id, name: typeof city.name === 'string' ? city.name : null, ownerId: city.ownerId ?? null };
}

function validateSave(save, expectedCount) {
  check(save && typeof save === 'object' && !Array.isArray(save), 'save root must be a JSON object');
  check(Array.isArray(save.cities), 'save.cities is missing or is not an array');
  const cities = save.cities.map(cityIdentity);
  const seen = new Set();
  for (const city of cities) {
    check(!seen.has(city.id), `duplicate city id: ${city.id}`);
    seen.add(city.id);
  }
  const expected = expectedCount ?? save.empireInput?.expectedCityCount;
  check(EXPECTED_COUNTS.has(expected), 'expected city count must be 12 or 42 (argument or empireInput.expectedCityCount)');
  check(cities.length === expected, `city count mismatch: expected ${expected}, found ${cities.length}`);
  return { expectedCityCount: expected, cities };
}

function finiteRecord(value, label) {
  check(value && typeof value === 'object' && !Array.isArray(value), `${label} must be an object of numeric entries`);
  const result = {};
  for (const [key, amount] of Object.entries(value)) {
    check(key.length > 0 && Number.isFinite(amount), `${label}.${key} must be finite`);
    result[key] = amount;
  }
  return result;
}

// Verifies an observed before/after resource snapshot against the action's
// declared debit and counter increments. The `costs` map contains per-action
// totals (positive values); `counters` contains expected accepted-order counts.
function validateTransition(before, after, expected) {
  check(before && after && expected, 'before, after and expected transition are required');
  const bCosts = finiteRecord(before.costs, 'before.costs');
  const aCosts = finiteRecord(after.costs, 'after.costs');
  const costs = finiteRecord(expected.costs, 'expected.costs');
  const bCounters = finiteRecord(before.counters, 'before.counters');
  const aCounters = finiteRecord(after.counters, 'after.counters');
  const counters = finiteRecord(expected.counters, 'expected.counters');
  for (const key of new Set([...Object.keys(bCosts), ...Object.keys(aCosts), ...Object.keys(costs)])) {
    const delta = (aCosts[key] ?? 0) - (bCosts[key] ?? 0);
    check(Math.abs(delta + (costs[key] ?? 0)) < 1e-9, `cost difference for ${key}: expected debit ${costs[key] ?? 0}, observed ${-delta}`);
  }
  for (const key of new Set([...Object.keys(bCounters), ...Object.keys(aCounters), ...Object.keys(counters)])) {
    const delta = (aCounters[key] ?? 0) - (bCounters[key] ?? 0);
    check(delta === (counters[key] ?? 0), `counter difference for ${key}: expected ${counters[key] ?? 0}, observed ${delta}`);
  }
  return { costs: Object.fromEntries([...new Set([...Object.keys(bCosts), ...Object.keys(aCosts)])].map(k => [k, { before: bCosts[k] ?? 0, after: aCosts[k] ?? 0, debit: (bCosts[k] ?? 0) - (aCosts[k] ?? 0) }])), counters: Object.fromEntries([...new Set([...Object.keys(bCounters), ...Object.keys(aCounters)])].map(k => [k, { before: bCounters[k] ?? 0, after: aCounters[k] ?? 0, delta: (aCounters[k] ?? 0) - (bCounters[k] ?? 0) }])) };
}

function parseArgs(argv) {
  const args = { mode: null, file: null, expectedCount: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--contract-check') args.mode = 'contract-check';
    else if (argv[i] === '--file') args.file = argv[++i];
    else if (argv[i] === '--expected-cities') args.expectedCount = Number(argv[++i]);
    else throw new Error(`unknown argument: ${argv[i]}`);
  }
  return args;
}

function contractCheck() {
  const makeSave = n => ({ wersja: 3, cities: Array.from({ length: n }, (_, i) => ({ id: `city-${i + 1}`, name: `Miasto ${i + 1}`, ownerId: 0 })) });
  const good = validateSave(makeSave(12), 12);
  check(good.cities.length === 12, '12-city positive contract failed');
  check(validateSave(makeSave(42), 42).cities.length === 42, '42-city positive contract failed');
  let missingRejected = false;
  try { validateSave({ wersja: 3 }, 12); } catch (e) { missingRejected = /save\.cities/.test(e.message); }
  check(missingRejected, 'negative missing-cities input was not rejected');
  let duplicateRejected = false;
  const duplicated = makeSave(12); duplicated.cities[11].id = duplicated.cities[0].id;
  try { validateSave(duplicated, 12); } catch (e) { duplicateRejected = /duplicate city id/.test(e.message); }
  check(duplicateRejected, 'negative duplicate-city input was not rejected');
  let costDifferenceRejected = false;
  try {
    validateTransition({ costs: { gold: 100 }, counters: { queued: 0 } }, { costs: { gold: 79 }, counters: { queued: 12 } }, { costs: { gold: 20 }, counters: { queued: 12 } });
  } catch (e) { costDifferenceRejected = /cost difference/.test(e.message); }
  check(costDifferenceRejected, 'negative cost-difference input was not rejected');
  const validTransition = validateTransition({ costs: { gold: 100 }, counters: { queued: 0 } }, { costs: { gold: 80 }, counters: { queued: 12 } }, { costs: { gold: 20 }, counters: { queued: 12 } });
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', positiveCityCounts: [12, 42], missingCitiesRejected: true, duplicateCityIdsRejected: true, costDifferenceRejected: true, validTransition }, null, 2) + '\n');
}

function readInput(file, expectedCount) {
  check(file, 'usage: node runner.cjs --file <absolute-save-path> --expected-cities 12|42');
  const absolute = path.resolve(file);
  check(path.isAbsolute(absolute) && fs.existsSync(absolute) && fs.statSync(absolute).isFile(), `save file is missing or not a file: ${absolute}`);
  const bytes = fs.readFileSync(absolute);
  let save;
  try { save = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')); } catch (e) { throw new Error(`save JSON parse failed: ${e.message}`); }
  const identity = validateSave(save, expectedCount);
  return { absolute, bytes: bytes.length, sha256: sha256(bytes), identity, save };
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.mode === 'contract-check') return contractCheck();
  const input = readInput(args.file, args.expectedCount);
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: 'INPUT_READY_HOST_UI_REQUIRED', input: { file: input.absolute, bytes: input.bytes, sha256: input.sha256 }, scenario: { expectedCityCount: input.identity.expectedCityCount, uniqueCityCount: input.identity.cities.length, cities: input.identity.cities }, uiActionPerformed: false, costCounterCapture: 'requires public-UI host run' }, null, 2) + '\n');
}

try { main(); } catch (e) {
  process.stderr.write(`${TASK_KEY} BLOCK: ${e.message}\n`);
  process.exitCode = 78;
}

module.exports = { validateSave, validateTransition };

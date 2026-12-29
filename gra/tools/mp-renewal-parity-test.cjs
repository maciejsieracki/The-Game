'use strict';

/**
 * Bounded owner-routing regression for the real `advanceCityEconomy` phase path.
 * It runs two isolated, deterministic owner fixtures through the same source tick,
 * with the same live roster, paid-order reservation, hard-mode regen and healing.
 * This does NOT execute a real AI controller or UI/end-turn orchestration.
 * Run from gra/: node tools/mp-renewal-parity-test.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const esbuild = require('esbuild');

const GRA = path.resolve(__dirname, '..');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'mp-renewal-parity-'));
const entry = path.join(temp, 'entry.ts');
const bundle = path.join(temp, 'bundle.cjs');
fs.writeFileSync(entry, `
export { advanceCityEconomy } from ${JSON.stringify(path.join(GRA, 'src/game/turn-economy.ts'))};
export { generateMap } from ${JSON.stringify(path.join(GRA, 'src/map/generator.ts'))};
export { foundCityAt, canFoundCity } from ${JSON.stringify(path.join(GRA, 'src/game/cities.ts'))};
export { cityManpowerMax, civManpowerMatrixMults, empireManpowerLedger, unitManpowerCostForType } from ${JSON.stringify(path.join(GRA, 'src/game/manpower.ts'))};
`, 'utf8');
esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, logLevel: 'silent' });
const M = require(bundle);
const data = {
  civs: require('../data/civs.json'), econParams: require('../data/econ-params.json'),
  societyParams: require('../data/society-params.json'), buildings: require('../data/buildings.json'),
  units: require('../data/units.json'), tech: require('../data/tech.json'),
};
const typeId = 'Wojownik';
const multipliers = M.civManpowerMatrixMults('chinczycy');
const cost = M.unitManpowerCostForType(typeId, 1, multipliers.maxMult, multipliers.costMult);
const hpMax = 10;
const paidOrder = { typeId, manpowerCostPaid: cost };

function fixture(ownerId, initialManpower = 0) {
  const map = M.generateMap(40, 40, 492807, 'kontynenty');
  let coords;
  for (const hex of Object.values(map.hexes)) {
    const c = hex.coords;
    if (M.canFoundCity(c.q, c.r, [], map).ok) { coords = c; break; }
  }
  assert.ok(coords, 'deterministic map has a valid city site');
  const cities = [];
  const city = M.foundCityAt(coords.q, coords.r, ownerId, cities, map, `fixture-${ownerId}`);
  assert.ok(city, 'city fixture creates');
  city.population = 10;
  city.manpower = initialManpower;
  city.oblegane = false;
  city.surowce = {};
  cities.push(city);
  const units = [
    { id: `wounded-${ownerId}`, ownerId, typeId, category: 'miecznik', hp: 8, hpMax, q: coords.q + 10, r: coords.r + 10 },
    { id: `healthy-a-${ownerId}`, ownerId, typeId, category: 'miecznik', hp: hpMax, hpMax, q: coords.q + 11, r: coords.r + 10 },
    { id: `healthy-b-${ownerId}`, ownerId, typeId, category: 'miecznik', hp: hpMax, hpMax, q: coords.q + 12, r: coords.r + 10 },
  ];
  const paidOrders = [{ ...paidOrder, ownerId }];
  const ledger = M.empireManpowerLedger(cities, units, paidOrders, ownerId, 1, multipliers.maxMult, multipliers.costMult);
  assert.equal(ledger.occupiedLiving, 3 * cost);
  assert.equal(ledger.reservedOrders, cost);
  assert.equal(ledger.maximum, M.cityManpowerMax(10, 1, multipliers.maxMult));
  assert.ok(ledger.maximum >= ledger.occupiedLiving + ledger.reservedOrders);
  return { map, city, cities, units, paidOrders, ledger, ownerId };
}

function turn(fixtureControllerRole, ownerId, initialManpower = 0) {
  const f = fixture(ownerId, initialManpower);
  const ownerCivMap = new Map([[ownerId, 'chinczycy']]);
  const occupied = new Map([[ownerId, f.ledger.occupiedLiving + f.ledger.reservedOrders]]);
  const before = {
    fixtureControllerRole, controllerExecuted: false, ownerId, cityId: f.city.id,
    turnPath: 'advanceCityEconomy', phase: 'before-owner-economy-tick',
    manpower: f.city.manpower, occupiedLiving: f.ledger.occupiedLiving,
    reservedOrders: f.ledger.reservedOrders, hp: Object.fromEntries(f.units.map(u => [u.id, u.hp])),
  };
  M.advanceCityEconomy(
    f.cities, f.map, data, 'hard', [], new Map(), new Map(), 1, new Set(), ownerCivMap, new Map(),
    () => 1, () => new Set(), undefined, new Map(), new Map(), new Map(), new Map(), () => true,
    undefined, undefined, new Map(),
    { units: f.units, getMaxHp: () => hpMax },
    new Map(), new Map(), new Map(), () => 'hard', new Map(),
    { humanOwnerIds: [0], manpowerOccupiedByOwner: occupied },
  );
  const after = {
    ...before, phase: 'after-owner-economy-tick', manpower: f.city.manpower,
    hp: Object.fromEntries(f.units.map(u => [u.id, u.hp])),
  };
  const savedAndLoaded = JSON.parse(JSON.stringify({ cities: f.cities, units: f.units, paidOrders: f.paidOrders }));
  const readback = {
    manpower: savedAndLoaded.cities[0].manpower,
    hp: Object.fromEntries(savedAndLoaded.units.map(u => [u.id, u.hp])),
    paidOrders: savedAndLoaded.paidOrders,
  };
  return { before, after, readback, occupied: f.ledger.occupiedLiving + f.ledger.reservedOrders, cost };
}

try {
  const human = turn('human-owner fixture', 0);
  const ai = turn('AI-owner fixture', 1);
  const humanAtCap = turn('human-owner fixture', 0, M.cityManpowerMax(10, 1, multipliers.maxMult) - 4 * cost);
  const aiAtCap = turn('AI-owner fixture', 1, M.cityManpowerMax(10, 1, multipliers.maxMult) - 4 * cost);
  const hpValues = run => Object.entries(run.after.hp).sort().map(([id, hp]) => [id.replace(/-[01]$/, ''), hp]);
  assert.deepEqual(hpValues(human), hpValues(ai), 'matched owner phase gives identical HP transition');
  assert.equal(human.after.manpower, ai.after.manpower, 'matched owner phase gives identical available MP');
  assert.deepEqual(Object.values(human.readback.hp), Object.values(ai.readback.hp), 'JSON state readback preserves HP transition');
  assert.deepEqual(human.readback.paidOrders.map(o => [o.typeId, o.manpowerCostPaid]), ai.readback.paidOrders.map(o => [o.typeId, o.manpowerCostPaid]), 'JSON readback preserves paid-order reservation');
  for (const run of [human, ai]) {
    assert.equal(run.before.manpower, 0, 'fixture begins with zero available MP');
    assert.equal(run.before.controllerExecuted, false, 'controller role is a fixture label only');
    assert.equal(run.before.hp[`wounded-${run.before.ownerId}`], 8, 'wounded unit begins at 8 HP');
    assert.equal(run.before.reservedOrders, cost, 'one already-paid order is reserved');
    assert.equal(run.after.hp[`wounded-${run.before.ownerId}`], 10, 'hard-mode owner phase heals the wounded unit');
    assert.equal(run.after.manpower, 0, '200 MP regeneration is spent once on two HP');
    assert.equal(run.occupied, 4 * cost, 'three living units plus one paid order remain reserved');
    assert.deepEqual(run.readback.hp, run.after.hp, 'HP fields survive the in-memory JSON readback');
    assert.equal(run.readback.manpower, run.after.manpower, 'MP field survives the in-memory JSON readback');
    assert.equal(run.readback.paidOrders.length, 1, 'paid order remains present after tick/readback');
    assert.ok(run.after.manpower + run.occupied <= M.cityManpowerMax(10, 1, multipliers.maxMult), 'available plus occupied stays within maximum');
  }
  for (const run of [humanAtCap, aiAtCap]) {
    assert.equal(run.before.manpower, M.cityManpowerMax(10, 1, multipliers.maxMult) - run.occupied, 'cap fixture starts with exactly the free room after reservations');
    assert.equal(run.after.manpower, run.before.manpower - 200, 'regen is blocked at available+occupied maximum; only 200 MP healing is deducted');
    assert.equal(run.after.hp[`wounded-${run.before.ownerId}`], 10, 'cap fixture heals two HP from already-available MP');
    assert.ok(run.after.manpower + run.occupied <= M.cityManpowerMax(10, 1, multipliers.maxMult), 'cap fixture preserves reservation invariant');
  }
  console.log(JSON.stringify({ result: 'PASS', scope: 'advanceCityEconomy owner routing only', cost,
    regular: [human, ai].map(run => ({ role: run.before.fixtureControllerRole, ownerId: run.before.ownerId,
      before: run.before, after: run.after, readback: run.readback, occupied: run.occupied })),
    reservationCap: [humanAtCap, aiAtCap].map(run => ({ role: run.before.fixtureControllerRole, ownerId: run.before.ownerId,
      beforeMp: run.before.manpower, afterMp: run.after.manpower, occupied: run.occupied,
      hpBefore: run.before.hp[`wounded-${run.before.ownerId}`], hpAfter: run.after.hp[`wounded-${run.before.ownerId}`] })),
    limitation: 'Owner roles are fixture labels; no AI controller, UI end-turn orchestration, intermediate B1/B2 capture, production completion, or game save serializer was executed.' }, null, 2));
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}

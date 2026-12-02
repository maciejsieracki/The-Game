'use strict';

const { readFileSync } = require('node:fs');

// argv[2] is the Git checkout and argv[3] the exact published Operator probe.
const probe = readFileSync(process.argv[3], 'utf8');
const extension = String.raw`
const savedRoutes = withMarket.routes;
assert.deepEqual(savedRoutes.map((route) => route.id), [oneRoute[0].id, alternative.id]);
assert.equal(savedRoutes.every((route) => candidateIncome(route) === 3), true);
const actualWire = JSON.parse(save.serializeGame({
  cities: originalCities, seed: map.seed, tura: 5, units: [], ...snapshot(savedRoutes),
}));
assert.deepEqual(actualWire.tradeRoutes, savedRoutes);
assert.equal(actualWire.meta?.tradeRoutes, undefined);
assert.throws(() => save.deserializeGame(JSON.stringify({ ...actualWire, wersja: 2 })));
assert.equal(save.deserializeGame(JSON.stringify({ ...actualWire, tradeRoutes: null })).tradeRoutes, undefined);

// Both routes were genuinely produced with market capacity. Only the current
// building set changes before the first refresh, while history preserves both.
const orders = [savedRoutes, [...savedRoutes].reverse()];
const afterCapacityLoss = orders.map((history) => play(roundtrip(originalCities, snapshot(history))));
for (const result of afterCapacityLoss) {
  assert.deepEqual(result.routes.map((route) => route.id), [alternative.id]);
  assert.deepEqual(receivedKeys(result.grants), ['cegla']);
  assert.deepEqual(result.tradeRouteEventLog.map((event) => event.id), ['trade-lost-5-p->z-old:lad']);
  assert.ok(result.loadDerived.bonus[old.id] > 0);
  assert.equal(result.bonus.size, 0);
}
console.log(JSON.stringify({ case: 'equal distinct continuing routes after market capacity lost', saveKey: 'tradeRoutes',
  version: actualWire.wersja, orders: orders.map((order) => order.map((route) => route.id)),
  choices: afterCapacityLoss.map((result) => result.routes.map((route) => route.id)),
  lostEvents: afterCapacityLoss.map((result) => result.tradeRouteEventLog.map((event) => event.id)) }));

// The stale derived slot matters at the pre-refresh read even though it has
// no influence on the winner or the final bonus after regeneration.
const noSavedSlot = savedRoutes.map((route) => ({ ...route, budynekOdblokowany: false }));
const noSlotResult = play(roundtrip(originalCities, snapshot(noSavedSlot)));
assert.deepEqual(noSlotResult.loadDerived.bonus, {});
assert.deepEqual(noSlotResult.routes, afterCapacityLoss[0].routes);
assert.deepEqual(noSlotResult.bonus, afterCapacityLoss[0].bonus);
console.log(JSON.stringify({ case: 'saved slot flag changes pre-refresh bonus only on this world',
  loadWithSlot: afterCapacityLoss[0].loadDerived.bonus, loadWithoutSlot: noSlotResult.loadDerived.bonus,
  finalBonuses: Object.fromEntries(noSlotResult.bonus), finalRoute: noSlotResult.routes[0].id }));
console.log('D1 FINAL CONTROL EXTENSION PASS');
`;

new Function('require', 'process', `${probe}\n${extension}`)(require, process);

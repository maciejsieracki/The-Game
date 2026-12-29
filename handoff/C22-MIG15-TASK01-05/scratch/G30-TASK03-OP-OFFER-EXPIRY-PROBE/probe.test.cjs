'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { OBSERVE, WAIT_FOR_TURN, expiryTurnFromLabel, reviveCallback } = require('./probe.cjs');

test('public offer callbacks serialize without closures and read exact IDs', async () => {
  for (const [name, callback] of [['observeOffers', OBSERVE], ['waitForTurn', WAIT_FOR_TURN]]) {
    const result = reviveCallback(callback, name);
    assert.equal(result.roundTrip, true);
    assert.equal(vm.runInNewContext(`(${callback.toString()})`).toString(), callback.toString());
  }
  const card = (id, label) => ({
    getClientRects: () => [1], getAttribute: () => id,
    querySelector: () => ({ textContent: id }),
    querySelectorAll: () => [{ textContent: label }],
  });
  const fakeDocument = {
    querySelector: () => ({ textContent: 'Tura 12 · rok 500' }),
    querySelectorAll: () => [card('offer-A', 'wygasa w tej turze'), card('offer-B', 'wygasa za 3 tury')],
  };
  const observe = vm.runInNewContext(`(${OBSERVE.toString()})`, { document: fakeDocument });
  const snapshot = await observe();
  assert.equal(snapshot.turn, 12);
  assert.deepEqual(JSON.parse(JSON.stringify(snapshot.offers.map((offer) => offer.id))), ['offer-A', 'offer-B']);
});

test('visible countdown maps to exact T, and separate replacement IDs remain distinct', () => {
  assert.equal(expiryTurnFromLabel('wygasa w tej turze', 12), 12);
  assert.equal(expiryTurnFromLabel('wygasa za 3 tury', 12), 15);
  assert.equal(expiryTurnFromLabel('bezterminowo', 12), null);
});

test('serialized turn waiter reads public N+1 label', async () => {
  const fakeDocument = { querySelector: () => ({ textContent: 'Tura 16 · rok 501' }) };
  const wait = vm.runInNewContext(`(${WAIT_FOR_TURN.toString()})`, { document: fakeDocument });
  const result = await wait({ expectedTurn: 16, timeoutMs: 1 });
  assert.equal(result.turn, 16);
  assert.equal(result.turnLabel, 'Tura 16 · rok 501');
});

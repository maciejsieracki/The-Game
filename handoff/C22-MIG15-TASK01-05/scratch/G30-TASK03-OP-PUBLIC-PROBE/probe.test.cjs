'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { OBSERVE, WAIT_FOR_NEXT_TURN, assertSerializableWithoutClosure } = require('./probe.cjs');

test('public DOM callbacks survive serialization without captured outer variables', () => {
  for (const [name, callback] of [['observeVisibleState', OBSERVE], ['waitForNextTurn', WAIT_FOR_NEXT_TURN]]) {
    const result = assertSerializableWithoutClosure(callback, name);
    assert.equal(result.roundTrip, true);
    const revived = vm.runInNewContext(`(${callback.toString()})`);
    assert.equal(revived.toString(), callback.toString());
  }
  const fakeDocument = {
    querySelector(selector) {
      if (selector === '.et-turn-lbl') return { textContent: 'Tura 5 · rok 400' };
      return null;
    },
    querySelectorAll() { return []; },
  };
  const revivedObserve = vm.runInNewContext(`(${OBSERVE.toString()})`, { document: fakeDocument });
  return revivedObserve().then((state) => assert.equal(state.turn, 5));
});

test('serialized wait callback observes N+1 through visible turn label', async () => {
  const fakeDocument = { querySelector: () => ({ textContent: 'Tura 6 · rok 401' }) };
  const revivedWait = vm.runInNewContext(`(${WAIT_FOR_NEXT_TURN.toString()})`, { document: fakeDocument });
  const result = await revivedWait({ expectedTurn: 6, timeoutMs: 1 });
  assert.equal(result.turnText, 'Tura 6 · rok 401');
  assert.equal(result.turn, 6);
});

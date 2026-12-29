'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { OBSERVE, WAIT_UNTIL_TARGET_GONE, exactRejectButtonIndex, roundTrip } = require('./probe.cjs');

test('callbacks can serialize without closures', () => {
  for (const callback of [OBSERVE, WAIT_UNTIL_TARGET_GONE]) {
    assert.equal(roundTrip(callback).roundTrip, true);
    assert.equal(vm.runInNewContext(`(${callback.toString()})`).toString(), callback.toString());
  }
});

test('refusal selector is exact-ID bound and rejects ID substitution', () => {
  const snapshot = { rejectButtons: [
    { action: 'reject', id: 'offer-A', disabled: false, index: 0 },
    { action: 'reject', id: 'offer-B', disabled: false, index: 1 },
  ] };
  assert.equal(exactRejectButtonIndex(snapshot, 'offer-A'), 0);
  assert.equal(exactRejectButtonIndex(snapshot, 'offer-B'), 1);
  assert.equal(exactRejectButtonIndex(snapshot, 'offer-C'), null);
  assert.equal(exactRejectButtonIndex({ rejectButtons: [{ action: 'reject-package', id: null, disabled: false, index: 0 }] }, 'offer-A'), null);
});

test('public state observer exposes war label and distinct offer IDs', async () => {
  const card = (id) => ({ getClientRects: () => [1], getAttribute: () => id, querySelector: () => ({ textContent: id }) });
  const button = (action, id) => ({ getClientRects: () => [1], textContent: 'Odrzuć', getAttribute: (key) => key === 'data-negot-act' ? action : id, disabled: false });
  const fakeDocument = {
    querySelector: (selector) => selector === '.et-turn-lbl' ? { textContent: 'Tura 22' } : null,
    querySelectorAll: (selector) => selector === '.da-b-lbl' ? [{ textContent: 'Stan: POKÓJ' }]
      : selector === '.da-negot[data-negot-id]' ? [card('offer-A'), card('offer-B')]
      : selector === 'button[data-negot-act]' ? [button('reject', 'offer-A'), button('reject', 'offer-B')] : [],
  };
  const observe = vm.runInNewContext(`(${OBSERVE.toString()})`, { document: fakeDocument });
  const snapshot = await observe();
  assert.equal(snapshot.status, 'POKÓJ');
  assert.deepEqual(JSON.parse(JSON.stringify(snapshot.offers.map((offer) => offer.id))), ['offer-A', 'offer-B']);
  assert.equal(exactRejectButtonIndex(snapshot, 'offer-A'), 0);
});

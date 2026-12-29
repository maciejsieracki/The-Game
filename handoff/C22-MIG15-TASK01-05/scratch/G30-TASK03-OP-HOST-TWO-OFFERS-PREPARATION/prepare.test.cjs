'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { READ_VISIBLE, uniqueExpectedPair, validatePairByIds, serializable } = require('./prepare.cjs');

const offers = [
  { id: 'offer-p', kind: 'zaproponuj_pakt', sender: 'A', detail: 'Propozycja paktu. HOST-run123-PAKT' },
  { id: 'offer-a', kind: 'zaproponuj_audiencje', sender: 'A', detail: 'Prośba HOST-run123-AUDIENCJA' },
];

test('public observer callback serializes without a closure', () => {
  assert.equal(serializable(READ_VISIBLE).roundTrip, true);
  assert.equal(vm.runInNewContext(`(${READ_VISIBLE.toString()})`).toString(), READ_VISIBLE.toString());
});

test('two distinguishable expected offers require distinct IDs and exact run tag', () => {
  const result = uniqueExpectedPair({ rows: offers }, 'A', 'HOST-run123');
  assert.equal(result.ok, true);
  assert.notEqual(result.first.id, result.second.id);
  assert.equal(uniqueExpectedPair({ rows: [offers[0], offers[0]] }, 'A', 'HOST-run123').ok, false);
  assert.equal(uniqueExpectedPair({ rows: [offers[1]] }, 'A', 'HOST-run123').ok, false);
});

test('replacement of first offer by second or duplicated ID is rejected', () => {
  assert.equal(validatePairByIds(offers, 'offer-p', 'offer-a', 'A', 'HOST-run123').ok, true);
  assert.equal(validatePairByIds(offers, 'offer-a', 'offer-a', 'A', 'HOST-run123').ok, false);
  assert.equal(validatePairByIds([offers[1]], 'offer-p', 'offer-a', 'A', 'HOST-run123').ok, false);
  assert.equal(validatePairByIds([{ ...offers[0], id: 'offer-a' }, offers[1]], 'offer-p', 'offer-a', 'A', 'HOST-run123').ok, false);
  assert.equal(validatePairByIds(offers, 'offer-p', 'wrong-id', 'A', 'HOST-run123').ok, false);
});

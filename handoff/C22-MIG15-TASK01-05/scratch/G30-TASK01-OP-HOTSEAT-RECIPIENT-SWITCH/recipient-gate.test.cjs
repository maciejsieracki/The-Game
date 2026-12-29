'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { BUILD_INDEX_SHA256, evaluateObservation } = require('./recipient-gate.cjs');

function valid() {
  return {
    buildIndexSha256: BUILD_INDEX_SHA256,
    copyId: 'disposable-copy-synthetic-01',
    previousSeat: 'Seat 1',
    expectedRecipient: 'Seat 2',
    offerCreated: false,
    observations: [
      { step: 1, type: 'normal-ui-handoff', method: 'normal-ui', fromLabel: 'Seat 1', toLabel: 'Seat 2' },
      { step: 2, type: 'active-seat-proof', source: 'visible-turn-banner', visibleLabel: 'Seat 2' },
      { step: 3, type: 'open-inbox', method: 'normal-ui', visibleSeatLabel: 'Seat 2' },
    ],
  };
}

test('accepts recipient proof only when it follows handoff and precedes inbox', () => {
  assert.equal(evaluateObservation(valid()).status, 'PASS');
});

test('rejects the previous seat when it is still visibly active', () => {
  const input = valid();
  input.observations[0].toLabel = 'Seat 1';
  input.observations[1].visibleLabel = 'Seat 1';
  input.observations[2].visibleSeatLabel = 'Seat 1';
  assert.equal(evaluateObservation(input).status, 'FAIL');
});

test('rejects opening the inbox before confirming the recipient', () => {
  const input = valid();
  input.observations[1].step = 3;
  input.observations[2].step = 2;
  assert.equal(evaluateObservation(input).status, 'FAIL');
});

test('rejects an offer-creation action', () => {
  const input = valid();
  input.offerCreated = true;
  assert.equal(evaluateObservation(input).status, 'FAIL');
});

test('rejects a private/non-visible seat proof source', () => {
  const input = valid();
  input.observations[1].source = 'private-state-api';
  assert.equal(evaluateObservation(input).status, 'FAIL');
});

test('blocks an observation without an isolated copy identity', () => {
  const input = valid();
  input.copyId = '';
  assert.equal(evaluateObservation(input).status, 'BLOCK');
});

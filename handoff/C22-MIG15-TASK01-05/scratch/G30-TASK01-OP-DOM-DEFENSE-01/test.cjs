'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { compareIdSets, visibleRowsCallback, oldActionsCallback } = require('./probe.cjs');

const makeRow = (id, text) => ({
  isConnected: true,
  getClientRects: () => [1],
  getAttribute: name => name === 'data-id' ? id : null,
  innerText: text,
  textContent: text,
});

test('one visible offer and one event with expected IDs match', () => {
  assert.equal(compareIdSets(['offer-42'], ['offer-42'], 'offer-42').ok, true);
});

test('duplicate event ID is rejected', () => {
  assert.equal(compareIdSets(['offer-42'], ['offer-42', 'offer-42'], 'offer-42').reason, 'duplicate event ID');
});

test('empty offer or event ID is rejected', () => {
  assert.equal(compareIdSets([''], ['offer-42'], 'offer-42').reason, 'offer ID missing');
  assert.equal(compareIdSets(['offer-42'], [''], 'offer-42').reason, 'event ID missing');
});

test('present old action button cannot substitute for a missing event row', () => {
  const callback = vm.runInNewContext(`(${oldActionsCallback.toString()})`);
  const oldButton = { isConnected: true, getClientRects: () => [1], getAttribute: () => 'offer-42', innerText: 'Reject', textContent: 'Reject' };
  assert.equal(JSON.stringify(callback([oldButton])), JSON.stringify([{ id: 'offer-42', label: 'Reject' }]));
  assert.equal(compareIdSets(['offer-42'], [], 'offer-42').reason, 'event ID missing');
});

test('actual evaluateAll callbacks survive source serialization', () => {
  const context = { getComputedStyle: () => ({ visibility: 'visible' }) };
  const readRows = vm.runInNewContext(`(${visibleRowsCallback.toString()})`, context);
  const readOldActions = vm.runInNewContext(`(${oldActionsCallback.toString()})`, context);
  const row = makeRow('offer-42', 'Visible offer title');
  const button = { ...row, getAttribute: name => name === 'data-sp-act' ? 'offer-42' : null };
  assert.deepEqual(readRows([row]), ['offer-42']);
  assert.equal(JSON.stringify(readOldActions([button])), JSON.stringify([{ id: 'offer-42', label: 'Visible offer title' }]));
});

test('ID comes from data-id attribute, not visible row text', () => {
  const readRows = vm.runInNewContext(`(${visibleRowsCallback.toString()})`, {
    getComputedStyle: () => ({ visibility: 'visible' }),
  });
  const row = makeRow('offer-42', 'VISIBLE OFFER TITLE');
  assert.deepEqual(readRows([row]), ['offer-42']);
  assert.notEqual(readRows([row])[0], row.innerText);
});

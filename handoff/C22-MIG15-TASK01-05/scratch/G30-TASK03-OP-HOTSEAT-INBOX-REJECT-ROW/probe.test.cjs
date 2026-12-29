'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { OBSERVE, WAIT_FOR_ROW_STATE, exactTargetRow, serializeCheck } = require('./probe.cjs');

test('public DOM callbacks serialize and revive without closures', () => {
  for (const callback of [OBSERVE, WAIT_FOR_ROW_STATE]) {
    assert.equal(serializeCheck(callback).roundTrip, true);
    assert.equal(vm.runInNewContext(`(${callback.toString()})`).toString(), callback.toString());
  }
});

test('only exact visible row, sender and active recipient bind the refusal', () => {
  const snapshot = {
    inboxVisible: true,
    headings: ['Skrzynka propozycji', 'Złóż nową propozycję do Cywilizacja B'],
    rows: [
      { id: 'offer-A', fromLabel: 'Cywilizacja B', rejectCount: 1 },
      { id: 'offer-B', fromLabel: 'Cywilizacja C', rejectCount: 1 },
    ],
  };
  assert.equal(exactTargetRow(snapshot, 'offer-A', 'Cywilizacja B', 'Cywilizacja B').ok, true);
  assert.equal(exactTargetRow(snapshot, 'offer-B', 'Cywilizacja B', 'Cywilizacja B').ok, false);
  assert.equal(exactTargetRow(snapshot, 'offer-A', 'Cywilizacja C', 'Cywilizacja B').ok, false);
  assert.equal(exactTargetRow(snapshot, 'offer-A', 'Cywilizacja B', 'Cywilizacja C').ok, false);
});

test('visible public war marker is required in the observation callback', async () => {
  const row = {
    getAttribute: (name) => name === 'data-id' ? 'offer-A' : 'zaproponuj_pokoj',
    querySelector: (selector) => selector.includes('item-head') ? { textContent: 'Cywilizacja B' }
      : selector === '.civ-ihd-detail' ? { textContent: 'Pokój proszony' } : null,
    querySelectorAll: (selector) => selector === 'button.ihd-reject' ? [{ getClientRects: () => [1] }]
      : selector === 'button.ihd-accept' ? [{ getClientRects: () => [1] }] : [],
    getClientRects: () => [1],
  };
  const nodes = {
    '.civ-ihd-overlay': { getClientRects: () => [1] },
    '.civ-ihd-box h3': [{ textContent: 'Skrzynka propozycji', getClientRects: () => [1] }, { textContent: 'Złóż nową propozycję do Cywilizacja B', getClientRects: () => [1] }],
    '.civ-ihd-item[data-id]': [row],
    '.war-marker': { textContent: 'Stan wojny: WOJNA', getClientRects: () => [1], getAttribute: () => null },
  };
  const fakeDocument = { querySelector: (selector) => nodes[selector] ?? null, querySelectorAll: (selector) => nodes[selector] ?? [] };
  const observe = vm.runInNewContext(`(${OBSERVE.toString()})`, { document: fakeDocument });
  const snapshot = await observe({ warSelector: '.war-marker' });
  assert.equal(snapshot.warText, 'Stan wojny: WOJNA');
  assert.equal(snapshot.rows[0].id, 'offer-A');
});

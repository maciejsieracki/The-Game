'use strict';
const assert = require('node:assert/strict');
const { validateExpected, validateOfferRecord, expectedStateDelta, acceptAndObserve } = require('./transaction-delta.cjs');
const expected = {
  offerId: 'offer-42', playerId: 'p1', playerLabel: 'Player', recipientId: 'p2', recipientLabel: 'Celtowie',
  terms: [
    { type: 'gold', direction: 'player-to-recipient', amount: 25 },
    { type: 'city', direction: 'recipient-to-player', cityId: 'city-7', cityName: 'Nova' },
    { type: 'trade', direction: 'recipient-to-player', resourceId: 'iron', resourceName: 'Żelazo', quantity: 2, schedule: 'per-turn', turns: 3 }
  ]
};
const record = { id: expected.offerId, direction: 'incoming', linkedParty: 'recipient', playerId: 'p1', playerLabel: 'Player', recipientId: 'p2', recipientLabel: 'Celtowie', terms: expected.terms };
assert.equal(validateExpected(expected).status, 'READY');
assert.equal(validateOfferRecord(record, expected).status, 'READY');
assert.equal(validateOfferRecord({ ...record, recipientId: 'p3' }, expected).status, 'BLOCK');
assert.equal(validateOfferRecord({ ...record, direction: 'outgoing' }, expected).status, 'BLOCK');
assert.equal(validateOfferRecord({ ...record, terms: [...expected.terms, expected.terms[0]] }, expected).status, 'BLOCK');
assert.equal(validateExpected({ ...expected, recipientLabel: '' }).status, 'BLOCK');
assert.equal(validateExpected({ ...expected, terms: [{ type: 'gold', direction: 'player-to-recipient', amount: 25 }, { type: 'gold', direction: 'player-to-recipient', amount: 25 }] }).status, 'BLOCK');
assert.equal(validateExpected({ ...expected, terms: [{ type: 'city', direction: 'recipient-to-player', cityId: '', cityName: 'Nova' }] }).status, 'BLOCK');
assert.equal(validateExpected({ ...expected, terms: [{ type: 'trade', direction: '???', resourceId: 'iron', resourceName: 'Iron', quantity: 2, schedule: 'once' }] }).status, 'BLOCK');
const before = { gold: { p1: 100, p2: 50 }, cityOwners: { 'city-7': 'p2' }, tradeLedger: [] };
const after = { gold: { p1: 75, p2: 75 }, cityOwners: { 'city-7': 'p1' }, tradeLedger: [{ resourceId: 'iron', quantity: 2, schedule: 'per-turn', turns: 3, from: 'p2', to: 'p1' }] };
assert.equal(expectedStateDelta(before, after, expected).status, 'CHANGED');
assert.equal(expectedStateDelta(before, before, expected).status, 'BLOCK');
assert.equal(expectedStateDelta(before, { ...after, gold: before.gold }, expected).status, 'BLOCK');
assert.equal(expectedStateDelta(before, { ...after, cityOwners: { 'city-7': 'p2' } }, expected).status, 'BLOCK');
assert.equal(expectedStateDelta(before, { ...after, tradeLedger: [] }, expected).status, 'BLOCK');
(async () => {
  let clicks = 0;
  const page = { evaluate: async () => ({ status: 'READY', record }), locator: () => ({ count: async () => 1, isEnabled: async () => true, click: async () => { clicks++; } }), waitForFunction: async () => true };
  const states = [before, after, after];
  const accepted = await acceptAndObserve(page, expected, { readState: async () => states.shift() });
  assert.equal(accepted.status, 'OBSERVED_DELTA'); assert.equal(clicks, 1);
  let rowClicks = 0;
  const noAttrs = await acceptAndObserve({ ...page, evaluate: async () => ({ status: 'BLOCK', reason: 'no structured contract attrs' }), locator: () => ({ count: async () => 1, isEnabled: async () => true, click: async () => { rowClicks++; } }) }, expected, { readState: async () => before });
  assert.equal(noAttrs.status, 'BLOCK'); assert.equal(clicks, 1);
  assert.equal(rowClicks, 0);
  let unchangedClicks = 0;
  const unchanged = await acceptAndObserve({ ...page, locator: () => ({ count: async () => 1, isEnabled: async () => true, click: async () => { unchangedClicks++; } }) }, expected, { readState: async () => before });
  assert.equal(unchanged.status, 'BLOCK'); assert.equal(unchangedClicks, 1);
  const missingReader = await acceptAndObserve(page, expected);
  assert.equal(missingReader.status, 'BLOCK');
  console.log('TRANSACTION_DELTA_REGRESSION_OK: positive structured transfer; wrong/missing recipient; direction; duplicate gold/term; city identity; opaque trade; unchanged state; partial gold/city/trade; no-ledger and no-attribute refusal.');
})().catch(err => { console.error(err); process.exitCode = 1; });


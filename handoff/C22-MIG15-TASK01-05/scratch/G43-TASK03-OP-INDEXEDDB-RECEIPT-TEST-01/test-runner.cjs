'use strict';
// Offline-only contract cases. These fixtures never count as a host or IndexedDB pass.
const assert = require('node:assert/strict');
const { byId, checkReceiptProjection, checkVisibleSeat } = require('./host-runner.cjs');
const ids = { refusal: 'truce-offer-receipt-refusal-host-x', expiry: 'truce-offer-receipt-expiry-host-x', warReturn: 'truce-war-41-0_1' };
const seats = { primary: 0, secondary: 1 };
const good = [
  { id: ids.refusal, kind: 'diplo', audienceOwnerIds: [0] },
  { id: ids.expiry, kind: 'diplo', audienceOwnerIds: [1] },
  { id: ids.warReturn, kind: 'enemy', audienceOwnerIds: [0, 1] },
];
const cases = [
  ['expected three records are valid', () => assert.deepEqual(checkReceiptProjection(good, ids, seats), [])],
  ['missing refusal blocks', () => assert.ok(checkReceiptProjection(good.slice(1), ids, seats).length)],
  ['missing expiry blocks', () => assert.ok(checkReceiptProjection(good.filter(x => x.id !== ids.expiry), ids, seats).length)],
  ['missing war return blocks', () => assert.ok(checkReceiptProjection(good.filter(x => x.id !== ids.warReturn), ids, seats).length)],
  ['duplicate receipt blocks', () => assert.ok(checkReceiptProjection([...good, good[0]], ids, seats).length)],
  ['unauthorized audience owner blocks', () => assert.ok(checkReceiptProjection(good.map(x => x.id === ids.expiry ? { ...x, audienceOwnerIds: [1, 999] } : x), ids, seats).length)],
  ['secondary seat hides refusal and sees expiry and war return', () => assert.equal(checkVisibleSeat([{ id: ids.expiry }, { id: ids.warReturn }], ids, 1, 1).ok, true)],
  ['secondary seat leaking refusal blocks', () => assert.equal(checkVisibleSeat(good, ids, 1, 1).ok, false)],
  ['counts expose repeated restore', () => assert.equal(byId([...good, good[0]])[ids.refusal], 2)],
];
for (const [name, run] of cases) {
  try { run(); } catch (e) { e.message = `${name}: ${e.message}`; throw e; }
}
process.stdout.write(`INDEXEDDB_RECEIPT_OFFLINE_CONTRACT_OK ${cases.length}; synthetic only; hostPass=false\n`);

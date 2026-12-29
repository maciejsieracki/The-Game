'use strict';

const assert = require('node:assert/strict');
const { validateReceipt, bindPublicControl } = require('./bridge-lib.cjs');

const receipt = {
  taskKey: 'C22/MIG15/TASK02/G30/OP/PUBLIC-CESSION-OFFER-SETUP/01',
  buildId: 'cfbe-task14-6d5853d1', status: 'PREPARED_PENDING_NOT_ACCEPTED', exitCode: 0,
  pageUrl: 'http://127.0.0.1:4173/game', accepted: false,
  proposal: { id: 'offer-42', cityName: 'Ateny', pricePw: 1250, recipientName: 'Egipt', accepted: false },
};
const expected = validateReceipt(receipt);
let clickCount = 0;
const positive = bindPublicControl(receipt, expected, () => { clickCount++; });
assert.equal(positive.ready, true);
assert.equal(positive.clicked, false);
assert.equal(clickCount, 0, 'positive offline binding never invokes acceptance');

for (const [field, value] of [['id', 'offer-43'], ['cityName', 'Memfis'], ['pricePw', 1251]]) {
  const changed = { ...expected, [field]: value };
  assert.throws(() => bindPublicControl(receipt, changed, () => { clickCount++; }), new RegExp(`pre-click binding mismatch in ${field}`));
  assert.equal(clickCount, 0, `${field} substitution must stop before click`);
}

const wrongRecipient = { ...expected, recipientName: 'Grecy' };
assert.throws(() => bindPublicControl(receipt, wrongRecipient, () => { clickCount++; }), /pre-click binding mismatch in recipientName/);
assert.equal(clickCount, 0);
assert.equal(expected.id, 'offer-42');
process.stdout.write('PASS: exact ID/city/price/recipient binding; ID, city, and price substitutions stop before click; valid positive case remains offline.\n');

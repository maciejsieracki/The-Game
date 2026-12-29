'use strict';
const assert = require('node:assert/strict');
const adapter = require('../G38-TASK02-OP-PRODUCT-OFFER-OBSERVATION-01/product-offer-observation.cjs');

const wrongRecipientRecord = { id: 'offer-7', player: 'Celtowie', detail: 'Handel: 10¤ za 2 surowce' };
assert.equal(adapter.validateOfferRecord(wrongRecipientRecord, { offerId: 'offer-7' }).status, 'READY');
assert.equal(adapter.validateOfferRecord(wrongRecipientRecord, { offerId: 'offer-7', counterpartyLabel: 'Grecy' }).status, 'BLOCK');
const duplicateGold = { id: 'offer-8', player: 'Celtowie', detail: '10¤ + 10¤; cesja miasta; wymiana żelaza' };
assert.equal(adapter.validateOfferRecord(duplicateGold, { offerId: 'offer-8', counterpartyLabel: 'Celtowie' }).status, 'READY');

(async () => {
  const sameState = { status: 'REREAD', visibleText: [{ selector: '.da-card.you', text: 'Skarbiec 100¤' }], signals: { gold: true, cession: false, trade: false }, categoryText: { gold: ['Skarbiec 100¤'], cession: [], trade: [] } };
  let clicks = 0;
  const page = {
    evaluate: async (fn) => fn.name === 'inspectVisibleContract'
      ? { status: 'READY', player: 'Celtowie', offer: { id: 'offer-9', label: 'Oferta', detail: '10¤' }, snapshots: [{ text: 'Skarbiec 100¤' }] }
      : fn.name === 'offerNoLongerPending' ? true : sameState,
    locator: () => ({ count: async () => 1, isEnabled: async () => true, click: async () => { clicks++; } }),
    waitForFunction: async () => true
  };
  const observed = await adapter.acceptAndObserve(page, { offerId: 'offer-9', counterpartyLabel: 'Celtowie' });
  assert.equal(clicks, 1);
  assert.equal(observed.status, 'OBSERVED');
  assert.deepEqual(observed.reread, sameState);
  assert.equal(Object.hasOwn(observed, 'changed'), false);
  console.log('EVAL_FINDINGS_REPRODUCED: optional recipient; duplicate/mixed terms accepted as opaque text; OBSERVED emitted without state delta; REREAD is observation only');
})().catch((e) => { console.error(e); process.exitCode = 1; });

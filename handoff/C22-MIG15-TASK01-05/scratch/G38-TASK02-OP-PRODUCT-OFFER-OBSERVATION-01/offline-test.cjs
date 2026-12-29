'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const adapter = require('./product-offer-observation.cjs');
const buildPath = path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02', 'index.html');
const build = fs.readFileSync(buildPath, 'utf8');

// Pin these exact rendered contracts from the real built HTML, not a synthetic fixture.
assert.ok(build.includes('data-negot-id="\'+Oa(n.id)+\'" data-negot-linked="they"'), 'real incoming offer template must bind its rendered id');
assert.ok(build.includes('data-negot-linked="they"'), 'real incoming offer template must retain its linked direction');
assert.ok(build.includes('own-outgoing'), 'real own-awaiting-response template must be recognized as part of package scope');
assert.ok(build.includes('data-negot-act="accept-package"'), 'real acceptance action must be package-level');
assert.ok(build.includes('class="da-card them"'), 'real counterparty card template must exist');
assert.ok(build.includes('class="da-card you"'), 'real player card template must exist');
assert.ok(build.includes('class="da-civname'), 'real rendered counterpart name template must exist');
assert.ok(build.includes('class="da-pn-balance-bar '), 'real trade/cession negotiation balance template must exist');
assert.ok(build.includes('class="da-treaty"'), 'real active treaty template must exist');

// Serialized callback checks: callbacks sent through page.evaluate cannot capture Node state.
for (const callback of [adapter.inspectVisibleContract, adapter.offerNoLongerPending, adapter.readVisibleState]) {
  const serialized = callback.toString();
  assert.ok(serialized.length > 100);
  assert.ok(!/require\s*\(|process\.|__dirname|module\./.test(serialized));
}
assert.ok(adapter.inspectVisibleContract.toString().includes('.da-card.them'));
assert.ok(adapter.inspectVisibleContract.toString().includes('.da-negot.incoming[data-negot-id]'));
assert.ok(adapter.inspectVisibleContract.toString().includes('accept-package'));
assert.ok(adapter.readVisibleState.toString().includes('.da-card.you'));

const valid = { id: 'offer-7', player: 'Celtowie', detail: 'Handel: 10¤ za 2 surowce' };
assert.equal(adapter.validateOfferRecord(valid, { offerId: 'offer-7', counterpartyLabel: 'Celtowie' }).status, 'READY');
assert.equal(adapter.validateOfferRecord(valid, { offerId: 'offer-8', counterpartyLabel: 'Celtowie' }).reason, 'offer id mismatch');
assert.equal(adapter.validateOfferRecord(valid, { offerId: 'offer-7', counterpartyLabel: 'Grecy' }).reason, 'counterparty label mismatch');
assert.equal(adapter.validateOfferRecord({ ...valid, id: '' }, { offerId: 'offer-7' }).reason, 'visible offer has no id');
assert.equal(adapter.validateOfferRecord({ ...valid, detail: '' }, { offerId: 'offer-7' }).reason, 'visible offer detail missing');
assert.equal(adapter.validateOfferRecord({ ...valid, player: '' }, { offerId: 'offer-7' }).reason, 'counterparty label missing');
assert.equal(adapter.validateOfferRecord(valid, {}).reason, 'missing expected offerId');
console.log('OFFLINE_NEGATIVE_TESTS_OK: pinned real templates; serialized callbacks; id mismatch; missing id/player/detail; wrong player; missing expected id. Runtime was not launched.');

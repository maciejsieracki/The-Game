'use strict';
const assert = require('node:assert/strict');
const { classify, observeExistingPage } = require('./public-offer-setup-reader.cjs');
const expected = { pageUrl: 'http://example.test/game', activeOwnerId: 7 };
const ready = {
  url: expected.pageUrl, audienceCount: 1, activePlayerLabel: 'Seat A', activeOwnerId: 7, currentTurn: 12, counterpartCount: 1,
  counterpartLabel: 'Seat B', contactVisible: true, action8Count: 1, action8Enabled: true,
  basketCount: 1, tributeMode: 'offer', amount: '10', sendControlCount: 1, authenticOfferId: null,
};

assert.equal(classify(null, expected).code, 'VISIBLE_PAGE_SNAPSHOT_MISSING');
assert.equal(classify({ ...ready, url: 'http://substitute.test/' }, expected).code, 'PAGE_SUBSTITUTION');
assert.equal(classify({ ...ready, activeOwnerId: 8 }, expected).code, 'ACTIVE_PLAYER_SUBSTITUTION_OR_OWNER_ID_MISSING');
assert.equal(classify({ ...ready, counterpartCount: 2 }, expected).code, 'LEGAL_COUNTERPART_ROW_MISSING_OR_AMBIGUOUS');
assert.equal(classify({ ...ready, action8Enabled: false }, expected).code, 'TRIBUTE_ACTION_UNAVAILABLE');
assert.equal(classify({ ...ready, basketCount: 0 }, expected).code, 'PRE_SEND_BASKET_NOT_ALREADY_OPEN');
assert.equal(classify({ ...ready, tributeMode: 'demand' }, expected).code, 'TRIBUTE_OFFER_MODE_NOT_SELECTED');
assert.equal(classify({ ...ready, authenticOfferId: 'made-up' }, expected).code, 'UNEXPECTED_PRE_SEND_ID');
assert.equal(classify(ready, expected).verdict, 'PRE_SEND_PUBLIC_FIELDS_OBSERVED');

let reads = 0;
let mutations = 0;
const page = {
  url: () => expected.pageUrl,
  evaluate: async () => { reads++; return ready; },
  click: () => { mutations++; throw new Error('must never be called'); },
  fill: () => { mutations++; throw new Error('must never be called'); },
};
(async () => {
  const result = await observeExistingPage(page, expected);
  assert.equal(result.verdict, 'PRE_SEND_PUBLIC_FIELDS_OBSERVED');
  assert.equal(reads, 1);
  assert.equal(mutations, 0);
  const wrongPage = await observeExistingPage({ ...page, url: () => 'http://other.test/' }, expected);
  assert.equal(wrongPage.code, 'PAGE_SUBSTITUTION');
  assert.equal(reads, 1);
  assert.equal(mutations, 0);
  process.stdout.write('PASS: page and owner substitution, counterpart ambiguity, disabled action, no basket, demand mode, synthetic ID, read-only call count\n');
})().catch(err => { process.stderr.write(String(err.stack || err) + '\n'); process.exitCode = 1; });

'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { assessVisibleSnapshot, inspectFrozenContract } = require('./offer-page-reader.cjs');

const folder = __dirname;
const root = path.resolve(folder, '..', '..');
const patch = fs.readFileSync(path.join(folder, 'inputs', 'public-offer-identity.patch'), 'utf8');
const readerSource = fs.readFileSync(path.join(folder, 'offer-page-reader.cjs'), 'utf8');
const originalModal = fs.readFileSync(path.join(folder, 'inputs', 'frozen-ui', 'diplomacyPendingHud.ts'), 'utf8');
const audience = fs.readFileSync(path.join(folder, 'inputs', 'frozen-ui', 'diplomacyAudience.ts'), 'utf8');
const proposedModal = fs.readFileSync(path.join(folder, 'inputs', 'proposed-ui', 'diplomacyPendingHud.ts'), 'utf8');
const contract = inspectFrozenContract();

function verifyPin(file, bytesExpected, shaExpected) {
  const bytes = fs.readFileSync(file);
  const sha256 = require('node:crypto').createHash('sha256').update(bytes).digest('hex');
  assert.equal(bytes.length, bytesExpected, `input size pin mismatch: ${file}`);
  assert.equal(sha256, shaExpected, `input hash pin mismatch: ${file}`);
  return { path: path.relative(root, file), bytes: bytes.length, sha256 };
}

const inputs = [
  verifyPin(path.join(folder, 'inputs', 'public-offer-identity.patch'), 8660, '3f58cb0717a1dc50152ba25c170adb0f2eb6b7d39d80c70cec28407baf89cf3c'),
  verifyPin(path.join(folder, 'inputs', 'frozen-ui', 'diplomacyAudience.ts'), 149638, '6f1e63f1dc49a1884466e3a732d6d95077dd64bbe35c8fd687d113a07bd67d55'),
  verifyPin(path.join(folder, 'inputs', 'frozen-ui', 'diplomacyPendingHud.ts'), 3264, '56aa1f85274ac2b6b4cde5a3da5a83014bf51db76bdf6dc7886d41e61cef2c81'),
  verifyPin(path.join(folder, 'inputs', 'proposed-ui', 'diplomacyPendingHud.ts'), 4868, 'a074e9ed07a91bd788e648d2ca45dfba77fc54d998d071d9ec47e60469c61c18'),
  verifyPin(path.join(root, 'scratch', 'G43-TASK01-EVAL-OFFER-PATCH-CHECK-01', 'independent-offer-eval.cjs'), 7757, 'cf350a9b50792e3003cc399c6d9dc9465d5fe3341b830c474690a8bd3fac4cc9'),
  verifyPin(path.join(root, 'scratch', 'G43-TASK01-EVAL-OFFER-PATCH-CHECK-01', 'RESULT.md'), 3549, '83c4b42e8d6cf911f6e5f1ce6bc69d6600a870d545b209119caf44db1bc42733'),
];

assert.equal(contract.verdict, 'BLOCK_UNMODIFIED_BUILD_AND_MISSING_VIEW_OWNER_KEY');
assert.equal(contract.contract.viewRendersInboxRowId, true);
assert.equal(contract.contract.viewRendersInboxOpenId, true);
assert.equal(contract.contract.frozenModalExposesInboxId, false);
assert.equal(contract.contract.frozenModalHasAcceptButton, true);
assert.equal(contract.contract.frozenModalHasRejectButton, true);
assert.equal(contract.contract.proposedModalExposesInboxId, true);
assert.equal(contract.contract.proposedModalExposesActiveOwnerId, true);
assert.equal(contract.contract.viewExposesActiveOwnerId, false);
assert.equal(contract.contract.viewExposesCurrentTurnKey, false);
assert.equal(contract.contract.viewExposesPartyPriceTurnTuple, false);
assert.match(audience, /class="da-card you"/);
assert.doesNotMatch(audience, /data-(?:active-owner-id|player-owner-id|owner-id)=/);
assert.match(originalModal, /root\.className = 'civ-dip-pend'/);
assert.doesNotMatch(originalModal, /data-inbox-id|data-inbox-offer-id|dataset\.inboxId/);
assert.match(patch, /root\.dataset\.inboxId = identity\.inboxId/);
assert.match(patch, /expectedOfferIdentity\.activeOwnerId !== ME\(\)/);
assert.match(patch, /truceEndOfferExpired\(liveOffer\.turn, turn\)/);
assert.match(proposedModal, /root\.dataset\.offerTurn = String\(identity\.offerTurn\)/);
assert.doesNotMatch(readerSource, /\.goto\s*\(|\.click\s*\(|dispatchEvent\s*\(|window\./);

const cases = [];
const pageSubstitution = assessVisibleSnapshot({
  pageUrl: 'https://player-b.invalid/game',
  pageTitle: 'Civ game',
  visibleAudienceCount: 1,
  visibleOfferCount: 2,
  selectedRowCount: 0,
  modalCount: 1,
  modalInboxId: null,
  buttons: [{ action: 'accept', label: 'Akceptuj', visible: true, enabled: true }],
}, { expectedPageUrl: 'https://player-a.invalid/game', action: 'accept' });
assert.equal(pageSubstitution.verdict, 'BLOCK');
assert.equal(pageSubstitution.code, 'PAGE_SUBSTITUTION');
cases.push({ name: 'caller page substitution', result: pageSubstitution.code });

const similarOffers = assessVisibleSnapshot({
  pageUrl: 'https://player-a.invalid/game',
  pageTitle: 'Civ game',
  visibleAudienceCount: 1,
  visibleOfferCount: 2,
  selectedRowCount: 0,
  modalCount: 1,
  modalInboxId: null,
  buttons: [
    { action: 'accept', label: 'Akceptuj', visible: true, enabled: true },
    { action: 'reject', label: 'Odrzuć', visible: true, enabled: true },
  ],
}, { expectedPageUrl: 'https://player-a.invalid/game', action: 'accept' });
assert.equal(similarOffers.verdict, 'BLOCK');
assert.equal(similarOffers.code, 'SIMILAR_OFFERS_HAVE_NO_AUTHENTIC_SELECTED_ID');
assert.deepEqual(similarOffers.details.decisionButtons.map((button) => button.action), ['accept', 'reject']);
cases.push({ name: 'two similar visible offers without an authentic selected ID', result: similarOffers.code });

const unmodified = assessVisibleSnapshot({
  pageUrl: 'https://player-a.invalid/game',
  pageTitle: 'Civ game',
  visibleAudienceCount: 1,
  visibleOfferCount: 1,
  selectedRowCount: 0,
  modalCount: 1,
  modalInboxId: null,
  currentTurnEvidenceCount: 0,
  buttons: [
    { action: 'accept', label: 'Akceptuj', visible: true, enabled: true },
    { action: 'reject', label: 'Odrzuć', visible: true, enabled: true },
  ],
}, { expectedPageUrl: 'https://player-a.invalid/game', action: 'accept' });
assert.equal(unmodified.verdict, 'BLOCK');
assert.equal(unmodified.code, 'AUTHENTIC_SELECTED_INBOX_ID_MISSING');
cases.push({ name: 'actual frozen UI shape; buttons visible but offer identity absent', result: unmodified.code });

process.stdout.write(`${JSON.stringify({ verdict: 'BLOCK_REAL_PAGE_BINDING_UNAVAILABLE_ON_UNMODIFIED_BUILD', contract: contract.contract, buildPin: contract.buildPin, patchPin: contract.patchPin, inputs, cases }, null, 2)}\n`);

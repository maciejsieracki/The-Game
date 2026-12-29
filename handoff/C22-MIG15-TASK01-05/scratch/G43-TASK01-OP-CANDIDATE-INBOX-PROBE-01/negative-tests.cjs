'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { probeExistingPage } = require('./probe-existing-page.cjs');

const dir = __dirname;
const inputs = path.join(dir, 'inputs');
const index = fs.readFileSync(path.join(inputs, 'built-index.html'), 'utf8');
const main = fs.readFileSync(path.join(inputs, 'candidate-main.ts'), 'utf8');
const audience = fs.readFileSync(path.join(inputs, 'candidate-diplomacyAudience.ts'), 'utf8');
const modal = fs.readFileSync(path.join(inputs, 'candidate-diplomacyPendingHud.ts'), 'utf8');
const adapterSource = fs.readFileSync(path.join(dir, 'probe-existing-page.cjs'), 'utf8');
const readerSource = fs.readFileSync(path.join(inputs, 'offer-page-reader.cjs'), 'utf8');
const receipt = JSON.parse(fs.readFileSync(path.join(inputs, 'observed-build-receipt.json'), 'utf8'));

const selectedId = 'offline-fixture-only';
const options = {
  expectedPageUrl: 'https://fixture.invalid/game?session=offline',
  selectedInboxId: selectedId,
  currentTurnSelector: '.civ-diplo-aud-box[data-current-turn]',
  action: 'accept',
};

function page(snapshot, url = options.expectedPageUrl) {
  return {
    url() { return url; },
    async title() { return 'Offline existingPage fixture'; },
    async evaluate() { return snapshot; },
  };
}

function baseSnapshot() {
  return {
    visibleAudienceCount: 1,
    visibleActivePlayerCount: 1,
    activePlayerLabel: 'Fixture seat',
    pageActiveOwnerId: 0,
    visibleOfferCount: 1,
    selectedRowCount: 1,
    rowId: selectedId,
    modalCount: 1,
    modalInboxId: selectedId,
    fromOwnerId: 2,
    recipientOwnerId: 0,
    activeOwnerId: 0,
    payerOwnerId: 2,
    amount: 10,
    currency: 'surowce',
    offerTurn: 7,
    termsRevision: 3,
    currentTurn: 7,
    currentTurnEvidenceCount: 1,
    buttons: [
      { action: 'accept', label: 'Akceptuj', visible: true, enabled: true },
      { action: 'reject', label: 'Odrzuć', visible: true, enabled: true },
    ],
  };
}

async function mainTest() {
  assert.match(main, /activeOwnerId: ME\(\),\s*currentTurn: turn/);
  assert.match(main, /identity: selectedOfferIdentity/);
  assert.match(main, /expectedOfferIdentity\.activeOwnerId !== ME\(\)/);
  assert.match(main, /truceEndOfferExpired\(liveOffer\.turn, turn\)/);
  assert.match(audience, /data-inbox-id="' \+ esc\(r\.id\)/);
  assert.match(audience, /data-owner-id="' \+ String\(st\.activeOwnerId\)/);
  assert.match(audience, /data-current-turn="' \+ String\(st\.currentTurn\)/);
  assert.match(modal, /root\.dataset\.inboxId = identity\.inboxId/);
  assert.match(modal, /root\.dataset\.offerTurn = String\(identity\.offerTurn\)/);
  for (const attr of ['data-inbox-id', 'data-current-turn', 'activeOwnerId', 'offerTurn']) {
    assert.ok(index.includes(attr), `built candidate is missing compiled marker ${attr}`);
  }
  assert.equal((index.match(/diplo-truce-end-\d+-\d+-\d+/g) ?? []).length, 0,
    'the static build must not be mistaken for a live offer instance');
  assert.equal(receipt.runtimeQualified, false);
  assert.equal(receipt.status, 'BUILD_PASS_ONLY');
  assert.doesNotMatch(adapterSource, /\.goto\s*\(|\.click\s*\(|dispatchEvent\s*\(|window\./);
  assert.doesNotMatch(readerSource, /\.goto\s*\(|\.click\s*\(|dispatchEvent\s*\(|window\./);

  const cases = [];
  const noPage = await probeExistingPage(null, options);
  assert.equal(noPage.code, 'EXISTING_PAGE_UNAVAILABLE');
  cases.push({ name: 'no authorized existingPage handoff', code: noPage.code });

  const noOffer = baseSnapshot();
  noOffer.visibleOfferCount = 0;
  noOffer.selectedRowCount = 0;
  noOffer.rowId = null;
  noOffer.modalCount = 0;
  noOffer.modalInboxId = null;
  const absent = await probeExistingPage(page(noOffer), { ...options, selectedInboxId: null });
  assert.equal(absent.code, 'AUTHENTIC_SELECTED_INBOX_ID_MISSING');
  cases.push({ name: 'no visible inbox offer', code: absent.code });

  const ambiguous = baseSnapshot();
  ambiguous.visibleOfferCount = 2;
  ambiguous.selectedRowCount = 0;
  ambiguous.rowId = null;
  const similar = await probeExistingPage(page(ambiguous), { ...options, selectedInboxId: null });
  assert.equal(similar.code, 'SIMILAR_OFFERS_HAVE_NO_AUTHENTIC_SELECTED_ID');
  cases.push({ name: 'two similar rows without selected ID', code: similar.code });

  const pageSubstitution = await probeExistingPage(page(baseSnapshot(), 'https://substitute.invalid/game'), options);
  assert.equal(pageSubstitution.code, 'PAGE_SUBSTITUTION');
  cases.push({ name: 'page URL substitution', code: pageSubstitution.code });

  const missingModalIdentity = baseSnapshot();
  missingModalIdentity.modalInboxId = null;
  const noSharedId = await probeExistingPage(page(missingModalIdentity), options);
  assert.equal(noSharedId.code, 'BUILD_UNMODIFIED_OR_MODAL_SHARED_ID_MISSING');
  cases.push({ name: 'modal lacks shared selected ID', code: noSharedId.code });

  const ownerSubstitution = baseSnapshot();
  ownerSubstitution.pageActiveOwnerId = 1;
  const wrongOwner = await probeExistingPage(page(ownerSubstitution), options);
  assert.equal(wrongOwner.code, 'ACTIVE_PLAYER_OR_PAGE_SUBSTITUTION');
  cases.push({ name: 'active player substitution', code: wrongOwner.code });

  const stale = baseSnapshot();
  stale.currentTurn = 8;
  const expired = await probeExistingPage(page(stale), options);
  assert.equal(expired.code, 'OFFER_EXPIRED');
  cases.push({ name: 'offer turn expired', code: expired.code });

  const disabled = baseSnapshot();
  disabled.buttons[0].enabled = false;
  const unavailableAction = await probeExistingPage(page(disabled), options);
  assert.equal(unavailableAction.code, 'CORRECT_DECISION_BUTTON_MISSING_AMBIGUOUS_OR_DISABLED');
  cases.push({ name: 'requested action unavailable', code: unavailableAction.code });

  process.stdout.write(`${JSON.stringify({
    key: 'C22/MIG15/TASK01/G43/OP/CANDIDATE-INBOX-PROBE/01',
    verdict: 'BLOCK_NO_AUTHORIZED_EXISTING_PAGE_OR_REAL_INBOX_OFFER',
    buildMarkers: 'present in pinned static candidate',
    buildContainsLiveOfferId: false,
    receiptRuntimeQualified: receipt.runtimeQualified,
    cases,
  }, null, 2)}\n`);
}

mainTest().catch((error) => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });

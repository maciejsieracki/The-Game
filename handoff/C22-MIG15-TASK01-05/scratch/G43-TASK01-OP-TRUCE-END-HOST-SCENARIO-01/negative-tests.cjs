'use strict';
const assert = require('node:assert/strict');
const { decide, observeExistingPage } = require('./truce-end-dry-run.cjs');
const expected = {
  pageUrl: 'http://public.test/game', activeOwnerId: 2,
  counterpartOwnerId: 9, counterpartLabel: 'Known rival',
  counterpartIsAi: true, counterpartKindSource: 'public-start-roster',
};
const warRow = { ownerId: 9, label: 'Known rival', isWar: true, audienceButtonVisible: true, audienceButtonEnabled: true };

assert.equal(decide(null, expected).code, 'EXISTING_PUBLIC_PAGE_REQUIRED');
assert.equal(decide({ url: 'http://other.test/' }, expected).code, 'PAGE_SUBSTITUTION');
assert.equal(decide({ url: expected.pageUrl }, { ...expected, counterpartIsAi: false }).code, 'PUBLIC_AI_COUNTERPART_PROOF_REQUIRED');
assert.equal(decide({ url: expected.pageUrl, rows: [{ ...warRow, isWar: false }] }, expected).code, 'PUBLIC_WAR_WITH_SELECTED_AI_REQUIRED');
assert.equal(decide({ url: expected.pageUrl, rows: [warRow] }, expected).verdict, 'PUBLIC_WAR_ENTRY_SEQUENCE_AVAILABLE');

const audience = {
  url: expected.pageUrl, audienceCount: 1, activeOwnerId: 2, counterpartLabel: expected.counterpartLabel,
  currentTurn: 40, formalStatus: 'wojna', action10Count: 1, action10Enabled: true, inbox: [],
};
assert.equal(decide({ ...audience, activeOwnerId: 3 }, expected).code, 'ACTIVE_HOTSEAT_OWNER_MISMATCH');
assert.equal(decide(audience, expected).verdict, 'PUBLIC_TRUCE_SETUP_SEQUENCE_AVAILABLE');
assert.equal(decide({ ...audience, formalStatus: 'pokoj', truceUntilTurn: 45, currentTurn: 44 }, expected).turnTicksRemaining, 1);
assert.equal(decide({ ...audience, formalStatus: 'pokoj', truceUntilTurn: 44, currentTurn: 44 }, expected).code, 'TRUCE_DUE_BUT_AUTHENTIC_INBOX_ROW_NOT_VISIBLE');
assert.equal(decide({ ...audience, formalStatus: 'pokoj', truceUntilTurn: 44, currentTurn: 44, inbox: [{ id: null, openId: null, visible: true }] }, expected).code, 'TRUCE_DUE_BUT_AUTHENTIC_INBOX_ROW_NOT_VISIBLE');

let reads = 0;
let mutations = 0;
const page = {
  url: () => expected.pageUrl,
  evaluate: async () => { reads++; return { ...audience, formalStatus: 'pokoj', truceUntilTurn: 45, currentTurn: 44 }; },
  click: () => { mutations++; throw new Error('must never be called'); },
  fill: () => { mutations++; throw new Error('must never be called'); },
};
(async () => {
  const result = await observeExistingPage(page, expected);
  assert.equal(result.verdict, 'PUBLIC_TRUCE_EXPIRY_WAIT_PLAN');
  assert.equal(reads, 1);
  assert.equal(mutations, 0);
  process.stdout.write('PASS: first-missing gates, target war gate, owner/page substitution, expiry wait, due-without-public-ID, and zero mutations\n');
})().catch(err => { process.stderr.write(String(err.stack || err) + '\n'); process.exitCode = 1; });

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { READ_INBOX, READ_PAIR_STATE, WAIT_TARGET_GONE, serializable } = require('./continuity.cjs');
const { READ_VISIBLE: CAPTURE_VISIBLE } = require('./capture-context.cjs');
const { PREP_KEY, CONTINUITY_KEY, parsePrepReport, validateReceipt, bindRejectInputs, validateLivePair, verifyRecipientInbox, verifyLiveContext, verifyPairStateUnchanged, verifyAfterRefusal } = require('./continuity-lib.cjs');

const runTag = 'HOST-v55-k9x';
const prep = {
  key: PREP_KEY, verdict: 'PASS', sender: 'Seat A', recipient: 'Seat B', runTag,
  offerIds: { pact: 'offer-pact-1', audience: 'offer-audience-2' },
  visibleBeforeHandoff: { handoff: { from: 'Seat A zakończył turę', to: 'Przekazanie kontroli: Seat B', continueVisible: true } },
  visibleAfterHandoff: { inboxVisible: true, headings: ['Skrzynka propozycji', 'Złóż nową propozycję do Seat A'], rows: [
    { id: 'offer-pact-1', kind: 'zaproponuj_pakt', sender: 'Seat A', detail: `Pakiet HOST-${runTag} do A` },
    { id: 'offer-audience-2', kind: 'zaproponuj_audiencje', sender: 'Seat A', detail: `Audiencja HOST-${runTag}` },
  ] },
};
const hostContext = {
  buildId: '6d5853d1', pageUrl: 'http://host/game/gra/index.html', buildMarker: 'ROBOCZA · md5=0123456789abcdef',
  preparedAtUtc: '2026-12-28T19:00:00.000Z',
};

test('all host callbacks serialize and revive without closures', () => {
  for (const callback of [READ_INBOX, READ_PAIR_STATE, WAIT_TARGET_GONE, CAPTURE_VISIBLE]) {
    assert.ok(serializable(callback) > 0);
    assert.equal(vm.runInNewContext(`(${callback.toString()})`).toString(), callback.toString());
  }
});

test('receipt binds preparation output, build/page context, receiver, IDs and tag', () => {
  const parsed = parsePrepReport(prep);
  assert.equal(parsed.ok, true);
  assert.equal(validateReceipt({ key: CONTINUITY_KEY, verdict: 'PASS', preparation: prep, hostContext }).ok, true);
  assert.equal(validateReceipt({ key: CONTINUITY_KEY, verdict: 'PASS', preparation: prep, hostContext: { ...hostContext, buildId: 'other' } }).ok, false);
  assert.equal(validateReceipt({ key: CONTINUITY_KEY, verdict: 'PASS', preparation: prep, hostContext: { ...hostContext, pageUrl: '' } }).ok, false);
  assert.equal(parsePrepReport({ ...prep, offerIds: { pact: 'same', audience: 'same' } }).ok, false);
  assert.equal(parsePrepReport({ ...prep, visibleAfterHandoff: { rows: [prep.visibleAfterHandoff.rows[1]] } }).ok, false);
});

test('existing refusal-driver input mapping uses exact prepared IDs without passing turn again', () => {
  const parsed = parsePrepReport(prep);
  const mapped = bindRejectInputs(parsed, 'zaproponuj_pakt');
  assert.equal(mapped.ok, true);
  assert.deepEqual(mapped.refusalInputs, {
    targetId: 'offer-pact-1', secondId: 'offer-audience-2', expectedSender: 'Seat A',
    activeOtherSeat: 'Seat A', recipient: 'Seat B', runTag, refuseKind: 'zaproponuj_pakt',
  });
  assert.equal(bindRejectInputs(parsed, 'zaproponuj_pokoj').ok, false);
});

test('live input rows must exactly match preparation output before refusal', () => {
  assert.equal(validateLivePair(prep.visibleAfterHandoff.rows, prep).ok, true);
  assert.equal(validateLivePair([{ ...prep.visibleAfterHandoff.rows[1], id: 'offer-pact-1' }], prep).ok, false);
  assert.equal(validateLivePair([{ ...prep.visibleAfterHandoff.rows[0], detail: 'tag lost' }, prep.visibleAfterHandoff.rows[1]], prep).ok, false);
});

test('changing the recipient seat before refusal is rejected', () => {
  assert.equal(verifyRecipientInbox({ visible: true, headings: ['Złóż nową propozycję do Seat A'] }, 'Seat A').ok, true);
  assert.equal(verifyRecipientInbox({ visible: true, headings: ['Złóż nową propozycję do Seat C'] }, 'Seat A').ok, false);
  assert.equal(verifyRecipientInbox({ visible: false, headings: ['Złóż nową propozycję do Seat A'] }, 'Seat A').ok, false);
});

test('build/page identity and public pair state must remain stable', () => {
  assert.equal(verifyLiveContext(hostContext, hostContext.pageUrl, hostContext.buildMarker).ok, true);
  assert.equal(verifyLiveContext(hostContext, 'http://host/other/gra/', hostContext.buildMarker).ok, false);
  assert.equal(verifyLiveContext(hostContext, hostContext.pageUrl, 'different marker').ok, false);
  assert.equal(verifyPairStateUnchanged({ ok: true, atWar: true, stateLabel: 'Wojna' }, { ok: true, atWar: true, stateLabel: 'Wojna' }).ok, true);
  assert.equal(verifyPairStateUnchanged({ ok: true, atWar: true, stateLabel: 'Wojna' }, { ok: true, atWar: false, stateLabel: 'Neutralny' }).ok, false);
});

test('substitution, duplicate ID, target persistence or both offers disappearing fail after refusal', () => {
  const second = prep.visibleAfterHandoff.rows[1];
  assert.equal(verifyAfterRefusal([second], 'offer-pact-1', 'offer-audience-2', 'zaproponuj_audiencje', 'Seat A', runTag).ok, true);
  assert.equal(verifyAfterRefusal([{ ...second, id: 'replacement-3' }], 'offer-pact-1', 'offer-audience-2', 'zaproponuj_audiencje', 'Seat A', runTag).ok, false);
  assert.equal(verifyAfterRefusal([second, second], 'offer-pact-1', 'offer-audience-2', 'zaproponuj_audiencje', 'Seat A', runTag).ok, false);
  assert.equal(verifyAfterRefusal([], 'offer-pact-1', 'offer-audience-2', 'zaproponuj_audiencje', 'Seat A', runTag).ok, false);
  assert.equal(verifyAfterRefusal([prep.visibleAfterHandoff.rows[0], second], 'offer-pact-1', 'offer-audience-2', 'zaproponuj_audiencje', 'Seat A', runTag).ok, false);
});

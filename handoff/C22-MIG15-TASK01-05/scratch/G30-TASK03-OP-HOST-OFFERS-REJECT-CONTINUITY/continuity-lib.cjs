'use strict';

const PREP_KEY = 'C22/MIG15/TASK03/G30/OP/HOST-TWO-OFFERS-PREPARATION/01';
const CONTINUITY_KEY = 'C22/MIG15/TASK03/G30/OP/HOST-OFFERS-REJECT-CONTINUITY/01';
const EXPECTED_BUILD = '6d5853d1';

function parsePrepReport(report) {
  if (!report || report.key !== PREP_KEY || report.verdict !== 'PASS') return { ok: false, reason: 'missing or non-PASS output from the existing preparation driver' };
  const { sender, recipient, runTag, offerIds, visibleAfterHandoff } = report;
  if (!sender || !recipient || sender === recipient || !runTag) return { ok: false, reason: 'preparation sender/recipient/tag fields invalid' };
  if (!offerIds?.pact || !offerIds?.audience || offerIds.pact === offerIds.audience) return { ok: false, reason: 'preparation did not return two distinct offer IDs' };
  const handoff = visibleAfterHandoff && report.visibleBeforeHandoff?.handoff;
  if (!handoff || !handoff.from?.includes(sender) || !handoff.to?.includes(recipient) || !handoff.continueVisible) {
    return { ok: false, reason: 'preparation output does not prove the expected visible handoff to recipient' };
  }
  const rows = visibleAfterHandoff?.rows;
  if (!Array.isArray(rows)) return { ok: false, reason: 'preparation output lacks its after-handoff visible rows' };
  if (visibleAfterHandoff.inboxVisible !== true
    || !visibleAfterHandoff.headings?.some((text) => text.includes(`Złóż nową propozycję do ${sender}`))) {
    return { ok: false, reason: 'preparation output does not prove the recipient inbox was active after handoff' };
  }
  for (const [kind, id] of [['zaproponuj_pakt', offerIds.pact], ['zaproponuj_audiencje', offerIds.audience]]) {
    const matches = rows.filter((row) => row.id === id && row.kind === kind && row.sender === sender && row.detail?.includes(runTag));
    if (matches.length !== 1) return { ok: false, reason: `preparation output does not bind ${kind} ID/sender/tag exactly once` };
  }
  return { ok: true, sender, recipient, runTag, offerIds: { ...offerIds } };
}

function validateReceipt(receipt) {
  if (!receipt || receipt.key !== CONTINUITY_KEY || receipt.verdict !== 'PASS') return { ok: false, reason: 'continuity receipt key or verdict invalid' };
  const prep = parsePrepReport(receipt.preparation);
  if (!prep.ok) return prep;
  const context = receipt.hostContext;
  if (!context || context.buildId !== EXPECTED_BUILD) return { ok: false, reason: `host build pin must be ${EXPECTED_BUILD}` };
  if (!context.pageUrl || !context.buildMarker) return { ok: false, reason: 'prepared page URL and visible build marker are required' };
  if (typeof context.preparedAtUtc !== 'string' || !context.preparedAtUtc.endsWith('Z')) return { ok: false, reason: 'host context timestamp from preparation session missing/invalid' };
  return { ok: true, prep, hostContext: context };
}

function bindRejectInputs(prep, refuseKind) {
  const targetId = refuseKind === 'zaproponuj_pakt' ? prep.offerIds.pact
    : refuseKind === 'zaproponuj_audiencje' ? prep.offerIds.audience : null;
  if (!targetId) return { ok: false, reason: 'refusal kind must be one prepared offer kind' };
  const secondId = targetId === prep.offerIds.pact ? prep.offerIds.audience : prep.offerIds.pact;
  return {
    ok: true,
    refusalInputs: {
      targetId,
      secondId,
      expectedSender: prep.sender,
      activeOtherSeat: prep.sender,
      recipient: prep.recipient,
      runTag: prep.runTag,
      refuseKind,
    },
  };
}

function validateLivePair(rows, prep) {
  if (!Array.isArray(rows)) return { ok: false, reason: 'current inbox rows missing' };
  for (const [kind, id] of [['zaproponuj_pakt', prep.offerIds.pact], ['zaproponuj_audiencje', prep.offerIds.audience]]) {
    const matches = rows.filter((row) => row.id === id && row.kind === kind && row.sender === prep.sender && row.detail?.includes(prep.runTag));
    if (matches.length !== 1) return { ok: false, reason: `live inbox mismatch for prepared ${kind} row (ID, sender, tag, or multiplicity)` };
  }
  return { ok: true };
}

function verifyRecipientInbox(snapshot, expectedOtherSeat) {
  if (!snapshot?.visible && snapshot?.inboxVisible !== true) return { ok: false, reason: 'recipient inbox is not visible' };
  if (!snapshot.headings?.some((text) => text.includes(`Złóż nową propozycję do ${expectedOtherSeat}`))) {
    return { ok: false, reason: 'active recipient/other-seat heading changed' };
  }
  return { ok: true };
}

function verifyLiveContext(expected, observedPageUrl, observedBuildMarker) {
  if (!expected || expected.buildId !== EXPECTED_BUILD) return { ok: false, reason: 'wrong prepared build pin' };
  if (observedPageUrl !== expected.pageUrl) return { ok: false, reason: 'page URL changed since preparation' };
  if (!observedBuildMarker || observedBuildMarker !== expected.buildMarker) return { ok: false, reason: 'visible build marker changed since preparation' };
  return { ok: true };
}

function verifyPairStateUnchanged(before, after) {
  if (!before?.ok || !after?.ok) return { ok: false, reason: 'pair state observation missing' };
  if (before.atWar !== after.atWar || before.stateLabel !== after.stateLabel) return { ok: false, reason: 'public pair state changed' };
  return { ok: true };
}

function verifyAfterRefusal(rows, targetId, secondId, expectedKind, expectedSender, runTag) {
  const targetCount = rows.filter((row) => row.id === targetId).length;
  const secondRows = rows.filter((row) => row.id === secondId);
  const secondCount = secondRows.length;
  if (targetCount !== 0) return { ok: false, reason: 'refused target ID remains visible' };
  if (secondCount !== 1) return { ok: false, reason: 'independent second ID was substituted, duplicated, or disappeared' };
  if (secondRows[0].kind !== expectedKind || secondRows[0].sender !== expectedSender || !secondRows[0].detail?.includes(runTag)) {
    return { ok: false, reason: 'remaining second offer no longer matches its prepared kind, sender, and run tag' };
  }
  return { ok: true };
}

module.exports = { PREP_KEY, CONTINUITY_KEY, EXPECTED_BUILD, parsePrepReport, validateReceipt, bindRejectInputs, validateLivePair, verifyRecipientInbox, verifyLiveContext, verifyPairStateUnchanged, verifyAfterRefusal };

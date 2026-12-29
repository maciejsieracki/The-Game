'use strict';

const PREP_KEY = 'C22/MIG15/TASK03/G30/OP/HOST-TWO-OFFERS-PREPARATION/01';
const PRODUCER_KEY = 'C22/MIG15/TASK03/G30/OP/HOST-PREP-CONTEXT-PRODUCER/DEFENSE-01';
const EXPECTED_BUILD = '6d5853d1';

function parsePrep(report) {
  if (!report || report.key !== PREP_KEY || report.verdict !== 'PASS') return { ok: false, reason: 'original preparation JSON missing or not PASS' };
  const { sender, recipient, runTag, offerIds, visibleAfterHandoff, visibleBeforeHandoff } = report;
  if (!sender || !recipient || sender === recipient || !runTag) return { ok: false, reason: 'sender, recipient, or runTag invalid' };
  if (!offerIds?.pact || !offerIds?.audience || offerIds.pact === offerIds.audience) return { ok: false, reason: 'offer IDs missing or duplicate' };
  const handoff = visibleBeforeHandoff?.handoff;
  if (!handoff?.from?.includes(sender) || !handoff?.to?.includes(recipient) || !handoff.continueVisible) return { ok: false, reason: 'ordinary handoff evidence does not bind expected seats' };
  const rows = visibleAfterHandoff?.rows;
  if (!visibleAfterHandoff?.inboxVisible || !Array.isArray(rows)) return { ok: false, reason: 'post-handoff inbox/rows not captured' };
  if (!visibleAfterHandoff.headings?.some((h) => h.includes(`Złóż nową propozycję do ${sender}`))) return { ok: false, reason: 'post-handoff UTF-8 recipient seat heading missing' };
  for (const [kind, id] of [['zaproponuj_pakt', offerIds.pact], ['zaproponuj_audiencje', offerIds.audience]]) {
    const matches = rows.filter((row) => row.id === id && row.kind === kind && row.sender === sender && row.detail?.includes(runTag));
    if (matches.length !== 1) return { ok: false, reason: `ID/kind/sender/tag mismatch for ${kind}` };
  }
  return { ok: true, sender, recipient, runTag, offerIds: { ...offerIds } };
}

function validateContext(preparation, before, after) {
  const parsed = parsePrep(preparation);
  if (!parsed.ok) return parsed;
  if (!before || !after) return { ok: false, reason: 'both pre and post page context snapshots are required' };
  for (const [label, snap] of [['before', before], ['after', after]]) {
    if (snap.buildId !== EXPECTED_BUILD || !snap.buildMarker) return { ok: false, reason: `${label} build pin or visible marker missing/mismatched` };
    if (!snap.pageUrl || !snap.targetId) return { ok: false, reason: `${label} page URL or CDP target identity missing` };
  }
  if (before.pageUrl !== after.pageUrl || before.targetId !== after.targetId) return { ok: false, reason: 'product page URL or CDP target identity changed during preparation' };
  if (before.buildMarker !== after.buildMarker) return { ok: false, reason: 'visible build marker changed during preparation' };
  const afterIds = after.visibleOfferIds;
  if (!afterIds || afterIds.pact !== parsed.offerIds.pact || afterIds.audience !== parsed.offerIds.audience) return { ok: false, reason: 'post-run visible IDs differ from original preparation output' };
  return { ok: true, parsed };
}

function buildArtifacts(preparation, before, after) {
  const check = validateContext(preparation, before, after);
  if (!check.ok) return check;
  const preparedAtUtc = before.capturedAtUtc;
  const completedAtUtc = after.capturedAtUtc;
  if (!preparedAtUtc?.endsWith('Z') || !completedAtUtc?.endsWith('Z')) return { ok: false, reason: 'UTC timestamps missing or malformed' };
  return { ok: true, artifacts: {
    preparation,
    context: {
      key: PRODUCER_KEY, verdict: 'PASS', buildId: EXPECTED_BUILD,
      pageUrl: before.pageUrl, targetId: before.targetId,
      buildMarker: before.buildMarker, preparedAtUtc, completedAtUtc,
      pageBefore: before, pageAfter: after,
      offerIds: { ...check.parsed.offerIds }, sender: check.parsed.sender,
      recipient: check.parsed.recipient, runTag: check.parsed.runTag,
      sourcePreparationKey: PREP_KEY,
    },
  } };
}

function validateBundle(bundle) {
  if (!bundle?.preparation || !bundle?.context || bundle.context.key !== PRODUCER_KEY || bundle.context.verdict !== 'PASS') return { ok: false, reason: 'producer bundle key/verdict or original preparation missing' };
  const context = bundle.context;
  const after = context.pageAfter && { ...context.pageAfter, visibleOfferIds: context.offerIds };
  const check = validateContext(bundle.preparation, context.pageBefore, after);
  if (!check.ok) return check;
  if (context.pageUrl !== context.pageBefore.pageUrl || context.targetId !== context.pageBefore.targetId
    || context.buildMarker !== context.pageBefore.buildMarker || context.preparedAtUtc !== context.pageBefore.capturedAtUtc
    || context.completedAtUtc !== context.pageAfter?.capturedAtUtc
    || context.sender !== check.parsed.sender || context.recipient !== check.parsed.recipient || context.runTag !== check.parsed.runTag) {
    return { ok: false, reason: 'bundle top-level context does not match captured page snapshots and original report' };
  }
  return { ok: true, parsed: check.parsed };
}

module.exports = { PREP_KEY, PRODUCER_KEY, EXPECTED_BUILD, parsePrep, validateContext, buildArtifacts, validateBundle };

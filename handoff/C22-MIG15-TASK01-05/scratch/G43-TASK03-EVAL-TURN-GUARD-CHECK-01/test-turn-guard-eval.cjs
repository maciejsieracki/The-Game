'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const reader = require('./turn-snapshot-guard.cjs');
const bridge = require('./relative-expiry-bridge.cjs');

const results = [];
function run(name, fn) {
  try { results.push({ name, status: 'PASS', evidence: fn() }); }
  catch (error) { results.push({ name, status: 'FAIL', error: String(error && error.stack || error) }); }
}
function el(text = '', attrs = {}, children = {}, visible = true) {
  return { isConnected: true, innerText: text, getClientRects: () => visible ? [{}] : [],
    getAttribute: name => attrs[name] ?? null, querySelector: name => children[name] || null,
    querySelectorAll: name => children[name] || [] };
}
function page(bodyText, opts = {}) {
  const card = el('Civ A · Pokój', {}, { '.da-civname': el('Civ A') }, opts.cardVisible !== false);
  const rows = (opts.rows ?? [{ id: 'offer-7', deadline: 'wygasa za 1 turę' }]).map(x => el('row', { 'data-negot-id': x.id }, {
    '.da-nm': el('Propozycja'), '.da-deal-detail': el('Traktat'), '.da-meta': el(x.deadline)
  }, x.visible !== false));
  const audience = el('', {}, { '.da-card.them': opts.cards ?? [card],
    '.da-col-negot .da-negot.incoming[data-negot-id]': rows,
    '[data-negot-act="reject-package"]': [] }, opts.audienceVisible !== false);
  const prior = global.document;
  global.document = { body: { innerText: bodyText }, querySelector: s => s === '.civ-diplo-aud' ? audience : null };
  try { return Function(`return (${reader.readPublicState.toString()})`)()(); }
  finally { if (prior === undefined) delete global.document; else global.document = prior; }
}

run('Pinned OP bytes and real frozen template match their recorded facts', () => {
  const src = fs.readFileSync(path.join(__dirname, 'frozen-diplomacyAudience.ts'), 'utf8');
  assert.match(src, /function pendingNegotiationMetaHtml\(r: PendingNegotiationRow\)/);
  assert.match(src, /wygasa w tej turze/);
  assert.match(src, /wygasa za \$\{r\.expiresInTurns\}/);
  assert.match(src, /class="da-meta" title="' \+ esc\(tooltip\)/);
  assert.match(src, /class="da-negot incoming[\s\S]{0,300}data-negot-id/);
  return { readerBytes: fs.statSync(path.join(__dirname, 'turn-snapshot-guard.cjs')).size, templateChecks: 5 };
});
run('One visible turn survives page.evaluate serialization and emits canonical snapshot', () => {
  const s = page('Tura 7');
  assert.equal(s.status, 'READY'); assert.equal(s.turn, 7); assert.equal(s.publicSnapshot.turnText, 'Tura 7');
  assert.equal(s.offers[0].expiresAtTurn, 8);
  return s.publicSnapshot;
});
run('Contradictory visible turns block before any reduced snapshot is emitted', () => {
  for (const text of ['Tura 7 · Tura 8', 'Tura 8 then Tura 7']) {
    const s = page(text); assert.equal(s.status, 'BLOCK'); assert.equal(Object.hasOwn(s, 'publicSnapshot'), false);
  }
  return { contradictoryCases: 2, snapshotEmitted: false };
});
run('Missing turn and unavailable audience/card block', () => {
  assert.equal(page('Runda 2').status, 'BLOCK');
  assert.equal(page('Tura 7', { audienceVisible: false }).status, 'BLOCK');
  assert.equal(page('Tura 7', { cardVisible: false }).status, 'BLOCK');
  return { missingTurn: 'BLOCK', invisibleAudience: 'BLOCK', invisibleCard: 'BLOCK' };
});
run('Repeated same-number markers are accepted while malformed/unbound visible offer rows block', () => {
  const same = page('Tura 7 · Tura 07'); assert.equal(same.status, 'READY'); assert.equal(same.turn, 7);
  assert.equal(page('Tura 7', { rows: [{ id: '', deadline: 'wygasa w tej turze' }] }).status, 'BLOCK');
  assert.equal(page('Tura 7', { rows: [{ id: 'x', deadline: 'wygasa za 1 tur' }] }).status, 'BLOCK');
  assert.equal(page('Tura 7', { rows: [{ id: 'x', deadline: 'wygasa w tej turze' }, { id: 'x', deadline: 'wygasa w tej turze' }] }).status, 'BLOCK');
  return { numericEquivalentMarkers: same.publicSnapshot.observedTurnMarkers, invalidRows: 3 };
});
run('Expiry labels map countdown and due-now to T=8; before-boundary disappearance blocks', () => {
  const t7 = page('Tura 7', { rows: [{ id: 'offer-7', deadline: 'runda 2/5 · wygasa za 1 turę' }] });
  const t8 = page('Tura 8', { rows: [{ id: 'offer-7', deadline: 'wygasa w tej turze' }] });
  const t9 = page('Tura 9', { rows: [] });
  assert.equal(t7.offers[0].expiresAtTurn, 8); assert.equal(t8.offers[0].expiresAtTurn, 8);
  assert.equal(bridge.compareExpiry(t8, t9, { offerId: 'offer-7', counterpartyLabel: 'Civ A', turn: 8 }).status, 'EXPIRATION');
  assert.equal(bridge.compareExpiry(t7, t8, { offerId: 'offer-7', counterpartyLabel: 'Civ A', turn: 7 }).status, 'BLOCK');
  const skipped = page('Tura 10', { rows: [] });
  assert.equal(bridge.compareExpiry(t8, skipped, { offerId: 'offer-7', counterpartyLabel: 'Civ A', turn: 8 }).status, 'BLOCK');
  return { tMinus1Expiry: 8, dueTurnExpiry: 8, removalAfterDueTurn: 'EXPIRATION', earlyOrSkippedBoundary: 'BLOCK' };
});
run('Public war restoration is preserved; conflicting refusal evidence blocks', () => {
  const before = page('Tura 7', { rows: [{ id: 'offer-7', deadline: 'wygasa za 2 tur' }] });
  const after = { ...before, warText: 'Wojna powróciła', offers: [], publicSnapshot: { ...before.publicSnapshot, offers: [] } };
  const expected = { offerId: 'offer-7', counterpartyLabel: 'Civ A', turn: 7 };
  assert.equal(bridge.compareRefusal(before, after, expected).status, 'WAR_RETURN');
  assert.equal(bridge.compareRefusal(before, after, expected, { action: 'reject-click-confirmed', event: 'war-return' }).status, 'BLOCK');
  return { warReturn: 'WAR_RETURN', simultaneousRefusalAndWarSignals: 'BLOCK' };
});

const failed = results.filter(x => x.status !== 'PASS');
process.stdout.write(JSON.stringify({ taskKey: 'C22/MIG15/TASK03/G43/EVAL/TURN-GUARD-CHECK/01', verdict: failed.length ? 'BLOCK' : 'OFFLINE_PASS', hostOrProductQualified: false, results }, null, 2) + '\n');
if (failed.length) process.exitCode = 1;

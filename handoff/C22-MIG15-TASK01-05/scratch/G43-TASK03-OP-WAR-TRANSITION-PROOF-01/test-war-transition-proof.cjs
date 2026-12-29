'use strict';
const assert = require('node:assert/strict');
const proof = require('./war-transition-proof.cjs');
const guard = require('../G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/turn-snapshot-guard.cjs');

const visible = { isConnected: true, getClientRects: () => [1] };
function node(text = '', attrs = {}) { return { ...visible, innerText: text, getAttribute: name => attrs[name] ?? null }; }
function uiSnapshot({ turn, party = 'Macedonia', offer = null, status = 'Stan: WOJNA' }) {
  const card = { ...node(`${party}\n${status}`), querySelector: selector => selector === '.da-civname' ? node(party) : null };
  const offerRow = offer ? {
    ...node(),
    querySelector: selector => selector === '.da-meta' ? node(offer.deadlineText)
      : selector === '.da-nm' ? node('Pokój')
      : selector === '.da-deal-detail' ? node('Traktat') : null
  } : null;
  const audience = {
    ...visible,
    querySelectorAll: selector => selector === '.da-card.them' ? [card]
      : selector === '.da-col-negot .da-negot.incoming[data-negot-id]' ? (offerRow ? [offerRow] : [])
      : selector === '[data-negot-act="reject-package"]' ? [] : []
  };
  offerRow?.getAttribute && (offerRow.getAttribute = name => name === 'data-negot-id' ? offer.id : null);
  global.document = {
    body: { innerText: `Diplomacja\nTura ${turn}` },
    querySelector: selector => selector === '.civ-diplo-aud' ? audience : null
  };
  return guard.readPublicState();
}

const before = uiSnapshot({ turn: 8, offer: { id: 'n-17', deadlineText: 'wygasa w tej turze' }, status: 'Stan: WOJNA' });
const after = uiSnapshot({ turn: 9, status: 'Stan: POKÓJ' });
assert.equal(before.status, 'READY');
assert.equal(after.status, 'READY');
const result = proof.proveWarTransition(before, after, 'n-17');
assert.equal(result.status, 'PROVEN');
assert.equal(result.cause, 'expiry');
assert.equal(result.before.warState, 'war');
assert.equal(result.after.warState, 'peace');

const earlyGone = proof.proveWarTransition(
  uiSnapshot({ turn: 8, offer: { id: 'n-17', deadlineText: 'wygasa za 1 turę' } }),
  uiSnapshot({ turn: 9, status: 'Stan: POKÓJ' }), 'n-17');
assert.equal(earlyGone.status, 'BLOCK');
assert.match(earlyGone.reason, /disappeared without a public cause/);

const stillPresent = proof.proveWarTransition(
  uiSnapshot({ turn: 8, offer: { id: 'n-17', deadlineText: 'wygasa w tej turze' } }),
  uiSnapshot({ turn: 9, offer: { id: 'n-17', deadlineText: 'wygasa w tej turze' }, status: 'Stan: POKÓJ' }), 'n-17');
assert.equal(stillPresent.status, 'BLOCK');
assert.match(stillPresent.reason, /offer remains public/);

const partyMismatch = proof.proveWarTransition(
  uiSnapshot({ turn: 8, offer: { id: 'n-17', deadlineText: 'wygasa w tej turze' } }),
  uiSnapshot({ turn: 9, party: 'Rome', status: 'Stan: POKÓJ' }), 'n-17');
assert.equal(partyMismatch.status, 'BLOCK');
assert.ok(partyMismatch.missing.includes('same counterparty in before/after snapshots'));

const missingWar = proof.proveWarTransition(
  uiSnapshot({ turn: 8, offer: { id: 'n-17', deadlineText: 'wygasa w tej turze' } }),
  uiSnapshot({ turn: 9, status: '' }), 'n-17');
assert.equal(missingWar.status, 'BLOCK');
assert.ok(missingWar.missing.includes('public war status text'));

const missingTurn = proof.proveWarTransition({ ...before, turn: null }, after, 'n-17');
assert.equal(missingTurn.status, 'BLOCK');
assert.ok(missingTurn.missing.includes('turn'));

process.stdout.write(JSON.stringify({ key: proof.KEY, verdict: 'OFFLINE_PASS', checks: 6, browserUsed: false, productQualification: false }, null, 2) + '\n');

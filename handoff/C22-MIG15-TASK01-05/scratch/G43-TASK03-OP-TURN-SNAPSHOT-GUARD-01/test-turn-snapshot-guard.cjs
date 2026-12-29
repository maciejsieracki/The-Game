'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const reader = require('./turn-snapshot-guard.cjs');
const bridge = require('./relative-expiry-bridge.cjs');

const tests = [];
function test(name, fn) {
  try { tests.push({ name, status: 'PASS', evidence: fn() }); }
  catch (error) { tests.push({ name, status: 'FAIL', error: String(error && error.stack || error) }); }
}
function el(text = '', attrs = {}, children = {}) {
  return {
    isConnected: true, innerText: text, getClientRects: () => [{}],
    getAttribute: name => attrs[name] ?? null,
    querySelector: selector => children[selector] || null,
    querySelectorAll: selector => children[selector] || []
  };
}
function publicPage(turnText, deadlineText = 'wygasa za 1 turę', { offer = true, warText = 'Pokój', repeatCard = false } = {}) {
  const name = el('Civ A');
  const card = el(`Civ A · ${warText}`, {}, { '.da-civname': name });
  const rows = offer ? [el('offer', { 'data-negot-id': 'offer-7' }, {
    '.da-nm': el('Propozycja'), '.da-deal-detail': el('Traktat'), '.da-meta': el(deadlineText)
  })] : [];
  const audience = el('', {}, { '.da-card.them': repeatCard ? [card, card] : [card], '.da-col-negot .da-negot.incoming[data-negot-id]': rows, '[data-negot-act="reject-package"]': [] });
  const savedDocument = global.document;
  global.document = { body: { innerText: turnText }, querySelector: selector => selector === '.civ-diplo-aud' ? audience : null };
  try {
    // Same serialization boundary as page.evaluate: the function receives no Node closure.
    const serialized = Function(`return (${reader.readPublicState.toString()})`)();
    return serialized();
  } finally {
    if (savedDocument === undefined) delete global.document;
    else global.document = savedDocument;
  }
}

test('real frozen template has incoming row identity and visible expiry metadata', () => {
  const source = fs.readFileSync(path.join(__dirname, 'frozen-diplomacyAudience.ts'), 'utf8');
  assert.match(source, /function pendingNegotiationMetaHtml\(r: PendingNegotiationRow\)/);
  assert.match(source, /wygasa w tej turze/);
  assert.match(source, /wygasa za \$\{r\.expiresInTurns\}/);
  assert.match(source, /class="da-meta" title="' \+ esc\(tooltip\)/);
  assert.match(source, /class="da-negot incoming[\s\S]{0,300}data-negot-id/);
  return { frozenTemplate: 'gra/src/ui/diplomacyAudience.ts@cfbe3ae0', verified: ['expiry label output', '.da-meta', 'incoming row', 'data-negot-id'] };
});

test('the actual full-state read function survives page.evaluate serialization', () => {
  const state = publicPage('Tura 7');
  assert.equal(state.status, 'READY');
  assert.equal(state.turn, 7);
  assert.equal(state.offers[0].expiresAtTurn, 8);
  return state.publicSnapshot;
});

test('conflicting visible Tura 7 and Tura 8 markers block before snapshot reduction', () => {
  const state = publicPage('Tura 7 · Tura 8');
  assert.equal(state.status, 'BLOCK');
  assert.deepEqual(state.detail.turnMarkers, [7, 8]);
  assert.equal(Object.hasOwn(state, 'publicSnapshot'), false);
  return state;
});

test('repeated identical visible marker remains one unambiguous turn', () => {
  const state = publicPage('Tura 7 · Tura 7');
  assert.equal(state.status, 'READY');
  assert.equal(state.turn, 7);
  assert.deepEqual(state.publicSnapshot.observedTurnMarkers, [7, 7]);
  return state.publicSnapshot;
});

test('missing visible turn marker blocks', () => {
  const state = publicPage('Runda 2');
  assert.equal(state.status, 'BLOCK');
  return state;
});

test('real countdown and due-now labels agree at expiry boundary T=8', () => {
  const before = publicPage('Tura 7', 'wygasa za 1 turę');
  const due = publicPage('Tura 8', 'wygasa w tej turze');
  const after = publicPage('Tura 9', '', { offer: false });
  assert.equal(before.offers[0].expiresAtTurn, 8);
  assert.equal(due.offers[0].expiresAtTurn, 8);
  const expired = bridge.compareExpiry(due, after, { offerId: 'offer-7', counterpartyLabel: 'Civ A', turn: 8 });
  assert.equal(expired.status, 'EXPIRATION');
  const early = bridge.compareExpiry(before, due, { offerId: 'offer-7', counterpartyLabel: 'Civ A', turn: 7 });
  assert.equal(early.status, 'BLOCK');
  return { tMinus1: before.offers[0].expiresAtTurn, dueTurn: due.offers[0].expiresAtTurn, dueToAfter: expired.status, earlyRemoval: early.status };
});

test('war-return regression: explicit public return is classified, simultaneous confirmed rejection blocks', () => {
  const before = publicPage('Tura 7', 'wygasa za 2 tur', { warText: 'Pokój' });
  const returned = publicPage('Tura 7', '', { offer: false, warText: 'Wojna powróciła' });
  const result = bridge.compareRefusal(before, returned, { offerId: 'offer-7', counterpartyLabel: 'Civ A', turn: 7 });
  assert.equal(result.status, 'WAR_RETURN');
  const conflicting = bridge.compareRefusal(before, returned, { offerId: 'offer-7', counterpartyLabel: 'Civ A', turn: 7 }, { action: 'reject-click-confirmed', event: 'war-return' });
  assert.equal(conflicting.status, 'BLOCK');
  return { publicWarReturn: result.status, rejectAndWarConflict: conflicting.status };
});

test('nonunique audience and malformed expiry labels block', () => {
  assert.equal(publicPage('Tura 7', 'wygasa za 1 tur').status, 'BLOCK');
  assert.equal(publicPage('Tura 7', 'wygasa w tej turze', { repeatCard: true }).status, 'BLOCK');
  return { wrongUnit: 'BLOCK', multipleCounterpartyCards: 'BLOCK' };
});

const out = { taskKey: reader.KEY, baseline: 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81 / The-Game gra/src', tests, verdict: tests.every(item => item.status === 'PASS') ? 'OFFLINE_PASS' : 'OFFLINE_FAIL', hostOrProductQualified: false };
process.stdout.write(JSON.stringify(out, null, 2) + '\n');
if (tests.some(item => item.status !== 'PASS')) process.exitCode = 1;

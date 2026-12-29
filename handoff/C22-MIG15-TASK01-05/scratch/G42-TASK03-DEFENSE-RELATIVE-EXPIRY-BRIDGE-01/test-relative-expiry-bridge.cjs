'use strict';
const assert = require('node:assert/strict');
const input = require('./public-expiry-input.cjs');
const frozen = require('./frozen-classifier-input.cjs');
const adapted = require('./adapted-refusal-cause-fix.cjs');
const bridge = require('./relative-expiry-bridge.cjs');

const expected = { offerId: 'offer-7', counterpartyLabel: 'Civ A', turn: 7 };
function state(turn, deadlineText, expiresAtTurn, options = {}) {
  return {
    status: 'READY', counterparty: 'Civ A', turn, warText: options.warText || 'Pokój',
    offers: options.present === false ? [] : [{ id: 'offer-7', deadlineText, expiresAtTurn }],
    publicSnapshot: { turnText: `Tura ${turn}`, visibleDeadlineText: deadlineText, counterpartyText: options.warText || 'Pokój' }
  };
}
const checks = [];
function test(name, fn) {
  try { const evidence = fn(); checks.push({ name, pass: true, evidence }); }
  catch (error) { checks.push({ name, pass: false, error: String(error && error.stack || error) }); }
}

test('pinned original classifier reproduces EVAL red for all three real relative labels', () => {
  const labels = ['wygasa w tej turze', 'wygasa za 1 turę', 'runda 2/5 · wygasa za 3 tur'];
  const parsed = labels.map(label => frozen.parseDeadlineTurn(label));
  assert.deepEqual(parsed, [null, null, null]);
  return { labels, parsed, pinnedOriginal: true };
});
test('due-now public label preserves exact text and maps to current turn', () => {
  const result = input.readSnapshot({ turnText: 'Tura 8', offers: [{ id: 'offer-7', deadlineText: 'wygasa w tej turze' }] });
  assert.equal(result.offers[0].deadlineText, 'wygasa w tej turze');
  assert.equal(result.offers[0].expiresAtTurn, 8);
  assert.equal(adapted.parseDeadlineTurn(result.offers[0].deadlineText, result.turn), 8);
  return result.offers[0];
});
test('singular public countdown maps one turn forward and preserves exact source label', () => {
  const result = input.readSnapshot({ turnText: 'Tura 7', offers: [{ id: 'offer-7', deadlineText: 'wygasa za 1 turę' }] });
  assert.equal(result.offers[0].deadlineText, 'wygasa za 1 turę');
  assert.equal(result.offers[0].expiresAtTurn, 8);
  assert.equal(adapted.parseDeadlineTurn(result.offers[0].deadlineText, result.turn), 8);
  return result.offers[0];
});
test('plural round-prefixed label maps N turns forward without text rewriting', () => {
  const text = 'runda 2/5 · wygasa za 3 tur';
  const result = input.readSnapshot({ turnText: 'Tura 7', offers: [{ id: 'offer-7', deadlineText: text }] });
  assert.equal(result.offers[0].deadlineText, text);
  assert.equal(result.offers[0].expiresAtTurn, 10);
  assert.equal(adapted.parseDeadlineTurn(text, 7), 10);
  return result.offers[0];
});
test('same deadline resolves from T-1 countdown and T due-now label', () => {
  const oneBefore = input.readSnapshot({ turnText: 'Tura 7', offers: [{ id: 'offer-7', deadlineText: 'wygasa za 1 turę' }] });
  const dueTurn = input.readSnapshot({ turnText: 'Tura 8', offers: [{ id: 'offer-7', deadlineText: 'wygasa w tej turze' }] });
  assert.equal(oneBefore.offers[0].expiresAtTurn, dueTurn.offers[0].expiresAtTurn);
  return { tMinus1: oneBefore.offers[0], t: dueTurn.offers[0] };
});
test('offer remains valid on deadline turn and expires after it', () => {
  const before = state(8, 'wygasa w tej turze', 8);
  const after = state(9, 'wygasa w tej turze', 8, { present: false });
  const result = bridge.compareExpiry(before, after, { ...expected, turn: 8 });
  assert.equal(result.status, 'EXPIRATION');
  return result;
});
test('removal one turn before the source-defined expiry boundary blocks', () => {
  const before = state(7, 'wygasa za 1 turę', 8);
  const after = state(8, 'wygasa za 1 turę', 8, { present: false });
  const result = bridge.compareExpiry(before, after, expected);
  assert.equal(result.status, 'BLOCK');
  assert.match(result.reason, /source-defined expiry boundary/);
  return result;
});
test('skipping the boundary blocks', () => {
  const before = state(8, 'wygasa w tej turze', 8);
  const after = state(10, 'wygasa w tej turze', 8, { present: false });
  const result = bridge.compareExpiry(before, after, { ...expected, turn: 8 });
  assert.equal(result.status, 'BLOCK');
  return result;
});
test('relative visible label and numeric expiry contradiction blocks', () => {
  const before = state(7, 'wygasa za 1 turę', 9);
  const after = state(8, 'wygasa za 1 turę', 9, { present: false });
  const result = bridge.compareExpiry(before, after, expected);
  assert.equal(result.status, 'BLOCK');
  assert.match(result.reason, /conflicts with parsed public label/);
  return result;
});
test('wrong Polish unit blocks without normalizing or guessing', () => {
  const result = bridge.classifyOutcome(state(7, 'wygasa za 1 tur', 8), state(8, 'wygasa za 1 tur', 8, { present: false }), expected, { observation: 'turn-boundary' });
  assert.equal(result.status, 'BLOCK');
  return result;
});
test('future deadline permits confirmed same-turn refusal', () => {
  const result = bridge.compareRefusal(state(7, 'wygasa za 1 turę', 8), state(7, 'wygasa za 1 turę', 8, { present: false }), expected, { action: 'reject-click-confirmed' });
  assert.equal(result.status, 'REFUSAL');
  return result;
});
test('simultaneous confirmed rejection and war return remains BLOCK', () => {
  const before = state(7, 'wygasa za 2 tur', 9);
  const after = state(7, 'wygasa za 2 tur', 9, { present: false, warText: 'Wojna powróciła' });
  const result = bridge.classifyOutcome(before, after, expected, { action: 'reject-click-confirmed', event: 'war-return' });
  assert.equal(result.status, 'BLOCK');
  assert.match(result.reason, /signals conflict/);
  return result;
});
test('historical EVAL synthetic absolute/text conflict remains blocked', () => {
  const before = state(7, 'wygasa z końcem T9', 8);
  const after = state(8, 'wygasa z końcem T9', 8, { present: false });
  const result = bridge.compareExpiry(before, after, expected);
  assert.equal(result.status, 'BLOCK');
  assert.match(result.reason, /public expiry parser rejected source state/);
  return result;
});

if (checks.some(check => !check.pass)) process.exitCode = 1;
process.stdout.write(JSON.stringify({ taskKey: bridge.KEY, checks, verdict: checks.every(check => check.pass) ? 'BRIDGE_OFFLINE_PASS' : 'BRIDGE_OFFLINE_FAIL', browserUsed: false }, null, 2) + '\n');

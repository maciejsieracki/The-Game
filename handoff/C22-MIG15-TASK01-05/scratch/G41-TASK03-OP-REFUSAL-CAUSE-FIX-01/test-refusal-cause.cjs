'use strict';
const assert = require('node:assert/strict');
const oracle = require('./refusal-cause-fix.cjs');
const expected = { offerId: 'offer-7', counterpartyLabel: 'Civ A', turn: 7 };
function state(turn, offers, warText = 'Wojna') {
  return { status: 'READY', counterparty: 'Civ A', turn, warText, offers,
    publicSnapshot: { counterpartyText: warText, offers, turnText: `Tura ${turn}` } };
}
function offer(expiresAtTurn) { return { id: 'offer-7', deadlineText: `wygasa z końcem T${expiresAtTurn}`, expiresAtTurn }; }
function classify(before, after, evidence) { return oracle.classifyOutcome(before, after, expected, evidence); }
function verdict(id, value, status) {
  assert.equal(value.status, status, `${id}: ${JSON.stringify(value)}`);
  return { id, status: value.status, cause: value.cause || value.reason || null };
}
const cases = [];
cases.push(verdict('confirmed-public-rejection', classify(state(7, [offer(9)]), state(7, []), { action: 'reject-click-confirmed' }), 'REFUSAL'));
cases.push(verdict('same-turn-disappearance-without-provenance', classify(state(7, [offer(9)]), state(7, []), {}), 'BLOCK'));
cases.push(verdict('expiry-exact-boundary', classify(state(7, [offer(8)]), state(8, []), { observation: 'turn-boundary' }), 'EXPIRATION'));
cases.push(verdict('expiry-before-deadline', classify(state(7, [offer(9)]), state(8, []), { observation: 'turn-boundary' }), 'BLOCK'));
cases.push(verdict('already-past-deadline-ambiguous', classify(state(7, [offer(6)]), state(8, []), { observation: 'turn-boundary' }), 'BLOCK'));
cases.push(verdict('explicit-war-return', classify(state(7, [offer(8)], 'Pokój'), state(8, [], 'Wojna powróciła'), { event: 'war-return' }), 'WAR_RETURN'));
cases.push(verdict('unattributed-war-change', classify(state(7, [offer(8)]), state(8, [], 'Pokój'), { observation: 'turn-boundary' }), 'BLOCK'));
cases.push(verdict('expiry-and-war-change-collide', classify(state(7, [offer(8)]), state(8, [], 'Pokój'), { observation: 'turn-boundary' }), 'BLOCK'));
console.log(JSON.stringify({ result: 'CAUSE_CLASSIFICATION_TESTS_PASS', browserUsed: false, cases }, null, 2));

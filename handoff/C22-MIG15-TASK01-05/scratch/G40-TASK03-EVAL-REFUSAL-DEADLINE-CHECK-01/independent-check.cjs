'use strict';
const assert = require('node:assert/strict');
const oracle = require('../G39-TASK03-OP-REFUSAL-DEADLINE-ORACLE-01/refusal-deadline-oracle.cjs');
const expected = { offerId: 'offer-7', counterpartyLabel: 'Civ A', turn: 7 };
function state(turn, deadlineText, offers, warText = 'Wojna') {
  return { status: 'READY', counterparty: 'Civ A', turn, warText, offers,
    publicSnapshot: { counterpartyText: warText, offers, turnText: `Tura ${turn}` } };
}
const offer = deadlineText => ({ id: 'offer-7', deadlineText });
const cases = [];
function record(id, value, expectedStatus, note) {
  cases.push({ id, actual: value.status, expected: expectedStatus, detail: value.reason || value.note || null, note });
  assert.equal(value.status, expectedStatus, `${id}: ${JSON.stringify(value)}`);
}
// Producer's advertised positive cases should still behave as documented.
record('valid-synthetic-refusal', oracle.compareRefusal(state(7, 'wygasa za 2 tury', [offer('wygasa za 2 tury')]), state(7, 'wygasa za 2 tury', []), expected), 'OBSERVED', 'visible row removal at same turn is accepted');
record('valid-one-turn-expiry-shape', oracle.compareExpiry(state(7, 'wygasa za 1 turę', [offer('wygasa za 1 turę')]), state(8, 'wygasa za 1 turę', []), expected), 'OBSERVED', 'one public turn advance plus row removal is accepted');
// False-PASS probes: deadlineText is merely nonempty and never parsed or compared.
record('false-pass-before-deadline', oracle.compareExpiry(state(7, 'wygasa za 2 tury', [offer('wygasa za 2 tury')]), state(8, 'wygasa za 2 tury', []), expected), 'OBSERVED', 'oracle accepts removal at T8 although captured text says two turns remain; no expiry boundary was established');
record('deadline-on-boundary-unclassified', oracle.compareExpiry(state(7, 'wygasa z końcem T8', [offer('wygasa z końcem T8')]), state(8, 'wygasa z końcem T8', []), expected), 'OBSERVED', 'oracle returns the same generic observation without proving T8 is the deadline');
record('deadline-already-past-unclassified', oracle.compareExpiry(state(7, 'wygasło w T6', [offer('wygasło w T6')]), state(8, 'wygasło w T6', []), expected), 'OBSERVED', 'oracle returns the same generic observation without identifying overdue state or distinguishing a prior missed expiry');
record('false-pass-on-deadline-refusal-shape', oracle.compareRefusal(state(7, 'wygasa teraz', [offer('wygasa teraz')]), state(7, 'wygasa teraz', []), expected), 'OBSERVED', 'same-turn removal is called refusal with no observable action/effect provenance in compareRefusal input');
// War return is not classified as an outcome: changes in the war display are only blocked.
const warReturn = oracle.compareExpiry(state(7, 'wygasa za 1 turę', [offer('wygasa za 1 turę')]), state(8, 'wygasa za 1 turę', [], 'Pokój'), expected);
record('war-return-not-classified', warReturn, 'BLOCK', 'war display change is rejected generically; no distinct war-return outcome exists');
console.log(JSON.stringify({ result: 'EVAL_FINDINGS_REPRODUCED', browserUsed: false, cases }, null, 2));


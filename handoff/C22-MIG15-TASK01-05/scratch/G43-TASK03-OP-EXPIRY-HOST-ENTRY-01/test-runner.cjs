'use strict';
// Offline-only negative contract tests. No browser, product, or host is touched.
const assert = require('node:assert/strict');
const { checkObservation } = require('./runner.cjs');
const cases = [
  ['reader unavailable', checkObservation('refusal', 'x', { status: 'BLOCK' }), 'BLOCK'],
  ['reader absent', checkObservation('refusal', 'x', null), 'BLOCK'],
  ['missing requested ID', checkObservation('expiry', '', { status: 'READY', turn: 8, offers: [] }), 'BLOCK'],
  ['missing visible offer', checkObservation('refusal', 'x', { status: 'READY', turn: 8, offers: [] }), 'BLOCK'],
  ['mismatched visible offer', checkObservation('war-return', 'x', { status: 'READY', turn: 8, offers: [{ id: 'y' }] }), 'BLOCK'],
  ['duplicate visible offer', checkObservation('expiry', 'x', { status: 'READY', turn: 8, offers: [{ id: 'x' }, { id: 'x' }] }), 'BLOCK'],
  ['unsupported path', checkObservation('send', 'x', { status: 'READY', turn: 8, offers: [{ id: 'x' }] }), 'BLOCK'],
  ['valid refusal observation stays non-pass', checkObservation('refusal', 'x', { status: 'READY', turn: 8, offers: [{ id: 'x' }] }), 'OBSERVED_ONLY'],
  ['valid expiry observation stays non-pass', checkObservation('expiry', 'x', { status: 'READY', turn: 8, offers: [{ id: 'x' }] }), 'OBSERVED_ONLY'],
  ['valid war return observation stays non-pass', checkObservation('war-return', 'x', { status: 'READY', turn: 8, offers: [{ id: 'x' }], warText: 'Rozejm' }), 'OBSERVED_ONLY'],
];
for (const [name, result, expected] of cases) assert.equal(result.status, expected, name);
assert.ok(cases.slice(-3).every(c => c[1].status !== 'PASS'));
process.stdout.write(`EXPIRY_HOST_ENTRY_NEGATIVE_TESTS_OK ${cases.length}; synthetic only; hostPass=false\n`);

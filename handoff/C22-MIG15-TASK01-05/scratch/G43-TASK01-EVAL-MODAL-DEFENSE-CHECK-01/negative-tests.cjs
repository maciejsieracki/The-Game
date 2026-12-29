'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { getFrozenTemplateFacts, verifyFrozenBuild } = require('../G43-TASK01-OP-MODAL-IDENTITY-READER-01/modal-identity-reader.cjs');
const { guardPartySubstitution, guardRealTemplate, guardTurnSubstitution } = require('./modal-substitution-guard.cjs');

const BUILD = path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02', 'index.html');
const OP_DIR = path.resolve(__dirname, '..', 'G43-TASK01-OP-MODAL-IDENTITY-READER-01');
const EVAL_DIR = path.resolve(__dirname, '..', 'G43-TASK01-EVAL-MODAL-BIND-CHECK-01');

function verifyPin(file, expected) {
  const bytes = fs.readFileSync(file);
  const actual = { path: file, bytes: bytes.length, sha256: crypto.createHash('sha256').update(bytes).digest('hex') };
  assert.equal(actual.bytes, expected.bytes, `size pin mismatch: ${file}`);
  assert.equal(actual.sha256, expected.sha256, `SHA-256 pin mismatch: ${file}`);
  return actual;
}

function readJson(file) {
  const bytes = fs.readFileSync(file);
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) return JSON.parse(bytes.subarray(2).toString('utf16le'));
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) return JSON.parse(bytes.subarray(3).toString('utf8'));
  return JSON.parse(bytes.toString('utf8'));
}

const inputPins = [
  verifyFrozenBuild(),
  verifyPin(path.join(OP_DIR, 'modal-identity-reader.cjs'), { bytes: 8971, sha256: '7879a3ba2c3820bae12dc56367e36d5d552290d4307d122bf7c736db56cb0692' }),
  verifyPin(path.join(OP_DIR, 'negative-tests.cjs'), { bytes: 3318, sha256: '08dc0ed5c4b5b9b28c6c9927c6f93c581e76243ed105299909a3d362147cc30b' }),
  verifyPin(path.join(EVAL_DIR, 'independent-eval.cjs'), { bytes: 3397, sha256: 'c2ffe3dd73fcdf4f903937b75f5985331da9ee1eaadbf58c199b317f7c347e2e' }),
  verifyPin(path.join(EVAL_DIR, 'offline-eval.json'), { bytes: 5088, sha256: '57854f36461cdc294db529150056376047f47d291b9927ef6ca6bf80f7b1e2dd' }),
];

const buildPin = verifyFrozenBuild();
const facts = getFrozenTemplateFacts(fs.readFileSync(buildPin.path, 'utf8'));
assert.equal(facts.rowCarriesInboxId, true);
assert.equal(facts.modalCarriesInboxId, false);
assert.equal(facts.modalCarriesVisibleAmountField, false);
assert.equal(facts.modalCarriesTurnField, false);

// BEFORE: read only the independently pinned EVAL output. Its prior synthetic
// shared-ID controls exposed these fail-open substitutions; do not replay them
// or create any modal ID here.
const evalOutput = readJson(path.join(EVAL_DIR, 'offline-eval.json'));
const priorParty = evalOutput.results.find((r) => r.name.startsWith('party substitution'));
const priorTurn = evalOutput.results.find((r) => r.name.startsWith('turn substitution'));
assert.equal(priorParty.actual, 'PASS_READ_ONLY_BINDING');
assert.equal(priorParty.expected, 'BLOCK');
assert.equal(priorTurn.actual, 'PASS_READ_ONLY_BINDING');
assert.equal(priorTurn.expected, 'BLOCK');

// AFTER: the new independent guards reject the party substitution and scalar
// turn substitution. The supplied checks contain no modal ID and cannot qualify.
const partyChanged = guardPartySubstitution({ expectedParty: 'Polska', rowParty: 'Grecja', modalParty: 'Grecja' });
assert.equal(partyChanged.verdict, 'BLOCK');
assert.match(partyChanged.reason, /party substitution conflicts/);

const singleTurnMissingAnchors = guardTurnSubstitution({ visibleTurn: 9 });
assert.equal(singleTurnMissingAnchors.verdict, 'BLOCK');
assert.match(singleTurnMissingAnchors.reason, /independent selected-entry and modal turn anchors are missing/);

const scalarTurnChanged = guardTurnSubstitution({ visibleTurn: 9, entryTurn: 8, modalTurn: 8 });
assert.equal(scalarTurnChanged.verdict, 'BLOCK');
assert.match(scalarTurnChanged.reason, /scalar turn substitution conflicts/);

const partyAnchorMissing = guardPartySubstitution({ rowParty: 'Grecja', modalParty: 'Grecja' });
assert.equal(partyAnchorMissing.verdict, 'BLOCK');
assert.match(partyAnchorMissing.reason, /independent visible party anchor is missing/);

const actualTemplate = guardRealTemplate(facts, { visibleTurn: 8, rowParty: 'Polska', modalParty: 'Polska' });
assert.equal(actualTemplate.verdict, 'BLOCK');
assert.match(actualTemplate.reason, /no public shared inbox ID/);

const cases = [
  { name: 'before EVAL party substitution finding (pinned, not replayed)', verdict: 'BLOCK', result: 'prior evaluator had fail-open PASS_READ_ONLY_BINDING' },
  { name: 'before EVAL scalar turn finding (pinned, not replayed)', verdict: 'BLOCK', result: 'prior evaluator had fail-open PASS_READ_ONLY_BINDING' },
  { name: 'after party substitution vs independent anchor', verdict: partyChanged.verdict, result: partyChanged.reason },
  { name: 'after party anchor absent on real template', verdict: partyAnchorMissing.verdict, result: partyAnchorMissing.reason },
  { name: 'after scalar turn with no independent anchors', verdict: singleTurnMissingAnchors.verdict, result: singleTurnMissingAnchors.reason },
  { name: 'after scalar turn differs from independent anchors', verdict: scalarTurnChanged.verdict, result: scalarTurnChanged.reason },
  { name: 'real frozen template contract', verdict: actualTemplate.verdict, result: actualTemplate.reason },
];
assert.ok(cases.every((entry) => entry.verdict === 'BLOCK'));

process.stdout.write(`${JSON.stringify({ verdict: 'BLOCK_NO_SHARED_MODAL_ID_OR_TURN_ANCHORS', buildPin, inputPins, priorEval: { partyActual: priorParty.actual, partyExpected: priorParty.expected, turnActual: priorTurn.actual, turnExpected: priorTurn.expected }, frozenTemplate: { rowCarriesInboxId: facts.rowCarriesInboxId, modalCarriesInboxId: facts.modalCarriesInboxId, modalCarriesVisibleAmountField: facts.modalCarriesVisibleAmountField, modalCarriesTurnField: facts.modalCarriesTurnField }, cases }, null, 2)}\n`);

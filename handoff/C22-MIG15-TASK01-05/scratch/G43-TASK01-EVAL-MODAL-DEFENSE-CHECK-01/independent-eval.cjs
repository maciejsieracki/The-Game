'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { bindVisibleEvidence, getFrozenTemplateFacts, verifyFrozenBuild } = require('../G43-TASK01-OP-MODAL-IDENTITY-READER-01/modal-identity-reader.cjs');
const { guardPartySubstitution, guardRealTemplate, guardTurnSubstitution } = require('./modal-substitution-guard.cjs');

const sourceDir = path.resolve(__dirname, '..', 'G43-TASK01-DEFENSE-MODAL-SUBSTITUTIONS-01');
const opDir = path.resolve(__dirname, '..', 'G43-TASK01-OP-MODAL-IDENTITY-READER-01');
const evalDir = path.resolve(__dirname, '..', 'G43-TASK01-EVAL-MODAL-BIND-CHECK-01');
const defensePins = [
  ['modal-substitution-guard.cjs', 3241, '21f3ef4ff76c31366b1528358f1db616114d41b3c44d0a964055102931eaa9dc'],
  ['negative-tests.cjs', 5929, '4feff002065a14346f17f9da8d58abce96696916195bebf4af92716dd2928a7b'],
  ['offline-check.json', 3303, 'b9d5fe4355afa81eb3cc803a6833b7cc495adb28dd262b5027c0090befd3cbd6'],
  ['README.md', 2146, 'ba289670c5d6d3d740b5b52ea58f3540a8157e0970def488dc23fc2e4ec8afa0'],
  ['RESULT.md', 1426, '476d27a00a593bd50ff8c6b69141f941da4be768e99aaa788a129747c76646ca'],
  ['SHA256SUMS.txt', 447, 'ebeaff7fb8fa2bc3b4e8fada2dbdb7de991757b6dd0d7ecf8cca99ac047c9ed6'],
];

function pin(file) {
  const data = fs.readFileSync(file);
  return { path: file, bytes: data.length, sha256: crypto.createHash('sha256').update(data).digest('hex') };
}
function assertPin(file, bytes, sha256) {
  const actual = pin(file);
  assert.equal(actual.bytes, bytes, `size mismatch: ${file}`);
  assert.equal(actual.sha256, sha256, `SHA-256 mismatch: ${file}`);
  return actual;
}

const inputs = defensePins.map(([name, bytes, sha]) => assertPin(path.join(sourceDir, name), bytes, sha));
const buildPin = verifyFrozenBuild();
const facts = getFrozenTemplateFacts(fs.readFileSync(buildPin.path, 'utf8'));
assert.equal(facts.rowCarriesInboxId, true);
assert.equal(facts.modalCarriesInboxId, false);
assert.equal(facts.modalCarriesVisibleAmountField, false);
assert.equal(facts.modalCarriesTurnField, false);

const noSelectedId = bindVisibleEvidence({ visiblePageCount: 1, pageUrl: '', pageTitle: '' }, undefined);
assert.equal(noSelectedId.verdict, 'BLOCK');
assert.match(noSelectedId.reason, /selected inbox ID missing/);

const partyChanged = guardPartySubstitution({ expectedParty: 'Polska', rowParty: 'Grecja', modalParty: 'Grecja' });
assert.equal(partyChanged.verdict, 'BLOCK');
const partyAnchorMissing = guardPartySubstitution({ rowParty: 'Grecja', modalParty: 'Grecja' });
assert.equal(partyAnchorMissing.verdict, 'BLOCK');
const turnMissing = guardTurnSubstitution({ visibleTurn: 9 });
assert.equal(turnMissing.verdict, 'BLOCK');
const turnChanged = guardTurnSubstitution({ visibleTurn: 9, entryTurn: 8, modalTurn: 8 });
assert.equal(turnChanged.verdict, 'BLOCK');
const realTemplate = guardRealTemplate(facts);
assert.equal(realTemplate.verdict, 'BLOCK');

// Deliberate limit: do not make a synthetic shared ID. Without one, page and
// ID substitution cannot be replayed as a positive-binding test. The guard
// itself checks party and turn anchors; it has no page identity inputs.
const cases = [
  { name: 'selected ID absent; no invented/shared ID supplied', verdict: noSelectedId.verdict, reason: noSelectedId.reason },
  { name: 'paired party substitution', verdict: partyChanged.verdict, reason: partyChanged.reason },
  { name: 'missing independent party anchor', verdict: partyAnchorMissing.verdict, reason: partyAnchorMissing.reason },
  { name: 'scalar turn with missing anchors', verdict: turnMissing.verdict, reason: turnMissing.reason },
  { name: 'scalar turn differs from independent anchors', verdict: turnChanged.verdict, reason: turnChanged.reason },
  { name: 'actual frozen modal lacks shared ID, amount, and turn fields', verdict: realTemplate.verdict, reason: realTemplate.reason },
];
process.stdout.write(`${JSON.stringify({ verdict: 'BLOCK_REAL_MODAL_UNQUALIFIED; PAGE_SUBSTITUTION_NOT_COVERED', buildPin, inputPins: inputs, frozenTemplate: { rowCarriesInboxId: facts.rowCarriesInboxId, modalCarriesInboxId: facts.modalCarriesInboxId, modalCarriesVisibleAmountField: facts.modalCarriesVisibleAmountField, modalCarriesTurnField: facts.modalCarriesTurnField }, cases, coverage: { pageSubstitution: 'NOT_TESTED: defense API has no page identity anchor; no synthetic shared ID supplied', idSubstitution: 'FAIL_CLOSED_ONLY: selected ID absence blocks; positive shared-ID substitution not replayed per no-synthetic-ID constraint', partySubstitution: 'BLOCKED against independent party anchor', scalarTurnSubstitution: 'BLOCKED against independent entry/modal turn anchors' } }, null, 2)}\n`);

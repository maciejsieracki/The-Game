'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {
  bindVisibleEvidence,
  getFrozenTemplateFacts,
  verifyFrozenBuild,
} = require('./modal-identity-reader.cjs');

const buildPin = verifyFrozenBuild();
const source = fs.readFileSync(buildPin.path, 'utf8');
const facts = getFrozenTemplateFacts(source);
assert.equal(facts.rowCarriesInboxId, true, 'real frozen inbox row must carry its own ID');
assert.equal(facts.modalCarriesInboxId, false, 'real frozen decision modal must be confirmed to lack a shared inbox ID');
assert.equal(facts.modalUsesVisibleTitleAndDetail, true, 'real frozen modal must expose the visible title and detail fields');

const baseline = {
  visiblePageCount: 1,
  pageUrl: 'file:///frozen-build/index.html',
  pageTitle: 'Civ VI',
  rowCount: 1,
  rowId: 'diplo-truce-end-17-2',
  rowPlayer: 'Polska',
  rowDetail: 'Oddaj 35 złota za pokój',
  modalCount: 1,
  modalId: null,
  modalTitle: 'Polska: Propozycja pokoju',
  modalDetail: 'Oddaj 35 złota za pokój',
  pagePlayer: 'Rzym',
  turn: 8,
};

const cases = [
  ['real-template no modal identity', baseline, 'decision window exposes no stable inbox ID'],
  ['player substitution', { ...baseline, rowPlayer: 'Grecja', modalTitle: 'Polska: Propozycja pokoju', modalId: baseline.rowId }, 'visible modal player does not match'],
  ['amount substitution', { ...baseline, rowDetail: 'Oddaj 35 złota za pokój', modalDetail: 'Oddaj 53 złota za pokój', modalId: baseline.rowId }, 'visible item or amount text differs'],
  ['different player in modal', { ...baseline, modalTitle: 'Grecja: Propozycja pokoju', modalId: baseline.rowId }, 'visible modal player does not match'],
  ['ambiguous visible page', { ...baseline, visiblePageCount: 2, modalId: baseline.rowId }, 'visible page is missing or ambiguous'],
  ['ambiguous row duplicate', { ...baseline, rowCount: 2, modalId: baseline.rowId }, 'selected inbox row is missing, duplicated, or mismatched'],
  ['wrong stable ID', { ...baseline, modalId: 'diplo-truce-end-17-3' }, 'decision window ID does not match'],
  ['ambiguous turn', { ...baseline, turn: null, modalId: baseline.rowId }, 'visible turn is missing or ambiguous'],
];

const results = [];
for (const [name, evidence, reason] of cases) {
  const result = bindVisibleEvidence(evidence, baseline.rowId);
  assert.equal(result.verdict, 'BLOCK', `${name} must fail closed`);
  assert.match(result.reason, new RegExp(reason.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `${name} must report its expected failure`);
  results.push({ name, verdict: result.verdict, reason: result.reason });
}

// Positive control proves the validator can bind only when every required field,
// including a real shared modal ID, is present. The frozen template itself does
// not satisfy that control, so it remains BLOCK.
const positiveControl = bindVisibleEvidence({ ...baseline, modalId: baseline.rowId }, baseline.rowId);
assert.equal(positiveControl.verdict, 'PASS_READ_ONLY_BINDING');

process.stdout.write(`${JSON.stringify({ verdict: 'OFFLINE_NEGATIVE_TESTS_OK', buildPin, frozenTemplate: { rowCarriesInboxId: facts.rowCarriesInboxId, modalCarriesInboxId: facts.modalCarriesInboxId }, cases: results, positiveControl: positiveControl.verdict }, null, 2)}\n`);

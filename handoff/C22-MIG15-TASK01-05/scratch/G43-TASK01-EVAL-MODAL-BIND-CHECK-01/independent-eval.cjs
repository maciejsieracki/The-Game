'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const readerPath = path.resolve(__dirname, '..', 'G43-TASK01-OP-MODAL-IDENTITY-READER-01', 'modal-identity-reader.cjs');
const testsPath = path.resolve(__dirname, '..', 'G43-TASK01-OP-MODAL-IDENTITY-READER-01', 'negative-tests.cjs');
const { bindVisibleEvidence, getFrozenTemplateFacts, verifyFrozenBuild } = require(readerPath);
const pin = (p) => { const b = fs.readFileSync(p); return { path: p, bytes: b.length, sha256: crypto.createHash('sha256').update(b).digest('hex') }; };
const buildPin = verifyFrozenBuild();
const source = fs.readFileSync(buildPin.path, 'utf8');
const template = getFrozenTemplateFacts(source);
const offers = [
  { id: 'offer-201', player: 'Polska', title: 'Propozycja pokoju', amount: 35, turn: 8 },
  { id: 'offer-202', player: 'Polska', title: 'Propozycja pokoju', amount: 35, turn: 8 },
];
const base = {
  visiblePageCount: 1, pageUrl: 'file:///frozen/index.html', pageTitle: 'Civ VI',
  rowCount: 1, rowId: offers[0].id, rowPlayer: offers[0].player,
  rowDetail: `Oddaj ${offers[0].amount} zlota za pokoj`, modalCount: 1,
  modalId: offers[0].id, modalTitle: `${offers[0].player}: ${offers[0].title}`,
  modalDetail: `Oddaj ${offers[0].amount} zlota za pokoj`, pagePlayer: 'Rzym', turn: offers[0].turn,
};
const cases = [
  ['two similar offers with shared exact ID', base, 'PASS_READ_ONLY_BINDING'],
  ['ID substitution to similar offer', { ...base, modalId: offers[1].id }, 'BLOCK'],
  ['party substitution in both visible item labels while page player differs', { ...base, rowPlayer: 'Grecja', modalTitle: 'Grecja: Propozycja pokoju' }, 'BLOCK'],
  ['amount substitution', { ...base, modalDetail: 'Oddaj 53 zlota za pokoj' }, 'BLOCK'],
  ['turn substitution without independent row/modal turn keys', { ...base, turn: 9 }, 'BLOCK'],
  ['duplicate rows', { ...base, rowCount: 2 }, 'BLOCK'],
  ['ambiguous modal', { ...base, modalCount: 2 }, 'BLOCK'],
  ['missing shared modal ID', { ...base, modalId: null }, 'BLOCK'],
  ['two similar offers with real template modal fields', { ...base, modalId: null }, 'BLOCK'],
];
const results = cases.map(([name, evidence, expected]) => {
  const actual = bindVisibleEvidence(evidence, offers[0].id).verdict;
  return { name, expected, actual, pass: actual === expected };
});
// The reader's contract only receives one scalar turn, so it cannot detect the
// requested turn substitution. Assert that this is a demonstrated blind spot.
assert.equal(results.find((r) => r.name.startsWith('turn substitution')).actual, 'PASS_READ_ONLY_BINDING');
const coverage = {
  key: 'C22/MIG15/TASK01/G43/EVAL/MODAL-BIND-CHECK/01',
  buildPin, template: {
    rowCarriesInboxId: template.rowCarriesInboxId,
    modalCarriesInboxId: template.modalCarriesInboxId,
    modalUsesVisibleTitleAndDetail: template.modalUsesVisibleTitleAndDetail,
    modalCarriesVisibleAmountField: template.modalCarriesVisibleAmountField,
    modalCarriesTurnField: template.modalCarriesTurnField,
  },
  inputPins: [pin(readerPath), pin(testsPath)], results,
  verdict: results.every((r) => r.pass) ? 'PASS' : 'BLOCK_READER_DOES_NOT_BIND_ALL_REQUIRED_IDENTITY_FIELDS',
};
process.stdout.write(JSON.stringify(coverage, null, 2) + '\n');
if (coverage.verdict !== 'PASS') process.exitCode = 2;

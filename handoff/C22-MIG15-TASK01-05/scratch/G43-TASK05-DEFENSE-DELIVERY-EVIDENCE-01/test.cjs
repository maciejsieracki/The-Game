'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { observeSequentialStack } = require('../G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01/runner.cjs');
const { validateDeliveryEvidence, viewFingerprint } = require('./defense.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const PINNED_BASE = [
  ['scratch/G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01/runner.cjs', 7568, 'aa4d30877e04af46711d5a4603125d9cb8a1d9de533a2afb492f57ff70124de5'],
  ['scratch/G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01/test.cjs', 4360, 'e3e848a41b406cfc51f46d6777875c7c3f7d39a26786926a0a176a128ad01605'],
  ['scratch/G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01/README.md', 2209, 'e62dff83ab7592079c7a30b716ca8ad71e107bdf00153531fa1942b6dcc345d2'],
  ['scratch/G43-TASK05-EVAL-STACK-SEQUENCE-CHECK-01/eval.cjs', 4831, '005da2d0281d26c653a28181413b0a568d68a92a708f0d1a9e73fd399795a677'],
  ['scratch/G43-TASK05-EVAL-STACK-SEQUENCE-CHECK-01/eval-test.log', 1222, 'db3207c8fdf7b4a3ca34779ee0f5011402b050d1437ac7042283aae4b9b8c702'],
  ['scratch/G43-TASK05-EVAL-STACK-SEQUENCE-CHECK-01/RESULT.md', 2630, 'b6beeeddd8d27e2fbceaae306321c87fcf1e7b88c8ed49780b8317f313703cb4'],
  ['scratch/G43-TASK05-EVAL-STACK-SEQUENCE-CHECK-01/manifest.sha256', 252, 'cb85f2464c579aab5f4c0e08b69cee60c929656877e2f6aa9efdc533da58de78'],
];

function dom({ turn = 'Tura 12 · Rok 400 p.n.e.', hex = 'B4', commander = 'General Ada' } = {}) {
  const role = { innerText: 'Generał' }, type = { innerText: commander };
  const commanderCard = { isConnected: true, getClientRects: () => [{}],
    getAttribute: k => ({ 'data-unit': 'g-1', 'data-commander': 'true', 'aria-label': `Generał — ${commander}`, title: `Generał — ${commander}` })[k] ?? null,
    querySelectorAll: s => s === '.ash-card-role' ? [role] : s === '.ash-card-commander-type' ? [type] : [] };
  const soldierName = { innerText: 'Wojownik' };
  const soldier = { isConnected: true, getClientRects: () => [{}], getAttribute: k => ({ 'data-unit': 'u-2' })[k] ?? null,
    querySelectorAll: s => s === '.ash-card-name' ? [soldierName] : [] };
  const title = { innerText: `Armia · ${hex}` }, meta = { innerText: '2 jednostki na heksie' };
  const root = { isConnected: true, getClientRects: () => [{}], getBoundingClientRect: () => ({ width: 20, height: 20 }),
    querySelectorAll: s => ({ '.ash-title': [title], '.ash-cards > .ash-card[data-unit]': [commanderCard, soldier], '.ash-meta': [meta] })[s] || [] };
  const turnLabel = { isConnected: true, innerText: turn, getClientRects: () => [{}], getBoundingClientRect: () => ({ width: 20, height: 10 }) };
  return { querySelectorAll: s => s === '.civ-army-stack' ? [root] : s === '.et-turn-lbl' ? [turnLabel] : [] };
}
function pageFor(sequence) {
  let i = 0;
  return { evaluate: async fn => vm.runInNewContext(`(${fn.toString()})()`, {
    document: sequence[Math.min(i++, sequence.length - 1)],
    window: { getComputedStyle: () => ({ display: 'block', visibility: 'visible', opacity: '1' }) }, Error,
  }) };
}
async function stableView() {
  const d = dom();
  return observeSequentialStack(pageFor([d, d, d, d]));
}
function evidenceFor(view) {
  const common = { stackId: 'opaque-stack-identity', turn: view.reads[0].snapshot.turn,
    hex: view.reads[0].snapshot.hex, sourceRef: 'visible assignment witness ref', observedAt: '2026-12-29T10:00:00.000Z' };
  return {
    authoritativeMembership: { ...common, source: 'public-stack-membership', orderedUnitIds: ['g-1', 'u-2'] },
    delivery: { ...common, kind: 'selection-delivery-receipt', status: 'acknowledged',
      source: 'public-ui-event-receipt', receiptId: 'receipt-1', selectedUnitId: 'u-2',
      viewFingerprint: viewFingerprint(view.reads[0].snapshot),
      renderedSelection: { visible: true, activeUnitId: 'u-2', turn: common.turn, hex: common.hex, observedAt: common.observedAt } },
    unitCommanderBindings: [
      { ...common, source: 'unambiguous-visible-commander-link', unitId: 'g-1', commanderUnitId: 'g-1', candidateCommanderIds: ['g-1'] },
      { ...common, source: 'unambiguous-visible-commander-link', unitId: 'u-2', commanderUnitId: 'g-1', candidateCommanderIds: ['g-1'] },
    ],
  };
}

test('pinned OP and EVAL bytes match cited seq9153–9155 and seq9210–9213', () => {
  for (const [relative, bytes, expected] of PINNED_BASE) {
    const data = fs.readFileSync(path.join(ROOT, relative));
    assert.equal(data.length, bytes, `size mismatch: ${relative}`);
    assert.equal(crypto.createHash('sha256').update(data).digest('hex'), expected, `pin mismatch: ${relative}`);
  }
});

test('BEFORE regression: stable four-read view alone still looks accepted by original OP', async () => {
  const old = await stableView();
  assert.equal(old.status, 'OBSERVED_STABLE');
  assert.equal(Object.hasOwn(old, 'delivery'), false);
  assert.equal(Object.hasOwn(old, 'authoritativeMembership'), false);
});

test('AFTER regression: stable view without delivery evidence is BLOCK', async () => {
  const view = await stableView();
  assert.throws(() => validateDeliveryEvidence(view, undefined), /BLOCK: delivery evidence is absent/);
});

test('AFTER regression: count-only membership is BLOCK', async () => {
  const view = await stableView(), evidence = evidenceFor(view);
  delete evidence.authoritativeMembership.orderedUnitIds;
  assert.throws(() => validateDeliveryEvidence(view, evidence), /BLOCK: authoritative ordered membership evidence/);
});

test('AFTER regression: missing delivered-selection receipt is BLOCK', async () => {
  const view = await stableView(), evidence = evidenceFor(view);
  delete evidence.delivery;
  assert.throws(() => validateDeliveryEvidence(view, evidence), /BLOCK: selection delivery receipt is absent/);
});

test('AFTER regression: ambiguous unit-to-commander candidate is BLOCK', async () => {
  const view = await stableView(), evidence = evidenceFor(view);
  evidence.unitCommanderBindings[1].candidateCommanderIds = ['g-1', 'other-general'];
  assert.throws(() => validateDeliveryEvidence(view, evidence), /BLOCK: unit u-2 has ambiguous commander evidence/);
});

test('AFTER regression: missing binding for one member is BLOCK', async () => {
  const view = await stableView(), evidence = evidenceFor(view);
  evidence.unitCommanderBindings.pop();
  assert.throws(() => validateDeliveryEvidence(view, evidence), /BLOCK: one explicit unit-to-commander binding per member/);
});

test('synthetic complete contract is validated without making a product PASS claim', async () => {
  const view = await stableView();
  const result = validateDeliveryEvidence(view, evidenceFor(view));
  assert.equal(result.status, 'CONTRACT_EVIDENCE_VALID');
  assert.equal(result.productVerdict, 'UNVERIFIED');
  assert.equal(result.bindingCount, 2);
});

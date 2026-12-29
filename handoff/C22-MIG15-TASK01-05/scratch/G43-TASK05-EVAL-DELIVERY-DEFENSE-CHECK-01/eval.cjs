'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { validateDeliveryEvidence, viewFingerprint } = require('../G43-TASK05-DEFENSE-DELIVERY-EVIDENCE-01/defense.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const PINS = [
  ['scratch/G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01/runner.cjs', 7568, 'aa4d30877e04af46711d5a4603125d9cb8a1d9de533a2afb492f57ff70124de5'],
  ['scratch/G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01/test.cjs', 4360, 'e3e848a41b406cfc51f46d6777875c7c3f7d39a26786926a0a176a128ad01605'],
  ['scratch/G43-TASK05-OP-SEQUENTIAL-STACK-OBSERVATION-01/README.md', 2209, 'e62dff83ab7592079c7a30b716ca8ad71e107bdf00153531fa1942b6dcc345d2'],
  ['scratch/G43-TASK05-EVAL-STACK-SEQUENCE-CHECK-01/eval.cjs', 4831, '005da2d0281d26c653a28181413b0a568d68a92a708f0d1a9e73fd399795a677'],
  ['scratch/G43-TASK05-EVAL-STACK-SEQUENCE-CHECK-01/eval-test.log', 1222, 'db3207c8fdf7b4a3ca34779ee0f5011402b050d1437ac7042283aae4b9b8c702'],
  ['scratch/G43-TASK05-EVAL-STACK-SEQUENCE-CHECK-01/RESULT.md', 2630, 'b6beeeddd8d27e2fbceaae306321c87fcf1e7b88c8ed49780b8317f313703cb4'],
  ['scratch/G43-TASK05-EVAL-STACK-SEQUENCE-CHECK-01/manifest.sha256', 252, 'cb85f2464c579aab5f4c0e08b69cee60c929656877e2f6aa9efdc533da58de78'],
  ['scratch/G43-TASK05-DEFENSE-DELIVERY-EVIDENCE-01/defense.cjs', 6419, 'ce177b2cd90cfc720871e5cc845f48603a4a8f2663b6e89aa1ef4e0fedf8eb29'],
  ['scratch/G43-TASK05-DEFENSE-DELIVERY-EVIDENCE-01/test.cjs', 6941, '820e511b92f680afe7ff9d565a1898ecbba51ae41edc29722de7327a338c57ee'],
  ['scratch/G43-TASK05-DEFENSE-DELIVERY-EVIDENCE-01/README.md', 2328, '5a4b98ca9dbd5f2713c23b767c3ffabba9e9eff9fab98f20904c78f9acfbdd29'],
];

function stableView() {
  const snapshot = { turn: 'Turn 12', hex: 'B4', count: 2, cards: [
    { order: 1, id: 'g-1', name: 'General Ada', commanderTitle: 'Generał' },
    { order: 2, id: 'u-2', name: 'Warrior', commanderTitle: null },
  ] };
  return { status: 'OBSERVED_STABLE', reads: ['control-before', 'read-one', 'read-two', 'control-after']
    .map(phase => ({ phase, snapshot: structuredClone(snapshot) })) };
}
function evidenceFor(view) {
  const snapshot = view.reads[0].snapshot;
  const common = { stackId: 'stack-A', turn: snapshot.turn, hex: snapshot.hex,
    sourceRef: 'fixture-ref', observedAt: '2026-12-29T10:00:00.000Z' };
  return {
    authoritativeMembership: { ...common, source: 'public-stack-membership', orderedUnitIds: ['g-1', 'u-2'] },
    delivery: { ...common, kind: 'selection-delivery-receipt', status: 'acknowledged',
      source: 'public-ui-event-receipt', receiptId: 'receipt-A', selectedUnitId: 'u-2',
      viewFingerprint: viewFingerprint(snapshot),
      renderedSelection: { visible: true, activeUnitId: 'u-2', turn: snapshot.turn,
        hex: snapshot.hex, observedAt: common.observedAt } },
    unitCommanderBindings: [
      { ...common, source: 'unambiguous-visible-commander-link', unitId: 'g-1', commanderUnitId: 'g-1', candidateCommanderIds: ['g-1'] },
      { ...common, source: 'unambiguous-visible-commander-link', unitId: 'u-2', commanderUnitId: 'g-1', candidateCommanderIds: ['g-1'] },
    ],
  };
}

test('all supplied OP, prior EVAL, and defense source pins match exact bytes', () => {
  for (const [relative, bytes, sha] of PINS) {
    const data = fs.readFileSync(path.join(ROOT, relative));
    assert.equal(data.length, bytes, `size mismatch: ${relative}`);
    assert.equal(crypto.createHash('sha256').update(data).digest('hex'), sha, `SHA mismatch: ${relative}`);
  }
});

test('stable rereads without a delivery signal cannot become delivery confirmation', () => {
  const view = stableView();
  assert.equal(view.reads.length, 4);
  assert.throws(() => validateDeliveryEvidence(view, undefined), /BLOCK: delivery evidence is absent/);
});

test('unit-to-commander substitution to a non-commander card is blocked', () => {
  const view = stableView(), evidence = evidenceFor(view);
  evidence.unitCommanderBindings[1].commanderUnitId = 'u-2';
  evidence.unitCommanderBindings[1].candidateCommanderIds = ['u-2'];
  assert.throws(() => validateDeliveryEvidence(view, evidence), /BLOCK: unit u-2 is not bound to a visible commander identity/);
});

test('delivery receipt that does not match the visible active-unit reread is blocked', () => {
  const view = stableView(), evidence = evidenceFor(view);
  evidence.delivery.selectedUnitId = 'u-2';
  evidence.delivery.renderedSelection.activeUnitId = 'g-1';
  assert.throws(() => validateDeliveryEvidence(view, evidence), /BLOCK: delivery receipt lacks matching visible active-unit readback/);
});

test('ambiguous delivery receipt state is blocked', () => {
  const view = stableView(), evidence = evidenceFor(view);
  evidence.delivery.status = 'ambiguous';
  assert.throws(() => validateDeliveryEvidence(view, evidence), /BLOCK: selection delivery receipt is absent or incomplete/);
});

test('card count without exact ordered membership is blocked', () => {
  const view = stableView(), evidence = evidenceFor(view);
  evidence.authoritativeMembership.orderedUnitIds = ['g-1'];
  assert.throws(() => validateDeliveryEvidence(view, evidence), /BLOCK: authoritative ordered membership evidence/);
});


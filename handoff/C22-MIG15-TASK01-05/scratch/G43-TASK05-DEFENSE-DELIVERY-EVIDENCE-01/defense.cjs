'use strict';

// Offline evidence gate. A stable rendered view is descriptive only; it is not
// selection-delivery or authoritative stack-membership proof.
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK05/G43/DEFENSE/DELIVERY-EVIDENCE/01';
const PHASES = ['control-before', 'read-one', 'read-two', 'control-after'];

function block(message) { throw new Error(`BLOCK: ${message}`); }
function ownObject(value) { return value !== null && typeof value === 'object' && !Array.isArray(value); }
function nonempty(value) { return typeof value === 'string' && value.trim().length > 0; }
function sameJson(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
function snapshotCore(s) {
  if (!ownObject(s) || !Array.isArray(s.cards)) block('stable view snapshot is malformed');
  return { turn: s.turn, hex: s.hex, count: s.count,
    cards: s.cards.map((c, i) => ({ order: c.order, id: c.id, name: c.name, commanderTitle: c.commanderTitle ?? null })) };
}
function viewFingerprint(s) {
  return crypto.createHash('sha256').update(JSON.stringify(snapshotCore(s))).digest('hex');
}

function inspectStableView(view) {
  if (!ownObject(view) || view.status !== 'OBSERVED_STABLE') block('stable view is absent or not stable');
  if (!Array.isArray(view.reads) || view.reads.length !== PHASES.length) block('stable view must carry all four sequential reads');
  const snaps = view.reads.map((row, i) => {
    if (!ownObject(row) || row.phase !== PHASES[i]) block(`stable view phase ${i + 1} is missing or out of order`);
    return snapshotCore(row.snapshot);
  });
  if (!snaps.every(s => sameJson(s, snaps[0]))) block('stable view changed across control and observation reads');
  const first = snaps[0];
  if (!nonempty(first.turn) || !nonempty(first.hex) || !Number.isInteger(first.count) || first.count < 1) block('stable view lacks visible turn, position, or count');
  if (first.count !== first.cards.length) block('stable view count/card disagreement');
  if (first.cards.some((c, i) => c.order !== i + 1 || !nonempty(c.id) || !nonempty(c.name))) block('stable view composition or DOM order is incomplete');
  if (new Set(first.cards.map(c => c.id)).size !== first.cards.length) block('stable view has duplicate unit identities');
  return { turn: first.turn, hex: first.hex, count: first.count,
    orderedUnitIds: first.cards.map(c => c.id), cards: first.cards,
    fingerprint: viewFingerprint(first) };
}

function requireSameStackEvidence(record, stable) {
  if (!ownObject(record) || !nonempty(record.stackId) || !nonempty(record.sourceRef) || !nonempty(record.observedAt)) block('authoritative stack evidence is absent or incomplete');
  if (record.turn !== stable.turn || record.hex !== stable.hex) block('evidence belongs to a different turn or position');
}

function validateDeliveryEvidence(stableView, evidence) {
  const stable = inspectStableView(stableView);
  if (!ownObject(evidence)) block('delivery evidence is absent; stable view alone proves no selection delivery');

  const membership = evidence.authoritativeMembership;
  requireSameStackEvidence(membership, stable);
  if (membership.source !== 'public-stack-membership' || !Array.isArray(membership.orderedUnitIds) || !sameJson(membership.orderedUnitIds, stable.orderedUnitIds)) {
    block('authoritative ordered membership evidence is absent or does not bind every visible unit');
  }

  const delivery = evidence.delivery;
  if (!ownObject(delivery) || delivery.kind !== 'selection-delivery-receipt' || delivery.status !== 'acknowledged' ||
      !nonempty(delivery.receiptId) || !nonempty(delivery.observedAt) || delivery.source !== 'public-ui-event-receipt') {
    block('selection delivery receipt is absent or incomplete');
  }
  requireSameStackEvidence(delivery, stable);
  if (delivery.viewFingerprint !== stable.fingerprint) block('delivery receipt does not bind to this stable stack view');
  if (!stable.orderedUnitIds.includes(delivery.selectedUnitId)) block('delivered selection unit is not a member of this stack');
  const renderedAck = delivery.renderedSelection;
  if (!ownObject(renderedAck) || renderedAck.visible !== true || renderedAck.activeUnitId !== delivery.selectedUnitId ||
      renderedAck.turn !== stable.turn || renderedAck.hex !== stable.hex || !nonempty(renderedAck.observedAt)) {
    block('delivery receipt lacks matching visible active-unit readback');
  }

  const bindings = evidence.unitCommanderBindings;
  if (!Array.isArray(bindings) || bindings.length !== stable.orderedUnitIds.length) block('one explicit unit-to-commander binding per member is required');
  const byUnit = new Map();
  for (const binding of bindings) {
    if (!ownObject(binding) || !nonempty(binding.unitId) || byUnit.has(binding.unitId)) block('unit-to-commander binding is missing, duplicated, or malformed');
    requireSameStackEvidence(binding, stable);
    if (binding.source !== 'unambiguous-visible-commander-link' || !Array.isArray(binding.candidateCommanderIds) ||
        binding.candidateCommanderIds.length !== 1 || binding.candidateCommanderIds[0] !== binding.commanderUnitId) {
      block(`unit ${binding.unitId} has ambiguous commander evidence`);
    }
    if (!stable.orderedUnitIds.includes(binding.unitId) || !nonempty(binding.commanderUnitId)) block('binding references a unit outside the stack or has no commander');
    byUnit.set(binding.unitId, binding);
  }
  if (!sameJson(Array.from(byUnit.keys()).sort(), [...stable.orderedUnitIds].sort())) block('unit-to-commander bindings do not cover exact stack membership');
  for (const binding of byUnit.values()) {
    const commander = stable.cards.find(c => c.id === binding.commanderUnitId);
    if (!commander || !['Wódz', 'Generał'].includes(commander.commanderTitle)) block(`unit ${binding.unitId} is not bound to a visible commander identity`);
  }

  return {
    taskKey: TASK_KEY,
    status: 'CONTRACT_EVIDENCE_VALID',
    productVerdict: 'UNVERIFIED',
    stableView: { status: 'OBSERVED_STABLE', turn: stable.turn, hex: stable.hex,
      count: stable.count, orderedUnitIds: stable.orderedUnitIds, fingerprint: stable.fingerprint },
    delivery: { status: 'ACKNOWLEDGED_IN_SUPPLIED_EVIDENCE', receiptId: delivery.receiptId,
      selectedUnitId: delivery.selectedUnitId },
    bindingCount: bindings.length,
  };
}

module.exports = { TASK_KEY, inspectStableView, validateDeliveryEvidence, viewFingerprint };

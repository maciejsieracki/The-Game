'use strict';

// Offline validator for a host's minimal, public-UI seat-switch observation.
// It has no browser dependency and never reads or changes game state.
const fs = require('node:fs');

const TASK_KEY = 'C22/MIG15/TASK01/G30/OP/HOTSEAT-RECIPIENT-SWITCH/01';
const BUILD_INDEX_SHA256 = '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26';
const PROOF_SOURCES = new Set(['visible-turn-banner', 'visible-seat-heading', 'visible-player-card']);

function result(status, reason, observation) {
  return {
    taskKey: TASK_KEY,
    status,
    reason,
    copyId: observation && observation.copyId || null,
    buildIndexSha256: observation && observation.buildIndexSha256 || null,
  };
}

function evaluateObservation(observation) {
  if (!observation || typeof observation !== 'object' || Array.isArray(observation)) return result('BLOCK', 'observation must be a JSON object');
  if (observation.buildIndexSha256 !== BUILD_INDEX_SHA256) return result('BLOCK', 'pinned build index SHA-256 missing or mismatched', observation);
  if (typeof observation.copyId !== 'string' || !observation.copyId.trim()) return result('BLOCK', 'separate disposable copyId is required', observation);
  if (typeof observation.previousSeat !== 'string' || !observation.previousSeat.trim() ||
      typeof observation.expectedRecipient !== 'string' || !observation.expectedRecipient.trim()) {
    return result('BLOCK', 'previousSeat and expectedRecipient must be recorded from the fixture setup', observation);
  }
  if (observation.previousSeat === observation.expectedRecipient) return result('BLOCK', 'previous seat and expected recipient must be distinct', observation);
  if (observation.offerCreated !== false) return result(observation.offerCreated === true ? 'FAIL' : 'BLOCK', 'offer creation is outside this step and must be explicitly false', observation);
  if (!Array.isArray(observation.observations)) return result('BLOCK', 'public UI observation sequence is missing', observation);

  const steps = observation.observations;
  const order = new Set();
  for (const step of steps) {
    if (!step || !Number.isInteger(step.step) || step.step < 1 || order.has(step.step)) return result('BLOCK', 'observation steps need unique positive sequence numbers', observation);
    order.add(step.step);
  }
  const sorted = [...steps].sort((a, b) => a.step - b.step);
  if (sorted.some((step, index) => step.step !== index + 1)) return result('BLOCK', 'observation sequence must be contiguous starting at 1', observation);
  if (sorted.some(step => step.type === 'offer-created' || step.type === 'create-offer')) return result('FAIL', 'offer creation was recorded in this no-create step', observation);

  const handoffs = sorted.filter(step => step.type === 'normal-ui-handoff');
  const proofs = sorted.filter(step => step.type === 'active-seat-proof');
  const inboxes = sorted.filter(step => step.type === 'open-inbox');
  if (handoffs.length !== 1) return result('BLOCK', 'exactly one normal UI seat handoff must be recorded', observation);
  if (proofs.length !== 1) return result('BLOCK', 'exactly one visible active-seat proof must be recorded', observation);
  if (inboxes.length !== 1) return result('BLOCK', 'exactly one inbox open must be recorded after seat proof', observation);
  const [handoff] = handoffs;
  const [proof] = proofs;
  const [inbox] = inboxes;

  if (handoff.fromLabel !== observation.previousSeat || handoff.toLabel !== observation.expectedRecipient || handoff.method !== 'normal-ui') {
    return result(inboxes.length ? 'FAIL' : 'BLOCK', 'handoff did not visibly move from the previous seat to the expected recipient through normal UI', observation);
  }
  if (!PROOF_SOURCES.has(proof.source) || typeof proof.visibleLabel !== 'string' || !proof.visibleLabel.trim()) {
    return result(inboxes.length ? 'FAIL' : 'BLOCK', 'active seat proof must come from a named visible UI label', observation);
  }
  if (proof.visibleLabel !== observation.expectedRecipient) {
    return result(inboxes.length ? 'FAIL' : 'BLOCK', 'visible active seat is not the expected recipient; previous seat is rejected', observation);
  }
  if (proof.step <= handoff.step) return result('BLOCK', 'recipient proof must follow the normal seat handoff', observation);
  if (inbox.step <= proof.step) return result('FAIL', 'inbox was opened before recipient confirmation', observation);
  if (inbox.visibleSeatLabel !== observation.expectedRecipient) return result('FAIL', 'inbox was opened while the previous or an unknown seat was active', observation);
  if (inbox.method !== 'normal-ui') return result('BLOCK', 'inbox must be opened through normal UI', observation);
  return result('PASS', 'recipient visibly confirmed after handoff and before inbox open; previous seat rejected', observation);
}

function main(argv) {
  if (argv.length !== 2 || argv[0] !== '--check' || !argv[1]) {
    process.stderr.write('usage: node recipient-gate.cjs --check <host-observation.json>\n');
    process.exitCode = 2;
    return;
  }
  try {
    const observation = JSON.parse(fs.readFileSync(argv[1], 'utf8'));
    const verdict = evaluateObservation(observation);
    process.stdout.write(JSON.stringify(verdict, null, 2) + '\n');
    process.exitCode = verdict.status === 'PASS' ? 0 : verdict.status === 'FAIL' ? 1 : 2;
  } catch (error) {
    process.stderr.write(`BLOCK: cannot read host observation: ${error.message}\n`);
    process.exitCode = 2;
  }
}

module.exports = { BUILD_INDEX_SHA256, TASK_KEY, evaluateObservation };
if (require.main === module) main(process.argv.slice(2));

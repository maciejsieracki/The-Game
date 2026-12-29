'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const producer = require('../G30-TASK01-OP-HOST-LOADED-BYTES-PRODUCER-01/producer.cjs');
const bridge = require('./bridge.cjs');

const expected = {
  objective: bridge.EXPECTED_OBJECTIVE,
  expectedTargetId: 'target-one',
  actualTargetId: 'target-one',
  producerCopyId: 'copy-alpha',
  adapterCopyId: 'copy-alpha',
  expectedUrl: 'http://127.0.0.1:4173/index.html',
  actualUrl: 'http://127.0.0.1:4173/index.html',
};
function liveEvidence() {
  return {
    ok: true,
    status: 'PASS',
    targetId: 'target-one',
    files: producer.PINS.map((pin, index) => ({
      ...pin,
      status: 200,
      fromServiceWorker: false,
      url: `http://127.0.0.1:4173/${pin.name}`,
      requestId: `req-${index + 1}`,
    })),
  };
}

test('four live producer pins pass through the adapter gate', () => {
  const result = bridge.gateLoadedEvidence({ ...expected, evidence: liveEvidence() });
  assert.equal(result.ok, true);
  assert.equal(result.files.length, 4);
});

test('objective substitution is rejected before turn handoff', () => {
  const result = bridge.gateLoadedEvidence({ ...expected, objective: 'READ_ONLY_CAPTURE_ONLY', evidence: liveEvidence() });
  assert.deepEqual(result, { ok: false, reason: 'objective substitution rejected' });
});

test('target substitution is rejected', () => {
  const result = bridge.gateLoadedEvidence({ ...expected, actualTargetId: 'target-two', evidence: liveEvidence() });
  assert.equal(result.ok, false);
  assert.match(result.reason, /target identity mismatch/);
});

test('producer target substitution is rejected even if adapter target matches expectation', () => {
  const evidence = { ...liveEvidence(), targetId: 'target-two' };
  const result = bridge.gateLoadedEvidence({ ...expected, evidence });
  assert.equal(result.ok, false);
  assert.match(result.reason, /target identity mismatch/);
});

test('missing fourth SHA pin blocks', () => {
  const evidence = { ...liveEvidence(), files: liveEvidence().files.slice(0, 3) };
  const result = bridge.gateLoadedEvidence({ ...expected, evidence });
  assert.equal(result.ok, false);
  assert.match(result.reason, /missing response/);
});

test('mismatching fourth SHA pin blocks', () => {
  const evidence = liveEvidence();
  evidence.files[3] = { ...evidence.files[3], sha256: '0'.repeat(64) };
  const result = bridge.gateLoadedEvidence({ ...expected, evidence });
  assert.equal(result.ok, false);
  assert.match(result.reason, /captured bytes mismatch/);
});

test('producer and adapter copy identities must match', () => {
  const result = bridge.gateLoadedEvidence({ ...expected, adapterCopyId: 'copy-beta', evidence: liveEvidence() });
  assert.equal(result.ok, false);
  assert.match(result.reason, /copy identity mismatch/);
});

test('URL substitution is rejected', () => {
  const result = bridge.gateLoadedEvidence({ ...expected, actualUrl: 'http://127.0.0.1:4174/index.html', evidence: liveEvidence() });
  assert.equal(result.ok, false);
  assert.match(result.reason, /URL changed/);
});

test('preflight requires the exact bridge objective and matching copy IDs', () => {
  const base = {
    C22_HOST_FLOCK_HELD: '1',
    C22_BRIDGE_OBJECTIVE: bridge.EXPECTED_OBJECTIVE,
    C22_CDP_ENDPOINT: 'http://127.0.0.1:9222',
    C22_EXPECTED_TARGET_ID: 'target-one',
    C22_PRODUCER_COPY_ID: 'copy-alpha',
    C22_ADAPTER_COPY_ID: 'copy-alpha',
    C22_GAME_URL: 'http://127.0.0.1:4173/index.html',
    C22_EXPECTED_PREVIOUS_LABEL: 'Seat A',
    C22_EXPECTED_RECIPIENT_LABEL: 'Seat B',
  };
  assert.equal(bridge.preflight(base).ok, true);
  assert.equal(bridge.preflight({ ...base, C22_BRIDGE_OBJECTIVE: 'SUBSTITUTE_OBJECTIVE' }).ok, false);
  assert.equal(bridge.preflight({ ...base, C22_ADAPTER_COPY_ID: 'copy-other' }).ok, false);
});

test('input producer and adapter source bytes remain pinned', () => {
  assert.equal(bridge.verifyInputSources().length, 2);
});

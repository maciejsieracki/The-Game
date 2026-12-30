// Unit tests of the PIX switch (R-CLAUDE-D5-HARNESS-REPIN-CI-20261230): default is gated, report-only needs a reason.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pixGate, PIX_REPORT_ONLY_FLAG } from './pix-gate.mjs';

test('no flag: PIX is gated', () => {
  assert.deepEqual(pixGate(['--web-dir', 'x']), { reportOnly: false, reason: null });
});

test('report-only with a reason: reason is returned trimmed', () => {
  const g = pixGate(['--web-dir', 'x', PIX_REPORT_ONLY_FLAG, '  runner fonts differ  ']);
  assert.deepEqual(g, { reportOnly: true, reason: 'runner fonts differ' });
});

test('report-only without a reason is an error (red)', () => {
  assert.throws(() => pixGate(['--web-dir', 'x', PIX_REPORT_ONLY_FLAG]), /requires a non-empty reason/);
});

test('report-only with an empty or blank reason is an error (red)', () => {
  assert.throws(() => pixGate([PIX_REPORT_ONLY_FLAG, '']), /requires a non-empty reason/);
  assert.throws(() => pixGate([PIX_REPORT_ONLY_FLAG, '   ']), /requires a non-empty reason/);
});

test('report-only followed by another flag is an error, the flag is not taken as a reason (red)', () => {
  assert.throws(() => pixGate([PIX_REPORT_ONLY_FLAG, '--playwright', 'p']), /requires a non-empty reason/);
});

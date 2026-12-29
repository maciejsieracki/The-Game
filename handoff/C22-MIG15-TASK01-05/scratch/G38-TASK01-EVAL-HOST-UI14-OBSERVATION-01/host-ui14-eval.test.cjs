'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const evaler = require('./host-ui14-eval.cjs');

test('pinned host report, API artifacts, and four on-disk build files match', () => {
  const result = evaler.evaluate();
  assert.equal(result.report.sha256, evaler.expectedReportSha);
  assert.equal(result.apiPins.g32.bytes, 12641);
  assert.equal(result.apiPins.ui14.bytes, 1988);
  assert.equal(result.buildPins.length, 4);
});

test('report ties one target ID to the one original navigation and first-turn boundary', () => {
  const report = JSON.parse(fs.readFileSync(evaler.reportPath, 'utf8'));
  assert.equal(evaler.checkReport(report), true);
});

test('negative target-substitution mutation is rejected', () => {
  const report = JSON.parse(fs.readFileSync(evaler.reportPath, 'utf8'));
  report.capture.targetId = 'SUBSTITUTED-TARGET';
  assert.throws(() => evaler.checkReport(report), /target substitution/);
});

test('G32 target selector blocks a substituted or extra page target', () => {
  const g32 = require(path.resolve(__dirname, '..', '..', evaler.apiPins.g32.path));
  const page = { url: 'about:blank' };
  const selected = g32.checkBlankTarget([{ type: 'page', targetId: 'original', url: 'about:blank' }], [{ url: 'about:blank', page }]);
  assert.equal(selected.ok, true);
  assert.equal(selected.targetId, 'original');
  const substituted = g32.checkBlankTarget([
    { type: 'page', targetId: 'original', url: 'about:blank' },
    { type: 'page', targetId: 'substitute', url: 'about:blank' },
  ], [{ url: 'about:blank', page }]);
  assert.equal(substituted.ok, false);
});

test('report-file hash calculation is the standard SHA-256 digest', () => {
  const data = fs.readFileSync(evaler.reportPath);
  assert.equal(crypto.createHash('sha256').update(data).digest('hex'), evaler.expectedReportSha);
});

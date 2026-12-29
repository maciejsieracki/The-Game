'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const op = require('./same-page-city-host.cjs');
const attemptId = 'journal-eval';
const expectedUrl = 'http://127.0.0.1:5000/index.html';
const png = Buffer.from('stable-map-png');
const pngSha = op.sha256(png);
const okCity = { verdict: 'READ_RETURNED', reading: { count: 0 }, returnedToMap: true, turnUnchanged: true };
const afterCity = { verdict: 'READ_RETURNED', reading: { count: 1 }, returnedToMap: true, turnUnchanged: true };
function makePage(log, behavior = {}) {
  const page = { url: () => expectedUrl, async screenshot() { return png; }, mouse: {} };
  page.mouse.click = async (...args) => { log.push(['click', ...args]); if (behavior.rejectAfterInvocation) throw new Error('simulated CDP acknowledgement loss'); };
  if (behavior.noClickMethod) delete page.mouse.click;
  return page;
}
function args(log, behavior = {}) {
  const page = makePage(log, behavior);
  return { page, cityStep: { async runCityListStep() { return log.some(e => e[0] === 'click') ? afterCity : okCity; } },
    assertCanvasReady: async () => ({ hit: true }), attemptId, outputDir: '.', savePng() {}, timeoutMs: 5000,
    readLine: async () => log.some(e => e[0] === 'input') ? `APPROVE ${attemptId} ${pngSha} 12,34` : (log.push(['input']), '12,34'),
    expectedUrl, journalWriter: behavior.journalWriter || ((dir, rec) => log.push(['journal', rec.state])), claimDispatch: () => null, releaseDispatch: () => {} };
}
(async () => {
  const lost = [];
  await assert.rejects(() => op.runPageSequence(args(lost, { rejectAfterInvocation: true })), e => {
    assert.equal(e.clickOutcome, 'UNKNOWN'); assert.equal(e.clickCount, 1); return /UNKNOWN/.test(e.message);
  });
  assert.equal(lost.filter(e => e[0] === 'click').length, 1);
  assert.deepEqual(lost.filter(e => e[0] === 'journal').map(e => e[1]), ['INTENT', 'UNKNOWN']);

  const refused = [];
  await assert.rejects(() => op.runPageSequence(args(refused, { journalWriter() { throw new Error('disk full'); } })), e => {
    assert.equal(e.clickOutcome, 'REFUSED'); assert.equal(e.clickCount, 0); return /before dispatch/.test(e.message);
  });
  assert.equal(refused.filter(e => e[0] === 'click').length, 0, 'journal failure blocks before dispatch');

  const missing = [];
  await assert.rejects(() => op.runPageSequence(args(missing, { noClickMethod: true })), e => {
    assert.equal(e.clickOutcome, 'REFUSED'); assert.equal(e.clickCount, 0); return /mouse.click unavailable/.test(e.message);
  });
  assert.equal(missing.filter(e => e[0] === 'click').length, 0, 'pre-call refusal has no dispatch');

  const ackLog = [];
  let journalCalls = 0;
  await assert.rejects(() => op.runPageSequence(args(ackLog, { journalWriter() { if (++journalCalls === 2) throw new Error('final fsync failed'); } })), e => {
    assert.equal(e.clickOutcome, 'UNKNOWN'); assert.equal(e.clickCount, 1); return /UNKNOWN/.test(e.message);
  });
  assert.equal(ackLog.filter(e => e[0] === 'click').length, 1, 'resolved click is never retried after journal failure');
  console.log('PASS_G43_CLICK_JOURNAL_NEGATIVES: 4 cases; UNKNOWN after invocation, no retry, pre-dispatch journal refusal, pre-call refusal, post-ack journal failure');
})().catch(error => { console.error(error); process.exitCode = 1; });

'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const op = require('./same-page-city-host.cjs');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'g43-attempt-once-'));
const url = 'http://127.0.0.1:5000/index.html';
const png = Buffer.from('stable-map-png');
const pngHash = op.sha256(png);
const before = { verdict: 'READ_RETURNED', reading: { count: 0 }, returnedToMap: true, turnUnchanged: true };
const after = { verdict: 'READ_RETURNED', reading: { count: 1 }, returnedToMap: true, turnUnchanged: true };
function make({ attemptId, outputDir, rejectClick = false, onClick, journalWriter = op.appendDurableClickJournal } = {}) {
  const log = [];
  const page = { url: () => url, async screenshot() { return png; }, mouse: { async click(...args) {
    log.push(['click', ...args]); if (onClick) onClick(); if (rejectClick) throw new Error('simulated lost acknowledgement');
  } } };
  fs.mkdirSync(outputDir, { recursive: true });
  const lines = ['12,34', `APPROVE ${attemptId} ${pngHash} 12,34`];
  return { log, args: { page, cityStep: { async runCityListStep() { return log.some(e => e[0] === 'click') ? after : before; } },
    assertCanvasReady: async () => ({ hit: true }), attemptId, outputDir, timeoutMs: 5000,
    readLine: async () => lines.shift(), expectedUrl: url, savePng() {}, journalWriter } };
}
function records(dir) { return op.readClickJournal(path.join(dir, 'click-outcome.jsonl')); }
(async () => {
  // Same attempt ID and directory after successful completion: file-level O_EXCL refuses replay.
  const sameDir = path.join(root, 'same');
  const first = make({ attemptId: 'attempt-once', outputDir: sameDir });
  await op.runPageSequence(first.args);
  const replay = make({ attemptId: 'attempt-once', outputDir: sameDir });
  await assert.rejects(() => op.runPageSequence(replay.args), e => e.clickOutcome === 'REFUSED' && e.clickCount === 0);
  assert.equal(first.log.filter(x => x[0] === 'click').length, 1);
  assert.equal(replay.log.filter(x => x[0] === 'click').length, 0);
  assert.deepEqual(records(sameDir).map(r => r.state), ['INTENT', 'ACKNOWLEDGED']);

  // Simulated restart after UNKNOWN: both same-attempt replay and a new attempt in
  // the same host-output root are refused; unresolved startup scan blocks.
  const unknownDir = path.join(root, 'unknown-attempt');
  const unknown = make({ attemptId: 'attempt-unknown', outputDir: unknownDir, rejectClick: true });
  await assert.rejects(() => op.runPageSequence(unknown.args), e => e.clickOutcome === 'UNKNOWN' && e.clickCount === 1);
  assert.deepEqual(records(unknownDir).map(r => r.state), ['INTENT', 'UNKNOWN']);
  const restartedReplay = make({ attemptId: 'attempt-unknown', outputDir: unknownDir });
  await assert.rejects(() => op.runPageSequence(restartedReplay.args), e => e.clickOutcome === 'REFUSED' && e.clickCount === 0);
  const newAttempt = make({ attemptId: 'attempt-new', outputDir: path.join(root, 'new-attempt') });
  await assert.rejects(() => op.runPageSequence(newAttempt.args), e => e.clickOutcome === 'REFUSED' && e.clickCount === 0);
  assert.equal(restartedReplay.log.filter(x => x[0] === 'click').length, 0);
  assert.equal(newAttempt.log.filter(x => x[0] === 'click').length, 0);
  assert.throws(() => op.assertNoUnresolvedClickAttempts(root), /prior dispatch claim remains|unresolved/);

  // Two concurrent runs with the same attempt and directory: only the atomic INTENT
  // creator may reach mouse.click. The second invocation is refused before dispatch.
  const concurrentRoot = path.join(root, 'concurrency-isolated'); fs.mkdirSync(concurrentRoot);
  const concurrentDir = path.join(concurrentRoot, 'concurrent');
  let clickCount = 0;
  const left = make({ attemptId: 'attempt-concurrent', outputDir: concurrentDir, onClick: () => clickCount++ });
  const right = make({ attemptId: 'attempt-concurrent', outputDir: concurrentDir, onClick: () => clickCount++ });
  const results = await Promise.allSettled([op.runPageSequence(left.args), op.runPageSequence(right.args)]);
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(clickCount, 1);
  assert.equal(records(concurrentDir).filter(r => r.state === 'INTENT').length, 1);

  // Distinct concurrent attempt IDs still contend on one host-output dispatch claim.
  const multiRoot = path.join(root, 'multi-attempt-concurrency'); fs.mkdirSync(multiRoot);
  let multiClicks = 0;
  const multiA = make({ attemptId: 'concurrent-a', outputDir: path.join(multiRoot, 'a'), onClick: () => multiClicks++ });
  const multiB = make({ attemptId: 'concurrent-b', outputDir: path.join(multiRoot, 'b'), onClick: () => multiClicks++ });
  const multiResults = await Promise.allSettled([op.runPageSequence(multiA.args), op.runPageSequence(multiB.args)]);
  assert.equal(multiResults.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(multiClicks, 1, 'host-output claim serializes different attempt IDs too');

  // Actual fsync failure during INTENT persistence leaves an exclusive tombstone and
  // cannot reach click; a retry after the simulated process restart is also refused.
  const uncertainDir = path.join(root, 'storage-uncertain');
  const uncertain = make({ attemptId: 'attempt-uncertain', outputDir: uncertainDir });
  const originalFsync = fs.fsyncSync;
  fs.fsyncSync = () => { throw Object.assign(new Error('simulated fsync failure'), { code: 'EIO' }); };
  try { await assert.rejects(() => op.runPageSequence(uncertain.args), e => e.clickOutcome === 'REFUSED' && e.clickCount === 0); }
  finally { fs.fsyncSync = originalFsync; }
  assert.equal(uncertain.log.filter(x => x[0] === 'click').length, 0);
  const afterUncertainRestart = make({ attemptId: 'attempt-uncertain', outputDir: uncertainDir });
  await assert.rejects(() => op.runPageSequence(afterUncertainRestart.args), e => e.clickOutcome === 'REFUSED' && e.clickCount === 0);
  assert.equal(afterUncertainRestart.log.filter(x => x[0] === 'click').length, 0);

  // The host-start scan treats malformed state as a block and completed ACK as clear.
  const cleanRoot = path.join(root, 'clean'); fs.mkdirSync(cleanRoot);
  const completedDir = path.join(cleanRoot, 'completed');
  const completed = make({ attemptId: 'completed', outputDir: completedDir });
  await op.runPageSequence(completed.args);
  assert.doesNotThrow(() => op.assertNoUnresolvedClickAttempts(cleanRoot));
  const brokenDir = path.join(cleanRoot, 'broken'); fs.mkdirSync(brokenDir);
  fs.writeFileSync(path.join(brokenDir, 'click-outcome.jsonl'), '{broken\n');
  assert.throws(() => op.assertNoUnresolvedClickAttempts(cleanRoot), /unreadable|UNKNOWN/);

  console.log('PASS_G43_DEFENSE_ATTEMPT_ONCE: same-attempt replay, UNKNOWN restart, new-attempt fence, concurrent invocations, fsync uncertainty, startup scan');
  console.log(`offlineTempRoot=${root}`);
})().catch(error => { console.error(error); process.exitCode = 1; });

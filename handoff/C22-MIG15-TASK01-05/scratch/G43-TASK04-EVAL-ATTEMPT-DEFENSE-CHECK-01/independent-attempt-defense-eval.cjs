'use strict';
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const source = path.join(__dirname, 'same-page-city-host.cjs');
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'g43-defense-eval-restart-'));
const child = String.raw`
const fs = require('node:fs');
const path = require('node:path');
const op = require(process.argv[1]);
const role = process.argv[2];
const root = process.argv[3];
const attemptId = process.argv[4];
const dir = path.join(root, process.argv[5]);
const png = Buffer.from('restart-eval-map');
const hash = op.sha256(png);
function fatal(e) { console.error(String(e && e.stack || e)); process.exitCode = 1; }
function args(rejectClick = false) {
  fs.mkdirSync(dir, { recursive: true });
  const lines = ['12,34', 'APPROVE ' + attemptId + ' ' + hash + ' 12,34'];
  let clicks = 0;
  const page = { url: () => 'http://127.0.0.1:5000/index.html', async screenshot() { return png; }, mouse: { async click() { clicks++; if (role === 'process-concurrency') await new Promise(resolve => setTimeout(resolve, 200)); if (rejectClick) throw new Error('simulated lost ack'); } } };
  const a = { page, cityStep: { async runCityListStep() { return { verdict: 'READ_RETURNED', reading: { count: clicks ? 1 : 0 }, returnedToMap: true, turnUnchanged: true }; } },
    assertCanvasReady: async () => ({ hit: true }), attemptId, outputDir: dir, timeoutMs: 5000,
    readLine: async () => lines.shift(), expectedUrl: page.url(), savePng() {} };
  return { a, getClicks: () => clicks };
}
(async () => {
  if (role === 'unknown-first-process') {
    const x = args(true);
    try { await op.runPageSequence(x.a); throw new Error('expected UNKNOWN rejection'); }
    catch (e) { if (e.clickOutcome !== 'UNKNOWN' || e.clickCount !== 1) throw e; }
    if (x.getClicks() !== 1) throw new Error('first process did not dispatch exactly once');
    console.log('UNKNOWN_FIRST_PROCESS_ONE_DISPATCH');
    return;
  }
  if (role === 'ack-first-process') {
    const x = args(false);
    const result = await op.runPageSequence(x.a);
    if (result.clickOutcome !== 'ACKNOWLEDGED' || x.getClicks() !== 1) throw new Error('first process did not acknowledge exactly one dispatch');
    console.log('ACK_FIRST_PROCESS_ONE_DISPATCH');
    return;
  }
  if (role === 'same-attempt-restart') {
    const x = args(false);
    try { await op.runPageSequence(x.a); throw new Error('expected replay refusal'); }
    catch (e) { if (e.clickOutcome !== 'REFUSED' || e.clickCount !== 0) throw e; }
    if (x.getClicks() !== 0) throw new Error('restart replay dispatched');
    console.log('RESTART_REPLAY_ZERO_DISPATCH');
    return;
  }
  if (role === 'startup-scan-after-unknown') {
    try { op.assertNoUnresolvedClickAttempts(root); throw new Error('expected startup scan block'); }
    catch (e) { if (!/prior dispatch claim remains|unresolved/.test(String(e.message))) throw e; }
    console.log('STARTUP_SCAN_BLOCKED_UNKNOWN_ZERO_DISPATCH');
    return;
  }
  if (role === 'process-concurrency') {
    const x = args(false);
    try {
      const result = await op.runPageSequence(x.a);
      if (result.clickOutcome !== 'ACKNOWLEDGED' || x.getClicks() !== 1) throw new Error('winner did not dispatch exactly once');
      console.log('CONCURRENT_WIN_ONE_DISPATCH');
    } catch (e) {
      if (e.clickOutcome !== 'REFUSED' || e.clickCount !== 0 || x.getClicks() !== 0) throw e;
      console.log('CONCURRENT_BLOCK_ZERO_DISPATCH');
    }
    return;
  }
  throw new Error('unknown role');
})().catch(fatal);
`;
function run(role, id, leaf, testRoot = root) {
  const result = spawnSync(process.execPath, ['-e', child, source, role, testRoot, id, leaf], { encoding: 'utf8' });
  assert.equal(result.error, undefined, result.error && result.error.message);
  assert.equal(result.status, 0, `child ${role} exit=${result.status}\n${result.stdout}\n${result.stderr}`);
  return result.stdout.trim().split(/\r?\n/).at(-1);
}

(async () => {
  assert.equal(run('unknown-first-process', 'after-unknown', 'unknown-attempt'), 'UNKNOWN_FIRST_PROCESS_ONE_DISPATCH');
  assert.equal(run('startup-scan-after-unknown', 'next-attempt', 'next-attempt'), 'STARTUP_SCAN_BLOCKED_UNKNOWN_ZERO_DISPATCH');
  const replayRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'g43-defense-eval-replay-'));
  assert.equal(run('ack-first-process', 'same-attempt', 'same-attempt', replayRoot), 'ACK_FIRST_PROCESS_ONE_DISPATCH');
  assert.equal(run('same-attempt-restart', 'same-attempt', 'same-attempt', replayRoot), 'RESTART_REPLAY_ZERO_DISPATCH');

  const concurrentRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'g43-defense-eval-concurrent-'));
  function concurrentChild(id) {
    return new Promise((resolve, reject) => {
      const proc = spawn(process.execPath, ['-e', child, source, 'process-concurrency', concurrentRoot, id, id], { stdio: ['ignore', 'pipe', 'pipe'] });
      let out = ''; let err = '';
      proc.stdout.setEncoding('utf8').on('data', chunk => { out += chunk; });
      proc.stderr.setEncoding('utf8').on('data', chunk => { err += chunk; });
      proc.on('error', reject);
      proc.on('close', code => code === 0 ? resolve(out.trim().split(/\r?\n/).at(-1)) : reject(new Error(`concurrent ${id} exit=${code}\n${out}\n${err}`)));
    });
  }
  const outcomes = await Promise.all([concurrentChild('cross-process-a'), concurrentChild('cross-process-b')]);
  assert.equal(outcomes.filter(x => x === 'CONCURRENT_WIN_ONE_DISPATCH').length, 1, outcomes.join(', '));
  assert.equal(outcomes.filter(x => x === 'CONCURRENT_BLOCK_ZERO_DISPATCH').length, 1, outcomes.join(', '));
  console.log('PASS_INDEPENDENT_PROCESS_RESTART_AND_CONCURRENCY: UNKNOWN startup fence, same-attempt replay, and cross-process claim each blocked extra dispatch');
})().catch(error => { console.error(error); process.exitCode = 1; });

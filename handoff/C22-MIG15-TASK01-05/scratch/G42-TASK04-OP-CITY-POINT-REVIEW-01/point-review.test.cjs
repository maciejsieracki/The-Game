'use strict';
const assert = require('node:assert/strict');
const { approvalMatches, loadBaseline, loadClickDriver, loadFlowEvidence, loadCityStep, parsePublicCount, readPublicCount, validateArgs, waitForApproval } = require('./point-review.cjs');

assert.equal(loadBaseline().cityCount, 0);
assert.equal(loadFlowEvidence().priorClick, false);
assert.equal(loadClickDriver().pin.sha256, 'd5c67946f36f6696fca51ad850f2946b9b85570e740843935c994c6dd67d0f86');
assert.equal(loadCityStep().pin.sha256, '9b5766b15926741c11a4a53ca649e7c4bd430bc9bdd375e7a6c339d83ed6f3a4');
assert.equal(parsePublicCount('Miasta gracza: 0'), 0);
assert.equal(parsePublicCount('1 miasto'), 1);
assert.equal(parsePublicCount('Cities: 1'), null);
assert.throws(() => validateArgs({ hostRun: true, endpoint: 'http://127.0.0.1:9222', 'page-url': 'http://127.0.0.1:59599/index.html', x: '10', y: '10', 'timeout-ms': '120001' }, { C22_HOST_FLOCK_HELD: '1', C22_PLAYWRIGHT_MODULE: 'C:\\pw\\index.js' }), /timeout must be/);
assert.equal(approvalMatches('wrong attempt tuple', { attemptId: 'offline-attempt', mapSha256: 'a'.repeat(64), x: 10, y: 20 }), false);

async function checkAbort(label, input, mutate, reason) {
  let clicks = 0;
  const page = { url: () => 'http://127.0.0.1/game', screenshot: async () => mutate ? Buffer.from('changed') : Buffer.from('same') };
  const result = await waitForApproval({ page, expectedUrl: 'http://127.0.0.1/game', snapshot: Buffer.from('same'),
    attemptId: 'offline-attempt', mapSha256: 'a'.repeat(64), x: 10, y: 20, timeoutMs: 10,
    readLine: async () => input, clock: (() => { let n = 0; return () => (n += 6); })(), sleep: async () => {} });
  if (result.approved) clicks++;
  assert.equal(result.approved, false, `${label} must fail closed`);
  assert.equal(clicks, 0, `${label} must guarantee zero clicks`);
  assert.match(result.reason, reason);
}

(async () => {
  assert.equal((await readPublicCount({}, { runCityListStep: async () => ({ verdict: 'READ_RETURNED', reading: { count: 0, clue: 'empty' }, returnedToMap: true, turnUnchanged: true }) })).count, 0);
  await checkAbort('mismatched human input', 'not-an-approval', false, /did not exactly match/);
  await checkAbort('changed map PNG', 'does-not-matter', true, /PNG changed/);
  const navBlock = await waitForApproval({ page: { url: () => 'http://127.0.0.1/game', screenshot: async () => Buffer.from('same') }, expectedUrl: 'http://127.0.0.1/game', snapshot: Buffer.from('same'), attemptId: 'offline-attempt', mapSha256: 'a'.repeat(64), x: 10, y: 20, timeoutMs: 100, hasNavigated: () => true, readLine: async () => { throw new Error('must not ask after navigation'); } });
  assert.equal(navBlock.approved, false);
  assert.match(navBlock.reason, /navigation/);
  const timeoutPage = { url: () => 'http://127.0.0.1/game', screenshot: async () => Buffer.from('same') };
  let timeoutClicks = 0;
  const timeout = await waitForApproval({ page: timeoutPage, expectedUrl: 'http://127.0.0.1/game', snapshot: Buffer.from('same'),
    attemptId: 'offline-attempt', mapSha256: 'a'.repeat(64), x: 10, y: 20, timeoutMs: 10,
    readLine: async () => ({ timedOut: true }), clock: (() => { let n = 0; return () => (n += 6); })(), sleep: async () => {} });
  if (timeout.approved) timeoutClicks++;
  assert.equal(timeout.approved, false);
  assert.equal(timeoutClicks, 0, 'timeout must guarantee zero clicks');
  console.log('PASS_OFFLINE_NEGATIVE: invalid tuple, changed PNG, navigation, and bounded timeout all abort with zero clicks; no host, browser, or game action ran');
})().catch(error => { console.error(error); process.exitCode = 1; });









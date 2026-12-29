'use strict';

const assert = require('node:assert/strict');
const { approvalMatches, parseArgs, parsePoint, preflight, runPageSequence, sha256, validateTimeout } = require('./same-page-city-host.cjs');

assert.deepEqual(parseArgs(['--host-run', '--diagnostic-png']), { hostRun: true, diagnosticPng: true });
assert.equal(parsePoint('12,34').x, 12);
assert.equal(parsePoint('12,34').y, 34);
assert.equal(parsePoint('12, 34'), null);
assert.equal(preflight({ C22_HOST_FLOCK_HELD: '0' }).ok, false);
assert.throws(() => validateTimeout('4'), /timeout must be/);
assert.equal(approvalMatches('APPROVE a b 1,2', { attemptId: 'a', mapSha256: 'b', x: 1, y: 2 }), true);
assert.equal(approvalMatches('APPROVE a b 1,3', { attemptId: 'a', mapSha256: 'b', x: 1, y: 2 }), false);

function strictPage(log, pngSequence = [Buffer.from('same-png')]) {
  let screenshotIndex = 0;
  const page = {
    url() { log.push(['url', this]); return 'http://127.0.0.1/game/index.html'; },
    async screenshot(options) {
      assert.equal(this, page, 'screenshot must use the exact launcher page');
      assert.deepEqual(options, { type: 'png' });
      log.push(['screenshot', this]);
      const selected = pngSequence[Math.min(screenshotIndex++, pngSequence.length - 1)];
      return selected;
    },
    mouse: { async click(x, y, options) {
      assert.equal(page.mouse, this);
      log.push(['click', page, x, y, options]);
    } },
  };
  return page;
}
function cityDouble(log, results) {
  return { async runCityListStep(page) {
    log.push(['city', page]);
    return results.shift();
  } };
}
function readResult(count = 0) {
  return { verdict: 'READ_RETURNED', reading: { count, clue: `${count} cities` }, returnedToMap: true, turnUnchanged: true };
}
function noFileWrite() { return () => {}; }

async function fullSequenceStrictDouble() {
  const log = [];
  const page = strictPage(log);
  const attemptId = 'strict-attempt';
  const pngSha = sha256(Buffer.from('same-png'));
  const lines = [`12,34`, `APPROVE ${attemptId} ${pngSha} 12,34`];
  const report = await runPageSequence({ page, cityStep: cityDouble(log, [readResult(0), readResult(1)]),
    assertCanvasReady: async (target, x, y) => {
      assert.equal(target, page, 'canvas check must use exact launcher page');
      assert.deepEqual([x, y], [12, 34]);
      log.push(['canvas', target]);
      return { hit: true };
    }, attemptId, outputDir: '.', savePng: noFileWrite(), journalWriter: () => {}, claimDispatch: () => null, releaseDispatch: () => {}, readLine: async () => lines.shift() });
  assert.equal(report.status, 'FIRST_CITY_COUNT_OBSERVED');
  assert.equal(report.clickCount, 1);
  const cityPages = log.filter(item => item[0] === 'city').map(item => item[1]);
  assert.equal(cityPages.length, 2);
  assert.equal(cityPages[0], page);
  assert.equal(cityPages[1], page);
  const clickAt = log.findIndex(item => item[0] === 'click');
  const cityAt = log.findIndex(item => item[0] === 'city');
  const screenshotAt = log.findIndex(item => item[0] === 'screenshot');
  const clickCityAt = log.findIndex((item, index) => index > clickAt && item[0] === 'city');
  assert.ok(cityAt < screenshotAt && screenshotAt < clickAt && clickAt < clickCityAt, 'strict sequence must be city-read → PNG → single click → city-read');
  assert.deepEqual(log.filter(item => item[0] === 'click').map(item => item.slice(2, 4)), [[12, 34]]);
}

async function diagnosticStrictDouble() {
  const log = [];
  const page = strictPage(log);
  const report = await runPageSequence({ page, cityStep: cityDouble(log, [readResult(0)]),
    assertCanvasReady: async () => assert.fail('diagnostic mode must never reach canvas click validation'),
    mode: 'diagnostic-png', outputDir: '.', savePng: noFileWrite(), journalWriter: () => {} });
  assert.equal(report.status, 'DIAGNOSTIC_PNG_ONLY');
  assert.equal(report.clickCount, 0);
  assert.equal(report.stability.stable, true);
  assert.equal(log.filter(item => item[0] === 'city').length, 1);
  assert.equal(log.filter(item => item[0] === 'screenshot').length, 2);
  assert.equal(log.some(item => item[0] === 'click'), false);
}

async function negativeCases() {
  async function blocked(label, { line, pngSequence, navigated = false, before = readResult(0) }) {
    const log = [];
    const page = strictPage(log, pngSequence || [Buffer.from('same-png')]);
    let clicks = 0;
    page.mouse.click = async () => { clicks++; };
    let asked = 0;
    try {
      await runPageSequence({ page, cityStep: cityDouble(log, [before]),
        assertCanvasReady: async () => ({ hit: true }), attemptId: 'negative-attempt', outputDir: '.',
        savePng: noFileWrite(), journalWriter: () => {}, claimDispatch: () => null, releaseDispatch: () => {}, hasNavigated: () => navigated,
        readLine: async () => { asked++; return typeof line === 'function' ? line(asked) : line; }, timeoutMs: 5000 });
      assert.fail(`${label} should block`);
    } catch (error) {
      assert.match(String(error.message), /BLOCK:/, `${label} should be a BLOCK`);
    }
    assert.equal(clicks, 0, `${label} guarantees zero clicks`);
  }
  await blocked('missing consent', { line: '12,34' });
  await blocked('mismatched full tuple', { line: n => n === 1 ? '12,34' : 'APPROVE wrong sha 12,34' });
  await blocked('changed screenshot SHA', { line: '12,34', pngSequence: [Buffer.from('same-png'), Buffer.from('changed-png')] });
  await blocked('navigation before input', { line: '12,34', navigated: true });
  await blocked('ambiguous public city read', { line: '12,34', before: { verdict: 'BLOCK', reason: 'ambiguous' } });
}

(async () => {
  await fullSequenceStrictDouble();
  await diagnosticStrictDouble();
  await negativeCases();
  console.log('PASS_OFFLINE_STRICT_DOUBLE: exact same page, event-8813 pre/post reads, PNG-before-human-input, one approved click maximum, diagnostic stability and zero-click negatives');
})().catch(error => { console.error(error); process.exitCode = 1; });

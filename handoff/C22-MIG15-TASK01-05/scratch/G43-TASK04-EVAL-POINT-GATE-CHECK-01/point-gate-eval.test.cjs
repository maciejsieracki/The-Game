'use strict';

const assert = require('node:assert/strict');
const op = require('../G42-TASK04-OP-SAME-PAGE-CITY-HOST-01/same-page-city-host.cjs');

const attemptId = 'independent-eval';
const originalUrl = 'http://127.0.0.1:5000/index.html';
const png = Buffer.from('stable-map-png');
const pngSha = op.sha256(png);
const okCity = { verdict: 'READ_RETURNED', reading: { count: 0 }, returnedToMap: true, turnUnchanged: true };
const afterCity = { verdict: 'READ_RETURNED', reading: { count: 1 }, returnedToMap: true, turnUnchanged: true };

function makePage(log, options = {}) {
  let screenshots = 0;
  const page = {
    url() { log.push(['url', page]); return options.url || originalUrl; },
    async screenshot() {
      log.push(['screenshot', page]);
      screenshots++;
      if (options.changeAt && screenshots >= options.changeAt) return Buffer.from('changed-map-png');
      return png;
    },
    mouse: { async click(x, y, opts) { log.push(['click', page, x, y, opts]); if (options.throwAfterDispatch) throw new Error('simulated CDP acknowledgement loss'); } },
  };
  return page;
}
function city(log, results) { return { async runCityListStep(page) { log.push(['city', page]); return results.shift(); } }; }
function canvas(log, expectedPage) { return async (page, x, y) => { log.push(['canvas', page, x, y]); assert.equal(page, expectedPage); return { hit: true }; }; }
function options(log, extras = {}) {
  const page = extras.page || makePage(log, extras.pageOptions || {});
  return { page, cityStep: city(log, extras.cities || [okCity, afterCity]), assertCanvasReady: canvas(log, page),
    attemptId, outputDir: '.', savePng() {}, timeoutMs: 5000,
    readLine: async () => extras.lines?.shift(), expectedUrl: extras.expectedUrl || originalUrl,
    hasNavigated: extras.hasNavigated || (() => false) };
}
async function blocks(label, args, expectedClicks = 0) {
  const log = [];
  await assert.rejects(() => op.runPageSequence(options(log, args)), /BLOCK:/, label);
  assert.equal(log.filter(e => e[0] === 'click').length, expectedClicks, `${label} click count`);
  return log;
}

(async () => {
  // Positive control: point and approval are tied to the same page, image and attempt.
  const log = [];
  const good = options(log, { lines: ['12,34', `APPROVE ${attemptId} ${pngSha} 12,34`] });
  const result = await op.runPageSequence(good);
  assert.equal(result.clickCount, 1);
  assert.equal(log.filter(e => e[0] === 'click').length, 1);
  assert.deepEqual(log.filter(e => e[0] === 'click')[0].slice(2, 5), [12, 34, { button: 'left', clickCount: 1, delay: 50 }]);
  for (const e of log.filter(e => ['city', 'screenshot', 'canvas', 'click'].includes(e[0]))) assert.equal(e[1], good.page, 'one page identity throughout');

  // Page substitution represented by navigation or a different URL is rejected before click.
  await blocks('navigation/page replacement flag', { lines: ['12,34'], hasNavigated: () => true });
  await blocks('URL/page substitution', { lines: ['12,34'], pageOptions: { url: 'http://127.0.0.1:5001/index.html' } });

  // Point substitution and absent approval reject with zero clicks.
  await blocks('point substitution in approval tuple', { lines: ['12,34', `APPROVE ${attemptId} ${pngSha} 12,35`] });
  await blocks('approval absent', { lines: ['12,34'] });

  // Change between human inputs is detected on the next screenshot before approval is accepted.
  await blocks('map byte change before approval', { pageOptions: { changeAt: 4 }, lines: ['12,34', `APPROVE ${attemptId} ${pngSha} 12,34`] });

  // Change on the final validation screenshot is rejected before dispatch.
  await blocks('map byte change after approval', { pageOptions: { changeAt: 5 }, lines: ['12,34', `APPROVE ${attemptId} ${pngSha} 12,34`] });

  // One invocation is the only click attempt; no retry path exists after an acknowledgement error.
  const lostAckLog = [];
  const lostAck = options(lostAckLog, { pageOptions: { throwAfterDispatch: true }, lines: ['12,34', `APPROVE ${attemptId} ${pngSha} 12,34`] });
  let caughtReport;
  let thrown;
  try { caughtReport = await op.runPageSequence(lostAck); } catch (error) { thrown = error; }
  assert.match(String(thrown?.message), /acknowledgement loss/);
  assert.equal(lostAckLog.filter(e => e[0] === 'click').length, 1, 'no same-run click retry');
  const caughtClickCount = Number.isInteger(thrown?.clickCount) ? thrown.clickCount : (caughtReport?.clickCount || 0);
  assert.equal(caughtClickCount, 0, 'runner catch path underreports the already-invoked click as zero');
  console.log('PASS_OFFLINE_EVAL_TESTS: 8 cases; no host/browser/product actions');
})().catch(error => { console.error(error); process.exitCode = 1; });

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const bridge = require('./launcher.cjs');

function harness(before = { frameId: 'frame-a', loaderId: 'loader-a' }, after = before) {
  const cdp = new EventEmitter();
  let reads = 0;
  cdp.send = async method => {
    assert.equal(method, 'Page.getFrameTree');
    const identity = reads++ === 0 ? before : after;
    return { frameTree: { frame: { id: identity.frameId, loaderId: identity.loaderId } } };
  };
  const page = {
    evaluate: async () => ({ url: 'http://127.0.0.1/game', title: 'Civ', bodyText: 'ZAŁÓŻ MIASTO', canvasCount: 1, firstTurnPrompt: true, visibleButtons: [] }),
    url: () => 'http://127.0.0.1/game',
  };
  return { cdp, page };
}

test('stable target, document, and observed UI pass the mocked turn boundary', async () => {
  const { cdp, page } = harness();
  const result = await bridge.runTurnBridge({ cdp, targetId: 'target-a', page, driveTurn: async () => ({ reachedFirstTurn: true }) });
  assert.equal(result.ok, true);
  assert.equal(result.result, 'PASS_OFFLINE_CONTRACT');
  assert.equal(result.uiBefore.phase, 'before-turn-transition');
  assert.equal(result.uiAfter.firstTurnPrompt, true);
  assert.equal(result.navigationInterrupted, false);
});

test('navigation event during driver interrupts and blocks transition even if final identity returns', async () => {
  const { cdp, page } = harness();
  const result = await bridge.runTurnBridge({
    cdp, targetId: 'target-a', page,
    driveTurn: async () => {
      cdp.emit('Page.frameNavigated', { frame: { id: 'frame-a', loaderId: 'loader-b' } });
      return { reachedFirstTurn: true };
    },
  });
  assert.equal(result.ok, false);
  assert.equal(result.navigationInterrupted, true);
  assert.match(result.reason, /navigation interrupted/);
});

test('final loader replacement and missing first-turn prompt fail closed', async () => {
  const moved = harness({ frameId: 'frame-a', loaderId: 'loader-a' }, { frameId: 'frame-a', loaderId: 'loader-b' });
  const changed = await bridge.runTurnBridge({ cdp: moved.cdp, targetId: 'target-a', page: moved.page, driveTurn: async () => ({ reachedFirstTurn: true }) });
  assert.equal(changed.ok, false);
  assert.match(changed.reason, /identity changed/);
  const noPrompt = harness();
  noPrompt.page.evaluate = async () => ({ url: 'http://127.0.0.1/game', title: 'Civ', bodyText: 'Loading', canvasCount: 1, firstTurnPrompt: false, visibleButtons: [] });
  const missing = await bridge.runTurnBridge({ cdp: noPrompt.cdp, targetId: 'target-a', page: noPrompt.page, driveTurn: async () => ({ reachedFirstTurn: true }) });
  assert.equal(missing.ok, false);
  assert.match(missing.reason, /prompt was not observed/);
});

test('host preflight requires flock, copy id, and an absolute dynamic Playwright input', () => {
  assert.equal(bridge.preflight({ C22_DISPOSABLE_COPY_ID: 'copy-a' }).ok, false);
  assert.equal(bridge.preflight({ C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'copy-a', C22_PLAYWRIGHT_MODULE: 'playwright-core' }).ok, false);
  assert.equal(bridge.preflight({ C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'copy-a', C22_PLAYWRIGHT_MODULE: path.resolve(__filename) }).ok, true);
});

test('dynamic Playwright resolver accepts an absolute module path and rejects a relative override', () => {
  const absolute = bridge.resolvePlaywright({ C22_PLAYWRIGHT_MODULE: path.resolve(__filename) });
  assert.ok(absolute.module);
  assert.equal(path.isAbsolute(absolute.pin.resolved), true);
  assert.throws(() => bridge.resolvePlaywright({ C22_PLAYWRIGHT_MODULE: 'playwright-core' }), /must be an absolute module path/);
});

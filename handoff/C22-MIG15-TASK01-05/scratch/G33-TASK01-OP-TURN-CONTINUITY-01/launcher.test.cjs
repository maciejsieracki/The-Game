'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const adapter = require('./launcher.cjs');

function cdpSequence(initial, after = initial, events = []) {
  const cdp = new EventEmitter();
  let reads = 0;
  cdp.send = async method => {
    assert.equal(method, 'Page.getFrameTree');
    const identity = reads++ === 0 ? initial : after;
    return { frameTree: { frame: { id: identity.frameId, loaderId: identity.loaderId } } };
  };
  return { cdp, events };
}
const identity = (targetId = 'target-a', frameId = 'frame-a', loaderId = 'loader-a') => ({ ok: true, targetId, frameId, loaderId });

test('same target and document pass around the UI14 first-turn driver', async () => {
  const h = cdpSequence(identity());
  const result = await adapter.runFirstTurnContinuity({ cdp: h.cdp, targetId: 'target-a', page: {}, driveUi14: async () => ({ reachedFirstTurn: true }) });
  assert.equal(result.ok, true);
  assert.equal(result.sameTarget, true);
  assert.equal(result.sameDocument, true);
  assert.deepEqual(result.ui14, { reachedFirstTurn: true });
});

test('a driver that navigates to another document is rejected', async () => {
  const before = identity();
  const h = cdpSequence(before, identity('target-a', 'frame-a', 'loader-b'));
  const result = await adapter.runFirstTurnContinuity({
    cdp: h.cdp, targetId: 'target-a', page: {},
    driveUi14: async () => ({ reachedFirstTurn: true }),
  });
  assert.equal(result.ok, false);
  assert.match(result.reason, /document loader changed/);
});

test('a cross-document frame event is rejected even when final identity appears unchanged', () => {
  const before = identity();
  const result = adapter.continuityVerdict(before, before, [{ frame: { id: 'frame-a', loaderId: 'loader-b' } }]);
  assert.equal(result.ok, false);
  assert.match(result.reason, /cross-document navigation/);
});

test('missing UI14 driver and absent host lock fail closed', async () => {
  const h = cdpSequence(identity());
  const noDriver = await adapter.runFirstTurnContinuity({ cdp: h.cdp, targetId: 'target-a', page: {} });
  assert.equal(noDriver.status, 'BLOCK');
  assert.equal(adapter.preflight({ C22_DISPOSABLE_COPY_ID: 'copy-a', C22_UI14_DRIVER_MODULE: 'driver.cjs', C22_UI14_DRIVER_SHA256: 'x' }).ok, false);
});

test('frame tree identity requires target, frame, and loader IDs', () => {
  assert.equal(adapter.identityFromFrameTree('target-a', { frameTree: { frame: { id: 'frame-a', loaderId: 'loader-a' } } }).ok, true);
  assert.equal(adapter.identityFromFrameTree('target-a', { frameTree: { frame: { id: 'frame-a' } } }).ok, false);
});

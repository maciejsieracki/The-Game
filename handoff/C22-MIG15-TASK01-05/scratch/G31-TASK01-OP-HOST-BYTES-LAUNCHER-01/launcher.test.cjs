'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const launcher = require('./launcher.cjs');

test('preflight refuses to launch unless the host flock marker is present', () => {
  assert.equal(launcher.preflight({ C22_DISPOSABLE_COPY_ID: 'copy-a' }).ok, false);
  assert.equal(launcher.preflight({ C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'copy-a' }).ok, true);
});

test('inventory accepts exactly the launcher-owned blank page target', () => {
  const page = { url: 'about:blank' };
  const result = launcher.checkTargetInventory([{ type: 'page', targetId: 'target-a', url: 'about:blank' }], [{ url: 'about:blank', page }]);
  assert.equal(result.ok, true);
  assert.equal(result.targetId, 'target-a');
});

test('inventory refuses an extra foreign page target even when one target is blank', () => {
  const page = { url: 'about:blank' };
  const targets = [
    { type: 'page', targetId: 'target-a', url: 'about:blank' },
    { type: 'page', targetId: 'foreign-target', url: 'https://example.invalid/' },
  ];
  const result = launcher.checkTargetInventory(targets, [{ url: 'about:blank', page }]);
  assert.equal(result.ok, false);
  assert.match(result.reason, /exactly one page target/);
});

test('inventory refuses extra page mappings and nonblank sole targets', () => {
  const page = { url: 'about:blank' };
  assert.equal(launcher.checkTargetInventory(
    [{ type: 'page', targetId: 'target-a', url: 'about:blank' }],
    [{ url: 'about:blank', page }, { url: 'about:blank', page }],
  ).ok, false);
  assert.equal(launcher.checkTargetInventory(
    [{ type: 'page', targetId: 'target-a', url: 'https://example.invalid/' }],
    [{ url: 'https://example.invalid/', page }],
  ).ok, false);
});

test('cleanup closes owned Chrome and loopback server after a measurement error', async () => {
  let serverClosed = false;
  const browser = { async close() { throw new Error('simulated Chrome close failure'); } };
  const server = {
    listening: true,
    close(callback) { serverClosed = true; callback(null); },
  };
  const errors = await launcher.cleanup({ browser, server });
  assert.equal(serverClosed, true);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /Chrome close failed/);
});

test('local build bytes and G30 producer are still pinned', () => {
  const result = launcher.verifyInputs(require('node:path').resolve(__dirname, '../host-task14-cfbe3ae0-02'));
  assert.equal(result.records.length, 4);
  assert.equal(result.producer.sha256, '5c63c4d1d3e1a4c2155404f2cc74936dd626e5587e9f40dce001e6053ba56503');
});

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const adapter = require('./loopback-host-entry.cjs');

test('loads the real, SHA-pinned G32 and G33 public exports', () => {
  const apis = adapter.loadApis();
  for (const name of ['createPinnedServer', 'captureBeforeNavigation', 'checkBlankTarget', 'verifyInputs']) assert.equal(typeof apis.buffer[name], 'function', name);
  assert.equal(typeof apis.runUi14FirstTurn, 'function');
  assert.equal(apis.pins.g32.sha256, adapter.G32_SHA256);
  assert.equal(apis.pins.ui14.sha256, adapter.UI14_SHA256);
});

test('owns dynamic 127.0.0.1 listener and closes it cleanly', async () => {
  const server = http.createServer((_req, res) => res.end('ok'));
  const port = await adapter.listenLoopback(server);
  assert.ok(port > 0);
  assert.deepEqual(server.address().address, '127.0.0.1');
  await adapter.closeServer(server);
  assert.equal(server.listening, false);
  assert.equal(server.address(), null);
});

test('rejects a listener that cannot bind its requested loopback endpoint', async () => {
  const broken = { listen: (_port, _host) => { queueMicrotask(() => broken.emit?.('error', new Error('simulated bind failure'))); } };
  const server = http.createServer();
  server.listen = (port, host) => {
    assert.equal(port, 0); assert.equal(host, '127.0.0.1');
    queueMicrotask(() => server.emit('error', new Error('simulated bind failure')));
    return server;
  };
  await assert.rejects(adapter.listenLoopback(server), /simulated bind failure/);
});

test('negative pin and export validation blocks altered or incomplete modules', () => {
  assert.throws(() => adapter.loadPinnedModule(adapter.G32_PATH, '0'.repeat(64), [], 'G32'), /SHA-256 mismatch/);
  assert.throws(() => adapter.loadPinnedModule(__filename, require('node:crypto').createHash('sha256').update(require('node:fs').readFileSync(__filename)).digest('hex'), ['missingPublicFn'], 'fixture'), /missing public exports/);
});

test('serializes UI14 callback results and blocks functions or non-object payloads', () => {
  assert.deepEqual(adapter.serializeCallbackResult({ reachedFirstTurn: true, milestones: [{ name: 'ready' }] }), { reachedFirstTurn: true, milestones: [{ name: 'ready' }] });
  assert.throws(() => adapter.serializeCallbackResult(() => {}), /not JSON serializable/);
  assert.throws(() => adapter.serializeCallbackResult('ready'), /must be a JSON object/);
});

test('host preflight requires lock, copy id, and absolute Playwright module', () => {
  assert.equal(adapter.preflight({ C22_DISPOSABLE_COPY_ID: 'copy' }).ok, false);
  assert.equal(adapter.preflight({ C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'copy', C22_PLAYWRIGHT_MODULE: 'playwright-core' }).ok, false);
  assert.equal(adapter.preflight({ C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'copy', C22_PLAYWRIGHT_MODULE: 'C:\\host\\playwright-core\\index.js' }).ok, true);
});

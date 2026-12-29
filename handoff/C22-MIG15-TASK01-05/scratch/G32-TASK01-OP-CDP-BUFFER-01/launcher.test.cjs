'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const crypto = require('node:crypto');
const adapter = require('./launcher.cjs');

function pin(name, body) {
  return { name, bytes: Buffer.byteLength(body), sha256: crypto.createHash('sha256').update(body).digest('hex') };
}

function harness({ loseBodyFor = null, duplicate = null } = {}) {
  const bodies = ['alpha', 'bravo', 'charlie', 'delta'];
  const pins = bodies.map((body, index) => pin(`file-${index + 1}.js`, body));
  const calls = [];
  const cdp = new EventEmitter();
  cdp.send = async (method, params) => {
    calls.push({ method, params });
    if (method === 'Network.getResponseBody') {
      const requestId = params.requestId;
      if (requestId === loseBodyFor) throw new Error('simulated inspector cache eviction');
      const body = bodies[Number(requestId.slice(1)) - 1];
      return { body, base64Encoded: false };
    }
    return {};
  };
  let navigationCount = 0;
  const page = {
    async goto(url, options) {
      navigationCount += 1;
      assert.equal(calls[0]?.method, 'Network.enable');
      assert.deepEqual(calls[0]?.params, adapter.NETWORK_BUFFER);
      assert.equal(calls[1]?.method, 'Network.setCacheDisabled');
      const origin = new URL(url).origin;
      for (let index = 0; index < pins.length; index += 1) {
        const requestId = `r${index + 1}`;
        const request = { requestId, request: { url: `${origin}/${pins[index].name}` } };
        cdp.emit('Network.requestWillBeSent', request);
        cdp.emit('Network.responseReceived', { requestId, response: { url: request.request.url, status: 200, fromServiceWorker: false } });
        cdp.emit('Network.loadingFinished', { requestId });
        if (duplicate === pins[index].name) {
          const secondId = `${requestId}-again`;
          const second = { requestId: secondId, request: { url: request.request.url } };
          cdp.emit('Network.requestWillBeSent', second);
        }
      }
      return { url, options };
    },
  };
  return { cdp, page, pins, calls, get navigationCount() { return navigationCount; } };
}

test('Network.enable with explicit aggregate and per-response budgets precedes the one navigation', async () => {
  const h = harness();
  const result = await adapter.captureBeforeNavigation({ cdp: h.cdp, page: h.page, gameUrl: 'http://127.0.0.1:49123/index.html', targetId: 'target-a', pins: h.pins, timeoutMs: 100 });
  assert.equal(result.ok, true);
  assert.equal(h.calls[0].method, 'Network.enable');
  assert.deepEqual(h.calls[0].params, { maxTotalBufferSize: 128 * 1024 * 1024, maxResourceBufferSize: 64 * 1024 * 1024 });
  assert.equal(h.navigationCount, 1);
  assert.equal(result.refetched, false);
});

test('a response body loss is a BLOCK and never triggers a refetch', async () => {
  const h = harness({ loseBodyFor: 'r1' });
  const result = await adapter.captureBeforeNavigation({ cdp: h.cdp, page: h.page, gameUrl: 'http://127.0.0.1:49123/index.html', targetId: 'target-a', pins: h.pins, timeoutMs: 100 });
  assert.equal(result.ok, false);
  assert.match(result.reason, /simulated inspector cache eviction/);
  assert.equal(h.navigationCount, 1);
  assert.equal(h.calls.filter(call => call.method === 'Network.getResponseBody').length, 4);
});

test('a second request for a pinned URL is rejected as a refetch', async () => {
  const h = harness({ duplicate: 'file-2.js' });
  const result = await adapter.captureBeforeNavigation({ cdp: h.cdp, page: h.page, gameUrl: 'http://127.0.0.1:49123/index.html', targetId: 'target-a', pins: h.pins, timeoutMs: 100 });
  assert.equal(result.ok, false);
  assert.match(result.reason, /duplicate original request.*refetch is not allowed/);
  assert.equal(h.navigationCount, 1);
});

test('records require exactly one pinned response with matching status, bytes, and digest', () => {
  const records = ['alpha', 'bravo', 'charlie', 'delta'].map((body, index) => ({
    name: `file-${index + 1}.js`, bytes: Buffer.byteLength(body),
    sha256: crypto.createHash('sha256').update(body).digest('hex'), status: 200,
    url: `http://127.0.0.1/${`file-${index + 1}.js`}`, requestId: `r${index + 1}`,
  }));
  const pins = ['alpha', 'bravo', 'charlie', 'delta'].map((body, index) => pin(`file-${index + 1}.js`, body));
  assert.equal(adapter.validateRecords(records, pins).ok, true);
  assert.match(adapter.validateRecords(records.slice(1), pins).reason, /missing original response/);
  assert.match(adapter.validateRecords([...records, records[0]], pins).reason, /duplicate original request/);
});

test('preflight refuses implicit host execution and game URL overrides', () => {
  assert.equal(adapter.preflight({ C22_DISPOSABLE_COPY_ID: 'copy-a' }).ok, false);
  assert.equal(adapter.preflight({ C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'copy-a', C22_GAME_URL: 'http://127.0.0.1:1234' }).ok, false);
});

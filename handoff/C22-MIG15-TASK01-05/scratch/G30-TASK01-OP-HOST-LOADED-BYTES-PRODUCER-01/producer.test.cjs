'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { PINS, checkTargetBinding, preflight, validateEvidence } = require('./producer.cjs');

const good = PINS.map((pin, index) => ({
  name: pin.name, bytes: pin.bytes, sha256: pin.sha256, status: 200,
  url: `http://127.0.0.1:8123/${pin.name}`, requestId: String(index + 1), fromServiceWorker: false,
}));

test('four original response records with exact pinned bytes pass', () => {
  const result = validateEvidence(good);
  assert.equal(result.ok, true);
  assert.equal(result.files.length, 4);
});

test('second identical URL response is rejected as a duplicate', () => {
  const result = validateEvidence([...good, { ...good[1], requestId: 'duplicate' }]);
  assert.equal(result.ok, false);
  assert.match(result.reason, /duplicate response/);
});

test('captured byte count or digest mismatch is rejected', () => {
  const result = validateEvidence(good.map((record, i) => i ? record : { ...record, bytes: record.bytes + 1 }));
  assert.equal(result.ok, false);
  assert.match(result.reason, /bytes mismatch/);
});

test('missing original response is rejected', () => {
  const result = validateEvidence(good.slice(0, -1));
  assert.equal(result.ok, false);
  assert.match(result.reason, /missing response/);
});

test('failed or service worker response cannot prove loaded file bytes', () => {
  const result = validateEvidence(good.map((record, i) => i ? record : { ...record, fromServiceWorker: true }));
  assert.equal(result.ok, false);
  assert.match(result.reason, /provenance/);
});

test('target binding requires one expected blank page target and one page mapping', () => {
  const page = { url: 'about:blank' };
  assert.equal(checkTargetBinding([{ type: 'page', targetId: 'T1', url: 'about:blank' }], [page], 'T1').ok, true);
  assert.equal(checkTargetBinding([{ type: 'page', targetId: 'T1', url: 'about:blank' }], [page, page], 'T1').ok, false);
  assert.equal(checkTargetBinding([{ type: 'page', targetId: 'T1', url: 'about:blank' }], [page], 'T2').ok, false);
});

test('host preflight requires flock, disposable copy, CDP target, and loopback URL', () => {
  const base = { C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'copy-1', C22_CDP_ENDPOINT: 'http://127.0.0.1:9222', C22_EXPECTED_TARGET_ID: 'T1', C22_GAME_URL: 'http://127.0.0.1:8123/index.html' };
  assert.equal(preflight(base).ok, true);
  assert.equal(preflight({ ...base, C22_GAME_URL: 'https://example.test/index.html' }).ok, false);
  assert.equal(preflight({ ...base, C22_HOST_FLOCK_HELD: '0' }).ok, false);
});

test('producer reads bodies only from Network.getResponseBody and never refetches or closes Chrome', () => {
  const source = fs.readFileSync(require.resolve('./producer.cjs'), 'utf8');
  assert.match(source, /Network\.getResponseBody/);
  assert.doesNotMatch(source, /request\.get\(|fetch\s*\(|browser\.close\s*\(/);
  assert.match(source, /Network\.responseReceived/);
});

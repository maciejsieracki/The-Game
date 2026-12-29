'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const crypto = require('node:crypto');
const entry = require('./city-list-host-entry.cjs');

test('loads SHA-pinned G32 and CITY-LIST step exports', () => {
  const apis = entry.loadApis();
  assert.equal(apis.pins.g32.sha256, entry.G32_SHA256);
  assert.equal(apis.pins.cityStep.sha256, entry.CITY_STEP_SHA256);
  assert.equal(typeof apis.g32.captureBeforeNavigation, 'function');
  assert.equal(typeof apis.runCityListStep, 'function');
});

test('preflight requires the already-held flock, disposable copy, and absolute host Playwright path', () => {
  assert.equal(entry.preflight({}).ok, false);
  assert.equal(entry.preflight({ C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'copy', C22_PLAYWRIGHT_MODULE: 'playwright-core' }).ok, false);
  assert.equal(entry.preflight({ C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'copy', C22_PLAYWRIGHT_MODULE: 'C:\\host\\playwright-core\\index.js' }).ok, true);
  assert.equal(entry.preflight({ C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'copy', C22_PLAYWRIGHT_MODULE: 'C:\\host\\pw.js', C22_GAME_URL: 'https://x' }).ok, false);
});

test('pins every frozen build payload', () => {
  assert.deepEqual(entry.BUILD_PINS.map(item => item.name), ['index.html', 'audio-pack-1.js', 'audio-pack-2.js', 'audio-pack-3.js']);
  for (const pin of entry.BUILD_PINS) {
    assert.equal(Number.isInteger(pin.bytes) && pin.bytes > 0, true);
    assert.match(pin.sha256, /^[a-f0-9]{64}$/);
  }
});

test('keeps the approved headless muted hardware WebGL launch contract and BLOCK screenshot path', () => {
  const source = fs.readFileSync(require.resolve('./city-list-host-entry.cjs'), 'utf8');
  assert.match(source, /C22_HOST_FLOCK_HELD !== '1'/);
  assert.match(source, /channel: 'chrome', headless: true, chromiumSandbox: true/);
  assert.match(source, /'--mute-audio'/);
  assert.match(source, /webglcontextlost/);
  assert.match(source, /use-gl=swiftshader/);
  assert.match(source, /if \(report\.result === 'BLOCK'\)/);
  assert.match(source, /block-\$\{Date\.now\(\)\}\.png/);
  assert.doesNotMatch(source, /\.click\(\).*map|map.*\.click\(/i);
});

test('loopback helper binds only 127.0.0.1 and closes the disposable server', async () => {
  const server = http.createServer((_req, res) => res.end('ok'));
  const port = await entry.listenLoopback(server);
  assert.ok(port > 0);
  assert.equal(server.address().address, '127.0.0.1');
  await entry.closeServer(server);
  assert.equal(server.listening, false);
});

test('rejects a changed pinned module', () => {
  const bad = '0'.repeat(64);
  assert.throws(() => entry.loadPinned(entry.CITY_STEP_PATH, bad, 'city-list step'), /SHA-256 mismatch/);
});

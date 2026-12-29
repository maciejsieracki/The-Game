'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const entry = require('./loopback-api-integration.cjs');

const goodEnv = { C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'test-copy',
  C22_PLAYWRIGHT_MODULE: path.resolve(__dirname, 'playwright-not-loaded-by-boundary-test.cjs') };

test('inspects actual exports of pinned transport, UI14, and city-list modules', () => {
  const apis = entry.loadApis();
  assert.equal(typeof apis.g32.createPinnedServer, 'function');
  assert.equal(typeof apis.g32.verifyInputs, 'function');
  assert.equal(typeof apis.g32.checkBlankTarget, 'function');
  assert.equal(typeof apis.g32.captureBeforeNavigation, 'function');
  assert.equal(typeof apis.g32.listenLoopback, 'undefined');
  assert.equal(typeof apis.runUi14FirstTurn, 'function');
  assert.equal(typeof apis.runCityListStep, 'function');
  assert.deepEqual(apis.pins.g32.exports, ['NETWORK_BUFFER', 'PINS', 'captureBeforeNavigation', 'checkBlankTarget', 'createPinnedServer', 'nameFor', 'preflight', 'runHost', 'validateRecords', 'verifyInputs'].sort());
});

test('negative preflight cases block before module loading or Chrome', async () => {
  for (const env of [{}, { ...goodEnv, C22_HOST_FLOCK_HELD: '0' }, { ...goodEnv, C22_DISPOSABLE_COPY_ID: '' },
    { ...goodEnv, C22_PLAYWRIGHT_MODULE: 'playwright-core' }, { ...goodEnv, C22_GAME_URL: 'https://example.invalid' }]) {
    const result = await entry.prepareToLaunch(env);
    assert.equal(result.ok, false);
    assert.equal(result.chromeLaunched, false);
  }
});

test('build is pin-verified and server binds a dynamic 127.0.0.1 socket through the launch boundary', async () => {
  const ready = await entry.prepareToLaunch(goodEnv);
  assert.equal(ready.ok, true);
  assert.equal(ready.phase, 'ready-to-launch');
  assert.equal(ready.chromeLaunched, false);
  assert.equal(ready.server.address().address, '127.0.0.1');
  assert.ok(ready.port > 0);
  assert.deepEqual(ready.build.map(item => item.name), entry.BUILD_PINS.map(item => item.name));
  await entry.closeServer(ready.server);
  assert.equal(ready.server.listening, false);
});

test('negative module pin and missing export are rejected before launch', () => {
  assert.throws(() => entry.loadPinnedModule(entry.G32_PATH, '0'.repeat(64),
    ['createPinnedServer'], 'G32 test'), /SHA-256 mismatch/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'g42-export-check-'));
  const fake = path.join(dir, 'fake.cjs');
  try {
    fs.writeFileSync(fake, 'module.exports = { createPinnedServer() {} };\n');
    const hash = require('node:crypto').createHash('sha256').update(fs.readFileSync(fake)).digest('hex');
    assert.throws(() => entry.loadPinnedModule(fake, hash, ['listenLoopback'], 'fake transport'), /missing function exports: listenLoopback/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('the integrated public city-list step stays read/return only', () => {
  const city = fs.readFileSync(entry.CITY_STEP_PATH, 'utf8');
  assert.match(city, /async function runCityListStep\(page\)/);
  assert.match(city, /mapClicked: false/);
  assert.doesNotMatch(city, /page\.mouse\.click|canvas.*\.click\(/i);
  assert.match(fs.readFileSync(require.resolve('./loopback-api-integration.cjs'), 'utf8'), /runCityListStep\(binding\.page\)/);
});


'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const launcher = require('./launcher.cjs');

test('new v12 four-file build and sidecar pins verify from the isolated copy', () => {
  const result = launcher.verifyPins();
  assert.equal(result.length, 4);
  assert.equal(result[0].sha256, launcher.PINS[0].sha256);
});

test('same-size wrong SHA is refused', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'int15-v12-bad-sha-'));
  try {
    for (const name of ['index.html','audio-pack-1.js','audio-pack-2.js','audio-pack-3.js','SHA256SUMS']) {
      fs.copyFileSync(path.join(__dirname, 'build-v12', name), path.join(temp, name));
    }
    const target = path.join(temp, 'index.html');
    const bytes = fs.readFileSync(target);
    bytes[bytes.length - 1] ^= 0x01;
    fs.writeFileSync(target, bytes);
    assert.throws(() => launcher.verifyPins(temp), /v12 build pin mismatch: index.html/);
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
});

test('actual command-line validator refuses visible Chrome', () => {
  assert.throws(() => launcher.validateObservedCommandLine(['--mute-audio']), /visible\/non-headless/);
});

test('actual command-line validator refuses unmuted Chrome', () => {
  assert.throws(() => launcher.validateObservedCommandLine(['--headless=new']), /not muted/);
});

test('actual command-line validator refuses unsafe GPU or sandbox flags', () => {
  assert.throws(() => launcher.validateObservedCommandLine(['--headless=new','--mute-audio','--disable-gpu-sandbox']), /disables security\/GPU sandbox/);
});

test('launch policy is headless, muted, sandboxed and leaves GPU sandbox enabled', () => {
  const options = launcher.makeLaunchOptions();
  assert.equal(options.headless, true);
  assert.equal(options.chromiumSandbox, true);
  assert.equal(options.args.includes('--mute-audio'), true);
  assert.equal(options.ignoreDefaultArgs.includes('--disable-gpu-sandbox'), true);
  assert.equal(launcher.validateLaunchOptions(options), true);
});

test('GPU proof refuses missing sandbox or software renderer', () => {
  assert.throws(() => launcher.validateGpuInfo({ gpu: { auxAttributes: { sandboxed: false, glRenderer: 'RTX' } } }), /sandbox status not proved/);
  assert.throws(() => launcher.validateGpuInfo({ gpu: { auxAttributes: { sandboxed: true, glRenderer: 'SwiftShader' } } }), /hardware GPU renderer not proved/);
});

test('foreign profile, interactive terminal, and missing supervised slot all fail closed', () => {
  assert.throws(() => launcher.rejectForeignProfile({ CFBE_PROFILE_DIR: 'C:\\private-profile' }), /foreign\/external Chrome profile/);
  assert.throws(() => launcher.assertNonInteractive(true), /interactive terminal is forbidden/);
  assert.throws(() => launcher.assertSupervisedSlotReceipt(null), /no authentic supervised slot receipt/);
  assert.throws(() => launcher.assertSupervisedSlotReceipt({ slotId: 'made-up' }), /no authentic supervised slot receipt/);
});

test('loopback allowlist accepts only GET on the exact local port', () => {
  assert.equal(launcher.isAllowedLoopbackRequest({ method: 'GET', hostname: '127.0.0.1', port: '4173', expectedPort: 4173 }), true);
  assert.equal(launcher.isAllowedLoopbackRequest({ method: 'GET', hostname: 'localhost', port: '4173', expectedPort: 4173 }), false);
  assert.equal(launcher.isAllowedLoopbackRequest({ method: 'POST', hostname: '127.0.0.1', port: '4173', expectedPort: 4173 }), false);
  assert.equal(launcher.isAllowedLoopbackRequest({ method: 'GET', hostname: '127.0.0.1', port: '4174', expectedPort: 4173 }), false);
});

test('one-time profile allocator creates distinct scratch paths', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'int15-v12-profile-'));
  try {
    const first = launcher.createOneTimeAttempt(root);
    const second = launcher.createOneTimeAttempt(root);
    assert.notEqual(first.attempt, second.attempt);
    assert.notEqual(first.profileDir, second.profileDir);
    assert.equal(fs.statSync(first.profileDir).isDirectory(), true);
    assert.equal(fs.statSync(second.profileDir).isDirectory(), true);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('actual Chrome command-line/GPU gate is positioned before navigation', () => {
  const source = fs.readFileSync(path.join(__dirname, 'launcher.cjs'), 'utf8');
  const hostStart = source.indexOf('async function hostRun()');
  const before = source.indexOf('verifyActualChromeBeforeNavigation(context)', hostStart);
  const navigation = source.indexOf('page.goto(', hostStart);
  assert.ok(hostStart >= 0 && before > hostStart && navigation > before);
  const preflight = source.indexOf('const preflight = hostPreflight();', hostStart);
  const launch = source.indexOf('launchPersistentContext(profileDir, options)', hostStart);
  assert.ok(preflight > hostStart && launch > preflight);
});

'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { spawn } = require('node:child_process');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { performance } = require('node:perf_hooks');

const EXPECTED_SHA256 = '428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27';
const EXPECTED_VERSION = '1.56.1';
const packageJson = path.resolve(__dirname, '..', 'G30-host-pw1561', 'node_modules', 'playwright-core', 'package.json');

function preflight(bytes, connect) {
  const hash = createHash('sha256').update(bytes).digest('hex');
  if (hash !== EXPECTED_SHA256) throw new Error(`dependency content pin mismatch: ${hash}`);
  const metadata = JSON.parse(bytes.toString('utf8'));
  if (metadata.name !== 'playwright-core' || metadata.version !== EXPECTED_VERSION) {
    throw new Error(`dependency identity mismatch: ${metadata.name}@${metadata.version}`);
  }
  return connect();
}

async function killOwnedProcessOnTimeout(timeoutMs) {
  const child = spawn(process.execPath, ['-e', 'process.stdout.write("ready\\n"); setInterval(() => {}, 1000);'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  let output = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', chunk => { output += chunk; });
  const started = performance.now();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    child.kill();
  }, timeoutMs);
  const close = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (code, signal) => resolve({ code, signal }));
  });
  const exit = await Promise.race([
    close,
    new Promise((_, reject) => setTimeout(() => reject(new Error('child remained alive after kill deadline')), timeoutMs + 2500)),
  ]);
  clearTimeout(timeout);
  return { timedOut, elapsedMs: Math.round(performance.now() - started), exit, output: output.trim() };
}

async function main() {
  const bytes = await readFile(packageJson);
  let connectCalls = 0;
  const positive = preflight(bytes, () => { connectCalls++; return 'mock-connected'; });
  assert.equal(positive, 'mock-connected');
  assert.equal(connectCalls, 1);

  let rejectedConnectCalls = 0;
  const changed = Buffer.from(bytes);
  changed[changed.length - 2] ^= 1;
  assert.throws(() => preflight(changed, () => { rejectedConnectCalls++; }), /content pin mismatch/);
  assert.equal(rejectedConnectCalls, 0, 'must reject before connection callback');

  const timeout = await killOwnedProcessOnTimeout(400);
  assert.equal(timeout.timedOut, true);
  assert.match(timeout.output, /ready/);
  assert.ok(timeout.elapsedMs < 2900, `child cleanup exceeded bound: ${timeout.elapsedMs}ms`);

  const result = {
    verdict: 'PASS for offline preflight fixture only',
    utc: new Date().toISOString(),
    packageJson,
    expectedVersion: EXPECTED_VERSION,
    expectedSha256: EXPECTED_SHA256,
    observedSha256: createHash('sha256').update(bytes).digest('hex'),
    positivePinMockConnection: positive,
    mismatchedPinRejectedBeforeMockConnection: rejectedConnectCalls === 0,
    ownedHangingChild: timeout,
    chromeUsed: false,
    liveUsed: false,
  };
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
}

main().catch(error => { console.error(error.stack || String(error)); process.exitCode = 1; });

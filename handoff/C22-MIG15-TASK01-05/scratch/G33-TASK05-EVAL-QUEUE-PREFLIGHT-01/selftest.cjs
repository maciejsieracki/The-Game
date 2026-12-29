'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { performance } = require('node:perf_hooks');
const { makeManifest } = require('./pw-content-manifest.cjs');
const { verifyBeforeLaunch, launchAfterPreflight, runOwnedChildBounded } = require('./queue-preflight-launcher.cjs');

async function main() {
  const root = path.resolve(__dirname, '..', 'G30-host-pw1561', 'node_modules', 'playwright-core');
  const pinnedManifest = path.join(__dirname, 'playwright-core-manifest.json');
  const manifestOk = verifyBeforeLaunch(root, pinnedManifest);
  assert.equal(manifestOk.fileCount, 340);
  assert.equal(manifestOk.contentSha256, '167ba45d12bc0d2bf40cac487929ed19ef00a21c45abc48da03e93eac450bf47');
  let launchCalls = 0;
  const integration = await launchAfterPreflight({ packageRoot: root, manifestPath: pinnedManifest, launch: () => { launchCalls++; return 'mock-queue-launch'; } });
  assert.equal(integration.value, 'mock-queue-launch');
  assert.equal(launchCalls, 1);

  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'g33-queue-preflight-'));
  let mockConnectCalls = 0;
  try {
    const pkg = path.join(temp, 'pkg');
    fs.mkdirSync(pkg);
    fs.writeFileSync(path.join(pkg, 'package.json'), JSON.stringify({ name: 'playwright-core', version: '1.56.1' }));
    fs.writeFileSync(path.join(pkg, 'index.js'), 'module.exports = 1;\n');
    const syntheticManifest = path.join(temp, 'manifest.json');
    fs.writeFileSync(syntheticManifest, JSON.stringify(makeManifest(pkg)));
    await launchAfterPreflight({ packageRoot: pkg, manifestPath: syntheticManifest, launch: () => { mockConnectCalls++; return 'connected'; } });
    assert.equal(mockConnectCalls, 1);
    fs.writeFileSync(path.join(pkg, 'index.js'), 'module.exports = 2;\n');
    await assert.rejects(launchAfterPreflight({ packageRoot: pkg, manifestPath: syntheticManifest, launch: () => { mockConnectCalls++; } }), /REFUSE_CONTENT_MISMATCH/);
    assert.equal(mockConnectCalls, 1, 'substituted dependency must be refused before launch callback');
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }

  const started = performance.now();
  const timeout = await runOwnedChildBounded(process.execPath, ['-e', 'process.stdout.write("ready\\n"); setInterval(() => {}, 1000);'], 350);
  const elapsedMs = Math.round(performance.now() - started);
  assert.equal(timeout.timedOut, true);
  assert.match(timeout.stdout, /ready/);
  assert.ok(timeout.code !== 0 || timeout.signal, 'owned child must have terminated');
  assert.ok(elapsedMs < 2000, `timeout cleanup exceeded bound: ${elapsedMs}ms`);

  process.stdout.write(JSON.stringify({ verdict: 'PASS_OFFLINE', manifestOk, mockConnectCalls, dependencySubstitutionRefused: true, timeout: { elapsedMs, timedOut: timeout.timedOut, code: timeout.code, signal: timeout.signal }, chrome: false, cdp: false }) + '\n');
}
main().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });

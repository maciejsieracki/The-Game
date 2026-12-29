'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { makeManifest, verifyManifest } = require('./pw-content-manifest.cjs');

function verifyBeforeLaunch(packageRoot, manifestPath) {
  const expected = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (!expected || expected.schema !== 'pw-content-manifest/v1' || !Array.isArray(expected.files)) {
    throw new Error('REFUSE_MANIFEST_SCHEMA');
  }
  const current = makeManifest(packageRoot);
  if (current.packageJsonSha256 !== expected.packageJsonSha256) throw new Error('REFUSE_PACKAGE_JSON_PIN');
  const check = verifyManifest(expected, packageRoot);
  if (!check.ok) throw new Error(`REFUSE_CONTENT_MISMATCH:${JSON.stringify({ missing: check.missing, added: check.added, changed: check.changed })}`);
  if (check.actualContentSha256 !== expected.contentSha256) throw new Error('REFUSE_CONTENT_DIGEST');
  return { fileCount: current.fileCount, contentSha256: current.contentSha256 };
}

async function launchAfterPreflight({ packageRoot, manifestPath, launch }) {
  const manifest = verifyBeforeLaunch(packageRoot, manifestPath);
  return { manifest, value: await launch() };
}

function runOwnedChildBounded(command, args, timeoutMs, options = {}) {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1) throw new Error('REFUSE_INVALID_TIMEOUT');
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, ...options });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let finished = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill(); // This handle is the child created above; no process-name or PID search.
    }, timeoutMs);
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.once('error', error => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      reject(error);
    });
    child.once('close', (code, signal) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      resolve({ code, signal, timedOut, stdout, stderr });
    });
  });
}

if (require.main === module) {
  const [packageRootArg, manifestArg, entryArg, ...entryArgs] = process.argv.slice(2);
  if (!packageRootArg || !manifestArg || !entryArg) {
    process.stderr.write('usage: node queue-preflight-launcher.cjs <package-root> <manifest.json> <entry> [args...]\n');
    process.exitCode = 64;
  } else {
    const packageRoot = path.resolve(packageRootArg);
    const manifestPath = path.resolve(manifestArg);
    const entry = path.resolve(entryArg);
    const timeoutMs = Number(process.env.G33_QUEUE_TIMEOUT_MS || 120000);
    try {
      const preflight = verifyBeforeLaunch(packageRoot, manifestPath);
      process.stdout.write(`${JSON.stringify({ event: 'manifest-verified', ...preflight })}\n`);
      const nodePath = [path.dirname(packageRoot), process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
      runOwnedChildBounded(process.execPath, [entry, ...entryArgs], timeoutMs, {
        cwd: process.cwd(),
        env: { ...process.env, NODE_PATH: nodePath },
      }).then(result => {
        process.stdout.write(`${JSON.stringify({ event: 'child-closed', ...result })}\n`);
        process.exitCode = result.timedOut ? 124 : (result.code ?? 1);
      }, error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });
    } catch (error) {
      process.stderr.write(`${error.stack || error}\n`);
      process.exitCode = 1;
    }
  }
}

module.exports = { verifyBeforeLaunch, launchAfterPreflight, runOwnedChildBounded };

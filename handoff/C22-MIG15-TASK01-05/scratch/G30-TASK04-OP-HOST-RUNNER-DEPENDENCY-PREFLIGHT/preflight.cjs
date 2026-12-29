'use strict';

// Read-only preflight for the dependency and page gates used by runner 7770.
// This script never imports Playwright, opens CDP, or navigates a page.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { fileURLToPath } = require('node:url');
const TASK_KEY = 'C22/MIG15/TASK04/G30/OP/HOST-RUNNER-DEPENDENCY-PREFLIGHT/01';
const EXPECTED_VERSION = '1.56.1';
const EXPECTED_PACKAGE_SHA256 = '428ba2490bb4eec3a9bf62838207d35318ecfb6677801ae770445bfa52007c27';
const REQUIRED_RUNNER_REQUIRE = "path.join(__dirname, 'node_modules', 'playwright-core')";

function check(ok, message) { if (!ok) throw new Error(`BLOCK: ${message}`); }
function sha256(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function samePath(a, b) {
  const left = path.resolve(a), right = path.resolve(b);
  return process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right;
}
function versionMatches(actual, expected = EXPECTED_VERSION) { return actual === expected; }
function verifyPageUrl(actualUrl, expectedFilePath) {
  try {
    const parsed = new URL(actualUrl);
    if (parsed.protocol !== 'file:') return { ok: false, reason: `protocol ${parsed.protocol} is not file:` };
    const actualPath = path.resolve(fileURLToPath(parsed));
    const expectedPath = path.resolve(expectedFilePath);
    const ok = samePath(actualPath, expectedPath);
    return { ok, actualPath, expectedPath, reason: ok ? null : 'active file URL does not match pinned index.html' };
  } catch (e) { return { ok: false, reason: `URL/path parse failed: ${e.message}` }; }
}
function inspectHostDependency(hostPackageRoot, runnerDir, runnerFile) {
  check(hostPackageRoot && runnerDir && runnerFile, 'host dependency path, runner directory, and runner file must be explicit');
  const packageRoot = path.resolve(hostPackageRoot);
  const packageFile = path.join(packageRoot, 'package.json');
  check(fs.existsSync(packageFile), `host dependency package.json missing at ${packageFile}`);
  const packageJson = JSON.parse(fs.readFileSync(packageFile, 'utf8').replace(/^\uFEFF/, ''));
  const packageHash = sha256(packageFile);
  const realPackageRoot = fs.realpathSync(packageRoot);
  const entryCandidate = path.join(packageRoot, packageJson.main || 'index.js');
  check(fs.existsSync(entryCandidate), `host package entry missing at ${entryCandidate}`);
  const resolvedEntry = fs.realpathSync(entryCandidate);
  const runnerSource = fs.readFileSync(runnerFile, 'utf8');
  const versionMatch = /const PW_VERSION\s*=\s*'([^']+)'/.exec(runnerSource);
  check(versionMatch, 'runner dependency version declaration not found');
  const declaredRequirePath = runnerSource.includes(REQUIRED_RUNNER_REQUIRE);
  const runnerExpectedRoot = path.resolve(runnerDir, 'node_modules', 'playwright-core');
  const runnerExpectedExists = fs.existsSync(runnerExpectedRoot);
  const runnerActualResolved = runnerExpectedExists ? fs.realpathSync(runnerExpectedRoot) : null;
  const report = {
    hostPackage: { version: packageJson.version, packageJsonBytes: fs.statSync(packageFile).size, packageJsonSha256: packageHash, expectedVersion: EXPECTED_VERSION, expectedPackageJsonSha256: EXPECTED_PACKAGE_SHA256, realPackageRoot, resolvedEntry },
    runner: { declaredVersion: versionMatch[1], versionMatchesHostPin: versionMatches(packageJson.version) && versionMatches(versionMatch[1]), declaredRequirePath, expectedRequireRoot: runnerExpectedRoot, expectedRequirePathExists: runnerExpectedExists, runnerActualResolvedRoot: runnerActualResolved },
  };
  report.hostPackage.pinMatches = versionMatches(packageJson.version) && packageHash === EXPECTED_PACKAGE_SHA256;
  report.runner.pathMatchesHostPackage = runnerExpectedExists && samePath(runnerActualResolved, realPackageRoot);
  report.readyBeforeAttach = report.hostPackage.pinMatches && report.runner.versionMatchesHostPin && declaredRequirePath && report.runner.pathMatchesHostPackage;
  report.status = report.readyBeforeAttach ? 'READY_BEFORE_ATTACH' : 'BLOCK_BEFORE_ATTACH';
  return report;
}
function contractCheck() {
  const changedVersion = versionMatches('1.56.2');
  const wrongUrl = verifyPageUrl('file:///C:/pinned-build-other/index.html', 'C:/pinned-build/index.html');
  check(!changedVersion, 'changed-version negative did not block');
  check(!wrongUrl.ok, 'nonmatching URL negative did not block');
  const source = fs.readFileSync(__filename, 'utf8');
  const attachToken = 'connectOver' + 'CDP(';
  const launchToken = 'chromium.' + 'launch(';
  check(!source.includes(attachToken), 'preflight must not attach to CDP');
  check(!source.includes(launchToken), 'preflight must not launch Chrome');
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', changedVersion: { actual: '1.56.2', expected: EXPECTED_VERSION, blocks: !changedVersion }, wrongUrl: { ok: wrongUrl.ok, reason: wrongUrl.reason }, attachAttempts: 0 }, null, 2) + '\n');
}
function inspect() {
  const hostPackageRoot = process.env.G30_HOST_PW_DIR;
  const runnerDir = process.env.G30_RUNNER_DIR;
  const runnerFile = process.env.G30_RUNNER_FILE || (runnerDir && path.join(runnerDir, 'runner.cjs'));
  let report;
  try { report = inspectHostDependency(hostPackageRoot, runnerDir, runnerFile); }
  catch (e) { report = { taskKey: TASK_KEY, status: 'BLOCK_BEFORE_ATTACH', error: String(e.message || e), attachAttempts: 0 }; }
  report.taskKey = TASK_KEY;
  report.attachAttempts = 0;
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  if (report.status !== 'READY_BEFORE_ATTACH') process.exitCode = 2;
}

if (process.argv[2] === '--contract-check') contractCheck();
else if (process.argv[2] === '--inspect') inspect();
else {
  process.stderr.write('usage: node preflight.cjs --contract-check | --inspect\n');
  process.exitCode = 2;
}

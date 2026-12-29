'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');

const TASK_KEY = 'C22/MIG15/TASK02/G32/OP/FIXTURE-HOST/01';
const ROOT = path.resolve(__dirname, '..', '..');
const REPORT = path.join(__dirname, 'report.json');
const PLAYWRIGHT = path.join(ROOT, 'scratch', 'G30-host-pw1561', 'node_modules', 'playwright-core');
const FIXTURE_ID = 'g32-fixture-host-isolated-01';
const LOCK_ATTESTATION = 'wsl-flock:/workspace/scratch/c22-heavy.lock';

function normalized(p) { return path.resolve(p).replace(/[\\/]+$/, '').toLowerCase(); }
function parsePortFile(file) {
  const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/);
  const port = Number(lines[0]);
  if (!Number.isInteger(port) || port < 1 || port > 65535 || port === 9222) throw new Error('BLOCK: invalid or forbidden DevTools port file');
  if (!lines[1] || !/^\/devtools\/browser\/[a-f0-9-]+$/i.test(lines[1])) throw new Error('BLOCK: missing DevTools browser identity');
  return { port, browserPath: lines[1] };
}
function expectedChromeArgs(executable, profile) {
  return [
    '--headless=new', '--mute-audio', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0',
    `--user-data-dir=${profile}`, 'about:blank',
  ];
}
function assertOwnedBrowser({ commandLine, executable, profile, port }) {
  if (!Array.isArray(commandLine)) throw new Error('BLOCK: Chrome command line unavailable');
  if (normalized(commandLine[0]) !== normalized(executable)) throw new Error('BLOCK: refusing foreign Chrome executable');
  const profileArgs = commandLine.filter(a => a.toLowerCase().startsWith('--user-data-dir='));
  if (profileArgs.length !== 1 || normalized(profileArgs[0].slice('--user-data-dir='.length)) !== normalized(profile)) throw new Error('BLOCK: refusing foreign Chrome profile');
  const bindArgs = commandLine.filter(a => a.toLowerCase().startsWith('--remote-debugging-address='));
  if (bindArgs.length !== 1 || bindArgs[0] !== '--remote-debugging-address=127.0.0.1') throw new Error('BLOCK: refusing non-loopback Chrome');
  const portArgs = commandLine.filter(a => a.toLowerCase().startsWith('--remote-debugging-port='));
  if (portArgs.length !== 1 || portArgs[0] !== '--remote-debugging-port=0') throw new Error('BLOCK: Chrome was not started with one dynamic port');
  if (!commandLine.includes('--headless=new') || !commandLine.includes('--mute-audio')) throw new Error('BLOCK: Chrome is missing headless mute configuration');
  if (!Number.isInteger(port) || port < 1 || port > 65535 || port === 9222) throw new Error('BLOCK: invalid or forbidden DevTools port');
  return true;
}
function waitChild(child, timeoutMs) {
  if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve(true);
  return new Promise(resolve => {
    let finished = false;
    const done = value => { if (!finished) { finished = true; clearTimeout(timer); child.removeListener('exit', onExit); resolve(value); } };
    const onExit = () => done(true);
    const timer = setTimeout(() => done(false), timeoutMs);
    child.once('exit', onExit);
  });
}
async function shutdownOwnedBrowser(browser, child, opts = {}) {
  const wait = opts.waitChild || waitChild;
  const kill = opts.kill || (signal => child.kill(signal));
  if (browser && typeof browser.close === 'function') await browser.close();
  if (await wait(child, opts.graceMs ?? 5000)) return { browserClose: true, childExited: true, forced: false };
  kill('SIGTERM');
  if (await wait(child, opts.terminateMs ?? 2000)) return { browserClose: true, childExited: true, forced: true, signal: 'SIGTERM' };
  kill('SIGKILL');
  if (!(await wait(child, opts.killMs ?? 2000))) throw new Error('BLOCK: owned Chrome process did not exit after shutdown');
  return { browserClose: true, childExited: true, forced: true, signal: 'SIGKILL' };
}
function findChrome() {
  if (process.env.C22_CHROME_EXE) return path.resolve(process.env.C22_CHROME_EXE);
  const candidates = [
    process.env.ProgramFiles && path.join(process.env.ProgramFiles, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    process.env['ProgramFiles(x86)'] && path.join(process.env['ProgramFiles(x86)'], 'Google', 'Chrome', 'Application', 'chrome.exe'),
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe'),
  ].filter(Boolean);
  const found = candidates.find(file => fs.existsSync(file));
  if (!found) throw new Error('BLOCK: set C22_CHROME_EXE to the host Chrome executable');
  return found;
}
async function waitForDevTools(child, profile, timeoutMs = 15000) {
  const file = path.join(profile, 'DevToolsActivePort');
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) throw new Error('BLOCK: owned Chrome exited before DevTools became ready');
    if (fs.existsSync(file)) return parsePortFile(file);
    await delay(50);
  }
  throw new Error('BLOCK: timed out waiting for Chrome dynamic DevTools port');
}
function writeReport(report) {
  fs.writeFileSync(REPORT, JSON.stringify(report, null, 2) + '\n', { encoding: 'utf8', flag: 'w' });
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
}
function runContractChecks() {
  const checks = [];
  const profile = path.join(os.tmpdir(), 'g32-contract-owned-profile');
  const executable = path.join(os.tmpdir(), 'chrome.exe');
  const valid = [executable, '--headless=new', '--mute-audio', '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}`];
  assert.equal(assertOwnedBrowser({ commandLine: valid, executable, profile, port: 43217 }), true);
  checks.push({ case: 'owned-dynamic-loopback-headless-mute-accepted', status: 'PASS' });
  for (const [label, args, port] of [
    ['foreign-profile', [executable, '--headless=new', '--mute-audio', '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}-foreign`], 43217],
    ['foreign-executable', [executable + '.foreign', '--headless=new', '--mute-audio', '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}`], 43217],
    ['non-loopback', [executable, '--headless=new', '--mute-audio', '--remote-debugging-address=0.0.0.0', '--remote-debugging-port=0', `--user-data-dir=${profile}`], 43217],
    ['duplicate-debugging-port-flag', [...valid, '--remote-debugging-port=9222'], 43217],
    ['fixed-port-9222', valid, 9222],
  ]) {
    assert.throws(() => assertOwnedBrowser({ commandLine: args, executable, profile, port }), /BLOCK:/);
    checks.push({ case: label, status: 'PASS_REFUSED' });
  }
  assert.deepEqual(parsePortFileFromText('43217\n/devtools/browser/01234567-abcd-ef01-2345-6789abcdef01\n'), { port: 43217, browserPath: '/devtools/browser/01234567-abcd-ef01-2345-6789abcdef01' });
  assert.throws(() => parsePortFileFromText('9222\n/devtools/browser/01234567-abcd-ef01-2345-6789abcdef01\n'), /BLOCK:/);
  checks.push({ case: 'dynamic-port-file-parse-and-9222-rejection', status: 'PASS' });
  const signals = [];
  const shutdown = shutdownOwnedBrowser({ close: async () => {} }, {}, {
    waitChild: async () => true,
    kill: signal => signals.push(signal),
    graceMs: 1,
  });
  return shutdown.then(result => {
    assert.equal(result.childExited, true); assert.equal(result.forced, false); assert.deepEqual(signals, []);
    checks.push({ case: 'offline-shutdown-closes-owned-browser-without-force-kill', status: 'PASS' });
    return checks;
  });
}
function parsePortFileFromText(text) {
  const lines = text.trim().split(/\r?\n/);
  const port = Number(lines[0]);
  if (!Number.isInteger(port) || port < 1 || port > 65535 || port === 9222) throw new Error('BLOCK: invalid or forbidden dynamic DevTools port');
  if (!lines[1] || !/^\/devtools\/browser\/[a-f0-9-]+$/i.test(lines[1])) throw new Error('BLOCK: missing DevTools browser identity');
  return { port, browserPath: lines[1] };
}
async function contractCheck() {
  const startedUtc = new Date().toISOString();
  const checks = await runContractChecks();
  const report = {
    taskKey: TASK_KEY, mode: 'offline-contract-only', status: 'PASS_OFFLINE', startedUtc, endedUtc: new Date().toISOString(),
    hostExecution: 'NOT_RUN_HOST_ONLY', browserLaunched: false, productPageTouched: false, productStateChanged: false,
    commands: {
      offline: ['node --check scratch/G32-TASK02-OP-FIXTURE-HOST-01/launcher.cjs', 'node scratch/G32-TASK02-OP-FIXTURE-HOST-01/launcher.cjs --contract-check'],
      hostOnly: "wsl.exe -d Ubuntu --exec flock -n /workspace/scratch/c22-heavy.lock powershell.exe -NoProfile -NonInteractive -Command \"$env:C22_HOST_FLOCK_HELD='1'; $env:C22_HOST_FLOCK_ATTESTATION='wsl-flock:/workspace/scratch/c22-heavy.lock'; node .\\scratch\\G32-TASK02-OP-FIXTURE-HOST-01\\launcher.cjs --host-run\"",
    },
    launcherDesign: { browser: 'child spawned by this launcher', loopback: '127.0.0.1 only', remoteDebuggingPort: '0 (Chrome allocates a free port; read DevToolsActivePort)', forbiddenFixedPort: 9222, headless: true, muteAudio: true, freshProfile: true },
    offlineChecks: checks,
    limitations: ['Offline checks use mocked lifecycle and command-line inputs; they do not prove host Chrome startup, CDP attachment, or flock ownership.'],
  };
  writeReport(report);
}
async function hostRun() {
  const report = { taskKey: TASK_KEY, mode: 'host-isolated-fixture', status: 'BLOCK', startedUtc: new Date().toISOString(), browserLaunched: false, productPageTouched: false, productStateChanged: false, hostFlock: null, hostChrome: null, fixture: null, shutdown: null, reason: null };
  let child; let browser; let profile; let tempRoot;
  try {
    if (process.env.C22_HOST_FLOCK_HELD !== '1' || process.env.C22_HOST_FLOCK_ATTESTATION !== LOCK_ATTESTATION) throw new Error('BLOCK: run only under the documented host flock wrapper');
    report.hostFlock = { attestation: LOCK_ATTESTATION, lockPath: '/workspace/scratch/c22-heavy.lock', wrapper: 'wsl.exe -d Ubuntu --exec flock -n' };
    if (!fs.existsSync(PLAYWRIGHT)) throw new Error('BLOCK: pinned host Playwright Core package is unavailable');
    const executable = findChrome();
    tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'C22-G32-FIXTURE-HOST-01-'));
    profile = path.join(tempRoot, 'chrome-profile'); fs.mkdirSync(profile);
    const args = expectedChromeArgs(executable, profile);
    child = spawn(executable, args, { stdio: 'ignore', windowsHide: true });
    report.browserLaunched = true;
    child.once('error', error => { report.reason = `BLOCK: Chrome spawn error: ${error.message}`; });
    const active = await waitForDevTools(child, profile);
    const endpoint = `http://127.0.0.1:${active.port}`;
    if (active.port === 9222) throw new Error('BLOCK: Chrome selected forbidden fixed port 9222');
    const pw = require(PLAYWRIGHT);
    browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
    const session = await browser.newBrowserCDPSession();
    const observed = (await session.send('Browser.getBrowserCommandLine')).arguments;
    assertOwnedBrowser({ commandLine: observed, executable, profile, port: active.port });
    const contexts = browser.contexts();
    if (contexts.length !== 1) throw new Error(`BLOCK: expected one isolated context, got ${contexts.length}`);
    const initialPages = contexts[0].pages().map(page => page.url());
    if (initialPages.length !== 1 || initialPages[0] !== 'about:blank') throw new Error('BLOCK: initial browser page inventory was not a single blank page');
    report.browserLaunched = true;
    report.hostChrome = { executable, profile, endpoint, remoteDebuggingPort: active.port, commandLine: observed, initialPages, version: browser.version(), headless: true, muteAudio: true };
    const page = await contexts[0].newPage();
    await page.setContent(`<!doctype html><meta charset="utf-8"><main data-fixture-id="${FIXTURE_ID}">isolated fixture</main>`, { waitUntil: 'domcontentloaded' });
    const actual = await page.locator('main').getAttribute('data-fixture-id');
    if (actual !== FIXTURE_ID || (await page.locator('main').innerText()) !== 'isolated fixture') throw new Error('BLOCK: isolated fixture DOM assertion failed');
    report.fixture = { id: FIXTURE_ID, url: page.url(), status: 'PASS_ISOLATED_DOM', productOrigin: false };
    await page.close();
    report.status = 'PASS_HOST_ISOLATED_FIXTURE';
  } catch (error) { report.reason = String(error && error.message || error); }
  finally {
    try { if (browser || child) report.shutdown = child ? await shutdownOwnedBrowser(browser, child) : { browserClose: false, childExited: true, forced: false }; }
    catch (error) { report.status = 'BLOCK_SHUTDOWN'; report.reason = `${report.reason ? report.reason + '; ' : ''}${error.message}`; }
    if (tempRoot) { try { fs.rmSync(tempRoot, { recursive: true, force: true }); report.profileRemoved = true; } catch (error) { report.profileRemoved = false; report.cleanupError = error.message; } }
    report.endedUtc = new Date().toISOString();
  }
  writeReport(report);
  process.exitCode = report.status === 'PASS_HOST_ISOLATED_FIXTURE' ? 0 : 2;
}

module.exports = { assertOwnedBrowser, expectedChromeArgs, parsePortFile, shutdownOwnedBrowser, runContractChecks };
if (require.main === module) {
  if (process.argv.includes('--contract-check')) contractCheck().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 2; });
  else if (process.argv.includes('--host-run')) hostRun().catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 2; });
  else { process.stderr.write('Usage: node scratch/G32-TASK02-OP-FIXTURE-HOST-01/launcher.cjs --contract-check | --host-run\n'); process.exitCode = 2; }
}

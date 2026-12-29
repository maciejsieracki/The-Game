'use strict';

// Host-only, read-only IndexedDB entry for the pinned local CFBE build.
// This process creates and owns its Chrome profile. It never adopts a supplied profile.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const readline = require('node:readline/promises');

const TASK_KEY = 'C22/MIG15/TASK01-03/INT15/OP/UI-IDB-LAUNCHER/01';
const BUILD_DIR = path.join(__dirname, 'build');
const UI_PREPARE_PATH = path.join(__dirname, 'ui-prepare.cjs');
const UI_PREPARE_SHA256 = 'b5b6f9bf04bb487a3f9e36a6a0a3f361c3ff1e6b98810089472f7e17847ecf9a';
const PLAYWRIGHT_VERSION = '1.56.1';
const BUILD_PINS = Object.freeze([
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
]);

function sha256(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }
function block(message) { throw new Error(`BLOCK: ${message}`); }

function verifyPinnedInputs(buildDir = BUILD_DIR, uiPreparePath = UI_PREPARE_PATH) {
  const uiBytes = fs.readFileSync(uiPreparePath);
  const uiSha = sha256(uiBytes);
  if (uiSha !== UI_PREPARE_SHA256) block('copied UI/IDB helper pin mismatch');
  const buildFiles = BUILD_PINS.map(pin => {
    const file = path.join(buildDir, pin.name);
    const bytes = fs.readFileSync(file);
    const actual = { name: pin.name, bytes: bytes.length, sha256: sha256(bytes) };
    if (actual.bytes !== pin.bytes || actual.sha256 !== pin.sha256) block(`pinned build mismatch for ${pin.name}`);
    return actual;
  });
  return { uiPrepare: { bytes: uiBytes.length, sha256: uiSha }, buildFiles };
}

function allocateFreshProfile({ runDir, profileDir, foreignProfileDir = null }) {
  if (foreignProfileDir) block('foreign/external Chrome profile is forbidden');
  const resolvedRunDir = path.resolve(runDir);
  const expectedProfileDir = path.join(resolvedRunDir, 'chrome-profile');
  if (path.resolve(profileDir) !== expectedProfileDir) block('profile path must be the fresh profile under this attempt');
  const runStat = fs.lstatSync(resolvedRunDir);
  if (!runStat.isDirectory() || runStat.isSymbolicLink()) block('attempt directory must be a real directory');
  if (fs.existsSync(expectedProfileDir)) block('profile path already exists; refusing reuse or cleanup');
  fs.mkdirSync(expectedProfileDir, { recursive: false });
  return expectedProfileDir;
}

async function openIsolatedBrowser({ runDir, profileDir, foreignProfileDir = null, launchPersistentContext }) {
  if (typeof launchPersistentContext !== 'function') block('supported persistent-context launcher unavailable');
  const freshProfile = allocateFreshProfile({ runDir, profileDir, foreignProfileDir });
  const context = await launchPersistentContext(freshProfile, {
    channel: 'chrome', headless: false, chromiumSandbox: true,
    args: ['--disable-background-networking', '--no-first-run'],
    viewport: { width: 1440, height: 900 },
  });
  return { context, freshProfile };
}

function makeRunDir(base = path.join(__dirname, 'runs')) {
  fs.mkdirSync(base, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:.]/g, '');
  return fs.mkdtempSync(path.join(base, `${stamp}-`));
}

function parseArgs(argv) {
  if (argv.length !== 3 || argv[0] !== '--host-run' || argv[1] !== '--slot' || !/^[A-Za-z0-9._:-]{1,160}$/.test(argv[2])) {
    block('usage: node launcher.cjs --host-run --slot <owner-observed-save-slot-id>');
  }
  return { slotId: argv[2] };
}

function servePinnedBuild(buildDir) {
  const allowed = new Set(BUILD_PINS.map(pin => pin.name));
  const server = http.createServer((req, res) => {
    const expectedHost = `127.0.0.1:${server.address()?.port}`;
    if (req.method !== 'GET' || req.headers.host !== expectedHost) { res.writeHead(403).end(); return; }
    let url;
    try { url = new URL(req.url, 'http://127.0.0.1'); } catch { res.writeHead(400).end(); return; }
    if (url.pathname === '/favicon.ico') { res.writeHead(204).end(); return; }
    const name = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    if (!allowed.has(name)) { res.writeHead(404).end(); return; }
    res.writeHead(200, {
      'Content-Type': name.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/javascript',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    fs.createReadStream(path.join(buildDir, name)).pipe(res);
  });
  return server;
}

async function hostRun({ slotId, deps = {} }) {
  const platform = deps.platform || process.platform;
  const flockHeld = deps.flockHeld ?? (process.env.CFBE_HOST_FLOCK_HELD === '1');
  const foreignProfileDir = deps.foreignProfileDir ?? process.env.CFBE_PROFILE_DIR ?? null;
  const buildDir = deps.buildDir || BUILD_DIR;
  const uiPreparePath = deps.uiPreparePath || UI_PREPARE_PATH;
  if (platform !== 'linux') block('host run is permitted only on the approved Linux/WSL Chrome host');
  if (!flockHeld) block('acquire /workspace/scratch/c22-heavy.lock and set CFBE_HOST_FLOCK_HELD=1');
  if (!process.stdin.isTTY && !deps.allowNonInteractive) block('interactive visible UI confirmation is required before IDB read');
  if (typeof slotId !== 'string' || !/^[A-Za-z0-9._:-]{1,160}$/.test(slotId)) block('provide the owner-observed save slot ID; no slot is guessed');
  const pins = verifyPinnedInputs(buildDir, uiPreparePath);
  const ui = require(uiPreparePath);
  const playwrightPath = deps.playwrightPath || path.resolve(__dirname, '..', 'gpu-check', 'node_modules', 'playwright-core');
  const playwrightPackage = require(path.join(playwrightPath, 'package.json'));
  if (playwrightPackage.version !== PLAYWRIGHT_VERSION) block(`playwright-core pin mismatch: ${playwrightPackage.version}`);
  const { chromium } = require(playwrightPath);
  const runDir = (deps.makeRunDir || makeRunDir)();
  const profileDir = path.join(runDir, 'chrome-profile');
  const server = servePinnedBuild(buildDir);
  let context;
  let report = { taskKey: TASK_KEY, status: 'BLOCK', slotId, startedUtc: new Date().toISOString(), pins, runDir, profileDir, tests: 'host runtime not yet completed' };
  const save = () => fs.writeFileSync(path.join(runDir, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  try {
    await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
    const opened = await openIsolatedBrowser({
      runDir, profileDir, foreignProfileDir,
      launchPersistentContext: (dir, options) => chromium.launchPersistentContext(dir, options),
    });
    context = opened.context;
    const page = context.pages()[0] || await context.newPage();
    const localOrigin = `http://127.0.0.1:${server.address().port}`;
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
      if (url.origin === localOrigin) return route.continue();
      return route.abort('blockedbyclient');
    });
    await page.goto(`${localOrigin}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    if (new URL(page.url()).origin !== localOrigin) block('active page left the pinned local origin');
    const livePins = await ui.verifyBuildOnPage(page);
    process.stdout.write('Visible local pinned build opened in a newly allocated Chrome profile. Load the owner-approved save using the normal game UI, then press Enter here to perform the read-only IDB lookup.\n');
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try { await rl.question('Press Enter after the requested save is loaded: '); } finally { rl.close(); }
    if (new URL(page.url()).origin !== localOrigin) block('active page left the pinned local origin before readback');
    const saveReadback = await ui.readIndexedDbSave(page, slotId);
    report = {
      taskKey: TASK_KEY, status: 'READ_ONLY_IDB_READ', slotId,
      startedUtc: report.startedUtc, endedUtc: new Date().toISOString(),
      runDir, freshProfileDir: opened.freshProfile, buildFiles: livePins,
      saveBytes: saveReadback.bytes, saveSha256: saveReadback.sha256,
      operation: 'IndexedDB databases()/open existing database/readonly kv get; no save or fixture action by launcher',
    };
    save();
    process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, status: report.status, runDir, saveBytes: report.saveBytes, saveSha256: report.saveSha256 }) + '\n');
    return report;
  } catch (error) {
    report.endedUtc = new Date().toISOString();
    report.failure = error.message || String(error);
    save();
    process.stderr.write(`${report.failure}\n`);
    throw error;
  } finally {
    if (context) await context.close();
    if (server.listening) await new Promise(resolve => server.close(resolve));
  }
}

if (require.main === module) {
  try {
    const { slotId } = parseArgs(process.argv.slice(2));
    hostRun({ slotId }).catch(() => { process.exitCode = 2; });
  } catch (error) {
    process.stderr.write(`${error.message || error}\n`);
    process.exitCode = 2;
  }
}

module.exports = { BUILD_PINS, PLAYWRIGHT_VERSION, verifyPinnedInputs, allocateFreshProfile, openIsolatedBrowser, parseArgs, servePinnedBuild, hostRun };

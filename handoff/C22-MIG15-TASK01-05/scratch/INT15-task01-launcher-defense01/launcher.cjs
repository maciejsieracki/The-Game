'use strict';

// Fail-closed defense copy. No browser is launched unless an authentic
// same-process UI slot receipt is available; none is currently implemented.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const http = require('node:http');

const TASK_KEY = 'C22/MIG15/TASK01-03/INT15/OP/UI-IDB-LAUNCHER/DEFENSE-01';
const BUILD_DIR = path.join(__dirname, 'build-v12');
const MANIFEST_SHA256 = 'ab0cb1501e3a9c157a328a93a7e9f632f87f2309f78ce164f43af3aa1e9d399a';
const EXPECTED_NODE_EXE = 'C:\\Users\\Maciej Sieracki\\AppData\\Local\\hermes\\tools\\node-26.15.1-win32-x64\\node.exe';
const PINS = Object.freeze([
  { name: 'index.html', bytes: 21656445, sha256: 'ffcee3463a304f9797de72c38057c1cd6fcfa28d4b65d1760e449b6237f1df00' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
]);
const BAD_FLAGS = /^--(?:no-sandbox|disable-gpu(?:$|-)|disable-gpu-sandbox|ignore-gpu-blocklist|enable-unsafe-swiftshader|use-gl=swiftshader|use-angle=swiftshader)/i;
const receiptBrand = new WeakSet();

function block(message) { throw new Error(`BLOCK: ${message}`); }
function sha256(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }
function equalPath(a, b) { return path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase(); }

function verifyPins(buildDir = BUILD_DIR) {
  const manifestPath = path.join(buildDir, 'SHA256SUMS');
  const manifest = fs.readFileSync(manifestPath);
  if (sha256(manifest) !== MANIFEST_SHA256) block('v12 SHA256SUMS sidecar pin mismatch');
  const entries = new Map(manifest.toString('utf8').trim().split(/\r?\n/).map(line => {
    const match = /^([a-f0-9]{64})\s+(.+)$/.exec(line.trim());
    if (!match) block('v12 manifest row is malformed');
    return [match[2], match[1]];
  }));
  if (entries.size !== PINS.length || PINS.some(pin => entries.get(pin.name) !== pin.sha256)) block('v12 manifest does not describe exactly the four pinned assets');
  return PINS.map(pin => {
    const file = path.join(buildDir, pin.name);
    const stat = fs.statSync(file);
    if (!stat.isFile()) block(`v12 build input is not a file: ${pin.name}`);
    const bytes = fs.readFileSync(file);
    const actual = { name: pin.name, bytes: stat.size, sha256: sha256(bytes) };
    if (actual.bytes !== pin.bytes || actual.sha256 !== pin.sha256) block(`v12 build pin mismatch: ${pin.name}`);
    return actual;
  });
}

function validateLaunchOptions(options) {
  if (!options || options.headless !== true) block('Chrome must launch headless');
  if (options.chromiumSandbox !== true) block('Chrome sandbox must be enabled');
  if (!Array.isArray(options.args) || !options.args.includes('--mute-audio')) block('Chrome audio must be muted');
  const requiredDefaultRemovals = ['--disable-gpu', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-sandbox'];
  if (!Array.isArray(options.ignoreDefaultArgs) || requiredDefaultRemovals.some(flag => !options.ignoreDefaultArgs.includes(flag))) block('unsafe GPU defaults must be removed');
  if (options.args.some(flag => BAD_FLAGS.test(flag))) block('unsafe/software GPU flag requested');
  return true;
}

function validateObservedCommandLine(args) {
  if (!Array.isArray(args) || args.some(flag => typeof flag !== 'string')) block('actual Chrome command-line readback unavailable');
  if (!args.some(flag => /^--headless(?:=|$)/.test(flag))) block('actual Chrome command line is visible/non-headless');
  if (!args.includes('--mute-audio')) block('actual Chrome command line is not muted');
  if (args.some(flag => BAD_FLAGS.test(flag))) block('actual Chrome command line disables security/GPU sandbox or requests software rendering');
  return true;
}

function validateGpuInfo(info) {
  const aux = info?.gpu?.auxAttributes;
  if (!aux || aux.sandboxed !== true) block('actual GPU sandbox status not proved');
  const renderer = aux.glRenderer;
  if (typeof renderer !== 'string' || !renderer.trim() || /swiftshader|llvmpipe|software/i.test(renderer)) block('actual hardware GPU renderer not proved');
  return { renderer, sandboxed: true };
}

async function verifyActualChromeBeforeNavigation(context) {
  const browser = context?.browser?.();
  if (!browser || typeof browser.newBrowserCDPSession !== 'function') block('browser-target CDP command-line/GPU observer unavailable');
  const cdp = await browser.newBrowserCDPSession();
  try {
    const command = await cdp.send('Browser.getBrowserCommandLine');
    validateObservedCommandLine(command?.arguments);
    const system = await cdp.send('SystemInfo.getInfo');
    return { flags: command.arguments, gpu: validateGpuInfo(system) };
  } finally { await cdp.detach(); }
}

function rejectForeignProfile(env = process.env) {
  if (env.CFBE_PROFILE_DIR || env.CHROME_USER_DATA_DIR || env.CHROME_PROFILE_PATH) block('foreign/external Chrome profile is forbidden');
  return true;
}

function assertNonInteractive(isTTY = process.stdin.isTTY) {
  if (isTTY === true) block('interactive terminal is forbidden');
  return true;
}

function assertWindowsInvocation({ platform = process.platform, execPath = process.execPath, argv = process.argv, scriptPath = __filename } = {}) {
  if (platform !== 'win32') block('host must use the supplied Windows node.exe under the WSL flock wrapper');
  if (!equalPath(execPath, EXPECTED_NODE_EXE)) block('actual Node executable path does not match the approved Windows node.exe');
  if (argv.length !== 3 || !equalPath(argv[1], scriptPath) || argv[2] !== '--host-run') block('actual Node command line differs from the exact noninteractive launcher command');
  return true;
}

function assertSupervisedSlotReceipt(receipt) {
  if (!receipt || typeof receipt !== 'object' || !receiptBrand.has(receipt)) {
    block('no authentic supervised slot receipt from a normal UI save in this run');
  }
  if (typeof receipt.slotId !== 'string' || !receipt.slotId) block('supervised slot ID missing');
  return receipt.slotId;
}

// Receipts are intentionally not constructible from CLI, env, JSON, or tests.
// A future approved UI observer must mint one after observing exactly one new
// slot from the normal UI save action in the isolated empty profile.

function makeLaunchOptions() {
  return {
    channel: 'chrome', headless: true, chromiumSandbox: true,
    args: ['--mute-audio', '--enable-automation'],
    ignoreDefaultArgs: ['--disable-gpu', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-sandbox'],
    viewport: { width: 1440, height: 900 },
  };
}

function createOneTimeAttempt(root = path.join(__dirname, 'runs')) {
  fs.mkdirSync(root, { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:.]/g, '');
  const attempt = fs.mkdtempSync(path.join(root, `${stamp}-`));
  const profileDir = path.join(attempt, 'chrome-profile');
  if (fs.existsSync(profileDir)) block('one-time profile path unexpectedly exists');
  fs.mkdirSync(profileDir, { recursive: false });
  return { attempt, profileDir };
}

function isAllowedLoopbackRequest({ method, hostname, port, expectedPort }) {
  return method === 'GET' && hostname === '127.0.0.1' && String(port) === String(expectedPort);
}

function createLoopbackServer(buildDir = BUILD_DIR) {
  const allowed = new Set(PINS.map(x => x.name));
  let server;
  server = http.createServer((req, res) => {
    const port = server.address()?.port;
    if (req.method !== 'GET' || req.headers.host !== `127.0.0.1:${port}`) { res.writeHead(403).end(); return; }
    let pathname;
    try { pathname = new URL(req.url, 'http://127.0.0.1').pathname; } catch { res.writeHead(400).end(); return; }
    if (pathname === '/favicon.ico') { res.writeHead(204).end(); return; }
    const name = pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1));
    if (!allowed.has(name)) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': name.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/javascript', 'Cache-Control': 'no-store', 'Cross-Origin-Resource-Policy': 'same-origin' });
    fs.createReadStream(path.join(buildDir, name)).pipe(res);
  });
  return server;
}

function hostPreflight({ receipt, env = process.env, isTTY = process.stdin.isTTY, argv = process.argv, execPath = process.execPath, platform = process.platform } = {}) {
  assertWindowsInvocation({ platform, execPath, argv });
  assertNonInteractive(isTTY);
  rejectForeignProfile(env);
  const inputs = verifyPins();
  const slotId = assertSupervisedSlotReceipt(receipt);
  return { inputs, slotId };
}

async function hostRun() {
  // Deliberately fails before creating a profile, requiring Playwright, serving
  // assets, or launching Chrome until the authentic UI slot receipt exists.
  const preflight = hostPreflight();
  const options = makeLaunchOptions();
  validateLaunchOptions(options);
  const { chromium } = require('playwright-core');
  const { attempt, profileDir } = createOneTimeAttempt();
  const server = createLoopbackServer();
  let context;
  try {
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    context = await chromium.launchPersistentContext(profileDir, options);
    const browserProof = await verifyActualChromeBeforeNavigation(context);
    const port = server.address().port;
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.protocol === 'data:' || url.protocol === 'blob:') return route.continue();
      if (isAllowedLoopbackRequest({ method: route.request().method(), hostname: url.hostname, port: url.port, expectedPort: port })) return route.continue();
      return route.abort('blockedbyclient');
    });
    const page = context.pages()[0] || await context.newPage();
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    return { taskKey: TASK_KEY, slotId: preflight.slotId, attempt, inputs: preflight.inputs, browserProof };
  } finally {
    if (context) await context.close();
    if (server.listening) await new Promise(resolve => server.close(resolve));
  }
}

if (require.main === module) {
  try {
    if (process.argv.length !== 3 || process.argv[2] !== '--host-run') block('usage: launcher.cjs --host-run');
    hostRun().catch(error => { process.stderr.write(`${error.message || error}\n`); process.exitCode = 2; });
  } catch (error) {
    process.stderr.write(`${error.message || error}\n`);
    process.exitCode = 2;
  }
}

module.exports = {
  PINS, BAD_FLAGS, verifyPins, validateLaunchOptions, validateObservedCommandLine,
  validateGpuInfo, verifyActualChromeBeforeNavigation, rejectForeignProfile,
  assertNonInteractive, assertWindowsInvocation, assertSupervisedSlotReceipt,
  makeLaunchOptions, createOneTimeAttempt, isAllowedLoopbackRequest, hostPreflight,
};

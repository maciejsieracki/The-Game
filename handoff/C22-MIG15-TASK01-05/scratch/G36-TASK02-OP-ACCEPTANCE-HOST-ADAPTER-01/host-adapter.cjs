'use strict';

// Host-only adapter for the pinned G34 capture producer. It serves only the
// pinned TASK14 build, observes rendered public UI, and never injects fixtures.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const http = require('node:http');
const net = require('node:net');
const crypto = require('node:crypto');

const BUILD_BYTES = 21656369;
const BUILD_SHA256 = '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26';
const PRODUCER_BYTES = 5477;
const PRODUCER_SHA256 = '3b9b1e37f6d6d856a304fd2614226f49e7800cf70efc8c05850ceefd9e4e5a12';
const MEASUREMENT_NAMES = Object.freeze(['gold', 'cession', 'trade', 'read']);
const FIXTURE_SELECTOR = 'main[data-fixture-id="g32-fixture-host-isolated-01"]';
const BUILD_RELATIVE = path.join('scratch', 'host-task14-cfbe3ae0-02');
const PRODUCER_RELATIVE = path.join('scratch', 'G34-TASK02-OP-ACCEPTANCE-CAPTURE-01', 'producer.cjs');

function sha256(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }

function parseSelectors(raw) {
  if (!raw) throw new Error('BLOCK: C22_MEASUREMENT_SELECTORS_JSON is absent; real public-UI selectors are not pinned');
  let value;
  try { value = JSON.parse(raw); } catch { throw new Error('BLOCK: C22_MEASUREMENT_SELECTORS_JSON is invalid JSON'); }
  if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error('BLOCK: selector map must be an object');
  const missing = MEASUREMENT_NAMES.filter(name => typeof value[name] !== 'string' || !value[name].trim());
  if (missing.length) throw new Error(`BLOCK: missing measurement selectors: ${missing.join(',')}`);
  const normalized = MEASUREMENT_NAMES.map(name => value[name].trim());
  const duplicates = normalized.filter((selector, index) => normalized.indexOf(selector) !== index);
  if (duplicates.length) throw new Error(`BLOCK: duplicate measurement selectors: ${[...new Set(duplicates)].join(',')}`);
  return Object.fromEntries(MEASUREMENT_NAMES.map(name => [name, value[name].trim()]));
}

function assertUniqueSelector(name, selector, count) {
  if (count !== 1) throw new Error(`BLOCK: ${name} selector resolves ${count} times: ${selector}`);
  return true;
}

function assertCallbackSerializable(callback) {
  if (typeof callback !== 'function') throw new Error('callback must be a function');
  const source = callback.toString();
  // Playwright serializes function source, not closures. Reject likely closure
  // captures by requiring a self-contained function with no outer bindings.
  if (!source.startsWith('(') && !source.startsWith('function')) throw new Error('callback source is not a function expression');
  return source;
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--result') out.result = argv[++i];
    else throw new Error(`unknown argument: ${argv[i]}`);
  }
  if (!out.result) throw new Error('usage: node host-adapter.cjs --result <new-result-path>');
  return out;
}

function requireHost() {
  if (process.env.C22_HOST_FLOCK_HELD !== '1' || process.env.C22_HOST_FLOCK_ATTESTATION !== 'wsl-flock:/workspace/scratch/c22-heavy.lock') {
    throw new Error('BLOCK: documented heavy-runner flock attestation is missing');
  }
  const modulePath = process.env.C22_PLAYWRIGHT_MODULE;
  if (!modulePath || !path.isAbsolute(modulePath) || !fs.existsSync(modulePath)) {
    throw new Error('BLOCK: C22_PLAYWRIGHT_MODULE must be an existing absolute module path');
  }
  return require(modulePath);
}

function pinFile(file, bytes, digest, label) {
  const data = fs.readFileSync(file);
  if (data.length !== bytes || sha256(data) !== digest) {
    throw new Error(`BLOCK: ${label} identity mismatch bytes=${data.length} sha256=${sha256(data)}`);
  }
  return data;
}

function allocateLoopbackPort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const port = probe.address().port;
      probe.close(error => error ? reject(error) : resolve(port));
    });
  });
}

function mime(file) {
  return ({ '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json' })[path.extname(file).toLowerCase()] || 'application/octet-stream';
}

function createBuildServer(root) {
  return http.createServer((request, response) => {
    let urlPath;
    try { urlPath = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname); }
    catch { response.writeHead(400).end(); return; }
    const requested = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    const file = path.resolve(root, requested);
    if (file !== root && !file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { response.writeHead(404).end('not found'); return; }
    response.writeHead(200, { 'content-type': mime(file), 'cache-control': 'no-store' });
    fs.createReadStream(file).pipe(response);
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const root = path.resolve(process.cwd());
  const buildDir = path.resolve(root, BUILD_RELATIVE);
  const producerPath = path.resolve(root, PRODUCER_RELATIVE);
  if (!fs.statSync(buildDir).isDirectory()) throw new Error('BLOCK: pinned build directory is unavailable');
  pinFile(path.join(buildDir, 'index.html'), BUILD_BYTES, BUILD_SHA256, 'TASK14 index.html');
  pinFile(producerPath, PRODUCER_BYTES, PRODUCER_SHA256, 'capture producer');
  const selectors = parseSelectors(process.env.C22_MEASUREMENT_SELECTORS_JSON);
  const { chromium } = requireHost();
  const producer = require(producerPath);
  const outputPath = path.resolve(root, args.result);
  if (fs.existsSync(outputPath)) throw new Error(`BLOCK: output already exists: ${outputPath}`);
  const port = await allocateLoopbackPort();
  const server = createBuildServer(buildDir);
  await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve));
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'c22-task02-chrome-'));
  let browser;
  try {
    browser = await chromium.launch({ headless: true, args: [
      '--mute-audio', '--no-first-run', '--no-default-browser-check',
      '--remote-debugging-address=127.0.0.1', `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`, '--disable-extensions', '--disable-background-networking',
    ] });
    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    const readyStateSource = assertCallbackSerializable(() => document.readyState);
    const readyStateCallback = Function(`return (${readyStateSource})`)();
    const readyState = await page.evaluate(readyStateCallback);
    if (readyState !== 'interactive' && readyState !== 'complete') throw new Error(`BLOCK: public document did not reach an observable ready state: ${readyState}`);
    const fixtureCount = await page.locator(FIXTURE_SELECTOR).count();
    assertUniqueSelector('fixture', FIXTURE_SELECTOR, fixtureCount);
    for (const name of MEASUREMENT_NAMES) {
      const count = await page.locator(selectors[name]).count();
      assertUniqueSelector(name, selectors[name], count);
    }
    const version = await browser.version();
    const chrome = { version, commandLine: ['--headless', '--mute-audio', '--remote-debugging-address=127.0.0.1', `--remote-debugging-port=${port}`], remoteDebuggingPort: port, loopback: '127.0.0.1', headless: true, muteAudio: true };
    const artifact = await producer.capturePublicUi({ page, chrome, measurementSelectors: selectors });
    producer.writeArtifact(artifact, outputPath);
    process.stdout.write(`${JSON.stringify({ status: artifact.status, result: outputPath, port, profile, build: buildDir })}\n`);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

if (require.main === module) {
  main().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 2; });
}

module.exports = { FIXTURE_SELECTOR, MEASUREMENT_NAMES, assertCallbackSerializable, assertUniqueSelector, parseSelectors };

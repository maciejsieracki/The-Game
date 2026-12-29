'use strict';
const http = require('node:http');
const path = require('node:path');
const entry = require('./entry.cjs');

const ALLOWED_BIND = '127.0.0.1';
function validateHostEnv(env = process.env) {
  if (env.C22_HOST_FLOCK_HELD !== '1') return { ok: false, reason: 'host flock must already be held by the host invocation' };
  if (!env.C22_DISPOSABLE_COPY_ID) return { ok: false, reason: 'disposable copy id is required' };
  if (env.C22_CDP_ENDPOINT) return { ok: false, reason: 'CDP endpoint is assigned by this isolated launcher' };
  return { ok: true };
}
function createPinnedServer(buildDir = process.env.C22_BUILD_DIR || entry.BUILD) {
  const pins = entry.verifyBuild(buildDir);
  const byName = new Map(pins.map(pin => [pin.name, pin]));
  const server = http.createServer((req, res) => {
    let pathname;
    try { pathname = new URL(req.url, 'http://127.0.0.1').pathname; }
    catch { res.writeHead(400).end('bad URL'); return; }
    const name = decodeURIComponent(pathname).replace(/^\//u, '');
    const pin = byName.get(name);
    if (req.method !== 'GET' || !pin || pathname !== `/${pin.name}`) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('not found');
      return;
    }
    const body = require('node:fs').readFileSync(path.join(buildDir, pin.name));
    res.writeHead(200, { 'content-length': body.length, 'cache-control': 'no-store', 'content-type': pin.name.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8' });
    res.end(body);
  });
  return { server, pins };
}
function listenLoopback(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, ALLOWED_BIND, () => {
      server.off('error', reject);
      const address = server.address();
      if (!address || address.address !== ALLOWED_BIND) {
        server.close(() => {});
        reject(new Error('loopback bind verification failed'));
        return;
      }
      resolve(address.port);
    });
  });
}
async function closeServer(server) {
  if (server?.listening) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}
async function runHost(env = process.env) {
  const preflight = validateHostEnv(env);
  if (!preflight.ok) return { taskKey: entry.KEY, status: 'BLOCK', phase: 'preflight', reason: preflight.reason, chromeLaunched: false, sendClicked: false };
  let browser, server;
  const { server: localServer, pins } = createPinnedServer(env.C22_BUILD_DIR || entry.BUILD);
  server = localServer;
  try {
    const port = await listenLoopback(server);
    const origin = `http://${ALLOWED_BIND}:${port}`;
    const playwrightPath = env.C22_PLAYWRIGHT_MODULE;
    if (!playwrightPath || !path.isAbsolute(playwrightPath)) throw new Error('C22_PLAYWRIGHT_MODULE must be an absolute playwright-core module path');
    const pw = require(require.resolve(playwrightPath));
    if (!pw || !pw.chromium || typeof pw.chromium.launch !== 'function') {
      throw new Error('playwright-core export contract missing chromium.launch');
    }
    browser = await pw.chromium.launch({
      channel: 'chrome', headless: true, chromiumSandbox: true,
      args: ['--mute-audio', '--enable-gpu'],
    });
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.route('**/*', route => route.request().url().startsWith(`${origin}/`) ? route.continue() : route.abort());
    await page.goto(`${origin}/index.html`, { waitUntil: 'load', timeout: 60000 });
    const report = await entry.hostRun({
      ...env,
      C22_PLAYWRIGHT_MODULE: playwrightPath,
    }, browser, { emit: false });
    return {
      taskKey: entry.KEY,
      launcher: 'isolated-local-chrome',
      server: { host: ALLOWED_BIND, port },
      buildPins: pins,
      chromeLaunched: Boolean(browser),
      ownedBrowserPassed: true,
      status: report?.status || 'BLOCK',
      firstUnavailableControl: report?.firstUnavailableControl || null,
      sendClicked: false,
      report,
    };
  } catch (error) {
    return { taskKey: entry.KEY, status: 'BLOCK', phase: 'isolated-launch', reason: String(error.message || error), chromeLaunched: Boolean(browser), sendClicked: false };
  } finally {
    if (browser) await browser.close().catch(() => {});
    await closeServer(server).catch(() => {});
  }
}
async function offlineCheck() {
  const assert = (condition, label) => { if (!condition) throw new Error(`OFFLINE_CHECK_FAILED:${label}`); };
  assert(typeof entry.hostRun === 'function', 'entry.hostRun export');
  assert(typeof entry.verifyBuild === 'function', 'entry.verifyBuild export');
  assert(typeof entry.firstUnavailable === 'function', 'entry.firstUnavailable export');
  assert(entry.firstUnavailable('x', 'button', 1, true, true) === null, 'available control');
  assert(entry.firstUnavailable('x', 'button', 0, false, true)?.reason === 'expected exactly one match', 'absent control');
  assert(entry.firstUnavailable('x', 'button', 2, true, true)?.reason === 'expected exactly one match', 'duplicate control');
  assert(entry.firstUnavailable('x', 'button', 1, false, true)?.reason === 'not visible', 'invisible control');
  assert(entry.firstUnavailable('x', 'button', 1, true, false)?.reason === 'disabled', 'disabled control');
  assert(!validateHostEnv({}).ok, 'missing flock rejected');
  assert(!validateHostEnv({ C22_HOST_FLOCK_HELD: '1' }).ok, 'missing disposable id rejected');
  assert(validateHostEnv({ C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'offline' }).ok, 'valid preflight');
  assert(!validateHostEnv({ C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'offline', C22_CDP_ENDPOINT: 'ws://127.0.0.1:1' }).ok, 'preassigned CDP endpoint rejected');
  const blockedRun = await runHost({});
  assert(blockedRun.status === 'BLOCK' && blockedRun.chromeLaunched === false, 'host-run preflight blocks before launch');
  const strictDouble = Object.freeze({ contexts: () => [{ pages: () => [{ locator: () => ({ count: async () => 0 }) }] }] });
  const entryReport = await entry.hostRun({ C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'offline-strict-double' }, strictDouble, { emit: false });
  assert(entryReport.status === 'BLOCK' && entryReport.firstUnavailableControl?.stage === 'main-menu-start', 'owned Browser strict double reaches first missing selector');
  assert(entryReport.sendClicked === false, 'strict-double diagnostic preserves no-send');
  const invalidBrowser = await entry.hostRun({ C22_HOST_FLOCK_HELD: '1', C22_DISPOSABLE_COPY_ID: 'offline-invalid-browser' }, {}, { emit: false });
  assert(invalidBrowser.reason === 'OWNED_PLAYWRIGHT_BROWSER_REQUIRED', 'invalid owned Browser rejected');
  const pins = entry.verifyBuild();
  const local = createPinnedServer();
  assert(local.server && typeof local.server.listen === 'function', 'real node HTTP server export');
  assert(local.pins.length === pins.length && local.pins.every((pin, i) => pin.sha256 === pins[i].sha256), 'server uses exact pinned inputs');
  assert(ALLOWED_BIND === '127.0.0.1', 'loopback bind is fixed');
  process.stdout.write(JSON.stringify({ result: 'PASS_OFFLINE', taskKey: entry.KEY, chromeLaunched: false, sendClicked: false, testedExports: ['entry.hostRun', 'entry.verifyBuild', 'entry.firstUnavailable', 'launcher.createPinnedServer', 'launcher.listenLoopback', 'launcher.validateHostEnv', 'launcher.runHost'], hostRequirement: 'launcher checks pw.chromium.launch on the authorized host before launching', strictDouble: 'Owned Browser shape with no endpoint method', firstMissingControl: entryReport.firstUnavailableControl, negativeCases: ['missing flock', 'missing disposable copy id', 'preassigned CDP endpoint', 'invalid owned Browser', 'absent control', 'duplicate control', 'invisible control', 'disabled control'], staticChecks: ['pinned HTTP server export', 'fixed loopback bind'], buildPins: pins }, null, 2) + '\n');
}
if (require.main === module) {
  if (process.argv[2] === '--offline-check') offlineCheck().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 2; });
  else if (process.argv[2] === '--host-run') runHost().then(report => { process.stdout.write(`${JSON.stringify(report, null, 2)}\n`); if (report.status !== 'PRE_SEND_READY') process.exitCode = 2; }).catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 2; });
  else { process.stderr.write('usage: node launcher.cjs --offline-check | --host-run\n'); process.exitCode = 2; }
}
module.exports = { ALLOWED_BIND, closeServer, createPinnedServer, listenLoopback, runHost, validateHostEnv };

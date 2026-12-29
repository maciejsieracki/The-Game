'use strict';

// Host-only response-retention adapter. The Network domain and its explicit
// body budgets are armed before the one original navigation. Bodies are read
// from CDP; this code never fetches a response URL a second time.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK01/G32/OP/CDP-BUFFER/01';
const BUILD_DIR_DEFAULT = path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02');
const PINS = [
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
];

// Largest pin is about 38.2 MiB; four sum to about 91.6 MiB. Keep a 64 MiB
// per-resource budget and 128 MiB aggregate budget so each original response
// remains available through Network.getResponseBody with headroom.
const NETWORK_BUFFER = Object.freeze({
  maxTotalBufferSize: 128 * 1024 * 1024,
  maxResourceBufferSize: 64 * 1024 * 1024,
});

function digest(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }

function verifyInputs(buildDir, pins = PINS) {
  const files = new Map();
  const records = [];
  for (const pin of pins) {
    const bytes = fs.readFileSync(path.join(buildDir, pin.name));
    const sha256 = digest(bytes);
    if (bytes.length !== pin.bytes || sha256 !== pin.sha256) throw new Error(`BLOCK: local build pin mismatch for ${pin.name}`);
    files.set(`/${pin.name}`, bytes);
    records.push({ name: pin.name, bytes: bytes.length, sha256 });
  }
  return { files, records };
}

function createPinnedServer(files) {
  return http.createServer((request, response) => {
    let pathname;
    try { pathname = new URL(request.url, 'http://127.0.0.1').pathname; }
    catch { response.writeHead(400).end(); return; }
    const bytes = files.get(pathname);
    if (!bytes) { response.writeHead(404, { 'Cache-Control': 'no-store' }).end(); return; }
    response.writeHead(200, {
      'Content-Type': pathname.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/javascript',
      'Content-Length': bytes.length,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(bytes);
  });
}

function listenLoopback(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve(server.address().port);
    });
  });
}

function nameFor(url, origin, pins = PINS) {
  let parsed;
  try { parsed = new URL(url); } catch { return null; }
  if (parsed.origin !== origin) return null;
  return pins.find(pin => parsed.pathname === `/${pin.name}`)?.name || null;
}

function validateRecords(records, pins = PINS) {
  const files = [];
  for (const pin of pins) {
    const matches = records.filter(record => record.name === pin.name);
    if (matches.length === 0) return { ok: false, status: 'BLOCK', reason: `missing original response for ${pin.name}`, files };
    if (matches.length !== 1) return { ok: false, status: 'BLOCK', reason: `duplicate original request for ${pin.name}; refetch is not allowed`, files };
    const record = matches[0];
    if (record.status !== 200 || record.fromServiceWorker) return { ok: false, status: 'BLOCK', reason: `response provenance/status rejected for ${pin.name}`, files };
    if (record.bytes !== pin.bytes || record.sha256 !== pin.sha256) return { ok: false, status: 'BLOCK', reason: `captured bytes mismatch for ${pin.name}`, files };
    files.push({ name: pin.name, bytes: record.bytes, sha256: record.sha256, status: record.status, url: record.url, requestId: record.requestId });
  }
  if (records.length !== pins.length) return { ok: false, status: 'BLOCK', reason: 'unexpected response record count', files };
  return { ok: true, status: 'PASS', files };
}

async function captureBeforeNavigation({ cdp, page, gameUrl, targetId, timeoutMs = 60000, pins = PINS, buffer = NETWORK_BUFFER }) {
  const origin = new URL(gameUrl).origin;
  const requests = new Map();
  const responses = new Map();
  const records = [];
  const bodyReads = new Set();
  let failure = null;
  let settle;
  const completion = new Promise(resolve => { settle = resolve; });
  const notify = () => {
    if (failure || pins.every(pin => records.some(record => record.name === pin.name))) settle();
  };
  const onRequest = event => {
    const name = nameFor(event.request.url, origin, pins);
    if (!name) return;
    const previous = [...requests.values()].find(item => item.name === name);
    if (previous) {
      failure = `duplicate original request for ${name}; refetch is not allowed`;
      notify();
      return;
    }
    requests.set(event.requestId, { name, url: event.request.url, requestId: event.requestId });
  };
  const onResponse = event => {
    const request = requests.get(event.requestId);
    if (!request) return;
    responses.set(event.requestId, {
      ...request,
      status: event.response.status,
      fromServiceWorker: Boolean(event.response.fromServiceWorker),
    });
  };
  const onFinished = event => {
    const meta = responses.get(event.requestId);
    if (!meta || bodyReads.has(event.requestId)) return;
    bodyReads.add(event.requestId);
    // Read as soon as loadingFinished arrives; delaying body reads lets large
    // inspector-cache entries be evicted while later resources are loading.
    cdp.send('Network.getResponseBody', { requestId: event.requestId }).then(body => {
      const bytes = body.base64Encoded ? Buffer.from(body.body, 'base64') : Buffer.from(body.body, 'utf8');
      records.push({ ...meta, bytes: bytes.length, sha256: digest(bytes) });
      notify();
    }).catch(error => {
      failure = `CDP body capture failed for ${meta.name}: ${error.message}`;
      notify();
    });
  };
  const onFailed = event => {
    const meta = requests.get(event.requestId);
    if (meta) { failure = `original response failed for ${meta.name}: ${event.errorText || 'unknown error'}`; notify(); }
  };

  // This is the critical order: arm the Network domain with explicit budgets,
  // then listeners and cache policy, and only then navigate once.
  await cdp.send('Network.enable', buffer);
  cdp.on('Network.requestWillBeSent', onRequest);
  cdp.on('Network.responseReceived', onResponse);
  cdp.on('Network.loadingFinished', onFinished);
  cdp.on('Network.loadingFailed', onFailed);
  let timeout;
  try {
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    timeout = setTimeout(() => { failure = 'timed out waiting for original responses'; notify(); }, timeoutMs);
    await page.goto(gameUrl, { waitUntil: 'load', timeout: timeoutMs });
    await Promise.race([completion, new Promise(resolve => setTimeout(resolve, timeoutMs))]);
    clearTimeout(timeout);
    // Let request events already queued by the one navigation surface so a
    // duplicate original URL is detected before producing a PASS.
    await new Promise(resolve => setTimeout(resolve, 750));
    if (failure) return { ok: false, status: 'BLOCK', reason: failure, targetId, networkBuffer: buffer, navigationCount: 1 };
    return { ...validateRecords(records, pins), targetId, networkBuffer: buffer, navigationCount: 1, refetched: false };
  } finally {
    if (timeout) clearTimeout(timeout);
    cdp.off('Network.requestWillBeSent', onRequest);
    cdp.off('Network.responseReceived', onResponse);
    cdp.off('Network.loadingFinished', onFinished);
    cdp.off('Network.loadingFailed', onFailed);
  }
}

function preflight(env = process.env) {
  if (env.C22_HOST_FLOCK_HELD !== '1') return { ok: false, reason: 'host flock must already be held by the host invocation' };
  if (!env.C22_DISPOSABLE_COPY_ID) return { ok: false, reason: 'disposable copy id is required' };
  if (env.C22_GAME_URL) return { ok: false, reason: 'game URL is assigned by the launcher from its dynamic loopback port' };
  return { ok: true };
}

function checkBlankTarget(targetInfos, pages) {
  const pageTargets = targetInfos.filter(target => target.type === 'page');
  const blankPages = pages.filter(item => item.url === 'about:blank');
  if (pageTargets.length !== 1 || blankPages.length !== 1 || pages.length !== 1 || pageTargets[0].url !== 'about:blank') {
    return { ok: false, reason: 'Chrome must contain exactly one mapped about:blank page target' };
  }
  return { ok: true, targetId: pageTargets[0].targetId, page: blankPages[0].page };
}

async function closeServer(server) {
  if (!server?.listening) return;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}

async function runHost(env = process.env) {
  const guard = preflight(env);
  if (!guard.ok) return { taskKey: TASK_KEY, result: 'BLOCK', phase: 'preflight', reason: guard.reason, chromeLaunched: false };
  let browser;
  let server;
  let report;
  try {
    const buildDir = path.resolve(env.C22_BUILD_DIR || BUILD_DIR_DEFAULT);
    const input = verifyInputs(buildDir);
    const files = input.files;
    server = createPinnedServer(files);
    const port = await listenLoopback(server);
    const origin = `http://127.0.0.1:${port}`;
    const gameUrl = `${origin}/index.html`;
    const pw = require(require.resolve(env.C22_PLAYWRIGHT_MODULE || 'playwright-core'));
    browser = await pw.chromium.launch({
      channel: 'chrome', headless: true, chromiumSandbox: true,
      args: ['--mute-audio', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-default-browser-check', '--no-first-run'],
    });
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.route('**/*', route => route.request().url().startsWith(`${origin}/`) ? route.continue() : route.abort());
    const client = await browser.newBrowserCDPSession();
    try {
      const { targetInfos } = await client.send('Target.getTargets');
      const pages = browser.contexts().flatMap(ctx => ctx.pages()).map(item => ({ url: item.url(), page: item }));
      const binding = checkBlankTarget(targetInfos, pages);
      if (!binding.ok) throw new Error(`BLOCK: ${binding.reason}`);
      const cdp = await binding.page.context().newCDPSession(binding.page);
      try {
        const evidence = await captureBeforeNavigation({ cdp, page: binding.page, gameUrl, targetId: binding.targetId });
        report = {
          taskKey: TASK_KEY,
          result: evidence.ok ? 'PASS' : 'BLOCK',
          phase: 'buffered-original-response-capture',
          createdUtc: new Date().toISOString(),
          disposableCopyId: env.C22_DISPOSABLE_COPY_ID,
          server: { host: '127.0.0.1', port },
          targetId: binding.targetId,
          gameUrl,
          chromeLaunched: true,
          chromeHeadless: true,
          audioMuted: true,
          measurementOnly: true,
          refetched: false,
          input: { localBuildPins: input.records },
          evidence,
        };
      } finally { await cdp.detach().catch(() => {}); }
    } finally { await client.detach().catch(() => {}); }
  } catch (error) {
    report = { taskKey: TASK_KEY, result: 'BLOCK', phase: 'host-measurement', reason: error.message, chromeLaunched: Boolean(browser) };
  } finally {
    if (browser) await browser.close().catch(error => { report = { ...report, result: 'BLOCK', cleanupError: `Chrome close failed: ${error.message}` }; });
    try { await closeServer(server); } catch (error) { report = { ...report, result: 'BLOCK', cleanupError: `loopback close failed: ${error.message}` }; }
  }
  return report;
}

if (require.main === module) {
  if (!process.argv.includes('--host-run')) {
    process.stderr.write('usage: node launcher.cjs --host-run\n');
    process.exitCode = 2;
  } else {
    runHost().then(report => {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
      if (report.result !== 'PASS') process.exitCode = 2;
    }).catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 2; });
  }
}

module.exports = { NETWORK_BUFFER, PINS, captureBeforeNavigation, checkBlankTarget, createPinnedServer, nameFor, preflight, runHost, validateRecords, verifyInputs };

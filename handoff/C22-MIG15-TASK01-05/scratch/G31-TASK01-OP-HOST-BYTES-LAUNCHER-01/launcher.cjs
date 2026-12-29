'use strict';

// Host-only, read-only loaded-byte measurement. It starts one isolated muted
// Chrome, serves pinned assets from loopback, and captures original CDP bodies.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK01/G31/OP/HOST-BYTES-LAUNCHER/01';
const SCRATCH = path.resolve(__dirname, '..');
const PRODUCER_PATH = path.join(SCRATCH, 'G30-TASK01-OP-HOST-LOADED-BYTES-PRODUCER-01', 'producer.cjs');
const PRODUCER_SHA256 = '5c63c4d1d3e1a4c2155404f2cc74936dd626e5587e9f40dce001e6053ba56503';
const BUILD_DIR_DEFAULT = path.join(SCRATCH, 'host-task14-cfbe3ae0-02');

const PINS = [
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
];

function digest(bytes) { return crypto.createHash('sha256').update(bytes).digest('hex'); }

function checkTargetInventory(targetInfos, pages) {
  const pageTargets = targetInfos.filter(target => target.type === 'page');
  const blankPages = pages.filter(page => page.url === 'about:blank');
  if (pageTargets.length !== 1 || blankPages.length !== 1 || pages.length !== 1) {
    return { ok: false, reason: 'Chrome must contain exactly one page target mapped to exactly one about:blank page' };
  }
  const target = pageTargets[0];
  if (!target.targetId || target.url !== 'about:blank' || pages[0].url !== 'about:blank') {
    return { ok: false, reason: 'the sole Chrome page target is not the expected blank target' };
  }
  return { ok: true, targetId: target.targetId, page: pages[0].page };
}

function preflight(env = process.env) {
  if (env.C22_HOST_FLOCK_HELD !== '1') return { ok: false, reason: 'host flock must already be held by the host invocation' };
  if (!env.C22_DISPOSABLE_COPY_ID) return { ok: false, reason: 'disposable copy id is required' };
  if (env.C22_GAME_URL) return { ok: false, reason: 'game URL is assigned by the launcher from its dynamic loopback port' };
  return { ok: true };
}

function verifyInputs(buildDir, producerPath = PRODUCER_PATH) {
  const producerBytes = fs.readFileSync(producerPath);
  const producerSha = digest(producerBytes);
  if (producerSha !== PRODUCER_SHA256) throw new Error('BLOCK: pinned G30 producer SHA-256 mismatch');
  const files = new Map();
  const records = [];
  for (const pin of PINS) {
    const bytes = fs.readFileSync(path.join(buildDir, pin.name));
    const sha256 = digest(bytes);
    if (bytes.length !== pin.bytes || sha256 !== pin.sha256) throw new Error(`BLOCK: local build pin mismatch for ${pin.name}`);
    files.set(`/${pin.name}`, bytes);
    records.push({ name: pin.name, bytes: bytes.length, sha256 });
  }
  return { files, records, producer: { path: producerPath, bytes: producerBytes.length, sha256: producerSha } };
}

function createPinnedServer(files) {
  const server = http.createServer((request, response) => {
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
  return server;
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

function closeServer(server) {
  if (!server || !server.listening) return Promise.resolve();
  return new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}

async function cleanup({ browser, server }) {
  const errors = [];
  if (browser) {
    try { await browser.close(); } catch (error) { errors.push(`Chrome close failed: ${error.message}`); }
  }
  try { await closeServer(server); } catch (error) { errors.push(`server close failed: ${error.message}`); }
  return errors;
}

async function runHost(env = process.env) {
  const guard = preflight(env);
  if (!guard.ok) return { taskKey: TASK_KEY, result: 'BLOCK', phase: 'preflight', reason: guard.reason, chromeLaunched: false };

  let producer;
  let server;
  let browser;
  let result;
  let cleanupErrors = [];
  try {
    const buildDir = path.resolve(env.C22_BUILD_DIR || BUILD_DIR_DEFAULT);
    const input = verifyInputs(buildDir);
    producer = require(PRODUCER_PATH);
    if (JSON.stringify(producer.PINS) !== JSON.stringify(PINS)) throw new Error('BLOCK: producer build pins differ from launcher pins');
    const moduleRef = env.C22_PLAYWRIGHT_MODULE || 'playwright-core';
    const pw = require(require.resolve(moduleRef));

    server = createPinnedServer(input.files);
    const port = await listenLoopback(server);
    const origin = `http://127.0.0.1:${port}`;
    const gameUrl = `${origin}/index.html`;
    browser = await pw.chromium.launch({
      channel: 'chrome', headless: true, chromiumSandbox: true,
      args: ['--mute-audio', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-default-browser-check', '--no-first-run'],
    });
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.route('**/*', route => route.request().url().startsWith(`${origin}/`) ? route.continue() : route.abort());

    const client = await browser.newBrowserCDPSession();
    let cdp;
    try {
      const { targetInfos } = await client.send('Target.getTargets');
      const pages = browser.contexts().flatMap(ctx => ctx.pages()).map(item => ({ url: item.url(), page: item }));
      const binding = checkTargetInventory(targetInfos, pages);
      if (!binding.ok) throw new Error(`BLOCK: ${binding.reason}`);
      cdp = await binding.page.context().newCDPSession(binding.page);
      const evidence = await producer.captureBeforeNavigation({ cdp, page: binding.page, gameUrl, targetId: binding.targetId });
      result = {
        taskKey: TASK_KEY,
        result: evidence.ok ? 'PASS' : 'BLOCK',
        phase: 'loaded-byte-measurement',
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
        input: { producer: input.producer, localBuildPins: input.records },
        evidence,
      };
    } finally {
      if (cdp) await cdp.detach().catch(() => {});
      await client.detach().catch(() => {});
    }
  } catch (error) {
    result = { taskKey: TASK_KEY, result: 'BLOCK', phase: 'host-measurement', reason: error.message, chromeLaunched: Boolean(browser) };
  } finally {
    cleanupErrors = await cleanup({ browser, server });
  }
  if (cleanupErrors.length) {
    result = { ...result, result: 'BLOCK', cleanupErrors };
  }
  return result;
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

module.exports = { PINS, checkTargetInventory, cleanup, createPinnedServer, preflight, runHost, verifyInputs };

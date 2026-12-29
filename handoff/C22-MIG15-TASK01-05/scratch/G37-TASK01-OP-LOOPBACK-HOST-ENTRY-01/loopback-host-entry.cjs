'use strict';

// Host entry point: composes the pinned G32 server/CDP adapter with the pinned
// G33 UI14 page driver. It intentionally contains no game-specific UI logic.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK01/G37/OP/LOOPBACK-HOST-ENTRY/01';
const G32_PATH = path.resolve(__dirname, '../G32-TASK01-OP-CDP-BUFFER-01/launcher.cjs');
const G32_SHA256 = '387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1';
const UI14_PATH = path.resolve(__dirname, '../G33-TASK01-OP-TURN-CONTINUITY-01/ui14-driver.cjs');
const UI14_SHA256 = '9c45f9576c27c2026abebe632b1c4668895c65732110c2b456dece246682ccbf';
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function loadPinnedModule(modulePath, expectedSha256, requiredExports, label) {
  const absolute = path.resolve(modulePath);
  const bytes = fs.readFileSync(absolute);
  const actual = sha256(bytes);
  if (actual !== expectedSha256) throw new Error(`BLOCK: ${label} SHA-256 mismatch`);
  const loaded = require(absolute);
  const missing = requiredExports.filter(name => typeof loaded[name] !== 'function');
  if (missing.length) throw new Error(`BLOCK: ${label} missing public exports: ${missing.join(', ')}`);
  return { loaded, pin: { path: absolute, bytes: bytes.length, sha256: actual } };
}

function loadApis({ g32Path = G32_PATH, g32Sha256 = G32_SHA256, ui14Path = UI14_PATH, ui14Sha256 = UI14_SHA256 } = {}) {
  const g32 = loadPinnedModule(g32Path, g32Sha256,
    ['createPinnedServer', 'captureBeforeNavigation', 'checkBlankTarget', 'verifyInputs'], 'G32');
  const ui14 = loadPinnedModule(ui14Path, ui14Sha256, ['runUi14FirstTurn'], 'G33 UI14');
  return { buffer: g32.loaded, runUi14FirstTurn: ui14.loaded.runUi14FirstTurn, pins: { g32: g32.pin, ui14: ui14.pin } };
}

function listenLoopback(server) {
  if (!server || typeof server.listen !== 'function') return Promise.reject(new TypeError('server.listen is required'));
  return new Promise((resolve, reject) => {
    const onError = error => { server.off('listening', onListening); reject(error); };
    const onListening = () => {
      server.off('error', onError);
      const address = server.address();
      if (!address || typeof address === 'string' || address.address !== '127.0.0.1' || !address.port) {
        reject(new Error('BLOCK: loopback server did not bind 127.0.0.1 on a dynamic port'));
        return;
      }
      resolve(address.port);
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(0, '127.0.0.1');
  });
}

async function closeServer(server) {
  if (!server?.listening) return;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}

function serializeCallbackResult(value) {
  let encoded;
  try { encoded = JSON.stringify(value); }
  catch (error) { throw new Error(`BLOCK: UI14 callback result is not JSON serializable: ${error.message}`); }
  if (encoded === undefined) throw new Error('BLOCK: UI14 callback result is not JSON serializable');
  const decoded = JSON.parse(encoded);
  if (!decoded || typeof decoded !== 'object' || Array.isArray(decoded)) throw new Error('BLOCK: UI14 callback result must be a JSON object');
  return decoded;
}

function preflight(env = process.env) {
  if (env.C22_HOST_FLOCK_HELD !== '1') return { ok: false, reason: 'host flock must already be held by the host invocation' };
  if (!env.C22_DISPOSABLE_COPY_ID) return { ok: false, reason: 'disposable copy id is required' };
  if (!path.isAbsolute(env.C22_PLAYWRIGHT_MODULE || '')) return { ok: false, reason: 'host must provide absolute C22_PLAYWRIGHT_MODULE' };
  return { ok: true };
}

async function runHost(env = process.env) {
  const guard = preflight(env);
  if (!guard.ok) return { taskKey: TASK_KEY, result: 'BLOCK', phase: 'preflight', reason: guard.reason, chromeLaunched: false };
  let browser; let server; let report;
  try {
    const apis = loadApis();
    const build = apis.buffer.verifyInputs(path.resolve(env.C22_BUILD_DIR || path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02')));
    server = apis.buffer.createPinnedServer(build.files);
    const port = await listenLoopback(server);
    const origin = `http://127.0.0.1:${port}`;
    const pwPath = require.resolve(env.C22_PLAYWRIGHT_MODULE);
    const pw = require(pwPath);
    if (!pw?.chromium?.launch) throw new Error('BLOCK: C22_PLAYWRIGHT_MODULE lacks chromium.launch');
    browser = await pw.chromium.launch({ channel: 'chrome', headless: true, chromiumSandbox: true,
      args: ['--mute-audio', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-default-browser-check', '--no-first-run'] });
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.route('**/*', route => route.request().url().startsWith(`${origin}/`) ? route.continue() : route.abort());
    const targetClient = await browser.newBrowserCDPSession();
    try {
      const { targetInfos } = await targetClient.send('Target.getTargets');
      const pages = browser.contexts().flatMap(ctx => ctx.pages()).map(item => ({ url: item.url(), page: item }));
      const binding = apis.buffer.checkBlankTarget(targetInfos, pages);
      if (!binding.ok) throw new Error(`BLOCK: ${binding.reason}`);
      const cdp = await binding.page.context().newCDPSession(binding.page);
      try {
        await cdp.send('Page.enable');
        const capture = await apis.buffer.captureBeforeNavigation({ cdp, page: binding.page, gameUrl: `${origin}/index.html`, targetId: binding.targetId });
        if (!capture.ok) throw new Error(`BLOCK: G32 original response capture: ${capture.reason}`);
        const ui14 = serializeCallbackResult(await apis.runUi14FirstTurn(binding.page));
        report = { taskKey: TASK_KEY, result: 'OBSERVED', phase: 'loopback-cdp-ui14-entry', createdUtc: new Date().toISOString(),
          disposableCopyId: env.C22_DISPOSABLE_COPY_ID, server: { host: '127.0.0.1', port }, targetId: binding.targetId,
          chromeLaunched: true, chromeHeadless: true, audioMuted: true, capture, ui14, apiPins: apis.pins,
          workflow: 'STOP', p8: 'HOLD', live: false, runtimePassClaim: false };
      } finally { await cdp.detach().catch(() => {}); }
    } finally { await targetClient.detach().catch(() => {}); }
  } catch (error) {
    report = { taskKey: TASK_KEY, result: 'BLOCK', phase: 'host-entry', reason: error.message, chromeLaunched: Boolean(browser), workflow: 'STOP', p8: 'HOLD', live: false, runtimePassClaim: false };
  } finally {
    if (browser) await browser.close().catch(error => { report = { ...report, result: 'BLOCK', cleanupError: `Chrome close failed: ${error.message}` }; });
    try { await closeServer(server); } catch (error) { report = { ...report, result: 'BLOCK', cleanupError: `loopback close failed: ${error.message}` }; }
  }
  return report;
}

if (require.main === module) {
  if (!process.argv.includes('--host-run')) { process.stderr.write('usage: node loopback-host-entry.cjs --host-run\n'); process.exitCode = 2; }
  else runHost().then(report => { process.stdout.write(`${JSON.stringify(report, null, 2)}\n`); if (report.result !== 'OBSERVED') process.exitCode = 2; })
    .catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 2; });
}

module.exports = { G32_PATH, G32_SHA256, TASK_KEY, UI14_PATH, UI14_SHA256, closeServer, listenLoopback, loadApis, loadPinnedModule, preflight, runHost, serializeCallbackResult };

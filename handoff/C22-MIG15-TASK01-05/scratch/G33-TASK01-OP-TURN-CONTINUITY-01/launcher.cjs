'use strict';

// Host-only composition of the G32 CDP response buffer with a UI14 first-turn
// driver. UI14 must operate on the already-loaded page supplied here.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const BUFFER_ADAPTER_SHA256 = '387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1';
const BUFFER_ADAPTER_PATH = path.resolve(__dirname, '../G32-TASK01-OP-CDP-BUFFER-01/launcher.cjs');
const bufferBytes = fs.readFileSync(BUFFER_ADAPTER_PATH);
if (crypto.createHash('sha256').update(bufferBytes).digest('hex') !== BUFFER_ADAPTER_SHA256) throw new Error('BLOCK: CDP-BUFFER adapter SHA-256 mismatch');
const buffer = require(BUFFER_ADAPTER_PATH);

const TASK_KEY = 'C22/MIG15/TASK01/G33/OP/TURN-CONTINUITY/01';
const UI14_DRIVER_PATH = path.join(__dirname, 'ui14-driver.cjs');
const UI14_DRIVER_SHA256 = '9c45f9576c27c2026abebe632b1c4668895c65732110c2b456dece246682ccbf';
const digest = data => crypto.createHash('sha256').update(data).digest('hex');

function identityFromFrameTree(targetId, frameTree) {
  const frame = frameTree?.frameTree?.frame;
  if (!targetId || !frame?.id || !frame?.loaderId) return { ok: false, reason: 'main-frame identity is incomplete' };
  return { ok: true, targetId, frameId: frame.id, loaderId: frame.loaderId };
}

function continuityVerdict(before, after, events = []) {
  if (!before?.ok || !after?.ok) return { ok: false, status: 'BLOCK', reason: 'document identity unavailable' };
  if (before.targetId !== after.targetId) return { ok: false, status: 'BLOCK', reason: 'target changed across first-turn transition', before, after };
  if (before.frameId !== after.frameId) return { ok: false, status: 'BLOCK', reason: 'main frame changed across first-turn transition', before, after };
  if (before.loaderId !== after.loaderId) return { ok: false, status: 'BLOCK', reason: 'document loader changed across first-turn transition', before, after };
  const crossDocument = events.filter(event => event.frame?.parentId == null && event.frame?.loaderId && event.frame.loaderId !== before.loaderId);
  if (crossDocument.length) return { ok: false, status: 'BLOCK', reason: 'cross-document navigation observed during first-turn transition', before, after, crossDocumentNavigations: crossDocument.length };
  return { ok: true, status: 'PASS_OFFLINE_CONTRACT', before, after, sameTarget: true, sameFrame: true, sameDocument: true, crossDocumentNavigations: 0 };
}

async function runFirstTurnContinuity({ cdp, targetId, page, driveUi14 }) {
  if (typeof driveUi14 !== 'function') return { ok: false, status: 'BLOCK', reason: 'pinned UI14 first-turn driver is required' };
  const before = identityFromFrameTree(targetId, await cdp.send('Page.getFrameTree'));
  if (!before.ok) return { ...before, status: 'BLOCK' };
  const events = [];
  const onNavigated = event => events.push(event);
  cdp.on('Page.frameNavigated', onNavigated);
  try {
    const ui14 = await driveUi14(page);
    const after = identityFromFrameTree(targetId, await cdp.send('Page.getFrameTree'));
    return { ...continuityVerdict(before, after, events), ui14, observedNavigations: events.length };
  } catch (error) {
    return { ok: false, status: 'BLOCK', reason: `UI14 first-turn driver failed: ${error.message}`, before, observedNavigations: events.length };
  } finally { cdp.off('Page.frameNavigated', onNavigated); }
}

function preflight(env = process.env) {
  if (env.C22_HOST_FLOCK_HELD !== '1') return { ok: false, reason: 'host flock must already be held by the host invocation' };
  if (!env.C22_DISPOSABLE_COPY_ID) return { ok: false, reason: 'disposable copy id is required' };
  if (Boolean(env.C22_UI14_DRIVER_MODULE) !== Boolean(env.C22_UI14_DRIVER_SHA256)) return { ok: false, reason: 'UI14 driver override requires both path and SHA-256 pin' };
  return { ok: true };
}

function loadPinnedDriver(modulePath, expectedSha256) {
  const absolute = path.resolve(modulePath);
  const source = fs.readFileSync(absolute);
  const actual = digest(source);
  if (actual !== expectedSha256) throw new Error('BLOCK: UI14 driver SHA-256 mismatch');
  const loaded = require(absolute);
  if (typeof loaded.runUi14FirstTurn !== 'function') throw new Error('BLOCK: UI14 driver must export runUi14FirstTurn(page)');
  return { runUi14FirstTurn: loaded.runUi14FirstTurn, pin: { path: absolute, bytes: source.length, sha256: actual } };
}

async function closeServer(server) {
  if (server?.listening) await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}

async function runHost(env = process.env) {
  const guard = preflight(env);
  if (!guard.ok) return { taskKey: TASK_KEY, result: 'BLOCK', phase: 'preflight', reason: guard.reason, chromeLaunched: false };
  let browser; let server; let report;
  try {
    const adapterPath = BUFFER_ADAPTER_PATH;
    const driver = loadPinnedDriver(env.C22_UI14_DRIVER_MODULE || UI14_DRIVER_PATH, env.C22_UI14_DRIVER_SHA256 || UI14_DRIVER_SHA256);
    const build = buffer.verifyInputs(path.resolve(env.C22_BUILD_DIR || path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02')));
    server = buffer.createPinnedServer(build.files);
    const port = await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', () => resolve(server.address().port)); });
    const origin = `http://127.0.0.1:${port}`;
    const pw = require(require.resolve(env.C22_PLAYWRIGHT_MODULE || 'playwright-core'));
    browser = await pw.chromium.launch({ channel: 'chrome', headless: true, chromiumSandbox: true, args: ['--mute-audio', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-default-browser-check', '--no-first-run'] });
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.route('**/*', route => route.request().url().startsWith(`${origin}/`) ? route.continue() : route.abort());
    const targetClient = await browser.newBrowserCDPSession();
    try {
      const { targetInfos } = await targetClient.send('Target.getTargets');
      const pages = browser.contexts().flatMap(ctx => ctx.pages()).map(item => ({ url: item.url(), page: item }));
      const binding = buffer.checkBlankTarget(targetInfos, pages);
      if (!binding.ok) throw new Error(`BLOCK: ${binding.reason}`);
      const cdp = await binding.page.context().newCDPSession(binding.page);
      try {
        await cdp.send('Page.enable');
        const capture = await buffer.captureBeforeNavigation({ cdp, page: binding.page, gameUrl: `${origin}/index.html`, targetId: binding.targetId });
        if (!capture.ok) throw new Error(`BLOCK: CDP-BUFFER failed: ${capture.reason}`);
        const continuity = await runFirstTurnContinuity({ cdp, targetId: binding.targetId, page: binding.page, driveUi14: driver.runUi14FirstTurn });
        report = { taskKey: TASK_KEY, result: continuity.ok ? 'PASS' : 'BLOCK', phase: 'buffered-ui14-first-turn-continuity', createdUtc: new Date().toISOString(), disposableCopyId: env.C22_DISPOSABLE_COPY_ID, chromeLaunched: true, chromeHeadless: true, audioMuted: true, targetId: binding.targetId, capture, bufferAdapter: { path: adapterPath, bytes: 12641, sha256: BUFFER_ADAPTER_SHA256 }, ui14Driver: driver.pin, continuity, replayed7978: false };
      } finally { await cdp.detach().catch(() => {}); }
    } finally { await targetClient.detach().catch(() => {}); }
  } catch (error) { report = { taskKey: TASK_KEY, result: 'BLOCK', phase: 'host-measurement', reason: error.message, chromeLaunched: Boolean(browser), replayed7978: false }; }
  finally {
    if (browser) await browser.close().catch(error => { report = { ...report, result: 'BLOCK', cleanupError: `Chrome close failed: ${error.message}` }; });
    try { await closeServer(server); } catch (error) { report = { ...report, result: 'BLOCK', cleanupError: `loopback close failed: ${error.message}` }; }
  }
  return report;
}

if (require.main === module) {
  if (!process.argv.includes('--host-run')) { process.stderr.write('usage: node launcher.cjs --host-run\n'); process.exitCode = 2; }
  else runHost().then(report => { process.stdout.write(`${JSON.stringify(report, null, 2)}\n`); if (report.result !== 'PASS') process.exitCode = 2; }).catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 2; });
}

module.exports = { TASK_KEY, BUFFER_ADAPTER_SHA256, UI14_DRIVER_SHA256, continuityVerdict, identityFromFrameTree, loadPinnedDriver, preflight, runFirstTurnContinuity, runHost };

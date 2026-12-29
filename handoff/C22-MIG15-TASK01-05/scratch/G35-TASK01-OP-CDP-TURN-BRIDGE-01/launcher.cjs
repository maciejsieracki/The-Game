'use strict';

// Host-only G35 bridge: pinned G32 response capture plus the G33 UI14 driver,
// with CDP event collection and DOM observations around the first-turn boundary.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK01/G35/OP/CDP-TURN-BRIDGE/01';
const SCRATCH = path.resolve(__dirname, '..');
const BUFFER_PATH = path.join(SCRATCH, 'G32-TASK01-OP-CDP-BUFFER-01', 'launcher.cjs');
const BUFFER_SHA256 = '387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1';
const DRIVER_PATH = path.join(SCRATCH, 'G33-TASK01-OP-TURN-CONTINUITY-01', 'ui14-driver.cjs');
const DRIVER_SHA256 = '9c45f9576c27c2026abebe632b1c4668895c65732110c2b456dece246682ccbf';
const BUILD_DIR_DEFAULT = path.join(SCRATCH, 'host-task14-cfbe3ae0-02');
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function verifyModule(filePath, expectedSha256, exportName) {
  const absolute = path.resolve(filePath);
  const bytes = fs.readFileSync(absolute);
  const actual = digest(bytes);
  if (actual !== expectedSha256) throw new Error(`BLOCK: pinned module SHA-256 mismatch: ${path.basename(absolute)}`);
  const mod = require(absolute);
  if (exportName && typeof mod[exportName] !== 'function') throw new Error(`BLOCK: ${path.basename(absolute)} must export ${exportName}`);
  return { mod, pin: { path: absolute, bytes: bytes.length, sha256: actual } };
}

function resolvePlaywright(env = process.env) {
  const supplied = env.C22_PLAYWRIGHT_MODULE;
  if (supplied && !path.isAbsolute(supplied)) throw new Error('BLOCK: C22_PLAYWRIGHT_MODULE must be an absolute module path');
  const request = supplied || 'playwright-core';
  let resolved;
  try { resolved = require.resolve(request, { paths: [process.cwd(), __dirname] }); }
  catch (error) { throw new Error(`BLOCK: Playwright module resolution failed (${supplied ? 'host absolute path' : 'playwright-core'}): ${error.code || error.message}`); }
  return { module: require(resolved), pin: { requested: request, resolved } };
}

function preflight(env = process.env) {
  if (env.C22_HOST_FLOCK_HELD !== '1') return { ok: false, reason: 'host flock must already be held by the host invocation' };
  if (!env.C22_DISPOSABLE_COPY_ID) return { ok: false, reason: 'disposable copy id is required' };
  if (env.C22_PLAYWRIGHT_MODULE && !path.isAbsolute(env.C22_PLAYWRIGHT_MODULE)) return { ok: false, reason: 'C22_PLAYWRIGHT_MODULE must be an absolute module path' };
  if (env.C22_GAME_URL) return { ok: false, reason: 'game URL is assigned by the launcher from its pinned loopback server' };
  return { ok: true };
}

async function observeUi(page, phase) {
  const observed = await page.evaluate(() => ({
    url: location.href,
    title: document.title,
    bodyText: (document.body?.innerText || '').slice(0, 1200),
    canvasCount: document.querySelectorAll('canvas').length,
    firstTurnPrompt: /ZAŁÓŻ MIASTO/i.test(document.body?.innerText || ''),
    visibleButtons: [...document.querySelectorAll('button')].filter(el => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }).slice(0, 30).map(el => (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 100)),
  }));
  return { phase, observedAt: new Date().toISOString(), ...observed };
}

function identityFromFrameTree(targetId, result) {
  const frame = result?.frameTree?.frame;
  if (!targetId || !frame?.id || !frame?.loaderId) return { ok: false, reason: 'main-frame identity is incomplete' };
  return { ok: true, targetId, frameId: frame.id, loaderId: frame.loaderId };
}

function interruptedNavigation(before, after, events) {
  return events.find(event => {
    if (event.method !== 'Page.frameNavigated') return false;
    const frame = event.params?.frame;
    return frame?.parentId == null && frame?.loaderId && frame.loaderId !== before.loaderId;
  }) || null;
}

async function runTurnBridge({ cdp, targetId, page, driveTurn }) {
  if (typeof driveTurn !== 'function') return { ok: false, result: 'BLOCK', reason: 'pinned UI14 turn driver is required' };
  const before = identityFromFrameTree(targetId, await cdp.send('Page.getFrameTree'));
  if (!before.ok) return { ...before, result: 'BLOCK' };
  const uiBefore = await observeUi(page, 'before-turn-transition');
  const events = [];
  const methods = [
    'Page.frameNavigated', 'Page.frameStartedLoading', 'Page.frameStoppedLoading',
    'Page.lifecycleEvent', 'Page.loadEventFired', 'Page.domContentEventFired',
    'Runtime.executionContextCreated', 'Runtime.executionContextDestroyed',
    'Runtime.exceptionThrown',
  ];
  const handlers = new Map(methods.map(method => [method, params => events.push({ method, at: new Date().toISOString(), params })]));
  for (const [method, handler] of handlers) cdp.on(method, handler);
  let driverResult;
  let driverError;
  try {
    driverResult = await driveTurn(page);
  } catch (error) { driverError = error.message; }
  const after = identityFromFrameTree(targetId, await cdp.send('Page.getFrameTree'));
  let uiAfter;
  try { uiAfter = await observeUi(page, 'after-turn-transition'); }
  catch (error) { uiAfter = { phase: 'after-turn-transition', observationError: error.message, url: page.url() }; }
  for (const [method, handler] of handlers) cdp.off(method, handler);
  const interruption = interruptedNavigation(before, after, events);
  const identityChanged = !after.ok || before.frameId !== after.frameId || before.loaderId !== after.loaderId;
  const reachedPrompt = Boolean(driverResult?.reachedFirstTurn && uiAfter.firstTurnPrompt);
  const ok = !driverError && !identityChanged && !interruption && reachedPrompt;
  return {
    ok,
    result: ok ? 'PASS_OFFLINE_CONTRACT' : 'BLOCK',
    reason: driverError ? `turn driver failed: ${driverError}` : interruption ? 'cross-document navigation interrupted the turn transition' : identityChanged ? 'main-frame identity changed across turn transition' : !reachedPrompt ? 'UI14 first-turn prompt was not observed' : undefined,
    before, after, uiBefore, uiAfter, driverResult,
    events: events.map(event => ({ method: event.method, at: event.at, frame: event.params?.frame, loaderId: event.params?.loaderId, name: event.params?.name, exception: event.params?.exceptionDetails?.text })),
    eventCounts: methods.reduce((out, method) => ({ ...out, [method]: events.filter(event => event.method === method).length }), {}),
    navigationInterrupted: Boolean(interruption),
  };
}

async function runHost(env = process.env) {
  const guard = preflight(env);
  if (!guard.ok) return { taskKey: TASK_KEY, result: 'BLOCK', phase: 'preflight', reason: guard.reason, chromeLaunched: false };
  let browser; let server; let report;
  try {
    const bufferRecord = verifyModule(BUFFER_PATH, BUFFER_SHA256);
    const driverRecord = verifyModule(DRIVER_PATH, DRIVER_SHA256, 'runUi14FirstTurn');
    const buffer = bufferRecord.mod;
    const build = buffer.verifyInputs(path.resolve(env.C22_BUILD_DIR || BUILD_DIR_DEFAULT));
    server = buffer.createPinnedServer(build.files);
    const port = await buffer.listenLoopback(server);
    const origin = `http://127.0.0.1:${port}`;
    const playwrightRecord = resolvePlaywright(env);
    browser = await playwrightRecord.module.chromium.launch({
      channel: 'chrome', headless: true, chromiumSandbox: true,
      args: ['--mute-audio', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-default-browser-check', '--no-first-run'],
    });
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
        await cdp.send('Runtime.enable');
        await cdp.send('Page.setLifecycleEventsEnabled', { enabled: true });
        const capture = await buffer.captureBeforeNavigation({ cdp, page: binding.page, gameUrl: `${origin}/index.html`, targetId: binding.targetId });
        if (!capture.ok) throw new Error(`BLOCK: original CDP response capture failed: ${capture.reason}`);
        const turn = await runTurnBridge({ cdp, targetId: binding.targetId, page: binding.page, driveTurn: driverRecord.mod.runUi14FirstTurn });
        report = {
          taskKey: TASK_KEY, result: turn.ok ? 'PASS_OFFLINE_CONTRACT' : 'BLOCK', phase: 'host-cdp-turn-ui-bridge', createdUtc: new Date().toISOString(),
          disposableCopyId: env.C22_DISPOSABLE_COPY_ID, chromeLaunched: true, chromeHeadless: true, audioMuted: true,
          targetId: binding.targetId, input: { localBuildPins: build.records }, capture,
          modules: { buffer: bufferRecord.pin, ui14Driver: driverRecord.pin, playwright: playwrightRecord.pin }, turn,
          replayedHostResponses: false, runtimeClaim: 'No runtime/P7 PASS is implied by this artifact; host execution remains a separate observation.',
        };
      } finally { await cdp.detach().catch(() => {}); }
    } finally { await targetClient.detach().catch(() => {}); }
  } catch (error) {
    report = { taskKey: TASK_KEY, result: 'BLOCK', phase: 'host-measurement', reason: error.message, chromeLaunched: Boolean(browser), replayedHostResponses: false };
  } finally {
    if (browser) await browser.close().catch(error => { report = { ...report, result: 'BLOCK', cleanupError: `Chrome close failed: ${error.message}` }; });
    if (server?.listening) await new Promise(resolve => server.close(() => resolve())).catch(error => { report = { ...report, result: 'BLOCK', cleanupError: `loopback close failed: ${error.message}` }; });
  }
  return report;
}

if (require.main === module) {
  if (!process.argv.includes('--host-run')) { process.stderr.write('usage: node launcher.cjs --host-run\n'); process.exitCode = 2; }
  else runHost().then(report => { process.stdout.write(`${JSON.stringify(report, null, 2)}\n`); if (report.result !== 'PASS_OFFLINE_CONTRACT') process.exitCode = 2; }).catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 2; });
}

module.exports = { BUFFER_SHA256, DRIVER_SHA256, TASK_KEY, identityFromFrameTree, interruptedNavigation, observeUi, preflight, resolvePlaywright, runHost, runTurnBridge };

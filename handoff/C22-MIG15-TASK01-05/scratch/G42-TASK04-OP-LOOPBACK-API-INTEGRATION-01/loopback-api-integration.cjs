'use strict';

// Composes pinned 8595 transport, UI14 first-turn driver, and city-list probe.
// --host-run is the only path that may launch Chrome. The city-list probe is
// read/return only; it never clicks the map or a city row.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK04/G42/OP/LOOPBACK-API-INTEGRATION/01';
const G32_PATH = path.join(__dirname, 'cdp-buffer.cjs');
const G32_SHA256 = '387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1';
const UI14_PATH = path.join(__dirname, 'ui14-driver.cjs');
const UI14_SHA256 = '9c45f9576c27c2026abebe632b1c4668895c65732110c2b456dece246682ccbf';
const CITY_STEP_PATH = path.join(__dirname, 'city-list-step.cjs');
const CITY_STEP_SHA256 = '9b5766b15926741c11a4a53ca649e7c4bd430bc9bdd375e7a6c339d83ed6f3a4';
const BUILD_PINS = Object.freeze([
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
]);
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function loadPinnedModule(file, expected, required, label) {
  const absolute = path.resolve(file);
  const bytes = fs.readFileSync(absolute);
  const actual = digest(bytes);
  if (actual !== expected) throw new Error(`BLOCK: ${label} SHA-256 mismatch`);
  const mod = require(absolute);
  const missing = required.filter(name => typeof mod[name] !== 'function');
  if (missing.length) throw new Error(`BLOCK: ${label} missing function exports: ${missing.join(', ')}`);
  return { mod, pin: { path: absolute, bytes: bytes.length, sha256: actual, exports: Object.keys(mod).sort() } };
}

function loadApis(paths = {}) {
  const g32 = loadPinnedModule(paths.g32 || G32_PATH, paths.g32Sha256 || G32_SHA256,
    ['createPinnedServer', 'verifyInputs', 'checkBlankTarget', 'captureBeforeNavigation'], 'G32 transport');
  const ui14 = loadPinnedModule(paths.ui14 || UI14_PATH, paths.ui14Sha256 || UI14_SHA256,
    ['runUi14FirstTurn'], 'UI14 driver');
  const city = loadPinnedModule(paths.city || CITY_STEP_PATH, paths.citySha256 || CITY_STEP_SHA256,
    ['runCityListStep'], 'city-list step');
  return { g32: g32.mod, runUi14FirstTurn: ui14.mod.runUi14FirstTurn,
    runCityListStep: city.mod.runCityListStep,
    pins: { g32: g32.pin, ui14: ui14.pin, cityStep: city.pin } };
}

function preflight(env = process.env) {
  if (env.C22_HOST_FLOCK_HELD !== '1') return { ok: false, reason: 'host flock must already be held by the host invocation' };
  if (!env.C22_DISPOSABLE_COPY_ID) return { ok: false, reason: 'disposable copy id is required' };
  if (!path.isAbsolute(env.C22_PLAYWRIGHT_MODULE || '')) return { ok: false, reason: 'host must provide absolute C22_PLAYWRIGHT_MODULE' };
  if (env.C22_GAME_URL) return { ok: false, reason: 'game URL is assigned from the pinned loopback server' };
  return { ok: true };
}

// G32 intentionally exports the server factory but not a listen helper.
// Bind and verify the ephemeral loopback socket here (the G37 transport pattern).
function listenLoopback(server) {
  if (!server || typeof server.listen !== 'function') return Promise.reject(new TypeError('server.listen is required'));
  return new Promise((resolve, reject) => {
    const onError = error => { server.off('listening', onListening); reject(error); };
    const onListening = () => {
      server.off('error', onError);
      const address = server.address();
      if (!address || typeof address === 'string' || address.address !== '127.0.0.1' || !address.port) {
        reject(new Error('BLOCK: loopback server did not bind 127.0.0.1 on a dynamic port')); return;
      }
      resolve(address.port);
    };
    server.once('error', onError); server.once('listening', onListening); server.listen(0, '127.0.0.1');
  });
}
async function closeServer(server) {
  if (!server?.listening) return;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}

async function prepareToLaunch(env = process.env, apiPaths = {}) {
  const gate = preflight(env);
  if (!gate.ok) return { ok: false, phase: 'preflight', reason: gate.reason, chromeLaunched: false };
  const apis = loadApis(apiPaths);
  const buildDir = path.resolve(env.C22_BUILD_DIR || path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02'));
  const build = apis.g32.verifyInputs(buildDir, BUILD_PINS);
  const server = apis.g32.createPinnedServer(build.files);
  try {
    const port = await listenLoopback(server);
    return { ok: true, phase: 'ready-to-launch', server, port, origin: `http://127.0.0.1:${port}`,
      build: build.records, pins: apis.pins, apis, chromeLaunched: false };
  } catch (error) {
    await closeServer(server).catch(() => {});
    throw error;
  }
}

async function runHost(env = process.env) {
  let browser; let prepared; let report;
  const ready = await prepareToLaunch(env);
  if (!ready.ok) return { taskKey: TASK_KEY, result: 'BLOCK', ...ready, workflow: 'STOP', p8: 'HOLD', live: false, runtimeQualified: false };
  prepared = ready;
  try {
    const pw = require(require.resolve(env.C22_PLAYWRIGHT_MODULE));
    if (!pw?.chromium?.launch) throw new Error('BLOCK: C22_PLAYWRIGHT_MODULE lacks chromium.launch');
    browser = await pw.chromium.launch({ channel: 'chrome', headless: true, chromiumSandbox: true,
      args: ['--mute-audio', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-default-browser-check', '--no-first-run'] });
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.route('**/*', route => route.request().url().startsWith(`${prepared.origin}/`) ? route.continue() : route.abort());
    const targetClient = await browser.newBrowserCDPSession();
    try {
      const { targetInfos } = await targetClient.send('Target.getTargets');
      const pages = browser.contexts().flatMap(ctx => ctx.pages()).map(item => ({ url: item.url(), page: item }));
      const binding = prepared.apis.g32.checkBlankTarget(targetInfos, pages);
      if (!binding.ok) throw new Error(`BLOCK: ${binding.reason}`);
      const cdp = await binding.page.context().newCDPSession(binding.page);
      try {
        await cdp.send('Page.enable');
        const capture = await prepared.apis.g32.captureBeforeNavigation({ cdp, page: binding.page,
          gameUrl: `${prepared.origin}/index.html`, targetId: binding.targetId });
        if (!capture.ok) throw new Error(`BLOCK: original response capture: ${capture.reason}`);
        const firstTurn = await prepared.apis.runUi14FirstTurn(binding.page);
        const cityList = await prepared.apis.runCityListStep(binding.page);
        report = { taskKey: TASK_KEY, result: cityList.verdict === 'READ_RETURNED' ? 'OBSERVED' : 'BLOCK',
          phase: 'loopback-ui14-city-list', createdUtc: new Date().toISOString(),
          disposableCopyId: env.C22_DISPOSABLE_COPY_ID, server: { host: '127.0.0.1', port: prepared.port },
          targetId: binding.targetId, capture, firstTurn, cityList, buildPins: prepared.build, apiPins: prepared.pins,
          chromeLaunched: true, chromeHeadless: true, audioMuted: true, workflow: 'STOP', p8: 'HOLD', live: false,
          runtimeQualified: false };
      } finally { await cdp.detach().catch(() => {}); }
    } finally { await targetClient.detach().catch(() => {}); }
  } catch (error) {
    report = { taskKey: TASK_KEY, result: 'BLOCK', phase: 'host-integration', reason: String(error?.message || error),
      chromeLaunched: Boolean(browser), workflow: 'STOP', p8: 'HOLD', live: false, runtimeQualified: false };
  } finally {
    if (browser) await browser.close().catch(error => { report = { ...report, result: 'BLOCK', cleanupError: `Chrome close failed: ${error.message}` }; });
    await closeServer(prepared.server).catch(error => { report = { ...report, result: 'BLOCK', cleanupError: `loopback close failed: ${error.message}` }; });
  }
  return report;
}

if (require.main === module) {
  if (process.argv.length !== 3 || process.argv[2] !== '--host-run') {
    process.stderr.write('usage: node loopback-api-integration.cjs --host-run\n'); process.exitCode = 2;
  } else runHost().then(report => {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    if (report.result !== 'OBSERVED') process.exitCode = 2;
  }).catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 2; });
}

module.exports = { BUILD_PINS, CITY_STEP_PATH, CITY_STEP_SHA256, G32_PATH, G32_SHA256, TASK_KEY,
  UI14_PATH, UI14_SHA256, closeServer, listenLoopback, loadApis, loadPinnedModule, preflight, prepareToLaunch, runHost };

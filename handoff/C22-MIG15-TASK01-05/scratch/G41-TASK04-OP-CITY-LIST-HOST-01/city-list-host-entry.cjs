'use strict';

// Offline composition of the pinned host loader and public city-list probe.
// This entry is for the authorized host only; this task never invokes it.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK04/G41/OP/CITY-LIST-HOST/01';
const G32_PATH = path.resolve(__dirname, 'cdp-buffer.cjs');
const G32_SHA256 = '387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1';
const CITY_STEP_PATH = path.resolve(__dirname, 'city-list-step.cjs');
const CITY_STEP_SHA256 = '9b5766b15926741c11a4a53ca649e7c4bd430bc9bdd375e7a6c339d83ed6f3a4';
const BUILD_PINS = Object.freeze([
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
]);
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function loadPinned(file, expected, label) {
  const bytes = fs.readFileSync(file);
  const actual = sha256(bytes);
  if (actual !== expected) throw new Error(`BLOCK: ${label} SHA-256 mismatch`);
  return { bytes: bytes.length, sha256: actual };
}
function loadApis() {
  const g32Pin = loadPinned(G32_PATH, G32_SHA256, 'G32');
  const cityPin = loadPinned(CITY_STEP_PATH, CITY_STEP_SHA256, 'city-list step');
  const g32 = require(G32_PATH);
  const city = require(CITY_STEP_PATH);
  for (const name of ['createPinnedServer', 'checkBlankTarget', 'verifyInputs', 'captureBeforeNavigation']) {
    if (typeof g32[name] !== 'function') throw new Error(`BLOCK: G32 lacks ${name}`);
  }
  if (typeof city.runCityListStep !== 'function') throw new Error('BLOCK: city-list step export missing');
  return { g32, runCityListStep: city.runCityListStep, pins: { g32: g32Pin, cityStep: cityPin } };
}
function preflight(env = process.env) {
  if (env.C22_HOST_FLOCK_HELD !== '1') return { ok: false, reason: 'host flock must already be held by the authorized host' };
  if (!env.C22_DISPOSABLE_COPY_ID) return { ok: false, reason: 'disposable copy id is required' };
  if (!path.isAbsolute(env.C22_PLAYWRIGHT_MODULE || '')) return { ok: false, reason: 'absolute host-provided C22_PLAYWRIGHT_MODULE is required' };
  if (env.C22_GAME_URL) return { ok: false, reason: 'game URL is assigned from the pinned loopback server' };
  return { ok: true };
}
async function closeServer(server) {
  if (!server?.listening) return;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}
async function listenLoopback(server) {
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
async function diagnostic(page, phase, webglEvents) {
  const body = await page.locator('body').innerText().catch(() => null);
  const observedWebglEvents = await page.evaluate(() => Array.isArray(window.__c22CityListWebglEvents) ? window.__c22CityListWebglEvents : []).catch(() => []);
  return {
    phase, at: new Date().toISOString(), url: page.url(), title: await page.title().catch(() => null),
    turnText: typeof body === 'string' ? [...body.matchAll(/(?:^|\n)\s*TURA\s+\d+\b/giu)].map(m => m[0].trim()) : [],
    cityPanelCount: await page.locator('.civ-city-list-hud.open').count().catch(() => null),
    cityButtonCount: await page.locator('button[data-act="cities"]').count().catch(() => null),
    webglEvents: [...webglEvents, ...observedWebglEvents],
  };
}
async function runHost(env = process.env) {
  const gate = preflight(env);
  if (!gate.ok) return { taskKey: TASK_KEY, result: 'BLOCK', phase: 'preflight', reason: gate.reason, chromeLaunched: false, workflow: 'STOP', p8: 'HOLD', runtimeQualified: false };
  let browser; let server; let report; let outputDir;
  try {
    const apis = loadApis();
    const buildDir = path.resolve(env.C22_BUILD_DIR || path.resolve(__dirname, '../host-task14-cfbe3ae0-02'));
    const build = apis.g32.verifyInputs(buildDir, BUILD_PINS);
    server = apis.g32.createPinnedServer(build.files);
    const port = await apis.g32.listenLoopback(server);
    const origin = `http://127.0.0.1:${port}`;
    const pw = require(require.resolve(env.C22_PLAYWRIGHT_MODULE));
    if (!pw?.chromium?.launch) throw new Error('BLOCK: host Playwright module lacks chromium.launch');
    browser = await pw.chromium.launch({ channel: 'chrome', headless: true, chromiumSandbox: true,
      args: ['--mute-audio', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-default-browser-check', '--no-first-run'] });
    const context = await browser.newContext({ serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.route('**/*', route => route.request().url().startsWith(`${origin}/`) ? route.continue() : route.abort());
    const webglEvents = [];
    await page.addInitScript(() => {
      window.__c22CityListWebglEvents = [];
      for (const type of ['webglcontextlost', 'webglcontextrestored']) document.addEventListener(type,
        event => window.__c22CityListWebglEvents.push({ type, at: Date.now(), canvas: event.target instanceof HTMLCanvasElement }), true);
    });
    const client = await browser.newBrowserCDPSession();
    try {
      const { targetInfos } = await client.send('Target.getTargets');
      const pages = browser.contexts().flatMap(ctx => ctx.pages()).map(item => ({ url: item.url(), page: item }));
      const binding = apis.g32.checkBlankTarget(targetInfos, pages);
      if (!binding.ok) throw new Error(`BLOCK: ${binding.reason}`);
      const cdp = await binding.page.context().newCDPSession(binding.page);
      try {
        await cdp.send('Page.enable');
        const capture = await apis.g32.captureBeforeNavigation({ cdp, page: binding.page, gameUrl: `${origin}/index.html`, targetId: binding.targetId });
        if (!capture.ok) throw new Error(`BLOCK: frozen response capture failed: ${capture.reason}`);
        const before = await diagnostic(binding.page, 'before-city-list', webglEvents);
        const beforePath = path.join(__dirname, 'host-output', `before-${Date.now()}.png`);
        fs.mkdirSync(path.dirname(beforePath), { recursive: true });
        await binding.page.screenshot({ path: beforePath, fullPage: false });
        let cityList;
        try { cityList = await apis.runCityListStep(binding.page); }
        catch (error) { cityList = { taskKey: TASK_KEY, verdict: 'BLOCK', reason: String(error?.message || error), mapClicked: false }; }
        const after = await diagnostic(binding.page, 'after-city-list', webglEvents);
        const outDir = path.dirname(beforePath); outputDir = outDir;
        const afterPath = path.join(outDir, `after-${Date.now()}.png`);
        await binding.page.screenshot({ path: afterPath, fullPage: false });
        const browserArgs = (await client.send('Browser.getBrowserCommandLine')).arguments;
        const badWebglFlags = browserArgs.filter(flag => /^--(?:no-sandbox|disable-gpu(?:$|-)|disable-gpu-sandbox|ignore-gpu-blocklist|enable-unsafe-swiftshader|use-gl=swiftshader|use-angle=swiftshader)/i.test(flag));
        report = { taskKey: TASK_KEY, result: cityList.verdict === 'READ_RETURNED' ? 'OBSERVED' : 'BLOCK', phase: 'loopback-city-list',
          createdUtc: new Date().toISOString(), disposableCopyId: env.C22_DISPOSABLE_COPY_ID, server: { host: '127.0.0.1', port },
          chromeLaunched: true, chromeHeadless: true, audioMuted: browserArgs.includes('--mute-audio'), chromiumSandbox: true,
          webglFlagsRejected: badWebglFlags, capture, cityList, diagnostics: { before, after }, screenshots: { before: beforePath, after: afterPath },
          buildPins: build.records, apiPins: apis.pins, workflow: 'STOP', p8: 'HOLD', live: false, runtimeQualified: false };
        if (!report.audioMuted || badWebglFlags.length) { report.result = 'BLOCK'; report.reason = 'headless muted WebGL-preserving launch flags were not verified'; }
        if (report.result === 'BLOCK') {
          const blockPath = path.join(outDir, `block-${Date.now()}.png`);
          await binding.page.screenshot({ path: blockPath, fullPage: false }).catch(error => { report.screenshotError = error.message; });
          if (fs.existsSync(blockPath)) report.screenshots.block = blockPath;
        }
      } finally { await cdp.detach().catch(() => {}); }
    } finally { await client.detach().catch(() => {}); }
  } catch (error) {
    report = { taskKey: TASK_KEY, result: 'BLOCK', phase: 'host-entry', reason: String(error?.message || error), chromeLaunched: Boolean(browser), workflow: 'STOP', p8: 'HOLD', live: false, runtimeQualified: false };
    if (browser) {
      try {
        const page = browser.contexts().flatMap(ctx => ctx.pages())[0];
        if (page) {
          outputDir = path.join(__dirname, 'host-output'); fs.mkdirSync(outputDir, { recursive: true });
          const snap = path.join(outputDir, `block-${Date.now()}.png`);
          await page.screenshot({ path: snap, fullPage: false }); report.screenshots = { block: snap };
          report.diagnostics = { after: await diagnostic(page, 'block', []) };
        }
      } catch (captureError) { report.screenshotError = String(captureError?.message || captureError); }
    }
  } finally {
    if (browser) await browser.close().catch(error => { report = { ...report, result: 'BLOCK', cleanupError: `Chrome close failed: ${error.message}` }; });
    try { await closeServer(server); } catch (error) { report = { ...report, result: 'BLOCK', cleanupError: `loopback close failed: ${error.message}` }; }
  }
  if (outputDir && report) {
    report.outputPins = Object.entries(report.screenshots || {}).map(([kind, file]) => {
      try { const bytes = fs.readFileSync(file); return { kind, path: file, bytes: bytes.length, sha256: sha256(bytes) }; }
      catch (error) { return { kind, path: file, error: String(error.message || error) }; }
    });
    const reportPath = path.join(outputDir, 'result.json');
    fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, { flag: 'w' });
    report.reportPath = reportPath;
  }
  return report;
}

if (require.main === module) {
  if (process.argv[2] !== '--host-run') { process.stderr.write('usage: node city-list-host-entry.cjs --host-run\n'); process.exitCode = 2; }
  else runHost().then(report => { process.stdout.write(`${JSON.stringify(report, null, 2)}\n`); if (report.result !== 'OBSERVED') process.exitCode = 2; })
    .catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 2; });
}
module.exports = { BUILD_PINS, CITY_STEP_PATH, CITY_STEP_SHA256, G32_PATH, G32_SHA256, TASK_KEY, closeServer, diagnostic, listenLoopback, loadApis, loadPinned, preflight, runHost };

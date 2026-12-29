'use strict';

// Host-only composition of the 8811 isolated launcher and the point-review
// gate. The one page created below is passed by identity through every step.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const readline = require('node:readline');

const TASK_KEY = 'C22/MIG15/TASK04/G43/OP/MAP-RENDER-DIAGNOSTIC/01';
const RENDER_DIAGNOSTIC_PATH = path.join(__dirname, 'render-readiness.cjs');
const RENDER_DIAGNOSTIC_SHA256 = '22fcdaae2f34f36c2d1b5aafd840621dbd31f3cde8cd96bf389c4311d0e7929f';
const BASELINE_PATH = path.resolve(__dirname, '../host-8811-a.json');
const BASELINE_SHA256 = '4a5010bfd86323b020df308722d6fa2c65489aa3d2d4dc31b7828beb2b31d7fa';
const G32_PATH = path.join(__dirname, 'cdp-buffer.cjs');
const G32_SHA256 = '387b472d37aaf01b436527f241a4f645a14ec9f1aa39081ccc32b3ee605840c1';
const UI14_PATH = path.join(__dirname, 'ui14-driver.cjs');
const UI14_SHA256 = '9c45f9576c27c2026abebe632b1c4668895c65732110c2b456dece246682ccbf';
const CITY_STEP_PATH = path.join(__dirname, 'city-list-step.cjs');
const CITY_STEP_SHA256 = '9b5766b15926741c11a4a53ca649e7c4bd430bc9bdd375e7a6c339d83ed6f3a4';
const CLICK_DRIVER_PATH = path.resolve(__dirname, '../G40-TASK04-OP-FOUNDING-CLICK-DRIVER-01/founding-click-driver.cjs');
const CLICK_DRIVER_SHA256 = 'd5c67946f36f6696fca51ad850f2946b9b85570e740843935c994c6dd67d0f86';
const BUILD_PINS = Object.freeze([
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
]);
const MIN_TIMEOUT_MS = 5000;
const MAX_TIMEOUT_MS = 120000;
const POLL_MS = 250;
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
function appendDurableClickJournal(outputDir, record) {
  const file = path.join(outputDir, 'click-outcome.jsonl');
  if (record.state === 'INTENT') {
    // O_EXCL is the per-attempt once gate. A prior file, including after restart,
    // is never truncated or appended with another INTENT.
    const fd = fs.openSync(file, 'wx');
    try { fs.writeSync(fd, `${JSON.stringify(record)}\n`); fs.fsyncSync(fd); }
    finally { fs.closeSync(fd); }
    return file;
  }
  const prior = readClickJournal(file);
  ensure(prior.length === 1 && prior[0].state === 'INTENT' && prior[0].attemptId === record.attemptId,
    "click journal does not contain exactly this attempt durable INTENT");
  ensure(['ACKNOWLEDGED', 'UNKNOWN', 'REFUSED'].includes(record.state), 'invalid terminal click journal state');
  const fd = fs.openSync(file, 'a');
  try { fs.writeSync(fd, `${JSON.stringify(record)}\n`); fs.fsyncSync(fd); }
  finally { fs.closeSync(fd); }
  return file;
}
function readClickJournal(file) {
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/).filter(Boolean);
  return lines.map(line => JSON.parse(line));
}
function claimDurableDispatch(outputDir, record) {
  const hostOutputDir = path.resolve(outputDir, '..');
  const claimPath = path.join(hostOutputDir, '.click-dispatch-active');
  const fd = fs.openSync(claimPath, 'wx');
  try { fs.writeSync(fd, `${JSON.stringify({ ...record, state: 'ACTIVE_DISPATCH_CLAIM' })}\n`); fs.fsyncSync(fd); }
  finally { fs.closeSync(fd); }
  return claimPath;
}
function releaseDurableDispatch(claimPath) {
  if (claimPath) fs.unlinkSync(claimPath);
}
function assertNoUnresolvedClickAttempts(hostOutputDir) {
  const claim = path.join(hostOutputDir, '.click-dispatch-active');
  let claimExists = false;
  try { fs.lstatSync(claim); claimExists = true; }
  catch (error) { if (error.code !== 'ENOENT') block(`dispatch claim storage state UNKNOWN (${error.message || error})`); }
  if (claimExists) block('prior dispatch claim remains; previous attempt may be UNKNOWN; do not retry');
  for (const entry of fs.readdirSync(hostOutputDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const file = path.join(hostOutputDir, entry.name, 'click-outcome.jsonl');
    let rows;
    try { rows = readClickJournal(file); }
    catch (error) {
      if (error.code === 'ENOENT') continue;
      block(`click journal unreadable; storage state UNKNOWN (${error.message || error})`);
    }
    if (rows.length < 1 || rows[0].state !== 'INTENT' || rows.length > 2 ||
        (rows.length === 2 && !['ACKNOWLEDGED', 'REFUSED'].includes(rows[1].state))) {
      block(`prior click journal is unresolved or invalid: ${file}`);
    }
  }
}
function clickFailure(message, outcome, error) {
  const failure = new Error(`BLOCK: ${message}${error ? `: ${error.message || error}` : ''}`);
  failure.clickOutcome = outcome;
  failure.clickCount = outcome === 'UNKNOWN' ? 1 : 0;
  if (error) failure.cause = error;
  return failure;
}
function block(message) { throw new Error(`BLOCK: ${message}`); }
function ensure(value, message) { if (!value) block(message); }

function loadPinnedModule(file, expected, required, label) {
  const bytes = fs.readFileSync(file);
  const actual = sha256(bytes);
  ensure(actual === expected, `${label} pin mismatch (${actual})`);
  const mod = require(file);
  const missing = required.filter(name => typeof mod[name] !== 'function');
  ensure(!missing.length, `${label} exports unavailable: ${missing.join(', ')}`);
  return { mod, pin: { path: file, bytes: bytes.length, sha256: actual, exports: Object.keys(mod).sort() } };
}
function loadBaseline(file = BASELINE_PATH) {
  const bytes = fs.readFileSync(file);
  const actual = sha256(bytes);
  ensure(actual === BASELINE_SHA256, `8811 baseline pin mismatch (${actual})`);
  const baseline = JSON.parse(bytes.toString('utf8'));
  ensure(baseline.result === 'OBSERVED' && baseline.cityList?.verdict === 'READ_RETURNED' &&
    baseline.cityList?.reading?.count === 0 && baseline.cityList?.turnBefore === 1 &&
    baseline.cityList?.turnAfter === 1 && baseline.cityList?.returnedToMap && baseline.cityList?.mapClicked === false,
  '8811 baseline does not prove zero cities, turn 1, return to map, and zero map clicks');
  return { path: file, bytes: bytes.length, sha256: actual, cityCount: 0, turn: 1,
    disposableCopyId: baseline.disposableCopyId, targetId: baseline.targetId };
}
function loadApis() {
  const g32 = loadPinnedModule(G32_PATH, G32_SHA256,
    ['createPinnedServer', 'verifyInputs', 'checkBlankTarget', 'captureBeforeNavigation'], 'G32 transport');
  const ui14 = loadPinnedModule(UI14_PATH, UI14_SHA256, ['runUi14FirstTurn'], 'UI14 driver');
  const city = loadPinnedModule(CITY_STEP_PATH, CITY_STEP_SHA256, ['runCityListStep'], 'event-8813 city-list step');
  const click = loadPinnedModule(CLICK_DRIVER_PATH, CLICK_DRIVER_SHA256, ['assertCanvasReady'], 'G40 point driver');
  return { g32: g32.mod, runUi14FirstTurn: ui14.mod.runUi14FirstTurn,
    runCityListStep: city.mod.runCityListStep, assertCanvasReady: click.mod.assertCanvasReady,
    pins: { g32: g32.pin, ui14: ui14.pin, cityStep: city.pin, clickDriver: click.pin } };
}
function preflight(env = process.env) {
  if (env.C22_HOST_FLOCK_HELD !== '1') return { ok: false, reason: 'host must already hold the shared C22 flock' };
  if (!env.C22_DISPOSABLE_COPY_ID) return { ok: false, reason: 'host disposable copy id is required' };
  if (!path.isAbsolute(env.C22_PLAYWRIGHT_MODULE || '')) return { ok: false, reason: 'absolute host Playwright module is required' };
  if (env.C22_GAME_URL) return { ok: false, reason: 'game URL is assigned from the pinned loopback server' };
  return { ok: true };
}
async function listenLoopback(server) {
  if (!server || typeof server.listen !== 'function') block('server.listen is required');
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
async function prepareToLaunch(env = process.env) {
  const gate = preflight(env);
  if (!gate.ok) return { ok: false, phase: 'preflight', reason: gate.reason, chromeLaunched: false };
  const apis = loadApis();
  const buildDir = path.resolve(env.C22_BUILD_DIR || path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02'));
  const build = apis.g32.verifyInputs(buildDir, BUILD_PINS);
  const server = apis.g32.createPinnedServer(build.files);
  try {
    const port = await listenLoopback(server);
    return { ok: true, server, port, origin: `http://127.0.0.1:${port}`, build: build.records, apis, chromeLaunched: false };
  } catch (error) { await closeServer(server).catch(() => {}); throw error; }
}
function parseArgs(argv) {
  const out = {};
  for (const arg of argv) {
    if (arg === '--host-run') out.hostRun = true;
    else if (arg === '--diagnostic-png') out.diagnosticPng = true;
    else if (arg === '--diagnostic-only') out.diagnosticOnly = true;
    else block(`unknown argument ${arg}`);
  }
  ensure(!(out.diagnosticOnly && out.diagnosticPng), '--diagnostic-only and --diagnostic-png cannot be combined');
  return out;
}
function validateTimeout(value) {
  const timeoutMs = value === undefined ? 60000 : Number(value);
  ensure(Number.isInteger(timeoutMs) && timeoutMs >= MIN_TIMEOUT_MS && timeoutMs <= MAX_TIMEOUT_MS,
    `timeout must be ${MIN_TIMEOUT_MS}..${MAX_TIMEOUT_MS} ms`);
  return timeoutMs;
}
function parsePoint(line) {
  if (typeof line !== 'string') return null;
  const match = line.trim().match(/^(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/);
  if (!match) return null;
  return { x: Number(match[1]), y: Number(match[2]) };
}
function approvalMatches(line, { attemptId, mapSha256, x, y }) {
  return typeof line === 'string' && line.trim() === `APPROVE ${attemptId} ${mapSha256} ${x},${y}`;
}
function createConsoleReader(input = process.stdin, output = process.stdout) {
  const rl = readline.createInterface({ input, output, terminal: Boolean(input.isTTY && output.isTTY) });
  let pending = null;
  rl.on('line', line => { if (pending) { const resolve = pending; pending = null; resolve(line); } });
  return {
    ask: ms => new Promise(resolve => {
      if (pending) return resolve({ error: 'input already pending' });
      let done = false;
      const finish = value => { if (done) return; done = true; clearTimeout(timer); if (pending === onLine) pending = null; resolve(value); };
      const onLine = line => finish(line);
      const timer = setTimeout(() => finish({ timedOut: true }), ms);
      pending = onLine;
    }),
    close: () => rl.close(),
  };
}
async function stablePng(page, expectedUrl, hasNavigated, initialBytes) {
  ensure(!hasNavigated() && page.url() === expectedUrl, 'page navigation or URL mismatch');
  const bytes = Buffer.from(await page.screenshot({ type: 'png' }));
  const digest = sha256(bytes);
  if (initialBytes) ensure(bytes.equals(initialBytes), 'map PNG SHA changed');
  ensure(!hasNavigated() && page.url() === expectedUrl, 'page navigation or URL mismatch');
  return { bytes, sha256: digest };
}
async function askStable({ page, expectedUrl, hasNavigated, initialBytes, readLine, deadline }) {
  while (Date.now() < deadline) {
    await stablePng(page, expectedUrl, hasNavigated, initialBytes);
    const line = await readLine(Math.max(1, Math.min(POLL_MS, deadline - Date.now())));
    if (!line?.timedOut) return line;
  }
  return { timedOut: true };
}
async function runPageSequence({ page, cityStep, assertCanvasReady, mode = 'interactive', attemptId = 'offline-attempt',
  outputDir, readLine, timeoutMs = 60000, expectedUrl = page?.url(), hasNavigated = () => false,
  savePng = (file, bytes) => fs.writeFileSync(file, bytes, { flag: 'wx' }),
  journalWriter = appendDurableClickJournal, claimDispatch = claimDurableDispatch,
  releaseDispatch = releaseDurableDispatch }) {
  ensure(page && page.mouse && typeof page.screenshot === 'function', 'same existing Playwright page required');
  ensure(cityStep && typeof cityStep.runCityListStep === 'function', 'pinned runCityListStep unavailable');
  const events = [];
  const before = await cityStep.runCityListStep(page); events.push('city-before-png');
  ensure(before.verdict === 'READ_RETURNED' && Number.isInteger(before.reading?.count) && before.returnedToMap && before.turnUnchanged,
    `event-8813 pre-PNG public city-list read BLOCK: ${before.reason || before.verdict}`);
  ensure(!hasNavigated() && page.url() === expectedUrl, 'page changed after event-8813 pre-PNG read');
  const first = await stablePng(page, expectedUrl, hasNavigated); events.push('png-save');
  const pngPath = path.join(outputDir, 'map-review.png');
  savePng(pngPath, first.bytes);
  const report = { taskKey: TASK_KEY, attemptId, mode, pageUrl: expectedUrl,
    preClickCityCount: before.reading.count, preClickCityStep: before, map: { path: pngPath, bytes: first.bytes.length, sha256: first.sha256 },
    clickCount: 0, workflow: 'STOP', p8: 'HOLD', live: false, runtimeQualified: false, events };
  if (mode === 'diagnostic-png') {
    const second = await stablePng(page, expectedUrl, hasNavigated, first.bytes); events.push('png-sha-stability-check');
    report.stability = { firstSha256: first.sha256, secondSha256: second.sha256, stable: true };
    report.status = 'DIAGNOSTIC_PNG_ONLY';
    return report;
  }
  ensure(mode === 'interactive', 'unsupported point-review mode');
  ensure(typeof readLine === 'function', 'terminal input is required');
  process.stdout.write(`PNG saved: ${pngPath}\nattemptId=${attemptId}\nmapSha256=${first.sha256}\n`);
  process.stdout.write('Review the PNG, then type the selected canvas point as x,y. The program does not choose coordinates.\n');
  const deadline = Date.now() + timeoutMs;
  const pointLine = await askStable({ page, expectedUrl, hasNavigated, initialBytes: first.bytes, readLine, deadline });
  const point = parsePoint(pointLine);
  ensure(point && Number.isFinite(point.x) && Number.isFinite(point.y), 'missing or malformed human-selected point; zero clicks');
  events.push('human-point-input');
  await assertCanvasReady(page, point.x, point.y);
  await stablePng(page, expectedUrl, hasNavigated, first.bytes);
  process.stdout.write('To approve, manually type: APPROVE <attemptId> <mapSha256> <x>,<y>. No approval has been generated.\n');
  const approval = await askStable({ page, expectedUrl, hasNavigated, initialBytes: first.bytes, readLine, deadline });
  const expected = { attemptId, mapSha256: first.sha256, x: point.x, y: point.y };
  ensure(approvalMatches(approval, expected), 'missing, malformed, or mismatched human approval; zero clicks');
  events.push('human-full-tuple-approved');
  await assertCanvasReady(page, point.x, point.y);
  await stablePng(page, expectedUrl, hasNavigated, first.bytes);
  if (typeof page.mouse.click !== 'function') throw clickFailure('mouse.click unavailable; pre-call refusal, zero dispatches', 'REFUSED');
  const journalIntent = { taskKey: TASK_KEY, attemptId, state: 'INTENT', point: { x: point.x, y: point.y },
    mapSha256: first.sha256, createdUtc: new Date().toISOString() };
  try { journalWriter(outputDir, journalIntent); }
  catch (error) { throw clickFailure('durable exclusive click intent journal failed before dispatch; zero clicks', 'REFUSED', error); }
  let dispatchClaim;
  try { dispatchClaim = claimDispatch(outputDir, journalIntent); }
  catch (error) {
    try { journalWriter(outputDir, { ...journalIntent, state: 'REFUSED', updatedUtc: new Date().toISOString(),
      reason: 'dispatch claim unavailable; zero dispatches' }); } catch {}
    throw clickFailure('atomic dispatch claim unavailable before dispatch; zero clicks', 'REFUSED', error);
  }
  report.clickCount = 1; report.clickOutcome = 'UNKNOWN'; events.push('durable-exclusive-click-intent');
  try {
    await page.mouse.click(point.x, point.y, { button: 'left', clickCount: 1, delay: 50 });
  } catch (error) {
    try { journalWriter(outputDir, { ...journalIntent, state: 'UNKNOWN', updatedUtc: new Date().toISOString(),
      reason: 'mouse.click promise rejected after invocation; dispatch outcome cannot be inferred' }); }
    catch (journalError) { error.journalError = String(journalError?.message || journalError); }
    throw clickFailure('click outcome UNKNOWN after dispatch invocation; do not retry', 'UNKNOWN', error);
  }
  try { journalWriter(outputDir, { ...journalIntent, state: 'ACKNOWLEDGED', updatedUtc: new Date().toISOString() }); }
  catch (error) { throw clickFailure('click promise resolved but durable outcome journal failed; outcome UNKNOWN, do not retry', 'UNKNOWN', error); }
  try { releaseDispatch(dispatchClaim); }
  catch (error) { throw clickFailure('click was acknowledged but dispatch claim release failed; block future dispatches', 'UNKNOWN', error); }
  report.clickOutcome = 'ACKNOWLEDGED'; events.push('single-approved-map-click');
  let after;
  try { after = await cityStep.runCityListStep(page); events.push('city-after-optional-click'); }
  catch (error) { error.clickCount = 1; error.clickOutcome = 'ACKNOWLEDGED'; throw error; }
  if (!(after.verdict === 'READ_RETURNED' && Number.isInteger(after.reading?.count) && after.returnedToMap && after.turnUnchanged)) {
    const error = new Error(`BLOCK: event-8813 post-click public city-list read BLOCK: ${after.reason || after.verdict}`);
    error.clickCount = 1;
    error.clickOutcome = 'ACKNOWLEDGED';
    throw error;
  }
  report.postClickCityCount = after.reading.count;
  report.postClickCityStep = after;
  report.status = before.reading.count === 0 && after.reading.count === 1 ? 'FIRST_CITY_COUNT_OBSERVED' : 'COUNT_TRANSITION_NOT_CONFIRMED';
  return report;
}
async function runDiagnosticOnlyHost(env = process.env, outputRoot = path.resolve(__dirname, 'host-output')) {
  ensure(env.C22_HOST_FLOCK_HELD === '1', 'host must already hold shared flock');
  ensure(env.C22_DISPOSABLE_COPY_ID, 'host disposable copy id is required');
  ensure(typeof env.C22_DIAGNOSTIC_CDP_WS === 'string' && /^wss?:\/\//i.test(env.C22_DIAGNOSTIC_CDP_WS),
    'absolute host C22_DIAGNOSTIC_CDP_WS endpoint is required');
  ensure(typeof env.C22_DIAGNOSTIC_TARGET_URL === 'string' && /^https?:\/\//i.test(env.C22_DIAGNOSTIC_TARGET_URL),
    'exact already-open C22_DIAGNOSTIC_TARGET_URL is required');
  const timeoutMs = env.C22_RENDER_TIMEOUT_MS === undefined ? 12000 : Number(env.C22_RENDER_TIMEOUT_MS);
  ensure(Number.isInteger(timeoutMs) && timeoutMs >= 1000 && timeoutMs <= 60000, 'render timeout must be 1000..60000 ms');
  const diagnostic = loadPinnedModule(RENDER_DIAGNOSTIC_PATH, RENDER_DIAGNOSTIC_SHA256,
    ['runAttachedRenderDiagnostic'], 'render readiness diagnostic').mod;
  const hostOutputDir = path.resolve(outputRoot);
  fs.mkdirSync(hostOutputDir, { recursive: true });
  const attemptId = `C22-T04-RENDER-${new Date().toISOString().replace(/[-:.]/g, '')}-${crypto.randomBytes(8).toString('hex')}`;
  const outputDir = path.resolve(hostOutputDir, attemptId);
  fs.mkdirSync(outputDir, { recursive: false });
  let report;
  try {
    const observation = await diagnostic.runAttachedRenderDiagnostic({ endpoint: env.C22_DIAGNOSTIC_CDP_WS,
      expectedUrl: env.C22_DIAGNOSTIC_TARGET_URL, outputDir, timeoutMs });
    report = { taskKey: TASK_KEY, result: observation.ready ? 'RENDER_READY' : 'BLOCK_RENDER_NOT_READY',
      mode: 'diagnostic-only', attemptId, disposableCopyId: env.C22_DISPOSABLE_COPY_ID,
      createdUtc: new Date().toISOString(), workflow: 'STOP', p8: 'HOLD', live: false,
      runtimeQualified: false, ...observation };
  } catch (error) {
    report = { taskKey: TASK_KEY, result: 'BLOCK_RENDER_DIAGNOSTIC', status: 'RENDER_DIAGNOSTIC_BLOCK',
      mode: 'diagnostic-only', attemptId, disposableCopyId: env.C22_DISPOSABLE_COPY_ID,
      outputDir, reason: String(error?.message || error), workflow: 'STOP', p8: 'HOLD', live: false,
      runtimeQualified: false, clickCount: 0, approvalPath: false, mapStateEstablished: false };
  }
  fs.writeFileSync(path.join(outputDir, 'result.json'), `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' });
  return report;
}
async function runHost(args, env = process.env) {
  ensure(args.hostRun === true, 'explicit --host-run required');
  if (args.diagnosticOnly === true) return runDiagnosticOnlyHost(env);
  ensure(env.C22_HOST_FLOCK_HELD === '1', 'host must already hold shared flock');
  ensure(path.isAbsolute(env.C22_PLAYWRIGHT_MODULE || ''), 'absolute host C22_PLAYWRIGHT_MODULE required');
  ensure(env.C22_DISPOSABLE_COPY_ID, 'host disposable copy id required');
  const mode = args.diagnosticPng ? 'diagnostic-png' : 'interactive';
  const timeoutMs = validateTimeout(env.C22_POINT_TIMEOUT_MS);
  const baseline = loadBaseline();
  const hostOutputDir = path.resolve(__dirname, 'host-output');
  fs.mkdirSync(hostOutputDir, { recursive: true });
  assertNoUnresolvedClickAttempts(hostOutputDir);
  const ready = await prepareToLaunch(env);
  if (!ready.ok) return { taskKey: TASK_KEY, result: 'BLOCK', ...ready, workflow: 'STOP', p8: 'HOLD', live: false, runtimeQualified: false };
  let browser; let report; let page; let reader; let navigationChanged = false;
  const navigationListener = frame => { if (page && frame === page.mainFrame()) navigationChanged = true; };
  try {
    const pw = require(require.resolve(env.C22_PLAYWRIGHT_MODULE));
    ensure(pw?.chromium?.launch, 'Playwright chromium.launch unavailable');
    browser = await pw.chromium.launch({ channel: 'chrome', headless: true, chromiumSandbox: true,
      args: ['--mute-audio', '--disable-background-networking', '--disable-component-update', '--disable-sync', '--no-default-browser-check', '--no-first-run'] });
    const context = await browser.newContext({ serviceWorkers: 'block' });
    page = await context.newPage();
    await page.route('**/*', route => route.request().url().startsWith(`${ready.origin}/`) ? route.continue() : route.abort());
    const targetClient = await browser.newBrowserCDPSession();
    let targetId; let capture; let firstTurn;
    try {
      const { targetInfos } = await targetClient.send('Target.getTargets');
      const pages = browser.contexts().flatMap(ctx => ctx.pages()).map(item => ({ url: item.url(), page: item }));
      const binding = ready.apis.g32.checkBlankTarget(targetInfos, pages);
      if (!binding.ok) block(binding.reason);
      page = binding.page; targetId = binding.targetId;
      const cdp = await page.context().newCDPSession(page);
      try {
        await cdp.send('Page.enable');
        capture = await ready.apis.g32.captureBeforeNavigation({ cdp, page,
          gameUrl: `${ready.origin}/index.html`, targetId });
        if (!capture.ok) block(`original response capture: ${capture.reason}`);
      } finally { await cdp.detach().catch(() => {}); }
      firstTurn = await ready.apis.runUi14FirstTurn(page);
      ensure(firstTurn?.reachedFirstTurn === true, '8811 UI14 setup did not confirm the first-turn city-placement map');
      // Navigation tracking starts after the launcher has reached its intended
      // map; its own initial blank-to-game navigation is expected.
      page.on('framenavigated', navigationListener);
      const attemptId = `C22-T04-${new Date().toISOString().replace(/[-:.]/g, '')}-${crypto.randomBytes(8).toString('hex')}`;
      const outDir = path.resolve(__dirname, 'host-output', attemptId);
      fs.mkdirSync(outDir, { recursive: false });
      if (mode === 'interactive') reader = createConsoleReader();
      const cityStep = { runCityListStep: ready.apis.runCityListStep };
      const pointResult = await runPageSequence({ page, cityStep, assertCanvasReady: ready.apis.assertCanvasReady,
        mode, attemptId, outputDir: outDir, readLine: reader ? ms => reader.ask(ms) : undefined,
        timeoutMs, expectedUrl: page.url(), hasNavigated: () => navigationChanged,
        claimDispatch: claimDurableDispatch, releaseDispatch: releaseDurableDispatch });
      report = { ...pointResult, result: pointResult.status, createdUtc: new Date().toISOString(),
        disposableCopyId: env.C22_DISPOSABLE_COPY_ID, server: { host: '127.0.0.1', port: ready.port }, targetId,
        capture, firstTurn, baseline, buildPins: ready.build, apiPins: ready.apis.pins,
        chromeLaunched: true, chromeHeadless: true, audioMuted: true };
      fs.writeFileSync(path.join(outDir, 'result.json'), `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' });
    } finally { await targetClient.detach().catch(() => {}); }
  } catch (error) {
    report = { taskKey: TASK_KEY, result: 'BLOCK', status: 'BLOCK', reason: String(error?.message || error),
      clickCount: Number.isInteger(error?.clickCount) ? error.clickCount : (report?.clickCount || 0),
      clickOutcome: error?.clickOutcome || report?.clickOutcome || 'NOT_DISPATCHED',
      chromeLaunched: Boolean(browser), workflow: 'STOP', p8: 'HOLD', live: false, runtimeQualified: false };
  } finally {
    if (reader) reader.close();
    if (page) page.off('framenavigated', navigationListener);
    if (browser) await browser.close().catch(error => { report = { ...report, result: 'BLOCK', cleanupError: String(error.message || error) }; });
    await closeServer(ready.server).catch(error => { report = { ...report, result: 'BLOCK', cleanupError: String(error.message || error) }; });
  }
  return report;
}

module.exports = { BASELINE_PATH, BASELINE_SHA256, BUILD_PINS, CITY_STEP_PATH, CITY_STEP_SHA256,
  CLICK_DRIVER_PATH, CLICK_DRIVER_SHA256, G32_PATH, G32_SHA256, MAX_TIMEOUT_MS, MIN_TIMEOUT_MS,
  RENDER_DIAGNOSTIC_PATH, RENDER_DIAGNOSTIC_SHA256,
  TASK_KEY, UI14_PATH, UI14_SHA256, approvalMatches, closeServer, createConsoleReader, listenLoopback,
  loadApis, loadBaseline, parseArgs, parsePoint, preflight, prepareToLaunch, runDiagnosticOnlyHost, runHost, runPageSequence,
  appendDurableClickJournal, assertNoUnresolvedClickAttempts, claimDurableDispatch, clickFailure,
  readClickJournal, releaseDurableDispatch, sha256, stablePng, validateTimeout };

if (require.main === module) {
  try {
    const args = parseArgs(process.argv.slice(2));
    runHost(args).then(result => { process.stdout.write(`${JSON.stringify(result, null, 2)}\n`); if (!['FIRST_CITY_COUNT_OBSERVED', 'COUNT_TRANSITION_NOT_CONFIRMED', 'DIAGNOSTIC_PNG_ONLY', 'RENDER_READY_STABLE'].includes(result.status)) process.exitCode = 78; })
      .catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 78; });
  } catch (error) { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 78; }
}


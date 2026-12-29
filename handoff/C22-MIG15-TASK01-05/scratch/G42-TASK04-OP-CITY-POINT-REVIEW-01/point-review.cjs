'use strict';

// Human-gated, host-only point flow. This module never launches Chrome.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const readline = require('node:readline');

const TASK_KEY = 'C22/MIG15/TASK04/G42/OP/CITY-POINT-REVIEW/01';
const BASELINE_PATH = path.resolve(__dirname, '../host-8811-a.json');
const FLOW_EVIDENCE_PATH = path.resolve(__dirname, '../host-8595-a/result.json');
const FLOW_EVIDENCE_SHA256 = '6d3c2a1b243fd463d81e614bc23fc3b83404d49a16ecfd4cff8fe2c4dbffbb86';
const BASELINE_SHA256 = '4a5010bfd86323b020df308722d6fa2c65489aa3d2d4dc31b7828beb2b31d7fa';
const CLICK_DRIVER_PATH = path.resolve(__dirname, '../G40-TASK04-OP-FOUNDING-CLICK-DRIVER-01/founding-click-driver.cjs');
const CITY_STEP_PATH = path.resolve(__dirname, '../G41-TASK04-OP-CITY-COUNT-UI-01/city-count-ui.cjs');
const CITY_STEP_SHA256 = '9b5766b15926741c11a4a53ca649e7c4bd430bc9bdd375e7a6c339d83ed6f3a4';
const CLICK_DRIVER_SHA256 = 'd5c67946f36f6696fca51ad850f2946b9b85570e740843935c994c6dd67d0f86';
const MAX_TIMEOUT_MS = 120000;
const MIN_TIMEOUT_MS = 5000;
const POLL_MS = 250;
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

function check(ok, message) { if (!ok) throw new Error(`BLOCK: ${message}`); }
function loadBaseline(file = BASELINE_PATH) {
  const bytes = fs.readFileSync(file);
  const actual = sha256(bytes);
  check(actual === BASELINE_SHA256, `host-8811-a evidence hash mismatch (${actual})`);
  const evidence = JSON.parse(bytes.toString('utf8'));
  const city = evidence.cityList;
  check(city?.verdict === 'READ_RETURNED' && city?.reading?.count === 0 && city?.turnBefore === 1 &&
    city?.turnAfter === 1 && city?.returnedToMap === true && city?.mapClicked === false,
  'host-8811-a does not prove the required zero-city, turn-1, returned-map baseline');
  return { path: file, bytes: bytes.length, sha256: actual, copyId: evidence.disposableCopyId,
    cityCount: 0, turn: 1, returnedToMap: true };
}
function loadFlowEvidence(file = FLOW_EVIDENCE_PATH) {
  const bytes = fs.readFileSync(file);
  const actual = sha256(bytes);
  check(actual === FLOW_EVIDENCE_SHA256, `host-8595-a evidence hash mismatch (${actual})`);
  const evidence = JSON.parse(bytes.toString('utf8'));
  check(evidence.founding?.clicked === false && evidence.founding?.verdict === 'BLOCK_DIAGNOSTIC' &&
    evidence.pins?.action?.sha256 === CLICK_DRIVER_SHA256,
  'host-8595-a does not pin the no-click diagnostic and protected G40 point driver');
  return { path: file, bytes: bytes.length, sha256: actual, priorClick: false,
    driverSha256: evidence.pins.action.sha256, screenshotSha256: evidence.founding.diagnostic?.record?.screenshotSha256 || null };
}
function loadClickDriver(file = CLICK_DRIVER_PATH) {
  const bytes = fs.readFileSync(file);
  const actual = sha256(bytes);
  check(actual === CLICK_DRIVER_SHA256, `protected G40 point driver pin mismatch (${actual})`);
  const driver = require(file);
  check(typeof driver.assertCanvasReady === 'function' && typeof driver.parseVisibleCityCount === 'function',
    'protected G40 point driver exports are incomplete');
  return { driver, pin: { path: file, bytes: bytes.length, sha256: actual } };
}
function loadCityStep(file = CITY_STEP_PATH) {
  const bytes = fs.readFileSync(file);
  const actual = sha256(bytes);
  check(actual === CITY_STEP_SHA256, `public city-list step pin mismatch (${actual})`);
  const city = require(file);
  check(typeof city.runCityListStep === 'function', 'public city-list step export is unavailable');
  return { city, pin: { path: file, bytes: bytes.length, sha256: actual } };
}
function parseArgs(argv) {
  const out = {};
  const valued = new Set(['endpoint', 'page-url', 'x', 'y', 'timeout-ms']);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--host-run') { out.hostRun = true; continue; }
    if (!arg.startsWith('--') || !valued.has(arg.slice(2)) || !argv[i + 1] || argv[i + 1].startsWith('--')) throw new Error(`BLOCK: unknown or incomplete argument ${arg}`);
    out[arg.slice(2)] = argv[++i];
  }
  return out;
}
function validateArgs(args, env = process.env) {
  check(args.hostRun === true, 'explicit --host-run is required');
  check(env.C22_HOST_FLOCK_HELD === '1', 'host must already hold the shared C22 flock');
  check(path.isAbsolute(env.C22_PLAYWRIGHT_MODULE || ''), 'absolute host-provided C22_PLAYWRIGHT_MODULE is required');
  check(typeof args.endpoint === 'string' && /^https?:\/\//i.test(args.endpoint), 'existing host CDP --endpoint is required');
  check(typeof args['page-url'] === 'string' && /^https?:\/\//i.test(args['page-url']), 'exact open game --page-url is required');
  check(Number.isFinite(Number(args.x)) && Number.isFinite(Number(args.y)), 'reviewed map point --x and --y are required');
  const timeoutMs = args['timeout-ms'] === undefined ? 60000 : Number(args['timeout-ms']);
  check(Number.isInteger(timeoutMs) && timeoutMs >= MIN_TIMEOUT_MS && timeoutMs <= MAX_TIMEOUT_MS, `timeout must be ${MIN_TIMEOUT_MS}..${MAX_TIMEOUT_MS} ms`);
  return { x: Number(args.x), y: Number(args.y), timeoutMs };
}
function parsePublicCount(text) {
  if (typeof text !== 'string') return null;
  const patterns = [/(?:miasta\s+gracza|miasta\s+twoje|your\s+cities)\s*[:(]\s*(\d+)/i,
    /(?:miasta\s+gracza|miasta\s+twoje|your\s+cities)\s+(\d+)/i,
    /(?:^|\n)\s*(\d+)\s+(?:miasto|miasta|miast)\s*(?:$|\n)/i];
  for (const re of patterns) { const m = text.match(re); if (m) return Number(m[1]); }
  return null;
}
async function readPublicCount(page, cityStep) {
  const result = await cityStep.runCityListStep(page);
  check(result.verdict === 'READ_RETURNED' && Number.isInteger(result.reading?.count) && result.returnedToMap && result.turnUnchanged,
    `public city-list reread failed: ${result.reason || result.verdict}`);
  return { count: result.reading.count, text: result.reading.clue, result };
}
function approvalMatches(line, { attemptId, mapSha256, x, y }) {
  const expected = `APPROVE ${attemptId} ${mapSha256} ${x},${y}`;
  return typeof line === 'string' && line.trim() === expected;
}
async function waitForApproval({ page, expectedUrl, snapshot, attemptId, mapSha256, x, y, timeoutMs,
  readLine, hasNavigated = () => false, clock = () => Date.now(), sleep = ms => new Promise(resolve => setTimeout(resolve, ms)), pollMs = POLL_MS }) {
  const deadline = clock() + timeoutMs;
  while (clock() < deadline) {
    if (page.url() !== expectedUrl || hasNavigated()) return { approved: false, reason: 'page navigation/URL changed during approval wait' };
    let current;
    try { current = await page.screenshot({ type: 'png' }); }
    catch (error) { return { approved: false, reason: `map snapshot failed during approval wait: ${error.message}` }; }
    if (!Buffer.from(current).equals(Buffer.from(snapshot))) return { approved: false, reason: 'map PNG changed during approval wait' };
    const left = deadline - clock();
    const line = await readLine(Math.max(1, Math.min(pollMs, left)));
    if (line?.timedOut) continue;
    if (!approvalMatches(line, { attemptId, mapSha256, x, y })) return { approved: false, reason: 'human approval did not exactly match this attempt, map SHA, and point' };
    // Last map/page check immediately before returning to the sole click site.
    if (page.url() !== expectedUrl || hasNavigated()) return { approved: false, reason: 'page navigation/URL changed after approval' };
    current = await page.screenshot({ type: 'png' });
    if (!Buffer.from(current).equals(Buffer.from(snapshot))) return { approved: false, reason: 'map PNG changed after approval' };
    return { approved: true };
  }
  return { approved: false, reason: 'human approval timed out' };
}
function createConsoleReader(input = process.stdin, output = process.stdout) {
  const rl = readline.createInterface({ input, output, terminal: Boolean(input.isTTY && output.isTTY) });
  let pending = null;
  rl.on('line', line => { if (pending) { const resolve = pending; pending = null; resolve(line); } });
  return {
    ask: async waitMs => {
      if (pending) throw new Error('BLOCK: approval input is already pending');
      return new Promise(resolve => {
        let done = false;
        const finish = value => { if (done) return; done = true; clearTimeout(timer); if (pending === onLine) pending = null; resolve(value); };
        const onLine = line => finish(line);
        const timer = setTimeout(() => finish({ timedOut: true }), waitMs);
        pending = onLine;
      });
    },
    close: () => rl.close(),
  };
}
async function executeGate({ page, expectedUrl, snapshot, attemptId, mapSha256, x, y, timeoutMs, readLine, hasNavigated = () => false, click }) {
  let clicks = 0;
  const result = await waitForApproval({ page, expectedUrl, snapshot, attemptId, mapSha256, x, y, timeoutMs, readLine, hasNavigated });
  if (!result.approved) return { ...result, clicks };
  await click();
  clicks++;
  return { approved: true, clicks };
}
function uniqueAttemptId() { return `C22-T04-${new Date().toISOString().replace(/[-:.]/g, '')}-${crypto.randomBytes(8).toString('hex')}`; }
async function runHost(args, env = process.env) {
  const { x, y, timeoutMs } = validateArgs(args, env);
  const baseline = loadBaseline();
  const flowEvidence = loadFlowEvidence();
  const { driver, pin: driverPin } = loadClickDriver();
  const { city, pin: cityStepPin } = loadCityStep();
  const pw = require(env.C22_PLAYWRIGHT_MODULE);
  check(pw?.chromium?.connectOverCDP, 'Playwright chromium.connectOverCDP is unavailable');
  const browser = await pw.chromium.connectOverCDP(args.endpoint);
  const attemptId = uniqueAttemptId();
  const outDir = path.resolve(__dirname, 'host-output', attemptId);
  let reader;
  let page;
  let navigationChanged = false;
  const onNavigation = frame => { if (page && frame === page.mainFrame()) navigationChanged = true; };
  let report = { taskKey: TASK_KEY, attemptId, status: 'BLOCK', clickCount: 0, baseline, flowEvidence, driverPin, cityStepPin,
    workflow: 'STOP', p8: 'HOLD', live: false, runtimeQualified: false };
  try {
    fs.mkdirSync(outDir, { recursive: false });
    const pages = browser.contexts().flatMap(context => context.pages()).filter(candidate => candidate.url() === args['page-url']);
    check(pages.length === 1, `exact page URL must resolve to one already-open page; found ${pages.length}`);
    page = pages[0];
    page.on('framenavigated', onNavigation);
    report.pageUrl = page.url();
    const pointCheck = await driver.assertCanvasReady(page, x, y);
    const snapshot = Buffer.from(await page.screenshot({ type: 'png' }));
    const mapSha256 = sha256(snapshot);
    const mapPath = path.join(outDir, 'map-review.png');
    fs.writeFileSync(mapPath, snapshot, { flag: 'wx' });
    report.map = { path: mapPath, bytes: snapshot.length, sha256: mapSha256 };
    report.point = { x, y, canvasHitTest: pointCheck.hit };
    report.baselineCount = baseline.cityCount;
    process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, attemptId, mapPath, mapSha256, point: { x, y }, timeoutMs,
      notice: 'Review map-review.png. The program has issued no approval; the only accepted human input must bind this attempt, SHA, and point.' }, null, 2) + '\n');
    reader = createConsoleReader();
    const readLine = ms => reader.ask(ms);
    process.stdout.write(`Human approval window is open. To approve, manually enter: APPROVE ${attemptId} ${mapSha256} ${x},${y}. This is only an input format; the program does not issue or prefill an approval. Blank, mismatched input, timeout, page change, or PNG change aborts without a click.\n`);
    const gate = await waitForApproval({ page, expectedUrl: args['page-url'], snapshot, attemptId, mapSha256, x, y, timeoutMs, readLine, hasNavigated });
    report.approvalAccepted = gate.approved;
    if (!gate.approved) { report.reason = gate.reason; return report; }
    // Re-check the protected G40 canvas gate after approval, then check the exact PNG once more.
    report.point.canvasHitTestAfterApproval = (await driver.assertCanvasReady(page, x, y)).hit;
    const finalSnapshot = Buffer.from(await page.screenshot({ type: 'png' }));
    if (sha256(finalSnapshot) !== mapSha256) { report.approvalAccepted = false; report.reason = 'map PNG changed immediately before click'; return report; }
    const clicked = { count: 0 };
    await page.mouse.click(x, y, { button: 'left', clickCount: 1, delay: 50 });
    clicked.count = 1;
    report.clickCount = 1;
    const deadline = Date.now() + 12000;
    let after;
    do {
      after = await readPublicCount(page, city);
      if (after.count === 1) break;
      await page.waitForTimeout(250);
    } while (Date.now() < deadline);
    report.postCount = after;
    report.status = after.count === 1 ? 'FIRST_CITY_CONFIRMED' : 'NO_COUNT_INCREASE';
    report.reason = after.count === 1 ? null : `public city count did not show 0→1; saw ${after.count}`;
  } catch (error) {
    report.reason = String(error?.message || error);
  } finally {
    if (reader) reader.close();
    if (page) page.off('framenavigated', onNavigation);
    await browser.close().catch(() => {});
    try {
      const reportPath = path.join(outDir, 'result.json');
      fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, { flag: 'wx' });
      report.reportPath = reportPath;
    } catch (error) { report.reportWriteError = String(error?.message || error); }
    // The host owns the Chrome process and page; do not close or navigate them.
    // Playwright CDP connection disposal is intentionally left to process exit.
  }
  return report;
}
if (require.main === module) {
  try {
    const args = parseArgs(process.argv.slice(2));
    runHost(args).then(result => { process.stdout.write(`${JSON.stringify(result, null, 2)}\n`); if (!['FIRST_CITY_CONFIRMED', 'NO_COUNT_INCREASE'].includes(result.status)) process.exitCode = 78; })
      .catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 78; });
  } catch (error) { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 78; }
}
module.exports = { BASELINE_PATH, BASELINE_SHA256, CLICK_DRIVER_PATH, CLICK_DRIVER_SHA256, MAX_TIMEOUT_MS, MIN_TIMEOUT_MS,
  TASK_KEY, approvalMatches, createConsoleReader, executeGate, loadBaseline, loadClickDriver, loadFlowEvidence, loadCityStep, parseArgs, parsePublicCount,
  readPublicCount, runHost, validateArgs, waitForApproval };


















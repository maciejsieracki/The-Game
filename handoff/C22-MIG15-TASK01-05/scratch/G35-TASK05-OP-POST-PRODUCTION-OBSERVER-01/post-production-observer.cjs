'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const KEY = 'C22/MIG15/TASK05/G35/OP/POST-PRODUCTION-OBSERVER/01';
const fail = message => { throw new Error(message); };
const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();

// This function is serialized into the already-running host page. It reads
// public DOM labels/attributes only; it does not inspect application state.
function readPublicPanel() {
  const visible = element => Boolean(element && element.getClientRects().length);
  const panelHeadings = [...document.querySelectorAll('h1,h2,h3,[role="heading"]')]
    .filter(visible).map(element => (element.textContent || '').replace(/\s+/g, ' ').trim());
  const queueRows = [...document.querySelectorAll('.qitem[data-recruit-idx]')]
    .filter(visible).map(element => ({
      position: Number(element.getAttribute('data-recruit-idx')),
      visibleId: (element.getAttribute('aria-label') || element.textContent || '').replace(/\s+/g, ' ').trim(),
    }));
  const generals = [...document.querySelectorAll('[data-erp="gen"][aria-pressed]')]
    .filter(visible).map(element => ({
      id: element.getAttribute('data-gen'),
      label: (element.getAttribute('aria-label') || element.textContent || '').replace(/\s+/g, ' ').trim(),
      selected: element.getAttribute('aria-pressed') === 'true',
    }));
  return { panelHeadings, queueRows, generals };
}

function validateSnapshot(snapshot, expected, label) {
  if (!snapshot || !Array.isArray(snapshot.panelHeadings) || !Array.isArray(snapshot.queueRows) || !Array.isArray(snapshot.generals)) {
    fail(`BLOCK: ${label} lacks public DOM snapshot fields`);
  }
  if (snapshot.panelHeadings.filter(x => clean(x) === clean(expected.city)).length !== 1) {
    fail(`FAIL: ${label} does not uniquely show bound city ${JSON.stringify(expected.city)}`);
  }
  const leaders = snapshot.generals.filter(item => item && item.selected);
  if (leaders.length !== 1 || !clean(leaders[0].id) || clean(leaders[0].label) !== clean(expected.leaderLabel) || clean(leaders[0].id) !== clean(expected.leaderId)) {
    fail(`FAIL: ${label} selected leader differs from pre-production binding`);
  }
  if (!Array.isArray(snapshot.queueRows) || snapshot.queueRows.some((row, i) => row.position !== i + 1 || !clean(row.visibleId))) {
    fail(`BLOCK: ${label} queue rows are absent, ambiguous, or non-contiguous`);
  }
  return true;
}

function bindBefore(snapshot, expected) {
  if (!expected || !clean(expected.city) || !clean(expected.productionRow)) fail('BLOCK: expected city and productionRow are required');
  if (!snapshot || !Array.isArray(snapshot.panelHeadings) || !Array.isArray(snapshot.queueRows) || !Array.isArray(snapshot.generals)) fail('BLOCK: pre-production public DOM snapshot fields missing');
  if (snapshot.panelHeadings.filter(x => clean(x) === clean(expected.city)).length !== 1) fail('BLOCK: pre-production city is not uniquely visible');
  const matches = snapshot.queueRows.filter(row => clean(row.visibleId) === clean(expected.productionRow));
  if (matches.length !== 1 || matches[0].position < 1) fail('BLOCK: production queue row is not uniquely visible before production');
  if (matches[0].position !== 1) fail('BLOCK: bound production row is not at the head of the public queue');
  const leaders = snapshot.generals.filter(item => item && item.selected);
  if (leaders.length !== 1 || !clean(leaders[0].id) || !clean(leaders[0].label)) fail('BLOCK: pre-production selected leader is absent or ambiguous');
  return {
    city: clean(expected.city),
    productionRow: clean(matches[0].visibleId),
    productionPosition: matches[0].position,
    expectedRemainingQueue: snapshot.queueRows.slice(1).map(row => clean(row.visibleId)),
    leaderId: clean(leaders[0].id),
    leaderLabel: clean(leaders[0].label),
  };
}

function validateTrace(trace) {
  if (!trace || trace.taskKey !== KEY) fail('BLOCK: trace task key mismatch');
  const bound = trace.bound;
  if (!bound || !clean(bound.city) || !clean(bound.productionRow) || !clean(bound.leaderId) || !clean(bound.leaderLabel)) fail('BLOCK: bound pre-production identity missing');
  for (const phase of ['afterProduction', 'afterReload']) validateSnapshot(trace[phase], bound, phase);
  if (trace.afterProduction.queueRows.some(row => clean(row.visibleId) === clean(bound.productionRow))) fail('FAIL: marked production queue row is still visible after production');
  if (trace.afterReload.queueRows.some(row => clean(row.visibleId) === clean(bound.productionRow))) fail('FAIL: marked production queue row reappeared after reload');
  for (const phase of ['afterProduction', 'afterReload']) {
    const actual = trace[phase].queueRows.map(row => clean(row.visibleId));
    if (JSON.stringify(actual) !== JSON.stringify(bound.expectedRemainingQueue)) fail(`FAIL: ${phase} remaining queue intent differs from pre-production tail`);
  }
  return { taskKey: KEY, verdict: 'PUBLIC_OBSERVATION_PASS', bound, phases: ['beforeProduction', 'afterProduction', 'afterReload'] };
}

function testOffline() {
  const before = {
    panelHeadings: ['City A'],
    queueRows: [{ position: 1, visibleId: 'Swordsman' }, { position: 2, visibleId: 'Archer' }],
    generals: [{ id: 'gen-a', label: 'General Ada', selected: true }],
  };
  const bound = bindBefore(before, { city: 'City A', productionRow: 'Swordsman' });
  const after = {
    panelHeadings: ['City A'], queueRows: [{ position: 1, visibleId: 'Archer' }],
    generals: [{ id: 'gen-a', label: 'General Ada', selected: true }],
  };
  validateTrace({ taskKey: KEY, bound, afterProduction: after, afterReload: after });
  let leaderRejected = false;
  try { validateTrace({ taskKey: KEY, bound, afterProduction: { ...after, generals: [{ id: 'gen-b', label: 'General Boudica', selected: true }] }, afterReload: after }); }
  catch (error) { leaderRejected = /^FAIL: afterProduction selected leader/.test(error.message); }
  if (!leaderRejected) fail('offline test failed to reject changed leader');
  let lostIntentRejected = false;
  try { validateTrace({ taskKey: KEY, bound, afterProduction: { ...after, queueRows: [] }, afterReload: after }); }
  catch (error) { lostIntentRejected = /^FAIL: afterProduction remaining queue intent/.test(error.message); }
  if (!lostIntentRejected) fail('offline test failed to reject lost queue intent');
  return { taskKey: KEY, verdict: 'OFFLINE_PASS', checks: ['changed leader rejected', 'lost queue intent rejected', 'valid synthetic trace accepted'], browserUsed: false };
}

function requireEnv(name) {
  const value = process.env[name];
  if (!value) fail(`BLOCK: missing ${name}`);
  return value;
}

function loadPlaywright() {
  const modulePath = requireEnv('C22_PLAYWRIGHT_MODULE');
  if (!path.isAbsolute(modulePath)) fail('BLOCK: C22_PLAYWRIGHT_MODULE must be an absolute host-provided path');
  const pw = require(require.resolve(modulePath));
  if (!pw.chromium || typeof pw.chromium.connectOverCDP !== 'function') fail('BLOCK: host Playwright module lacks chromium.connectOverCDP');
  return pw;
}

function capture(page) { return page.evaluate(readPublicPanel); }
function snapshotMatchesProductionGone(snapshot, bound) {
  validateSnapshot(snapshot, bound, 'afterProduction');
  return !snapshot.queueRows.some(row => clean(row.visibleId) === clean(bound.productionRow));
}

async function hostRun() {
  const endpoint = requireEnv('C22_CDP_ENDPOINT');
  const expected = { city: requireEnv('C22_EXPECTED_CITY'), productionRow: requireEnv('C22_EXPECTED_PRODUCTION_ROW') };
  const pw = loadPlaywright();
  const browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
  try {
    const pages = browser.contexts().flatMap(context => context.pages());
    const page = pages.find(candidate => /\/gra\//.test(candidate.url()));
    if (!page) fail('BLOCK: no already-open public game tab matching /gra/ on host Chrome');
    const before = await capture(page);
    const bound = bindBefore(before, expected);
    const deadline = Date.now() + 180000;
    let afterProduction;
    while (Date.now() < deadline) {
      await page.waitForTimeout(1000);
      const current = await capture(page);
      if (snapshotMatchesProductionGone(current, bound)) { afterProduction = current; break; }
    }
    if (!afterProduction) fail('BLOCK: public production queue row did not disappear within 180 seconds; no completion inferred');
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(3000);
    const afterReload = await capture(page);
    const trace = { taskKey: KEY, captureMode: 'public-readonly', utc: new Date().toISOString(), bound, beforeProduction: before, afterProduction, afterReload };
    const verdict = validateTrace(trace);
    const outDir = path.resolve(__dirname);
    const output = path.resolve(process.env.C22_POST_PRODUCTION_OUTPUT || path.join(outDir, 'host-result.json'));
    if (!output.startsWith(outDir + path.sep)) fail('BLOCK: output must remain inside this new task directory');
    fs.writeFileSync(output, JSON.stringify({ ...trace, verdict }, null, 2) + '\n', { flag: 'wx' });
    process.stdout.write(JSON.stringify({ ...verdict, output, outputBytes: fs.statSync(output).size, outputSha256: crypto.createHash('sha256').update(fs.readFileSync(output)).digest('hex') }, null, 2) + '\n');
  } finally { await browser.close(); }
}

if (require.main === module) {
  try {
    if (process.argv.includes('--offline-test')) process.stdout.write(JSON.stringify(testOffline(), null, 2) + '\n');
    else if (process.argv.includes('--host-run')) hostRun().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 2; });
    else { process.stderr.write('Usage: node post-production-observer.cjs --offline-test | --host-run\n'); process.exitCode = 2; }
  } catch (error) { process.stderr.write(`${error.message}\n`); process.exitCode = 1; }
}

module.exports = { KEY, readPublicPanel, bindBefore, validateSnapshot, validateTrace, testOffline };

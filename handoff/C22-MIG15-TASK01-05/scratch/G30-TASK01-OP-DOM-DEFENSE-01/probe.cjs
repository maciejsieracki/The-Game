'use strict';

// Host-run, read-only public DOM probe. It attaches to existing Chrome and never
// launches a browser, writes game state, injects fixture data, or reads globals.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK01/G30/OP/PUBLIC-OFFER-DOM-PROBE/DEFENSE-01';
const BUILD_ID = 'cfbe-task14-6d5853d1';
const BUILD_DIR = process.env.C22_BUILD_DIR || path.resolve(__dirname, '../host-task14-cfbe3ae0-02');
const BUILD_PINS = [
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
];
const OFFER_SELECTOR = '.civ-ihd-item[data-id]';
const EVENT_SELECTOR = '.sp-event[data-id]';
const OLD_ACTION_SELECTOR = '.sp-act-btn[data-sp-act]';

// These are the exact callbacks passed to Playwright evaluateAll. Keep them
// closure-free so Playwright can serialize them into the page context.
function visibleRowsCallback(elements) {
  return elements
    .filter(el => el.isConnected && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden')
    .map(el => el.getAttribute('data-id'));
}
function oldActionsCallback(elements) {
  return elements
    .filter(el => el.isConnected && el.getClientRects().length > 0)
    .map(el => ({ id: el.getAttribute('data-sp-act'), label: (el.innerText || el.textContent || '').trim() }));
}

const sha256 = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
function verifyBuild() {
  return BUILD_PINS.map(pin => {
    const file = path.join(BUILD_DIR, pin.name);
    if (!fs.existsSync(file)) throw new Error(`BLOCK: missing pinned build file ${pin.name}`);
    const actual = { name: pin.name, bytes: fs.statSync(file).size, sha256: sha256(file) };
    if (actual.bytes !== pin.bytes || actual.sha256 !== pin.sha256) throw new Error(`BLOCK: pin mismatch for ${pin.name}`);
    return actual;
  });
}

function compareIdSets(offers, events, expectedId) {
  const normalize = values => values.filter(v => typeof v === 'string' && v.length > 0);
  const offerIds = normalize(offers);
  const eventIds = normalize(events);
  if (!expectedId) return { ok: false, reason: 'missing expected ID' };
  const offerCount = offerIds.filter(id => id === expectedId).length;
  const eventCount = eventIds.filter(id => id === expectedId).length;
  if (offerCount !== 1) return { ok: false, reason: offerCount === 0 ? 'offer ID missing' : 'duplicate offer ID', offerCount, eventCount };
  if (eventCount !== 1) return { ok: false, reason: eventCount === 0 ? 'event ID missing' : 'duplicate event ID', offerCount, eventCount };
  return { ok: true, offerCount, eventCount, id: expectedId };
}

async function readVisibleRows(page, selector) {
  return page.locator(selector).evaluateAll(visibleRowsCallback);
}

async function hostRun() {
  const report = { taskKey: TASK_KEY, mode: 'attached-approved-host-chrome-public-dom-read-only', startedUtc: new Date().toISOString(), verdict: 'BLOCK', buildId: BUILD_ID, buildFiles: [], ids: null, oldAction: null, reason: null };
  const outDir = path.join(__dirname, 'runs', new Date().toISOString().replace(/[-:.]/g, '') + '-' + crypto.randomBytes(4).toString('hex'));
  fs.mkdirSync(outDir, { recursive: false });
  report.outputDir = outDir;
  const save = () => fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  let browser;
  try {
    if (process.env.C22_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: C22_HOST_FLOCK_HELD=1 required while shared host flock is held');
    const endpoint = process.env.C22_CDP_ENDPOINT;
    if (!endpoint) throw new Error('BLOCK: set C22_CDP_ENDPOINT to existing approved host Chrome CDP endpoint');
    const expectedId = process.env.C22_EXPECTED_OFFER_ID;
    if (!expectedId) throw new Error('BLOCK: set C22_EXPECTED_OFFER_ID to the disposable fixture offer ID recorded before observation');
    report.buildFiles = verifyBuild();
    const pw = require('playwright-core');
    if (require('playwright-core/package.json').version !== '1.56.1') throw new Error('BLOCK: playwright-core version mismatch; expected 1.56.1');
    browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
    const pages = browser.contexts().flatMap(context => context.pages());
    const page = pages.find(candidate => /^http:\/\/(127\.0\.0\.1|localhost):/.test(candidate.url()));
    if (!page) throw new Error('BLOCK: no already-open loopback game tab in approved Chrome');
    report.pageOrigin = new URL(page.url()).origin;
    const offers = await readVisibleRows(page, OFFER_SELECTOR);
    const events = await readVisibleRows(page, EVENT_SELECTOR);
    if (!offers.length) throw new Error('BLOCK: no visible .civ-ihd-item[data-id]; open ordinary diplomacy inbox for the disposable fixture');
    if (!events.length) throw new Error('BLOCK: no visible .sp-event[data-id]; open ordinary side panel with the fixture journal item');
    report.ids = { offerIds: offers, eventIds: events, comparison: compareIdSets(offers, events, expectedId) };
    const oldActions = await page.locator(OLD_ACTION_SELECTOR).evaluateAll(oldActionsCallback);
    report.oldAction = { selector: OLD_ACTION_SELECTOR, visibleCount: oldActions.length, rows: oldActions,
      rejectedAsIdentitySource: true, comparisonUnaffected: report.ids.comparison.ok };
    if (!report.ids.comparison.ok) {
      report.verdict = 'FAIL';
      report.reason = report.ids.comparison.reason;
    } else {
      report.verdict = 'PASS';
      report.reason = 'exactly one visible offer row and one visible journal row carried the expected fixture ID; old action buttons were read-only and excluded from identity matching';
    }
  } catch (error) {
    report.reason = error.message;
  } finally {
    if (browser) await browser.close();
    report.finishedUtc = new Date().toISOString();
    save();
  }
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  if (report.verdict !== 'PASS') process.exitCode = report.verdict === 'FAIL' ? 1 : 2;
}

function contractCheck() {
  for (const [name, offers, events, want] of [
    ['single expected match', ['x'], ['x'], true],
    ['duplicate offer rejected', ['x', 'x'], ['x'], false],
    ['duplicate event rejected', ['x'], ['x', 'x'], false],
    ['empty offer ID rejected', [''], ['x'], false],
    ['empty event ID rejected', ['x'], [''], false],
    ['missing event rejected', ['x'], [], false],
  ]) {
    const got = compareIdSets(offers, events, 'x').ok;
    if (got !== want) throw new Error(`FAIL: ${name}`);
  }
  const vm = require('node:vm');
  const serializedRows = vm.runInNewContext(`(${visibleRowsCallback.toString()})`, {
    getComputedStyle: () => ({ visibility: 'visible' }),
  });
  const fixtureElement = { isConnected: true, getClientRects: () => [1], getAttribute: name => name === 'data-id' ? 'offer-42' : null,
    innerText: 'VISIBLE OFFER TITLE', textContent: 'VISIBLE OFFER TITLE' };
  const serializedIds = serializedRows([fixtureElement]);
  if (serializedIds.length !== 1 || serializedIds[0] !== 'offer-42' || serializedIds[0] === fixtureElement.innerText) {
    throw new Error('FAIL: serialized evaluateAll callback must return data-id attribute, not visible text');
  }
  const serializedOldActions = vm.runInNewContext(`(${oldActionsCallback.toString()})`)([
    { isConnected: true, getClientRects: () => [1], getAttribute: () => 'offer-42', innerText: 'OLD BUTTON LABEL', textContent: 'OLD BUTTON LABEL' },
  ]);
  if (compareIdSets(['offer-42'], [], 'offer-42').ok || serializedOldActions[0].label !== 'OLD BUTTON LABEL') {
    throw new Error('FAIL: present old button must not fill a missing event row');
  }
  const source = fs.readFileSync(__filename, 'utf8');
  for (const token of ['connectOverCDP', OFFER_SELECTOR, EVENT_SELECTOR, OLD_ACTION_SELECTOR, 'compareIdSets', 'visibleRowsCallback', 'oldActionsCallback']) {
    if (!source.includes(token)) throw new Error(`FAIL: missing contract token ${token}`);
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, verdict: 'OFFLINE_CONTRACT_OK', chromeLaunched: false,
    tests: ['single expected match PASS', 'duplicate offer rejected PASS', 'duplicate event rejected PASS', 'empty offer ID rejected PASS', 'empty event ID rejected PASS', 'missing event rejected with old button present PASS', 'evaluateAll callback serialization PASS', 'data-id distinguished from visible text PASS'], buildFiles: verifyBuild() }, null, 2) + '\n');
}

if (require.main === module) {
  if (process.argv.includes('--contract-check')) contractCheck();
  else if (process.argv.includes('--host-run')) hostRun().catch(error => { process.stderr.write(error.stack + '\n'); process.exitCode = 2; });
  else { process.stderr.write('Usage: node probe.cjs --contract-check | --host-run\n'); process.exitCode = 2; }
}

module.exports = { compareIdSets, visibleRowsCallback, oldActionsCallback, OFFER_SELECTOR, EVENT_SELECTOR, OLD_ACTION_SELECTOR };

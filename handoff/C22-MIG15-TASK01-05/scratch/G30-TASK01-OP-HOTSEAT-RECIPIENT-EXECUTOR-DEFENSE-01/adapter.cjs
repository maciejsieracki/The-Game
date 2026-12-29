'use strict';

// Host-only Playwright adapter. It attaches to an existing approved Chrome tab
// and acts through the public UI. It never launches Chrome or calls game APIs.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK01/G30/OP/HOTSEAT-RECIPIENT-EXECUTOR/DEFENSE-01';
const PREDECESSOR = {
  seq: 7769,
  taskKey: 'C22/MIG15/TASK01/G30/OP/HOTSEAT-RECIPIENT-SWITCH/01',
  resultSha256: 'b9a2478db09b4edc05f6ab7b14a52df8e9b98f04f7482dc243f2d21969775c64',
  status: 'BLOCK_NO_RUNTIME',
  integrated: false,
};
const BUILD_INDEX_SHA256 = '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26';
const PLAYWRIGHT_VERSION = '1.56.1';
const BUILD_DIR = process.env.C22_BUILD_DIR || path.resolve(__dirname, '../host-task14-cfbe3ae0-02');
const BUILD_PINS = [
  { name: 'index.html', bytes: 21656369, sha256: BUILD_INDEX_SHA256 },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
];

const normalize = value => String(value ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim().toLocaleLowerCase('pl-PL');
const same = (left, right) => normalize(left) !== '' && normalize(left) === normalize(right);

function parseHandoffText(fromText, toText) {
  const fromSuffix = ' zakończył turę';
  const toPrefix = 'przekazanie kontroli:';
  const fromNormalized = normalize(fromText);
  const toNormalized = normalize(toText);
  if (!fromNormalized.endsWith(fromSuffix)) return { ok: false, reason: 'public handoff from-label is missing or not a turn-handoff label' };
  if (!toNormalized.startsWith(toPrefix)) return { ok: false, reason: 'public handoff target label is missing' };
  return {
    ok: true,
    fromLabel: String(fromText).trim().replace(/\s+zakończył turę\s*$/i, '').trim(),
    toLabel: String(toText).trim().replace(/^przekazanie kontroli:\s*/i, '').trim(),
  };
}

function verifyHandoff(fromText, toText, expectedPrevious, expectedRecipient) {
  const parsed = parseHandoffText(fromText, toText);
  if (!parsed.ok) return { verified: false, status: 'BLOCK', reason: parsed.reason };
  if (!expectedPrevious || !expectedRecipient || same(expectedPrevious, expectedRecipient)) {
    return { verified: false, status: 'BLOCK', reason: 'distinct expected previous and recipient seat labels are required' };
  }
  if (same(parsed.fromLabel, parsed.toLabel)) {
    return { verified: false, status: 'BLOCK', reason: 'no public seat change was observed' };
  }
  if (!same(parsed.fromLabel, expectedPrevious)) {
    return { verified: false, status: 'BLOCK', reason: 'handoff previous-seat label does not match the disposable copy setup' };
  }
  if (!same(parsed.toLabel, expectedRecipient)) {
    return { verified: false, status: 'BLOCK', reason: 'visible handoff recipient does not match the expected recipient' };
  }
  return { verified: true, status: 'PASS', fromLabel: parsed.fromLabel, recipientLabel: parsed.toLabel };
}

function canOpenInbox({ handoffVerified, handoffOverlayHidden, inboxButtonVisible }) {
  return handoffVerified === true && handoffOverlayHidden === true && inboxButtonVisible === true;
}

function uniqueVisibleHeading(records, prefix, label) {
  const wanted = normalize(prefix);
  const matches = Array.isArray(records) ? records.filter(record => normalize(record.text).startsWith(wanted)) : [];
  if (matches.length !== 1) return { ok: false, reason: `${label} must have exactly one matching heading` };
  if (matches[0].visible !== true) return { ok: false, reason: `${label} heading exists but is hidden` };
  if (!String(matches[0].text ?? '').trim()) return { ok: false, reason: `${label} heading is empty` };
  return { ok: true, text: String(matches[0].text).trim() };
}

function compareServedBuild(served) {
  if (!Array.isArray(served) || served.length !== BUILD_PINS.length) return { ok: false, reason: 'served build response set is incomplete' };
  const files = [];
  for (const pin of BUILD_PINS) {
    const got = served.find(file => file && file.name === pin.name);
    if (!got || got.bytes !== pin.bytes || got.sha256 !== pin.sha256) return { ok: false, reason: `served bytes do not match pin for ${pin.name}` };
    files.push({ name: got.name, bytes: got.bytes, sha256: got.sha256 });
  }
  return { ok: true, files };
}

async function uniqueVisibleLocator(locator, label) {
  const count = await locator.count();
  if (count !== 1) return { ok: false, reason: `${label} must have exactly one DOM node; found ${count}` };
  if (!(await locator.isVisible())) return { ok: false, reason: `${label} is hidden` };
  return { ok: true, locator };
}

async function uniqueEnabledVisibleLocator(locator, label) {
  const found = await uniqueVisibleLocator(locator, label);
  if (!found.ok) return found;
  if (!(await locator.isEnabled())) return { ok: false, reason: `${label} is disabled` };
  return found;
}

async function uniqueVisibleText(locator, label) {
  const found = await uniqueVisibleLocator(locator, label);
  if (!found.ok) return found;
  const text = await locator.textContent();
  if (typeof text !== 'string' || !text.trim()) return { ok: false, reason: `${label} has no text` };
  return { ok: true, text: text.trim() };
}

async function servedBuildFromPage(page) {
  const currentUrl = new URL(page.url());
  if (!['127.0.0.1', 'localhost'].includes(currentUrl.hostname)) throw new Error('BLOCK: served build must come from the same loopback host tab');
  const files = [];
  for (const pin of BUILD_PINS) {
    const url = new URL(pin.name, currentUrl).toString();
    const response = await page.context().request.get(url, { timeout: 15000 });
    if (!response.ok()) throw new Error(`BLOCK: loopback server returned ${response.status()} for ${pin.name}`);
    const body = await response.body();
    files.push({ name: pin.name, bytes: body.length, sha256: crypto.createHash('sha256').update(body).digest('hex') });
  }
  const checked = compareServedBuild(files);
  if (!checked.ok) throw new Error(`BLOCK: ${checked.reason}`);
  return checked.files;
}

async function runHandoffToInbox(io, expected) {
  const visibleHandoff = await io.readHandoff();
  if (!visibleHandoff) return { status: 'BLOCK', openedInbox: false, reason: 'normal UI handoff overlay is absent; seat change is unconfirmed' };
  const handoff = verifyHandoff(visibleHandoff.fromText, visibleHandoff.toText, expected.previousSeat, expected.recipientSeat);
  if (!handoff.verified) return { status: 'BLOCK', openedInbox: false, reason: handoff.reason, handoff };

  await io.continueHandoff();
  const handoffOverlayHidden = await io.handoffOverlayHidden();
  const inboxButtonVisible = await io.inboxButtonVisible();
  if (!canOpenInbox({ handoffVerified: handoff.verified, handoffOverlayHidden, inboxButtonVisible })) {
    return { status: 'BLOCK', openedInbox: false, reason: 'inbox gate failed: recipient unconfirmed, handoff overlay visible, or inbox control unavailable', handoff };
  }
  await io.openInbox();
  return { status: 'OPENED', openedInbox: true, handoff };
}

function digest(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function verifyBuild() {
  return BUILD_PINS.map(pin => {
    const file = path.join(BUILD_DIR, pin.name);
    if (!fs.existsSync(file)) throw new Error(`BLOCK: pinned build input missing: ${pin.name}`);
    const got = { name: pin.name, bytes: fs.statSync(file).size, sha256: digest(file) };
    if (got.bytes !== pin.bytes || got.sha256 !== pin.sha256) throw new Error(`BLOCK: pinned build mismatch: ${pin.name}`);
    return got;
  });
}
function makeRunDir() {
  const root = path.join(__dirname, 'runs');
  fs.mkdirSync(root, { recursive: true });
  const suffix = crypto.randomBytes(4).toString('hex');
  const stamp = new Date().toISOString().replace(/[-:.]/g, '');
  const outDir = path.join(root, `${stamp}-${suffix}`);
  fs.mkdirSync(outDir, { recursive: false });
  return outDir;
}
function loadPlaywright() {
  const names = [process.env.C22_PLAYWRIGHT_MODULE, 'playwright-core', 'playwright'].filter(Boolean);
  for (const name of names) {
    try {
      const resolved = require.resolve(name);
      const mod = require(resolved);
      const pkgPath = path.join(path.dirname(resolved), 'package.json');
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      if (pkg.version !== PLAYWRIGHT_VERSION) throw new Error(`Playwright ${pkg.version}; expected ${PLAYWRIGHT_VERSION}`);
      return mod;
    } catch { /* try the next already-installed host module name */ }
  }
  throw new Error(`BLOCK: host Node cannot resolve Playwright ${PLAYWRIGHT_VERSION}; no installation or browser launch attempted`);
}
function contractCheck() {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
  if (manifest.dependencies['playwright-core'] !== PLAYWRIGHT_VERSION) throw new Error('BLOCK: package.json Playwright pin mismatch');
  const localBuildFiles = verifyBuild();
  const source = fs.readFileSync(__filename, 'utf8');
  for (const token of ['connectOverCDP', 'button.end-turn[data-end]', '.hot-seat-handoff-overlay', '.hsh-to', 'button.tb.inter-human[data-act="interhuman"]', '.civ-ihd-overlay', 'context().request.get', 'uniqueVisibleHeading']) {
    if (!source.includes(token)) throw new Error(`BLOCK: adapter source lacks public UI guard ${token}`);
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', chromeLaunched: false, localBuildFiles, servedBuildVerified: false, predecessor: PREDECESSOR }, null, 2) + '\n');
}

async function hostRun() {
  const report = {
    taskKey: TASK_KEY,
    predecessor: PREDECESSOR,
    startedUtc: new Date().toISOString(),
    buildIndexSha256: BUILD_INDEX_SHA256,
    status: 'BLOCK',
    inboxOpenAttempted: false,
    openedInbox: false,
    offerCreated: false,
    handoff: null,
    inbox: null,
    servedBuildFiles: null,
    reason: null,
  };
  const outDir = makeRunDir();
  report.outputDir = outDir;
  const save = () => fs.writeFileSync(path.join(outDir, 'observation.json'), JSON.stringify(report, null, 2) + '\n');
  let browser;
  try {
    if (process.env.C22_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: require an already-held host flock');
    if (!process.env.C22_CDP_ENDPOINT) throw new Error('BLOCK: set C22_CDP_ENDPOINT to an already-running approved host Chrome CDP endpoint');
    if (!process.env.C22_DISPOSABLE_COPY_ID) throw new Error('BLOCK: set C22_DISPOSABLE_COPY_ID for the separate disposable game copy');
    const previousSeat = process.env.C22_EXPECTED_PREVIOUS_LABEL;
    const recipientSeat = process.env.C22_EXPECTED_RECIPIENT_LABEL;
    if (!previousSeat || !recipientSeat || same(previousSeat, recipientSeat)) throw new Error('BLOCK: set distinct expected previous and recipient labels from the disposable copy setup');
    const urlPrefix = process.env.C22_GAME_URL;
    if (!urlPrefix || !/^http:\/\/(127\.0\.0\.1|localhost):/.test(urlPrefix)) throw new Error('BLOCK: set C22_GAME_URL to the exact loopback tab serving the pinned build');
    report.disposableCopyId = process.env.C22_DISPOSABLE_COPY_ID;
    report.expectedPreviousSeat = previousSeat;
    report.expectedRecipientSeat = recipientSeat;
    report.buildFiles = verifyBuild();

    const { chromium } = loadPlaywright();
    if (!chromium || typeof chromium.connectOverCDP !== 'function') throw new Error('BLOCK: host Playwright module has no Chromium CDP connector');
    browser = await chromium.connectOverCDP(process.env.C22_CDP_ENDPOINT, { timeout: 15000 });
    const pages = browser.contexts().flatMap(context => context.pages());
    const page = pages.find(candidate => candidate.url().startsWith(urlPrefix));
    if (!page) throw new Error('BLOCK: exact already-open loopback game tab not found; adapter will not open a new tab');
    report.hostTabMatched = true;
    report.servedBuildFiles = await servedBuildFromPage(page);

    const alreadyHandoff = page.locator('.hot-seat-handoff-overlay');
    const alreadyInbox = page.locator('.civ-ihd-overlay');
    if (await alreadyHandoff.count() || await alreadyInbox.count()) throw new Error('BLOCK: page already has a handoff or inbox open; no replay/continuation attempted');
    const endTurnResult = await uniqueEnabledVisibleLocator(page.locator('button.end-turn[data-end]'), 'normal public end-turn control');
    if (!endTurnResult.ok) throw new Error(`BLOCK: ${endTurnResult.reason}`);
    const endTurn = endTurnResult.locator;
    if (await endTurn.getAttribute('aria-disabled') === 'true') throw new Error('BLOCK: normal public end-turn control is aria-disabled');
    report.actionStartedUtc = new Date().toISOString();
    await endTurn.click();

    const handoffLocator = page.locator('.hot-seat-handoff-overlay');
    await handoffLocator.waitFor({ state: 'visible', timeout: Number(process.env.C22_HANDOFF_TIMEOUT_MS || 90000) });
    const handoffResult = await uniqueVisibleLocator(handoffLocator, 'public hotseat handoff overlay');
    if (!handoffResult.ok) throw new Error(`BLOCK: ${handoffResult.reason}`);
    const handoffOverlay = handoffResult.locator;
    const fromResult = await uniqueVisibleText(handoffOverlay.locator('.hsh-from'), 'public handoff previous-seat heading');
    const toResult = await uniqueVisibleText(handoffOverlay.locator('.hsh-to'), 'public handoff recipient heading');
    if (!fromResult.ok) throw new Error(`BLOCK: ${fromResult.reason}`);
    if (!toResult.ok) throw new Error(`BLOCK: ${toResult.reason}`);
    const fromText = fromResult.text;
    const toText = toResult.text;
    report.handoff = { fromText, toText, observedUtc: new Date().toISOString() };
    const io = {
      readHandoff: async () => ({ fromText, toText }),
      continueHandoff: async () => {
        const button = await uniqueEnabledVisibleLocator(handoffOverlay.locator('button.hsh-btn'), 'public handoff Continue button');
        if (!button.ok) throw new Error(`BLOCK: ${button.reason}`);
        await button.locator.click();
      },
      handoffOverlayHidden: async () => (await page.locator('.hot-seat-handoff-overlay').count()) === 0,
      inboxButtonVisible: async () => {
        const button = await uniqueEnabledVisibleLocator(page.locator('button.tb.inter-human[data-act="interhuman"]'), 'public hotseat inbox button');
        return button.ok;
      },
      openInbox: async () => {
        const button = await uniqueEnabledVisibleLocator(page.locator('button.tb.inter-human[data-act="interhuman"]'), 'public hotseat inbox button at click');
        if (!button.ok) throw new Error(`BLOCK: ${button.reason}`);
        report.inboxOpenAttempted = true;
        await button.locator.click();
        const inboxOverlay = page.locator('.civ-ihd-overlay');
        await inboxOverlay.waitFor({ state: 'visible', timeout: 10000 });
        const inboxVisible = await uniqueVisibleLocator(inboxOverlay, 'public hotseat inbox overlay');
        if (!inboxVisible.ok) throw new Error(`FAIL: ${inboxVisible.reason}`);
      },
    };
    const step = await runHandoffToInbox(io, { previousSeat, recipientSeat });
    report.handoff = { ...report.handoff, ...(step.handoff || {}), handoffGateStatus: step.status };
    if (!step.openedInbox) throw new Error(`BLOCK: ${step.reason}`);
    report.openedInbox = true;
    report.inboxOpenedUtc = new Date().toISOString();

    const inboxOverlay = await uniqueVisibleLocator(page.locator('.civ-ihd-overlay'), 'public hotseat inbox overlay after open');
    if (!inboxOverlay.ok) throw new Error(`FAIL: ${inboxOverlay.reason}`);
    const inboxBox = await uniqueVisibleLocator(inboxOverlay.locator.locator('.civ-ihd-box'), 'public hotseat inbox box');
    if (!inboxBox.ok) throw new Error(`FAIL: ${inboxBox.reason}`);
    const headingNodes = inboxBox.locator.locator('h3');
    const headingRecords = [];
    for (let i = 0, count = await headingNodes.count(); i < count; i += 1) {
      const heading = headingNodes.nth(i);
      headingRecords.push({ text: await heading.textContent() || '', visible: await heading.isVisible() });
    }
    const handoffHeadingResult = uniqueVisibleHeading(headingRecords, 'Skrzynka propozycji', 'inbox heading');
    const otherPrefix = 'Złóż nową propozycję do';
    const otherHeadingResult = uniqueVisibleHeading(headingRecords, otherPrefix, 'opposite-seat heading');
    if (!handoffHeadingResult.ok) throw new Error(`FAIL: ${handoffHeadingResult.reason}`);
    if (!otherHeadingResult.ok) throw new Error(`FAIL: ${otherHeadingResult.reason}`);
    const handoffHeading = handoffHeadingResult.text;
    const otherHeading = otherHeadingResult.text;
    const visibleOtherSeat = otherHeading ? otherHeading.trim().slice(otherPrefix.length).trim() : '';
    const rows = inboxBox.locator('.civ-ihd-inbox .civ-ihd-item[data-id]');
    report.inbox = {
      visible: true,
      heading: handoffHeading,
      visibleOtherSeat,
      offerRowCount: await rows.count(),
      offerDetailsRecorded: false,
    };
    if (!same(visibleOtherSeat, previousSeat)) throw new Error('FAIL: public inbox identifies an unexpected opposite seat; recipient confirmation does not line up');
    report.status = 'PASS';
  } catch (error) {
    report.reason = error && error.message ? error.message : String(error);
    report.status = report.inboxOpenAttempted || report.openedInbox ? 'FAIL' : 'BLOCK';
  } finally {
    report.endedUtc = new Date().toISOString();
    report.exitCode = report.status === 'PASS' ? 0 : report.status === 'FAIL' ? 1 : 2;
    save();
  }
  const summaryLine = JSON.stringify({ taskKey: TASK_KEY, predecessorSeq: PREDECESSOR.seq, status: report.status, openedInbox: report.openedInbox, outputDir: outDir, reason: report.reason }) + '\n';
  await new Promise(resolve => process.stdout.write(summaryLine, resolve));
  if (browser) process.exit(report.exitCode); // sever only this Node CDP client; never send browser.close to shared Chrome
  if (report.exitCode) process.exitCode = report.exitCode;
}

if (require.main === module) {
  if (process.argv[2] === '--contract-check') contractCheck();
  else if (process.argv[2] === '--host-run') hostRun().catch(error => {
    process.stderr.write(`${error.stack || error}\n`, () => process.exit(2));
  });
  else {
    process.stderr.write('usage: node adapter.cjs --contract-check | --host-run\n');
    process.exitCode = 2;
  }
}

module.exports = {
  canOpenInbox,
  compareServedBuild,
  parseHandoffText,
  runHandoffToInbox,
  same,
  uniqueVisibleHeading,
  uniqueVisibleLocator,
  verifyHandoff,
};

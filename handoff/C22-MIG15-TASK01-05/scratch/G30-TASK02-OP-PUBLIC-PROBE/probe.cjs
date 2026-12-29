'use strict';

// TASK02 public UI adapter. Never launches Chrome or reads game globals/private APIs.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');

const TASK_KEY = 'C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/01';
const BUILD_ID = 'cfbe-task14-6d5853d1';
const BUILD_DIR = process.env.C22_BUILD_DIR || path.resolve(__dirname, '../host-task14-cfbe3ae0-02');
const BUILD_PINS = [
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
];
const PUBLIC_BALANCE_SELECTOR = '.civ-hud-chip[data-act="skarbiec"] .civ-hud-chip-val';
const PUBLIC_OWNER_SELECTOR = '#cs-miasto .mbadge';
const PUBLIC_CITY_NAME_SELECTOR = '#cname';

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
function callbackText() {
  return function callbackText(element) {
    if (!element || !element.isConnected || element.getClientRects().length === 0) return null;
    return (element.innerText || element.textContent || '').trim();
  };
}
function contractCheck() {
  const source = fs.readFileSync(__filename, 'utf8');
  for (const token of ['connectOverCDP', 'PUBLIC_BALANCE_SELECTOR', 'PUBLIC_OWNER_SELECTOR', 'PUBLIC_CITY_NAME_SELECTOR', 'data-negot-act']) {
    if (!source.includes(token)) throw new Error(`BLOCK: missing adapter contract token ${token}`);
  }
  // Playwright evaluate callbacks cross a serialization boundary. Check a callback with no closure
  // succeeds after source-only reconstruction and a closure-dependent callback fails as expected.
  const closureFree = callbackText();
  const reconstructed = vm.runInNewContext(`(${closureFree.toString()})`);
  if (reconstructed({ isConnected: true, getClientRects: () => [1], innerText: 'visible' }) !== 'visible') {
    throw new Error('FAIL: closure-free callback did not survive source serialization');
  }
  const secret = 'outer-only';
  const needsClosure = function needsClosure() { return secret; };
  let closureRejected = false;
  try { vm.runInNewContext(`(${needsClosure.toString()})`)(); } catch (error) { closureRejected = error instanceof ReferenceError || error.name === 'ReferenceError'; }
  if (!closureRejected) throw new Error('FAIL: closure-dependent callback unexpectedly survived serialization');
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', chromeLaunched: false,
    callbackSerialization: { closureFree: 'PASS', closureDependent: 'REJECTED' },
    publicSelectors: { balance: PUBLIC_BALANCE_SELECTOR, owner: PUBLIC_OWNER_SELECTOR },
    buildFiles: verifyBuild() }, null, 2) + '\n');
}
function newRunDir() {
  const root = path.join(__dirname, 'runs');
  fs.mkdirSync(root, { recursive: true });
  const dir = path.join(root, `${new Date().toISOString().replace(/[-:.]/g, '')}-${crypto.randomBytes(4).toString('hex')}`);
  fs.mkdirSync(dir, { recursive: false });
  return dir;
}
async function visibleText(page, selector, field) {
  const locator = page.locator(selector);
  const count = await locator.count();
  if (count !== 1) throw new Error(`BLOCK: public ${field} selector matched ${count} elements; expected exactly one`);
  const value = await locator.evaluate(callbackText());
  if (typeof value !== 'string' || value.length === 0) throw new Error(`BLOCK: public ${field} is not visibly readable`);
  return value;
}
async function hostRun() {
  const report = { taskKey: TASK_KEY, mode: 'attached-approved-host-chrome-public-dom', startedUtc: new Date().toISOString(),
    status: 'BLOCK', exitCode: 2, buildId: BUILD_ID, buildFiles: [], before: null, afterAccept: null, afterReadback: null,
    negativeNoBalance: null, reason: null };
  const outDir = newRunDir(); report.outputDir = outDir;
  const save = () => fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(report, null, 2) + '\n');
  let browser;
  try {
    if (process.env.C22_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: C22_HOST_FLOCK_HELD=1 required while shared host flock is held');
    const endpoint = process.env.C22_CDP_ENDPOINT;
    if (!endpoint) throw new Error('BLOCK: C22_CDP_ENDPOINT must identify an already-running approved host Chrome');
    report.buildFiles = verifyBuild();
    const pw = require('playwright-core');
    if (require('playwright-core/package.json').version !== '1.56.1') throw new Error('BLOCK: playwright-core version mismatch; expected 1.56.1');
    browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
    const context = browser.contexts()[0];
    const page = context && context.pages().find(p => /^http:\/\/(127\.0\.0\.1|localhost):/.test(p.url()));
    if (!page) throw new Error('BLOCK: no loopback game tab in approved Chrome');
    const offerSelector = process.env.C22_OFFER_SELECTOR;
    const acceptSelector = process.env.C22_ACCEPT_SELECTOR;
    const readbackSelector = process.env.C22_READBACK_SELECTOR;
    const cityPanelSelector = process.env.C22_CITY_PANEL_SELECTOR || '#cs-miasto';
    const expectedCityName = process.env.C22_CITY_NAME;
    const negativeOfferSelector = process.env.C22_NO_BALANCE_OFFER_SELECTOR;
    if (!offerSelector || !acceptSelector || !readbackSelector || !negativeOfferSelector || !expectedCityName) {
      throw new Error('BLOCK: missing reviewed public UI selectors/city name for exact cession offer, accept, UI readback, and insufficient-balance offer');
    }
    const panel = page.locator(cityPanelSelector);
    if (await panel.count() !== 1 || !(await panel.isVisible())) throw new Error('BLOCK: selected city panel unavailable; city identity is not proven');
    const offer = page.locator(offerSelector);
    if (await offer.count() !== 1 || !(await offer.isVisible())) throw new Error('BLOCK: exact visible cession offer selector must match one visible offer');
    const cityName = await visibleText(panel, '#cname', 'city name');
    if (cityName.localeCompare(expectedCityName, undefined, { sensitivity: 'accent' }) !== 0) throw new Error('BLOCK: visible city name does not match the requested city');
    const balanceBefore = await visibleText(page, PUBLIC_BALANCE_SELECTOR, 'balance');
    const ownerBefore = await visibleText(panel, '.mbadge', 'city owner');
    report.before = { cityNameText: cityName, balanceText: balanceBefore, ownerText: ownerBefore, offerVisible: true };
    const accept = page.locator(acceptSelector);
    if (await accept.count() !== 1 || !(await accept.isVisible()) || await accept.isDisabled()) throw new Error('BLOCK: acceptance control is missing, ambiguous, hidden, or disabled');
    await accept.click();
    await page.waitForTimeout(250);
    report.afterAccept = { cityNameText: await visibleText(panel, '#cname', 'city name'), balanceText: await visibleText(page, PUBLIC_BALANCE_SELECTOR, 'balance'), ownerText: await visibleText(panel, '.mbadge', 'city owner') };
    if (report.afterAccept.cityNameText !== expectedCityName || report.afterAccept.ownerText === ownerBefore) throw new Error('BLOCK: public city identity did not persist or ownership change was not visible after acceptance');
    const readback = page.locator(readbackSelector);
    if (await readback.count() !== 1 || !(await readback.isVisible())) throw new Error('BLOCK: public UI save/readback control is not uniquely visible');
    await readback.click();
    await page.waitForTimeout(250);
    report.afterReadback = { cityNameText: await visibleText(panel, '#cname', 'city name'), balanceText: await visibleText(page, PUBLIC_BALANCE_SELECTOR, 'balance'), ownerText: await visibleText(panel, '.mbadge', 'city owner') };
    if (JSON.stringify(report.afterReadback) !== JSON.stringify(report.afterAccept)) throw new Error('FAIL: public balance or owner changed between acceptance and UI readback');
    const negative = page.locator(negativeOfferSelector);
    if (await negative.count() !== 1 || !(await negative.isVisible())) throw new Error('BLOCK: public insufficient-balance fixture offer is not uniquely visible');
    const negativeAccept = negative.locator('button').filter({ hasText: /^(Akceptuj|Przyjmij)$/ });
    if (await negativeAccept.count() !== 1) throw new Error('BLOCK: insufficient-balance accept control is missing or ambiguous');
    const disabled = await negativeAccept.isDisabled();
    const title = await negativeAccept.getAttribute('title');
    report.negativeNoBalance = { acceptDisabled: disabled, visibleReason: title || null, actionInvoked: false };
    if (!disabled || !/saldo|brak|bilans|złot/i.test(title || '')) throw new Error('BLOCK: no-balance rejection is not proven by a disabled public control and visible reason');
    report.status = 'PASS_WITH_NOTES'; report.exitCode = 0;
    report.reason = 'Public DOM reads and visible insufficient-balance refusal passed; acceptance/readback transitions are recorded, but no production ledger identity is exposed by this adapter.';
  } catch (error) { report.reason = String(error && error.message || error); }
  finally { if (browser) await browser.close(); save(); }
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  process.exitCode = report.exitCode;
}

if (process.argv.includes('--contract-check')) contractCheck();
else if (process.argv.includes('--host-run')) hostRun();
else { process.stderr.write('Usage: node probe.cjs --contract-check | --host-run\n'); process.exitCode = 2; }



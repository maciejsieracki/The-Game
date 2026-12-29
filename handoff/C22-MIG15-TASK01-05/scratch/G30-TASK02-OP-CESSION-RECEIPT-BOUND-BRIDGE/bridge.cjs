'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { validateReceipt, bindPublicControl } = require('./bridge-lib.cjs');

const TASK_KEY = 'C22/MIG15/TASK02/G30/OP/CESSION-RECEIPT-BOUND-BRIDGE/01';
const PREPARE_KEY = 'C22/MIG15/TASK02/G30/OP/PUBLIC-CESSION-OFFER-SETUP/01';
const CONTROL_KEY = 'C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/01';
const BUILD_ID = 'cfbe-task14-6d5853d1';
const SOURCES = [
  { path: '../G30-TASK02-OP-PUBLIC-OFFER-SETUP/prepare.cjs', bytes: 9704, sha256: '3fd78a99b94c705b6ee693918c171b2c3bc0c6615ed07c0d13f2a519d2122102' },
  { path: '../G30-TASK02-OP-PUBLIC-PROBE/probe.cjs', bytes: 10267, sha256: '473e6ca396ba28dc464b087df5a2569f3cb8d00bf6c2dab0a18676b9df6be6e8' },
];

function digest(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }
function verifySources() {
  return SOURCES.map(pin => {
    const file = path.resolve(__dirname, pin.path);
    if (!fs.existsSync(file)) throw new Error(`BLOCK: required input missing: ${pin.path}`);
    const stat = fs.statSync(file);
    const sha256 = digest(file);
    if (stat.size !== pin.bytes || sha256 !== pin.sha256) throw new Error(`BLOCK: input pin mismatch: ${pin.path}`);
    return { path: pin.path, bytes: stat.size, sha256 };
  });
}
function selectorId(value) { return String(value).replace(/["\\\n\r]/g, ch => `\\${ch}`); }
function textVisible(el) {
  if (!el || !el.isConnected || el.getClientRects().length === 0) return '';
  return String(el.innerText || el.textContent || '').trim();
}
async function oneVisible(locator, label) {
  const count = await locator.count();
  if (count !== 1 || !(await locator.isVisible())) throw new Error(`BLOCK: ${label} must be exactly one visible element (count=${count})`);
  return locator;
}
async function hostRun() {
  const report = {
    taskKey: TASK_KEY, mode: 'host-same-tab-public-preclick-bridge', status: 'BLOCK', exitCode: 2,
    startedUtc: new Date().toISOString(), prepareKey: PREPARE_KEY, controlKey: CONTROL_KEY,
    inputPins: [], setupReceiptSha256: null, pageUrl: null, offerId: null,
    cityName: null, pricePw: null, recipientName: null, clickInvoked: false,
    codexSessionId: 'UNKNOWN', gameTurnId: 'UNKNOWN', reason: null,
  };
  const output = process.env.C22_BRIDGE_RESULT_PATH || path.join(__dirname, 'host-result.json');
  try {
    if (process.env.CFBE_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: CFBE_HOST_FLOCK_HELD=1 required while the shared host flock is held');
    const receiptPath = process.env.C22_BRIDGE_PREPARE_RESULT;
    if (!receiptPath) throw new Error('BLOCK: C22_BRIDGE_PREPARE_RESULT must identify the seq7735 prepare.cjs result.json');
    const receiptBytes = fs.readFileSync(receiptPath);
    const receipt = JSON.parse(receiptBytes.toString('utf8'));
    const expected = validateReceipt(receipt);
    report.setupReceiptSha256 = crypto.createHash('sha256').update(receiptBytes).digest('hex');
    report.inputPins = verifySources();
    const endpoint = process.env.CFBE_CDP_ENDPOINT;
    if (!endpoint) throw new Error('BLOCK: CFBE_CDP_ENDPOINT must identify the already-running approved host Chrome');
    const acceptSelector = process.env.C22_BRIDGE_ACCEPT_SELECTOR;
    const activePlayerSelector = process.env.C22_BRIDGE_ACTIVE_PLAYER_SELECTOR;
    if (!acceptSelector || !activePlayerSelector) throw new Error('BLOCK: exact public acceptance-control and active-player selectors required');
    const pw = require('playwright-core');
    if (require('playwright-core/package.json').version !== '1.56.1') throw new Error('BLOCK: playwright-core version mismatch; expected 1.56.1');
    const browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
    const pages = browser.contexts().flatMap(context => context.pages()).filter(page => page.url() === expected.pageUrl);
    if (pages.length !== 1) throw new Error(`BLOCK: exact setup page URL is not uniquely present in this attached Chrome session (count=${pages.length})`);
    const page = pages[0];
    report.pageUrl = page.url();
    const active = await oneVisible(page.locator(activePlayerSelector), 'active recipient seat');
    const activeText = await active.evaluate(textVisible);
    if (!activeText.includes(expected.recipientName)) throw new Error('BLOCK: active public seat does not match prepared offer recipient');
    const card = await oneVisible(page.locator(`.civ-diplo-aud .da-negot.incoming[data-negot-id="${selectorId(expected.id)}"]`), 'offer card by exact prepared ID');
    const cardText = await card.evaluate(textVisible);
    const observed = {
      id: await card.getAttribute('data-negot-id'),
      cityName: cardText.includes(expected.cityName) ? expected.cityName : '',
      pricePw: (cardText.match(/(?:wycena\s*)?([0-9][0-9\s.,]*)\s*PW\b/i) || [])[1]
        ? Number((cardText.match(/(?:wycena\s*)?([0-9][0-9\s.,]*)\s*PW\b/i) || [])[1].replace(/[\s.,]/g, '')) : null,
      recipientName: activeText.includes(expected.recipientName) ? expected.recipientName : '',
    };
    const accept = await oneVisible(card.locator(acceptSelector), 'acceptance control bound inside exact offer card');
    if (await accept.isDisabled()) throw new Error('BLOCK: exact bound acceptance control is disabled');
    const bound = bindPublicControl(receipt, observed, () => { throw new Error('BLOCK: bridge is pre-click only'); });
    report.offerId = bound.offerId;
    report.cityName = bound.cityName;
    report.pricePw = bound.pricePw;
    report.recipientName = bound.recipientName;
    report.acceptControl = { selector: acceptSelector, text: await accept.evaluate(textVisible), visible: true, enabled: true };
    report.status = 'PRECLICK_BOUND';
    report.reason = 'Exact public offer ID, city, PW price, recipient seat, same page URL, and enabled acceptance control were matched. No click was invoked.';
  } catch (error) {
    report.reason = String(error && error.message || error);
  } finally {
    report.endedUtc = new Date().toISOString();
    fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
  }
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  process.exitCode = report.exitCode;
}
function contractCheck() {
  const pins = verifySources();
  const source = fs.readFileSync(__filename, 'utf8');
  for (const token of ['PREPARED_PENDING_NOT_ACCEPTED', 'data-negot-id', 'pricePw', 'recipientName', 'clickInvoked: false']) {
    if (!source.includes(token)) throw new Error(`BLOCK: bridge contract token missing: ${token}`);
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', chromeLaunched: false, inputPins: pins }, null, 2) + '\n');
}
if (process.argv.includes('--contract-check')) contractCheck();
else if (process.argv.includes('--host-run')) hostRun();
else { process.stderr.write('Usage: node bridge.cjs --contract-check | --host-run\n'); process.exitCode = 2; }

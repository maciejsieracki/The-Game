'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { prepareBinding, verifyPostAcceptance } = require('./producer-lib.cjs');

const TASK_KEY = 'C22/MIG15/TASK02/G30/OP/HOST-SESSION-RECEIPT-PRODUCER/01';
const BRIDGE_PATH = path.resolve(__dirname, '../G30-TASK02-OP-CESSION-RECEIPT-BOUND-BRIDGE/bridge-lib.cjs');
const BRIDGE_BYTES = 1843;
const BRIDGE_SHA = '1ca871082ab9238c80d7a98a29d1204b9ca43ab6ecbc1b5c9b88be5cfbd137c7';
const READER_PATH = path.resolve(__dirname, '../G30-TASK02-OP-PUBLIC-PROBE/probe.cjs');
const READER_BYTES = 10267;
const READER_SHA = '473e6ca396ba28dc464b087df5a2569f3cb8d00bf6c2dab0a18676b9df6be6e8';

function pin(file, bytes, sha) {
  if (!fs.existsSync(file)) throw new Error(`BLOCK: pinned input missing ${file}`);
  const data = fs.readFileSync(file);
  const actual = crypto.createHash('sha256').update(data).digest('hex');
  if (data.length !== bytes || actual !== sha) throw new Error(`BLOCK: pinned input mismatch ${file}`);
  return { path: file, bytes: data.length, sha256: actual };
}
function loadExistingReader() {
  pin(READER_PATH, READER_BYTES, READER_SHA);
  const source = fs.readFileSync(READER_PATH, 'utf8');
  const fakeProcess = { argv: ['node', READER_PATH, '--reader-interop'], env: {}, stdout: { write() {} }, stderr: { write() {} }, exitCode: 0 };
  const sandbox = { module: { exports: {} }, require, process: fakeProcess, __filename: READER_PATH, __dirname: path.dirname(READER_PATH) };
  vm.runInNewContext(source + '\nmodule.exports = { visibleText, PUBLIC_BALANCE_SELECTOR, PUBLIC_OWNER_SELECTOR, PUBLIC_CITY_NAME_SELECTOR };', sandbox, { filename: READER_PATH, timeout: 1000 });
  return sandbox.module.exports;
}
function parsePw(text) {
  const m = String(text || '').match(/(-?[0-9][0-9\s.,]*)\s*PW\b/i);
  if (!m) return null;
  const n = Number(m[1].replace(/[\s.,]/g, ''));
  return Number.isSafeInteger(n) ? n : null;
}
function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`BLOCK: missing ${name}`);
  return v;
}
function esc(value) { return String(value).replace(/["\\\n\r]/g, ch => `\\${ch}`); }
async function oneVisible(locator, label) {
  const count = await locator.count();
  if (count !== 1 || !(await locator.isVisible())) throw new Error(`BLOCK: ${label} must be one visible element (count=${count})`);
  return locator;
}
async function read(reader, page, selector, label) {
  return reader.visibleText(page, selector, label);
}
async function hostRun() {
  const report = { taskKey: TASK_KEY, mode: 'host-same-session-public-ui-session-receipt-producer',
    status: 'BLOCK', exitCode: 2, startedUtc: new Date().toISOString(), inputPins: [],
    bridgeReceiptSha256: null, gameSessionId: 'UNKNOWN', gameTurnId: 'UNKNOWN', offerId: null,
    accepted: false, publicBefore: null, publicAfter: null, receipt: null, reason: null };
  const outRoot = path.join(__dirname, 'runs');
  fs.mkdirSync(outRoot, { recursive: true });
  const outPath = path.join(outRoot, `${new Date().toISOString().replace(/[-:.]/g, '')}-${crypto.randomBytes(4).toString('hex')}.json`);
  report.outputPath = outPath;
  try {
    if (process.env.CFBE_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: CFBE_HOST_FLOCK_HELD=1 required while shared host flock is held');
    const bridgePath = required('C22_PRODUCER_BRIDGE_RECEIPT');
    const bridgeBytes = fs.readFileSync(bridgePath);
    const bridge = JSON.parse(bridgeBytes.toString('utf8'));
    report.bridgeReceiptSha256 = crypto.createHash('sha256').update(bridgeBytes).digest('hex');
    report.inputPins = [pin(BRIDGE_PATH, BRIDGE_BYTES, BRIDGE_SHA), pin(READER_PATH, READER_BYTES, READER_SHA)];
    if (bridge.status !== 'PRECLICK_BOUND' || bridge.accepted === true) throw new Error('BLOCK: source must be an unaccepted pre-click 7771 receipt; refusing replay/UNKNOWN');

    const endpoint = required('CFBE_CDP_ENDPOINT');
    const gameSessionSelector = required('C22_PRODUCER_GAME_SESSION_SELECTOR');
    const activePlayerSelector = required('C22_PRODUCER_ACTIVE_PLAYER_SELECTOR');
    const cityPanelSelector = process.env.C22_PRODUCER_CITY_PANEL_SELECTOR || '#cs-miasto';
    const pwSelector = required('C22_PRODUCER_PW_SELECTOR');
    const acceptSelector = required('C22_PRODUCER_ACCEPT_SELECTOR');
    const confirmSelector = required('C22_PRODUCER_CONFIRM_SELECTOR');
    const confirmText = required('C22_PRODUCER_CONFIRM_TEXT');
    const expectedOwnerText = required('C22_PRODUCER_EXPECTED_OWNER_TEXT');
    const pw = require('playwright-core');
    if (require('playwright-core/package.json').version !== '1.56.1') throw new Error('BLOCK: playwright-core version mismatch; expected 1.56.1');
    const browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
    const pages = browser.contexts().flatMap(c => c.pages()).filter(p => p.url() === bridge.pageUrl);
    if (pages.length !== 1) throw new Error(`BLOCK: bridge page URL is not uniquely present in this host session (count=${pages.length})`);
    const page = pages[0];
    const reader = loadExistingReader();
    const sessionBefore = await read(reader, page, gameSessionSelector, 'public game session ID');
    if (!sessionBefore || sessionBefore === 'UNKNOWN') throw new Error('BLOCK: real public gameSessionId unavailable; no substitute used');
    const active = await read(reader, page, activePlayerSelector, 'public active recipient');
    if (!active.includes(bridge.recipientName)) throw new Error('BLOCK: active hotseat recipient differs from bridge receipt');
    const cityName = await read(reader, page, reader.PUBLIC_CITY_NAME_SELECTOR, 'public city name');
    const ownerBefore = await read(reader, page, reader.PUBLIC_OWNER_SELECTOR, 'public city owner before acceptance');
    const balanceBefore = await read(reader, page, reader.PUBLIC_BALANCE_SELECTOR, 'public treasury before acceptance');
    const pwTextBefore = await read(reader, page, pwSelector, 'public PW before acceptance');
    const pwBefore = parsePw(pwTextBefore);
    if (pwBefore === null) throw new Error('BLOCK: public PW before value is unavailable or unparseable');
    if (cityName !== bridge.cityName) throw new Error('BLOCK: public city name differs from pre-click bridge receipt');
    if (ownerBefore === expectedOwnerText) throw new Error('BLOCK: city already shows target owner before action; refusing repeat');

    const card = await oneVisible(page.locator(`.civ-diplo-aud .da-negot.incoming[data-negot-id="${esc(bridge.offerId)}"]`), 'exact incoming offer ID');
    const cardText = await card.evaluate(el => String(el.innerText || el.textContent || '').trim());
    if (!cardText.includes(bridge.cityName) || parsePw(cardText) !== bridge.pricePw) throw new Error('BLOCK: public offer card city/price differs from bound bridge receipt');
    const confirmBefore = await page.locator(confirmSelector).count();
    if (confirmBefore !== 0) throw new Error('BLOCK: acceptance confirmation already visible; refusing possible replay');
    const accept = await oneVisible(card.locator(acceptSelector), 'acceptance control inside exact offer');
    if (await accept.isDisabled()) throw new Error('BLOCK: exact acceptance control is disabled');

    const bound = prepareBinding(bridge, { pageUrl: page.url(), gameSessionId: sessionBefore, gameSessionIdAfter: sessionBefore,
      offerId: bridge.offerId, cityName, pricePw: bridge.pricePw, recipientName: bridge.recipientName,
      ownerBefore, expectedOwnerText });
    const claimHash = crypto.createHash('sha256').update(`${bound.gameSessionId}\n${bound.offerId}\n${bound.pageUrl}`).digest('hex');
    const claimPath = path.join(outRoot, `${claimHash}.claimed.json`);
    const fd = fs.openSync(claimPath, 'wx');
    fs.writeFileSync(fd, JSON.stringify({ taskKey: TASK_KEY, gameSessionId: bound.gameSessionId, offerId: bound.offerId, claimedUtc: new Date().toISOString() }, null, 2));
    fs.closeSync(fd);
    report.gameSessionId = bound.gameSessionId;
    report.offerId = bound.offerId;
    report.publicBefore = { cityName, ownerText: ownerBefore, balanceText: balanceBefore, pwText: pwTextBefore, pw: pwBefore };
    await accept.click();
    report.acceptClickedUtc = new Date().toISOString();
    await page.waitForTimeout(300);

    const cityAfter = await read(reader, page, reader.PUBLIC_CITY_NAME_SELECTOR, 'public city after acceptance');
    const ownerAfter = await read(reader, page, reader.PUBLIC_OWNER_SELECTOR, 'public city owner after acceptance');
    const balanceAfter = await read(reader, page, reader.PUBLIC_BALANCE_SELECTOR, 'public treasury after acceptance');
    const pwTextAfter = await read(reader, page, pwSelector, 'public PW after acceptance');
    const pwAfter = parsePw(pwTextAfter);
    const sessionAfter = await read(reader, page, gameSessionSelector, 'public game session ID after acceptance');
    const confirm = await oneVisible(page.locator(confirmSelector), 'public acceptance confirmation');
    const confirmationText = await confirm.evaluate(el => String(el.innerText || el.textContent || '').trim());
    if (sessionAfter !== sessionBefore) throw new Error('BLOCK: public gameSessionId changed during acceptance');
    if (!confirmationText.includes(confirmText)) throw new Error('BLOCK: visible confirmation text does not match expected acceptance confirmation');
    const evidence = { accepted: true, confirmationText, gameSessionId: sessionAfter, pageUrl: page.url(),
      offerId: bound.offerId, cityName: cityAfter, recipientName: bound.recipientName,
      ownerAfter, cityAfter, pwBefore, pwAfter };
    const verified = verifyPostAcceptance(bound, evidence);
    report.publicAfter = { cityName: cityAfter, ownerText: ownerAfter, balanceText: balanceAfter, pwText: pwTextAfter, pw: pwAfter };
    report.receipt = { producerTaskKey: TASK_KEY, bridgeTaskKey: bridge.taskKey, controlTaskKey: 'C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/01',
      gameSessionId: bound.gameSessionId, gameSessionIdSource: { selector: gameSessionSelector, visibleTextBefore: sessionBefore, visibleTextAfter: sessionAfter },
      pageUrl: bound.pageUrl, offerId: bound.offerId, cityName: bound.cityName,
      recipientName: bound.recipientName, acceptedPricePw: bound.pricePw, pwBefore, pwAfter,
      expectedOwnerText, confirmationText, publicBefore: report.publicBefore, publicAfter: report.publicAfter,
      bridgeReceiptSha256: report.bridgeReceiptSha256, verified };
    report.accepted = true;
    report.status = 'PASS_SCOPED'; report.exitCode = 0;
    report.reason = 'One real host UI acceptance was confirmed and bound to the exact offer/session; no follow-up click or replay was made.';
  } catch (error) {
    const message = String(error && error.message || error);
    report.reason = message;
    if (message.startsWith('FAIL:')) { report.status = 'FAIL'; report.exitCode = 1; }
    else if (report.acceptClickedUtc) report.status = 'UNKNOWN_AFTER_CLICK';
  } finally {
    report.endedUtc = new Date().toISOString();
    fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n');
  }
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  process.exitCode = report.exitCode;
}
function contractCheck() {
  const inputs = [pin(BRIDGE_PATH, 1843, '1ca871082ab9238c80d7a98a29d1204b9ca43ab6ecbc1b5c9b88be5cfbd137c7'), pin(READER_PATH, READER_BYTES, READER_SHA)];
  const reader = loadExistingReader();
  if (reader.PUBLIC_BALANCE_SELECTOR !== '.civ-hud-chip[data-act="skarbiec"] .civ-hud-chip-val' || reader.PUBLIC_OWNER_SELECTOR !== '#cs-miasto .mbadge') {
    throw new Error('BLOCK: pinned public reader selectors mismatch');
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', chromeLaunched: false, inputs, reusedReader: true }, null, 2) + '\n');
}

if (process.argv.includes('--contract-check')) contractCheck();
else if (process.argv.includes('--host-run')) hostRun();
else { process.stderr.write('Usage: node producer.cjs --contract-check | --host-run\n'); process.exitCode = 2; }

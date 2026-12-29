'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const { validatePostAccept } = require('./post-accept-lib.cjs');

const TASK_KEY = 'C22/MIG15/TASK02/G30/OP/POST-ACCEPT-RECEIPT-BRIDGE/01';
const CONTROL_PATH = path.resolve(__dirname, '../G30-TASK02-OP-PUBLIC-PROBE/probe.cjs');
const CONTROL_BYTES = 10267;
const CONTROL_SHA = '473e6ca396ba28dc464b087df5a2569f3cb8d00bf6c2dab0a18676b9df6be6e8';
const PRECLICK_PATH = path.resolve(__dirname, '../G30-TASK02-OP-CESSION-RECEIPT-BOUND-BRIDGE/bridge-lib.cjs');
const PRECLICK_BYTES = 1843;
const PRECLICK_SHA = '1ca871082ab9238c80d7a98a29d1204b9ca43ab6ecbc1b5c9b88be5cfbd137c7';

function pin(file, bytes, sha) {
  if (!fs.existsSync(file)) throw new Error(`BLOCK: pinned input missing ${file}`);
  const data = fs.readFileSync(file);
  if (data.length !== bytes || crypto.createHash('sha256').update(data).digest('hex') !== sha) throw new Error(`BLOCK: pinned input mismatch ${file}`);
  return { path: file, bytes: data.length, sha256: sha };
}
function loadExistingPublicReader() {
  pin(CONTROL_PATH, CONTROL_BYTES, CONTROL_SHA);
  const source = fs.readFileSync(CONTROL_PATH, 'utf8');
  const fakeProcess = { argv: ['node', CONTROL_PATH, '--reader-interop'], env: {}, stdout: { write() {} }, stderr: { write() {} }, exitCode: 0 };
  const sandbox = { module: { exports: {} }, require, process: fakeProcess, __filename: CONTROL_PATH, __dirname: path.dirname(CONTROL_PATH) };
  vm.runInNewContext(source + '\nmodule.exports = { visibleText, PUBLIC_BALANCE_SELECTOR, PUBLIC_OWNER_SELECTOR, PUBLIC_CITY_NAME_SELECTOR };', sandbox, { filename: CONTROL_PATH, timeout: 1000 });
  return sandbox.module.exports;
}
async function publicSnapshot(page, reader) {
  const city = await reader.visibleText(page, reader.PUBLIC_CITY_NAME_SELECTOR, 'city name');
  const owner = await reader.visibleText(page, reader.PUBLIC_OWNER_SELECTOR, 'city owner');
  const balance = await reader.visibleText(page, reader.PUBLIC_BALANCE_SELECTOR, 'public balance');
  return { cityName: city, ownerText: owner, balanceText: balance };
}
function parsePwText(text) {
  const match = String(text || '').match(/(-?[0-9][0-9\s.,]*)\s*PW\b/i);
  if (!match) return null;
  const value = Number(match[1].replace(/[\s.,]/g, ''));
  return Number.isSafeInteger(value) ? value : null;
}
function contractCheck() {
  const inputs = [pin(CONTROL_PATH, CONTROL_BYTES, CONTROL_SHA), pin(PRECLICK_PATH, PRECLICK_BYTES, PRECLICK_SHA)];
  const reader = loadExistingPublicReader();
  if (reader.PUBLIC_BALANCE_SELECTOR !== '.civ-hud-chip[data-act="skarbiec"] .civ-hud-chip-val' || reader.PUBLIC_OWNER_SELECTOR !== '#cs-miasto .mbadge') {
    throw new Error('BLOCK: existing public reader selectors differ from the pinned contract');
  }
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'OFFLINE_CONTRACT_OK', chromeLaunched: false, inputs, reusedReader: true }, null, 2) + '\n');
}
function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`BLOCK: missing ${name}`);
  return value;
}
async function hostRun() {
  const report = { taskKey: TASK_KEY, mode: 'host-post-accept-public-readback', status: 'BLOCK', exitCode: 2,
    startedUtc: new Date().toISOString(), inputPins: [], codexSessionId: 'UNKNOWN', gameTurnId: 'UNKNOWN',
    bridgeReceiptSha256: null, controlReceiptSha256: null, publicAfter: null, verification: null, reason: null };
  const resultPath = process.env.C22_POST_ACCEPT_RESULT_PATH || path.join(__dirname, 'host-result.json');
  try {
    if (process.env.CFBE_HOST_FLOCK_HELD !== '1') throw new Error('BLOCK: CFBE_HOST_FLOCK_HELD=1 required while shared host flock is held');
    const bridgePath = required('C22_POST_ACCEPT_BRIDGE_RECEIPT');
    const controlPath = required('C22_POST_ACCEPT_CONTROL_RECEIPT');
    const bridgeBytes = fs.readFileSync(bridgePath);
    const controlBytes = fs.readFileSync(controlPath);
    const bridgeReceipt = JSON.parse(bridgeBytes.toString('utf8'));
    const controlReceipt = JSON.parse(controlBytes.toString('utf8'));
    report.bridgeReceiptSha256 = crypto.createHash('sha256').update(bridgeBytes).digest('hex');
    report.controlReceiptSha256 = crypto.createHash('sha256').update(controlBytes).digest('hex');
    report.inputPins = [pin(CONTROL_PATH, CONTROL_BYTES, CONTROL_SHA), pin(PRECLICK_PATH, PRECLICK_BYTES, PRECLICK_SHA)];
    const prepared = validatePostAccept(bridgeReceipt, controlReceipt);
    const pwSelector = required('C22_POST_ACCEPT_PW_SELECTOR');
    const expectedOwnerText = required('C22_POST_ACCEPT_EXPECTED_OWNER_TEXT');
    const activePlayerSelector = required('C22_POST_ACCEPT_ACTIVE_PLAYER_SELECTOR');
    const endpoint = required('CFBE_CDP_ENDPOINT');
    const pw = require('playwright-core');
    if (require('playwright-core/package.json').version !== '1.56.1') throw new Error('BLOCK: playwright-core version mismatch; expected 1.56.1');
    const browser = await pw.chromium.connectOverCDP(endpoint, { timeout: 15000 });
    const pages = browser.contexts().flatMap(context => context.pages()).filter(page => page.url() === prepared.pageUrl);
    if (pages.length !== 1) throw new Error(`BLOCK: same page URL from bridge receipt is not unique in attached host session (count=${pages.length})`);
    const page = pages[0];
    const reader = loadExistingPublicReader();
    const current = await publicSnapshot(page, reader);
    const active = page.locator(activePlayerSelector);
    if (await active.count() !== 1 || !(await active.isVisible())) throw new Error('BLOCK: public active-player label missing/ambiguous');
    const activeName = await reader.visibleText(page, activePlayerSelector, 'active-player identity');
    const pwLoc = page.locator(pwSelector);
    if (await pwLoc.count() !== 1 || !(await pwLoc.isVisible())) throw new Error('BLOCK: public PW readback selector missing/ambiguous');
    const pwText = await reader.visibleText(page, pwSelector, 'public PW total');
    const pwAfter = parsePwText(pwText);
    report.publicAfter = { ...current, activePlayerText: activeName, pwText, pwAfter };
    if (activeName !== prepared.recipientName) throw new Error('BLOCK: current public hotseat seat differs from bound recipient');
    if (current.cityName !== prepared.cityName || current.ownerText !== expectedOwnerText) throw new Error('BLOCK: current public city/owner differs from bound post-accept expectation');
    if (pwAfter === null || Math.abs(pwAfter - prepared.pwBefore) !== prepared.pricePw) throw new Error('BLOCK: public PW delta is unavailable or does not equal accepted price');
    if (current.balanceText !== controlReceipt.afterReadback.balanceText) throw new Error('BLOCK: current public balance differs from pinned control readback');
    report.verification = { offerId: prepared.offerId, cityName: prepared.cityName, recipientName: prepared.recipientName,
      acceptedPricePw: prepared.pricePw, pwBefore: prepared.pwBefore, pwAfter, ownerText: current.ownerText, publicReadbackMatched: true };
    report.status = 'PASS_SCOPED'; report.exitCode = 0;
    report.reason = 'Reused TASK02 public reader for city, owner, and balance; bound same-session post-accept state and public PW delta to the prepared offer. No purchase/accept action was performed.';
  } catch (error) {
    report.reason = String(error && error.message || error);
  } finally {
    report.endedUtc = new Date().toISOString();
    fs.writeFileSync(resultPath, JSON.stringify(report, null, 2) + '\n');
  }
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  process.exitCode = report.exitCode;
}
if (process.argv.includes('--contract-check')) contractCheck();
else if (process.argv.includes('--host-run')) hostRun();
else { process.stderr.write('Usage: node post-accept.cjs --contract-check | --host-run\n'); process.exitCode = 2; }

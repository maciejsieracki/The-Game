'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { CONTINUITY_KEY, EXPECTED_BUILD, validateReceipt, bindRejectInputs, validateLivePair, verifyRecipientInbox, verifyLiveContext, verifyPairStateUnchanged, verifyAfterRefusal } = require('./continuity-lib.cjs');

const PINNED_FILES = [
  ['../G30-TASK03-OP-HOST-TWO-OFFERS-PREPARATION/prepare.cjs', '44770CC24797E71E6E845B8CE95F6A04FD012F065C416A52713B836CE7D81426'],
  ['../G30-TASK03-OP-HOST-REJECT-SESSION-DRIVER/session-driver.cjs', '7DCEB6D62E46939196385AA40D288BCD3B6B93837298D88B7DCF584C1412265D'],
];

function readJson(filePath) {
  let bytes = fs.readFileSync(filePath);
  let text;
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) text = bytes.subarray(2).toString('utf16le');
  else { text = bytes.toString('utf8'); if (text.charCodeAt(0) === 0xfeff) text = text.slice(1); }
  return JSON.parse(text);
}

const READ_INBOX = async function readInbox() {
  const visible = (node) => Boolean(node && node.getClientRects().length);
  const overlay = document.querySelector('.civ-ihd-overlay');
  return {
    visible: visible(overlay),
    headings: [...document.querySelectorAll('.civ-ihd-box h3')].filter(visible).map((node) => node.textContent?.trim() ?? ''),
    rows: [...document.querySelectorAll('.civ-ihd-item[data-id]')].filter(visible).map((row) => ({
      id: row.getAttribute('data-id'), kind: row.getAttribute('data-kind'),
      sender: row.querySelector('.civ-ihd-item-head > span:first-child')?.textContent?.trim() ?? '',
      detail: row.querySelector('.civ-ihd-detail')?.textContent?.trim() ?? '',
      rejectCount: [...row.querySelectorAll('button.ihd-reject')].filter(visible).length,
    })),
  };
};

const READ_PAIR_STATE = async function readPairState({ expectedOtherSeat }) {
  const rows = [...document.querySelectorAll('.civ-diplo-list-hud.open .dl-item')]
    .filter((row) => row.getClientRects().length)
    .map((row) => ({
      name: row.querySelector('.dl-name')?.textContent?.trim() ?? '',
      stateLabel: row.querySelector('.dl-tier-row')?.textContent?.trim() ?? '',
      atWar: row.classList.contains('dl-war'),
    }));
  return { expectedOtherSeat, matching: rows.filter((row) => row.name === expectedOtherSeat) };
};

const WAIT_TARGET_GONE = async function waitTargetGone({ targetId, secondId, timeoutMs }) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const ids = [...document.querySelectorAll('.civ-ihd-item[data-id]')]
      .filter((row) => row.getClientRects().length).map((row) => row.getAttribute('data-id'));
    if (!ids.includes(targetId) && ids.includes(secondId)) return { ids };
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  return { ids: [...document.querySelectorAll('.civ-ihd-item[data-id]')]
    .filter((row) => row.getClientRects().length).map((row) => row.getAttribute('data-id')) };
};

function uniquePairState(snapshot) {
  if (snapshot.matching.length !== 1) return { ok: false, reason: 'pair status row missing or ambiguous' };
  const row = snapshot.matching[0];
  if (!row.stateLabel) return { ok: false, reason: 'pair state label missing' };
  return { ok: true, name: row.name, stateLabel: row.stateLabel, atWar: row.atWar };
}

function serializable(callback) {
  const source = callback.toString();
  if (Function(`return (${source})`)().toString() !== source) throw new Error('callback round trip failed');
  return Buffer.byteLength(source);
}

async function one(page, selector) {
  const locator = page.locator(selector);
  if (await locator.count() !== 1 || !(await locator.isVisible())) throw new Error(`BLOCK: public control missing/ambiguous ${selector}`);
  return locator;
}

async function readPairThroughToolbar(page, partner) {
  const inbox = page.locator('.civ-ihd-overlay');
  if (await inbox.isVisible().catch(() => false)) {
    await (await one(page, '.civ-ihd-overlay .dip-close-btn')).click();
    await page.waitForSelector('.civ-ihd-overlay', { state: 'hidden', timeout: 10000 });
  }
  if (!(await page.locator('.civ-diplo-list-hud.open').isVisible().catch(() => false))) {
    await (await one(page, '.tb[data-act="diplo"]')).click();
  }
  await page.waitForSelector('.civ-diplo-list-hud.open .dl-item', { timeout: 10000 });
  const snapshot = await page.evaluate(READ_PAIR_STATE, { expectedOtherSeat: partner });
  const state = uniquePairState(snapshot);
  if (!state.ok) throw new Error(`BLOCK: public pair-state observation failed: ${state.reason}`);
  return state;
}

async function openInbox(page) {
  if (await page.locator('.civ-ihd-overlay').isVisible().catch(() => false)) return;
  await (await one(page, '.tb.inter-human[data-act="interhuman"]')).click();
  await page.waitForSelector('.civ-ihd-overlay', { state: 'visible', timeout: 10000 });
}

async function main() {
  const receiptPath = process.argv[2];
  if (!receiptPath) throw new Error('BLOCK: pass context receipt from capture-context.cjs; do not rerun preparation or handoff');
  const receipt = readJson(path.resolve(receiptPath));
  const valid = validateReceipt(receipt);
  if (!valid.ok) throw new Error(`BLOCK: continuity receipt invalid: ${valid.reason}`);
  if (process.env.C22_BUILD_ID !== EXPECTED_BUILD) throw new Error(`BLOCK: C22_BUILD_ID must remain ${EXPECTED_BUILD}`);
  const refuseKind = process.env.C22_REFUSE_KIND ?? 'zaproponuj_pakt';
  const adapted = bindRejectInputs(valid.prep, refuseKind);
  if (!adapted.ok) throw new Error(`BLOCK: refusal input mapping failed: ${adapted.reason}`);
  for (const [relative, expected] of PINNED_FILES) {
    const bytes = fs.readFileSync(path.resolve(__dirname, relative));
    const observed = crypto.createHash('sha256').update(bytes).digest('hex').toUpperCase();
    if (observed !== expected) throw new Error(`BLOCK: existing driver pin mismatch for ${relative}`);
  }
  const endpoint = process.env.C22_CDP_ENDPOINT;
  if (!endpoint) throw new Error('BLOCK: missing host-owned C22_CDP_ENDPOINT');
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('playwright-core')); }
  const browser = await chromium.connectOverCDP(endpoint);
  try {
    const pages = browser.contexts().flatMap((context) => context.pages());
    const samePage = pages.filter((page) => page.url() === valid.hostContext.pageUrl);
    if (samePage.length !== 1) throw new Error(`BLOCK: exact prepared page URL is not uniquely open (found ${samePage.length})`);
    const page = samePage[0];
    const buildStamp = page.locator('#civ-build-stamp');
    if (await buildStamp.count() !== 1 || !(await buildStamp.isVisible())) throw new Error('BLOCK: public build stamp is not visible on the prepared page');
    const currentBuildMarker = (await buildStamp.textContent())?.replace(/\s+/g, ' ').trim() ?? '';
    const contextCheck = verifyLiveContext(valid.hostContext, page.url(), currentBuildMarker);
    if (!contextCheck.ok) throw new Error(`BLOCK: ${contextCheck.reason}`);
    const callbackBytes = [READ_INBOX, READ_PAIR_STATE, WAIT_TARGET_GONE].map(serializable);

    await openInbox(page);
    const before = await page.evaluate(READ_INBOX);
    const recipientCheck = verifyRecipientInbox(before, valid.prep.sender);
    if (!recipientCheck.ok) throw new Error(`BLOCK: ${recipientCheck.reason}`);
    const inputMatch = validateLivePair(before.rows, valid.prep);
    if (!inputMatch.ok) throw new Error(`BLOCK: prepared input/output mismatch: ${inputMatch.reason}`);
    const selected = before.rows.find((row) => row.id === adapted.refusalInputs.targetId);
    if (!selected || selected.kind !== refuseKind || selected.sender !== valid.prep.sender || selected.rejectCount !== 1) {
      throw new Error('BLOCK: selected refusal target is not the exact prepared row with one local reject control');
    }

    const pairBefore = await readPairThroughToolbar(page, valid.prep.sender);
    await (await one(page, '.tb[data-act="diplo"]')).click();
    await page.waitForSelector('.civ-diplo-list-hud.open', { state: 'hidden', timeout: 10000 });
    await openInbox(page);
    const immediatelyBefore = await page.evaluate(READ_INBOX);
    const matchAgain = validateLivePair(immediatelyBefore.rows, valid.prep);
    if (!matchAgain.ok) throw new Error(`BLOCK: inbox changed before refusal: ${matchAgain.reason}`);
    const rows = page.locator('.civ-ihd-item[data-id]');
    let targetRow = null;
    let count = 0;
    for (let index = 0; index < await rows.count(); index += 1) {
      const row = rows.nth(index);
      if (await row.isVisible() && await row.getAttribute('data-id') === adapted.refusalInputs.targetId) { targetRow = row; count += 1; }
    }
    if (count !== 1 || targetRow === null) throw new Error('BLOCK: target ID no longer maps to one visible row');
    const reject = targetRow.locator('button.ihd-reject');
    if (await reject.count() !== 1) throw new Error('BLOCK: target row no longer has one local reject control');
    await reject.click();
    const afterRows = await page.evaluate(WAIT_TARGET_GONE, {
      targetId: adapted.refusalInputs.targetId, secondId: adapted.refusalInputs.secondId, timeoutMs: 10000,
    });
    const afterInbox = await page.evaluate(READ_INBOX);
    const expectedSecondKind = adapted.refusalInputs.secondId === valid.prep.offerIds.pact ? 'zaproponuj_pakt' : 'zaproponuj_audiencje';
    const outcome = verifyAfterRefusal(afterInbox.rows, adapted.refusalInputs.targetId, adapted.refusalInputs.secondId,
      expectedSecondKind, valid.prep.sender, valid.prep.runTag);
    if (!outcome.ok) throw new Error(`FAIL: refusal continuity failed: ${outcome.reason}`);
    const recipientAfter = verifyRecipientInbox(afterInbox, valid.prep.sender);
    if (!recipientAfter.ok) throw new Error(`FAIL: after refusal ${recipientAfter.reason}`);
    const pairAfter = await readPairThroughToolbar(page, valid.prep.sender);
    const pairCheck = verifyPairStateUnchanged(pairBefore, pairAfter);
    if (!pairCheck.ok) throw new Error(`FAIL: ${pairCheck.reason}`);
    const finalBuildMarker = (await buildStamp.textContent())?.replace(/\s+/g, ' ').trim() ?? '';
    if (finalBuildMarker !== valid.hostContext.buildMarker) throw new Error('FAIL: public build marker changed during the refusal step');
    process.stdout.write(JSON.stringify({
      key: CONTINUITY_KEY, verdict: 'PASS',
      continuity: {
        buildId: valid.hostContext.buildId, buildMarker: currentBuildMarker,
        pageUrl: page.url(), recipient: valid.prep.recipient,
        sender: valid.prep.sender, runTag: valid.prep.runTag,
        offerIds: valid.prep.offerIds, refusal: adapted.refusalInputs,
      },
      publicPair: { before: pairBefore, after: pairAfter },
      rows: { before: before.rows, immediatelyBeforeRefusal: immediatelyBefore.rows, afterInbox: afterInbox.rows, waitedIds: afterRows.ids },
      pinnedDriverSha256: Object.fromEntries(PINNED_FILES.map(([relative, sha]) => [relative, sha])),
      callbackBytes,
      limitations: ['same page URL/build-marker continuity checked against host capture receipt', 'offers remain unanswered except selected refusal', 'no save/load or expiry test'],
    }, null, 2) + '\n');
  } finally { await browser.close(); }
}

if (require.main === module) main().catch((error) => {
  process.stderr.write(JSON.stringify({ key: CONTINUITY_KEY, verdict: 'BLOCK', error: error.message }) + '\n');
  process.exitCode = 2;
});

module.exports = { READ_INBOX, READ_PAIR_STATE, WAIT_TARGET_GONE, uniquePairState, serializable };

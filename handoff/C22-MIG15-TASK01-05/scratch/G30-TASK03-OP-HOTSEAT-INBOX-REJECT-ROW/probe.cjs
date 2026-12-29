'use strict';

/* Host-run hot-seat inbox probe. All product observations and actions go through visible DOM. */
const OBSERVE = async function observeInbox({ warSelector }) {
  const overlay = document.querySelector('.civ-ihd-overlay');
  const visible = (node) => Boolean(node && node.getClientRects().length);
  const rows = [...document.querySelectorAll('.civ-ihd-item[data-id]')]
    .filter(visible)
    .map((row) => ({
      id: row.getAttribute('data-id'),
      kind: row.getAttribute('data-kind'),
      fromLabel: row.querySelector('.civ-ihd-item-head > span:first-child')?.textContent?.trim() ?? '',
      detail: row.querySelector('.civ-ihd-detail')?.textContent?.trim() ?? '',
      rejectCount: [...row.querySelectorAll('button.ihd-reject')].filter(visible).length,
      acceptCount: [...row.querySelectorAll('button.ihd-accept')].filter(visible).length,
    }));
  const headings = [...document.querySelectorAll('.civ-ihd-box h3')]
    .filter(visible).map((node) => node.textContent?.trim() ?? '');
  const warNode = warSelector ? document.querySelector(warSelector) : null;
  const warText = visible(warNode)
    ? [warNode.textContent?.trim(), warNode.getAttribute('aria-label'), warNode.getAttribute('title')]
      .filter(Boolean).join(' | ')
    : null;
  return {
    inboxVisible: visible(overlay), rows, headings,
    warText,
  };
};

const WAIT_FOR_ROW_STATE = async function waitForRowState({ targetId, otherId, timeoutMs }) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const ids = [...document.querySelectorAll('.civ-ihd-item[data-id]')]
      .filter((row) => row.getClientRects().length)
      .map((row) => row.getAttribute('data-id'));
    if (!ids.includes(targetId) && ids.includes(otherId)) return { targetPresent: false, otherPresent: true };
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  return { targetPresent: true, otherPresent: false };
};

function exactTargetRow(snapshot, targetId, expectedFrom, expectedOther) {
  if (!snapshot.inboxVisible) return { ok: false, reason: 'hot-seat inbox is not visible' };
  if (!snapshot.headings.some((text) => text.includes('Skrzynka propozycji'))) return { ok: false, reason: 'inbox heading is absent' };
  if (!snapshot.headings.some((text) => text.includes(expectedOther))) return { ok: false, reason: 'active other-seat label does not match expected recipient' };
  const matches = snapshot.rows.filter((row) => row.id === targetId);
  if (matches.length !== 1) return { ok: false, reason: 'target ID must identify exactly one visible row' };
  const row = matches[0];
  if (!row.fromLabel.includes(expectedFrom)) return { ok: false, reason: 'target row sender does not match expected sender' };
  if (row.rejectCount !== 1) return { ok: false, reason: 'target row must contain exactly one visible row-local reject button' };
  return { ok: true, row };
}

function serializeCheck(callback) {
  const source = callback.toString();
  const revived = Function(`return (${source})`)();
  if (revived.toString() !== source) throw new Error('callback did not survive source serialization');
  return { bytes: Buffer.byteLength(source), roundTrip: true };
}

async function main() {
  const endpoint = process.env.C22_CDP_ENDPOINT;
  const targetId = process.env.C22_OFFER_ID;
  const otherId = process.env.C22_OTHER_OFFER_ID;
  const expectedFrom = process.env.C22_EXPECTED_FROM_LABEL;
  const expectedOther = process.env.C22_EXPECTED_OTHER_LABEL;
  const warSelector = process.env.C22_WAR_STATE_SELECTOR;
  const expectedWar = (process.env.C22_EXPECTED_WAR_STATE ?? '').toLocaleUpperCase('pl-PL');
  if (!endpoint) throw new Error('BLOCK: missing host-owned C22_CDP_ENDPOINT');
  if (!targetId || !otherId || targetId === otherId) throw new Error('BLOCK: provide two distinct exact inbox row IDs');
  if (!expectedFrom || !expectedOther) throw new Error('BLOCK: set expected sender and active other-seat labels');
  if (!warSelector || !['WOJNA', 'POKÓJ'].includes(expectedWar)) throw new Error('BLOCK: set a visible public C22_WAR_STATE_SELECTOR and expected WOJNA/POKÓJ');
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('playwright-core')); }
  const browser = await chromium.connectOverCDP(endpoint);
  try {
    const pages = browser.contexts().flatMap((context) => context.pages());
    const urlPrefix = process.env.C22_GAME_URL;
    const page = urlPrefix ? pages.find((candidate) => candidate.url().startsWith(urlPrefix)) : pages.find((candidate) => /\/gra\//.test(candidate.url()));
    if (!page) throw new Error('BLOCK: no already-open product tab matched C22_GAME_URL or /gra/');
    const callbackSerialization = [serializeCheck(OBSERVE), serializeCheck(WAIT_FOR_ROW_STATE)];
    const before = await page.evaluate(OBSERVE, { warSelector });
    if (before.warText === null) throw new Error('BLOCK: configured explicit public war-state element is not visible');
    if (!before.warText.toLocaleUpperCase('pl-PL').includes(expectedWar)) throw new Error('BLOCK: visible war-state text does not match configured expectation');
    const targetCheck = exactTargetRow(before, targetId, expectedFrom, expectedOther);
    if (!targetCheck.ok) throw new Error(`BLOCK: ${targetCheck.reason}`);
    if (!before.rows.some((row) => row.id === otherId)) throw new Error('BLOCK: second exact offer ID is not a visible inbox row');

    const visibleRows = page.locator('.civ-ihd-item[data-id]');
    let targetRow = null;
    let targetMatches = 0;
    for (let index = 0; index < await visibleRows.count(); index += 1) {
      const candidate = visibleRows.nth(index);
      if (await candidate.isVisible() && await candidate.getAttribute('data-id') === targetId) {
        targetRow = candidate;
        targetMatches += 1;
      }
    }
    if (targetMatches !== 1 || targetRow === null) throw new Error('BLOCK: target ID did not resolve to exactly one visible DOM row');
    const reject = targetRow.locator('button.ihd-reject');
    if (await reject.count() !== 1) throw new Error('BLOCK: exact target row does not own exactly one local reject control');
    await reject.click();
    const rowsAfterRefusal = await page.evaluate(WAIT_FOR_ROW_STATE, { targetId, otherId, timeoutMs: 10000 });
    if (rowsAfterRefusal.targetPresent || !rowsAfterRefusal.otherPresent) throw new Error('FAIL: target did not disappear independently while second offer remained');
    const after = await page.evaluate(OBSERVE, { warSelector });
    if (after.warText === null || !after.warText.toLocaleUpperCase('pl-PL').includes(expectedWar)) {
      throw new Error('FAIL: explicit public war-state marker changed or disappeared after refusal');
    }
    if (after.rows.some((row) => row.id === targetId) || !after.rows.some((row) => row.id === otherId)) {
      throw new Error('FAIL: post-refusal row IDs do not show exact target removal and second offer preservation');
    }
    process.stdout.write(JSON.stringify({
      key: 'C22/MIG15/TASK03/G30/OP/HOTSEAT-INBOX-REJECT-ROW/01', verdict: 'PASS',
      targetId, otherId, targetSender: expectedFrom, activeOtherSeat: expectedOther, expectedWar,
      before, after, callbackSerialization,
      limitations: ['public hot-seat inbox only', 'no accept/counter action', 'no expiry test', 'no save/load assertion'],
    }, null, 2) + '\n');
  } finally {
    await browser.close();
  }
}

if (require.main === module) main().catch((error) => {
  process.stderr.write(JSON.stringify({ key: 'C22/MIG15/TASK03/G30/OP/HOTSEAT-INBOX-REJECT-ROW/01', verdict: 'BLOCK', error: error.message }) + '\n');
  process.exitCode = 2;
});

module.exports = { OBSERVE, WAIT_FOR_ROW_STATE, exactTargetRow, serializeCheck };

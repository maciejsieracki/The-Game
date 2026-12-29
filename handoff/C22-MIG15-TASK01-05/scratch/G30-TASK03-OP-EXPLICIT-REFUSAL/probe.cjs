'use strict';

/* Refuse one exact visible offer only when product DOM binds the refusal button to its ID. */
const OBSERVE = async function observeRefusalSurface() {
  const turnLabel = document.querySelector('.et-turn-lbl')?.textContent?.trim() ?? null;
  const turn = Number(turnLabel?.match(/\bTura\s+(\d+)/i)?.[1] ?? NaN);
  const statusText = [...document.querySelectorAll('.da-b-lbl')]
    .map((node) => node.textContent?.trim() ?? '')
    .find((text) => /^Stan:\s*/i.test(text)) ?? null;
  const offers = [...document.querySelectorAll('.da-negot[data-negot-id]')]
    .filter((card) => card.getClientRects().length)
    .map((card) => ({
      id: card.getAttribute('data-negot-id'),
      label: card.querySelector('.da-nm')?.textContent?.trim() ?? null,
    }))
    .filter((offer) => Boolean(offer.id));
  const rejectButtons = [...document.querySelectorAll('button[data-negot-act]')]
    .map((button, index) => ({
      index,
      action: button.getAttribute('data-negot-act'),
      id: button.getAttribute('data-negot-id'),
      disabled: button.disabled,
      visible: Boolean(button.getClientRects().length),
      text: button.textContent?.trim() ?? '',
    }))
    .filter((button) => button.visible && button.text === 'Odrzuć');
  return {
    turn: Number.isInteger(turn) ? turn : null,
    turnLabel,
    statusText,
    status: statusText?.replace(/^Stan:\s*/i, '').trim().toLocaleUpperCase('pl-PL') ?? null,
    offers,
    rejectButtons,
  };
};

const WAIT_UNTIL_TARGET_GONE = async function waitUntilTargetGone({ targetId, timeoutMs }) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const remains = [...document.querySelectorAll('.da-negot[data-negot-id]')]
      .some((card) => card.getClientRects().length && card.getAttribute('data-negot-id') === targetId);
    if (!remains) return true;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  return false;
};

function exactRejectButtonIndex(snapshot, targetId) {
  const matches = snapshot.rejectButtons.filter((button) =>
    button.action === 'reject' && button.id === targetId && !button.disabled);
  return matches.length === 1 ? matches[0].index : null;
}

function roundTrip(callback) {
  const source = callback.toString();
  const revived = Function(`return (${source})`)();
  if (revived.toString() !== source) throw new Error('Serialized callback source mismatch');
  return { bytes: Buffer.byteLength(source), roundTrip: true };
}

async function main() {
  const endpoint = process.env.C22_CDP_ENDPOINT;
  const targetId = process.env.C22_OFFER_ID;
  const otherId = process.env.C22_OTHER_OFFER_ID;
  if (!endpoint) throw new Error('BLOCK: missing host-owned C22_CDP_ENDPOINT');
  if (!targetId || !otherId || targetId === otherId) throw new Error('BLOCK: set distinct exact visible C22_OFFER_ID and C22_OTHER_OFFER_ID');
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('playwright-core')); }
  const browser = await chromium.connectOverCDP(endpoint);
  try {
    const pages = browser.contexts().flatMap((context) => context.pages());
    const urlPrefix = process.env.C22_GAME_URL;
    const page = urlPrefix ? pages.find((candidate) => candidate.url().startsWith(urlPrefix)) : pages.find((candidate) => /\/gra\//.test(candidate.url()));
    if (!page) throw new Error('BLOCK: no already-open product tab matched C22_GAME_URL or /gra/');
    const before = await page.evaluate(OBSERVE);
    if (!before.statusText) throw new Error('BLOCK: public diplomacy formal-status label is not visible');
    if (!before.offers.some((offer) => offer.id === targetId)) throw new Error('BLOCK: exact target ID is not a visible offer');
    if (!before.offers.some((offer) => offer.id === otherId)) throw new Error('BLOCK: second exact ID is not a visible offer');
    const buttonIndex = exactRejectButtonIndex(before, targetId);
    if (buttonIndex === null) {
      const packageOnly = before.rejectButtons.some((button) => button.action === 'reject-package' && button.id === null);
      throw new Error(packageOnly
        ? 'BLOCK: visible product exposes only package-wide reject-package with no offer ID; refusing would not prove explicit refusal of target alone'
        : 'BLOCK: no unique enabled public refusal button is bound to the exact target ID');
    }
    const rejectionControls = page.locator('button[data-negot-act]');
    await rejectionControls.nth(buttonIndex).click();
    const removed = await page.evaluate(WAIT_UNTIL_TARGET_GONE, { targetId, timeoutMs: 10000 });
    if (!removed) throw new Error('FAIL: target ID remains after its exact public refusal control');
    const after = await page.evaluate(OBSERVE);
    if (after.status !== before.status) throw new Error('FAIL: public formal war/peace state changed after refusal');
    if (!after.offers.some((offer) => offer.id === otherId)) throw new Error('FAIL: separate offer ID did not remain after target refusal');
    process.stdout.write(JSON.stringify({
      key: 'C22/MIG15/TASK03/G30/OP/PUBLIC-EXPLICIT-REFUSAL/01', verdict: 'PASS',
      targetId, otherId, before, after, callbackSerialization: [roundTrip(OBSERVE), roundTrip(WAIT_UNTIL_TARGET_GONE)],
      limitations: ['public UI only', 'no accept action', 'no save/load assertion', 'no offer expiry assertion'],
    }, null, 2) + '\n');
  } finally {
    await browser.close();
  }
}

if (require.main === module) main().catch((error) => {
  process.stderr.write(JSON.stringify({ key: 'C22/MIG15/TASK03/G30/OP/PUBLIC-EXPLICIT-REFUSAL/01', verdict: 'BLOCK', error: error.message }) + '\n');
  process.exitCode = 2;
});

module.exports = { OBSERVE, WAIT_UNTIL_TARGET_GONE, exactRejectButtonIndex, roundTrip };

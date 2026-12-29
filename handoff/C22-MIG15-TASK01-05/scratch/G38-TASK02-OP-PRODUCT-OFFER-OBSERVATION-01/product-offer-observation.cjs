'use strict';

// C22/MIG15/TASK02/G38/OP/PRODUCT-OFFER-OBSERVATION/01
// Independent Playwright adapter for the already-open game's diplomacy audience.
// This module never launches a browser. The host supplies the active Playwright Page.

const OFFER_SELECTOR = '.civ-diplo-aud .da-col-negot .da-negot.incoming[data-negot-id]';
const PLAYER_SELECTOR = '.civ-diplo-aud .da-card.them';
const ACCEPT_SELECTOR = '.civ-diplo-aud .da-negot-actionbar [data-negot-act="accept-package"]';

function block(reason, detail) {
  return { status: 'BLOCK', reason, detail: detail ?? null };
}

function validateOfferRecord(record, expected) {
  if (!expected || typeof expected.offerId !== 'string' || !expected.offerId.trim()) {
    return block('missing expected offerId');
  }
  if (!record || typeof record !== 'object') return block('missing visible offer record');
  if (typeof record.id !== 'string' || !record.id.trim()) return block('visible offer has no id');
  if (record.id !== expected.offerId) return block('offer id mismatch', { expected: expected.offerId, actual: record.id });
  if (typeof record.player !== 'string' || !record.player.trim()) return block('counterparty label missing');
  if (expected.counterpartyLabel && record.player !== expected.counterpartyLabel) {
    return block('counterparty label mismatch', { expected: expected.counterpartyLabel, actual: record.player });
  }
  if (typeof record.detail !== 'string' || !record.detail.trim()) return block('visible offer detail missing');
  return { status: 'READY', record };
}

// Must remain self-contained: Playwright serializes this function into the page.
function inspectVisibleContract(expected) {
  const visible = (el) => !!el && el.isConnected && !!(el.getClientRects().length);
  const clean = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const aud = document.querySelector('.civ-diplo-aud');
  if (!visible(aud)) return { status: 'BLOCK', reason: 'diplomacy audience is not visibly open' };
  if (!expected || typeof expected.offerId !== 'string' || !expected.offerId.trim()) {
    return { status: 'BLOCK', reason: 'missing expected offerId' };
  }
  const playerCards = Array.from(aud.querySelectorAll('.da-card.them')).filter(visible);
  if (playerCards.length !== 1) return { status: 'BLOCK', reason: 'counterparty card count is not exactly one', count: playerCards.length };
  const player = clean(playerCards[0].querySelector('.da-civname'));
  if (!player) return { status: 'BLOCK', reason: 'counterparty label missing' };
  if (expected.counterpartyLabel && player !== expected.counterpartyLabel) {
    return { status: 'BLOCK', reason: 'counterparty label mismatch', expected: expected.counterpartyLabel, actual: player };
  }
  const offers = Array.from(aud.querySelectorAll('.da-col-negot .da-negot.incoming[data-negot-id]')).filter(visible);
  const packageRows = Array.from(aud.querySelectorAll('.da-col-negot .da-negot[data-negot-id]:not(.da-negot-inbox)')).filter(visible);
  if (packageRows.length !== 1) return { status: 'BLOCK', reason: 'package accept would include additional visible negotiations', visibleIds: packageRows.map((r) => r.getAttribute('data-negot-id')) };
  if (offers.length !== 1) return { status: 'BLOCK', reason: 'incoming offer count is not exactly one', visibleIds: offers.map((r) => r.getAttribute('data-negot-id')) };
  const matches = offers.filter((row) => row.getAttribute('data-negot-id') === expected.offerId);
  if (matches.length !== 1) return { status: 'BLOCK', reason: matches.length ? 'duplicate matching offer id' : 'offer id mismatch or missing', expected: expected.offerId, visibleIds: offers.map((r) => r.getAttribute('data-negot-id')) };
  const row = matches[0];
  const detail = clean(row.querySelector('.da-deal-detail')) || clean(row);
  const label = clean(row.querySelector('.da-nm'));
  if (!detail || !label) return { status: 'BLOCK', reason: 'visible offer data missing', detail, label };
  const acceptButtons = Array.from(aud.querySelectorAll('[data-negot-act="accept-package"]')).filter(visible);
  if (acceptButtons.length !== 1) return { status: 'BLOCK', reason: 'acceptance button count is not exactly one', count: acceptButtons.length };
  if (acceptButtons[0].disabled) return { status: 'BLOCK', reason: 'acceptance button is disabled', title: acceptButtons[0].title || '' };
  const snapshots = Array.from(aud.querySelectorAll('.da-card.you, .da-card.them, .da-col-offers, .da-col-negot, .da-pn-balance-bar, .da-treaty'))
    .filter(visible).map((el) => ({ selector: el.className || el.tagName, text: clean(el) })).filter((x) => x.text);
  return { status: 'READY', player, offer: { id: expected.offerId, label, detail }, acceptance: 'accept-package', snapshots };
}

// Must remain self-contained: used by page.waitForFunction after the user-facing accept action.
function offerNoLongerPending(offerId) {
  const aud = document.querySelector('.civ-diplo-aud');
  if (!aud || !aud.getClientRects().length) return false;
  return !Array.from(aud.querySelectorAll('.da-col-negot .da-negot.incoming[data-negot-id]'))
    .some((row) => row.getAttribute('data-negot-id') === offerId && row.getClientRects().length);
}

async function acceptAndObserve(page, expected, options = {}) {
  if (!page || typeof page.evaluate !== 'function' || typeof page.locator !== 'function') {
    return block('expected an already-open Playwright Page');
  }
  const before = await page.evaluate(inspectVisibleContract, expected);
  if (before.status !== 'READY') return before;
  const accept = page.locator(ACCEPT_SELECTOR);
  if (await accept.count() !== 1) return block('acceptance locator count changed after inspection');
  if (!(await accept.isEnabled())) return block('acceptance button became disabled after inspection');
  await accept.click();
  try {
    await page.waitForFunction(offerNoLongerPending, expected.offerId, { timeout: options.timeoutMs ?? 10000 });
  } catch (error) {
    return block('offer did not leave the visible pending list after acceptance', String(error && error.message || error));
  }
  const pendingOfferAbsent = await page.evaluate(offerNoLongerPending, expected.offerId);
  if (!pendingOfferAbsent) return block('offer remains visibly pending after acceptance');
  const reread = await page.evaluate(readVisibleState);
  return {
    status: 'OBSERVED',
    action: 'package acceptance clicked through visible UI',
    targetOfferId: expected.offerId,
    playerBefore: before.player,
    offerBefore: before.offer,
    visibleBefore: before.snapshots,
    pendingOfferAbsent,
    beforeCategoryText: {
      gold: before.snapshots.map((x) => x.text).filter((t) => /skarb|pieni[aą]dz|z[łl]oto|¤/i.test(t)),
      cession: before.snapshots.map((x) => x.text).filter((t) => /cesj|miast|terytori/i.test(t)),
      trade: before.snapshots.map((x) => x.text).filter((t) => /handel|wymian|surowiec|traktat/i.test(t))
    },
    reread,
    note: 'OBSERVED is not a product/runtime PASS; compare visible state before and after on the host.'
  };
}

// Must remain self-contained for page.evaluate serialization.
function readVisibleState() {
  const visible = (el) => !!el && el.isConnected && !!el.getClientRects().length;
  const clean = (el) => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const aud = document.querySelector('.civ-diplo-aud');
  if (!visible(aud)) return { status: 'BLOCK', reason: 'diplomacy audience closed before reread' };
  const selectors = ['.da-card.you', '.da-card.them', '.da-col-offers', '.da-col-negot', '.da-pn-balance-bar', '.da-treaty'];
  const readings = selectors.flatMap((selector) => Array.from(aud.querySelectorAll(selector)).filter(visible).map((el) => ({ selector, text: clean(el) })).filter((x) => x.text));
  if (!readings.length) return { status: 'BLOCK', reason: 'no visible diplomacy state available for reread' };
  const combined = readings.map((x) => x.text).join(' | ');
  return {
    status: 'REREAD',
    visibleText: readings,
    signals: {
      gold: /skarb|pieni[aą]dz|z[łl]oto|¤/i.test(combined),
      cession: /cesj|miast|terytori/i.test(combined),
      trade: /handel|wymian|surowiec|traktat/i.test(combined)
    },
    categoryText: {
      gold: readings.map((x) => x.text).filter((t) => /skarb|pieni[aą]dz|z[łl]oto|¤/i.test(t)),
      cession: readings.map((x) => x.text).filter((t) => /cesj|miast|terytori/i.test(t)),
      trade: readings.map((x) => x.text).filter((t) => /handel|wymian|surowiec|traktat/i.test(t))
    }
  };
}

module.exports = {
  selectors: { offer: OFFER_SELECTOR, player: PLAYER_SELECTOR, accept: ACCEPT_SELECTOR },
  validateOfferRecord,
  inspectVisibleContract,
  offerNoLongerPending,
  readVisibleState,
  acceptAndObserve
};

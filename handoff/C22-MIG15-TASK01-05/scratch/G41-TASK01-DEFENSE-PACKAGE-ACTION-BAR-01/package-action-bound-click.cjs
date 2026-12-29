'use strict';

// C22/MIG15/TASK01/G41/DEFENSE/PACKAGE-ACTION-BAR/01
// Host supplies an already-open Playwright Page; this module never launches a browser.
const source = require('./baseline-source.cjs');
const ACTION_SELECTORS = Object.freeze({
  accept: '.acc[data-negot-act="accept-package"]',
  decline: '.rej[data-negot-act="reject-package"]'
});
const ACTIONBAR_SELECTOR = '.da-negot-actionbar.da-negot-actionbar--package';
const INCOMING_SELECTOR = '.da-negot.incoming[data-negot-id]';

function bindActionIntent(expected, action) {
  if (!expected || !Object.hasOwn(ACTION_SELECTORS, action)) return null;
  return Object.freeze({ action, selector: ACTION_SELECTORS[action], expected: Object.freeze({
    offerId: expected.offerId, turn: expected.turn, playerLabel: expected.playerLabel,
    inboxDetail: expected.inboxDetail, diplomacyDetail: expected.diplomacyDetail
  }) });
}

// This function is passed to Page.evaluate and must stay self-contained.
function clickFreshOfferButton(input) {
  const expected = input && input.expected;
  const intent = input && input.intent;
  const actionSelectors = {
    accept: '.acc[data-negot-act="accept-package"]',
    decline: '.rej[data-negot-act="reject-package"]'
  };
  const barSelector = '.da-negot-actionbar.da-negot-actionbar--package';
  const incomingSelector = '.da-negot.incoming[data-negot-id]';
  const visible = el => !!el && el.isConnected && !!el.getClientRects().length;
  const clean = el => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  if (!intent || !Object.prototype.hasOwnProperty.call(actionSelectors, intent.action)) return { status: 'BLOCK', reason: 'missing or unknown trusted action intent' };
  const selector = actionSelectors[intent.action];
  if (intent.selector !== selector) return { status: 'BLOCK', reason: 'package action selector does not match bound intent' };
  if (input.buttonSelector !== undefined && input.buttonSelector !== selector) return { status: 'BLOCK', reason: 'substituted package action selector' };
  const bound = intent.expected;
  if (!expected || !bound || expected.offerId !== bound.offerId || expected.turn !== bound.turn || expected.playerLabel !== bound.playerLabel || expected.inboxDetail !== bound.inboxDetail || expected.diplomacyDetail !== bound.diplomacyDetail) return { status: 'BLOCK', reason: 'action intent is not bound to this offer snapshot' };
  if (!expected.offerId || !Number.isInteger(expected.turn) || !expected.playerLabel || !expected.inboxDetail || !expected.diplomacyDetail) return { status: 'BLOCK', reason: 'incomplete freshness snapshot' };
  const aud = document.querySelector('.civ-diplo-aud');
  if (!visible(aud)) return { status: 'BLOCK', reason: 'diplomacy audience is not visibly open' };
  const players = Array.from(aud.querySelectorAll('.da-card.you .da-civname')).filter(visible).map(clean);
  if (players.length !== 1 || players[0] !== bound.playerLabel) return { status: 'BLOCK', reason: 'stale action: active player changed or ambiguous' };
  const inbox = Array.from(document.querySelectorAll('.sp-event[data-id]')).filter(visible).filter(el => el.getAttribute('data-id') === bound.offerId);
  const rows = Array.from(aud.querySelectorAll('.da-negot[data-negot-id]')).filter(visible).filter(el => el.getAttribute('data-negot-id') === bound.offerId);
  if (inbox.length !== 1 || rows.length !== 1) return { status: 'BLOCK', reason: 'stale action: offer pair is no longer unique', inboxCount: inbox.length, diplomacyCount: rows.length };
  if (clean(inbox[0]) !== bound.inboxDetail || clean(rows[0]) !== bound.diplomacyDetail) return { status: 'BLOCK', reason: 'stale action: visible offer details changed' };
  const born = /^diplo-pend-\d+-.+-(\d+)-(\d+)$/.exec(bound.offerId);
  if (born && Number(born[1]) !== bound.turn) return { status: 'BLOCK', reason: 'stale action: offer belongs to another turn' };

  // The build renders one package-wide actionbar outside individual offer rows.
  // Only bind it when the audience has exactly one visible incoming package row,
  // and that row is the paired offer named by the trusted snapshot.
  const incoming = Array.from(aud.querySelectorAll(incomingSelector)).filter(visible);
  if (incoming.length !== 1 || incoming[0].getAttribute('data-negot-id') !== bound.offerId || incoming[0] !== rows[0]) return { status: 'BLOCK', reason: 'package actionbar cannot be uniquely bound to this offer', incomingCount: incoming.length };
  const bars = Array.from(aud.querySelectorAll(barSelector)).filter(visible);
  if (bars.length !== 1) return { status: 'BLOCK', reason: 'package actionbar is missing, hidden, or ambiguous', count: bars.length };
  const buttons = Array.from(bars[0].querySelectorAll(selector)).filter(visible);
  if (buttons.length !== 1 || buttons[0].disabled) return { status: 'BLOCK', reason: 'intended visible package button is missing, duplicated, or disabled', count: buttons.length };

  // Re-read player, paired offer, package row, bar, and action immediately before the click.
  const finalPlayer = Array.from(aud.querySelectorAll('.da-card.you .da-civname')).filter(visible).map(clean);
  const finalInbox = Array.from(document.querySelectorAll('.sp-event[data-id]')).filter(visible).filter(el => el.getAttribute('data-id') === bound.offerId);
  const finalRows = Array.from(aud.querySelectorAll('.da-negot[data-negot-id]')).filter(visible).filter(el => el.getAttribute('data-negot-id') === bound.offerId);
  const finalIncoming = Array.from(aud.querySelectorAll(incomingSelector)).filter(visible);
  const finalBars = Array.from(aud.querySelectorAll(barSelector)).filter(visible);
  const finalButtons = finalBars.length === 1 ? Array.from(finalBars[0].querySelectorAll(selector)).filter(visible) : [];
  if (finalPlayer.length !== 1 || finalPlayer[0] !== bound.playerLabel || finalInbox.length !== 1 || finalRows.length !== 1 || clean(finalInbox[0]) !== bound.inboxDetail || clean(finalRows[0]) !== bound.diplomacyDetail || finalIncoming.length !== 1 || finalIncoming[0] !== rows[0] || finalBars.length !== 1 || finalBars[0] !== bars[0] || finalButtons.length !== 1 || finalButtons[0] !== buttons[0] || !visible(buttons[0]) || buttons[0].disabled) return { status: 'BLOCK', reason: 'package target changed at click time' };
  buttons[0].click();
  return { status: 'CLICKED', id: bound.offerId, player: bound.playerLabel, turn: bound.turn, action: intent.action };
}

async function clickFresh(page, expected, action, buttonSelector) {
  if (!page || typeof page.evaluate !== 'function') return { status: 'BLOCK', reason: 'expected an already-open Playwright Page' };
  const intent = bindActionIntent(expected, action);
  if (!intent) return { status: 'BLOCK', reason: 'missing or unknown action intent' };
  return page.evaluate(clickFreshOfferButton, { expected, intent, ...(buttonSelector === undefined ? {} : { buttonSelector }) });
}

module.exports = { ...source, bindActionIntent, clickFreshOfferButton, clickFresh };

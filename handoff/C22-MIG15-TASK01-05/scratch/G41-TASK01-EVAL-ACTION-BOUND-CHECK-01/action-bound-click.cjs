'use strict';

// C22/MIG15/TASK01/G41/OP/ACTION-BOUND-CLICK/01
// Host supplies an already-open Playwright Page; this module never launches a browser.
const source = require('./baseline-source.cjs');
const ACTION_SELECTORS = Object.freeze({ accept: '.approve', decline: '.decline' });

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
  const actionSelectors = { accept: '.approve', decline: '.decline' };
  const visible = el => !!el && el.isConnected && !!el.getClientRects().length;
  const clean = el => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  if (!intent || !Object.prototype.hasOwnProperty.call(actionSelectors, intent.action)) return { status: 'BLOCK', reason: 'missing or unknown trusted action intent' };
  const selector = actionSelectors[intent.action];
  if (intent.selector !== selector) return { status: 'BLOCK', reason: 'action selector does not match bound intent' };
  if (input.buttonSelector !== undefined && input.buttonSelector !== selector) return { status: 'BLOCK', reason: 'substituted button selector' };
  const bound = intent.expected;
  if (!expected || !bound || expected.offerId !== bound.offerId || expected.turn !== bound.turn || expected.playerLabel !== bound.playerLabel || expected.inboxDetail !== bound.inboxDetail || expected.diplomacyDetail !== bound.diplomacyDetail) return { status: 'BLOCK', reason: 'action intent is not bound to this offer snapshot' };
  if (!expected.offerId || !Number.isInteger(expected.turn) || !expected.playerLabel || !expected.inboxDetail || !expected.diplomacyDetail) return { status: 'BLOCK', reason: 'incomplete freshness snapshot' };
  const aud = document.querySelector('.civ-diplo-aud');
  if (!visible(aud)) return { status: 'BLOCK', reason: 'diplomacy audience is not visibly open' };
  const players = Array.from(aud.querySelectorAll('.da-card.you .da-civname')).filter(visible).map(clean);
  if (players.length !== 1 || players[0] !== bound.playerLabel) return { status: 'BLOCK', reason: 'stale button: active player changed or ambiguous' };
  const inbox = Array.from(document.querySelectorAll('.sp-event[data-id]')).filter(visible).filter(el => el.getAttribute('data-id') === bound.offerId);
  const rows = Array.from(aud.querySelectorAll('.da-negot[data-negot-id]')).filter(visible).filter(el => el.getAttribute('data-negot-id') === bound.offerId);
  if (inbox.length !== 1 || rows.length !== 1) return { status: 'BLOCK', reason: 'stale button: offer pair is no longer unique', inboxCount: inbox.length, diplomacyCount: rows.length };
  if (clean(inbox[0]) !== bound.inboxDetail || clean(rows[0]) !== bound.diplomacyDetail) return { status: 'BLOCK', reason: 'stale button: visible offer details changed' };
  const born = /^diplo-pend-\d+-.+-(\d+)-(\d+)$/.exec(bound.offerId);
  if (born && Number(born[1]) !== bound.turn) return { status: 'BLOCK', reason: 'stale button: offer belongs to another turn' };
  // Resolve only within the unique, freshly matched diplomacy row, then check again immediately before click.
  const buttons = Array.from(rows[0].querySelectorAll(selector)).filter(visible);
  if (buttons.length !== 1 || buttons[0].disabled) return { status: 'BLOCK', reason: 'intended visible active button is missing, duplicated, or disabled', count: buttons.length };
  const finalPlayer = Array.from(aud.querySelectorAll('.da-card.you .da-civname')).filter(visible).map(clean);
  const finalInbox = Array.from(document.querySelectorAll('.sp-event[data-id]')).filter(visible).filter(el => el.getAttribute('data-id') === bound.offerId);
  const finalRows = Array.from(aud.querySelectorAll('.da-negot[data-negot-id]')).filter(visible).filter(el => el.getAttribute('data-negot-id') === bound.offerId);
  const finalButtons = Array.from(rows[0].querySelectorAll(selector)).filter(visible);
  if (finalPlayer.length !== 1 || finalPlayer[0] !== bound.playerLabel || finalInbox.length !== 1 || finalRows.length !== 1 || clean(finalInbox[0]) !== bound.inboxDetail || clean(finalRows[0]) !== bound.diplomacyDetail || finalButtons.length !== 1 || finalButtons[0] !== buttons[0] || !rows[0].isConnected || !visible(buttons[0]) || buttons[0].disabled) return { status: 'BLOCK', reason: 'target changed at click time' };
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

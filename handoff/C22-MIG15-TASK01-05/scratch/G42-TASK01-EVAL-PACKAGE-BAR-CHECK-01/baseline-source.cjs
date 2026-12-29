'use strict';

// C22/MIG15/TASK01/G39/OP/INBOX-DIPLOMACY-PAIR/01
// Host supplied Playwright Page only. Does not launch or connect to a browser.
// Identity is the rendered offer ID; text similarity is never used as a fallback.

const INBOX_SELECTOR = '.sp-event[data-id]';
const DIPLOMACY_SELECTOR = '.civ-diplo-aud .da-negot[data-negot-id]';

function block(reason, detail = null) {
  return { status: 'BLOCK', reason, detail };
}

function offerTurnFromId(id) {
  if (typeof id !== 'string') return null;
  // Source format: diplo-pend-<ownerId>-<cmdType>-<turn>-<ordinal>.
  const m = /^diplo-pend-\d+-.+-(\d+)-(\d+)$/.exec(id);
  return m ? Number(m[1]) : null;
}

function pairRecords(inboxRows, diplomacyRows, expected) {
  if (!expected || typeof expected.offerId !== 'string' || !expected.offerId.trim()) return block('missing expected offerId');
  if (!Number.isInteger(expected.turn) || expected.turn < 0) return block('missing expected current turn');
  if (typeof expected.playerLabel !== 'string' || !expected.playerLabel.trim()) return block('missing expected active player label');
  const inbox = (inboxRows || []).filter(r => r && r.id === expected.offerId);
  const diplo = (diplomacyRows || []).filter(r => r && r.id === expected.offerId);
  if (inbox.length > 1 || diplo.length > 1) return block('offer-id collision: duplicate visible rows', { inboxCount: inbox.length, diplomacyCount: diplo.length });
  if (inbox.length !== 1 || diplo.length !== 1) return block('offer is not uniquely visible in both inbox and diplomacy', { inboxCount: inbox.length, diplomacyCount: diplo.length });
  const a = inbox[0], b = diplo[0];
  if (!a.detail || !b.detail) return block('visible offer detail missing');
  if (a.player !== expected.playerLabel || b.player !== expected.playerLabel) return block('active player/counterparty context changed', { expected: expected.playerLabel, inbox: a.player, diplomacy: b.player });
  const bornTurn = offerTurnFromId(expected.offerId);
  if (bornTurn !== null && bornTurn !== expected.turn) return block('offer belongs to an old turn', { offerTurn: bornTurn, currentTurn: expected.turn });
  return { status: 'READY', pair: { id: expected.offerId, player: expected.playerLabel, turn: expected.turn, inboxDetail: a.detail, diplomacyDetail: b.detail } };
}

// Self-contained callback serialized by Playwright into the open page.
function inspectVisiblePair(expected) {
  const visible = el => !!el && el.isConnected && !!el.getClientRects().length;
  const clean = el => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const idOf = el => el.getAttribute('data-id') || el.getAttribute('data-negot-id') || '';
  const aud = document.querySelector('.civ-diplo-aud');
  if (!visible(aud)) return { status: 'BLOCK', reason: 'diplomacy audience is not visibly open' };
  if (!expected || typeof expected.offerId !== 'string' || !expected.offerId.trim()) return { status: 'BLOCK', reason: 'missing expected offerId' };
  if (!Number.isInteger(expected.turn) || expected.turn < 0) return { status: 'BLOCK', reason: 'missing expected current turn' };
  if (typeof expected.playerLabel !== 'string' || !expected.playerLabel.trim()) return { status: 'BLOCK', reason: 'missing expected active player label' };
  const you = Array.from(aud.querySelectorAll('.da-card.you .da-civname')).filter(visible).map(clean);
  if (you.length !== 1 || you[0] !== expected.playerLabel) return { status: 'BLOCK', reason: 'active player changed or is ambiguous', expected: expected.playerLabel, visible: you };
  const inboxRows = Array.from(document.querySelectorAll('.sp-event[data-id]')).filter(visible).map(el => ({ id: idOf(el), detail: clean(el), player: expected.playerLabel }));
  const diplomacyRows = Array.from(aud.querySelectorAll('.da-negot[data-negot-id]')).filter(visible).map(el => ({ id: idOf(el), detail: clean(el), player: expected.playerLabel }));
  const inbox = inboxRows.filter(r => r.id === expected.offerId);
  const diplo = diplomacyRows.filter(r => r.id === expected.offerId);
  if (inbox.length > 1 || diplo.length > 1) return { status: 'BLOCK', reason: 'offer-id collision: duplicate visible rows', inboxCount: inbox.length, diplomacyCount: diplo.length };
  if (inbox.length !== 1 || diplo.length !== 1) return { status: 'BLOCK', reason: 'offer is not uniquely visible in both inbox and diplomacy', inboxCount: inbox.length, diplomacyCount: diplo.length };
  const bornTurn = (function(id) { const m = /^diplo-pend-\d+-.+-(\d+)-(\d+)$/.exec(id); return m ? Number(m[1]) : null; })(expected.offerId);
  if (bornTurn !== null && bornTurn !== expected.turn) return { status: 'BLOCK', reason: 'offer belongs to an old turn', offerTurn: bornTurn, currentTurn: expected.turn };
  return { status: 'READY', pair: { id: expected.offerId, player: you[0], turn: expected.turn, inboxDetail: inbox[0].detail, diplomacyDetail: diplo[0].detail } };
}

// Revalidate the rendered pair and player inside the same page task before the
// user-facing button is clicked. Refuses if IDs collide, surface disappeared,
// details changed, or the active player changed since the caller's snapshot.
function clickFreshOfferButton(input) {
  const expected = input && input.expected;
  const buttonSelector = input && input.buttonSelector;
  const visible = el => !!el && el.isConnected && !!el.getClientRects().length;
  const clean = el => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  const aud = document.querySelector('.civ-diplo-aud');
  if (!visible(aud)) return { status: 'BLOCK', reason: 'diplomacy audience is not visibly open' };
  if (!expected || !expected.offerId || !Number.isInteger(expected.turn) || !expected.playerLabel || !expected.inboxDetail || !expected.diplomacyDetail) return { status: 'BLOCK', reason: 'incomplete freshness snapshot' };
  const you = Array.from(aud.querySelectorAll('.da-card.you .da-civname')).filter(visible).map(clean);
  if (you.length !== 1 || you[0] !== expected.playerLabel) return { status: 'BLOCK', reason: 'stale button: active player changed', visible: you };
  const inbox = Array.from(document.querySelectorAll('.sp-event[data-id]')).filter(visible).filter(el => el.getAttribute('data-id') === expected.offerId);
  const rows = Array.from(aud.querySelectorAll('.da-negot[data-negot-id]')).filter(visible).filter(el => el.getAttribute('data-negot-id') === expected.offerId);
  if (inbox.length !== 1 || rows.length !== 1) return { status: 'BLOCK', reason: 'stale button: offer pair is no longer unique', inboxCount: inbox.length, diplomacyCount: rows.length };
  const detail = clean(inbox[0]);
  if (detail !== expected.inboxDetail || clean(rows[0]) !== expected.diplomacyDetail) return { status: 'BLOCK', reason: 'stale button: visible offer changed' };
  const m = /^diplo-pend-\d+-.+-(\d+)-(\d+)$/.exec(expected.offerId);
  if (m && Number(m[1]) !== expected.turn) return { status: 'BLOCK', reason: 'stale button: offer belongs to an old turn', offerTurn: Number(m[1]), currentTurn: expected.turn };
  const buttons = Array.from(rows[0].querySelectorAll(buttonSelector)).filter(visible);
  if (buttons.length !== 1 || buttons[0].disabled) return { status: 'BLOCK', reason: 'target button missing, ambiguous, or disabled', count: buttons.length };
  buttons[0].click();
  return { status: 'CLICKED', id: expected.offerId, player: you[0], turn: expected.turn };
}

async function inspect(page, expected) {
  if (!page || typeof page.evaluate !== 'function') return block('expected an already-open Playwright Page');
  return page.evaluate(inspectVisiblePair, expected);
}

async function clickFresh(page, expected, buttonSelector) {
  if (!page || typeof page.evaluate !== 'function') return block('expected an already-open Playwright Page');
  if (typeof buttonSelector !== 'string' || !buttonSelector.trim()) return block('missing scoped button selector');
  return page.evaluate(clickFreshOfferButton, { expected, buttonSelector });
}

module.exports = { selectors: { inbox: INBOX_SELECTOR, diplomacy: DIPLOMACY_SELECTOR }, offerTurnFromId, pairRecords, inspectVisiblePair, clickFreshOfferButton, inspect, clickFresh };

'use strict';

// Read-only existingPage adapter. It never clicks, fills, opens or calls app internals.
const KEY = 'C22/MIG15/TASK01/G43/OP/PUBLIC-OFFER-SETUP/01';

function block(code, details = {}) { return { key: KEY, verdict: 'BLOCK', code, details }; }

function classify(snapshot, expected = {}) {
  if (!snapshot) return block('VISIBLE_PAGE_SNAPSHOT_MISSING');
  if (!expected.pageUrl) return block('EXPECTED_PAGE_URL_REQUIRED');
  if (snapshot.url !== expected.pageUrl) return block('PAGE_SUBSTITUTION', { expected: expected.pageUrl, actual: snapshot.url || null });
  if (!Number.isSafeInteger(expected.activeOwnerId)) return block('EXPECTED_ACTIVE_OWNER_ID_REQUIRED');
  if (snapshot.audienceCount !== 1) return block('PUBLIC_DIPLOMACY_AUDIENCE_MISSING_OR_AMBIGUOUS', { audienceCount: snapshot.audienceCount || 0 });
  if (!Number.isSafeInteger(snapshot.activeOwnerId) || snapshot.activeOwnerId !== expected.activeOwnerId) return block('ACTIVE_PLAYER_SUBSTITUTION_OR_OWNER_ID_MISSING', { expected: expected.activeOwnerId, actual: snapshot.activeOwnerId ?? null });
  if (!snapshot.activePlayerLabel) return block('ACTIVE_PLAYER_LABEL_MISSING');
  if (!Number.isSafeInteger(snapshot.currentTurn)) return block('PUBLIC_CURRENT_TURN_MISSING');
  if (snapshot.counterpartCount !== 1) return block('LEGAL_COUNTERPART_ROW_MISSING_OR_AMBIGUOUS', { counterpartCount: snapshot.counterpartCount || 0 });
  if (snapshot.contactVisible !== true) return block('CONTACT_OR_WAR_GATE_NOT_PUBLICLY_ESTABLISHED');
  if (snapshot.action8Count < 1 || snapshot.action8Enabled !== true) return block('TRIBUTE_ACTION_UNAVAILABLE', { count: snapshot.action8Count || 0, enabled: snapshot.action8Enabled === true });
  if (snapshot.basketCount !== 1) return block('PRE_SEND_BASKET_NOT_ALREADY_OPEN', { basketCount: snapshot.basketCount || 0, nextAction: 'An operator would have to open action 8; this reader does not.' });
  if (snapshot.tributeMode !== 'offer') return block('TRIBUTE_OFFER_MODE_NOT_SELECTED', { tributeMode: snapshot.tributeMode || null });
  if (snapshot.amount === null || snapshot.amount === undefined) return block('OFFER_AMOUNT_MISSING');
  if (snapshot.sendControlCount !== 1) return block('PRE_SEND_CONTROL_MISSING_OR_AMBIGUOUS', { count: snapshot.sendControlCount || 0 });
  if (snapshot.authenticOfferId) return block('UNEXPECTED_PRE_SEND_ID', { note: 'A generated truce-end inbox ID is not a pre-send ID.' });
  return {
    key: KEY, verdict: 'PRE_SEND_PUBLIC_FIELDS_OBSERVED',
    activePlayerLabel: snapshot.activePlayerLabel,
    activeOwnerId: snapshot.activeOwnerId,
    currentTurn: snapshot.currentTurn,
    counterpartLabel: snapshot.counterpartLabel || null,
    action: '8 / trybut_oferta', amount: snapshot.amount,
    sendControl: 'identified but untouched', authenticOfferId: null,
    nextMissing: 'The exact .cdb-submit click creates/submits the public proposal; later AI truce-end production creates diplo-truce-end-* and is required before patches 9403/9674 can bind a received offer.'
  };
}

async function observeExistingPage(existingPage, expected = {}) {
  if (!existingPage || typeof existingPage.evaluate !== 'function' || typeof existingPage.url !== 'function') return block('EXISTING_PAGE_REQUIRED');
  const url = existingPage.url();
  if (!expected.pageUrl) return block('EXPECTED_PAGE_URL_REQUIRED');
  if (url !== expected.pageUrl) return block('PAGE_SUBSTITUTION', { expected: expected.pageUrl, actual: url });
  const snapshot = await existingPage.evaluate(() => {
    const visible = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    const all = (sel) => [...document.querySelectorAll(sel)].filter(visible);
    const audience = all('.civ-diplo-aud');
    const actions = audience.flatMap(root => [...root.querySelectorAll('button[data-aid="8"]')].filter(visible));
    const basket = all('.civ-diplo-basket-overlay');
    const one = (selector, root = document) => {
      const xs = [...root.querySelectorAll(selector)].filter(visible);
      return xs.length === 1 ? xs[0] : null;
    };
    const modal = basket.length === 1 ? basket[0] : null;
    const mode = modal ? one('#cdb-treaty-trib-mode,.cdb-treaty-trib-mode', modal) : null;
    const amount = modal ? one('#cdb-treaty-gpt,.cdb-treaty-gpt', modal) : null;
    const send = modal ? one('.cdb-submit', modal) : null;
    const counterpart = audience.length === 1 ? one('.da-card.them .da-civname', audience[0]) : null;
    const playerCard = audience.length === 1 ? one('.da-card.you[data-owner-id]', audience[0]) : null;
    const turnNode = audience.length === 1 ? one('.civ-diplo-aud-box[data-current-turn]', audience[0]) : null;
    return {
      url: location.href,
      audienceCount: audience.length,
      activePlayerLabel: playerCard?.querySelector('.da-civname')?.textContent?.trim() || null,
      activeOwnerId: playerCard && /^\d+$/.test(playerCard.getAttribute('data-owner-id') || '') ? Number(playerCard.getAttribute('data-owner-id')) : null,
      counterpartCount: counterpart ? 1 : 0,
      counterpartLabel: counterpart?.textContent?.trim().slice(0, 180) || null,
      // Reaching this audience is gated by getDiplomaticContacts() in source. No private state is read.
      contactVisible: !!counterpart,
      action8Count: actions.length,
      action8Enabled: actions.some(action => !action.disabled),
      basketCount: basket.length,
      tributeMode: mode?.value || null,
      amount: amount?.value ?? null,
      sendControlCount: modal ? modal.querySelectorAll('.cdb-submit').length : 0,
      currentTurn: turnNode && /^\d+$/.test(turnNode.getAttribute('data-current-turn') || '') ? Number(turnNode.getAttribute('data-current-turn')) : null,
      // Deliberately only read a public attribute if one exists; no guessing or synthesis.
      authenticOfferId: modal?.getAttribute('data-inbox-id') || null
    };
  });
  return classify({ ...snapshot, url }, expected);
}

module.exports = { KEY, classify, observeExistingPage };

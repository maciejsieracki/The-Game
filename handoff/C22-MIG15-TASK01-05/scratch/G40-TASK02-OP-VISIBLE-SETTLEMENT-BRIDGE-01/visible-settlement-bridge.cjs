'use strict';

// C22/MIG15/TASK02/G40/OP/VISIBLE-SETTLEMENT-BRIDGE/01
// Host-supplied, already-open Playwright Page only. This reads rendered UI;
// it never creates attributes, reads app internals, launches a browser, or
// treats the trade-basket draft as a settled transaction.

const delta = require('./transaction-delta.cjs');

const block = (reason, detail = null) => ({ status: 'BLOCK', reason, detail });
const visible = el => !!el && el.isConnected && !!el.getClientRects().length;
const clean = el => (el?.innerText || '').replace(/\s+/g, ' ').trim();

// Serialized into the existing host page. The current build visibly renders
// inbox/diplomacy IDs, but pending-modal detail is only a title and reason.
function inspectVisibleSettlement(expected) {
  const vis = el => !!el && el.isConnected && !!el.getClientRects().length;
  const text = el => (el?.innerText || '').replace(/\s+/g, ' ').trim();
  if (!expected || typeof expected.offerId !== 'string' || !expected.offerId.trim())
    return { status: 'BLOCK', reason: 'expected offerId missing' };

  const aud = document.querySelector('.civ-diplo-aud');
  const inboxRows = Array.from(document.querySelectorAll('.sp-event[data-id]')).filter(vis);
  const diploRows = aud && vis(aud)
    ? Array.from(aud.querySelectorAll('.da-negot.incoming[data-negot-id]')).filter(vis)
    : [];
  const inbox = inboxRows.filter(row => row.getAttribute('data-id') === expected.offerId);
  const diplo = diploRows.filter(row => row.getAttribute('data-negot-id') === expected.offerId);
  if (inbox.length > 1 || diplo.length > 1)
    return { status: 'BLOCK', reason: 'visible offer ID collision', inboxCount: inbox.length, diplomacyCount: diplo.length };
  if (inbox.length !== 1 || diplo.length !== 1)
    return { status: 'BLOCK', reason: 'offer is not uniquely visible in inbox and diplomacy', inboxCount: inbox.length, diplomacyCount: diplo.length };

  const pending = Array.from(document.querySelectorAll('.civ-dip-pend')).filter(vis);
  const modal = pending.length === 1 ? pending[0] : null;
  const modalText = modal ? text(modal) : '';
  const acceptButtons = modal
    ? Array.from(modal.querySelectorAll('.civ-dip-acc')).filter(vis)
    : [];
  const basket = Array.from(document.querySelectorAll('.civ-diplo-basket')).filter(vis);
  const treasuryRows = Array.from(document.querySelectorAll('.civ-cs .psi-row')).filter(vis).flatMap(row => {
    const label = row.querySelector('.psi-lbl');
    const value = row.querySelector('.psi-val.gold');
    if (!vis(label) || !vis(value) || !/Skarbiec/i.test(text(label))) return [];
    const match = /-?\d+/.exec(text(value));
    return match ? [{ label: text(label), amount: Number(match[0]) }] : [];
  });
  const cityScreens = Array.from(document.querySelectorAll('.civ-cs')).filter(vis).map(text);
  const tradeDraftItems = basket.flatMap(box => Array.from(box.querySelectorAll('.cdb-item')).filter(vis).map(item => ({
    side: item.getAttribute('data-side'), text: text(item),
  })));

  return {
    status: 'VISIBLE_CONTEXT',
    offerId: expected.offerId,
    inboxText: text(inbox[0]),
    diplomacyText: text(diplo[0]),
    pendingModalCount: pending.length,
    pendingModalText: modalText,
    pendingAcceptButtonCount: acceptButtons.length,
    tradeBasketCount: basket.length,
    visibleTreasury: treasuryRows,
    visibleCityScreenCount: cityScreens.length,
    visibleCityScreenText: cityScreens.map(value => value.slice(0, 500)),
    visibleTradeDraftItems: tradeDraftItems,
    proof: {
      inboxAndDiplomacyPair: true,
      modalBoundToOfferId: !!modal && modal.getAttribute('data-id') === expected.offerId,
      modalShowsStructuredTerms: false,
      basketIsDraftOnly: basket.length > 0,
      visibleTreasuryAmounts: treasuryRows.length > 0,
      visibleCounterpartyBalances: false,
      visibleCityScreen: cityScreens.length > 0,
      visibleCityOwnerIds: false,
      visibleSettledTradeLedger: false,
    },
  };
}

// Deliberately does not click. The built pending decision modal lacks a
// visible offer-ID binding and renders no structured gold/city/trade terms;
// transaction-delta cannot be honestly called with caller-supplied terms.
async function bridgeVisibleSettlement(page, expected) {
  const contract = delta.validateExpected(expected);
  if (contract.status !== 'READY') return contract;
  if (!page || typeof page.evaluate !== 'function') return block('expected an already-open host Page');
  let visibleContext;
  try { visibleContext = await page.evaluate(inspectVisibleSettlement, expected); }
  catch (err) { return block('visible UI inspection failed', String(err?.message || err)); }
  if (visibleContext?.status !== 'VISIBLE_CONTEXT') return visibleContext || block('visible UI inspection returned no result');

  // Preserve the established transaction-delta decision boundary: it is only
  // usable when the visible screen supplies a structured record and state.
  // We do not synthesize either from expected input or draft widgets.
  const missing = [];
  if (!visibleContext.proof.modalBoundToOfferId) missing.push('pending accept modal has no visible offer-ID binding');
  if (!visibleContext.proof.modalShowsStructuredTerms) missing.push('pending modal has title/reason only; no visible structured settlement terms');
  if (expected.terms.some(term => term.type === 'gold')) missing.push('counterparty gold balances are not both visible');
  if (expected.terms.some(term => term.type === 'city')) missing.push('visible city owner IDs are not exposed by the city screen');
  if (expected.terms.some(term => term.type === 'trade')) missing.push('trade basket is a proposal draft, not a settled trade ledger');
  return {
    status: 'BLOCK',
    reason: 'visible game screens do not evidence the requested settlement; no accept action taken',
    missing,
    visibleContext,
    deltaBoundary: 'transaction-delta requires exact structured offer terms plus complete before/after state',
  };
}

module.exports = { inspectVisibleSettlement, bridgeVisibleSettlement };

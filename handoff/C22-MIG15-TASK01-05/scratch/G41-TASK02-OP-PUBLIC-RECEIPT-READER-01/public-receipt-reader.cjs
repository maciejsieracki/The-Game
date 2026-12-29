'use strict';

/*
 * Offline WIP: the frozen public build has no settlement receipt contract.
 * This reader deliberately refuses to infer a receipt from an inbox event,
 * a diplomacy row, a rendered deal, or a matching string ID.
 */
function readPublicReceipt(document, expected) {
  if (!document || !expected || typeof expected.offerId !== 'string' ||
      !expected.offerId || typeof expected.playerId !== 'string' ||
      typeof expected.recipientId !== 'string' ||
      expected.playerId === expected.recipientId) {
    return { status: 'BLOCK', reason: 'invalid expected offer and two distinct player IDs' };
  }

  const negotiationRows = Array.from(document.querySelectorAll(
    '.da-negot[data-negot-id][data-negot-linked]'))
    .filter(row => row.getAttribute('data-negot-id') === expected.offerId);
  const eventRows = Array.from(document.querySelectorAll('.sp-event[data-id]'))
    .filter(row => row.getAttribute('data-id') === expected.offerId);

  // These are public context surfaces, not a settlement receipt. Their
  // templates do not expose stable player IDs or a post-turn settlement state.
  return {
    status: 'BLOCK',
    reason: 'frozen public templates expose no offer-bound receipt with both player IDs and post-turn settlement state',
    evidence: {
      matchingNegotiationRows: negotiationRows.length,
      linkedSides: negotiationRows.map(row => row.getAttribute('data-negot-linked')),
      matchingEventRows: eventRows.length,
      eventIdsAreOfferBoundByTemplate: false,
      stablePlayerIdsPresentByTemplate: false,
      settledStatePresentByTemplate: false,
    },
  };
}

module.exports = { readPublicReceipt };

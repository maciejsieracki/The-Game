'use strict';

const BRIDGE_KEY = 'C22/MIG15/TASK02/G30/OP/CESSION-RECEIPT-BOUND-BRIDGE/01';

function prepareBinding(bridge, facts) {
  if (!bridge || bridge.taskKey !== BRIDGE_KEY || bridge.status !== 'PRECLICK_BOUND') throw new Error('BLOCK: bridge 7771 receipt is not pre-click bound');
  if (!bridge.offerId || !bridge.cityName || !bridge.recipientName || !Number.isSafeInteger(bridge.pricePw) || bridge.pricePw <= 0) {
    throw new Error('BLOCK: bridge receipt lacks exact offer, city, recipient, or positive price');
  }
  if (!bridge.pageUrl || bridge.pageUrl !== facts.pageUrl) throw new Error('BLOCK: host page differs from the pre-click bridge page');
  if (!facts.gameSessionId || facts.gameSessionId === 'UNKNOWN' || facts.gameSessionId !== facts.gameSessionIdAfter) {
    throw new Error('BLOCK: real public gameSessionId is missing or changed');
  }
  for (const field of ['offerId', 'cityName', 'recipientName', 'pricePw']) {
    if (facts[field] !== bridge[field]) throw new Error(`BLOCK: live public ${field} differs from bridge receipt`);
  }
  if (facts.ownerBefore === facts.expectedOwnerText) throw new Error('BLOCK: owner already matches recipient before acceptance; refusing replay');
  return { gameSessionId: facts.gameSessionId, pageUrl: bridge.pageUrl, offerId: bridge.offerId, cityName: bridge.cityName,
    recipientName: bridge.recipientName, pricePw: bridge.pricePw, expectedOwnerText: facts.expectedOwnerText };
}

function verifyPostAcceptance(bound, evidence) {
  if (!evidence || evidence.accepted !== true || !evidence.confirmationText) throw new Error('BLOCK: public acceptance confirmation is missing');
  if (evidence.gameSessionId !== bound.gameSessionId || evidence.pageUrl !== bound.pageUrl) throw new Error('BLOCK: acceptance occurred in a different game session/page');
  if (evidence.offerId !== bound.offerId || evidence.cityName !== bound.cityName || evidence.recipientName !== bound.recipientName) {
    throw new Error('BLOCK: accepted offer identity/city/recipient differs from bridge receipt');
  }
  if (evidence.ownerAfter !== bound.expectedOwnerText || evidence.cityAfter !== bound.cityName) throw new Error('FAIL: public post-accept city owner/name mismatch');
  if (!Number.isSafeInteger(evidence.pwBefore) || !Number.isSafeInteger(evidence.pwAfter)
      || Math.abs(evidence.pwAfter - evidence.pwBefore) !== bound.pricePw) throw new Error('FAIL: public PW delta differs from accepted price');
  return { accepted: true, offerId: bound.offerId, cityName: bound.cityName, recipientName: bound.recipientName,
    pricePw: bound.pricePw, pwBefore: evidence.pwBefore, pwAfter: evidence.pwAfter, ownerAfter: evidence.ownerAfter };
}

module.exports = { prepareBinding, verifyPostAcceptance };

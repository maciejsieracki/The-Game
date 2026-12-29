'use strict';

const PREPARE_KEY = 'C22/MIG15/TASK02/G30/OP/PUBLIC-CESSION-OFFER-SETUP/01';
const BUILD_ID = 'cfbe-task14-6d5853d1';

function validateReceipt(receipt) {
  if (!receipt || receipt.taskKey !== PREPARE_KEY || receipt.status !== 'PREPARED_PENDING_NOT_ACCEPTED' || receipt.exitCode !== 0) {
    throw new Error('BLOCK: setup receipt is absent, unkeyed, or not a prepared pending offer');
  }
  if (receipt.buildId !== BUILD_ID || typeof receipt.pageUrl !== 'string' || !/^http:\/\/(127\.0\.0\.1|localhost):/.test(receipt.pageUrl)) {
    throw new Error('BLOCK: setup receipt is not pinned to the expected local build and page');
  }
  const proposal = receipt.proposal;
  if (!proposal || !proposal.id || !proposal.cityName || !proposal.recipientName || !Number.isSafeInteger(proposal.pricePw) || proposal.pricePw <= 0) {
    throw new Error('BLOCK: setup receipt lacks offer ID, city, positive PW price, or recipient');
  }
  if (proposal.accepted === true || receipt.accepted === true) throw new Error('BLOCK: setup receipt already records an accepted offer');
  return { id: String(proposal.id), cityName: String(proposal.cityName), pricePw: proposal.pricePw, recipientName: String(proposal.recipientName), pageUrl: receipt.pageUrl };
}
function bindPublicControl(receipt, observed, click) {
  const expected = validateReceipt(receipt);
  for (const field of ['id', 'cityName', 'pricePw', 'recipientName']) {
    if (observed[field] !== expected[field]) throw new Error(`BLOCK: pre-click binding mismatch in ${field}`);
  }
  if (typeof click !== 'function') throw new Error('BLOCK: click callback missing');
  return { ready: true, clicked: false, offerId: expected.id, cityName: expected.cityName, pricePw: expected.pricePw, recipientName: expected.recipientName };
}

module.exports = { validateReceipt, bindPublicControl };

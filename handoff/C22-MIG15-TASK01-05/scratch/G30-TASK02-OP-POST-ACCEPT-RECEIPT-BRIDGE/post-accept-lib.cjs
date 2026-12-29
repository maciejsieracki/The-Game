'use strict';

function validatePostAccept(bridgeReceipt, controlReceipt) {
  if (!bridgeReceipt || bridgeReceipt.taskKey !== 'C22/MIG15/TASK02/G30/OP/CESSION-RECEIPT-BOUND-BRIDGE/01' || bridgeReceipt.status !== 'PRECLICK_BOUND') {
    throw new Error('BLOCK: pre-click bridge receipt is absent or not bound');
  }
  if (!controlReceipt || controlReceipt.taskKey !== 'C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/01' || controlReceipt.accepted !== true) {
    throw new Error('BLOCK: keyed accepted control receipt is absent');
  }
  if (!bridgeReceipt.gameSessionId || bridgeReceipt.gameSessionId === 'UNKNOWN' || bridgeReceipt.gameSessionId !== controlReceipt.gameSessionId) {
    throw new Error('BLOCK: same game session is not proven by both receipts');
  }
  if (!bridgeReceipt.offerId || bridgeReceipt.offerId !== controlReceipt.offerId) throw new Error('BLOCK: accepted offer ID does not match pre-click bridge');
  if (!bridgeReceipt.pageUrl || bridgeReceipt.pageUrl !== controlReceipt.pageUrl) throw new Error('BLOCK: offer page/session URL mismatch');
  if (!bridgeReceipt.cityName || bridgeReceipt.cityName !== controlReceipt.cityName) throw new Error('BLOCK: accepted city does not match pre-click bridge');
  if (!bridgeReceipt.recipientName || bridgeReceipt.recipientName !== controlReceipt.recipientName) throw new Error('BLOCK: accepted recipient does not match pre-click bridge');
  if (!Number.isSafeInteger(bridgeReceipt.pricePw) || bridgeReceipt.pricePw <= 0 || controlReceipt.acceptedPricePw !== bridgeReceipt.pricePw) {
    throw new Error('BLOCK: accepted price does not match pre-click PW price');
  }
  const before = controlReceipt.before;
  const after = controlReceipt.afterReadback;
  if (!before || !after || before.cityNameText !== bridgeReceipt.cityName || after.cityNameText !== bridgeReceipt.cityName) {
    throw new Error('BLOCK: control readback does not identify the bound city before and after');
  }
  if (!before.ownerText || before.ownerText === controlReceipt.expectedOwnerText || after.ownerText !== controlReceipt.expectedOwnerText) {
    throw new Error('BLOCK: post-accept public owner does not match the recipient');
  }
  if (!Number.isSafeInteger(controlReceipt.pwBefore) || !Number.isSafeInteger(controlReceipt.pwAfter)
      || Math.abs(controlReceipt.pwAfter - controlReceipt.pwBefore) !== bridgeReceipt.pricePw) {
    throw new Error('BLOCK: public PW delta is missing or differs from accepted price');
  }
  return {
    offerId: bridgeReceipt.offerId, cityName: bridgeReceipt.cityName, recipientName: bridgeReceipt.recipientName,
    pageUrl: bridgeReceipt.pageUrl, pricePw: bridgeReceipt.pricePw, pwBefore: controlReceipt.pwBefore,
  };
}

module.exports = { validatePostAccept };

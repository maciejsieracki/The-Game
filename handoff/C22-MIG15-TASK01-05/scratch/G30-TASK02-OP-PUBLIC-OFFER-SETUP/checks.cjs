'use strict';

function parsePrice(text) {
  const match = String(text || '').match(/(?:wycena\s*)?([0-9][0-9\s.,]*)\s*PW\b/i);
  if (!match) return null;
  const amount = Number(match[1].replace(/[\s.,]/g, ''));
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}
function checkRecipientAndPrice(record, expected) {
  if (!record || record.recipientName !== expected.recipientName) {
    throw new Error('REJECTED: visible recipient does not match the requested recipient');
  }
  if (!record.cityName || record.cityName !== expected.cityName) {
    throw new Error('REJECTED: visible city name is absent or does not match the requested city');
  }
  if (parsePrice(record.priceText) === null) {
    throw new Error('REJECTED: cession has no positive visible price in PW');
  }
  return { recipientName: record.recipientName, cityName: record.cityName, priceText: record.priceText, pricePw: parsePrice(record.priceText) };
}
function visibleText(element) {
  if (!element || !element.isConnected || element.getClientRects().length === 0) return '';
  return String(element.innerText || element.textContent || '').trim();
}

module.exports = { parsePrice, checkRecipientAndPrice, visibleText };

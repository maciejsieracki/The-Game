'use strict';

const assert = require('node:assert/strict');
const { parsePrice, checkRecipientAndPrice } = require('./checks.cjs');

assert.equal(parsePrice('Ateny · wycena 1 250 PW'), 1250);
assert.equal(parsePrice('Ateny · brak wyceny'), null);
assert.equal(checkRecipientAndPrice({ recipientName: 'Egipt', cityName: 'Ateny', priceText: 'Ateny · 1250 PW' }, { recipientName: 'Egipt', cityName: 'Ateny' }).pricePw, 1250);
assert.throws(() => checkRecipientAndPrice({ recipientName: 'Grecy', cityName: 'Ateny', priceText: 'Ateny · 1250 PW' }, { recipientName: 'Egipt', cityName: 'Ateny' }), /REJECTED: visible recipient/);
assert.throws(() => checkRecipientAndPrice({ recipientName: 'Egipt', cityName: 'Ateny', priceText: 'Ateny' }, { recipientName: 'Egipt', cityName: 'Ateny' }), /REJECTED: cession has no positive visible price/);
assert.throws(() => checkRecipientAndPrice({ recipientName: 'Egipt', cityName: '', priceText: 'Ateny · 1250 PW' }, { recipientName: 'Egipt', cityName: 'Ateny' }), /REJECTED: visible city name/);

process.stdout.write('PASS: public offer preflight rejects wrong recipient, missing/zero price, and wrong city; no accept or balance selector is exercised. Synthetic values only.\n');

'use strict';

const assert = require('node:assert/strict');
const { prepareBinding, verifyPostAcceptance } = require('./producer-lib.cjs');

const bridge = { taskKey: 'C22/MIG15/TASK02/G30/OP/CESSION-RECEIPT-BOUND-BRIDGE/01', status: 'PRECLICK_BOUND',
  pageUrl: 'http://127.0.0.1:4173/game', offerId: 'offer-42', cityName: 'Ateny', pricePw: 1250, recipientName: 'Egipt' };
const facts = { pageUrl: bridge.pageUrl, gameSessionId: 'real-session-7', gameSessionIdAfter: 'real-session-7',
  offerId: bridge.offerId, cityName: bridge.cityName, pricePw: bridge.pricePw,
  recipientName: bridge.recipientName, ownerBefore: 'Grecy', expectedOwnerText: 'Egipt' };
const bound = prepareBinding(bridge, facts);
const accepted = { accepted: true, confirmationText: 'Oferta zaakceptowana', gameSessionId: 'real-session-7', pageUrl: bridge.pageUrl,
  offerId: bridge.offerId, cityName: bridge.cityName, recipientName: bridge.recipientName,
  ownerAfter: 'Egipt', cityAfter: 'Ateny', pwBefore: 500, pwAfter: 1750 };
assert.equal(verifyPostAcceptance(bound, accepted).accepted, true);
assert.throws(() => prepareBinding(bridge, { ...facts, gameSessionId: 'real-session-7', gameSessionIdAfter: 'foreign-session-9' }), /real public gameSessionId is missing or changed/);
assert.throws(() => prepareBinding(bridge, { ...facts, gameSessionId: 'UNKNOWN' }), /real public gameSessionId is missing or changed/);
assert.throws(() => prepareBinding(bridge, { ...facts, pageUrl: 'http://127.0.0.1:4174/game' }), /host page differs from the pre-click bridge page/);
assert.throws(() => verifyPostAcceptance(bound, { ...accepted, accepted: false }), /public acceptance confirmation is missing/);
assert.throws(() => verifyPostAcceptance(bound, { ...accepted, confirmationText: '' }), /public acceptance confirmation is missing/);
assert.throws(() => verifyPostAcceptance(bound, { ...accepted, ownerAfter: 'Grecy' }), /owner\/name mismatch/);
assert.throws(() => verifyPostAcceptance(bound, { ...accepted, pwAfter: 1751 }), /PW delta differs from accepted price/);
assert.throws(() => verifyPostAcceptance(bound, { ...accepted, offerId: 'offer-43' }), /offer identity\/city\/recipient differs/);
process.stdout.write('PASS: synthetic valid producer receipt; foreign/UNKNOWN session, missing acceptance, wrong owner, PW mismatch, and wrong offer block.\n');

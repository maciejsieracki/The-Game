'use strict';

const assert = require('node:assert/strict');
const { validatePostAccept } = require('./post-accept-lib.cjs');

const bridge = {
  taskKey: 'C22/MIG15/TASK02/G30/OP/CESSION-RECEIPT-BOUND-BRIDGE/01', status: 'PRECLICK_BOUND',
  gameSessionId: 'game-session-A', pageUrl: 'http://127.0.0.1:4173/game', offerId: 'offer-42',
  cityName: 'Ateny', recipientName: 'Egipt', pricePw: 1250,
};
const control = {
  taskKey: 'C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/01', accepted: true,
  gameSessionId: 'game-session-A', pageUrl: bridge.pageUrl, offerId: bridge.offerId,
  cityName: bridge.cityName, recipientName: bridge.recipientName, acceptedPricePw: 1250,
  expectedOwnerText: 'Egipt', pwBefore: 500, pwAfter: 1750,
  before: { cityNameText: 'Ateny', ownerText: 'Grecy', balanceText: '100 zł' },
  afterReadback: { cityNameText: 'Ateny', ownerText: 'Egipt', balanceText: '100 zł' },
};

assert.equal(validatePostAccept(bridge, control).pwBefore, 500, 'positive complete synthetic receipt binds');
for (const [label, changed] of [
  ['owner', { ...control, afterReadback: { ...control.afterReadback, ownerText: 'Grecy' } }],
  ['PW', { ...control, pwAfter: 1751 }],
  ['session', { ...control, gameSessionId: 'game-session-B' }],
  ['offer', { ...control, offerId: 'offer-43' }],
]) {
  assert.throws(() => validatePostAccept(bridge, changed), /BLOCK:/, `${label} mismatch must block`);
}
const existing7728Shape = {
  taskKey: control.taskKey, status: 'PASS_WITH_NOTES', before: control.before,
  afterAccept: control.afterReadback, afterReadback: control.afterReadback,
};
assert.throws(() => validatePostAccept(bridge, existing7728Shape), /keyed accepted control receipt is absent/,
  'actual 7728 probe output lacks keyed offer/session/PW fields and must not be upgraded');
process.stdout.write('PASS: complete offline receipt binds; wrong owner, PW, session, or offer blocks; actual 7728 shape remains BLOCK. Synthetic positive only.\n');

'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const bridge = require('./visible-settlement-bridge.cjs');

const buildPath = path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02', 'index.html');
const build = fs.readFileSync(buildPath);
assert.equal(build.length, 21656369, 'frozen host template byte length');
assert.equal(crypto.createHash('sha256').update(build).digest('hex'), '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26');
const html = build.toString('utf8');
for (const token of ['sp-event sp-blocking sp-expanded', 'da-negot incoming da-negot-linked', 'civ-dip-pend', 'civ-dip-acc', 'civ-diplo-basket', 'cdb-item', 'psi-row', 'psi-lbl', 'psi-val gold', 'civ-cs'])
  assert.ok(html.includes(token), `frozen UI template contains ${token}`);
assert.ok(!html.includes('data-deal-terms'), 'no data-deal-terms contract exists in frozen build');
assert.ok(!html.includes('civ-bal'), 'balance overlay is not in this frozen build');

const el = (label, attrs = {}, kids = []) => ({
  innerText: label, isConnected: true,
  getClientRects: () => [1], getAttribute: name => attrs[name] ?? null,
  querySelector: selector => kids.find(k => k.selector === selector) || null,
  querySelectorAll: selector => kids.filter(k => k.selector === selector),
});
const expected = {
  offerId: 'diplo-pend-4-accepted-peace-12-0', playerId: 'p0', playerLabel: 'Ateny',
  recipientId: 'p4', recipientLabel: 'Sparta',
  terms: [{ type: 'gold', direction: 'player-to-recipient', amount: 25 }],
};
function pageDom({ inboxCount = 1, diplomacyCount = 1, modalCount = 1, basketCount = 1 } = {}) {
  const inbox = Array.from({ length: inboxCount }, () => el('Skrzynka: propozycja pokoju', { 'data-id': expected.offerId }));
  const diplo = Array.from({ length: diplomacyCount }, () => Object.assign(el('Dyplomacja: propozycja pokoju', { 'data-negot-id': expected.offerId }), { selector: '.da-negot.incoming[data-negot-id]' }));
  const modal = Array.from({ length: modalCount }, () => el('Sparta: Propozycja pokoju Pokój na granicy', {}, [
    Object.assign(el('Akceptuj'), { selector: '.civ-dip-acc' }),
  ]));
  const basket = Array.from({ length: basketCount }, () => el('Handel Co oddaję 25 Pieniądze', {}, [Object.assign(el('25 Pieniądze'), { selector: '.cdb-item', getAttribute: name => name === 'data-side' ? 'give' : null })]));
  const treasuryRow = Object.assign(el('Skarbiec 100', {}, [Object.assign(el('Skarbiec'), { selector: '.psi-lbl' }), Object.assign(el('100 (+2)'), { selector: '.psi-val.gold' })]), { selector: '.civ-cs .psi-row' });
  const cityPanel = Object.assign(el('Widoczne miasto Ateny'), { selector: '.civ-cs' });
  const aud = el('audience', {}, diplo);
  aud.querySelectorAll = selector => selector === '.da-negot.incoming[data-negot-id]' ? diplo : [];
  global.document = {
    querySelector: selector => selector === '.civ-diplo-aud' ? aud : null,
    querySelectorAll: selector => selector === '.sp-event[data-id]' ? inbox : selector === '.civ-dip-pend' ? modal : selector === '.civ-diplo-basket' ? basket : selector === '.civ-cs .psi-row' ? [treasuryRow] : selector === '.civ-cs' ? [cityPanel] : [],
  };
  let clicks = 0;
  const page = { evaluate: async (fn, arg) => fn(arg), locator: () => ({ click: async () => { clicks++; } }) };
  return { page, clicks: () => clicks };
}

(async () => {
  let fixture = pageDom();
  const snapshot = await fixture.page.evaluate(bridge.inspectVisibleSettlement, expected);
  assert.equal(snapshot.status, 'VISIBLE_CONTEXT');
  assert.equal(snapshot.proof.inboxAndDiplomacyPair, true);
  assert.equal(snapshot.proof.modalBoundToOfferId, false, 'actual modal has no visible ID binding');
  assert.equal(snapshot.proof.modalShowsStructuredTerms, false, 'title/reason is not a term ledger');
  assert.equal(snapshot.proof.basketIsDraftOnly, true, 'draft basket cannot prove a settled trade');
  assert.deepEqual(snapshot.visibleTreasury, [{ label: 'Skarbiec', amount: 100 }], 'visible player treasury is captured without attributing it to a party ID');
  assert.equal(snapshot.visibleCityScreenCount, 1, 'visible city screen text can be captured without asserting owner ID');
  assert.equal(snapshot.visibleTradeDraftItems[0].side, 'give');
  const result = await bridge.bridgeVisibleSettlement(fixture.page, expected);
  assert.equal(result.status, 'BLOCK');
  assert.ok(result.missing.some(x => x.includes('modal has no visible offer-ID')));
  assert.ok(result.missing.some(x => x.includes('counterparty gold balances')));
  assert.equal(fixture.clicks(), 0, 'bridge must not click an unbound accept control');

  fixture = pageDom({ inboxCount: 2 });
  assert.equal((await fixture.page.evaluate(bridge.inspectVisibleSettlement, expected)).reason, 'visible offer ID collision');
  fixture = pageDom({ diplomacyCount: 0 });
  assert.equal((await fixture.page.evaluate(bridge.inspectVisibleSettlement, expected)).reason, 'offer is not uniquely visible in inbox and diplomacy');
  fixture = pageDom({ modalCount: 0, basketCount: 0 });
  const noModal = await bridge.bridgeVisibleSettlement(fixture.page, expected);
  assert.equal(noModal.status, 'BLOCK');
  assert.equal(fixture.clicks(), 0);
  console.log('VISIBLE_SETTLEMENT_BRIDGE_OFFLINE_OK: frozen build selectors/hash; paired visible IDs; duplicate/missing surface; unbound modal; no terms/balances/city ownership/settled trade; no click.');
})().catch(err => { console.error(err); process.exitCode = 1; });

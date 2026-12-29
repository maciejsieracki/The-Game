'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const pair = require('./inbox-diplomacy-pair.cjs');

const buildPath = path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02', 'index.html');
const build = fs.readFileSync(buildPath);
assert.equal(build.length, 21656369, 'must inspect the pinned G39 host build bytes');
assert.equal(crypto.createHash('sha256').update(build).digest('hex'), '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26');
const html = build.toString('utf8');
assert.ok(html.includes('sp-event sp-blocking sp-expanded" data-id="'), 'built inbox events bind data-id');
assert.ok(html.includes('da-negot incoming da-negot-linked'), 'built diplomacy surface has incoming rows');
assert.ok(html.includes('data-negot-id="'), 'built diplomacy rows bind negotiation IDs');
assert.ok(html.includes('da-card you'), 'built audience has a player-side card');

const expected = { offerId: 'diplo-pend-4-accepted-peace-12-0', turn: 12, playerLabel: 'Ateny' };
assert.equal(pair.offerTurnFromId(expected.offerId), 12);
const inbox = [{ id: expected.offerId, player: 'Ateny', detail: 'Skrzynka: propozycja pokoju' }];
const diplomacy = [{ id: expected.offerId, player: 'Ateny', detail: 'Dyplomacja: propozycja pokoju' }];
assert.equal(pair.pairRecords(inbox, diplomacy, expected).status, 'READY', 'different render text does not defeat exact ID identity');
assert.equal(pair.pairRecords(inbox, diplomacy, { ...expected, turn: 13 }).reason, 'offer belongs to an old turn');
assert.equal(pair.pairRecords([...inbox, { ...inbox[0] }], diplomacy, expected).reason, 'offer-id collision: duplicate visible rows');
assert.equal(pair.pairRecords(inbox, [], expected).reason, 'offer is not uniquely visible in both inbox and diplomacy');
assert.equal(pair.pairRecords(inbox, diplomacy, { ...expected, playerLabel: 'Sparta' }).reason, 'active player/counterparty context changed');

// Test the serialized click guard with a tiny DOM double; no browser is launched.
let clickCount = 0;
const el = (text, attrs = {}, children = []) => ({
  innerText: text, isConnected: true, disabled: false,
  getClientRects: () => [1], getAttribute: name => attrs[name] ?? null,
  querySelectorAll: selector => selector === '.da-card.you .da-civname' ? children.filter(x => x.role === 'player') : selector === '.da-negot[data-negot-id]' ? children.filter(x => x.role === 'diplomacy') : selector === '.approve' ? children.filter(x => x.role === 'button') : [],
  click: () => { clickCount++; }
});
const player = label => Object.assign(el(label), { role: 'player' });
const row = (id, text, role, children = []) => Object.assign(el(text, { 'data-id': id, 'data-negot-id': id }, children), { role });
const btn = () => Object.assign(el('Accept'), { role: 'button' });
function pageDom(activePlayer, offerId, button = true) {
  const b = btn();
  const diploRow = row(offerId, 'Dyplomacja: propozycja pokoju', 'diplomacy', button ? [b] : []);
  const aud = Object.assign(el('audience', {}, [player(activePlayer), diploRow]), { querySelectorAll: selector => selector === '.da-card.you .da-civname' ? [player(activePlayer)] : selector === '.da-negot[data-negot-id]' ? [diploRow] : [] });
  const inboxRow = row(offerId, 'Skrzynka: propozycja pokoju', 'inbox');
  global.document = { querySelector: selector => selector === '.civ-diplo-aud' ? aud : null, querySelectorAll: selector => selector === '.sp-event[data-id]' ? [inboxRow] : [] };
  return { diplomacyDetail: diploRow.innerText, inboxDetail: inboxRow.innerText };
}
const details = pageDom('Ateny', expected.offerId);
assert.equal(pair.clickFreshOfferButton({ expected: { ...expected, ...details }, buttonSelector: '.approve' }).status, 'CLICKED');
assert.equal(clickCount, 1);
const staleDetails = pageDom('Sparta', expected.offerId);
assert.equal(pair.clickFreshOfferButton({ expected: { ...expected, ...staleDetails }, buttonSelector: '.approve' }).reason, 'stale button: active player changed');
assert.equal(clickCount, 1, 'stale player must not activate button');
const oldId = 'diplo-pend-4-accepted-peace-11-0';
const oldDetails = pageDom('Ateny', oldId);
assert.equal(pair.clickFreshOfferButton({ expected: { ...expected, offerId: oldId, ...oldDetails }, buttonSelector: '.approve' }).reason, 'stale button: offer belongs to an old turn');
assert.equal(clickCount, 1, 'old-turn offer must not activate button');

for (const callback of [pair.inspectVisiblePair, pair.clickFreshOfferButton]) {
  assert.ok(callback.toString().length > 100);
  assert.ok(!/require\s*\(|process\.|__dirname|module\./.test(callback.toString()));
}
console.log('OFFLINE_NEGATIVE_TESTS_OK: pinned build templates/hash; exact-ID pair; ID collision; missing counterpart surface; old turn; changed player click guard. No browser/runtime started.');

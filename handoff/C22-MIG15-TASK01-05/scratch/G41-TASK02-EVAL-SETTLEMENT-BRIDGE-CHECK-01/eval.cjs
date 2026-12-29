'use strict';

// Independent static/offline check of the G40 bridge against the frozen public build.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const bridge = require('../G40-TASK02-OP-VISIBLE-SETTLEMENT-BRIDGE-01/visible-settlement-bridge.cjs');
const delta = require('../G40-TASK02-OP-VISIBLE-SETTLEMENT-BRIDGE-01/transaction-delta.cjs');

const buildPath = path.resolve(__dirname, '..', 'host-task14-cfbe3ae0-02', 'index.html');
const build = fs.readFileSync(buildPath);
const html = build.toString('utf8');
assert.equal(build.length, 21656369);
assert.equal(crypto.createHash('sha256').update(build).digest('hex'), '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26');

// These are emitted by the actual public templates in the frozen build.
assert.match(html, /function t8t\([^]*?o\.innerHTML="<h2>"\+i\+\$un\(n\.title\)\+"<\/h2><p>"\+\$un\(n\.detail\)/);
assert.ok(html.includes('civ-dip-acc'));
assert.match(html, /data-negot-id="'\+Oa\(n\.id\)\+'" data-negot-linked="they"/);
assert.match(html, /n\.dealPayload\?pre\(n,"they",!0\)/);
assert.match(html, /class="da-deal-detail"/);
assert.match(html, /case"zloto"/);
assert.match(html, /case"miasto"/);
assert.match(html, /case"surowiec_ilosc"/);
assert.ok(html.includes('civ-diplo-basket'));
assert.ok(html.includes('cdb-item'));
assert.ok(html.includes('psi-row'));
assert.ok(html.includes('psi-lbl'));
assert.ok(html.includes('psi-val gold'));
assert.ok(!html.includes('data-deal-terms'));
assert.ok(!html.includes('data-recipient-id'));
assert.ok(!html.includes('data-player-id'));

const el = (label, attrs = {}, kids = []) => ({
  innerText: label, isConnected: true, getClientRects: () => [1],
  getAttribute: name => attrs[name] ?? null,
  querySelector: selector => kids.find(k => k.selector === selector) || null,
  querySelectorAll: selector => kids.filter(k => k.selector === selector),
});
const offerId = 'public-template-offer-7';
function templateDom({ modalText = 'Their offer. Details shown in diplomacy row.', tradeDraft = [], city = 'City panel', treasury = '100' } = {}) {
  const inbox = el('Inbox: pending offer', { 'data-id': offerId });
  const diplomacy = Object.assign(el('Incoming offer from Sparta: visible deal details', { 'data-negot-id': offerId, 'data-negot-linked': 'they' }), { selector: '.da-negot.incoming[data-negot-id]' });
  const modal = el(modalText, {}, [Object.assign(el('Accept'), { selector: '.civ-dip-acc' })]);
  const basketItems = tradeDraft.map(t => Object.assign(el(t), { selector: '.cdb-item', getAttribute: name => name === 'data-side' ? 'give' : null }));
  const basket = el('Draft proposal basket', {}, basketItems);
  const label = Object.assign(el('Treasury'), { selector: '.psi-lbl' });
  const value = Object.assign(el(treasury), { selector: '.psi-val.gold' });
  const row = Object.assign(el('Treasury ' + treasury, {}, [label, value]), { selector: '.civ-cs .psi-row' });
  const cityPanel = Object.assign(el(city), { selector: '.civ-cs' });
  const aud = el('Diplomacy audience', {}, [diplomacy]);
  aud.querySelectorAll = sel => sel === '.da-negot.incoming[data-negot-id]' ? [diplomacy] : [];
  global.document = {
    querySelector: sel => sel === '.civ-diplo-aud' ? aud : null,
    querySelectorAll: sel => ({
      '.sp-event[data-id]': [inbox], '.civ-dip-pend': [modal],
      '.civ-diplo-basket': [basket], '.civ-cs .psi-row': [row], '.civ-cs': [cityPanel],
    }[sel] || []),
  };
  let clicks = 0;
  const page = { evaluate: async (fn, arg) => fn(arg), locator: () => ({ click: async () => { clicks++; } }) };
  return { page, clicks: () => clicks, diplomacy };
}
function expected(type, recipientId = 'p7') {
  const term = type === 'gold' ? { type, direction: 'player-to-recipient', amount: 25 }
    : type === 'city' ? { type, direction: 'recipient-to-player', cityId: 'city-1', cityName: 'Sparta' }
    : { type: 'trade', direction: 'recipient-to-player', resourceId: 'iron', resourceName: 'Iron', quantity: 2, schedule: 'per-turn', turns: 3 };
  return { offerId, playerId: 'p0', playerLabel: 'Athens', recipientId, recipientLabel: 'Sparta', terms: [term] };
}

(async () => {
  const observations = {};
  for (const kind of ['gold', 'cession', 'trade']) {
    const fixture = templateDom({ tradeDraft: kind === 'trade' ? ['Iron: 2 per turn'] : [] });
    const e = expected(kind === 'cession' ? 'city' : kind);
    const result = await bridge.bridgeVisibleSettlement(fixture.page, e);
    assert.equal(result.status, 'BLOCK', `${kind} cannot be called settled from these public observations`);
    assert.equal(fixture.clicks(), 0);
    assert.equal(result.visibleContext?.proof.modalBoundToOfferId, false);
    assert.equal(result.visibleContext?.proof.modalShowsStructuredTerms, false);
    if (kind === 'gold') assert.ok(result.missing.some(s => s.includes('counterparty gold balances')));
    if (kind === 'cession') assert.ok(result.missing.some(s => s.includes('city owner IDs')));
    if (kind === 'trade') {
      assert.equal(result.visibleContext.visibleTradeDraftItems[0].text, 'Iron: 2 per turn');
      assert.ok(result.missing.some(s => s.includes('settled trade ledger')));
    }
    observations[kind] = { status: result.status, visibleInbox: result.visibleContext.inboxText, visibleDiplomacy: result.visibleContext.diplomacyText, visibleModalText: result.visibleContext.pendingModalText, clickCount: fixture.clicks() };
  }

  const unchangedBefore = { gold: { p0: 100, p7: 50 }, cityOwners: { 'city-1': 'p7' }, tradeLedger: [] };
  const unchanged = delta.expectedStateDelta(unchangedBefore, structuredClone(unchangedBefore), expected('gold'));
  assert.equal(unchanged.status, 'BLOCK');
  assert.equal(unchanged.reason, 'gold balances do not show the exact expected transfer');
  observations.unchangedState = { status: unchanged.status, reason: unchanged.reason, publicTemplateStateReader: false };

  const wrongRecipientFixture = templateDom();
  assert.equal(wrongRecipientFixture.diplomacy.getAttribute('data-recipient-id'), null);
  assert.equal(wrongRecipientFixture.diplomacy.getAttribute('data-player-id'), null);
  const wrongRecipient = await bridge.bridgeVisibleSettlement(wrongRecipientFixture.page, expected('gold', 'p999'));
  assert.equal(wrongRecipient.status, 'BLOCK');
  assert.equal(wrongRecipientFixture.clicks(), 0);
  observations.wrongRecipient = { status: wrongRecipient.status, stableRecipientIdInPublicOfferAttributes: false, visibleRecipientNameMayBeInRowText: true, bridgeRecipientMismatchCheck: false, clickCount: wrongRecipientFixture.clicks() };

  console.log(JSON.stringify({ result: 'G41_SETTLEMENT_BRIDGE_EVAL_OK', buildBytes: build.length, buildSha256: crypto.createHash('sha256').update(build).digest('hex'), observations }, null, 2));
})().catch(err => { console.error(err); process.exitCode = 1; });

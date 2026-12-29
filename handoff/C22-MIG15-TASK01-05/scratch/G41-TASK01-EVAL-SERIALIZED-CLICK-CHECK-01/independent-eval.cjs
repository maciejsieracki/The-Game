'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const path = require('node:path');
const pair = require('./inbox-diplomacy-pair.cjs');

const root = __dirname;
const build = fs.readFileSync(path.join(root, 'index.html'));
assert.equal(build.length, 21656369);
assert.equal(crypto.createHash('sha256').update(build).digest('hex'), '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26');
const html = build.toString('utf8');
for (const [label, needle] of [
  ['inbox selector contract', 'sp-event sp-blocking sp-expanded" data-id="'],
  ['diplomacy selector contract', 'da-negot incoming da-negot-linked'],
  ['diplomacy offer id', 'data-negot-id="'],
  ['active player card', 'da-card you'],
  ['approval control class', 'approve'],
]) assert.ok(html.includes(needle), `pinned build lacks ${label}`);

const expected = { offerId: 'diplo-pend-4-accepted-peace-12-0', turn: 12, playerLabel: 'Ateny', inboxDetail: 'Skrzynka: propozycja pokoju', diplomacyDetail: 'Dyplomacja: propozycja pokoju' };
let clicks = 0;
const el = (text, attrs = {}, kids = [], role = '') => ({
  innerText: text, isConnected: true, disabled: false, role,
  getClientRects: () => [1], getAttribute: name => attrs[name] ?? null,
  querySelectorAll(selector) {
    if (selector === '.da-card.you .da-civname') return kids.filter(x => x.role === 'player');
    if (selector === '.da-negot[data-negot-id]') return kids.filter(x => x.role === 'diplomacy');
    if (selector === '.approve') return kids.filter(x => x.role === 'approve');
    if (selector === '.decline') return kids.filter(x => x.role === 'decline');
    return [];
  }, click() { clicks++; }
});

function makeDocument({ player = 'Ateny', inboxId = expected.offerId, rowId = expected.offerId, inboxText = expected.inboxDetail, rowText = expected.diplomacyDetail } = {}) {
  const playerNode = el(player, {}, [], 'player');
  const approve = el('Accept', {}, [], 'approve');
  const decline = el('Decline', {}, [], 'decline');
  const row = el(rowText, { 'data-negot-id': rowId }, [approve, decline], 'diplomacy');
  const audience = el('audience', {}, [playerNode, row], 'audience');
  audience.querySelectorAll = selector => selector === '.da-card.you .da-civname' ? [playerNode] : selector === '.da-negot[data-negot-id]' ? [row] : [];
  const inbox = el(inboxText, { 'data-id': inboxId }, [], 'inbox');
  return {
    querySelector: selector => selector === '.civ-diplo-aud' ? audience : null,
    querySelectorAll: selector => selector === '.sp-event[data-id]' ? [inbox] : []
  };
}

// Every Page.evaluate callback runs as source in a new, isolated JS context and receives one structured-cloneable argument.
function freshPage(document) {
  return { evaluate(callback, arg) {
    const context = vm.createContext({ document, structuredClone });
    return vm.runInContext(`(${callback.toString()})(structuredClone(__argument))`, Object.assign(context, { __argument: arg }));
  }};
}
async function main() {
  const exact = await pair.clickFresh(freshPage(makeDocument()), expected, '.approve');
  assert.equal(exact.status, 'CLICKED');
  assert.equal(clicks, 1, 'exact fresh target must click exactly once');

  const cases = [
    ['changed active player', makeDocument({ player: 'Sparta' }), expected, '.approve'],
    ['changed visible inbox identity', makeDocument({ inboxId: 'diplo-pend-4-accepted-peace-12-8' }), expected, '.approve'],
    ['changed visible row identity', makeDocument({ rowId: 'diplo-pend-4-accepted-peace-12-8' }), expected, '.approve'],
    ['changed details', makeDocument({ rowText: 'Dyplomacja: inna propozycja' }), expected, '.approve'],
    ['substituted selector', makeDocument(), expected, '.missing-control'],
  ['substituted selector with no matching control', makeDocument(), expected, '.missing-control'],
  ];
  for (const [label, document, snapshot, selector] of cases) {
    const result = await pair.clickFresh(freshPage(document), snapshot, selector);
    assert.equal(result.status, 'BLOCK', `${label} must block`);
    assert.equal(clicks, 1, `${label} must add zero clicks`);
  }
  // A second real, enabled control is accepted when the caller substitutes its selector.
  // The wrapper has no expected-action identity to distinguish approve from decline.
  const substituted = await pair.clickFresh(freshPage(makeDocument()), expected, '.decline');
  assert.equal(substituted.status, 'CLICKED');
  assert.equal(clicks, 2, 'substituted valid selector unexpectedly adds a click');
  console.log('INDEPENDENT_SERIALIZED_EVAL_FINDING: exact fresh target=1 click; 5 stale/invalid cases add zero clicks; valid substituted selector .decline is also CLICKED (unexpected extra click); isolated vm and pinned build checks passed.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });

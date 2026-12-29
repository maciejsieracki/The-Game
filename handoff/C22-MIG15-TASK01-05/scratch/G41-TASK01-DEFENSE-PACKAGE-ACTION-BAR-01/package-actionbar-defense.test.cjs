'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const vm = require('node:vm');
const pair = require('./package-action-bound-click.cjs');

const build = fs.readFileSync(path.join(__dirname, 'index.html'));
assert.equal(build.length, 21656369);
assert.equal(crypto.createHash('sha256').update(build).digest('hex'), '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26');
const html = build.toString('utf8');
for (const needle of [
  'class="da-negot-actionbar da-negot-actionbar--package"',
  'class="acc"', 'data-negot-act="accept-package"',
  'class="rej"', 'data-negot-act="reject-package"',
  'class="da-negot incoming da-negot-linked'
]) assert.ok(html.includes(needle), `pinned build missing ${needle}`);

const expected = { offerId: 'diplo-pend-4-accepted-peace-12-0', turn: 12, playerLabel: 'Ateny', inboxDetail: 'Skrzynka: pokój', diplomacyDetail: 'Dyplomacja: pokój' };
let clicks = [];
function node(text, attrs = {}, role = '', children = [], opts = {}) {
  return { innerText: text, isConnected: opts.connected !== false, disabled: !!opts.disabled, role, children,
    getClientRects: () => opts.hidden ? [] : [1], getAttribute: name => attrs[name] ?? null,
    click() { clicks.push(role); }, querySelectorAll(selector) {
      if (role === 'aud') {
        if (selector === '.da-card.you .da-civname') return children.filter(x => x.role === 'player');
        if (selector === '.da-negot[data-negot-id]') return children.filter(x => x.role === 'row');
        if (selector === '.da-negot.incoming[data-negot-id]') return children.filter(x => x.role === 'row' && x.incoming);
        if (selector === '.da-negot-actionbar.da-negot-actionbar--package') return children.filter(x => x.role === 'bar');
        return [];
      }
      if (role === 'bar') return children.filter(x => x.selector === selector);
      return [];
    } };
}
function makeDocument(o = {}) {
  const player = node(o.player ?? expected.playerLabel, {}, 'player');
  const row = node(o.rowText ?? expected.diplomacyDetail, { 'data-negot-id': o.rowId ?? expected.offerId }, 'row');
  row.incoming = true;
  const rows = o.rows ?? [row];
  const accept = node('Przyjmij', {}, 'accept', [], { hidden: o.hideAccept, disabled: o.disableAccept });
  accept.selector = '.acc[data-negot-act="accept-package"]';
  const decline = node('Odrzuć', {}, 'decline', [], { hidden: o.hideDecline, disabled: o.disableDecline });
  decline.selector = '.rej[data-negot-act="reject-package"]';
  const normalBar = node('package actions', {}, 'bar', o.buttons ?? [accept, decline]);
  const bars = o.bars ?? [normalBar];
  const aud = node('audience', {}, 'aud', [player, ...rows, ...bars]);
  const inbox = node(o.inboxText ?? expected.inboxDetail, { 'data-id': o.inboxId ?? expected.offerId }, 'inbox');
  return { querySelector: s => s === '.civ-diplo-aud' ? aud : null,
    querySelectorAll: s => s === '.sp-event[data-id]' ? (o.inboxes ?? [inbox]) : [] };
}
function serializedPage(document) {
  return { evaluate(callback, arg) {
    const context = vm.createContext({ document, structuredClone });
    return vm.runInContext(`(${callback.toString()})(structuredClone(__argument))`, Object.assign(context, { __argument: arg }));
  } };
}
async function mustBlock(label, o, action = 'accept', selector) {
  const before = clicks.length;
  const result = await pair.clickFresh(serializedPage(makeDocument(o)), expected, action, selector);
  assert.equal(result.status, 'BLOCK', `${label}: ${JSON.stringify(result)}`);
  assert.equal(clicks.length, before, `${label} must add zero clicks`);
}
async function main() {
  let result = await pair.clickFresh(serializedPage(makeDocument()), expected, 'accept');
  assert.equal(result.status, 'CLICKED'); assert.deepEqual(clicks, ['accept']);
  result = await pair.clickFresh(serializedPage(makeDocument()), expected, 'decline');
  assert.equal(result.status, 'CLICKED'); assert.deepEqual(clicks, ['accept', 'decline']);
  await mustBlock('accept selector substituted with reject', {}, 'accept', '.rej[data-negot-act="reject-package"]');
  await mustBlock('reject selector substituted with accept', {}, 'decline', '.acc[data-negot-act="accept-package"]');
  await mustBlock('unknown action selector', {}, '.rej[data-negot-act="reject-package"]');
  await mustBlock('wrong active player', { player: 'Sparta' });
  await mustBlock('wrong diplomacy offer ID', { rowId: 'diplo-pend-4-accepted-peace-12-9' });
  await mustBlock('wrong inbox offer ID', { inboxId: 'diplo-pend-4-accepted-peace-12-9' });
  await mustBlock('ambiguous incoming offers', { rows: [makeDocument().querySelector('.civ-diplo-aud').querySelectorAll('.da-negot[data-negot-id]')[0], makeDocument().querySelector('.civ-diplo-aud').querySelectorAll('.da-negot[data-negot-id]')[0]] });
  await mustBlock('duplicate actionbars', { bars: [node('bar one', {}, 'bar', []), node('bar two', {}, 'bar', [])] });
  await mustBlock('missing actionbar', { bars: [] });
  const normal = makeDocument().querySelector('.civ-diplo-aud').querySelectorAll('.da-negot-actionbar.da-negot-actionbar--package')[0];
  const accept2 = node('accept 2', {}, 'accept', []); accept2.selector = '.acc[data-negot-act="accept-package"]';
  await mustBlock('duplicate intended package button', { buttons: [normal.children[0], accept2, normal.children[1]] });
  await mustBlock('hidden intended package button', { hideAccept: true });
  await mustBlock('disabled intended package button', { disableAccept: true });
  await mustBlock('offer is not incoming package row', { rows: [node(expected.diplomacyDetail, { 'data-negot-id': expected.offerId }, 'row')] });

  const before = clicks.length;
  const intent = pair.bindActionIntent(expected, 'accept');
  const tampered = { ...intent, selector: '.rej[data-negot-act="reject-package"]' };
  const resultTampered = serializedPage(makeDocument()).evaluate(pair.clickFreshOfferButton, { expected, intent: tampered });
  assert.equal(resultTampered.status, 'BLOCK'); assert.equal(clicks.length, before);
  console.log('PASS: public template pins match; valid accept/reject each click once; 14 substituted, stale, wrong-player/offer, duplicate/ambiguous, hidden/disabled and tampered cases add zero clicks through serialized Page.evaluate.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });

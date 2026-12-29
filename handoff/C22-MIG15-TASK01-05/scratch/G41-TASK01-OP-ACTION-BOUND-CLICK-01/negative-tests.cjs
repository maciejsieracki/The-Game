'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const pair = require('./action-bound-click.cjs');

const expected = { offerId: 'diplo-pend-4-accepted-peace-12-0', turn: 12, playerLabel: 'Ateny', inboxDetail: 'Skrzynka: pokój', diplomacyDetail: 'Dyplomacja: pokój' };
let clicks = [];
function node(text, attrs = {}, role = '', children = [], opts = {}) {
  return { innerText: text, isConnected: opts.connected !== false, disabled: !!opts.disabled, role,
    getClientRects: () => opts.hidden ? [] : [1], getAttribute: name => attrs[name] ?? null,
    click() { clicks.push(role); }, querySelectorAll(selector) {
      if (role === 'aud') return children.filter(x => selector === '.da-card.you .da-civname' ? x.role === 'player' : selector === '.da-negot[data-negot-id]' ? x.role === 'row' : false);
      return children.filter(x => selector === '.approve' ? x.role === 'approve' : selector === '.decline' ? x.role === 'decline' : false);
    } };
}
function makeDocument(o = {}) {
  const player = node(o.player ?? expected.playerLabel, {}, 'player');
  const accept = node('Accept', {}, 'approve', [], { hidden: o.hideAccept, disabled: o.disableAccept });
  const decline = node('Decline', {}, 'decline', [], { hidden: o.hideDecline, disabled: o.disableDecline });
  const row = node(o.rowText ?? expected.diplomacyDetail, { 'data-negot-id': o.rowId ?? expected.offerId }, 'row', o.buttons ?? [accept, decline]);
  const aud = node('audience', {}, 'aud', [player, ...(o.rows ?? [row]), ...(o.outsideButton ? [node('Outside Accept', {}, 'approve')] : [])]);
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
  assert.equal(result.status, 'CLICKED'); assert.deepEqual(clicks, ['approve']);
  result = await pair.clickFresh(serializedPage(makeDocument()), expected, 'decline');
  assert.equal(result.status, 'CLICKED'); assert.deepEqual(clicks, ['approve', 'decline']);

  // Both selector substitution directions are rejected at the wrapper serialization boundary.
  await mustBlock('accept intent with substituted decline selector', {}, 'accept', '.decline');
  await mustBlock('decline intent with substituted accept selector', {}, 'decline', '.approve');
  await mustBlock('selector passed as purported action', {}, '.decline');
  await mustBlock('stale active player', { player: 'Sparta' });
  await mustBlock('substituted inbox ID', { inboxId: 'diplo-pend-4-accepted-peace-12-9' });
  await mustBlock('substituted diplomacy ID', { rowId: 'diplo-pend-4-accepted-peace-12-9' });
  await mustBlock('changed inbox details', { inboxText: 'Skrzynka: inna' });
  await mustBlock('changed diplomacy details', { rowText: 'Dyplomacja: inna' });
  const secondInbox = node(expected.inboxDetail, { 'data-id': expected.offerId }, 'inbox');
  await mustBlock('duplicate inbox identity', { inboxes: [node(expected.inboxDetail, { 'data-id': expected.offerId }, 'inbox'), secondInbox] });
  await mustBlock('duplicate diplomacy identity', { rows: [makeDocument().querySelector('.civ-diplo-aud').querySelectorAll('.da-negot[data-negot-id]')[0], makeDocument().querySelector('.civ-diplo-aud').querySelectorAll('.da-negot[data-negot-id]')[0]] });
  await mustBlock('duplicate intended button', { buttons: [node('Accept', {}, 'approve'), node('Accept duplicate', {}, 'approve'), node('Decline', {}, 'decline')] });
  await mustBlock('wrong container with matching button outside row', { buttons: [], outsideButton: true });
  await mustBlock('hidden intended button', { hideAccept: true });
  await mustBlock('disabled intended button', { disableAccept: true });

  // Attempted tampering inside the serialized callback cannot rebind the frozen snapshot.
  const input = { expected, intent: pair.bindActionIntent(expected, 'accept'), buttonSelector: '.approve' };
  input.intent = { ...input.intent, selector: '.decline' };
  const before = clicks.length;
  const tampered = serializedPage(makeDocument()).evaluate(pair.clickFreshOfferButton, input);
  assert.equal(tampered.status, 'BLOCK'); assert.equal(clicks.length, before);
  console.log('PASS: valid accept and decline each click exactly once; 15 negative selector/staleness/identity/details/duplicate/container/visibility/tamper cases add zero clicks through serialized Page.evaluate.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });

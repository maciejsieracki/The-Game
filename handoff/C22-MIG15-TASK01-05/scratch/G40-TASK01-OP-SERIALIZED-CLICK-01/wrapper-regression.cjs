'use strict';
const assert = require('node:assert/strict');
const pair = require('./inbox-diplomacy-pair.cjs');

let clickCount = 0;
const el = (text, attrs = {}, children = []) => ({
  innerText: text, isConnected: true, disabled: false,
  getClientRects: () => [1], getAttribute: name => attrs[name] ?? null,
  querySelectorAll: selector => selector === '.da-card.you .da-civname' ? children.filter(x => x.role === 'player') : selector === '.da-negot[data-negot-id]' ? children.filter(x => x.role === 'diplomacy') : selector === '.approve' ? children.filter(x => x.role === 'button') : [],
  click: () => { clickCount++; }
});
const player = label => Object.assign(el(label), { role: 'player' });
const button = () => Object.assign(el('Accept'), { role: 'button' });
function makePage(activePlayer, visibleOfferId) {
  const btn = button();
  const row = Object.assign(el('Dyplomacja: propozycja pokoju', { 'data-negot-id': visibleOfferId }, [btn]), { role: 'diplomacy' });
  const aud = Object.assign(el('audience', {}, [player(activePlayer), row]), { querySelectorAll: selector => selector === '.da-card.you .da-civname' ? [player(activePlayer)] : selector === '.da-negot[data-negot-id]' ? [row] : [] });
  const inbox = el('Skrzynka: propozycja pokoju', { 'data-id': visibleOfferId });
  global.document = { querySelector: () => aud, querySelectorAll: () => [inbox] };
  return {
    // Playwright Page.evaluate forwards only its single optional argument.
    evaluate: (callback, arg) => callback(structuredClone(arg))
  };
}

const expected = {
  offerId: 'diplo-pend-4-accepted-peace-12-0', turn: 12, playerLabel: 'Ateny',
  inboxDetail: 'Skrzynka: propozycja pokoju', diplomacyDetail: 'Dyplomacja: propozycja pokoju'
};
async function main() {
  let result = await pair.clickFresh(makePage('Ateny', expected.offerId), expected, '.approve');
  assert.equal(result.status, 'CLICKED', 'fresh exact target clicks once through the wrapper');
  assert.equal(clickCount, 1);
  result = await pair.clickFresh(makePage('Sparta', expected.offerId), expected, '.approve');
  assert.equal(result.status, 'BLOCK', 'changed active player blocks');
  assert.equal(clickCount, 1, 'stale player adds no click');
  result = await pair.clickFresh(makePage('Ateny', 'diplo-pend-4-accepted-peace-12-9'), expected, '.approve');
  assert.equal(result.status, 'BLOCK', 'substituted visible ID blocks');
  assert.equal(clickCount, 1, 'substituted target adds no click');
  result = await pair.clickFresh(makePage('Ateny', expected.offerId), expected, '.decline');
  assert.equal(result.status, 'BLOCK', 'substituted selector blocks');
  assert.equal(clickCount, 1, 'substituted selector adds no click');
  console.log('WRAPPER_SERIALIZED_ARGUMENTS_OK: fresh exact target=1 click; stale player, substituted target, and substituted selector=0 additional clicks.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });

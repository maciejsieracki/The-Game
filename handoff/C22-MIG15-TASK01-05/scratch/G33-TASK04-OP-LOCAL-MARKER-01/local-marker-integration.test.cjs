'use strict';

const assert = require('node:assert/strict');
const { EXPECTED_EVENT_ID, observeAndClickProductionCard, assertProductionPanelIdentity } = require('./local-marker-integration.cjs');
const observer = require('../G31-TASK04-OP-DOM-MARKER-OBSERVER-01/dom-marker-observer.cjs');

function domMarker(id, city, hidden = false) {
  const parent = { innerText: `Produkcja: ${city}`, textContent: `Produkcja: ${city}`, parentElement: null, getAttribute: name => name === 'data-city-name' ? city : null };
  return {
    clicks: 0,
    parentElement: parent,
    getAttribute: name => name === 'data-sp-open' ? id : null,
    getClientRects: () => hidden ? [] : [{}],
    click() { this.clicks += 1; },
  };
}

function fixturePage(elements) {
  const clicks = [];
  return {
    clicks,
    locator(selector) {
      assert.equal(selector, '[data-sp-open]');
      return {
        evaluateAll: async callback => callback(elements),
        nth(index) { return { getAttribute: name => name === 'data-sp-open' ? elements[index].getAttribute(name) : null, click: async () => { clicks.push(index); elements[index].click(); } }; },
      };
    },
  };
}

(async () => {
  assert.equal(EXPECTED_EVENT_ID, '8072', '8072 remains an event number');
  const athens = domMarker('prod-empty-city0', 'Ateny');
  const sparta = domMarker('prod-empty-city1', 'Sparta');
  const page = fixturePage([athens, sparta]);
  const result = await observeAndClickProductionCard(page, observer, 'Sparta');
  assert.equal(result.before.count, 2);
  assert.equal(result.before.selected.id, 'prod-empty-city1');
  assert.equal(result.eventNumber, '8072');
  assert.deepEqual(page.clicks, [1]);
  assert.equal(athens.clicks, 0);
  assert.equal(sparta.clicks, 1, 'only the real marker chosen by the observer is clicked');
  assert.deepEqual(assertProductionPanelIdentity('Sparta', 'SPARTA\nProdukcja: 1'), { city: 'Sparta', panelIdentityMatched: true });
  assert.throws(() => assertProductionPanelIdentity('Sparta', 'ATENY\nProdukcja: 1'), /identity mismatch/, 'wrong-city panel must fail');
  const duplicatePage = fixturePage([domMarker('prod-empty-city1', 'Sparta'), domMarker('prod-copy', 'Sparta', true)]);
  await assert.rejects(observeAndClickProductionCard(duplicatePage, observer, 'Sparta'), /has 2 data-sp-open matches/);
  assert.deepEqual(duplicatePage.clicks, [], 'ambiguous identity refuses before clicking');
  console.log(JSON.stringify({ verdict: 'PASS_OFFLINE', cases: 4, assertions: 11, eventNumber: EXPECTED_EVENT_ID, realBrowser: 'NOT RUN' }));
})().catch(error => { console.error(error); process.exitCode = 1; });

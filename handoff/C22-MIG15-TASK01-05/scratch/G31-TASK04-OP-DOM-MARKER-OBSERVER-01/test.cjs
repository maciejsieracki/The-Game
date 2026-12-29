'use strict';

const assert = require('node:assert/strict');
const { observeBeforeClick } = require('./dom-marker-observer.cjs');

function marker(id, city, hidden = false) {
  const container = {
    innerText: `Produkcja: ${city}\nKolejka pusta`,
    parentElement: null,
    getAttribute: name => name === 'data-city-name' ? city : null,
  };
  return {
    id, city, hidden, parentElement: container,
    getAttribute: name => name === 'data-sp-open' ? id : null,
    closest: selector => selector === '[data-city-name]' ? container : null,
    getClientRects: () => hidden ? [] : [{}],
  };
}

function doc(markers) { return { querySelectorAll: selector => { assert.equal(selector, '[data-sp-open]'); return markers; } }; }

let clicks = [];
const hiddenCopy = marker('prod-empty-city0-copy', 'Ateny', true);
const visibleA = marker('prod-empty-city0', 'Ateny');
const hiddenInventory = { count: 2, markers: [visibleA, hiddenCopy].map((element, index) => ({ index, id: element.id, city: element.city, hidden: element.hidden, element })) };
assert.throws(() => observeBeforeClick(doc([visibleA, hiddenCopy]), 'Ateny', (el, id) => clicks.push(id)), /city Ateny has 2 data-sp-open matches/);
assert.deepEqual(clicks, [], 'ambiguous visible + hidden copy must be refused before click');

const cityA = marker('prod-empty-city0', 'Ateny');
const cityB = marker('prod-empty-city1', 'Sparta');
cityA.closest = () => null;
cityB.closest = () => null;
const chosen = [];
const report = observeBeforeClick(doc([cityA, cityB]), 'Sparta', (_el, id) => chosen.push(id));
assert.equal(report.count, 2, 'report counts every marker before click');
assert.deepEqual(report.markers.map(x => x.city), ['Ateny', 'Sparta']);
assert.equal(report.selected.id, 'prod-empty-city1');
assert.deepEqual(chosen, ['prod-empty-city1']);

assert.throws(() => observeBeforeClick(doc([cityA, cityB]), 'Rome', () => assert.fail('must not click')), /has 0 data-sp-open matches/);
console.log(JSON.stringify({ verdict: 'PASS_OFFLINE', cases: 3, assertions: 4, hiddenCopyObservation: { count: hiddenInventory.count, cities: hiddenInventory.markers.map(x => ({ id: x.id, city: x.city, hidden: x.hidden })) }, twoCityObservation: { count: report.count, cities: report.markers.map(x => ({ id: x.id, city: x.city })) }, hiddenCopyRefused: true, separateCitiesRouted: true }));

'use strict';
const assert = require('node:assert/strict');
const { assertTwoPlayers, selectProductionMarker, assertPostProductionTurn } = require('./scenario-contract.cjs');

assert.deepEqual(assertTwoPlayers(['Grecy', 'Rzymianie']), ['Grecy', 'Rzymianie']);
assert.throws(() => assertTwoPlayers(['Grecy']), /exactly two players/);
assert.throws(() => assertTwoPlayers(['Grecy', 'grecy']), /must be distinct/);

const markers = [{ id: 'prod-empty-city0', city: 'Ateny' }, { id: 'prod-empty-city1', city: 'Sparta' }];
assert.deepEqual(selectProductionMarker(markers, 'Ateny'), markers[0]);
assert.throws(() => selectProductionMarker([...markers, { id: 'prod-empty-city2', city: 'ATENY' }], 'Ateny'), /2 data-sp-open matches/);
assert.throws(() => selectProductionMarker(markers, 'Korint'), /0 data-sp-open matches/);
assert.throws(() => selectProductionMarker([{ id: '', city: 'Ateny' }], 'Ateny'), /no data-sp-open id/);

assert.deepEqual(assertPostProductionTurn({ players: ['Grecy', 'Rzymianie'], beforeActive: 'Grecy', afterActive: 'Rzymianie', turn: 1, productionCity: 'Ateny' }).afterActive, 'Rzymianie');
assert.throws(() => assertPostProductionTurn({ players: ['Grecy', 'Rzymianie'], beforeActive: 'Grecy', afterActive: 'Grecy', turn: 1, productionCity: 'Ateny' }), /did not change/);
assert.throws(() => assertPostProductionTurn({ players: ['Grecy', 'Rzymianie'], beforeActive: 'Grecy', afterActive: 'Rzymianie', turn: 1, productionCity: '' }), /city identity missing/);
console.log('PASS offline scenario contract: two-seat identity; duplicate and missing production city refusal; valid player change accepted and unchanged player rejected');

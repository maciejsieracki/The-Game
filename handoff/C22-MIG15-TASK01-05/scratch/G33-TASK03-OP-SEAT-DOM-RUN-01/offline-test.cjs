'use strict';
const assert = require('node:assert/strict');
const { assertTwoPlayers, productionCity } = require('./seat-dom-contract.cjs');

assert.deepEqual(assertTwoPlayers(['Grecy', 'Rzymianie']), ['Grecy', 'Rzymianie']);
assert.throws(() => assertTwoPlayers(['Grecy']), /expected exactly two players, got 1/);
assert.throws(() => assertTwoPlayers(['Grecy', 'Grecy']), /must be distinct/);
assert.equal(productionCity('WYMAGA DECYZJI\nProdukcja: Ateny\nKolejka pusta'), 'Ateny');
assert.throws(() => productionCity('Kolejka pusta'), /production entry missing/);
console.log('PASS offline contract: two identities accepted; one-player and duplicate-player captures rejected; production city required');

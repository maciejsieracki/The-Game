'use strict';

const assert = require('node:assert/strict');
const { parseSelectors, assertUniqueSelector, assertCallbackSerializable } = require('./host-adapter.cjs');

assert.throws(() => parseSelectors(undefined), /selectors are not pinned/);
assert.throws(() => parseSelectors(JSON.stringify({ gold: '#g', cession: '#c', trade: '#t' })), /missing measurement selectors: read/);
assert.throws(() => parseSelectors(JSON.stringify({ gold: '#same', cession: '#same', trade: '#t', read: '#r' })), /duplicate measurement selectors/);
assert.deepEqual(parseSelectors(JSON.stringify({ gold: '#g', cession: '#c', trade: '#t', read: '#r' })), { gold: '#g', cession: '#c', trade: '#t', read: '#r' });
assert.throws(() => assertUniqueSelector('gold', '#g', 0), /resolves 0 times/);
assert.throws(() => assertUniqueSelector('gold', '#g', 2), /resolves 2 times/);
assert.equal(assertUniqueSelector('gold', '#g', 1), true);

function callback(value) { return value + 1; }
const serialized = assertCallbackSerializable(callback);
const restored = Function(`return (${serialized})`)();
assert.equal(restored(41), 42);
assert.throws(() => assertCallbackSerializable('not a callback'), /function/);
process.stdout.write('PASS offline checks: missing selector map/DOM result, duplicate selector map/DOM result, valid selector map, and callback source serialization round trip\n');

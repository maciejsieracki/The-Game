'use strict';
const assert = require('node:assert/strict');
const { validateExpectedCityCount, validateNewSlot, inferCityCount } = require('./prepare-native-slot.cjs');

assert.throws(() => validateExpectedCityCount(11), /exactly 12 or 42/);
assert.throws(() => validateExpectedCityCount(43), /exactly 12 or 42/);
assert.throws(() => validateNewSlot('G38-TASK04-NATIVE-SLOT-12-CITIES', ['G38-TASK04-NATIVE-SLOT-12-CITIES']), /refusing overwrite/);
assert.throws(() => validateNewSlot('a', ['A']), /refusing overwrite/);
assert.equal(inferCityCount('Cities: 12'), null, 'generic/global city totals are not treated as player city counts');
assert.equal(inferCityCount('miasta gracza: 42'), 42);
console.log('PASS_OFFLINE_NEGATIVE: invalid 11/43 rejected; occupied/case-colliding slot rejected; ambiguous total rejected; no Chrome or game runtime used');

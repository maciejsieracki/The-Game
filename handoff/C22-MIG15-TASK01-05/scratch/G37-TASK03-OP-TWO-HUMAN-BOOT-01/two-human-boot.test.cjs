'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateHumanSeats } = require('./two-human-boot.cjs');

test('accepts two distinct human seats with separate AI seats', () => {
  assert.deepEqual(validateHumanSeats({ seats: ['A', 'B'], aiSeats: ['Computer'] }), {
    humanSeats: ['A', 'B'], aiSeats: ['Computer'],
  });
});

test('rejects duplicate or incomplete human seats', () => {
  assert.throws(() => validateHumanSeats({ seats: ['A', 'A'] }), /distinct visible civilization labels/);
  assert.throws(() => validateHumanSeats({ seats: ['A'] }), /exactly two human seats/);
});

test('rejects an AI assignment that aliases a human seat', () => {
  assert.throws(() => validateHumanSeats({ seats: ['A', 'B'], aiSeats: ['B'] }), /AI configuration overlaps/);
});

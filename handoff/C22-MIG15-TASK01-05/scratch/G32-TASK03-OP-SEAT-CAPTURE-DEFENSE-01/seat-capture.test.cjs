'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { captureSeatLabels, validateSeatSnapshots } = require('./seat-capture.cjs');

function mockPage(labelsBySelector) {
  return {
    locator(selector) {
      return { async allInnerTexts() { return labelsBySelector[selector]; } };
    }
  };
}

test('reads public creator and after-build labels and accepts stable seat order', async () => {
  const selector = '.explicit-public-seat-label';
  const creator = await captureSeatLabels(mockPage({ [selector]: ['Seat A', 'Seat B'] }), {
    phase: 'creator', selector
  });
  const afterBuild = await captureSeatLabels(mockPage({ [selector]: ['Seat A', 'Seat B'] }), {
    phase: 'after-build', selector
  });
  assert.deepEqual(validateSeatSnapshots(creator, afterBuild), {
    valid: true,
    creator: ['Seat A', 'Seat B'],
    afterBuild: ['Seat A', 'Seat B']
  });
});

test('rejects a player swap between creator and after-build', async () => {
  const selector = '.explicit-public-seat-label';
  const creator = await captureSeatLabels(mockPage({ [selector]: ['Seat A', 'Seat B'] }), {
    phase: 'creator', selector
  });
  const afterBuild = await captureSeatLabels(mockPage({ [selector]: ['Seat B', 'Seat A'] }), {
    phase: 'after-build', selector
  });
  assert.throws(() => validateSeatSnapshots(creator, afterBuild), { code: 'PLAYER_SWAP' });
});

test('rejects a missing second seat', async () => {
  await assert.rejects(
    captureSeatLabels(mockPage({ '.explicit-public-seat-label': ['Seat A'] }), {
      phase: 'creator', selector: '.explicit-public-seat-label'
    }),
    { code: 'SEAT_COUNT' }
  );
});

test('rejects identical public labels', async () => {
  await assert.rejects(
    captureSeatLabels(mockPage({ '.explicit-public-seat-label': ['Seat A', 'Seat A'] }), {
      phase: 'creator', selector: '.explicit-public-seat-label'
    }),
    { code: 'IDENTICAL_LABELS' }
  );
});

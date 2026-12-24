import assert from 'node:assert/strict';
import test from 'node:test';
import { PIX_TEXT_DIVERGENCE, pixCountsAsDiff } from './pix-text-divergence.mjs';

test('PIX: a pair with equal PNGs is not observed as a difference', () => {
  assert.equal(pixCountsAsDiff(true), false);
});

test('PIX: a pair with different PNGs is observed as a difference (it must be matched by the baseline)', () => {
  assert.equal(pixCountsAsDiff(false), true);
});

test('PIX: the built-in list holds the three siege scenes of the prebattle label', () => {
  assert.deepEqual([...PIX_TEXT_DIVERGENCE.keys()].sort(), [
    'siege-m0-g0-snull@360x640',
    'siege-m0-g40-s0.08@360x640',
    'siege-m7-g40-s0.08@360x640',
  ]);
});

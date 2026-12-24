import assert from 'node:assert/strict';
import test from 'node:test';
import { PIX_TEXT_DIVERGENCE, pixCountsAsDiff } from './pix-text-divergence.mjs';

const listed = new Map([['scene-a@360x640', 'listed text divergence']]);

test('PIX: an unlisted scene with equal PNGs is not a difference', () => {
  assert.equal(pixCountsAsDiff('scene-b@1280x720', true, listed), false);
});

test('PIX: an unlisted scene with different PNGs is a difference (no entry to explain it)', () => {
  assert.equal(pixCountsAsDiff('scene-b@1280x720', false, listed), true);
});

test('PIX: a listed scene with different PNGs is not a difference (the entry explains it)', () => {
  assert.equal(pixCountsAsDiff('scene-a@360x640', false, listed), false);
});

test('PIX: a listed scene with equal PNGs is a difference (stale entry)', () => {
  assert.equal(pixCountsAsDiff('scene-a@360x640', true, listed), true);
});

test('PIX: the built-in list holds the three siege scenes of the prebattle label', () => {
  assert.deepEqual([...PIX_TEXT_DIVERGENCE.keys()].sort(), [
    'siege-m0-g0-snull@360x640',
    'siege-m0-g40-s0.08@360x640',
    'siege-m7-g40-s0.08@360x640',
  ]);
});

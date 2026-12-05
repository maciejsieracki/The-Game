import assert from 'node:assert/strict';
import test from 'node:test';
import { adaptConfirmedStartParams } from './startParams.ts';

const defaultPayload = {
  rivals: '6',
  cityStatesCount: 6,
  worldDensity: { resources: 'medium', rivers: 'medium', desert: 'medium', forest: 'medium', relief: 'medium' },
  worldDensityLabels: { resources: 'Normalnie', rivers: 'Normalnie', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' },
};

const changedPayload = {
  rivals: '6',
  cityStatesCount: 6,
  worldDensity: { resources: 'low', rivers: 'high', desert: 'medium', forest: 'low', relief: 'high' },
  worldDensityLabels: { resources: 'Mało', rivers: 'Dużo', desert: 'Normalnie', forest: 'Mało', relief: 'Dużo' },
};

test('maps CIV1-02 default payload to Rust-shaped fields without conflating density labels', () => {
  const result = adaptConfirmedStartParams(defaultPayload);
  assert.deepEqual(result, { ...defaultPayload, rivals: 6 });
  assert.notEqual(result.worldDensity, result.worldDensityLabels);
});

test('maps CIV1-02 changed payload and preserves all five normalized tiers and labels', () => {
  assert.deepEqual(adaptConfirmedStartParams(changedPayload), { ...changedPayload, rivals: 6 });
});

test('rejects malformed values at the helper boundary', () => {
  assert.throws(() => adaptConfirmedStartParams({ ...defaultPayload, rivals: '6x' }), /decimal text/);
  assert.throws(() => adaptConfirmedStartParams({ ...defaultPayload, rivals: '65536' }), /u16 range/);
  assert.throws(() => adaptConfirmedStartParams({ ...defaultPayload, worldDensity: { ...defaultPayload.worldDensity, rivers: 'Dużo' } }), /worldDensity.rivers/);
});

test('copies only the five own density fields and rejects inherited required fields', () => {
  const extraKeyPayload = {
    ...defaultPayload,
    worldDensity: { ...defaultPayload.worldDensity, unexpected: 'high' },
    worldDensityLabels: { ...defaultPayload.worldDensityLabels, unexpected: 'Dużo' },
  };
  const result = adaptConfirmedStartParams(extraKeyPayload);
  assert.deepEqual(result.worldDensity, defaultPayload.worldDensity);
  assert.deepEqual(result.worldDensityLabels, defaultPayload.worldDensityLabels);
  assert.equal(Object.hasOwn(result.worldDensity, 'unexpected'), false);
  assert.equal(Object.hasOwn(result.worldDensityLabels, 'unexpected'), false);

  const inheritedDensity = Object.assign(Object.create({ resources: 'medium' }), {
    rivers: 'medium', desert: 'medium', forest: 'medium', relief: 'medium',
  });
  const inheritedLabels = Object.assign(Object.create({ resources: 'Normalnie' }), {
    rivers: 'Normalnie', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie',
  });
  assert.throws(() => adaptConfirmedStartParams({ ...defaultPayload, worldDensity: inheritedDensity }), /worldDensity.resources.*own property/);
  assert.throws(() => adaptConfirmedStartParams({ ...defaultPayload, worldDensityLabels: inheritedLabels }), /worldDensityLabels.resources.*own property/);
});

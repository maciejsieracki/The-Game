import assert from 'node:assert/strict';
import test from 'node:test';
import { createRustNewGameQueriesProvider } from './newGameQueries.ts';

const labels = { resources: 'Normalnie', rivers: 'Normalnie', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie' };
const expected = {
  mapSizeLabel: 'Standardowy', epochId: 'braz', worldTypeLabel: 'Wyspy', worldDensityLabels: labels,
  cityStatesCountRaw: 9, civKey: 'rome',
};
const catalog = {
  newGameQueries: {
    mapSizeMenuLabel: 'Standardowy',
    miastaPanstwaMenuForMapLabel: { opts: ['2', '4'], descs: ['Dwa', 'Cztery'], domyslny: 1 },
    defaultMiastaPanstwaFromMapLabel: 4,
    civTypes: {
      startEpochId: 'braz', civTypesMenuForMapLabel: { opts: ['3', '5'], descs: ['Trzy', 'Pięć'], domyslny: 1 },
      defaultCivTypesFromMapLabel: 5, maxCivTypesForStartEpoch: 5,
    },
  },
  worldQueries: {
    worldTypeMenuLabel: 'Wyspy', worldDensityLabels: labels, worldType: 'wyspy', defaultLandFractionPercent: 42,
    worldGenerationPreset: { resources: 'medium', rivers: 'medium', desert: 'medium', forest: 'medium', relief: 'medium' },
  },
  cityStatesCountClamped: 4,
  civMatrixProfile: { civilizationId: 'rome', civilizationName: 'Rome', parameterCount: 0, activeCount: 0, inactiveCount: 0, cells: [] },
};

test('Rust query provider serves only exact snapshot results and preserves explicit false availability', () => {
  const provider = createRustNewGameQueriesProvider(catalog, expected, new Map([
    ['["kamien"]\u0000braz', false],
  ]));
  assert.equal(provider.defaultMiastaPanstwaFromMapLabel('Standardowy'), 4);
  assert.equal(provider.defaultCivTypesFromMapLabel('Standardowy', 'braz', []), 5);
  assert.equal(provider.maxCivTypesForStartEpoch('braz', []), 5);
  assert.equal(provider.clampMiastaPanstwaCount(9), 4);
  assert.equal(provider.civAvailableAtEpoch(['kamien'], 'braz'), false);
  assert.throws(() => provider.defaultCivTypesFromMapLabel('Duża', 'braz', []), /not loaded/);
  assert.throws(() => provider.clampMiastaPanstwaCount(10), /not loaded/);
  assert.throws(() => provider.buildStartPreview({}), /preview is unavailable/);
});

test('Rust query provider rejects stale world or matrix results rather than substituting a rule', () => {
  assert.throws(() => createRustNewGameQueriesProvider(catalog, { ...expected, civKey: 'gaul' }, new Map()), /matrix profile/);
  assert.throws(() => createRustNewGameQueriesProvider({ ...catalog, worldQueries: { ...catalog.worldQueries, worldTypeMenuLabel: 'Kontynenty' } }, expected, new Map()), /world query/);
});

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

// --- K2: macierz cywilizacja×epoka w jednym wywołaniu IPC ---
import { createNewGameCatalogReader } from './newGameCatalog.ts';
import { availabilityMapFromBatch, planCivAvailabilityBatch, civAvailabilityKey } from './newGameQueries.ts';

// Reguła Rust (`is_civ_available_at_game_epoch`) odtworzona wyłącznie jako atrapa silnika w teście transportu:
// najwcześniejsza epoka startu <= wybrana epoka.
const EPOCHS = ['kamien', 'braz', 'zelazo', 'sredniowiecze', 'nowozytnosc'];
const rule = (starts, selected) => Math.min(...starts.map((e) => EPOCHS.indexOf(e))) <= EPOCHS.indexOf(selected);
const civilizations = Array.from({ length: 15 }, (_, i) => ({ id: `c${i}`, startEpochs: [EPOCHS[i % 5]] }));

function fakeEngine() {
  const calls = [];
  return {
    calls,
    source: 'TAURI',
    async invoke(_cmd, { request }) {
      calls.push(request.command);
      const c = request.command;
      const catalog = { civs: {}, cityNamesPools: {}, eStartParams: {}, uiParams: {}, constants: {
        newGameDefaultPlayerCivId: 'c0', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'high',
        maxTypyCywilizacjiMenu: 7, landFractionPercentOpts: [30],
      } };
      if (c.civ_start_epochs) catalog.civAvailableAtEpoch = rule(c.civ_start_epochs, c.civ_selected_epoch_id);
      if (c.civ_availability_batch) {
        catalog.civAvailabilityBatch = c.civ_availability_batch.map((q) => rule(q.startEpochs, q.selectedEpochId));
      }
      return { contractVersion: request.contractVersion, requestId: request.requestId, result: { kind: 'state', state: {} }, newGameCatalog: catalog };
    },
    async listen() { throw new Error('unused'); },
  };
}

test('K2: batch availability equals the legacy per-cell results, with 1 IPC call instead of one per unique cell', async () => {
  // PRZED: jedno wywołanie na unikalną komórkę (dotychczasowa pętla w main.ts).
  const legacy = fakeEngine();
  const legacyMap = new Map();
  const seen = new Set();
  for (const civ of civilizations) {
    for (const epoch of EPOCHS) {
      const key = civAvailabilityKey(civ.startEpochs, epoch);
      if (seen.has(key)) continue;
      seen.add(key);
      const catalog = await createNewGameCatalogReader(legacy, undefined, undefined, undefined, undefined, {
        civStartEpochs: civ.startEpochs, civSelectedEpochId: epoch,
      }).load();
      legacyMap.set(key, catalog.civAvailableAtEpoch);
    }
  }
  // PO: jedno wywołanie z całą macierzą.
  const batched = fakeEngine();
  const plan = planCivAvailabilityBatch(civilizations, EPOCHS);
  const catalog = await createNewGameCatalogReader(batched, undefined, undefined, undefined, undefined, {
    civAvailabilityBatch: plan.queries,
  }).load();
  const batchMap = availabilityMapFromBatch(plan.keys, catalog.civAvailabilityBatch);

  assert.deepEqual([...batchMap].sort(), [...legacyMap].sort());
  assert.equal(legacy.calls.length, 25, 'PRZED: 5 unikalnych zestawów epok x 5 epok = 25 wywołań IPC');
  assert.equal(batched.calls.length, 1, 'PO: 1 wywołanie IPC');
  console.log(`K2 pomiar IPC (15 cywilizacji x 5 epok = 75 komórek, 25 unikalnych): PRZED ${legacy.calls.length}, PO ${batched.calls.length}`);
});

test('K2: availability helpers dedupe cells and fail loudly on an incomplete batch answer', () => {
  const plan = planCivAvailabilityBatch([{ startEpochs: ['kamien'] }, { startEpochs: ['kamien'] }], ['braz', 'kamien']);
  assert.equal(plan.queries.length, 2);
  assert.deepEqual(plan.queries[0], { startEpochs: ['kamien'], selectedEpochId: 'braz' });
  assert.equal(availabilityMapFromBatch(plan.keys, [true, false]).get(civAvailabilityKey(['kamien'], 'kamien')), false);
  assert.throws(() => availabilityMapFromBatch(plan.keys, [true]), /no complete/);
  assert.throws(() => availabilityMapFromBatch(plan.keys, undefined), /no complete/);
  const provider = createRustNewGameQueriesProvider(catalog, expected, availabilityMapFromBatch(plan.keys, [true, false]));
  assert.equal(provider.civAvailableAtEpoch(['kamien'], 'kamien'), false);
  assert.equal(provider.civAvailableAtEpoch(['kamien'], 'braz'), true);
});

test('Rust query provider exposes the wizard limits of its snapshot, and none when the snapshot has no limits', () => {
  const limits = { measured: true, landFractionPercent: 20, civTypesMax: 4, civTypesEffective: 3, cityStatesEffective: 3 };
  const withLimits = createRustNewGameQueriesProvider(
    { ...catalog, newGameQueries: { ...catalog.newGameQueries, limits } },
    expected,
    new Map(),
  );
  assert.deepEqual(withLimits.newGameLimits(), limits);
  const withoutLimits = createRustNewGameQueriesProvider(catalog, expected, new Map());
  assert.equal(withoutLimits.newGameLimits(), undefined);
});

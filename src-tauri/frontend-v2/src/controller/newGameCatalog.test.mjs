import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cityStatesMenuSelectionFromCatalog,
  createNewGameCatalogReader,
} from './newGameCatalog.ts';

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function catalogResponse(request, catalog) {
  return {
    contractVersion: request.contractVersion,
    requestId: request.requestId,
    result: { kind: 'state', state: {} },
    newGameCatalog: catalog,
  };
}

function constants() {
  return {
    newGameDefaultPlayerCivId: 'civ-rust-value',
    newGameDefaultStartEpochId: 'epoch-rust-value',
    newGameDefaultRenderQuality: 'high',
    maxTypyCywilizacjiMenu: 7,
    landFractionPercentOpts: [31, 43, 57],
  };
}

function matrixCell(overrides = {}) {
  return {
    paramLabel: 'Produkcja', formatted: '+10%', intensity: 0.5, visibleByDefault: true,
    baselineFormatted: '0%', intensityLabel: 'Umiarkowana', parameterId: 'prod', domain: 'economy',
    consumerStatus: 'ACTIVE', statusLabelPl: 'Aktywny', statusReasonPl: '', explanationPl: 'x',
    label: 'POZYTYWNY', polarity: 'beneficial', ...overrides,
  };
}

function matrixProfile(overrides = {}) {
  return {
    civilizationId: 'rome', civilizationName: 'Rome', parameterCount: 1, activeCount: 1, inactiveCount: 0,
    cells: [matrixCell()], ...overrides,
  };
}

function catalogFixture(overrides = {}) {
  return {
    civs: { cywilizacje: [{ ikonaId: 'rome' }] },
    cityNamesPools: { rome: { miastaCywilizacji: ['Roma'] } },
    eStartParams: { epochs: [] },
    uiParams: { mapSizes: [] },
    constants: constants(),
    ...overrides,
  };
}

test('parallel catalog reads share one Tauri engine_command and expose loading/ready DTO state', async () => {
  const response = deferred();
  const calls = [];
  let listenCalls = 0;
  const controlledTransport = {
    source: 'TAURI',
    invoke(command, args) {
      calls.push({ command, args });
      return response.promise;
    },
    async listen() {
      listenCalls += 1;
      throw new Error('catalog read must not install an event listener');
    },
  };
  const reader = createNewGameCatalogReader(controlledTransport);
  const first = reader.load();
  const second = reader.load();

  assert.strictEqual(first, second, 'concurrent calls share the same Promise');
  assert.deepEqual(reader.getState(), { status: 'loading' });
  await Promise.resolve();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].command, 'engine_command');
  assert.deepEqual(calls[0].args.request.command, { kind: 'get_new_game_catalog' });
  assert.equal(calls[0].args.request.contractVersion, 1);
  assert.match(calls[0].args.request.requestId, /^new-game-catalog-/);
  assert.equal(listenCalls, 0, 'read-only query does not subscribe to state events');

  const catalog = catalogFixture();
  response.resolve(catalogResponse(calls[0].args.request, catalog));
  const [resultA, resultB] = await Promise.all([first, second]);

  assert.deepEqual(resultA, catalog);
  assert.deepEqual(resultB, catalog);
  assert.deepEqual(Object.keys(resultA).sort(), ['cityNamesPools', 'civs', 'constants', 'eStartParams', 'uiParams']);
  assert.deepEqual(resultA.constants, constants(), 'the adapter preserves all five authoritative Rust values');
  assert.equal(resultA.newGameQueries, undefined, 'the basic catalog response remains valid without a map label');
  assert.deepEqual(reader.getState(), { status: 'ready', catalog: resultA });
  assert.equal(calls.length, 1);
});

test('catalog invoke errors propagate and remain explicit without an automatic retry', async () => {
  const failure = new Error('catalog source unavailable');
  let calls = 0;
  const controlledTransport = {
    source: 'TAURI',
    async invoke() {
      calls += 1;
      throw failure;
    },
    async listen() {
      throw new Error('unused');
    },
  };
  const reader = createNewGameCatalogReader(controlledTransport);
  const first = reader.load();
  const second = reader.load();

  assert.strictEqual(first, second);
  await assert.rejects(first, (error) => error === failure);
  assert.deepEqual(reader.getState(), { status: 'error', error: failure });
  assert.strictEqual(reader.load(), first, 'same opening keeps the rejected result; caller must create a new reader to retry');
  assert.equal(calls, 1);
});

test('catalog constants reject missing or mistyped Rust data explicitly', async () => {
  const fixture = catalogFixture({ constants: { ...constants(), landFractionPercentOpts: undefined } });
  let calls = 0;
  const controlledTransport = {
    source: 'TAURI',
    async invoke(_command, { request }) {
      calls += 1;
      return catalogResponse(request, fixture);
    },
    async listen() {
      throw new Error('unused');
    },
  };
  const reader = createNewGameCatalogReader(controlledTransport);

  await assert.rejects(reader.load(), /invalid constants\.landFractionPercentOpts/);
  assert.equal(reader.getState().status, 'error');
  assert.equal(calls, 1, 'invalid catalog data does not trigger a retry');
});

test('default reader uses the actual Tauri transport adapter with the catalog query envelope', async () => {
  const originalWindow = globalThis.window;
  const calls = [];
  const catalog = catalogFixture({ civs: {}, cityNamesPools: {}, eStartParams: {}, uiParams: {} });
  globalThis.window = {
    __TAURI__: {
      core: {
        invoke: async (command, args) => {
          calls.push({ command, args });
          return catalogResponse(args.request, catalog);
        },
      },
    },
  };
  try {
    const reader = createNewGameCatalogReader();
    assert.deepEqual(await reader.load(), catalog);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].command, 'engine_command');
    assert.deepEqual(calls[0].args.request.command, { kind: 'get_new_game_catalog' });
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
  }
});

test('map-label query sends the exact label and maps Rust city-state menu/default values', async () => {
  const calls = [];
  const menuQuery = {
    mapSizeMenuLabel: 'Standardowy',
    miastaPanstwaMenuForMapLabel: {
      opts: ['2', '4', '6'],
      descs: ['Dwa', 'Cztery', 'Sześć'],
      domyslny: 1,
    },
    defaultMiastaPanstwaFromMapLabel: 4,
  };
  const controlledTransport = {
    source: 'TAURI',
    async invoke(command, { request }) {
      calls.push({ command, request });
      return catalogResponse(request, catalogFixture({ newGameQueries: menuQuery }));
    },
    async listen() {
      throw new Error('unused');
    },
  };
  const reader = createNewGameCatalogReader(controlledTransport, 'Standardowy');
  const catalog = await reader.load();

  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].request.command, {
    kind: 'get_new_game_catalog',
    map_size_menu_label: 'Standardowy',
  });
  assert.deepEqual(catalog.newGameQueries, menuQuery);
  assert.deepEqual(cityStatesMenuSelectionFromCatalog(catalog, 'Standardowy'), {
    opts: ['2', '4', '6'],
    descs: ['Dwa', 'Cztery', 'Sześć'],
    defaultIndex: 1,
    defaultCount: 4,
    selectedIndex: 1,
  });
  assert.equal(
    cityStatesMenuSelectionFromCatalog(catalog, 'Standardowy', '6').selectedIndex,
    2,
    'an available previous option is preserved',
  );
});

test('map-label query rejects an older requestId response without retrying', async () => {
  let calls = 0;
  const controlledTransport = {
    source: 'TAURI',
    async invoke(_command, { request }) {
      calls += 1;
      const response = catalogResponse(request, catalogFixture({
        newGameQueries: {
          mapSizeMenuLabel: 'Standardowy',
          miastaPanstwaMenuForMapLabel: { opts: ['2'], descs: ['Dwa'], domyslny: 0 },
          defaultMiastaPanstwaFromMapLabel: 2,
        },
      }));
      return { ...response, requestId: 'new-game-catalog-older-request' };
    },
    async listen() {
      throw new Error('unused');
    },
  };
  const reader = createNewGameCatalogReader(controlledTransport, 'Standardowy');

  await assert.rejects(reader.load(), /response requestId mismatch/);
  assert.equal(reader.getState().status, 'error');
  assert.equal(calls, 1, 'a stale response is surfaced, not retried');
});

test('map-label query rejects a result for a different label as stale', async () => {
  let calls = 0;
  const controlledTransport = {
    source: 'TAURI',
    async invoke(_command, { request }) {
      calls += 1;
      return catalogResponse(request, catalogFixture({
        newGameQueries: {
          mapSizeMenuLabel: 'Duży',
          miastaPanstwaMenuForMapLabel: { opts: ['2'], descs: ['Dwa'], domyslny: 0 },
          defaultMiastaPanstwaFromMapLabel: 2,
        },
      }));
    },
    async listen() {
      throw new Error('unused');
    },
  };
  const reader = createNewGameCatalogReader(controlledTransport, 'Standardowy');

  await assert.rejects(reader.load(), /stale map-label query result/);
  assert.equal(reader.getState().status, 'error');
  assert.equal(calls, 1, 'a mismatched label is surfaced, not retried');
});

test('map and start epoch query maps the exact Rust civ-types menu, default, and maximum', async () => {
  const calls = [];
  const mapSizeMenuLabel = 'Standardowy';
  const startEpochId = 'braz';
  const civTypes = {
    startEpochId,
    civTypesMenuForMapLabel: {
      opts: ['2', '4', '6'],
      descs: ['Dwie cywilizacje', 'Cztery cywilizacje', 'Sześć cywilizacji'],
      domyslny: 1,
    },
    defaultCivTypesFromMapLabel: 4,
    maxCivTypesForStartEpoch: 6,
  };
  const newGameQueries = {
    mapSizeMenuLabel,
    miastaPanstwaMenuForMapLabel: { opts: ['2', '4'], descs: ['Dwa', 'Cztery'], domyslny: 0 },
    defaultMiastaPanstwaFromMapLabel: 2,
    civTypes,
  };
  const controlledTransport = {
    source: 'TAURI',
    async invoke(command, { request }) {
      calls.push({ command, request });
      return catalogResponse(request, catalogFixture({ newGameQueries }));
    },
    async listen() {
      throw new Error('read-only civ-types query must not install an event listener');
    },
  };
  const reader = createNewGameCatalogReader(controlledTransport, mapSizeMenuLabel, startEpochId);
  const catalog = await reader.load();

  assert.equal(calls.length, 1);
  assert.equal(calls[0].command, 'engine_command');
  assert.deepEqual(calls[0].request.command, {
    kind: 'get_new_game_catalog',
    map_size_menu_label: mapSizeMenuLabel,
    start_epoch_id: startEpochId,
  });
  assert.deepEqual(catalog.newGameQueries?.civTypes, civTypes);
  assert.equal(catalog.newGameQueries?.civTypes?.startEpochId, startEpochId);
  assert.deepEqual(catalog.newGameQueries?.civTypes?.civTypesMenuForMapLabel, civTypes.civTypesMenuForMapLabel);
  assert.equal(catalog.newGameQueries?.civTypes?.defaultCivTypesFromMapLabel, 4);
  assert.equal(catalog.newGameQueries?.civTypes?.maxCivTypesForStartEpoch, 6);
  assert.equal(calls[0].request.command.kind, 'get_new_game_catalog', 'the query is read-only and sends no mutation');
});

test('map and start epoch query rejects a stale epoch result without retry', async () => {
  let calls = 0;
  const controlledTransport = {
    source: 'TAURI',
    async invoke(_command, { request }) {
      calls += 1;
      return catalogResponse(request, catalogFixture({
        newGameQueries: {
          mapSizeMenuLabel: 'Standardowy',
          miastaPanstwaMenuForMapLabel: { opts: ['2'], descs: ['Dwa'], domyslny: 0 },
          defaultMiastaPanstwaFromMapLabel: 2,
          civTypes: {
            startEpochId: 'zelazo',
            civTypesMenuForMapLabel: { opts: ['2'], descs: ['Dwa'], domyslny: 0 },
            defaultCivTypesFromMapLabel: 2,
            maxCivTypesForStartEpoch: 3,
          },
        },
      }));
    },
    async listen() {
      throw new Error('unused');
    },
  };
  const reader = createNewGameCatalogReader(controlledTransport, 'Standardowy', 'braz');

  await assert.rejects(reader.load(), /stale civ-types epoch result/);
  assert.equal(reader.getState().status, 'error');
  assert.equal(calls, 1, 'stale epoch results are rejected, not retried');
});

test('unknown start epoch errors propagate without retry or mutation', async () => {
  const failure = new Error('get_new_game_catalog: unsupported start epoch id: unknown-epoch');
  let calls = 0;
  const controlledTransport = {
    source: 'TAURI',
    async invoke(command, { request }) {
      calls += 1;
      assert.equal(command, 'engine_command');
      assert.deepEqual(request.command, {
        kind: 'get_new_game_catalog',
        map_size_menu_label: 'Standardowy',
        start_epoch_id: 'unknown-epoch',
      });
      throw failure;
    },
    async listen() {
      throw new Error('unused');
    },
  };
  const reader = createNewGameCatalogReader(controlledTransport, 'Standardowy', 'unknown-epoch');

  await assert.rejects(reader.load(), (error) => error === failure);
  assert.deepEqual(reader.getState(), { status: 'error', error: failure });
  assert.equal(calls, 1, 'unknown epochs cause one rejected read, with no mutation retry');
});

test('world query sends both label inputs and maps Rust type, land default, and preset', async () => {
  const calls = [];
  let listenCalls = 0;
  const worldTypeMenuLabel = 'Wyspy';
  const worldDensityLabels = {
    resources: 'Normalnie',
    rivers: 'Rzadko',
    desert: 'Często',
    forest: 'Gęsto',
    relief: 'Normalnie',
  };
  const worldQueries = {
    worldTypeMenuLabel,
    worldDensityLabels,
    worldType: 'wyspy',
    defaultLandFractionPercent: 42,
    worldGenerationPreset: {
      resources: 'medium',
      rivers: 'low',
      desert: 'high',
      forest: 'high',
      relief: 'medium',
    },
  };
  const controlledTransport = {
    source: 'TAURI',
    async invoke(command, { request }) {
      calls.push({ command, request });
      return catalogResponse(request, catalogFixture({ worldQueries }));
    },
    async listen() {
      listenCalls += 1;
      throw new Error('read-only world query must not install an event listener');
    },
  };
  const reader = createNewGameCatalogReader(
    controlledTransport,
    undefined,
    undefined,
    worldTypeMenuLabel,
    worldDensityLabels,
  );
  const catalog = await reader.load();

  assert.equal(calls.length, 1);
  assert.equal(calls[0].command, 'engine_command');
  assert.deepEqual(calls[0].request.command, {
    kind: 'get_new_game_catalog',
    world_type_menu_label: worldTypeMenuLabel,
    world_density_labels: worldDensityLabels,
  });
  assert.deepEqual(catalog.worldQueries, worldQueries);
  assert.equal(catalog.worldQueries.worldType, 'wyspy');
  assert.equal(catalog.worldQueries.defaultLandFractionPercent, 42);
  assert.deepEqual(catalog.worldQueries.worldGenerationPreset, worldQueries.worldGenerationPreset);
  assert.equal(calls[0].request.command.kind, 'get_new_game_catalog', 'the world query is read-only');
  assert.equal(listenCalls, 0, 'the query does not subscribe or mutate the game');
});

test('world query rejects incomplete or malformed paired inputs before invoke', () => {
  let calls = 0;
  const controlledTransport = {
    source: 'TAURI',
    async invoke() {
      calls += 1;
      throw new Error('the invalid input must be rejected before invoke');
    },
    async listen() {
      throw new Error('unused');
    },
  };
  const worldDensityLabels = {
    resources: 'Normalnie',
    rivers: 'Normalnie',
    desert: 'Normalnie',
    forest: 'Normalnie',
  };

  assert.throws(
    () => createNewGameCatalogReader(controlledTransport, undefined, undefined, 'Wyspy'),
    /world label and density labels must be supplied together/,
  );
  assert.throws(
    () => createNewGameCatalogReader(controlledTransport, undefined, undefined, undefined, worldDensityLabels),
    /world label and density labels must be supplied together/,
  );
  assert.throws(
    () => createNewGameCatalogReader(controlledTransport, undefined, undefined, 'Wyspy', {
      ...worldDensityLabels,
      forest: 4,
    }),
    /invalid request world density labels/,
  );
  assert.equal(calls, 0, 'invalid/incomplete inputs never reach the transport');
});

test('world query rejects stale label results without retry', async () => {
  let calls = 0;
  const requestLabels = {
    resources: 'Normalnie',
    rivers: 'Normalnie',
    desert: 'Normalnie',
    forest: 'Normalnie',
  };
  const controlledTransport = {
    source: 'TAURI',
    async invoke(_command, { request }) {
      calls += 1;
      return catalogResponse(request, catalogFixture({
        worldQueries: {
          worldTypeMenuLabel: 'Kontynenty',
          worldDensityLabels: requestLabels,
          worldType: 'kontynenty',
          defaultLandFractionPercent: 50,
          worldGenerationPreset: {
            resources: 'medium',
            rivers: 'medium',
            desert: 'medium',
            forest: 'medium',
            relief: 'medium',
          },
        },
      }));
    },
    async listen() {
      throw new Error('unused');
    },
  };
  const reader = createNewGameCatalogReader(
    controlledTransport,
    undefined,
    undefined,
    'Wyspy',
    requestLabels,
  );

  await assert.rejects(reader.load(), /stale world-type query result/);
  assert.equal(reader.getState().status, 'error');
  assert.equal(calls, 1, 'stale world results are surfaced without retry');
});

test('Rust query adapter maps clamp, matrix profile and per-civilization availability in one exact request', async () => {
  const calls = [];
  const densityLabels = {
    resources: 'Normalnie', rivers: 'Normalnie', desert: 'Normalnie', forest: 'Normalnie', relief: 'Normalnie',
  };
  const catalogQueries = {
    newGameQueries: {
      mapSizeMenuLabel: 'Standardowy',
      miastaPanstwaMenuForMapLabel: { opts: ['2', '4'], descs: ['Dwa', 'Cztery'], domyslny: 1 },
      defaultMiastaPanstwaFromMapLabel: 4,
      civTypes: {
        startEpochId: 'braz',
        civTypesMenuForMapLabel: { opts: ['3', '5'], descs: ['Trzy', 'Pięć'], domyslny: 1 },
        defaultCivTypesFromMapLabel: 5,
        maxCivTypesForStartEpoch: 5,
      },
    },
    worldQueries: {
      worldTypeMenuLabel: 'Wyspy',
      worldDensityLabels: densityLabels,
      worldType: 'wyspy',
      defaultLandFractionPercent: 42,
      worldGenerationPreset: { resources: 'medium', rivers: 'medium', desert: 'medium', forest: 'medium', relief: 'medium' },
    },
    cityStatesCountClamped: 4,
    civMatrixProfile: matrixProfile(),
    civAvailableAtEpoch: false,
  };
  const controlledTransport = {
    source: 'TAURI',
    async invoke(command, { request }) {
      calls.push({ command, request });
      return catalogResponse(request, catalogFixture(catalogQueries));
    },
    async listen() { throw new Error('read-only catalog query must not listen'); },
  };
  const reader = createNewGameCatalogReader(
    controlledTransport,
    'Standardowy',
    'braz',
    'Wyspy',
    densityLabels,
    {
      cityStatesCountRaw: 99,
      civMatrixCivKey: 'rome',
      civStartEpochs: ['kamien'],
      civSelectedEpochId: 'braz',
    },
  );
  const catalog = await reader.load();

  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].request.command, {
    kind: 'get_new_game_catalog',
    map_size_menu_label: 'Standardowy',
    start_epoch_id: 'braz',
    world_type_menu_label: 'Wyspy',
    world_density_labels: densityLabels,
    city_states_count_raw: 99,
    civ_matrix_civ_key: 'rome',
    civ_start_epochs: ['kamien'],
    civ_selected_epoch_id: 'braz',
  });
  assert.equal(catalog.cityStatesCountClamped, 4);
  assert.deepEqual(catalog.civMatrixProfile, catalogQueries.civMatrixProfile);
  assert.equal(catalog.civAvailableAtEpoch, false, 'false remains a real engine result');
});

test('Rust query adapter rejects incomplete availability inputs and mismatched optional results without retry', async () => {
  let calls = 0;
  const controlledTransport = {
    source: 'TAURI',
    async invoke(_command, { request }) {
      calls += 1;
      return catalogResponse(request, catalogFixture({ civAvailableAtEpoch: true }));
    },
    async listen() { throw new Error('unused'); },
  };
  assert.throws(
    () => createNewGameCatalogReader(controlledTransport, undefined, undefined, undefined, undefined, {
      civStartEpochs: ['kamien'],
    }),
    /must be supplied together/,
  );
  const reader = createNewGameCatalogReader(controlledTransport);
  await assert.rejects(reader.load(), /unexpected civilization availability result/);
  assert.equal(reader.getState().status, 'error');
  assert.equal(calls, 1, 'a mismatched optional result is surfaced without an automatic retry');
});

test('civMatrixProfile runtime guard: valid passes, malformed shape is a contract error', async () => {
  const load = (profile) => createNewGameCatalogReader({
    source: 'TAURI',
    async invoke(_c, { request }) { return catalogResponse(request, catalogFixture({ civMatrixProfile: profile })); },
    async listen() { throw new Error('unused'); },
  }, undefined, undefined, undefined, undefined, { civMatrixCivKey: 'rome' }).load();
  const ok = await load(matrixProfile({ blockedReasonPl: 'powód' }));
  assert.equal(ok.civMatrixProfile.cells.length, 1);
  assert.equal(ok.civMatrixProfile.blockedReasonPl, 'powód');
  const bad = [
    matrixProfile({ civilizationName: undefined }),
    matrixProfile({ parameterCount: '1' }),
    matrixProfile({ activeCount: -1 }),
    matrixProfile({ cells: {} }),
    matrixProfile({ blockedReasonPl: 5 }),
    matrixProfile({ cells: [matrixCell({ intensity: '0.5' })] }),
    matrixProfile({ cells: [matrixCell({ intensity: NaN })] }),
    matrixProfile({ cells: [matrixCell({ visibleByDefault: 1 })] }),
    matrixProfile({ cells: [matrixCell({ paramLabel: undefined })] }),
    matrixProfile({ cells: [matrixCell({ label: 'X' })] }),
    matrixProfile({ cells: [matrixCell({ polarity: 'x' })] }),
    matrixProfile({ cells: [null] }),
  ];
  for (const profile of bad) {
    await assert.rejects(() => load(profile), /get_new_game_catalog: invalid civilization matrix/);
  }
  await assert.rejects(() => load(matrixProfile({ civilizationId: 'other' })), /missing or stale/);
});

test('K2: civ_availability_batch goes out in ONE request and civAvailabilityBatch is read in query order', async () => {
  const calls = [];
  const batch = [
    { startEpochs: ['kamien'], selectedEpochId: 'braz' },
    { startEpochs: ['braz', 'zelazo'], selectedEpochId: 'kamien' },
  ];
  const transport = {
    source: 'TAURI',
    async invoke(command, { request }) {
      calls.push({ command, request });
      return catalogResponse(request, catalogFixture({ civAvailabilityBatch: [true, false] }));
    },
    async listen() { throw new Error('unused'); },
  };
  const catalog = await createNewGameCatalogReader(transport, undefined, undefined, undefined, undefined, {
    civAvailabilityBatch: batch,
  }).load();
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].request.command, { kind: 'get_new_game_catalog', civ_availability_batch: batch });
  assert.deepEqual(catalog.civAvailabilityBatch, [true, false]);
  assert.equal(catalog.civAvailableAtEpoch, undefined, 'the single pair is independent of the batch');
});

test('K2: availability batch result must match the request (length, booleans, unexpected result)', async () => {
  const load = (result, extras) => createNewGameCatalogReader({
    source: 'TAURI',
    async invoke(_c, { request }) { return catalogResponse(request, catalogFixture(result)); },
    async listen() { throw new Error('unused'); },
  }, undefined, undefined, undefined, undefined, extras).load();
  const one = { civAvailabilityBatch: [{ startEpochs: ['kamien'], selectedEpochId: 'braz' }] };
  await assert.rejects(() => load({}, one), /invalid civilization availability batch result/);
  await assert.rejects(() => load({ civAvailabilityBatch: [true, true] }, one), /invalid civilization availability batch result/);
  await assert.rejects(() => load({ civAvailabilityBatch: ['yes'] }, one), /invalid civilization availability batch result/);
  await assert.rejects(() => load({ civAvailabilityBatch: [true] }, {}), /unexpected civilization availability batch result/);
  assert.deepEqual((await load({ civAvailabilityBatch: [] }, { civAvailabilityBatch: [] })).civAvailabilityBatch, []);
  assert.throws(() => createNewGameCatalogReader(undefined, undefined, undefined, undefined, undefined, {
    civAvailabilityBatch: [{ startEpochs: [1], selectedEpochId: 'braz' }],
  }), /invalid civilization availability batch input/);
});

// --- D4 wizard limits (additive request field and answer) ---
function limitsQueries(overrides = {}) {
  return {
    mapSizeMenuLabel: 'Malenki',
    miastaPanstwaMenuForMapLabel: { opts: ['3'], descs: ['Trzy'], domyslny: 0 },
    defaultMiastaPanstwaFromMapLabel: 3,
    ...overrides,
  };
}

function limitsTransport(answer, calls = []) {
  return {
    source: 'TAURI',
    async invoke(command, { request }) {
      calls.push({ command, request });
      return catalogResponse(request, catalogFixture({ newGameQueries: limitsQueries(answer(request)) }));
    },
    async listen() {
      throw new Error('read-only limits query must not install an event listener');
    },
  };
}

test('wizard limits: the request carries the given inputs and the answer maps the engine limits', async () => {
  const calls = [];
  const transport = limitsTransport(() => ({
    limits: {
      measured: true, landFractionPercent: 20, civTypesMax: 4, cityStatesMax: 3, civTypesEffective: 3, cityStatesEffective: 3,
    },
  }), calls);
  const reader = createNewGameCatalogReader(transport, 'Malenki', undefined, undefined, undefined, {
    newGameLimits: { worldTypeMenuLabel: 'Kontynenty', landFractionPercent: 20, civTypesCount: 5, cityStatesCount: 5 },
  });
  const dto = await reader.load();
  assert.equal(calls.length, 1, 'one catalog request');
  assert.deepEqual(calls[0].request.command.new_game_limits, {
    worldTypeMenuLabel: 'Kontynenty', landFractionPercent: 20, civTypesCount: 5, cityStatesCount: 5,
  });
  assert.deepEqual(dto.newGameQueries.limits, {
    measured: true, landFractionPercent: 20, civTypesMax: 4, cityStatesMax: 3, civTypesEffective: 3, cityStatesEffective: 3,
  });
});

test('wizard limits: without the input the request has no new_game_limits field, and an unexpected answer is rejected', async () => {
  const calls = [];
  const plain = createNewGameCatalogReader(limitsTransport(() => ({}), calls), 'Malenki');
  await plain.load();
  assert.equal('new_game_limits' in calls[0].request.command, false, 'old request shape is unchanged');
  assert.equal(plain.getState().status, 'ready');
  const unexpected = createNewGameCatalogReader(limitsTransport(() => ({
    limits: { measured: false, landFractionPercent: 30 },
  })), 'Malenki');
  await assert.rejects(unexpected.load(), /unexpected wizard limits result/);
});

test('wizard limits: an effective value is present exactly when its count was requested', async () => {
  const request = { worldTypeMenuLabel: 'Kontynenty', landFractionPercent: 20 };
  const counted = { ...request, civTypesCount: 5 };
  const answerWith = (limits) => limitsTransport(() => ({ limits }));
  await assert.rejects(
    createNewGameCatalogReader(answerWith({ measured: true, landFractionPercent: 20 }), 'Malenki', undefined, undefined, undefined, { newGameLimits: counted }).load(),
    /civTypesEffective presence/,
  );
  await assert.rejects(
    createNewGameCatalogReader(answerWith({ measured: true, landFractionPercent: 20, civTypesEffective: 3 }), 'Malenki', undefined, undefined, undefined, { newGameLimits: request }).load(),
    /civTypesEffective presence/,
  );
  const ok = await createNewGameCatalogReader(answerWith({ measured: false, landFractionPercent: 30 }), 'Malenki', undefined, undefined, undefined, { newGameLimits: request }).load();
  assert.deepEqual(ok.newGameQueries.limits, { measured: false, landFractionPercent: 30 });
});

test('wizard limits: a malformed measured flag is rejected', async () => {
  const reader = createNewGameCatalogReader(limitsTransport(() => ({
    limits: { measured: 'yes', landFractionPercent: 20 },
  })), 'Malenki', undefined, undefined, undefined, {
    newGameLimits: { worldTypeMenuLabel: 'Kontynenty', landFractionPercent: 20 },
  });
  await assert.rejects(reader.load(), /measured flag/);
});

test('wizard limits: the input needs the map-size label and whole numbers, and is checked before any invoke', () => {
  let invoked = 0;
  const transport = { source: 'TAURI', async invoke() { invoked += 1; }, async listen() {} };
  assert.throws(
    () => createNewGameCatalogReader(transport, undefined, undefined, undefined, undefined, {
      newGameLimits: { worldTypeMenuLabel: 'Kontynenty', landFractionPercent: 20 },
    }),
    /require map-size label/,
  );
  assert.throws(
    () => createNewGameCatalogReader(transport, 'Malenki', undefined, undefined, undefined, {
      newGameLimits: { worldTypeMenuLabel: 'Kontynenty', landFractionPercent: 20.5 },
    }),
    /invalid new-game limits input/,
  );
  assert.equal(invoked, 0);
});

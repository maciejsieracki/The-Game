'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const probe = require('./queue-observable-ids-probe.cjs');

test('receipt snapshot preserves stable queue identity and detects shortening then same-turn repurchase collision', () => {
  const guard = new probe.ReceiptSnapshotGuard();
  assert.deepEqual(guard.observe(17, ['rr_fixed_17_1']), { ok: true });
  assert.deepEqual(guard.observe(17, ['rr_fixed_17_1']), { ok: true });
  assert.deepEqual(guard.observe(17, []), { ok: true });
  assert.deepEqual(guard.observe(17, ['rr_fixed_17_1']), {
    ok: false, reason: 'QUEUE_RECEIPT_ID_REUSED_AFTER_SHORTENING', id: 'rr_fixed_17_1', turn: 17,
  });
});

test('receipt observer blocks missing and duplicate receipt evidence', () => {
  const guard = new probe.ReceiptSnapshotGuard();
  assert.equal(guard.observe(2, [undefined]).reason, 'QUEUE_RECEIPT_EVIDENCE_MISSING');
  assert.equal(guard.observe(2, ['rr_repeat', 'rr_repeat']).reason, 'QUEUE_RECEIPT_AMBIGUOUS');
});

function readyWindow({ queued = [], localKeys = [], idb = { databases: async () => [] } } = {}) {
  const calls = { select: 0, order: 0, save: 0, load: 0, clear: 0 };
  const storage = new Map(localKeys.map(key => [key, 'existing']));
  const cities = [{ id: 'city-a', ownerId: 0 }];
  const api = {
    rows: () => [{ id: 'unit-a', capableCities: 1, koszt: 1 }],
    order: () => { calls.order++; return { changed: true, accepted: 1 }; },
    playerCityIds: () => ['city-a'],
    queue: () => [...queued],
    generals: () => ['general-a', 'general-b'],
    selectedGeneral: () => null,
    selectGeneral: () => { calls.select++; },
    queueIntents: () => [],
    rallyUnits: () => [],
    quickSave: async () => { calls.save++; return true; },
    loadSlot: async () => { calls.load++; },
    clearQueues: () => { calls.clear++; },
  };
  return {
    calls,
    window: {
      location: { search: '?civTest=1' },
      indexedDB: idb,
      localStorage: {
        get length() { return storage.size; },
        key: index => [...storage.keys()][index] ?? null,
        removeItem: key => storage.delete(key),
      },
      __empireRecruitTestDebug: api,
      __eraTestDebug: { getWorldState: () => ({ turn: 1, citiesLen: 1, unitsLen: 2 }), isEndTurnInProgress: () => false, endTurn: () => {} },
      __civTest: { state: () => ({ turn: 1, me: 0, cities }) },
    },
  };
}

test('host input is byte pinned and contains the exact frozen hook marker', () => {
  const result = probe.verifyPinnedHostIndex();
  assert.equal(result.ok, true);
  assert.equal(result.observedSha256, probe.HOST_INDEX_SHA256);
  assert.equal(result.hasHookMarker, true);
});

test('host hash guard rejects substituted bytes', () => {
  const result = probe.verifyHostBytes(Buffer.from('not the pinned host index'));
  assert.equal(result.ok, false);
  assert.equal(result.hasHookMarker, false);
});

test('profile requires civTest=1', () => {
  assert.equal(probe.validateProfileUrl('http://127.0.0.1/index.html?civTest=1').ok, true);
  assert.equal(probe.validateProfileUrl('http://127.0.0.1/index.html?civTest=0').reason, 'CIVTEST_PROFILE_REQUIRED');
});

test('probe slots are distinct names in the probe-only namespace', () => {
  const a = probe.makeSlotId('0123456789abcdef01234567');
  const b = probe.makeSlotId('1123456789abcdef01234567');
  assert.equal(probe.isProbeSlot(a), true);
  assert.notEqual(a, b);
  assert.equal(probe.isProbeSlot('autosave'), false);
  assert.throws(() => probe.makeSlotId('bad'), /SLOT_NONCE/);
});

test('missing caller page blocks without evaluate or page lifecycle calls', async () => {
  const result = await probe.runExistingPage(null);
  assert.equal(result.status, 'BLOCK');
  assert.equal(result.reason, 'EXISTING_PLAYWRIGHT_PAGE_REQUIRED');
});

test('wrong page profile blocks before evaluating it', async () => {
  let evaluations = 0;
  const page = { url: () => 'http://127.0.0.1/index.html', evaluate: async () => { evaluations++; } };
  const result = await probe.runExistingPage(page);
  assert.equal(result.status, 'BLOCK');
  assert.equal(result.reason, 'CIVTEST_PROFILE_REQUIRED');
  assert.equal(evaluations, 0);
});

test('missing frozen recruitment hook returns BLOCK and performs no actions', async () => {
  const priorWindow = global.window;
  global.window = { location: { search: '?civTest=1' } };
  try {
    const result = await probe.pageProbe({ taskKey: probe.KEY, slotBefore: 'g43_queue_probe_0123456789abcdef01234567', slotAfter: 'g43_queue_probe_1123456789abcdef01234567' });
    assert.equal(result.status, 'BLOCK');
    assert.equal(result.reason, 'RECRUIT_TEST_ENTRY_UNAVAILABLE');
    assert.deepEqual(result.writes, []);
    assert.deepEqual(result.reads, []);
  } finally {
    if (priorWindow === undefined) delete global.window;
    else global.window = priorWindow;
  }
});

test('missing read-only storage enumeration blocks before order or save', async () => {
  const priorWindow = global.window;
  const calls = { select: 0, order: 0, save: 0, load: 0 };
  global.window = {
    location: { search: '?civTest=1' },
    localStorage: { length: 0, key: () => null, removeItem: () => {} },
    __empireRecruitTestDebug: {
      rows: () => [{ id: 'unit-a', capableCities: 1, koszt: 1 }],
      order: () => { calls.order++; return { changed: true, accepted: 1 }; },
      playerCityIds: () => ['city-a'],
      queue: () => [],
      generals: () => ['general-a', 'general-b'],
      selectedGeneral: () => null,
      selectGeneral: () => { calls.select++; },
      queueIntents: () => [],
      rallyUnits: () => [],
      quickSave: async () => { calls.save++; return true; },
      loadSlot: async () => { calls.load++; },
    },
    __eraTestDebug: { getWorldState: () => ({ turn: 1, citiesLen: 1, unitsLen: 2 }), isEndTurnInProgress: () => false, endTurn: () => {} },
    __civTest: { state: () => ({ turn: 1, me: 0, cities: [{ id: 'city-a', ownerId: 0 }] }) },
  };
  try {
    const result = await probe.pageProbe({ taskKey: probe.KEY, slotBefore: 'g43_queue_probe_0123456789abcdef01234567', slotAfter: 'g43_queue_probe_1123456789abcdef01234567' });
    assert.equal(result.status, 'BLOCK');
    assert.equal(result.reason, 'SLOT_STORAGE_READ_UNAVAILABLE');
    assert.deepEqual(calls, { select: 0, order: 0, save: 0, load: 0 });
  } finally {
    if (priorWindow === undefined) delete global.window;
    else global.window = priorWindow;
  }
});

test('pre-existing queue blocks without clearing or ordering over it', async () => {
  const priorWindow = global.window;
  const fixture = readyWindow({ queued: ['existing-unit'] });
  global.window = fixture.window;
  try {
    const result = await probe.pageProbe({ taskKey: probe.KEY, slotBefore: 'g43_queue_probe_0123456789abcdef01234567', slotAfter: 'g43_queue_probe_1123456789abcdef01234567' });
    assert.equal(result.status, 'BLOCK');
    assert.equal(result.reason, 'EXISTING_RECRUITMENT_QUEUE_PRESENT');
    assert.deepEqual(fixture.calls, { select: 0, order: 0, save: 0, load: 0, clear: 0 });
  } finally {
    if (priorWindow === undefined) delete global.window;
    else global.window = priorWindow;
  }
});

test('slot collision blocks before changing commander or queue', async () => {
  const priorWindow = global.window;
  const before = 'g43_queue_probe_0123456789abcdef01234567';
  const fixture = readyWindow({ localKeys: [`thegame.save.${before}`] });
  global.window = fixture.window;
  try {
    const result = await probe.pageProbe({ taskKey: probe.KEY, slotBefore: before, slotAfter: 'g43_queue_probe_1123456789abcdef01234567' });
    assert.equal(result.status, 'BLOCK');
    assert.equal(result.reason, 'PROBE_SLOT_ALREADY_EXISTS');
    assert.deepEqual(fixture.calls, { select: 0, order: 0, save: 0, load: 0, clear: 0 });
  } finally {
    if (priorWindow === undefined) delete global.window;
    else global.window = priorWindow;
  }
});

test('existing page wrapper is one-shot and never closes its caller page', async () => {
  let evaluations = 0;
  let closes = 0;
  const page = {
    url: () => 'http://127.0.0.1/index.html?civTest=1',
    evaluate: async () => { evaluations++; return { status: 'BLOCK', reason: 'ENTRY_UNAVAILABLE' }; },
    close: async () => { closes++; },
  };
  const first = await probe.runExistingPage(page, {
    slotBefore: 'g43_queue_probe_0123456789abcdef01234567',
    slotAfter: 'g43_queue_probe_1123456789abcdef01234567',
  });
  const second = await probe.runExistingPage(page);
  assert.equal(first.status, 'BLOCK');
  assert.equal(second.reason, 'PAGE_PROBE_ALREADY_USED');
  assert.equal(evaluations, 1);
  assert.equal(closes, 0);
});

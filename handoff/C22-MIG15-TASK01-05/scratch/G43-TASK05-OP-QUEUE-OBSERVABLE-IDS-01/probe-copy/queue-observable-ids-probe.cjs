'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const KEY = 'C22/MIG15/TASK05/G43/OP/BOOTED-QUEUE-PROBE/01';
const HOST_INDEX_RELATIVE = 'scratch/host-task14-cfbe3ae0-02/index.html';
const HOST_INDEX_SHA256 = '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26';
const HOOK_MARKER = '__empireRecruitTestDebug';
const PROJECT_ROOT = path.resolve(__dirname, '..', '..', '..');
const HOST_INDEX_PATH = path.join(PROJECT_ROOT, HOST_INDEX_RELATIVE);
const RUN_PAGES = new WeakSet();

class ReceiptSnapshotGuard {
  constructor() { this.last = new Map(); this.retired = new Set(); }
  observe(turn, receipts) {
    if (!Array.isArray(receipts) || receipts.some(id => typeof id !== 'string' || id.length === 0)) {
      return { ok: false, reason: 'QUEUE_RECEIPT_EVIDENCE_MISSING' };
    }
    if (new Set(receipts).size !== receipts.length) return { ok: false, reason: 'QUEUE_RECEIPT_AMBIGUOUS' };
    const now = new Set(receipts);
    for (const [id, priorTurn] of this.last) if (priorTurn === turn && !now.has(id)) this.retired.add(id);
    for (const id of now) if (this.retired.has(id)) return { ok: false, reason: 'QUEUE_RECEIPT_ID_REUSED_AFTER_SHORTENING', id, turn };
    this.last = new Map([...now].map(id => [id, turn]));
    return { ok: true };
  }
}

function block(reason, stage = 'preflight', detail = null) {
  return { status: 'BLOCK', taskKey: KEY, reason, stage, detail };
}

function verifyHostBytes(bytes) {
  const hash = crypto.createHash('sha256').update(bytes).digest('hex');
  const hasHookMarker = bytes.toString('utf8').includes(HOOK_MARKER);
  return {
    ok: hash === HOST_INDEX_SHA256 && hasHookMarker,
    path: HOST_INDEX_PATH,
    expectedSha256: HOST_INDEX_SHA256,
    observedSha256: hash,
    hasHookMarker,
  };
}

function verifyPinnedHostIndex() {
  try {
    return verifyHostBytes(fs.readFileSync(HOST_INDEX_PATH));
  } catch (error) {
    return { ok: false, path: HOST_INDEX_PATH, reason: 'HOST_INDEX_UNREADABLE', detail: String(error) };
  }
}

function validateProfileUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    return url.searchParams.get('civTest') === '1'
      ? { ok: true, href: url.href }
      : { ok: false, reason: 'CIVTEST_PROFILE_REQUIRED', href: url.href };
  } catch {
    return { ok: false, reason: 'PAGE_URL_UNAVAILABLE', href: String(rawUrl ?? '') };
  }
}

function makeSlotId(randomHex = crypto.randomBytes(12).toString('hex')) {
  if (!/^[0-9a-f]{24}$/.test(randomHex)) throw new TypeError('SLOT_NONCE_MUST_BE_96BIT_HEX');
  return `g43_queue_probe_${randomHex}`;
}

function isProbeSlot(slot) {
  return typeof slot === 'string' && /^g43_queue_probe_[0-9a-f]{24}$/.test(slot);
}

async function pageProbe(payload) {
  const report = {
    status: 'BLOCK', taskKey: payload.taskKey, profile: 'civTest=1', stages: [],
    writes: [], reads: [], endTurnCalls: 0, queueItemIdentity: null,
    actualProducedUnitIds: [], cleanup: null,
  };
  const fail = (reason, stage, detail = null) => {
    report.status = 'BLOCK'; report.reason = reason; report.stage = stage; report.detail = detail;
    return report;
  };
  const ownedSlots = new Set();
  let liveApi = null;
  let liveCiv = null;
  let originalOwnerId = null;
  let originalSelection = undefined;
  let selectionTouched = false;
  const bodyKey = slot => `thegame.save.${slot}`;
  const metaKey = slot => `thegame.savemeta.${slot}`;
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

  async function inspectSaveKeys() {
    if (!window.indexedDB || typeof window.indexedDB.databases !== 'function') {
      return { ok: false, reason: 'INDEXEDDB_READ_ONLY_ENUMERATION_UNAVAILABLE' };
    }
    let names;
    try { names = await window.indexedDB.databases(); }
    catch (error) { return { ok: false, reason: 'INDEXEDDB_DATABASE_LIST_FAILED', detail: String(error) }; }
    if (!Array.isArray(names)) return { ok: false, reason: 'INDEXEDDB_DATABASE_LIST_MALFORMED' };
    const dbPresent = names.some(item => item && item.name === 'thegame-saves');
    const idbKeys = [];
    if (dbPresent) {
      const opened = await new Promise(resolve => {
        let req;
        try { req = window.indexedDB.open('thegame-saves'); }
        catch (error) { resolve({ ok: false, reason: 'INDEXEDDB_OPEN_FAILED', detail: String(error) }); return; }
        req.onupgradeneeded = () => {
          try { req.transaction?.abort(); } catch { /* no schema change is allowed */ }
          resolve({ ok: false, reason: 'INDEXEDDB_UNEXPECTED_UPGRADE' });
        };
        req.onerror = () => resolve({ ok: false, reason: 'INDEXEDDB_OPEN_FAILED', detail: String(req.error || '') });
        req.onsuccess = () => resolve({ ok: true, db: req.result });
      });
      if (!opened.ok) return opened;
      const db = opened.db;
      try {
        if (!db.objectStoreNames.contains('kv')) return { ok: false, reason: 'INDEXEDDB_KV_STORE_MISSING' };
        const keys = await new Promise((resolve, reject) => {
          let tx;
          try {
            tx = db.transaction('kv', 'readonly');
            const req = tx.objectStore('kv').getAllKeys();
            req.onsuccess = () => resolve(req.result.map(String));
            req.onerror = () => reject(req.error || new Error('getAllKeys failed'));
            tx.onabort = () => reject(tx.error || new Error('readonly transaction aborted'));
          } catch (error) { reject(error); }
        });
        idbKeys.push(...keys);
      } catch (error) {
        return { ok: false, reason: 'INDEXEDDB_KEYS_READ_FAILED', detail: String(error) };
      } finally { db.close(); }
    }
    const localKeys = [];
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        if (typeof key === 'string') localKeys.push(key);
      }
    } catch (error) { return { ok: false, reason: 'LEGACY_LOCALSTORAGE_READ_FAILED', detail: String(error) }; }
    return { ok: true, idbKeys, localKeys, dbPresent };
  }

  async function slotState(slot) {
    const snapshot = await inspectSaveKeys();
    if (!snapshot.ok) return snapshot;
    const targetKeys = [bodyKey(slot), metaKey(slot)];
    return {
      ok: true,
      slot,
      exists: targetKeys.some(key => snapshot.idbKeys.includes(key) || snapshot.localKeys.includes(key)),
      idbBodyExists: snapshot.idbKeys.includes(bodyKey(slot)),
      idbMetaExists: snapshot.idbKeys.includes(metaKey(slot)),
      legacyBodyExists: snapshot.localKeys.includes(bodyKey(slot)),
      legacyMetaExists: snapshot.localKeys.includes(metaKey(slot)),
    };
  }

  async function cleanupOwnedSlots() {
    const slots = [...ownedSlots];
    if (slots.length === 0) return { status: 'NOT_NEEDED', slots: [] };
    const keys = slots.flatMap(slot => [bodyKey(slot), metaKey(slot)]);
    const snapshot = await inspectSaveKeys();
    if (!snapshot.ok) return { status: 'BLOCK', reason: snapshot.reason, detail: snapshot.detail ?? null, slots };
    const idbTargets = keys.filter(key => snapshot.idbKeys.includes(key));
    if (idbTargets.length > 0) {
      const opened = await new Promise(resolve => {
        let req;
        try { req = window.indexedDB.open('thegame-saves'); }
        catch (error) { resolve({ ok: false, detail: String(error) }); return; }
        req.onerror = () => resolve({ ok: false, detail: String(req.error || '') });
        req.onsuccess = () => resolve({ ok: true, db: req.result });
      });
      if (!opened.ok) return { status: 'BLOCK', reason: 'OWN_SLOT_CLEANUP_OPEN_FAILED', detail: opened.detail, slots };
      const db = opened.db;
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction('kv', 'readwrite');
          const store = tx.objectStore('kv');
          for (const key of idbTargets) store.delete(key);
          tx.oncomplete = resolve;
          tx.onerror = () => reject(tx.error || new Error('cleanup write failed'));
          tx.onabort = () => reject(tx.error || new Error('cleanup aborted'));
        });
      } catch (error) {
        return { status: 'BLOCK', reason: 'OWN_SLOT_CLEANUP_FAILED', detail: String(error), slots };
      } finally { db.close(); }
    }
    try { for (const key of keys) window.localStorage.removeItem(key); }
    catch (error) { return { status: 'BLOCK', reason: 'OWN_SLOT_LEGACY_CLEANUP_FAILED', detail: String(error), slots }; }
    const after = await inspectSaveKeys();
    if (!after.ok) return { status: 'BLOCK', reason: after.reason, detail: after.detail ?? null, slots };
    const remaining = keys.filter(key => after.idbKeys.includes(key) || after.localKeys.includes(key));
    return remaining.length === 0
      ? { status: 'CLEANED_OWN_SLOTS', slots }
      : { status: 'BLOCK', reason: 'OWN_SLOT_KEYS_REMAIN', slots, remaining };
  }

  async function waitForTurnOrSeatChange(era, civ, before, timeoutMs) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() <= deadline) {
      await delay(100);
      let world, state, inProgress;
      try {
        world = era.getWorldState(); state = civ.state(); inProgress = era.isEndTurnInProgress();
      } catch (error) { return { ok: false, reason: 'TURN_READBACK_FAILED', detail: String(error) }; }
      if (world?.turn !== before.turn || state?.me !== before.me) return { ok: true, world, state };
      if (inProgress !== true && Date.now() + 300 < deadline) {
        await delay(300);
        world = era.getWorldState(); state = civ.state();
        if (world?.turn === before.turn && state?.me === before.me && era.isEndTurnInProgress() !== true) {
          return { ok: false, reason: 'END_TURN_DID_NOT_ADVANCE', detail: { before, world, state } };
        }
      }
    }
    return { ok: false, reason: 'END_TURN_TIMED_OUT', detail: before };
  }

  try {
    if (new URLSearchParams(window.location.search).get('civTest') !== '1') {
      return fail('CIVTEST_PROFILE_REQUIRED_IN_PAGE', 'readiness');
    }
    const api = window.__empireRecruitTestDebug;
    const era = window.__eraTestDebug;
    const civ = window.__civTest;
    liveApi = api || null;
    liveCiv = civ || null;
    const required = ['rows', 'order', 'playerCityIds', 'queue', 'generals', 'selectedGeneral', 'selectGeneral', 'queueIntents', 'rallyUnits', 'quickSave', 'loadSlot'];
    if (!api || required.some(name => typeof api[name] !== 'function')) {
      return fail('RECRUIT_TEST_ENTRY_UNAVAILABLE', 'readiness', { required });
    }
    if (!era || ['endTurn', 'getWorldState', 'isEndTurnInProgress'].some(name => typeof era[name] !== 'function')) {
      return fail('REAL_END_TURN_ENTRY_UNAVAILABLE', 'readiness');
    }
    if (!civ || typeof civ.state !== 'function') return fail('CIVTEST_STATE_ENTRY_UNAVAILABLE', 'readiness');

    let ownerState, world, cityIds, leaders, rows;
    try {
      ownerState = civ.state(); world = era.getWorldState(); cityIds = api.playerCityIds();
      leaders = api.generals(); rows = api.rows();
    } catch (error) { return fail('READINESS_READ_FAILED', 'readiness', String(error)); }
    if (!ownerState || !Number.isSafeInteger(ownerState.me) || !Number.isSafeInteger(world?.turn)
      || !Array.isArray(cityIds) || cityIds.length === 0 || !Array.isArray(rows)) {
      return fail('LIVE_GAME_NOT_READY', 'readiness', { ownerState, world, cityIdsCount: cityIds?.length, rowsAvailable: Array.isArray(rows) });
    }
    if (!Array.isArray(leaders) || leaders.length < 2 || new Set(leaders).size !== leaders.length
      || leaders.some(id => typeof id !== 'string' || !id)) {
      return fail('TWO_EXISTING_LEADERS_REQUIRED', 'leaders', { leaders });
    }
    const ownerId = ownerState.me;
    originalOwnerId = ownerId;
    const observedOwnerCityIds = Array.isArray(ownerState.cities)
      ? ownerState.cities.filter(city => city?.ownerId === ownerId).map(city => city.id).sort()
      : [];
    const apiOwnerCityIds = [...cityIds].sort();
    if (observedOwnerCityIds.length !== apiOwnerCityIds.length
      || observedOwnerCityIds.some((id, index) => id !== apiOwnerCityIds[index])) {
      return fail('ACTIVE_OWNER_CITY_SET_MISMATCH', 'readiness', { ownerId, observedOwnerCityIds, apiOwnerCityIds });
    }
    if (ownerState.turn !== world.turn || world.citiesLen < 1 || world.unitsLen < 1) {
      return fail('WORLD_NOT_STABLE_OR_READY', 'readiness', { ownerStateTurn: ownerState.turn, world });
    }
    const firstLeader = leaders[0];
    const secondLeader = leaders[1];
    originalSelection = api.selectedGeneral();
    if (originalSelection !== null && typeof originalSelection !== 'string') {
      return fail('CURRENT_COMMANDER_SELECTION_UNREADABLE', 'readiness', { originalSelection });
    }
    const cities = [...new Set(cityIds)];
    if (cities.length !== cityIds.length || cities.some(id => typeof id !== 'string' || !id)) {
      return fail('PLAYER_CITY_IDS_AMBIGUOUS', 'readiness', { cityIds });
    }
    const occupiedQueues = [];
    for (const cityId of cities) {
      const queue = api.queue(cityId);
      if (!Array.isArray(queue)) return fail('QUEUE_READ_UNAVAILABLE', 'queue-preflight', { cityId });
      if (queue.length) occupiedQueues.push({ cityId, queue });
    }
    if (occupiedQueues.length) return fail('EXISTING_RECRUITMENT_QUEUE_PRESENT', 'queue-preflight', { occupiedQueues });
    const candidate = rows.filter(row => row && typeof row.id === 'string' && row.id
      && Number(row.capableCities) > 0 && !row.blockedReason)
      .sort((a, b) => Number(a.koszt) - Number(b.koszt))[0];
    if (!candidate) return fail('NO_ACTUALLY_PURCHASABLE_UNIT_ROW', 'queue-preflight');
    const beforeRallyUnits = api.rallyUnits();
    if (!Array.isArray(beforeRallyUnits) || beforeRallyUnits.some(unit => !unit || typeof unit.id !== 'string')) {
      return fail('ACTUAL_RALLY_UNIT_READ_UNAVAILABLE', 'unit-preflight');
    }
    const originalUnitIds = new Set(beforeRallyUnits.map(unit => unit.id));

    for (const slot of [payload.slotBefore, payload.slotAfter]) {
      if (!/^g43_queue_probe_[0-9a-f]{24}$/.test(slot || '')) return fail('UNSAFE_OR_NONUNIQUE_SLOT_NAME', 'slot-preflight', { slot });
    }
    if (payload.slotBefore === payload.slotAfter) return fail('PROBE_SLOTS_NOT_DISTINCT', 'slot-preflight');
    const firstSlotState = await slotState(payload.slotBefore);
    const secondSlotState = await slotState(payload.slotAfter);
    if (!firstSlotState.ok || !secondSlotState.ok) return fail('SLOT_STORAGE_READ_UNAVAILABLE', 'slot-preflight', { firstSlotState, secondSlotState });
    if (firstSlotState.exists || secondSlotState.exists) return fail('PROBE_SLOT_ALREADY_EXISTS', 'slot-preflight', { firstSlotState, secondSlotState });
    report.stages.push('ready');
    report.ownerId = ownerId;
    report.leaders = [firstLeader, secondLeader];
    report.unitTypeId = candidate.id;
    report.cityIds = cities;
    report.slotIds = [payload.slotBefore, payload.slotAfter];

    selectionTouched = true;
    api.selectGeneral(firstLeader);
    if (api.selectedGeneral() !== firstLeader) return fail('FIRST_COMMANDER_SELECTION_NOT_READ_BACK', 'select-first', { expected: firstLeader, actual: api.selectedGeneral() });
    const order = api.order(candidate.id, 1);
    if (!order || order.changed !== true || order.accepted !== 1) return fail('ONE_UNIT_ORDER_NOT_ACCEPTED', 'order', order);
    const entries = [];
    for (const cityId of cities) {
      const intents = api.queueIntents(cityId, true);
      if (!Array.isArray(intents)) return fail('QUEUE_INTENT_READ_UNAVAILABLE', 'queue-readback', { cityId });
      for (const intent of intents) if (intent?.id === candidate.id) entries.push({ cityId, id: intent.id, rallyGeneralId: intent.rallyGeneralId, queueReceiptId: intent.queueReceiptId });
    }
    if (entries.length !== 1 || entries[0].rallyGeneralId !== firstLeader || typeof entries[0].queueReceiptId !== 'string' || !entries[0].queueReceiptId) {
      return fail('SINGLE_QUEUE_ENTRY_NOT_BOUND_TO_FIRST_LEADER', 'queue-readback', { entries, order });
    }
    const entry = entries[0];
    const receiptGuard = new ReceiptSnapshotGuard();
    const firstReceiptCheck = receiptGuard.observe(era.getWorldState().turn, [entry.queueReceiptId]);
    if (!firstReceiptCheck.ok) return fail(firstReceiptCheck.reason, 'queue-readback', firstReceiptCheck);
    const cityQueue = api.queue(entry.cityId);
    if (!Array.isArray(cityQueue) || cityQueue.filter(id => id === candidate.id).length !== 1) {
      return fail('QUEUE_ITEM_ID_NOT_UNAMBIGUOUS', 'queue-readback', { entry, cityQueue });
    }
    report.queueItemIdentity = { cityId: entry.cityId, queueReceiptId: entry.queueReceiptId, unitTypeId: entry.id, commanderId: entry.rallyGeneralId,
      queueEntryIdReadbackAvailable: true, evidence: 'actual queue receipt ID read through frozen test API' };
    report.stages.push('one-queue-item-bound-to-first-leader');

    const recheckBefore = await slotState(payload.slotBefore);
    if (!recheckBefore.ok || recheckBefore.exists) return fail('PRE_PRODUCTION_SLOT_COLLISION', 'save-before', recheckBefore);
    ownedSlots.add(payload.slotBefore);
    if (await api.quickSave(payload.slotBefore) !== true) return fail('PRE_PRODUCTION_SAVE_FAILED', 'save-before');
    report.writes.push({ stage: 'before-production', slot: payload.slotBefore, actualHook: 'quickSave' });
    const savedBefore = await slotState(payload.slotBefore);
    if (!savedBefore.ok || !savedBefore.idbBodyExists) return fail('PRE_PRODUCTION_SAVE_NOT_READ_BACK_FROM_IDB', 'save-before', savedBefore);
    await api.loadSlot(payload.slotBefore);
    report.reads.push({ stage: 'before-production', slot: payload.slotBefore, actualHook: 'loadSlot' });
    const restoredEntries = api.queueIntents(entry.cityId, true);
    if (!Array.isArray(restoredEntries) || restoredEntries.filter(item => item?.id === candidate.id && item.rallyGeneralId === firstLeader && item.queueReceiptId === entry.queueReceiptId).length !== 1) {
      return fail('PRE_PRODUCTION_QUEUE_ROUNDTRIP_MISMATCH', 'load-before', { restoredEntries });
    }
    const restoredReceiptCheck = receiptGuard.observe(era.getWorldState().turn, restoredEntries.filter(item => item?.id === candidate.id).map(item => item?.queueReceiptId));
    if (!restoredReceiptCheck.ok) return fail(restoredReceiptCheck.reason, 'load-before', restoredReceiptCheck);
    report.stages.push('pre-production-save-load-preserved-queue-target');

    api.selectGeneral(secondLeader);
    if (api.selectedGeneral() !== secondLeader) return fail('SECOND_COMMANDER_SELECTION_NOT_READ_BACK', 'select-second', { expected: secondLeader, actual: api.selectedGeneral() });
    const afterSelectionEntries = api.queueIntents(entry.cityId, true);
    if (!Array.isArray(afterSelectionEntries) || afterSelectionEntries.filter(item => item?.id === candidate.id && item.rallyGeneralId === firstLeader && item.queueReceiptId === entry.queueReceiptId).length !== 1) {
      return fail('SELECTION_CHANGE_REBOUND_QUEUED_ITEM', 'selection-regression', { afterSelectionEntries, expectedCommander: firstLeader });
    }
    const selectionReceiptCheck = receiptGuard.observe(era.getWorldState().turn, afterSelectionEntries.filter(item => item?.id === candidate.id).map(item => item?.queueReceiptId));
    if (!selectionReceiptCheck.ok) return fail(selectionReceiptCheck.reason, 'selection-regression', selectionReceiptCheck);
    report.stages.push('selection-changed-to-second-leader-queue-still-first-leader');

    const maxWorldTurns = Math.max(1, Math.min(20, Number(payload.maxWorldTurns) || 8));
    const maxSeatAdvances = Math.max(1, Math.min(40, Number(payload.maxSeatAdvances) || 20));
    let completed = null;
    let worldTurns = 0;
    for (let step = 0; step < maxSeatAdvances && worldTurns < maxWorldTurns; step++) {
      const beforeWorld = era.getWorldState();
      const beforeCiv = civ.state();
      if (era.isEndTurnInProgress() === true) return fail('END_TURN_ALREADY_IN_PROGRESS', 'production', { beforeWorld, beforeCiv });
      const handoffVisible = [...document.querySelectorAll('#hot-seat-handoff,.hot-seat-handoff-overlay')].some(element => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
      });
      if (handoffVisible) return fail('HOTSEAT_HANDOFF_VISIBLE', 'production');
      era.endTurn();
      report.endTurnCalls++;
      const moved = await waitForTurnOrSeatChange(era, civ, { turn: beforeWorld.turn, me: beforeCiv.me }, payload.turnTimeoutMs || 15000);
      if (!moved.ok) return fail(moved.reason, 'production', moved.detail);
      if (moved.world.turn > beforeWorld.turn) worldTurns += moved.world.turn - beforeWorld.turn;
      if (moved.world.turn < beforeWorld.turn) return fail('WORLD_TURN_MOVED_BACKWARD', 'production', { beforeWorld, after: moved.world });
      if (moved.state.me === ownerId) {
        const remaining = api.queue(entry.cityId);
        const currentUnits = api.rallyUnits();
        if (!Array.isArray(remaining) || !Array.isArray(currentUnits)) return fail('PRODUCTION_READBACK_UNAVAILABLE', 'production');
        const newUnits = currentUnits.filter(unit => !originalUnitIds.has(unit.id) && unit.queueReceiptId === entry.queueReceiptId && unit.typeId === candidate.id && unit.rally === firstLeader);
        if (!remaining.includes(candidate.id) && newUnits.length === 1) {
          completed = newUnits[0];
          break;
        }
        if (!remaining.includes(candidate.id) && newUnits.length !== 1) {
          return fail('COMPLETED_QUEUE_HAS_NO_UNAMBIGUOUS_NEW_RALLY_UNIT', 'production', { remaining, newUnits });
        }
      }
    }
    if (!completed) return fail('PRODUCTION_NOT_OBSERVED_WITHIN_BOUND', 'production', { worldTurns, maxWorldTurns, endTurnCalls: report.endTurnCalls });
    report.actualProducedUnitIds = [completed.id];
    if (completed.typeId !== candidate.id || completed.queueReceiptId !== entry.queueReceiptId || completed.rally !== firstLeader) {
      return fail('PRODUCED_UNIT_BINDING_EVIDENCE_MISSING_OR_MISMATCHED', 'production', { completed, expected: { typeId: candidate.id, queueReceiptId: entry.queueReceiptId, commanderId: firstLeader } });
    }
    report.producedUnitTypeReadbackAvailable = true;
    report.producedUnitBinding = { unitId: completed.id, typeId: completed.typeId, queueReceiptId: completed.queueReceiptId, commanderId: completed.rally };
    report.stages.push('actual-queue-completed-and-new-rally-unit-read-back');

    const afterSlotState = await slotState(payload.slotAfter);
    if (!afterSlotState.ok || afterSlotState.exists) return fail('POST_PRODUCTION_SLOT_COLLISION', 'save-after', afterSlotState);
    ownedSlots.add(payload.slotAfter);
    if (await api.quickSave(payload.slotAfter) !== true) return fail('POST_PRODUCTION_SAVE_FAILED', 'save-after');
    report.writes.push({ stage: 'after-production', slot: payload.slotAfter, actualHook: 'quickSave' });
    const savedAfter = await slotState(payload.slotAfter);
    if (!savedAfter.ok || !savedAfter.idbBodyExists) return fail('POST_PRODUCTION_SAVE_NOT_READ_BACK_FROM_IDB', 'save-after', savedAfter);
    await api.loadSlot(payload.slotAfter);
    report.reads.push({ stage: 'after-production', slot: payload.slotAfter, actualHook: 'loadSlot' });
    const loadedUnits = api.rallyUnits();
    const loadedQueue = api.queue(entry.cityId);
    const loadedCommanderSelection = api.selectedGeneral();
    const persistedUnits = Array.isArray(loadedUnits) ? loadedUnits.filter(unit => unit.id === completed.id && unit.typeId === candidate.id && unit.queueReceiptId === entry.queueReceiptId && unit.rally === firstLeader) : [];
    if (!Array.isArray(loadedQueue) || loadedQueue.includes(candidate.id) || persistedUnits.length !== 1) {
      return fail('POST_PRODUCTION_SAVE_LOAD_MISMATCH', 'load-after', { loadedQueue, persistedUnits });
    }
    report.postProduction = { unitId: completed.id, commanderId: firstLeader, selectedCommanderAfterLoad: loadedCommanderSelection,
      selectedCommanderStayedSecond: loadedCommanderSelection === secondLeader };
    report.stages.push('post-production-save-load-preserved-new-unit-and-commander');
    report.status = 'DIAGNOSTIC_BASELINE_COMPLETE';
    report.reason = null;
    return report;
  } catch (error) {
    return fail('PROBE_EXCEPTION', report.stage || 'run', String(error));
  } finally {
    if (selectionTouched && liveApi && liveCiv && Number.isSafeInteger(originalOwnerId)
      && typeof liveApi.selectGeneral === 'function' && originalSelection !== undefined) {
      try {
        if (liveCiv.state()?.me === originalOwnerId) {
          liveApi.selectGeneral(originalSelection);
          report.selectionRestoration = { attempted: true, restored: liveApi.selectedGeneral() === originalSelection };
        } else {
          report.selectionRestoration = { attempted: false, restored: false, reason: 'ACTIVE_OWNER_CHANGED' };
        }
      } catch (error) {
        report.selectionRestoration = { attempted: true, restored: false, reason: String(error) };
      }
    }
    report.cleanup = await cleanupOwnedSlots();
    if (report.status === 'DIAGNOSTIC_BASELINE_COMPLETE' && report.cleanup.status !== 'CLEANED_OWN_SLOTS') {
      report.status = 'BLOCK'; report.reason = 'OWN_PROBE_SAVE_CLEANUP_FAILED'; report.stage = 'cleanup';
    }
    if (report.status === 'DIAGNOSTIC_BASELINE_COMPLETE' && selectionTouched
      && report.selectionRestoration?.restored !== true) {
      report.status = 'BLOCK'; report.reason = 'ORIGINAL_COMMANDER_SELECTION_NOT_RESTORED'; report.stage = 'cleanup';
    }
  }
}

async function runExistingPage(existingPage, options = {}) {
  if (!existingPage || typeof existingPage.url !== 'function' || typeof existingPage.evaluate !== 'function') {
    return block('EXISTING_PLAYWRIGHT_PAGE_REQUIRED');
  }
  if (RUN_PAGES.has(existingPage)) return block('PAGE_PROBE_ALREADY_USED', 'one-shot');
  RUN_PAGES.add(existingPage);
  const hostPin = verifyPinnedHostIndex();
  if (!hostPin.ok) return block('PINNED_HOST_INDEX_MISMATCH_OR_UNAVAILABLE', 'host-index', hostPin);
  let rawUrl;
  try { rawUrl = existingPage.url(); }
  catch (error) { return block('PAGE_URL_UNAVAILABLE', 'profile', String(error)); }
  const profile = validateProfileUrl(rawUrl);
  if (!profile.ok) return block(profile.reason, 'profile', profile);
  const slotBefore = options.slotBefore || makeSlotId();
  const slotAfter = options.slotAfter || makeSlotId();
  if (!isProbeSlot(slotBefore) || !isProbeSlot(slotAfter) || slotBefore === slotAfter) {
    return block('UNSAFE_OR_NONUNIQUE_SLOT_NAMES', 'slot-preflight', { slotBefore, slotAfter });
  }
  try {
    const result = await existingPage.evaluate(pageProbe, {
      taskKey: KEY,
      slotBefore,
      slotAfter,
      maxWorldTurns: options.maxWorldTurns ?? 8,
      maxSeatAdvances: options.maxSeatAdvances ?? 20,
      turnTimeoutMs: options.turnTimeoutMs ?? 15000,
    });
    return { ...result, hostIndex: hostPin, profileUrl: profile.href, pageClosedByModule: false };
  } catch (error) {
    return block('PAGE_EVALUATION_FAILED', 'existing-page', String(error));
  }
}

function offlineTest() {
  const checks = [];
  const record = (name, pass, detail = null) => checks.push({ name, pass: !!pass, detail });
  const host = verifyPinnedHostIndex();
  record('byte-pinned host index exists and includes the frozen recruitment hook marker', host.ok, host);
  record('wrong host bytes fail the immutable hash guard', !verifyHostBytes(Buffer.from('wrong host')).ok);
  record('civTest=1 is required', validateProfileUrl('http://127.0.0.1/index.html?civTest=0').reason === 'CIVTEST_PROFILE_REQUIRED');
  record('one-shot slot names are constrained to the probe namespace', isProbeSlot(makeSlotId('0123456789abcdef01234567'))
    && !isProbeSlot('autosave') && !isProbeSlot('player-save'));
  record('distinct temporary slots are generated', makeSlotId('0123456789abcdef01234567') !== makeSlotId('1123456789abcdef01234567'));
  return { taskKey: KEY, verdict: checks.every(check => check.pass) ? 'OFFLINE_WRAPPER_PASS' : 'OFFLINE_WRAPPER_FAIL', checks,
    pageCreated: false, hostExecuted: false, userSaveRead: false, gameStateChanged: false };
}

if (require.main === module) {
  if (process.argv[2] === '--offline-test') {
    const result = offlineTest();
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    if (result.verdict !== 'OFFLINE_WRAPPER_PASS') process.exitCode = 1;
  } else {
    process.stderr.write('Usage: node queue-roundtrip-probe.cjs --offline-test\nIntegration: await runExistingPage(existingPage, options) on an already-open ?civTest=1 page.\n');
    process.exitCode = 2;
  }
}

module.exports = {
  KEY, HOST_INDEX_PATH, HOST_INDEX_SHA256, verifyHostBytes, verifyPinnedHostIndex,
  validateProfileUrl, makeSlotId, isProbeSlot, runExistingPage, pageProbe, offlineTest, ReceiptSnapshotGuard,
};

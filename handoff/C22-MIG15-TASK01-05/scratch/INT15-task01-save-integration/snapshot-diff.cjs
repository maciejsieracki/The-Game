'use strict';

const SAVE_PREFIX = 'thegame.save.';
const AUTOSAVE_IDS = /^(?:autosave|autosave-\d+)$/i;

function parseTime(value) {
  if (typeof value !== 'string' || value.trim() === '') return NaN;
  return Date.parse(value);
}

function snapshotProblem(snapshot, label) {
  if (!snapshot || typeof snapshot !== 'object') return `${label}:missing`;
  if (snapshot.complete !== true || snapshot.valuesRead !== false) return `${label}:not-complete-or-values-read`;
  if (typeof snapshot.origin !== 'string') return `${label}:origin-missing`;
  try { if (new URL(snapshot.origin).origin !== snapshot.origin) return `${label}:origin-not-canonical`; }
  catch { return `${label}:origin-invalid`; }
  if (typeof snapshot.profileId !== 'string' || snapshot.profileId.trim() === '') return `${label}:profile-missing`;
  if (!Number.isFinite(parseTime(snapshot.capturedAtUtc))) return `${label}:capture-time-invalid`;
  if (!snapshot.localStorage || snapshot.localStorage.status !== 'complete' || !Array.isArray(snapshot.localStorage.keys)) return `${label}:localStorage-incomplete`;
  if (snapshot.localStorage.keys.some(key => typeof key !== 'string')) return `${label}:localStorage-key-invalid`;
  if (!snapshot.indexedDB || !['complete', 'absent'].includes(snapshot.indexedDB.status)) return `${label}:indexedDB-incomplete`;
  if (snapshot.indexedDB.enumeratedDatabases !== true) return `${label}:database-enumeration-unproved`;
  if (!Array.isArray(snapshot.indexedDB.keys) || snapshot.indexedDB.keys.some(key => typeof key !== 'string')) return `${label}:indexedDB-key-invalid`;
  if (snapshot.indexedDB.status === 'absent') {
    if (snapshot.indexedDB.enumeratedDatabases !== true || snapshot.indexedDB.keys.length !== 0) return `${label}:absent-database-not-proved`;
  } else {
    if (snapshot.indexedDB.dbName !== 'thegame-saves' || snapshot.indexedDB.storeName !== 'kv' ||
        snapshot.indexedDB.transactionMode !== 'readonly' || snapshot.indexedDB.getAllKeysComplete !== true ||
        snapshot.indexedDB.upgradeSeen !== false) return `${label}:indexedDB-read-not-complete-readonly-or-upgrade-free`;
  }
  return null;
}

function slotIds(snapshot) {
  const slots = new Set();
  for (const key of [...snapshot.indexedDB.keys, ...snapshot.localStorage.keys]) {
    if (!key.startsWith(SAVE_PREFIX)) continue;
    const slot = key.slice(SAVE_PREFIX.length);
    if (slot && !slot.startsWith('_')) slots.add(slot);
  }
  return [...slots].sort();
}

function slotMatchesLabel(slotId, label) {
  const trimmed = label.trim();
  const slug = trimmed.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  if (!slug) return /^zapis-\d+-[0-9a-z]+$/i.test(slotId);
  const prefix = `${slug}-`;
  return slotId.startsWith(prefix) && /^[0-9a-z]+$/i.test(slotId.slice(prefix.length));
}

function reject(reason, details = {}) {
  return { status: 'REJECT', reason, ...details };
}

function compareSnapshots(before, after, uiAction) {
  const beforeProblem = snapshotProblem(before, 'before');
  if (beforeProblem) return reject('incomplete snapshot', { detail: beforeProblem });
  const afterProblem = snapshotProblem(after, 'after');
  if (afterProblem) return reject('incomplete snapshot', { detail: afterProblem });
  if (before.origin !== after.origin || before.profileId !== after.profileId) return reject('origin/profile changed');
  if (parseTime(after.capturedAtUtc) <= parseTime(before.capturedAtUtc)) return reject('snapshot order invalid');
  if (!uiAction || uiAction.kind !== 'manual-save-dialog' || uiAction.result !== 'ok') return reject('not a completed ordinary UI save');
  if (uiAction.origin !== before.origin || uiAction.profileId !== before.profileId) return reject('UI action origin/profile mismatch');
  if (typeof uiAction.slotId !== 'string' || uiAction.slotId.trim() === '' || uiAction.slotId.startsWith('_')) return reject('UI action slot id invalid');
  if (AUTOSAVE_IDS.test(uiAction.slotId) || uiAction.kind === 'autosave') return reject('autosave is not an ordinary UI save');
  if (typeof uiAction.label !== 'string' || uiAction.label.trim() === '') return reject('UI save label missing');
  if (uiAction.source !== 'save-dialog.commit->main.onSave') return reject('UI save source not bound');
  const started = parseTime(uiAction.startedAtUtc);
  const completed = parseTime(uiAction.completedAtUtc);
  if (!Number.isFinite(started) || !Number.isFinite(completed) || started <= parseTime(before.capturedAtUtc) ||
      completed < started || parseTime(after.capturedAtUtc) < completed) return reject('UI action time order invalid');
  const beforeSlots = slotIds(before);
  const afterSlots = slotIds(after);
  const beforeSet = new Set(beforeSlots);
  const afterSet = new Set(afterSlots);
  const added = afterSlots.filter(slot => !beforeSet.has(slot));
  const removed = beforeSlots.filter(slot => !afterSet.has(slot));
  if (added.some(slot => AUTOSAVE_IDS.test(slot))) return reject('new autosave slot');
  if (removed.length !== 0) return reject('slot replacement/removal detected', { added, removed });
  if (added.length === 0) return reject('no new slot');
  if (added.length !== 1) return reject('multiple new slots', { added });
  if (added[0] !== uiAction.slotId) return reject('new slot does not match UI action', { added, uiSlotId: uiAction.slotId });
  if (!slotMatchesLabel(uiAction.slotId, uiAction.label)) return reject('UI slot id not derived from label');
  return { status: 'PASS', newSlotId: added[0], label: uiAction.label.trim(), added, removed };
}

module.exports = { SAVE_PREFIX, AUTOSAVE_IDS, snapshotProblem, slotIds, slotMatchesLabel, compareSnapshots };

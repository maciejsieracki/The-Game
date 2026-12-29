'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { slotIds, slotMatchesLabel, compareSnapshots } = require('./snapshot-diff.cjs');

const pins = {
  'idb-storage.ts': '1bbdbe410b8d8649b336c9c1875c6dec0d4c8ea564122e27f6c862f1d9b92e3d',
  'save.ts': '5c8e4768d049546e5e45bbeffc2c795bfee84c51461cb02439b0a7ce06e21c2c',
  'main.ts': '7537571640b3d34a6bfb60663b6d67b38d6721dce36257b9762d1b8efc913fa7',
  'saveLoadDialog.ts': '1526cb061fcb5ec2252adc85163ac6dab38583f65f50be775027f4ebd7049564',
};
for (const [file, expected] of Object.entries(pins)) {
  const bytes = fs.readFileSync(path.join(__dirname, 'inputs', file));
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), expected, `${file} source pin`);
}
const idb = fs.readFileSync(path.join(__dirname, 'inputs', 'idb-storage.ts'), 'utf8');
const save = fs.readFileSync(path.join(__dirname, 'inputs', 'save.ts'), 'utf8');
const main = fs.readFileSync(path.join(__dirname, 'inputs', 'main.ts'), 'utf8');
const dialog = fs.readFileSync(path.join(__dirname, 'inputs', 'saveLoadDialog.ts'), 'utf8');
assert.match(idb, /db\.transaction\(STORE_NAME, 'readonly'\)/);
assert.match(idb, /store\.getAllKeys\(\)/);
assert.match(save, /SAVE_PREFIX = 'thegame\.save\.'/);
assert.match(save, /if \(slot\.startsWith\('_'\)\) continue/);
assert.match(save, /slots\.add\(slot\)/);
assert.match(main, /defaultLabel: currentSaveLabel\('manual'\)/);
assert.match(main, /onSave: async \(slotId, label\)/);
assert.match(main, /persistSaveToSlot\(slotId, label\)/);
assert.match(main, /if \(ok\)/);
assert.match(dialog, /saveBtn\.textContent = 'Zapisz'/);
assert.match(dialog, /slotId = uniqueSlotIdFromLabel\(label\)/);
assert.match(dialog, /await opts\.onSave\(slotId, label\)/);

const origin = 'http://127.0.0.1:4173';
const profileId = 'isolated-profile-01';
const beforeTime = '2026-12-28T17:00:00.000Z';
const startTime = '2026-12-28T17:00:05.000Z';
const completeTime = '2026-12-28T17:00:07.000Z';
const afterTime = '2026-12-28T17:00:10.000Z';
const baseKeys = ['thegame.save.existing', 'thegame.save._lastPlayed'];
function snapshot({ time = beforeTime, keys = baseKeys, complete = true, originValue = origin, profile = profileId, idbStatus = 'complete', localStatus = 'complete', valuesRead = false, enumerated = true } = {}) {
  return {
    schemaVersion: 1,
    origin: originValue,
    profileId: profile,
    capturedAtUtc: time,
    complete,
    valuesRead,
    indexedDB: {
      status: idbStatus,
      enumeratedDatabases: enumerated,
      dbName: idbStatus === 'complete' ? 'thegame-saves' : null,
      storeName: idbStatus === 'complete' ? 'kv' : null,
      transactionMode: idbStatus === 'complete' ? 'readonly' : null,
      getAllKeysComplete: idbStatus === 'complete',
      upgradeSeen: false,
      keys: idbStatus === 'complete' ? keys : [],
    },
    localStorage: { status: localStatus, keys },
  };
}
function action({ slotId = 'autumn-run-1', label = 'Autumn Run', kind = 'manual-save-dialog', result = 'ok', source = 'save-dialog.commit->main.onSave', originValue = origin, profile = profileId } = {}) {
  return { kind, result, source, origin: originValue, profileId: profile, slotId, label, startedAtUtc: startTime, completedAtUtc: completeTime };
}
function run({ afterKeys = [...baseKeys, 'thegame.save.autumn-run-1'], afterOptions = {}, uiOptions = {} } = {}) {
  return compareSnapshots(snapshot(), snapshot({ time: afterTime, keys: afterKeys, ...afterOptions }), action(uiOptions));
}

assert.deepEqual(slotIds(snapshot({ keys: ['thegame.save.dupe', 'thegame.save._lastPlayed', 'thegame.save.dupe', 'other.key'] })), ['dupe']);
assert.deepEqual(run(), { status: 'PASS', newSlotId: 'autumn-run-1', label: 'Autumn Run', added: ['autumn-run-1'], removed: [] }, 'one manual UI slot is bound to the callback slotId and label');
assert.equal(slotMatchesLabel('creme-brulee-a1', 'Crème Brulee'), true, 'Unicode label follows pinned slug rule');
assert.equal(slotMatchesLabel('other-label-a1', 'Autumn Run'), false, 'slot id from another label rejected');

assert.equal(run({ afterKeys: baseKeys }).reason, 'no new slot', 'zero new slots rejected');
assert.equal(run({ afterKeys: [...baseKeys, 'thegame.save.autumn-run-1', 'thegame.save.second'] }).reason, 'multiple new slots', 'two new slots rejected');
const replacement = run({ afterKeys: ['thegame.save.autumn-run-1'] });
assert.equal(replacement.reason, 'slot replacement/removal detected', 'replacement plus addition rejected');
assert.equal(run({ afterOptions: { complete: false } }).reason, 'incomplete snapshot', 'incomplete snapshot rejected');
assert.equal(run({ afterOptions: { idbStatus: 'error' } }).reason, 'incomplete snapshot', 'IDB read failure is not an empty complete snapshot');
assert.equal(run({ afterOptions: { enumerated: false } }).reason, 'incomplete snapshot', 'database enumeration failure rejected');
assert.equal(run({ afterOptions: { localStatus: 'denied' } }).reason, 'incomplete snapshot', 'localStorage denial is not an empty complete snapshot');
assert.equal(run({ afterOptions: { originValue: 'http://127.0.0.1:4174' } }).reason, 'origin/profile changed', 'origin substitution rejected');
assert.equal(run({ afterOptions: { profile: 'other-profile' } }).reason, 'origin/profile changed', 'profile substitution rejected');
assert.equal(run({ uiOptions: { slotId: 'different-id' } }).reason, 'new slot does not match UI action', 'new slot/action mismatch rejected');
assert.equal(run({ uiOptions: { label: 'Winter Run' } }).reason, 'UI slot id not derived from label', 'label must be bound to the generated slot id');
assert.equal(run({ uiOptions: { label: '   ' } }).reason, 'UI save label missing', 'empty UI label rejected');
assert.equal(run({ uiOptions: { source: 'autosave' } }).reason, 'UI save source not bound', 'unbound action source rejected');
assert.equal(run({ uiOptions: { slotId: 'autosave-2' } }).reason, 'autosave is not an ordinary UI save', 'rotating autosave rejected');
assert.equal(run({ uiOptions: { kind: 'autosave' } }).reason, 'not a completed ordinary UI save', 'autosave path rejected');
assert.equal(run({ uiOptions: { result: 'failed' } }).reason, 'not a completed ordinary UI save', 'failed UI save rejected');
assert.equal(run({ afterOptions: { valuesRead: true } }).reason, 'incomplete snapshot', 'snapshot containing values rejected');
assert.equal(run({ afterOptions: { time: beforeTime } }).reason, 'snapshot order invalid', 'non-forward snapshot time rejected');

const withAddedInternalOnly = run({ afterKeys: [...baseKeys, 'thegame.save._lastPlayed2'] });
assert.equal(withAddedInternalOnly.reason, 'no new slot', 'internal marker is excluded from slots');
const overwrittenExisting = run({ afterKeys: baseKeys, uiOptions: { slotId: 'existing', label: 'Existing' } });
assert.equal(overwrittenExisting.reason, 'no new slot', 'overwrite of an existing slot is not a new-slot proof');

const legacyBefore = snapshot({ idbStatus: 'absent', keys: ['thegame.save.existing'] });
const legacyAfter = snapshot({ idbStatus: 'absent', keys: ['thegame.save.existing', 'thegame.save.autumn-run-1'], time: afterTime });
assert.equal(compareSnapshots(legacyBefore, legacyAfter, action()).status, 'PASS', 'complete legacy-only inventory may prove one UI slot');
assert.equal(compareSnapshots(legacyBefore, snapshot({ idbStatus: 'absent', keys: ['thegame.save.existing', 'thegame.save.autumn-run-1'], time: afterTime, profile: 'wrong-profile' }), action()).reason,
  'origin/profile changed', 'legacy-only snapshots still require same profile');

process.stdout.write('SLOT_SNAPSHOT_DIFF_CONTRACT_OK positive=1 legacyOnly=PASS zero=reject multiple=reject replacement=reject incomplete=reject originProfile=reject autosave=reject uiLabelBinding=reject valuesRead=reject\n');

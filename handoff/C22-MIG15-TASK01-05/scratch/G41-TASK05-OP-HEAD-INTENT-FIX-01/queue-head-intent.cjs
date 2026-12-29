'use strict';

const KEY = 'C22/MIG15/TASK05/G41/OP/HEAD-INTENT-FIX/01';
const BASE = 'frozen The-Game gra/src tree cfbe3ae0; host bytes scratch/host-task14-cfbe3ae0-02';
const fail = message => { throw new Error(message); };
const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function exact(value, label) {
  if (!clean(value)) fail(`BLOCK: ${label} is missing`);
  return clean(value);
}

function queueIdentity(row) {
  if (!row || typeof row !== 'object') fail('BLOCK: queue row is missing');
  const identity = {
    queueId: exact(row.queueId, 'queueId'),
    index: Number(row.index),
    kind: exact(row.kind, 'queue kind'),
    templateId: exact(row.templateId, 'templateId'),
    templateName: exact(row.templateName, 'templateName'),
    followGeneral: row.followGeneral === true,
    rallyGeneralId: exact(row.rallyGeneralId, 'rallyGeneralId'),
  };
  if (!Number.isInteger(identity.index) || identity.index < 0) fail('BLOCK: queue index is invalid');
  if (identity.kind !== 'budynek') fail('BLOCK: expected a building queue row');
  return identity;
}

function validateSnapshot(snapshot, bound, phase) {
  if (!snapshot || !snapshot.city || !Array.isArray(snapshot.queue)) fail(`BLOCK: ${phase} public snapshot is incomplete`);
  if (exact(snapshot.city.id, `${phase} city id`) !== bound.cityId || exact(snapshot.city.name, `${phase} city name`) !== bound.cityName) {
    fail(`FAIL: ${phase} city identity changed`);
  }
  if (!Array.isArray(snapshot.templates)) fail(`BLOCK: ${phase} template catalogue missing`);
  const templates = snapshot.templates.filter(t => clean(t?.id) === bound.templateId && clean(t?.name) === bound.templateName);
  if (templates.length !== 1) fail(`FAIL: ${phase} exact building template is absent or ambiguous`);
  if (!snapshot.selectedLeader || exact(snapshot.selectedLeader.id, `${phase} selected leader id`) !== bound.leaderId) {
    fail(`FAIL: ${phase} selected leader differs from pre-production binding`);
  }
  const normalized = snapshot.queue.map(queueIdentity);
  if (normalized.some((r, i) => r.index !== i)) fail(`BLOCK: ${phase} queue indices are not contiguous`);
  return normalized;
}

function bindBefore(snapshot, expected) {
  if (!expected) fail('BLOCK: expected identity is missing');
  const cityId = exact(expected.cityId, 'expected city id');
  const cityName = exact(expected.cityName, 'expected city name');
  const templateId = exact(expected.templateId, 'expected template id');
  const templateName = exact(expected.templateName, 'expected template name');
  const leaderId = exact(expected.leaderId, 'expected leader id');
  if (!snapshot?.city || exact(snapshot.city.id, 'pre-production city id') !== cityId || exact(snapshot.city.name, 'pre-production city name') !== cityName) fail('BLOCK: expected city identity is not the active city');
  if (!Array.isArray(snapshot.templates) || snapshot.templates.filter(t => clean(t?.id) === templateId && clean(t?.name) === templateName).length !== 1) fail('BLOCK: exact building template id/name must resolve exactly once');
  if (!snapshot.selectedLeader || exact(snapshot.selectedLeader.id, 'pre-production selected leader id') !== leaderId) fail('BLOCK: selected leader differs from expected leader');
  if (!Array.isArray(snapshot.queue)) fail('BLOCK: pre-production queue is missing');
  const rows = snapshot.queue.map(queueIdentity);
  const target = rows.filter(r => r.queueId === exact(expected.queueId, 'expected queue id'));
  if (target.length !== 1) fail('BLOCK: exact queue identity is absent or ambiguous');
  const row = target[0];
  if (row.index !== 0 || row.templateId !== templateId || row.templateName !== templateName) fail('BLOCK: queue row does not match head position and exact template identity');
  if (expected.followGeneral !== true || clean(expected.rallyGeneralId) !== leaderId) fail('BLOCK: expected recruitment intent must target the bound leader');
  if (row.followGeneral !== true || row.rallyGeneralId !== leaderId) fail('FAIL: head queue intent differs from the expected followGeneral/rallyGeneralId before it is removed from comparison');
  return {
    cityId, cityName, templateId, templateName, queueId: row.queueId,
    beforeQueue: rows, leaderId, leaderName: exact(snapshot.selectedLeader.name, 'pre-production leader name'),
    followGeneral: true, rallyGeneralId: leaderId,
  };
}

function validateCompletion(before, afterProduction, afterReload, expectedSave) {
  const bound = before?.bound;
  if (!bound || before.taskKey !== KEY) fail('BLOCK: keyed pre-production binding is missing');
  const prodQueue = validateSnapshot(afterProduction, bound, 'afterProduction');
  const reloadQueue = validateSnapshot(afterReload, bound, 'afterReload');
  if (prodQueue.some(r => r.queueId === bound.queueId)) fail('FAIL: bound queue item remains after production');
  if (reloadQueue.some(r => r.queueId === bound.queueId)) fail('FAIL: bound queue item reappeared after readback');
  const expectedTail = bound.beforeQueue.slice(1).map((row, i) => ({ ...row, index: i }));
  if (!same(prodQueue, expectedTail)) fail('FAIL: afterProduction queue identity or saved recruitment intent changed');
  if (!same(reloadQueue, expectedTail)) fail('FAIL: afterReload queue identity or saved recruitment intent changed');
  for (const [phase, snapshot] of [['afterProduction', afterProduction], ['afterReload', afterReload]]) {
    const unit = snapshot.producedUnit;
    if (!unit || exact(unit.cityId, `${phase} produced-unit city`) !== bound.cityId || exact(unit.leaderId, `${phase} produced-unit leader`) !== bound.leaderId) {
      fail(`FAIL: ${phase} does not prove the produced unit belongs to the bound city and leader`);
    }
    if (exact(unit.templateId, `${phase} produced-unit template`) !== bound.templateId) fail(`FAIL: ${phase} produced unit template differs from bound template`);
  }
  if (!expectedSave || exact(afterReload.save?.slot, 'readback save slot') !== exact(expectedSave.slot, 'expected save slot') || exact(afterReload.save?.label, 'readback save label') !== exact(expectedSave.label, 'expected save label')) fail('FAIL: save readback identity differs');
  return { taskKey: KEY, verdict: 'OFFLINE_CONTRACT_PASS', bound, afterProduction: 'identity and intent match', afterReload: 'identity and intent match', qualification: 'synthetic contract only' };
}

function fixture() {
  const common = { city: { id: 'city-ravenna-17', name: 'Ravenna' }, templates: [{ id: 'granary-01', name: 'Granary' }, { id: 'library-02', name: 'Library' }], selectedLeader: { id: 'general-ada-7', name: 'General Ada' } };
  const before = { ...common, queue: [
    { queueId: 'q-101', index: 0, kind: 'budynek', templateId: 'library-02', templateName: 'Library', followGeneral: true, rallyGeneralId: 'general-ada-7' },
    { queueId: 'q-102', index: 1, kind: 'budynek', templateId: 'granary-01', templateName: 'Granary', followGeneral: true, rallyGeneralId: 'general-ada-7' },
  ] };
  const bound = bindBefore(before, { cityId: 'city-ravenna-17', cityName: 'Ravenna', templateId: 'library-02', templateName: 'Library', queueId: 'q-101', leaderId: 'general-ada-7', followGeneral: true, rallyGeneralId: 'general-ada-7' });
  const after = { ...common, queue: [{ ...before.queue[1], index: 0 }], producedUnit: { cityId: 'city-ravenna-17', templateId: 'library-02', leaderId: 'general-ada-7' }, save: { slot: 'save-42', label: 'g40-proof' } };
  return { before: { taskKey: KEY, bound }, after, expectedSave: { slot: 'save-42', label: 'g40-proof' } };
}

function rejects(fn, pattern) { try { fn(); return false; } catch (e) { return pattern.test(e.message); } }
function offlineTest() {
  const x = fixture();
  const pass = validateCompletion(x.before, x.after, x.after, x.expectedSave);
  const badTemplate = { ...x.after, templates: [{ id: 'other-id', name: 'Library' }] };
  const wrongCity = { ...x.after, city: { id: 'city-florence-18', name: 'Ravenna' } };
  const wrongLeader = { ...x.after, producedUnit: { ...x.after.producedUnit, leaderId: 'general-boudica-8' } };
  const lostIntent = { ...x.after, queue: [] };
  const wrongQueueId = { ...x.after, queue: [{ ...x.after.queue[0], queueId: 'q-recreated' }] };
  const notReadBack = { ...x.after, save: { slot: 'other', label: 'other' } };
  const changedIntentAfterProduction = { ...x.after, queue: [{ ...x.after.queue[0], followGeneral: false }] };
  const changedRallyAfterReload = { ...x.after, queue: [{ ...x.after.queue[0], rallyGeneralId: 'general-boudica-8' }] };
  const wrongHeadFollow = { ...fixture().after, queue: [{ ...fixture().before.bound.beforeQueue[0], followGeneral: false }] };
  const wrongHeadRally = { ...fixture().after, queue: [{ ...fixture().before.bound.beforeQueue[0], rallyGeneralId: 'general-boudica-8' }] };
  const checks = [
    rejects(() => bindBefore({ ...fixture().after, queue: [{ queueId:'q-x', index:0, kind:'budynek', templateId:'other-id', templateName:'Library', followGeneral:true, rallyGeneralId:'general-ada-7' }] }, { cityId:'city-ravenna-17',cityName:'Ravenna',templateId:'library-02',templateName:'Library',queueId:'q-x',leaderId:'general-ada-7',followGeneral:true,rallyGeneralId:'general-ada-7' }), /queue row does not match/),
    rejects(() => validateCompletion(x.before, wrongCity, x.after, x.expectedSave), /city identity changed/),
    rejects(() => validateCompletion(x.before, badTemplate, x.after, x.expectedSave), /template is absent/),
    rejects(() => validateCompletion(x.before, wrongLeader, x.after, x.expectedSave), /produced unit belongs/),
    rejects(() => validateCompletion(x.before, lostIntent, x.after, x.expectedSave), /queue identity or saved recruitment intent changed/),
    rejects(() => validateCompletion(x.before, wrongQueueId, x.after, x.expectedSave), /queue identity or saved recruitment intent changed/),
    rejects(() => validateCompletion(x.before, x.after, notReadBack, x.expectedSave), /save readback identity differs/),
    rejects(() => validateCompletion(x.before, changedIntentAfterProduction, x.after, x.expectedSave), /queue identity or saved recruitment intent changed/),
    rejects(() => validateCompletion(x.before, x.after, changedRallyAfterReload, x.expectedSave), /queue identity or saved recruitment intent changed/),
    rejects(() => bindBefore(wrongHeadFollow, { cityId:'city-ravenna-17',cityName:'Ravenna',templateId:'library-02',templateName:'Library',queueId:'q-101',leaderId:'general-ada-7',followGeneral:true,rallyGeneralId:'general-ada-7' }), /head queue intent differs/),
    rejects(() => bindBefore(wrongHeadRally, { cityId:'city-ravenna-17',cityName:'Ravenna',templateId:'library-02',templateName:'Library',queueId:'q-101',leaderId:'general-ada-7',followGeneral:true,rallyGeneralId:'general-ada-7' }), /head queue intent differs/),
  ];
  if (checks.some(ok => !ok)) fail('offline negative contract failed');
  return { taskKey: KEY, verdict: 'OFFLINE_PASS', checks: ['city id/name', 'building template id/name', 'queue id and position', 'persisted followGeneral/rallyGeneralId', 'actual produced-unit leader and city', 'exact queue tail through reload', 'save slot readback'], negativesRejected: checks.length, browserUsed: false, acceptedSynthetic: pass.verdict };
}

if (require.main === module) {
  try {
    if (process.argv[2] === '--offline-test') process.stdout.write(JSON.stringify(offlineTest(), null, 2) + '\n');
    else if (process.argv[2] === '--verify' && process.argv[3]) {
      const fs = require('node:fs');
      const inputPath = require('node:path').resolve(process.argv[3]);
      const record = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
      const bound = bindBefore(record.beforeSnapshot, record.expected);
      const result = validateCompletion({ taskKey: KEY, bound }, record.afterProduction, record.afterReload, record.expectedSave);
      process.stdout.write(JSON.stringify({ ...result, verdict: 'PUBLIC_EVIDENCE_CONTRACT_PASS', sourceFile: inputPath, limitation: 'validates supplied structured snapshots; does not establish how or where they were captured' }, null, 2) + '\n');
    } else fail('Usage: node queue-intent-identity.cjs --offline-test | --verify <structured-snapshots.json>');
  } catch (error) { process.stderr.write(error.message + '\n'); process.exitCode = 1; }
}
module.exports = { KEY, BASE, bindBefore, validateSnapshot, validateCompletion, fixture, offlineTest };

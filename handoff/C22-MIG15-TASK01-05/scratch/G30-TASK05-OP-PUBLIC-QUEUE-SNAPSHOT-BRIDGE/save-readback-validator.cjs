'use strict';

// Offline validator for a host-captured, public-only A-B-A save/readback trace.
// It never opens a browser or reads product/private files.
const fs = require('node:fs');
const crypto = require('node:crypto');

const TASK_KEY = 'C22/MIG15/TASK05/G30/OP/PUBLIC-SAVE-READBACK/01';
const labels = ['A-before-save', 'B-negative-lost-general', 'A-after-load'];
const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const fail = message => { throw new Error(message); };

function sortedById(items) {
  if (!Array.isArray(items)) fail('BLOCK: expected a public-state array');
  return items.map(x => ({ ...x })).sort((a, b) => String(a.id).localeCompare(String(b.id)));
}
function projection(s) {
  if (!s || typeof s !== 'object') fail('BLOCK: missing public state');
  if (s.turn === undefined || s.activeCityId === undefined || s.selectedGeneralId === undefined) fail('BLOCK: public turn/city/general selection field missing');
  const generals = sortedById(s.generals).map(g => ({ id: g.id }));
  const units = sortedById(s.units).map(u => ({ id: u.id, cityId: u.cityId ?? null, rally: u.rally ?? null, march: u.march ?? null }));
  const queues = sortedById(s.queues).map(q => ({
    id: q.id,
    cityId: q.cityId,
    unitTypeId: q.unitTypeId,
    quantity: q.quantity,
    progress: q.progress ?? null,
    followGeneral: q.followGeneral === true,
    rallyGeneralId: q.rallyGeneralId ?? null,
  }));
  for (const q of queues) if (q.cityId === undefined || q.unitTypeId === undefined || q.quantity === undefined) fail('BLOCK: incomplete public queue tuple');
  return { turn: s.turn, activeCityId: s.activeCityId, selectedGeneralId: s.selectedGeneralId, generals, units, queues };
}
function compare(trace) {
  if (!trace || trace.taskKey !== TASK_KEY) fail('BLOCK: taskKey mismatch');
  if (trace.captureMode !== 'public-readonly') fail('BLOCK: captureMode must be public-readonly');
  const build = trace.sourceBuild;
  if (!build || typeof build.name !== 'string' || !Number.isInteger(build.bytes) || !/^[a-f0-9]{64}$/i.test(build.sha256 || '')) fail('BLOCK: missing pinned sourceBuild provenance');
  const slot = trace.saveSlot;
  if (!slot || typeof slot.id !== 'string' || !/^[a-f0-9]{64}$/i.test(slot.sha256 || '')) fail('BLOCK: missing production save-slot id or byte hash');
  if (!Array.isArray(trace.sequence) || trace.sequence.length !== labels.length) fail('BLOCK: expected exactly three ordered public snapshots');
  trace.sequence.forEach((item, i) => { if (!item || item.label !== labels[i]) fail(`BLOCK: sequence[${i}] must be ${labels[i]}`); });
  const states = trace.sequence.map(item => projection(item.state));
  const a = states[0], b = states[1], after = states[2];
  if (new Set(a.queues.map(q => q.cityId)).size < 2) fail('BLOCK: A must expose pending queues for at least two cities to test city switching');
  const beforeCanonical = JSON.stringify(a), afterCanonical = JSON.stringify(after), negativeCanonical = JSON.stringify(b);
  if (!a.generals.length) fail('FAIL: A baseline has no public general');
  const generalId = trace.lostGeneralId;
  if (generalId === undefined || !a.generals.some(g => g.id === generalId)) fail('FAIL: lostGeneralId is not present in baseline A');
  const assignedBefore = a.units.some(u => u.rally === generalId && u.march === generalId) || a.queues.some(q => q.followGeneral && q.rallyGeneralId === generalId);
  if (!assignedBefore) fail('FAIL: baseline A has no public production intent targeting lostGeneralId');
  if (b.generals.some(g => g.id === generalId)) fail('FAIL: negative B still contains the general; lost-general negative was not established');
  const intentSurvivesB = b.units.some(u => u.rally === generalId && u.march === generalId) || b.queues.some(q => q.followGeneral && q.rallyGeneralId === generalId);
  if (intentSurvivesB) fail('FAIL: negative B still exposes intent to the removed general; expected lost-general state');
  if (beforeCanonical === negativeCanonical) fail('FAIL: B negative is not distinct from baseline A');
  if (beforeCanonical !== afterCanonical) fail('FAIL: production load A-after differs from pre-save A');
  if (!after.generals.some(g => g.id === generalId)) fail('FAIL: loaded A-after did not restore the general');
  return {
    taskKey: TASK_KEY,
    status: 'PASS',
    mode: 'offline-validation-of-public-observation',
    assertions: [
      { id: 'public-A-baseline-includes-general-and-intent', status: 'PASS' },
      { id: 'B-negative-lost-general-established', status: 'PASS' },
      { id: 'production-load-restores-A-exactly', status: 'PASS', sha256: hash(afterCanonical) },
      { id: 'city-queue-and-active-city-readback-compared', status: 'PASS' },
    ],
    evidence: { saveSlotId: slot.id, saveSlotSha256: slot.sha256, lostGeneralId: generalId, sequence: labels, canonicalStateSha256: hash(afterCanonical) },
    limitation: 'This validates supplied public snapshots only; it does not prove that the snapshots came from a live production UI/save/load run.',
  };
}
function selfTest() {
  const general = 'PUB-G-1';
  const base = {
    turn: 8, activeCityId: 'PUB-C-A', selectedGeneralId: general,
    generals: [{ id: general }],
    units: [{ id: 'PUB-U-1', cityId: 'PUB-C-A', rally: general, march: general }],
    queues: [
      { id: 'PUB-Q-A', cityId: 'PUB-C-A', unitTypeId: 'PUB-T-1', quantity: 1, progress: 0, followGeneral: false, rallyGeneralId: null },
      { id: 'PUB-Q-B', cityId: 'PUB-C-B', unitTypeId: 'PUB-T-2', quantity: 1, progress: 0, followGeneral: false, rallyGeneralId: null },
    ],
  };
  const b = { ...base, generals: [], units: [{ ...base.units[0], rally: null, march: null }] };
  const trace = {
    taskKey: TASK_KEY, captureMode: 'public-readonly',
    sourceBuild: { name: 'synthetic-self-test', bytes: 1, sha256: 'a'.repeat(64) },
    saveSlot: { id: 'SYNTHETIC-SLOT', sha256: 'b'.repeat(64) }, lostGeneralId: general,
    sequence: labels.map((label, i) => ({ label, state: i === 1 ? b : base })),
  };
  const good = compare(trace);
  if (good.status !== 'PASS') fail('self-test positive case failed');
  const negativeFailure = (() => { try { compare({ ...trace, sequence: trace.sequence.map((x, i) => i === 1 ? { ...x, state: base } : x) }); return false; } catch (e) { return /negative B still contains the general/.test(e.message); } })();
  if (!negativeFailure) fail('self-test did not reject missing lost-general negative');
  const loadFailure = (() => { try { compare({ ...trace, sequence: trace.sequence.map((x, i) => i === 2 ? { ...x, state: b } : x) }); return false; } catch (e) { return /A-after differs/.test(e.message); } })();
  if (!loadFailure) fail('self-test did not reject failed roundtrip');
  return { taskKey: TASK_KEY, status: 'SELF_TEST_PASS', checks: ['valid A-B-A public trace accepted', 'missing lost-general negative rejected', 'non-restored load state rejected'], productRuntimeUsed: false };
}

try {
  const arg = process.argv[2];
  let result;
  if (arg === '--self-test') result = selfTest();
  else if (arg === '--compare' && process.argv[3]) result = compare(JSON.parse(fs.readFileSync(process.argv[3], 'utf8')));
  else fail('Usage: node runner.cjs --self-test | --compare <public-trace.json>');
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = error.message.startsWith('BLOCK:') ? 3 : 1;
}

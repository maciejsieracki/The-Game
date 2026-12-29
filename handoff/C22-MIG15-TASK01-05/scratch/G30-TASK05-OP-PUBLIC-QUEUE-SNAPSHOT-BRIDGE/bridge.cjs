'use strict';

// Joins a public A-B-A queue/leader report to a prepared input for the
// existing save/readback validator. This adapter does not invoke that validator.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const BRIDGE_KEY = 'C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-SNAPSHOT-BRIDGE/01';
const PUBLIC_KEY = 'C22/MIG15/TASK05/G30/OP/PUBLIC-QUEUE-GENERAL-PROBE/DEFENSE-01';
const VALIDATOR_KEY = 'C22/MIG15/TASK05/G30/OP/PUBLIC-SAVE-READBACK/01';
const BASE = __dirname;
const pins = [
  { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
  { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
  { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
  { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
];
const sourcePins = [
  { name: 'public-probe.cjs', bytes: 17483, sha256: '5cf0e1bdad986812f85aaae f10c4ecc99606fffd55514defc1082b4fc3fa487d'.replaceAll(' ', '') },
  { name: 'save-readback-validator.cjs', bytes: 7446, sha256: '2e79b5dc70d611dda55435e14dfadc7a99647607c8b91d526eb2c80515d0aa54' },
];
const digest = value => crypto.createHash('sha256').update(value).digest('hex');
const fail = message => { throw new Error(message); };

function verifySourceCopies() {
  return sourcePins.map(pin => {
    const file = path.join(BASE, pin.name);
    if (!fs.existsSync(file)) fail(`BLOCK: bridge source copy missing: ${pin.name}`);
    const bytes = fs.statSync(file).size, sha256 = digest(fs.readFileSync(file));
    if (bytes !== pin.bytes || sha256 !== pin.sha256) fail(`BLOCK: bridge source copy pin mismatch: ${pin.name}`);
    return { name: pin.name, bytes, sha256 };
  });
}
function verifyBuild() {
  const buildDir = path.resolve(BASE, '..', 'host-task14-cfbe3ae0-02');
  return pins.map(pin => {
    const file = path.join(buildDir, pin.name);
    if (!fs.existsSync(file)) fail(`BLOCK: frozen build file missing: ${pin.name}`);
    const bytes = fs.statSync(file).size, sha256 = digest(fs.readFileSync(file));
    if (bytes !== pin.bytes || sha256 !== pin.sha256) fail(`BLOCK: frozen build pin mismatch: ${pin.name}`);
    return { name: pin.name, bytes, sha256 };
  });
}
function panelIdentity(record, label) {
  const panel = record && record.observed;
  if (!panel || !Array.isArray(panel.panelHeadings) || !Array.isArray(panel.queueRows) || !Array.isArray(panel.generals)) fail(`BLOCK: public ${label} observed panel fields missing`);
  if (typeof record.city !== 'string' || !record.city || typeof record.leader !== 'string' || !record.leader) fail(`BLOCK: public ${label} identity fields missing`);
  if (!panel.queueRows.length || panel.queueRows.some((row, i) => row.position !== i + 1 || typeof row.visibleId !== 'string' || !row.visibleId)) fail(`BLOCK: public ${label} queue identity/order missing`);
  const selected = panel.generals.filter(item => item && item.selected === true);
  if (selected.length !== 1) fail(`BLOCK: public ${label} must expose one selected general`);
  if (typeof selected[0].visibleId !== 'string' || !selected[0].visibleId) fail(`BLOCK: public ${label} selected-general visible label missing`);
  if (typeof selected[0].publicDomId !== 'string' || !selected[0].publicDomId) fail(`BLOCK: public ${label} data-gen field missing`);
  if (selected[0].visibleId !== record.leader) fail(`BLOCK: public ${label} selected leader disagrees with validated record`);
  if (typeof record.city !== 'string' || panel.panelHeadings.filter(x => x === record.city).length !== 1) fail(`BLOCK: public ${label} active-city heading mismatch`);
  const observedQueue = panel.queueRows.map(row => row.visibleId);
  if (!Array.isArray(record.queue) || JSON.stringify(observedQueue) !== JSON.stringify(record.queue)) fail(`BLOCK: public ${label} queue differs from validated record`);
  return {
    city: record.city,
    queue: record.queue,
    leader: selected[0].visibleId,
    generalDomId: selected[0].publicDomId,
    queueRows: panel.queueRows.map(row => ({ position: row.position, visibleId: row.visibleId })),
  };
}
function publicSequence(report) {
  if (!report || report.taskKey !== PUBLIC_KEY) fail('BLOCK: public probe task key mismatch');
  if (report.status !== 'PASS') fail(`BLOCK: public probe status is ${String(report.status || 'missing')}`);
  if (!Array.isArray(report.buildFiles) || report.buildFiles.length !== pins.length) fail('BLOCK: public probe result lacks the four verified build pins');
  for (const pin of pins) {
    const got = report.buildFiles.find(item => item && item.name === pin.name);
    if (!got || got.bytes !== pin.bytes || got.sha256 !== pin.sha256) fail(`BLOCK: public probe result build pin mismatch: ${pin.name}`);
  }
  const entry = Array.isArray(report.assertions) && report.assertions.find(item => item && item.id === 'expected-active-city-and-visible-queue-leader-identities');
  if (!entry || entry.status !== 'PASS' || !entry.firstA || !entry.cityB || !entry.secondA) fail('BLOCK: public A-B-A snapshots missing or not passed');
  const firstA = panelIdentity(entry.firstA, 'first A');
  const cityB = panelIdentity(entry.cityB, 'city B');
  const secondA = panelIdentity(entry.secondA, 'second A');
  if (firstA.city !== secondA.city || JSON.stringify(firstA.queue) !== JSON.stringify(secondA.queue) || firstA.generalDomId !== secondA.generalDomId) fail('FAIL: public A-B-A first/second A differ');
  if (firstA.city === cityB.city || JSON.stringify(firstA.queue) === JSON.stringify(cityB.queue)) fail('BLOCK: public city B is not distinguishable from city A');
  return { firstA, cityB, secondA };
}
function validateValidatorInput(trace, publicSnapshots, publicFileHash, validatorFileHash) {
  if (!trace || trace.taskKey !== VALIDATOR_KEY) fail('BLOCK: save/readback validator task key mismatch');
  if (trace.captureMode !== 'public-readonly') fail('BLOCK: validator input captureMode missing or incompatible');
  if (!trace.sourceBuild || !trace.saveSlot || !Array.isArray(trace.sequence) || trace.sequence.length !== 3) fail('BLOCK: existing validator input is missing sourceBuild, saveSlot, or A-B-A sequence');
  if (trace.sequence[0]?.label !== 'A-before-save' || trace.sequence[2]?.label !== 'A-after-load') fail('BLOCK: existing validator input lacks before-save/after-load A states');
  const generalId = trace.lostGeneralId;
  if (generalId === undefined || generalId === null || String(generalId).trim() === '') fail('BLOCK: existing validator input lostGeneralId missing');
  const selectedA1 = publicSnapshots.firstA.generalDomId;
  const selectedA2 = publicSnapshots.secondA.generalDomId;
  if (String(selectedA1) !== String(generalId) || String(selectedA2) !== String(generalId)) fail(`FAIL: public A-B-A leader ${selectedA1}/${selectedA2} does not match validator lostGeneralId ${generalId}`);
  const s0 = trace.sequence[0].state, s2 = trace.sequence[2].state;
  if (!s0 || !s2 || String(s0.selectedGeneralId) !== String(generalId) || String(s2.selectedGeneralId) !== String(generalId)) fail('FAIL: validator A states do not retain the public selected general');
  return {
    ...trace,
    publicQueueSnapshotBridge: {
      bridgeKey: BRIDGE_KEY,
      publicProbeTaskKey: PUBLIC_KEY,
      publicProbeResultSha256: publicFileHash,
      validatorInputSha256: validatorFileHash,
      cityA: publicSnapshots.firstA,
      cityB: publicSnapshots.cityB,
      cityAAfterSwitchBack: publicSnapshots.secondA,
      generalAgreement: 'public A, public A-after-switch, validator A-before-save, and validator A-after-load agree',
    },
  };
}
function panel(city, leaderLabel, leaderDomId, queueLabels) {
  return {
    city, queue: queueLabels, leader: leaderLabel,
    observed: {
      panelHeadings: [city],
      queueRows: queueLabels.map((visibleId, i) => ({ position: i + 1, visibleId })),
      generals: [{ visibleId: leaderLabel, publicDomId: leaderDomId, selected: true }],
    },
  };
}
function syntheticInputs() {
  const general = 'PUB-G-A';
  const stateA = {
    turn: 8, activeCityId: 'PUB-C-A', selectedGeneralId: general,
    generals: [{ id: general }], units: [{ id: 'PUB-U-A', cityId: 'PUB-C-A', rally: general, march: general }],
    queues: [
      { id: 'PUB-Q-A', cityId: 'PUB-C-A', unitTypeId: 'PUB-T-A', quantity: 1, followGeneral: false, rallyGeneralId: null },
      { id: 'PUB-Q-B', cityId: 'PUB-C-B', unitTypeId: 'PUB-T-B', quantity: 1, followGeneral: false, rallyGeneralId: null },
    ],
  };
  const stateB = { ...stateA, generals: [], units: [{ ...stateA.units[0], rally: null, march: null }] };
  const report = {
    taskKey: PUBLIC_KEY, status: 'PASS', buildFiles: pins,
    assertions: [{ id: 'expected-active-city-and-visible-queue-leader-identities', status: 'PASS',
      firstA: panel('City Alpha', 'General Alpha', general, ['Unit A']),
      cityB: panel('City Beta', 'General Beta', 'PUB-G-B', ['Unit B']),
      secondA: panel('City Alpha', 'General Alpha', general, ['Unit A']),
    }],
  };
  const trace = {
    taskKey: VALIDATOR_KEY, captureMode: 'public-readonly',
    sourceBuild: { name: 'synthetic', bytes: 1, sha256: 'a'.repeat(64) },
    saveSlot: { id: 'synthetic-slot', sha256: 'b'.repeat(64) }, lostGeneralId: general,
    sequence: [
      { label: 'A-before-save', state: stateA },
      { label: 'B-negative-lost-general', state: stateB },
      { label: 'A-after-load', state: stateA },
    ],
  };
  return { report, trace };
}
function selfTest() {
  const { report, trace } = syntheticInputs();
  const snapshots = publicSequence(report);
  const joined = validateValidatorInput(trace, snapshots, 'c'.repeat(64), 'd'.repeat(64));
  if (!joined.publicQueueSnapshotBridge) fail('self-test positive bridge output missing sidecar');
  const missingField = (() => {
    const bad = structuredClone(report);
    delete bad.assertions[0].firstA.observed.generals[0].publicDomId;
    try { publicSequence(bad); return false; } catch (error) { return /data-gen field missing/.test(error.message); }
  })();
  if (!missingField) fail('self-test did not reject missing public general field');
  const mismatchedGeneral = (() => {
    try { validateValidatorInput({ ...trace, lostGeneralId: 'PUB-G-WRONG' }, snapshots, 'c'.repeat(64)); return false; }
    catch (error) { return /does not match validator lostGeneralId/.test(error.message); }
  })();
  if (!mismatchedGeneral) fail('self-test did not reject mismatched general');
  return { taskKey: BRIDGE_KEY, status: 'SELF_TEST_PASS', checks: ['valid public A-B-A joined to existing validator input', 'missing public general field rejected', 'mismatched general rejected'], existingValidatorInvoked: false };
}
function contractCheck() {
  const copies = verifySourceCopies();
  const buildFiles = verifyBuild();
  return { taskKey: BRIDGE_KEY, status: 'CONTRACT_PASS', sourceCopies: copies, buildFiles };
}
function readJson(file) { return JSON.parse(fs.readFileSync(file, 'utf8')); }
function writeJoined(publicFile, traceFile, outFile) {
  const report = readJson(publicFile), trace = readJson(traceFile);
  const snapshots = publicSequence(report);
  const joined = validateValidatorInput(trace, snapshots, digest(fs.readFileSync(publicFile)), digest(fs.readFileSync(traceFile)));
  const destination = path.resolve(BASE, outFile);
  if (!destination.startsWith(BASE + path.sep)) fail('BLOCK: output must stay inside the new bridge directory');
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, JSON.stringify(joined, null, 2) + '\n', { flag: 'wx' });
  return { taskKey: BRIDGE_KEY, status: 'BRIDGE_PASS', output: destination, outputBytes: fs.statSync(destination).size, outputSha256: digest(fs.readFileSync(destination)), existingValidatorInvoked: false };
}

try {
  const mode = process.argv[2];
  if (mode === '--self-test') process.stdout.write(JSON.stringify(selfTest(), null, 2) + '\n');
  else if (mode === '--contract-check') process.stdout.write(JSON.stringify(contractCheck(), null, 2) + '\n');
  else if (mode === '--combine' && process.argv.length === 6) process.stdout.write(JSON.stringify(writeJoined(process.argv[3], process.argv[4], process.argv[5]), null, 2) + '\n');
  else fail('Usage: node bridge.cjs --contract-check | --self-test | --combine <public-result.json> <validator-input.json> <runs/output.json>');
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = error.message.startsWith('BLOCK:') ? 3 : 1;
}

'use strict';

const EXPECTED = Object.freeze({
  scenarioId: '8089',
  taskKey: 'C22/MIG15/TASK02/G32/OP/FIXTURE-HOST/01',
  mode: 'host-isolated-fixture',
  status: 'PASS_HOST_ISOLATED_FIXTURE',
  fixtureId: 'g32-fixture-host-isolated-01',
  fixtureText: 'isolated fixture',
  productOrigin: false,
});

function validateScenario8089(input) {
  const errors = [];
  const missing = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { status: 'BLOCK', scenarioId: EXPECTED.scenarioId, missing: ['report object'], contradictions: [], errors: ['expected report object'] };
  }
  const required = ['taskKey', 'mode', 'status', 'browserLaunched', 'productPageTouched', 'productStateChanged', 'hostFlock', 'hostChrome', 'fixture', 'shutdown', 'profileRemoved', 'startedUtc', 'endedUtc'];
  for (const key of required) if (input[key] === undefined || input[key] === null) missing.push(key);
  const contradictions = [];
  if (input.taskKey !== undefined && input.taskKey !== EXPECTED.taskKey) contradictions.push(`taskKey must equal ${EXPECTED.taskKey}`);
  if (input.mode !== undefined && input.mode !== EXPECTED.mode) contradictions.push(`mode must equal ${EXPECTED.mode}`);
  if (input.status === EXPECTED.status) {
    if (input.browserLaunched !== true) contradictions.push('PASS requires browserLaunched=true');
    if (input.productPageTouched !== false || input.productStateChanged !== false) contradictions.push('PASS requires product page untouched and product state unchanged');
    if (!input.hostFlock || input.hostFlock.attestation !== 'wsl-flock:/workspace/scratch/c22-heavy.lock') contradictions.push('PASS requires expected host flock attestation');
    if (!input.hostChrome || !Array.isArray(input.hostChrome.commandLine)) contradictions.push('PASS requires observed host Chrome command line');
    if (input.hostChrome && (input.hostChrome.headless !== true || input.hostChrome.muteAudio !== true || input.hostChrome.remoteDebuggingPort === 9222)) contradictions.push('PASS has invalid Chrome runtime flags or port');
    const f = input.fixture;
    if (!f) contradictions.push('PASS requires observed fixture DOM');
    else {
      if (f.id !== EXPECTED.fixtureId) contradictions.push(`fixture id must equal ${EXPECTED.fixtureId}`);
      if (f.text !== EXPECTED.fixtureText) contradictions.push(`fixture text must equal ${EXPECTED.fixtureText}`);
      if (f.status !== 'PASS_ISOLATED_DOM') contradictions.push('fixture status must equal PASS_ISOLATED_DOM');
      if (f.productOrigin !== EXPECTED.productOrigin) contradictions.push('fixture must be marked productOrigin=false');
      if (f.url !== 'about:blank') contradictions.push('fixture URL must remain about:blank');
    }
    if (!input.shutdown || input.shutdown.browserClose !== true || input.shutdown.childExited !== true) contradictions.push('PASS requires browser close and child exit evidence');
    if (input.profileRemoved !== true) contradictions.push('PASS requires temporary profile removal');
  } else if (String(input.status || '').startsWith('PASS')) {
    contradictions.push(`unrecognized PASS status ${input.status}`);
  }
  if (input.startedUtc && input.endedUtc && Date.parse(input.endedUtc) < Date.parse(input.startedUtc)) contradictions.push('endedUtc precedes startedUtc');
  if (input.status !== EXPECTED.status) errors.push(`result status is ${String(input.status || 'missing')}, expected ${EXPECTED.status}`);
  return { status: missing.length === 0 && contradictions.length === 0 && errors.length === 0 ? 'PASS' : 'BLOCK', scenarioId: EXPECTED.scenarioId, missing, contradictions, errors };
}

module.exports = { EXPECTED, validateScenario8089 };

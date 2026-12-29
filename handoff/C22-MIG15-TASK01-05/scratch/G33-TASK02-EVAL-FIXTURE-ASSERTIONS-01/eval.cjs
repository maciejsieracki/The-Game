'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validateScenario8089, EXPECTED } = require('../G33-TASK02-OP-FIXTURE-ASSERTIONS-01/fixture-assertions.cjs');

const base = {
  taskKey: EXPECTED.taskKey, mode: EXPECTED.mode, status: EXPECTED.status,
  browserLaunched: true, productPageTouched: false, productStateChanged: false,
  hostFlock: { attestation: 'wsl-flock:/workspace/scratch/c22-heavy.lock' },
  hostChrome: { commandLine: ['chrome.exe', '--headless=new', '--mute-audio', '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=43217'], headless: true, muteAudio: true, remoteDebuggingPort: 43217 },
  fixture: { id: EXPECTED.fixtureId, text: EXPECTED.fixtureText, status: 'PASS_ISOLATED_DOM', productOrigin: false, url: 'about:blank' },
  shutdown: { browserClose: true, childExited: true }, profileRemoved: true,
  startedUtc: '2026-12-28T00:00:00.000Z', endedUtc: '2026-12-28T00:00:01.000Z',
};

const valid = validateScenario8089(base);
assert.equal(valid.status, 'PASS');

const impossibleCommandEvidence = structuredClone(base);
impossibleCommandEvidence.hostChrome.commandLine = [];
impossibleCommandEvidence.hostChrome.remoteDebuggingPort = 'unmeasured';
impossibleCommandEvidence.startedUtc = 'not-a-time';
impossibleCommandEvidence.endedUtc = 'also-not-a-time';
const acceptedImpossible = validateScenario8089(impossibleCommandEvidence);
assert.equal(acceptedImpossible.status, 'PASS');

const invalidTime = structuredClone(base);
invalidTime.startedUtc = 'not-a-time';
const acceptedInvalidTime = validateScenario8089(invalidTime);
assert.equal(acceptedInvalidTime.status, 'PASS');

const launcherReportShape = structuredClone(base);
launcherReportShape.fixture = { id: EXPECTED.fixtureId, url: 'about:blank', status: 'PASS_ISOLATED_DOM', productOrigin: false };
assert.equal(validateScenario8089(launcherReportShape).status, 'BLOCK');

const negative = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'host-8166-b', 'report.json'), 'utf8'));
const negativeResult = validateScenario8089(negative);
assert.equal(negativeResult.status, 'BLOCK');
const forgedPass = { ...negative, status: EXPECTED.status };
const forgedResult = validateScenario8089(forgedPass);
assert.equal(forgedResult.status, 'BLOCK');
assert.ok(forgedResult.contradictions.length > 0);

process.stdout.write('PASS evaluator reproduction: valid synthetic accepted; malformed timestamps and empty/unmeasured Chrome evidence also accepted; 8089 launcher-shaped fixture report rejected; 8166 BLOCK and forged PASS both rejected\n');

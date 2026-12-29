'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { validateScenario8089, EXPECTED } = require('./fixture-assertions.cjs');
const base = {
  taskKey: EXPECTED.taskKey, mode: EXPECTED.mode, status: EXPECTED.status,
  browserLaunched: true, productPageTouched: false, productStateChanged: false,
  hostFlock: { attestation: 'wsl-flock:/workspace/scratch/c22-heavy.lock' },
  hostChrome: { commandLine: ['chrome.exe', '--headless=new', '--mute-audio', '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=43217'], headless: true, muteAudio: true, remoteDebuggingPort: 43217 },
  fixture: { id: EXPECTED.fixtureId, text: EXPECTED.fixtureText, status: 'PASS_ISOLATED_DOM', productOrigin: false, url: 'about:blank' },
  shutdown: { browserClose: true, childExited: true }, profileRemoved: true,
  startedUtc: '2026-12-28T00:00:00.000Z', endedUtc: '2026-12-28T00:00:01.000Z',
};
assert.equal(validateScenario8089(base).status, 'PASS');
const absent = structuredClone(base); delete absent.fixture;
assert.equal(validateScenario8089(absent).status, 'BLOCK');
assert.ok(validateScenario8089(absent).missing.includes('fixture'));
const contradictory = structuredClone(base); contradictory.fixture.text = 'wrong';
assert.equal(validateScenario8089(contradictory).status, 'BLOCK');
const falsePass = structuredClone(base); falsePass.fixture = null; falsePass.status = 'PASS_HOST_ISOLATED_FIXTURE';
assert.equal(validateScenario8089(falsePass).status, 'BLOCK');
const knownNegative = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'host-8166-b', 'report.json'), 'utf8'));
assert.equal(validateScenario8089(knownNegative).status, 'BLOCK');
assert.ok(validateScenario8089(knownNegative).errors.some(e => e.includes('BLOCK')));
const forged8166 = { ...knownNegative, status: EXPECTED.status };
assert.equal(validateScenario8089(forged8166).status, 'BLOCK');
assert.ok(validateScenario8089(forged8166).contradictions.length > 0);
process.stdout.write('PASS: 6 offline fixture assertion cases (valid, missing, contradictory, false PASS, 8166 BLOCK, forged 8166 PASS)\n');

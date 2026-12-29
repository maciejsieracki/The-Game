'use strict';

const assert = require('node:assert/strict');
const { FIXTURE_ID, FIXTURE_TEXT, REQUIRED_MEASUREMENTS, TASK_KEY, capturePublicUi, validateArtifact } = require('./producer.cjs');

const utc = '2026-12-28T22:40:00.000Z';
function validInput() {
  const measurements = Object.fromEntries(REQUIRED_MEASUREMENTS.map(name => [name, {
    selector: `[data-measure="${name}"]`, text: `observed ${name}`, url: 'http://127.0.0.1:4173/', observedUtc: utc, source: 'chrome-public-ui',
  }]));
  return {
    taskKey: TASK_KEY, scenarioId: '43', startedUtc: utc, endedUtc: utc,
    fixture: { id: FIXTURE_ID, text: FIXTURE_TEXT, url: 'http://127.0.0.1:4173/', observedUtc: utc, source: 'chrome-public-ui' },
    chrome: { version: 'Chrome test metadata', commandLine: ['chrome', '--headless=new', '--mute-audio', '--remote-debugging-address=127.0.0.1'], remoteDebuggingPort: 43217, loopback: '127.0.0.1', headless: true, muteAudio: true },
    measurements,
  };
}

assert.equal(validateArtifact(validInput()).status, 'PASS_CAPTURE');
const noFixtureText = validInput(); delete noFixtureText.fixture.text;
assert.equal(validateArtifact(noFixtureText).status, 'BLOCK');
assert.ok(validateArtifact(noFixtureText).missing.includes('fixture.text'));
const emptyMeasurement = validInput(); emptyMeasurement.measurements.cession.text = '';
assert.equal(validateArtifact(emptyMeasurement).status, 'BLOCK');
assert.ok(validateArtifact(emptyMeasurement).missing.includes('measurements.cession.text'));
const missingRead = validInput(); delete missingRead.measurements.read;
assert.equal(validateArtifact(missingRead).status, 'BLOCK');
assert.ok(validateArtifact(missingRead).missing.includes('measurements.read'));
const badUtc = validInput(); badUtc.startedUtc = 'yesterday';
assert.equal(validateArtifact(badUtc).status, 'BLOCK');
const invalidChrome = validInput(); invalidChrome.chrome.remoteDebuggingPort = 9222;
assert.equal(validateArtifact(invalidChrome).status, 'BLOCK');

const page = {
  url: () => 'http://127.0.0.1:4173/',
  locator: selector => ({
    count: async () => 1,
    innerText: async () => selector.includes('data-fixture-id') ? FIXTURE_TEXT : `visible ${selector}`,
  }),
};
const chrome = validInput().chrome;
capturePublicUi({ page, chrome, measurementSelectors: Object.fromEntries(REQUIRED_MEASUREMENTS.map(x => [x, `[data-measure="${x}"]`])), now: () => utc })
  .then(report => {
    assert.equal(report.status, 'PASS_CAPTURE');
    assert.equal(report.fixture.text, FIXTURE_TEXT);
    process.stdout.write('PASS offline capture checks: complete artifact accepted; missing fixture text, cession measurement, read measurement, invalid UTC, and forbidden port blocked; mocked page capture retains fixture.text\n');
  })
  .catch(error => { process.stderr.write(`${error.stack || error}\n`); process.exitCode = 1; });

'use strict';

const fs = require('node:fs');

const TASK_KEY = 'C22/MIG15/TASK02/G34/OP/ACCEPTANCE-CAPTURE/01';
const SCENARIO_ID = '43';
const REQUIRED_MEASUREMENTS = Object.freeze(['gold', 'cession', 'trade', 'read']);
const FIXTURE_ID = 'g32-fixture-host-isolated-01';
const FIXTURE_TEXT = 'isolated fixture';

function validUtc(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value)) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === value;
}

function block(reason, missing = []) {
  return { taskKey: TASK_KEY, scenarioId: SCENARIO_ID, status: 'BLOCK', reason, missing };
}

function validateArtifact(input) {
  const missing = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) return block('artifact must be an object', ['artifact']);
  for (const key of ['taskKey', 'scenarioId', 'startedUtc', 'endedUtc', 'fixture', 'chrome', 'measurements']) {
    if (input[key] === undefined || input[key] === null) missing.push(key);
  }
  if (input.taskKey !== TASK_KEY) missing.push('taskKey:expected');
  if (input.scenarioId !== SCENARIO_ID) missing.push('scenarioId:expected');
  for (const key of ['startedUtc', 'endedUtc']) if (!validUtc(input[key])) missing.push(`${key}:valid-utc`);
  if (validUtc(input.startedUtc) && validUtc(input.endedUtc) && Date.parse(input.endedUtc) < Date.parse(input.startedUtc)) missing.push('endedUtc:not-before-startedUtc');

  const f = input.fixture;
  if (!f || typeof f !== 'object') missing.push('fixture:object');
  else {
    if (f.id !== FIXTURE_ID) missing.push('fixture.id');
    if (typeof f.text !== 'string' || f.text !== FIXTURE_TEXT) missing.push('fixture.text');
    if (typeof f.url !== 'string' || !/^https?:\/\//i.test(f.url)) missing.push('fixture.url:public-ui');
    if (!validUtc(f.observedUtc)) missing.push('fixture.observedUtc:valid-utc');
    if (f.source !== 'chrome-public-ui') missing.push('fixture.source');
  }

  const c = input.chrome;
  if (!c || typeof c !== 'object') missing.push('chrome:object');
  else {
    if (typeof c.version !== 'string' || !c.version.trim()) missing.push('chrome.version');
    if (!Array.isArray(c.commandLine) || c.commandLine.length < 2) missing.push('chrome.commandLine');
    if (!Number.isInteger(c.remoteDebuggingPort) || c.remoteDebuggingPort < 1 || c.remoteDebuggingPort > 65535 || c.remoteDebuggingPort === 9222) missing.push('chrome.remoteDebuggingPort');
    if (c.loopback !== '127.0.0.1' || c.headless !== true || c.muteAudio !== true) missing.push('chrome.runtime-flags');
  }

  const m = input.measurements;
  if (!m || typeof m !== 'object') missing.push('measurements:object');
  else for (const name of REQUIRED_MEASUREMENTS) {
    const item = m[name];
    if (!item || typeof item !== 'object') { missing.push(`measurements.${name}`); continue; }
    if (typeof item.selector !== 'string' || !item.selector.trim()) missing.push(`measurements.${name}.selector`);
    if (typeof item.text !== 'string' || !item.text.trim()) missing.push(`measurements.${name}.text`);
    if (typeof item.url !== 'string' || !/^https?:\/\//i.test(item.url)) missing.push(`measurements.${name}.url:public-ui`);
    if (item.source !== 'chrome-public-ui') missing.push(`measurements.${name}.source`);
    if (!validUtc(item.observedUtc)) missing.push(`measurements.${name}.observedUtc:valid-utc`);
  }
  return missing.length ? block('required fixture, UTC, Chrome, or public-UI measurement is absent or invalid', missing) : { taskKey: TASK_KEY, scenarioId: SCENARIO_ID, status: 'PASS_CAPTURE', missing: [] };
}

async function observe(page, selector, now = () => new Date().toISOString()) {
  if (!page || typeof page.locator !== 'function') throw new Error('BLOCK: public UI page is unavailable');
  const locator = page.locator(selector);
  if (await locator.count() !== 1) throw new Error(`BLOCK: selector must resolve to one public UI element: ${selector}`);
  const text = await locator.innerText();
  const url = page.url();
  return { selector, text, url, observedUtc: now(), source: 'chrome-public-ui' };
}

async function capturePublicUi({ page, chrome, measurementSelectors, now = () => new Date().toISOString() }) {
  const startedUtc = now();
  const fixtureObs = await observe(page, `main[data-fixture-id="${FIXTURE_ID}"]`, now);
  const fixture = { id: FIXTURE_ID, text: fixtureObs.text, url: fixtureObs.url, observedUtc: fixtureObs.observedUtc, source: fixtureObs.source };
  const measurements = {};
  for (const name of REQUIRED_MEASUREMENTS) {
    const selector = measurementSelectors && measurementSelectors[name];
    if (!selector) continue;
    measurements[name] = await observe(page, selector, now);
  }
  const artifact = { taskKey: TASK_KEY, scenarioId: SCENARIO_ID, startedUtc, endedUtc: now(), fixture, chrome, measurements };
  const verdict = validateArtifact(artifact);
  artifact.status = verdict.status;
  artifact.validation = verdict;
  return artifact;
}

function writeArtifact(artifact, outputPath) {
  const verdict = validateArtifact(artifact);
  const output = { ...artifact, status: verdict.status, validation: verdict };
  fs.writeFileSync(outputPath, `${JSON.stringify(output, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
  return verdict;
}

module.exports = { FIXTURE_ID, FIXTURE_TEXT, REQUIRED_MEASUREMENTS, TASK_KEY, capturePublicUi, observe, validUtc, validateArtifact, writeArtifact };

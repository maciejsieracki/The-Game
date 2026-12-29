'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { inspectInventory, SOURCE_SHA256, DOM_INVENTORY_EXPRESSION, PORT, BIND } = require('./observer-8072.cjs');
const source = fs.readFileSync(path.join(__dirname, 'G30-host-ui-14.source.cjs'), 'utf8');
assert.match(source, /data-sp-open/);
assert.match(DOM_INVENTORY_EXPRESSION, /querySelectorAll\('\[data-sp-open\]'\)/);
assert.match(DOM_INVENTORY_EXPRESSION, /Produkcja:/);
assert.ok(DOM_INVENTORY_EXPRESSION.indexOf('querySelectorAll') < DOM_INVENTORY_EXPRESSION.indexOf('visible:'), 'all markers must be collected before visibility is recorded');
const cases = [
  ['single expected city', { expectedCity: 'Roma', markers: [{ marker: 'city-1', city: 'Roma', visible: true, actionable: true }] }, 'ALLOW'],
  ['duplicate marker blocked', { expectedCity: 'Roma', markers: [{ marker: 'city-1', city: 'Roma', visible: true, actionable: true }, { marker: 'city-2', city: 'Roma', visible: true, actionable: true }] }, 'BLOCK'],
  ['wrong city blocked', { expectedCity: 'Roma', markers: [{ marker: 'city-1', city: 'Ateny', visible: true, actionable: true }] }, 'BLOCK'],
  ['missing marker blocked', { expectedCity: 'Roma', markers: [] }, 'BLOCK'],
  ['hidden marker inventoried and blocked', { expectedCity: 'Roma', markers: [{ marker: 'city-1', city: 'Roma', visible: false, actionable: true }] }, 'BLOCK']
];
const tests = cases.map(([name, payload, expected]) => {
  const result = inspectInventory(payload);
  assert.equal(result.verdict, expected, name);
  assert.equal(result.markers.length, payload.markers.length, `${name}: preserve inventory`);
  return { name, expected, actual: result.verdict, reason: result.reason, markerCount: result.markerCount };
});
process.stdout.write(JSON.stringify({ verdict: 'PASS_OFFLINE_LOGIC_ONLY', endpoint: `${BIND}:${PORT}`, endpointConnect: 'BLOCKED_BY_SANDBOX_EACCES', sourceSha256: SOURCE_SHA256, realClicks: 0, chromeStarted: false, tests }, null, 2) + '\n');

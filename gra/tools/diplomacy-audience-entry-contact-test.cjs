'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const esbuild = require('esbuild');

const sourcePath = path.resolve(__dirname, '../src/game/diplomacy-audience-entry.ts');
const mainSource = fs.readFileSync(path.resolve(__dirname, '../src/main.ts'), 'utf8');
const compiled = esbuild.transformSync(fs.readFileSync(sourcePath, 'utf8'), {
  loader: 'ts',
  format: 'cjs',
  target: 'node18',
}).code;
const helperModule = { exports: {} };
new Function('module', 'exports', compiled)(helperModule, helperModule.exports);
const { diplomacyAudienceHasDiscoveredOwner } = helperModule.exports;

test('audience entry requires the owner to have been discovered', () => {
  const discovered = new Set([2]);
  assert.equal(diplomacyAudienceHasDiscoveredOwner(2, discovered), true);
  assert.equal(diplomacyAudienceHasDiscoveredOwner(3, discovered), false);
  assert.deepEqual([...discovered], [2], 'the guard must not discover or contact an owner');
});

test('main entry guard runs before opening or mutating audience state', () => {
  const start = mainSource.indexOf('function openDiplomacyAudience(');
  const end = mainSource.indexOf('\n    function ', start + 1);
  assert.notEqual(start, -1, 'openDiplomacyAudience exists');
  assert.notEqual(end, -1, 'openDiplomacyAudience has a following function');
  const entry = mainSource.slice(start, end);
  const guard = entry.indexOf('if (!diplomacyAudienceHasDiscoveredOwner(ownerId, getDiplomaticContacts()))');
  const firstModalSideEffect = entry.indexOf('if (isDiploPairSummaryOpen())');
  assert.ok(guard >= 0 && firstModalSideEffect > guard, 'guard precedes modal and audience state changes');
  assert.match(entry.slice(guard, firstModalSideEffect), /return;/, 'unknown owner exits before modal opening');
  assert.doesNotMatch(entry.slice(guard, firstModalSideEffect), /diplomaticContactEstablishedSet\(\)\.add/,
    'entry guard does not establish contact');
});

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const root = process.cwd();
const opDir = 'scratch/G37-TASK03-OP-TWO-HUMAN-BOOT-01';
const buildPath = 'scratch/host-task14-cfbe3ae0-02/index.html';
const script = fs.readFileSync(`${opDir}/two-human-boot.cjs`, 'utf8');
const html = fs.readFileSync(buildPath, 'utf8');
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

test('built-game bytes match the G37 input pin', () => {
  assert.equal(fs.statSync(buildPath).size, 21656369);
  assert.equal(sha(buildPath), '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26');
});

test('G37 runner bytes match the assigned SHA-256', () => {
  assert.equal(sha(`${opDir}/two-human-boot.cjs`), '2c906182e83b7a05618849cc35dab76dcaa17ce6bc9486b746eccb91ffc14b2b');
});

test('wizard, two-human, handoff, and offer composer selectors exist in pinned build', () => {
  for (const selector of ['.civ-newgame', '.seat2-toggle-btn', '.epoch-navhint', '.hot-seat-handoff-overlay', '.hsh-from', '.hsh-to', '.hsh-btn', '.civ-ihd-overlay', '.ihd-new-type', '.ihd-new-submit']) {
    assert.ok(html.includes(selector.slice(1)), `missing built selector/class ${selector}`);
  }
  assert.ok(html.includes('Dodaj drugiego gracza (hot-seat)'));
  assert.ok(html.includes('Fotel 2 (hot-seat)'));

});

test('runner active-seat probes do not match any active-seat selector in pinned build', () => {
  const probes = ['[data-active-player]', '.active-player-name', '#active-player-name', '.civ-hud-player-name'];
  for (const selector of probes) {
    assert.match(script, new RegExp(selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    assert.equal(html.includes(selector), false, `unexpected selector match ${selector}`);
  }
});

test('CDP runner can choose an arbitrary first game tab when multiple game tabs are open', () => {
  assert.match(script, /const page = pages\.find\(candidate => \/\\\/gra\\\//);
  assert.doesNotMatch(script, /filter\(candidate => \/\\\/gra\\\//);
  assert.doesNotMatch(script, /pages\.filter\([\s\S]{0,200}\/\\\/gra\\\//);
});

test('the second-seat switch has an explicit rejection guard, but tests do not exercise a failed click state', () => {
  assert.match(script, /await toggle\.click\(\);\s*if \(!\(await toggle\.getAttribute\('class'\)\)\.includes\('on'\)\) throw new Error\('REJECTED:/);
  const tests = fs.readFileSync(`${opDir}/two-human-boot.test.cjs`, 'utf8');
  assert.match(tests, /rejects duplicate or incomplete human seats/);
  assert.doesNotMatch(tests, /toggle|switch|hot-seat control/);
});

test('serialized evaluate callbacks only use their own page context and local declarations', () => {
  const chunks = [...script.matchAll(/page\.evaluate\(\(\) => \{([\s\S]*?)\n\s*\}\)/g)];
  assert.equal(chunks.length, 2);
  for (const [, body] of chunks) {
    assert.doesNotMatch(body, /\b(firstCiv|secondCiv|config|page|toggle)\b/);
  }
});





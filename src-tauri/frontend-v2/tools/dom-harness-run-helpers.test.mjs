// Tests for run.mjs helpers: approved text divergences (dom-harness/approved-text.mjs) and the pin label
// (dom-harness/pin-label.mjs). Run: node --test tools/dom-harness-run-helpers.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { approvedTextPairs, isApprovedText, loadApprovedTextPairs } from './dom-harness/approved-text.mjs';
import { pinLabelOf } from './dom-harness/pin-label.mjs';

const REGISTRY = fileURLToPath(new URL('./i18n-web-divergence.json', import.meta.url));
const entries = JSON.parse(readFileSync(REGISTRY, 'utf8')).entries;

// Canonical form in run.mjs: JSON.stringify for string values and for DOM node text (ser).
const jsonForm = (s) => 'JSON:' + JSON.stringify(s);
const htmlForm = (s) => 'HTML:<p>' + JSON.stringify(s) + '</p>';

test('approvedTextPairs takes only pl entries with a different webValue and value', () => {
  const pairs = approvedTextPairs([
    { key: 'a', lang: 'pl', webValue: 'X', value: 'Y' },
    { key: 'b', lang: 'pl', webValue: 'Z', value: 'Z' },
    { key: 'c', lang: 'en', webValue: 'X', value: 'Y' },
    { key: 'd', lang: 'pl', webValue: 'X' },
  ]);
  assert.deepEqual(pairs, [{ web: 'X', v2: 'Y' }]);
});

test('D5 registry: every pl entry with a divergence yields a pair', () => {
  const pairs = loadApprovedTextPairs(REGISTRY);
  const expected = entries.filter((e) => e.lang === 'pl' && e.webValue !== e.value).length;
  assert.ok(expected > 0);
  assert.equal(pairs.length, expected);
});

test('isApprovedText approves the exact divergence from the registry', () => {
  const pairs = [{ web: 'unknown error', v2: 'no value' }];
  assert.equal(isApprovedText(jsonForm('unknown error'), jsonForm('no value'), pairs), true);
});

test('isApprovedText does NOT approve another difference in the same string', () => {
  const pairs = [{ web: 'unknown error', v2: 'no value' }];
  // The divergence is present, but next to it there is a second, unapproved difference.
  assert.equal(isApprovedText(jsonForm('unknown error, 3 slots'), jsonForm('no value, 2 slots'), pairs), false);
  // A difference outside the place of the divergence is not approved either.
  assert.equal(isApprovedText(jsonForm('unknown error!'), jsonForm('no value?'), pairs), false);
});

test('isApprovedText returns false without a matching pair', () => {
  assert.equal(isApprovedText(jsonForm('A'), jsonForm('B'), [{ web: 'X', v2: 'Y' }]), false);
});

test('double quotes in approved registry entries are approved in both branches (JSON and HTML)', () => {
  const pairs = loadApprovedTextPairs(REGISTRY);
  for (const key of ['bmhd-p-praca-ulepszenia-reczny', 'edpl-grupy-wg-building-group']) {
    const e = entries.find((x) => x.key === key);
    assert.ok(e, `brak wpisu ${key}`);
    assert.ok(e.webValue.includes('"') || e.value.includes('"'), `${key} has no double quote`);
    assert.equal(isApprovedText(jsonForm(e.webValue), jsonForm(e.value), pairs), true, `${key} JSON`);
    assert.equal(isApprovedText(htmlForm(e.webValue), htmlForm(e.value), pairs), true, `${key} HTML`);
  }
});

test('pinLabelOf: --pin-label wygrywa, inaczej nazwa katalogu pinu', () => {
  assert.equal(pinLabelOf({ pinLabel: '07d2fbd72', pinDir: '/x/y/pin-a' }), '07d2fbd72');
  assert.equal(pinLabelOf({ pinLabel: '  ', pinDir: '/x/y/07d2fbd72' }), '07d2fbd72');
  assert.equal(pinLabelOf({ pinDir: '/x/y/edb8fb56/' }), 'edb8fb56');
  assert.equal(pinLabelOf({ pinDir: '/' }), 'pin');
});

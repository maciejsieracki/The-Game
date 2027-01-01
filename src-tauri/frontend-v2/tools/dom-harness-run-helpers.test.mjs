// Testy pomocników run.mjs: zatwierdzone odstępstwa tekstu (dom-harness/approved-text.mjs) i etykieta pinu
// (dom-harness/pin-label.mjs). Run: node --test tools/dom-harness-run-helpers.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { approvedTextPairs, isApprovedText, loadApprovedTextPairs } from './dom-harness/approved-text.mjs';
import { pinLabelOf } from './dom-harness/pin-label.mjs';

const REGISTRY = fileURLToPath(new URL('./i18n-web-divergence.json', import.meta.url));
const entries = JSON.parse(readFileSync(REGISTRY, 'utf8')).entries;

// Kanoniczna postać run.mjs: JSON.stringify dla wartości string i dla tekstu węzła DOM (ser).
const jsonForm = (s) => 'JSON:' + JSON.stringify(s);
const htmlForm = (s) => 'HTML:<p>' + JSON.stringify(s) + '</p>';

test('approvedTextPairs bierze tylko pl z różnym webValue i value', () => {
  const pairs = approvedTextPairs([
    { key: 'a', lang: 'pl', webValue: 'X', value: 'Y' },
    { key: 'b', lang: 'pl', webValue: 'Z', value: 'Z' },
    { key: 'c', lang: 'en', webValue: 'X', value: 'Y' },
    { key: 'd', lang: 'pl', webValue: 'X' },
  ]);
  assert.deepEqual(pairs, [{ web: 'X', v2: 'Y' }]);
});

test('rejestr D5: 156 wpisów pl z odstępstwem, każdy daje parę', () => {
  const pairs = loadApprovedTextPairs(REGISTRY);
  const expected = entries.filter((e) => e.lang === 'pl' && e.webValue !== e.value).length;
  assert.equal(pairs.length, expected);
  assert.equal(pairs.length, 156);
});

test('isApprovedText zwalnia dokładne odstępstwo z rejestru', () => {
  const pairs = [{ web: 'nieznany błąd', v2: 'brak wartości' }];
  assert.equal(isApprovedText(jsonForm('nieznany błąd'), jsonForm('brak wartości'), pairs), true);
});

test('isApprovedText NIE zwalnia innej różnicy w tym samym stringu', () => {
  const pairs = [{ web: 'nieznany błąd', v2: 'brak wartości' }];
  // Odstępstwo jest, ale obok niego jest druga, niezatwierdzona różnica.
  assert.equal(isApprovedText(jsonForm('nieznany błąd, 3 sloty'), jsonForm('brak wartości, 2 sloty'), pairs), false);
  // Różnica poza miejscem odstępstwa też nie jest zwolniona.
  assert.equal(isApprovedText(jsonForm('nieznany błąd!'), jsonForm('brak wartości?'), pairs), false);
});

test('isApprovedText bez pasującej pary zwraca fałsz', () => {
  assert.equal(isApprovedText(jsonForm('A'), jsonForm('B'), [{ web: 'X', v2: 'Y' }]), false);
});

test('cudzysłów w zatwierdzonych wpisach rejestru zwalnia w obu gałęziach (JSON i HTML)', () => {
  const pairs = loadApprovedTextPairs(REGISTRY);
  for (const key of ['bmhd-p-praca-ulepszenia-reczny', 'edpl-grupy-wg-building-group']) {
    const e = entries.find((x) => x.key === key);
    assert.ok(e, `brak wpisu ${key}`);
    assert.ok(e.webValue.includes('"') || e.value.includes('"'), `${key} nie ma cudzysłowu`);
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

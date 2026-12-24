// i18n-engine-values.test.mjs — completeness of the translation keys for engine texts shown in the new-game wizard
// (R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224, round 3, criteria P2–P3 and K4).
// The values come from tools/i18n-engine-values.json (measured on the Rust catalog dump and the engine data
// files). Every fixed value must have its EN key in locales/en/data.ftl, keys must not collide, and the PL
// locale must not define these keys (PL shows the engine text unchanged, K2). Values with `{parametr}` are NOT
// translated here: they are the K3 list for D3/D6 (`matrix_reason_szablon_k3`).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { dataText } from '../src/ui/dataText.ts';
import {
  civReligionKey, matrixParamKey, matrixReasonKey, matrixStatusKey, menuDescKey,
} from '../src/ui/engineTextKeys.ts';

const LOCALES = fileURLToPath(new URL('../../../locales/', import.meta.url));
const values = JSON.parse(readFileSync(new URL('./i18n-engine-values.json', import.meta.url), 'utf8'));
const enKeys = new Set([...readFileSync(`${LOCALES}en/data.ftl`, 'utf8').matchAll(/^([a-zA-Z][a-zA-Z0-9_-]*) =/gm)].map((m) => m[1]));
const plKeys = new Set(readdirSync(`${LOCALES}pl`).filter((f) => f.endsWith('.ftl'))
  .flatMap((f) => [...readFileSync(`${LOCALES}pl/${f}`, 'utf8').matchAll(/^([a-zA-Z][a-zA-Z0-9_-]*) =/gm)].map((m) => m[1])));

const pairs = [
  ...values.matrix_param.map((e) => [matrixParamKey(e.parameterId), e.pl, 'matrix_param']),
  ...values.matrix_status.map((v) => [matrixStatusKey(v), v, 'matrix_status']),
  ...values.matrix_reason_fixed.map((v) => [matrixReasonKey(v), v, 'matrix_reason_fixed']),
  ...values.menu_desc.map((v) => [menuDescKey(v), v, 'menu_desc']),
  ...values.civ_religion.map((v) => [civReligionKey(v), v, 'civ_religion']),
];

test('każda stała wartość silnika ma klucz EN (K2/P3)', () => {
  const missing = pairs.filter(([key]) => !enKeys.has(key)).map(([key, pl, group]) => `${group}: ${key} (${pl})`);
  assert.deepEqual(missing, [], 'brak kluczy w locales/en/data.ftl');
});

test('klucze są unikalne (żadna kolizja między grupami)', () => {
  const keys = pairs.map(([key]) => key);
  assert.equal(new Set(keys).size, keys.length, 'kolizja klucza');
});

test('liczność wartości zgodna z pomiarem (93 + 8 + 12 + 9 + 15)', () => {
  assert.equal(values.matrix_param.length, 93);
  assert.equal(values.matrix_status.length, 8);
  assert.equal(values.matrix_reason_fixed.length, 12);
  assert.equal(values.menu_desc.length, 9);
  assert.equal(values.civ_religion.length, 15);
  assert.equal(values.matrix_reason_szablon_k3.length, 2);
});

test('PL nie definiuje tych kluczy (PL pokazuje tekst silnika bez zmian, K2)', () => {
  const leaked = pairs.filter(([key]) => plKeys.has(key)).map(([key]) => key);
  assert.deepEqual(leaked, []);
});

test('szablony z {parametr} są poza zakresem tłumaczenia stałego (lista K3)', () => {
  for (const tpl of values.matrix_reason_szablon_k3) {
    assert.ok(tpl.includes('{parametr}'), tpl);
    assert.ok(!values.matrix_reason_fixed.includes(tpl), tpl);
  }
});

test('K4: wartość bez klucza pokazuje tekst z danych, nie pusty napis', () => {
  const noKey = () => undefined;
  assert.equal(dataText(noKey, matrixStatusKey('NIEZNANY STATUS'), 'NIEZNANY STATUS'), 'NIEZNANY STATUS');
  assert.equal(dataText(noKey, matrixParamKey('nieznany_parametr'), 'Nieznany · parametr'), 'Nieznany · parametr');
});

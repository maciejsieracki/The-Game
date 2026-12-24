// Data strings without a translation are shown as the data text, never blank and never an error (R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224, K4).
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'datatext-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

const W = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' }).window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'CustomEvent']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}

const names = ['i18n/index', 'ui/dataText', 'ui/i18nValues'];
await bundle(names.map((n) => join(root, `src/${n}.ts`)), out);
const [I, data, values] = await Promise.all(names.map((n) => import(pathToFileURL(join(out, `${n}.js`)))));

const KNOWN_ID = data.settingOptionId('difficulty', 'latwy'); // data-setting-difficulty-opt-latwy
const UNKNOWN_ID = 'data-setting-difficulty-opt-nieistnieje-xyz-k4';
const DATA_SOURCE = 'Data text without a translation';

test('tryT: unknown key is undefined (not "[key]"), so the data text is the fallback', () => {
  I.setLanguage('en');
  assert.equal(I.tryT(UNKNOWN_ID), undefined);
  assert.equal(I.tryT(KNOWN_ID), 'Easy');
});

test('dataText: EN shows the translation for a known id and the data text for an unknown id', () => {
  I.setLanguage('en');
  assert.equal(data.dataText(I.tryT, KNOWN_ID, 'latwy'), 'Easy');
  assert.equal(data.dataText(I.tryT, UNKNOWN_ID, DATA_SOURCE), DATA_SOURCE);
});

test('dataText: PL has no data.ftl entries, so the data text is shown unchanged', () => {
  I.setLanguage('pl');
  assert.equal(data.dataText(I.tryT, KNOWN_ID, 'latwy'), 'latwy');
  assert.equal(data.dataText(I.tryT, UNKNOWN_ID, DATA_SOURCE), DATA_SOURCE);
  I.setLanguage('en');
});

test('valueLabel: a value without a key is returned unchanged, not blank', () => {
  I.setLanguage('en');
  assert.equal(values.valueLabel(DATA_SOURCE), DATA_SOURCE);
  assert.equal(values.valueLabel(''), '');
});

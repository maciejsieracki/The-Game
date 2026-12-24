// Etykieta surowca magazynu (stockResourceText) — PL bierze DTO bez zmian, EN klucze Fluent (zarzut 4, runda 4).
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { bundle } from '../../../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'stock-text-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

const W = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' }).window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'CustomEvent']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}

const names = ['i18n/index', 'controller/staticCatalog', 'controller/mockCatalog', 'ui/cityPanel/k04-stock'];
await bundle(names.map((n) => join(root, `src/${n}.ts`)), out);
const load = (n) => import(pathToFileURL(join(out, `${n}.js`)));
const I = await load('i18n/index');
// Panel modules read the catalog when they are evaluated, so the catalog goes in before k04-stock is imported.
(await load('controller/staticCatalog')).installStaticCatalog((await load('controller/mockCatalog')).MOCK_STATIC_CATALOG);
const K = await load('ui/cityPanel/k04-stock');

test('PL: etykieta z DTO bez zmian, klucz Fluent nie wyprzedza DTO', () => {
  I.setLanguage('pl');
  assert.equal(K.stockResourceText('drewno', { drewno: 'Drewno' }), 'Drewno');
  // Zmiana etykiety w silniku musi być widoczna w PL (nie przesłonięta kluczem tile-resource-drewno).
  assert.equal(K.stockResourceText('drewno', { drewno: 'Drewno z silnika' }), 'Drewno z silnika');
  assert.equal(K.stockResourceText('zloto', { zloto: 'Złoto (surowiec)' }), 'Złoto (surowiec)');
  assert.equal(K.stockResourceText('brak', {}), 'brak');
});

test('EN: klucze Fluent przed DTO; bez klucza zostaje etykieta DTO', () => {
  I.setLanguage('en');
  assert.equal(K.stockResourceText('drewno', { drewno: 'Drewno' }), 'Wood');
  assert.equal(K.stockResourceText('zloto', { zloto: 'Złoto (surowiec)' }), 'Gold (resource)');
  assert.equal(K.stockResourceText('brak', { brak: 'Brak' }), 'Brak');
  assert.equal(K.stockResourceText('brak', {}), 'brak');
  I.setLanguage('pl');
});

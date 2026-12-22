// Count labels and fixed Polish values drawn in the chosen language (R-CLAUDE-I18N-TEKSTY-UI-B-20261222).
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'values-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

const W = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' }).window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'CustomEvent']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}

const names = ['i18n/index', 'ui/formatPl', 'ui/formatPlI18n', 'ui/i18nValues', 'ui/armyStackLabel'];
await bundle(names.map((n) => join(root, `src/${n}.ts`)), out);
const [I, web, port, values, stack] = await Promise.all(names.map((n) => import(pathToFileURL(join(out, `${n}.js`)))));
const counts = ['formatJednostkiCount', 'formatArmiaLabel', 'formatMiastaCount', 'formatKolejkiCount', 'formatZaznaczArmieLabel'];
const samples = [...Array(31).keys(), 101, 102, 1000, 12345];

test('Polish count labels are the web ones for every number', () => {
  I.setLanguage('pl');
  for (const name of counts) {
    for (const n of samples) assert.equal(port[name](n), web[name](n), `${name}(${n})`);
  }
  for (const value of ['Wódz', 'Generał', 'Wojna', 'Sojusz', 'Kamień', 'coś innego']) assert.equal(values.valueLabel(value), value);
});

test('English count labels, values and commander cards, and back to Polish', () => {
  I.setLanguage('en');
  assert.equal(port.formatJednostkiCount(1), '1 unit');
  assert.equal(port.formatArmiaLabel(3), 'Army — 3 units');
  assert.equal(port.formatMiastaCount(1), '1 city');
  assert.equal(port.formatKolejkiCount(5), '5 queues');
  assert.equal(port.formatZaznaczArmieLabel(2), 'Select army — 2 units');
  assert.equal(stack.armyStackCardLabel({ name: 'X', commanderTitle: 'Wódz' }), 'Chief — X');
  assert.equal(values.valueLabel('Żelazo'), 'Iron');
  I.setLanguage('pl');
  assert.equal(stack.armyStackCardLabel({ name: 'X', commanderTitle: 'Generał' }), 'Generał — X');
});

// rivalsPanel.test.mjs — labels of AI rivals and city-states in the UI language (R-CLAUDE-D5-I18N-TEKSTY-SILNIK-20261224, runda 4, Q2/Q3).
// The engine builds the owner label from parts joined by " · " (display-names-params.json). The panel translates only the civilization
// part (data-civ-name-*, the same key as the new-game wizard) and the "miasto-państwo" suffix (key data-city-state, only for city-states).
// City names and unknown parts stay as the engine text; PL shows the engine text character for character.
// Runs the REAL modules (src/i18n + src/ui/rivalsPanel.ts) bundled by esbuild, in jsdom.
// Mutations (each must turn this file red): in rivalsPanel.ts `localizeOwnerLabel` skip civNameDisplay (`return part;`),
// or skip cityStateDisplay (`return part;` in the city-state branch), or drop the cityNames exclusion.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'rivals-panel-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

const W = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' }).window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'CustomEvent']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}

const names = ['i18n/index', 'ui/rivalsPanel'];
await bundle(names.map((n) => join(root, `src/${n}.ts`)), out);
const [I, R] = await Promise.all(names.map((n) => import(pathToFileURL(join(out, `${n}.js`)))));

// Civilization catalog row as the engine sends it: `Cywilizacja` is the PL civ name, `kolorHex` the colour.
const COLORS = R.civColorsFromCatalog({ cywilizacje: [{ Cywilizacja: 'Grecy', ikonaId: 'grecy', kolorHex: '#3366aa' }] });

const STATE = {
  ownerLabels: [
    { ownerId: 1, baseName: 'Sparta · Grecy', label: 'Sparta · Grecy · miasto-państwo', isCityState: true },
    { ownerId: 2, baseName: 'Ateny · Nieznana', label: 'Ateny · Nieznana · miasto-państwo', isCityState: true },
    { ownerId: 3, baseName: 'Tylkojedna', label: 'Tylkojedna', isCityState: false },
    { ownerId: 5, baseName: 'Egipt · Grecy', label: 'Egipt · Grecy', isCityState: false },
  ],
  cities: [
    { ownerId: 1, name: 'Sparta' },
    { ownerId: 2, name: 'Ateny' },
    { ownerId: 3, name: 'Tylkojedna' },
    { ownerId: 5, name: 'Egipt' },
  ],
  startPlan: {
    // Rows come from the registry (aiOwners) and city-states; labels only rename existing rows.
    // Owner 4 has no label: its name is the civ displayName from the engine (PL civ name).
    aiOwners: [
      { ownerId: 3, civId: 'grecy', displayName: 'Tylkojedna' },
      { ownerId: 4, civId: 'grecy', displayName: 'Grecy' },
      { ownerId: 5, civId: 'grecy', displayName: 'Egipt' },
    ],
    simplifiedDiplomacyOwners: [1, 2],
    pendingSameTypeRivalOwnerIds: [],
  },
};

function render(lang) {
  I.setLanguage(lang);
  const section = R.renderRivalsPanel(W.document, STATE, COLORS, I.t, I.tryT);
  assert.ok(section, `panel rendered (${lang})`);
  return [...section.querySelectorAll('li')].map((li) => li.textContent);
}

test('EN: civ part and city-state suffix are translated; city name and unknown parts stay', () => {
  const lines = render('en');
  const text = lines.join('\n');
  assert.ok(text.includes('Sparta · Greeks · city-state'), `EN label of Sparta (civ + suffix): ${text}`);
  assert.ok(text.includes('Ateny · Nieznana · city-state'), `EN unknown civ stays, suffix translated: ${text}`);
  assert.ok(!text.includes('miasto-państwo'), 'no PL city-state suffix left in EN');
  assert.ok(!text.includes('Grecy'), 'no PL civ name left in EN');
});

test('EN: label without separator and not a civ shows the engine text (K4)', () => {
  const text = render('en').join('\n');
  assert.ok(text.includes('Tylkojedna'), `engine text kept: ${text}`);
});

test('EN: city named like a civ stays as the city name (exclusion by city name)', () => {
  const text = render('en').join('\n');
  assert.ok(text.includes('Egipt · Greeks'), `city "Egipt" unchanged, civ part translated: ${text}`);
  assert.ok(!text.includes('Egypt'), 'city "Egipt" not translated to Egypt');
});

test('EN: owner name without label (aiOwners displayName) uses the civ name translation', () => {
  const text = render('en').join('\n');
  assert.ok(/Greeks — AI rival/.test(text), `displayName translated like the wizard civ name: ${text}`);
});

test('PL: the same panel shows the engine text character for character', () => {
  const text = render('pl').join('\n');
  assert.ok(text.includes('Sparta · Grecy · miasto-państwo'), text);
  assert.ok(text.includes('Ateny · Nieznana · miasto-państwo'), text);
  assert.ok(text.includes('Tylkojedna'), text);
  assert.ok(text.includes('Egipt · Grecy'), text);
  assert.ok(/Grecy — rywal AI/.test(text), text);
});

test('language switch: render() in EN, PL and EN again gives the texts of each language (no event redraw here; the redraw wiring is covered by harness:i18n)', () => {
  const en = render('en').join('\n');
  const pl = render('pl').join('\n');
  assert.ok(en.includes('Sparta · Greeks · city-state'));
  assert.ok(pl.includes('Sparta · Grecy · miasto-państwo'));
  assert.notEqual(en, pl);
  const back = render('en').join('\n');
  assert.equal(back, en, 'switching back restores the EN text');
});

test('localizeOwnerLabel: keeps separator, order and case of the parts', () => {
  const tryEN = (key) => I.tryT(key);
  I.setLanguage('en');
  assert.equal(R.localizeOwnerLabel('Sparta · Grecy · miasto-państwo', true, ['Sparta'], tryEN), 'Sparta · Greeks · city-state');
  assert.equal(R.localizeOwnerLabel('Sparta · Grecy · miasto-państwo', false, ['Sparta'], tryEN), 'Sparta · Greeks · miasto-państwo');
  I.setLanguage('pl');
  assert.equal(R.localizeOwnerLabel('Sparta · Grecy · miasto-państwo', true, ['Sparta'], I.tryT), 'Sparta · Grecy · miasto-państwo');
});

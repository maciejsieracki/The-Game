// i18n-resztki-46.test.mjs — tests for the leftovers after finding 46 (R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225, criteria R2, R3, R5).
// Pure node: the real locales/ (through testTranslator) and the sources of the modules are read as text. Composition is checked
// on the keys in the same order as the code composes them (the lines named in the assertions); restoring the old composition
// (`${n} hex`, `t('cac-garrison-count') + ... + t('cac-garrison-units')`, `Era` + era name) makes these tests fail.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createI18n } from '../../src/i18n/core.ts';
import { localeSources } from '../../src/i18n/testTranslator.mjs';
import { k4DomText } from './k4-dom-expand.mjs';

const sources = localeSources();
const translatorFor = (lang) => {
  const i18n = createI18n(sources, lang);
  return (key, args) => i18n.t(key, args);
};
const en = translatorFor('en');
const pl = translatorFor('pl');
const source = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');

// T1: era name in EN (R4): field label "Era: X", standalone name "X Age". PL unchanged (see the PL test below).
test('T1: era label in the tech tree zone composes as "Era: Bronze" (techTreeView.ts:615)', () => {
  assert.equal(en('ttvw-epoka') + ' ' + en('ttvw-brazu'), 'Era: Bronze');
  assert.equal(en('ttvw-epoka') + ' ' + en('ttvw-kamienia'), 'Era: Stone');
  assert.equal(en('ttvw-epoka') + ' ' + en('ttvw-zelaza'), 'Era: Iron');
  assert.match(source('src/ui/techTreeView.ts'), /i18nT\('ttvw-epoka'\)\} \$\{esc\(/, 'label still composed as ttvw-epoka + era name');
});

test('T1: standalone era name in EN is "X Age" and matches the ui-cards and newgame keys', () => {
  assert.equal(en('ttvw-braz'), 'Bronze Age');
  assert.equal(en('ttvw-braz'), en('spr-epoka-br-x0105-zu'));
  assert.equal(en('ttvw-kamien'), en('spr-epoka-kamienia'));
  assert.equal(en('ttvw-awans-do-brazu'), 'advances to ' + en('spr-epoka-br-x0105-zu'));
  assert.equal(en('ttvw-awans-do-zelaza'), 'advances to ' + en('spr-epoka-x17b-elaza'));
  assert.equal(en('ttvw-konczy') + ' ' + en('ttvw-kamien'), 'ends Stone Age');
});

test('T1: PL era label is unchanged (as on the web)', () => {
  assert.equal(pl('ttvw-epoka') + ' ' + pl('ttvw-brazu'), 'Epoka Brązu'); // i18n-allow: PL locale value under test (web parity, techTreeView.ts:599)
});

// T2: "hex" with inflection and translation in one key (hex-liczba: number and form together).
test('T2: hex count in EN: 1 hex, 2 hexes, 5 hexes, 22 hexes', () => {
  const hex = (n) => en('hex-liczba', { count: String(n), countNum: n });
  assert.equal(hex(1), '1 hex');
  assert.equal(hex(2), '2 hexes');
  assert.equal(hex(5), '5 hexes');
  assert.equal(hex(22), '22 hexes');
});

test('T2: hex count in PL is inflected by number (not the literal "hex")', () => {
  const hex = (n) => pl('hex-liczba', { count: String(n), countNum: n });
  assert.equal(hex(1), '1 heks'); // i18n-allow: PL locale value under test (T2 inflection)
  assert.equal(hex(2), '2 heksy'); // i18n-allow: PL locale value under test (T2 inflection)
  assert.equal(hex(5), '5 heksów'); // i18n-allow: PL locale value under test (T2 inflection)
  assert.equal(hex(22), '22 heksy'); // i18n-allow: PL locale value under test (T2 inflection)
});

test('T2: k05b-jednostki.ts does not concatenate "hex" outside the key', () => {
  const text = source('src/ui/cityPanel/k05b-jednostki.ts');
  assert.doesNotMatch(text, /\$\{n\} hex`/, 'old template literal "${n} hex" is back');
  assert.match(text, /t\('hex-liczba'/, 'the hex-liczba key is called');
});

test('T2: empireOverlayHud.ts city range column goes through hex-liczba, no " hex" outside the key', () => {
  const text = source('src/ui/empireOverlayHud.ts');
  assert.doesNotMatch(text, /borderRadius \+ ' hex/, 'old concatenation "borderRadius + \' hex\'" is back');
  assert.match(text, /t\('hex-liczba', \{ count: String\(c\.borderRadius\), countNum: c\.borderRadius \}\)/, 'the hex-liczba key with the number is called');
});

test('T2: city range row composes as "1 hex" / "2 hexes" (EN) and "1 heks" / "2 heksy" (PL)', () => {
  const row = (tr, n) => tr('hex-liczba', { count: String(n), countNum: n });
  assert.equal(row(en, 1), '1 hex');
  assert.equal(row(en, 2), '2 hexes');
  assert.equal(row(pl, 1), '1 heks'); // i18n-allow: PL locale value under test (T2 inflection, empireOverlayHud.ts:98)
  assert.equal(row(pl, 2), '2 heksy'); // i18n-allow: PL locale value under test (T2 inflection, empireOverlayHud.ts:98)
});

// T3: garrison count in one key with a number selector (no "unit(s)" and no number concatenated outside the key).
test('T3: garrison in EN: 1 unit, 2 units, 5 units (no "unit(s)")', () => {
  const g = (n) => en('cac-garrison-units-count', { count: String(n), countNum: n });
  assert.equal(g(1), 'Garrison: 1 unit');
  assert.equal(g(2), 'Garrison: 2 units');
  assert.equal(g(5), 'Garrison: 5 units');
});

test('T3: garrison in PL: "Garnizon: 5 oddz."', () => {
  assert.equal(pl('cac-garrison-units-count', { count: '5', countNum: 5 }), 'Garnizon: 5 oddz.'); // i18n-allow: PL locale value under test (web parity, cityAttackChoice.ts:180)
});

test('T3: cityAttackChoice.ts composes the garrison with one key holding the number', () => {
  const text = source('src/ui/cityAttackChoice.ts');
  assert.doesNotMatch(text, /cac-garrison-count|cac-garrison-units'/, 'old split keys are back');
  assert.match(text, /t\('cac-garrison-units-count', \{ count: String\(city\.garnizon\), countNum: city\.garnizon \}\)/);
});

// T4: correct Polish diacritics; difficulty label as on the web (gra/data/ui-params.json:88).
test('T4: PL difficulty label and tree-refresh error use Polish diacritics', () => {
  assert.equal(pl('ng-sum-easy'), 'Łatwy'); // i18n-allow: PL locale value under test (web ui-params.json:88, owner decision R2)
  assert.equal(pl('spr-nie-udalo-sie-odswiezyc'), 'Nie udało się odświeżyć drzewka. Zamknij i otwórz ponownie.'); // i18n-allow: PL locale value under test (owner decision R2, diacritics)
});

// T4 in the harness DOM (R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225, runda 3): the replacement of ng-sum-easy is not applied to the DOM,
// so the difficulty selector keeps the easy-level label as the web does (run-repin-ui3b: 16 false differences before this change).
test('T4 (harness DOM): the difficulty selector label is not replaced by K4; the entry is marked domK4 false with the reason', () => {
  const selector = '<div class="sctl"><button class="arr">‹</button><div class="sv">Łatwy</div><button class="arr">›</button></div>'; // i18n-allow: PL selector label under test (web ui-params.json:88)
  assert.equal(k4DomText(selector), selector);
  const entry = JSON.parse(source('tools/i18n-web-divergence.json')).entries.find((e) => e.key === 'ng-sum-easy');
  assert.equal(entry.domK4, false);
  assert.match(entry.reason, /domK4 false/);
  assert.match(entry.reason, /newGameFlow\.ts:2250/);
  assert.match(entry.reason, /selektora trudności/); // i18n-allow: regex matches the Polish selector name in the entry reason text
});

// run-repin-ui2e.mjs is a DOM harness too: it must skip domK4 false entries the same way as k4-dom-expand.mjs.
test('T4 (harness DOM): run-repin-ui2e.mjs applies the same domK4 filter as k4-dom-expand.mjs', () => {
  assert.match(source('tools/dom-harness/k4-dom-expand.mjs'), /e\.domK4 !== false/);
  assert.match(source('tools/dom-harness/run-repin-ui2e.mjs'), /e\.lang === 'pl' && e\.domK4 !== false/);
});

// T5: seven EN texts, each judged on the composed result (R3).
test('T5: advance-to-era texts compose with the era name ("Advance to era: Bronze")', () => {
  assert.equal(en('tdne-awans-do-epoki') + ' ' + en('tdne-braz'), 'Advance to era: Bronze');
  assert.equal(en('tdne-kamien-milowy-awans-do') + ' ' + en('tdne-braz'), 'Milestone — advance to era: Bronze');
  assert.equal(en('shhd-awans-do-epoki') + ' ' + en('tdne-braz') + ' — ' + en('shhd-zablokowany'), 'Advance to era: Bronze — locked');
});

test('T5: era technologies line has exactly one colon ("Technologies of the era, Stone: all discovered")', () => {
  const composed = en('shhd-technologie-epoki') + ' ' + en('tdne-kamien') + en('shhd-wszystkie-odkryte');
  assert.equal(composed, 'Technologies of the era, Stone: all discovered');
  assert.equal((composed.match(/:/g) ?? []).length, 1, 'exactly one colon');
});

test('T5: dae-na-stole-przyjmij-w (EN) uses the PW term that the game explains (dabe-exchange-tooltip); PL stays as on the web', () => {
  assert.equal(en('dae-na-stole-przyjmij-w'), 'on the table — Accept at the PW panel');
  assert.match(en('dabe-exchange-tooltip'), /Exchange points \(PW\)/, 'the game explains PW');
  assert.equal(pl('dae-na-stole-przyjmij-w'), 'na stole — Przyjmij w PN'); // i18n-allow: PL locale value under test (web parity, diplomacy-audience-actions.ts:101)
});

test('T5: militia-at-storm label and breach hint keep their wording ("Storm" term)', () => {
  assert.equal(en('smpl-milicja-przy-szturmie') + ' 3', 'Militia if stormed: 3');
  assert.equal(en('bpan-breach-hint'), 'Storming through the breach ignores the wall bonus.');
});

// R4 (round 4, final control r3 finding 1): one EN era form across every inline composition site.
// Label form "Era: X" (colon) where the key is composed before an era name; the standalone name is "X Age".
test('R4: every inline era composition reads "Era: Bronze" in EN', () => {
  for (const key of ['tdne-epoka', 'tar-epoka-podtytul', 'iar-epoka', 'war-epoka', 'k04b-stock-epoka']) {
    assert.equal(en(key) + ' ' + en('val-bronze'), 'Era: Bronze', key);
  }
  assert.equal(en('tdne-epoka') + ' ' + en('tdne-kamienia'), 'Era: Stone');
});

test('R4: the five sites from the finding still compose the colon key before the era name (source)', () => {
  const sites = [
    ['src/ui/techDiscoveryNotice.ts', /tx\('tdne-epoka'\)\} \$\{/g, 3],
    ['src/ui/entityCards/technologyAdapter.ts', /tx\('tar-epoka-podtytul'\)\} \$\{valueLabel\(/g, 1],
    ['src/ui/entityCards/improvementAdapter.ts', /tx\('iar-epoka'\)\} \$\{valueLabel\(/g, 1],
    ['src/ui/entityCards/wonderAdapter.ts', /tx\('war-epoka'\)\} \$\{valueLabel\(/g, 1],
    ['src/ui/cityPanel/k04b-stock.ts', /t\('k04b-stock-epoka'\)\} \$\{valueLabel\(eraName\)\}/g, 1],
  ];
  for (const [file, re, n] of sites) {
    assert.equal((source(file).match(re) ?? []).length, n, `${file}: composition with the colon key`);
  }
});

test('R4: tar-epoka stays "Era" as the grid row label (technologyAdapter.ts:347, sibling labels have no colon)', () => {
  assert.equal(en('tar-epoka'), 'Era');
  assert.equal(en('tar-koszt-nauki'), 'Science cost');
  assert.match(source('src/ui/entityCards/technologyAdapter.ts'), /label: tx\('tar-epoka'\)/);
});

test('R4: standalone era names are "X Age" (ttvw-braz); the short name tdne-braz is only used after a label', () => {
  assert.equal(en('ttvw-braz'), 'Bronze Age');
  assert.equal(en('tdne-braz'), 'Bronze');
  assert.equal(en('spr-epoka-br-x0105-zu'), 'Bronze Age');
});

test('R4 (PL unchanged): inline era composition in PL keeps the existing form', () => {
  assert.equal(pl('tdne-epoka') + ' ' + pl('val-bronze'), 'Epoka Brąz'); // i18n-allow: PL locale value under test (web parity, unchanged by R4)
  assert.equal(pl('tar-epoka-podtytul'), 'Epoka'); // i18n-allow: PL locale value under test (unchanged label)
});

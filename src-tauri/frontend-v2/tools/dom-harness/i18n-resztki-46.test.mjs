// i18n-resztki-46.test.mjs — testy resztek po poz. 46 (R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225, kryteria R2, R3, R5).
// Czysty node: prawdziwe locales/ (przez testTranslator) i odczyt źródeł modułów. Składanie tekstu jest sprawdzane
// na kluczach w takiej kolejności, w jakiej składa je kod (linie wskazane w asercjach); zmiana kodu z powrotem na
// stare sklejanie (`${n} hex`, `t('cac-garrison-count') + … + t('cac-garrison-units')`, `Era` + nazwa) czerwieni test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createI18n } from '../../src/i18n/core.ts';
import { localeSources } from '../../src/i18n/testTranslator.mjs';

const sources = localeSources();
const translatorFor = (lang) => {
  const i18n = createI18n(sources, lang);
  return (key, args) => i18n.t(key, args);
};
const en = translatorFor('en');
const pl = translatorFor('pl');
const source = (rel) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');

// ── T1: nazwa epoki w EN (R4): etykieta pola „Era: X”, nazwa samodzielna „X Age”; PL bez zmian („Epoka Brązu”, web techTreeView.ts:599).
test('T1: etykieta epoki w strefie drzewka składa się jak „Era: Bronze” (techTreeView.ts:615)', () => {
  assert.equal(en('ttvw-epoka') + ' ' + en('ttvw-brazu'), 'Era: Bronze');
  assert.equal(en('ttvw-epoka') + ' ' + en('ttvw-kamienia'), 'Era: Stone');
  assert.equal(en('ttvw-epoka') + ' ' + en('ttvw-zelaza'), 'Era: Iron');
  assert.match(source('src/ui/techTreeView.ts'), /i18nT\('ttvw-epoka'\)\} \$\{esc\(/, 'składanie etykiety nadal przez ttvw-epoka + nazwa');
});

test('T1: nazwa samodzielna epoki w EN to „X Age” i zgadza się z kluczami newgame/ui-cards', () => {
  assert.equal(en('ttvw-braz'), 'Bronze Age');
  assert.equal(en('ttvw-braz'), en('spr-epoka-br-x0105-zu'));
  assert.equal(en('ttvw-kamien'), en('spr-epoka-kamienia'));
  assert.equal(en('ttvw-awans-do-brazu'), 'advances to ' + en('spr-epoka-br-x0105-zu'));
  assert.equal(en('ttvw-awans-do-zelaza'), 'advances to ' + en('spr-epoka-x17b-elaza'));
  assert.equal(en('ttvw-konczy') + ' ' + en('ttvw-kamien'), 'ends Stone Age');
});

test('T1: w PL etykieta zostaje „Epoka Brązu” (zgodnie z webem)', () => {
  assert.equal(pl('ttvw-epoka') + ' ' + pl('ttvw-brazu'), 'Epoka Brązu');
});

// ── T2: „hex” z odmianą i tłumaczeniem (klucz hex-liczba, liczba i odmiana w jednym kluczu).
test('T2: liczba heksów w EN: 1 hex, 2 hexes, 5 hexes, 22 hexes', () => {
  const hex = (n) => en('hex-liczba', { count: String(n), countNum: n });
  assert.equal(hex(1), '1 hex');
  assert.equal(hex(2), '2 hexes');
  assert.equal(hex(5), '5 hexes');
  assert.equal(hex(22), '22 hexes');
});

test('T2: liczba heksów w PL: 1 heks, 2 heksy, 5 heksów, 22 heksy (odmiana, nie „hex”)', () => {
  const hex = (n) => pl('hex-liczba', { count: String(n), countNum: n });
  assert.equal(hex(1), '1 heks');
  assert.equal(hex(2), '2 heksy');
  assert.equal(hex(5), '5 heksów');
  assert.equal(hex(22), '22 heksy');
});

// empireOverlayHud.ts (tabela miast, „N hex”) celowo poza tą zmianą: plik jest przypięty do webu (pin-manifest.json),
// a konkatenacja `c.borderRadius + ' hex</td></tr>'` nie rozwija się nakładką do bajtów weba. Czeka na decyzję repin.
test('T2: k05b-jednostki.ts nie dokleja „hex” poza kluczem', () => {
  for (const rel of ['src/ui/cityPanel/k05b-jednostki.ts']) {
    const text = source(rel);
    assert.doesNotMatch(text, /\$\{n\} hex`/, `${rel}: stare ${'${n} hex'}`);
    assert.match(text, /t\('hex-liczba'/, `${rel}: wywołanie klucza hex-liczba`);
  }
});

// ── T3: liczba garnizonu w kluczu z odmianą; bez „unit(s)” i bez sklejania liczby poza kluczem.
test('T3: garnizon w EN: 1 unit, 2 units, 5 units (bez „unit(s)”)', () => {
  const g = (n) => en('cac-garrison-units-count', { count: String(n), countNum: n });
  assert.equal(g(1), 'Garrison: 1 unit');
  assert.equal(g(2), 'Garrison: 2 units');
  assert.equal(g(5), 'Garrison: 5 units');
});

test('T3: garnizon w PL: Garnizon: 5 oddz.', () => {
  assert.equal(pl('cac-garrison-units-count', { count: '5', countNum: 5 }), 'Garnizon: 5 oddz.');
});

test('T3: cityAttackChoice.ts składa garnizon jednym kluczem z liczbą (bez t(\'cac-garrison-count\') + …)', () => {
  const text = source('src/ui/cityAttackChoice.ts');
  assert.doesNotMatch(text, /cac-garrison-count|cac-garrison-units'/, 'stare klucze sklejane poza kluczem');
  assert.match(text, /t\('cac-garrison-units-count', \{ count: String\(city\.garnizon\), countNum: city\.garnizon \}\)/);
});

// ── T4: poprawna polszczyzna (diakrytyki) i nazwa poziomu trudności zgodna z webem (gra/data/ui-params.json:88).
test('T4: ng-sum-easy w PL to „Łatwy”, komunikat odświeżenia drzewka z polskimi znakami', () => {
  assert.equal(pl('ng-sum-easy'), 'Łatwy');
  assert.equal(pl('spr-nie-udalo-sie-odswiezyc'), 'Nie udało się odświeżyć drzewka. Zamknij i otwórz ponownie.');
});

// ── T5: siedem tekstów EN oceniane po złożeniu (R3).
test('T5: awans do epoki składa się z nazwą epoki („Advance to era: Bronze”)', () => {
  assert.equal(en('tdne-awans-do-epoki') + ' ' + en('tdne-braz'), 'Advance to era: Bronze');
  assert.equal(en('tdne-kamien-milowy-awans-do') + ' ' + en('tdne-braz'), 'Milestone — advance to era: Bronze');
  assert.equal(en('shhd-awans-do-epoki') + ' ' + en('tdne-braz') + ' — ' + en('shhd-zablokowany'), 'Advance to era: Bronze — locked');
});

test('T5: technologie epoki bez podwójnego dwukropka („…era, Stone: all discovered”)', () => {
  const composed = en('shhd-technologie-epoki') + ' ' + en('tdne-kamien') + en('shhd-wszystkie-odkryte');
  assert.equal(composed, 'Technologies of the era, Stone: all discovered');
  assert.equal((composed.match(/:/g) ?? []).length, 1, 'dokładnie jeden dwukropek');
});

test('T5: dae-na-stole-przyjmij-w zgodne z web (diplomacy-audience-actions.ts:101: „Przyjmij w PN”)', () => {
  assert.equal(en('dae-na-stole-przyjmij-w'), 'on the table — Accept in PN');
  assert.equal(pl('dae-na-stole-przyjmij-w'), 'na stole — Przyjmij w PN');
});

test('T5: milicja przy szturmie i wskazówka wyłomu (termin „Storm”, zgodny ze słowniczkiem)', () => {
  assert.equal(en('smpl-milicja-przy-szturmie') + ' 3', 'Militia if stormed: 3');
  assert.equal(en('bpan-breach-hint'), 'Storming through the breach ignores the wall bonus.');
});

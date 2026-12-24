// unit-type-names.test.mjs — unit type names of the army list, hex panel and attack window
// (R-CLAUDE-D5-I18N-LISTA-ARMII-20261224, criteria A1, A3, A4, A5). Pure node: the real locales and units.json.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createI18n } from '../../src/i18n/core.ts';
import { localeSources } from '../../src/i18n/testTranslator.mjs';
import { unitTypeDisplay, unitTypeKey } from '../../src/ui/engineTextKeys.ts';

const units = JSON.parse(readFileSync(new URL('../../../../rust-port/engine/data/units.json', import.meta.url), 'utf8'));
const typeIds = units.map((u) => u.Jednostka);

const sources = localeSources();
const tryTFor = (lang) => {
  const i18n = createI18n(sources, lang);
  return (key) => i18n.tryT(key);
};
const tryEn = tryTFor('en');
const tryPl = tryTFor('pl');

/** typeIds without an EN key; the completeness check runs on whatever list it is given (here: units.json). */
const missingEnKeys = (ids) => ids.filter((id) => tryEn(unitTypeKey(id)) === undefined);

test('A5: every typeId of units.json has an EN key (a new type without a key is red)', () => {
  assert.ok(typeIds.length > 0, 'units.json is read and is not empty');
  const missing = missingEnKeys(typeIds);
  assert.deepEqual(missing, [], `no EN key for: ${missing.join(', ')}`);
});

test('A5: a type added to the units.json list without a key is reported as missing (the check itself)', () => {
  const added = 'Nowa jednostka testowa';
  assert.deepEqual(missingEnKeys([...typeIds, added]), [added], 'the added type is the only one reported');
  assert.equal(unitTypeDisplay(tryEn, added), added, 'the engine value is shown until the key exists (K4)');
});

test('A1: key = data-unit-<slug>; slugs of the 75 types are distinct', () => {
  const keys = typeIds.map(unitTypeKey);
  assert.equal(new Set(keys).size, keys.length, 'two types share one key');
  assert.equal(unitTypeKey('Łucznik'), 'data-unit-lucznik');
  assert.equal(unitTypeKey('Wojownik z mieczem i tarczą'), 'data-unit-wojownik_z_mieczem_i_tarcza');
});

test('A4: EN names are distinct (one name per type) and use British spelling', () => {
  const names = typeIds.map((id) => tryEn(unitTypeKey(id)));
  const dup = names.filter((n, i) => names.indexOf(n) !== i);
  assert.deepEqual(dup, [], 'two types with the same EN name');
  const us = names.filter((n) => /\b(color|armor|defense|center|gray|labor|honor)\b/i.test(n));
  assert.deepEqual(us, [], 'US spelling in EN unit names');
});

test('A4: EN names agree with the existing EN names of the same units (data-civ-unit-*, uic-*)', () => {
  // The same unit under the same slug in the civ-special keys (data.ftl) must read the same in English.
  for (const slug of ['jezdziec_chinski', 'gwardia_krolewska_sumeru', 'lucznik_asyryjski', 'impi', 'medzaj_gwardia_faraona',
    'druzynnik', 'gwardia_ishtar', 'rydwan_kapadokijski', 'tyrski_miecznik', 'straznik_bram_harappy', 'soldurii']) {
    assert.ok(tryEn(`data-civ-unit-${slug}`), `civ key ${slug} exists`);
    assert.equal(tryEn(`data-unit-${slug}`), tryEn(`data-civ-unit-${slug}`), slug);
  }
  // Card labels of the same units (ui-cards2.ftl, uic-*).
  assert.equal(tryEn('data-unit-lucznik'), tryEn('uic-lucznik'), 'Łucznik = Archer, as on the unit card');
  assert.equal(tryEn('data-unit-falanga'), tryEn('uic-falanga'), 'Falanga = Phalanx, as on the unit card');
  assert.equal(tryEn('data-unit-wlocznik'), tryEn('uic-wlocznik'), 'Włócznik = Spearman, as on the unit card');
  assert.equal(tryEn('data-unit-procarz'), tryEn('uic-procarz'), 'Procarz = Slinger, as on the unit card');
});

test('A3: PL has no unit keys: the typeId is shown character for character', () => {
  for (const id of typeIds) {
    assert.equal(unitTypeDisplay(tryPl, id), id);
  }
  assert.equal(unitTypeDisplay(tryPl, 'Łucznik'), 'Łucznik');
});

test('K4: EN shows the English name; an unknown typeId shows the engine value', () => {
  assert.equal(unitTypeDisplay(tryEn, 'Łucznik'), 'Archer');
  assert.equal(unitTypeDisplay(tryEn, 'Wojownik z toporem'), 'Axe warrior');
  assert.equal(unitTypeDisplay(tryEn, 'Barbarzyńca nieznany'), 'Barbarzyńca nieznany');
  assert.equal(unitTypeDisplay(tryEn, 'Łucznik 2'), 'Łucznik 2', 'a name that is not a units.json key falls back');
});

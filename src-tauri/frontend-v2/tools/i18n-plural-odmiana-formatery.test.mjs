/**
 * i18n-plural-odmiana-formatery.test.mjs: K1 dla czterech kluczy liczby osób (W1/W5 rundy 4 of
 * R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223).
 *
 * Napis liczby idzie przez PRAWDZIWE formatery z src/ (formatManpowerK w cityPanel/k03-cards.ts, formatManpowerCompact
 * w cityPanel/k-ui3e-web.ts), a argument sterujący przez pluralCountSelector (ui/pluralCountSelector.ts). Wywołania
 * t(...) mają ten sam kształt co w src/ (K2 pilnuje kształtu w src/). Oczekiwane teksty są wpisane ręcznie z reguł
 * formatera (np. 1234 → „1.2 tys.” z `Math.round(t * 10) / 10 + ' tys.'`), nie wyliczone tym kodem.
 * Ułamek nie dotyczy tych kluczy: liczba osób w grze jest całkowita.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bundle } from './dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'odmiana-formatery-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

// Moduły paneli czytają katalog statyczny na poziomie modułu (ZAŁOŻENIE P5.2-Z1): katalog instalowany przed importem.
const names = ['i18n/index', 'controller/staticCatalog', 'ui/cityPanel/k03-cards', 'ui/cityPanel/k-ui3e-web', 'ui/pluralCountSelector'];
await bundle(names.map((n) => join(root, `src/${n}.ts`)), out);
const [I, SC] = await Promise.all(names.slice(0, 2).map((n) => import(pathToFileURL(join(out, `${n}.js`)))));
// Dane UI z tego samego pliku, co czyta src/ui/uiParams.ts (rust-port/engine/data/ui-params.json).
const UI_PARAMS = JSON.parse(readFileSync(join(root, '../../rust-port/engine/data/ui-params.json'), 'utf8'));
SC.installStaticCatalog({ uiParams: UI_PARAMS, unitCategory: {}, unitCategoryNameOnly: {} });
const [cards, ui3e, sel] = await Promise.all(names.slice(2).map((n) => import(pathToFileURL(join(out, `${n}.js`)))));

// Wartości z zadania: jednostki, dziesiątki tysięcy, tysiące, milion.
const VALUES = [1, 2, 5, 22, 999, 1000, 1234, 1532, 12003, 1500000];

// Oczekiwany tekst pl dla każdej wartości: [napis z formatera K, napis z formatera Compact, pełny tekst z K, pełny tekst z Compact].
// Pełny tekst wpisany ręcznie: forma „osoba/osoby/osób” z kategorii liczby zwykłej, „osób” dla każdego skrótu.
const EXPECTED = {
  1: ['1', '1', '≈ 1 osoba', '≈ 1 osoba'],
  2: ['2', '2', '≈ 2 osoby', '≈ 2 osoby'],
  5: ['5', '5', '≈ 5 osób', '≈ 5 osób'],
  22: ['22', '22', '≈ 22 osoby', '≈ 22 osoby'],
  999: ['999', '999', '≈ 999 osób', '≈ 999 osób'],
  1000: ['1 tys.', '1k', '≈ 1 tys. osób', '≈ 1k osób'],
  1234: ['1.2 tys.', '1,2k', '≈ 1.2 tys. osób', '≈ 1,2k osób'],
  1532: ['1.5 tys.', '1,5k', '≈ 1.5 tys. osób', '≈ 1,5k osób'],
  12003: ['12 tys.', '12k', '≈ 12 tys. osób', '≈ 12k osób'],
  1500000: ['1.5 mln', '1,5M', '≈ 1.5 mln osób', '≈ 1,5M osób'],
};

// Dwa klucze z napisem z formatera K (k04c, k04d) i dwa z formatera Compact (k08e karty-a, k08e magazyn).
const KEYS = [
  { key: 'k04c-wyzywienie-ludnoscabsolutna-osob', arg: 'ludnoscAbsolutna', fmt: 'K', pick: 0 },
  { key: 'k04d-zycie-osobrazem-osob', arg: 'osobRazem', fmt: 'K', pick: 0 },
  { key: 'k08e-karty-a-osobrazem-osob', arg: 'osobRazem', fmt: 'Compact', pick: 1 },
  { key: 'k08e-magazyn-osobrazem-osob', arg: 'osobRazem', fmt: 'Compact', pick: 1 },
];

const formatter = (fmt, n) => (fmt === 'K' ? cards.formatManpowerK(n) : ui3e.formatManpowerCompact(n));

/** Argumenty tak, jak je podaje wywołanie w src/ (napis = String(formatter(n)), selektor = pluralCountSelector). */
const callArgs = ({ arg, fmt }, n) => ({
  [arg]: String(formatter(fmt, n)),
  [`${arg}Num`]: sel.pluralCountSelector(n, formatter(fmt, n)),
});

test('K1 (W5): napisy formatera dla 1, 2, 5, 22, 999, 1000, 1234, 1532, 12003, 1500000 — ręcznie wpisane', () => {
  for (const n of VALUES) {
    const [shownK, shownCompact] = EXPECTED[n];
    assert.equal(formatter('K', n), shownK, `formatManpowerK(${n})`);
    assert.equal(formatter('Compact', n), shownCompact, `formatManpowerCompact(${n})`);
  }
});

test('K1 (W5): pełny tekst pl dla czterech kluczy z prawdziwym formaterem i pluralCountSelector', () => {
  I.setLanguage('pl');
  for (const spec of KEYS) {
    for (const n of VALUES) {
      const expected = EXPECTED[n][spec.pick + 2];
      assert.equal(I.t(spec.key, callArgs(spec, n)), expected, `${spec.key} dla ${n}`);
    }
  }
});

test('K1 (W5): kontrola, że stara forma (selektor = surowa liczba) dawała błędne „osoby” przy skrócie', () => {
  I.setLanguage('pl');
  // Regresja z rundy 3: forma wybrana z pełnej wartości. Ten test dokumentuje, co wykrywa K2 i ten plik.
  const oldArgs = { ludnoscAbsolutna: String(cards.formatManpowerK(1234)), ludnoscAbsolutnaNum: 1234 };
  assert.equal(I.t('k04c-wyzywienie-ludnoscabsolutna-osob', oldArgs), '≈ 1.2 tys. osoby');
  assert.equal(I.t('k04c-wyzywienie-ludnoscabsolutna-osob', callArgs(KEYS[0], 1234)), '≈ 1.2 tys. osób');
});

test('K1 (W5): zwykła liczba (bez skrótu) zachowuje formę z liczby: 2 → osoby, 22 → osoby, 5 → osób', () => {
  I.setLanguage('pl');
  assert.equal(I.t('k08e-magazyn-osobrazem-osob', callArgs(KEYS[3], 2)), '≈ 2 osoby');
  assert.equal(I.t('k08e-magazyn-osobrazem-osob', callArgs(KEYS[3], 22)), '≈ 22 osoby');
  assert.equal(I.t('k08e-magazyn-osobrazem-osob', callArgs(KEYS[3], 5)), '≈ 5 osób');
});

// W3 (runda 4): brak wartości. Tekst bez liczby ma być taki jak na bazie (base: „(brak liczby kafli)”, „pełnych”).
test('W3: session-map-summary bez liczby kafli (countNum = NaN) daje tekst jak na bazie', () => {
  I.setLanguage('pl');
  const args = { width: '168', height: '120', count: 'brak liczby', countNum: Number.NaN };
  assert.equal(I.t('session-map-summary', args), 'Silnik zwrócił mapę 168 × 120 (brak liczby kafli).');
});

test('W3: hd-manpower przy zerze rekrutów (recruitCount = 0, nigdy NaN) daje „pełnych jednostek” jak na bazie', () => {
  I.setLanguage('pl');
  const args = { rekrFull: '5', recruitCount: '0', recruitCountNum: 0, recruitCostTitle: '' };
  assert.equal(I.t('hd-manpower-rekrfull-mozesz-zwerb', args), 'Manpower: 5 · Możesz zwerbować 0 pełnych jednostek · Kliknij po szczegóły.');
});

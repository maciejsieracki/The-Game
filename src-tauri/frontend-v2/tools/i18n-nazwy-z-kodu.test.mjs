// K2 (R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224): wartości locales/pl i locales/en nie zawierają nazw z kodu
// (camelCase, snake_case, UPPER_SNAKE, nazw plików, backticków, wywołań funkcji, nazw warstw). Wyjątki: jawna lista
// `i18n-nazwy-z-kodu.exceptions.json` z powodem; wyjątek bez trafienia czerwieni test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { codeNamesIn } from './i18n-nazwy-z-kodu-lib.mjs';

const LOCALES = new URL('../../../locales/', import.meta.url);
const EXCEPTIONS = JSON.parse(readFileSync(new URL('./i18n-nazwy-z-kodu.exceptions.json', import.meta.url), 'utf8'));

/** Wartości wiadomości `key -> tekst` z pliku .ftl (linia `key =` i wcięte linie kontynuacji; komentarze pomijane). */
export function ftlValues(text) {
  const out = new Map();
  let key = null;
  for (const line of text.split('\n')) {
    const m = /^([A-Za-z][\w-]*)\s*=(.*)$/.exec(line);
    if (m) { key = m[1]; out.set(key, [m[2]]); } else if (key && /^\s+\S/.test(line)) out.get(key).push(line);
    else key = null;
  }
  return new Map([...out].map(([k, v]) => [k, v.join('\n')]));
}

/** Naruszenia K2 w `root` (katalog locales): trafienia bez wyjątku i wyjątki bez trafienia. */
export function nazwyViolations(root = LOCALES) {
  const hits = new Map();
  for (const lang of ['pl', 'en']) {
    const dir = new URL(`${lang}/`, root);
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.ftl')).sort()) {
      for (const [key, value] of ftlValues(readFileSync(new URL(file, dir), 'utf8'))) {
        const names = codeNamesIn(value);
        if (names.length) hits.set(`${lang}:${key}`, names);
      }
    }
  }
  const out = [];
  for (const [id, names] of hits) if (!(id in EXCEPTIONS)) out.push(`${id}: ${names.join(', ')}`);
  for (const id of Object.keys(EXCEPTIONS)) if (!hits.has(id)) out.push(`wyjątek bez trafienia (czerwieni): ${id}`);
  return out;
}

test('K2: wartości pl i en nie zawierają nazw z kodu (poza listą wyjątków z powodem)', () => {
  const v = nazwyViolations();
  assert.deepEqual(v, [], v.join('\n'));
});

test('K2: każdy wyjątek ma powód (co najmniej 30 znaków) i wskazuje pl: albo en:', () => {
  for (const [id, reason] of Object.entries(EXCEPTIONS)) {
    assert.match(id, /^(pl|en):[\w-]+$/, id);
    assert.ok(typeof reason === 'string' && reason.length >= 30, `brak uzasadnienia: ${id}`);
  }
});

test('K2: wzorce wykrywają nazwy z kodu, nie łapią polskiej odmiany ani skrótów', () => {
  assert.deepEqual(codeNamesIn('handelBrutto = Σ { $x } pól'), ['camel']);
  assert.deepEqual(codeNamesIn('koszt_racji × 2'), ['snake']);
  assert.deepEqual(codeNamesIn('NOT_IMPLEMENTED'), ['upperSnake', 'word']);
  assert.deepEqual(codeNamesIn('zapis w unitCard.ts'), ['camel', 'file']);
  assert.deepEqual(codeNamesIn('⌊handel netto × %Nauka⌋'), []);
  assert.deepEqual(codeNamesIn('Porządek % ≈ waga szczęścia × Szczęście %'), []);
  assert.deepEqual(codeNamesIn('{ $HANDEL_KORUPCJA_ }% (dziś: stały %)'), []);
  assert.deepEqual(codeNamesIn('tur(y) na reakcję'), []);
  assert.deepEqual(codeNamesIn('Silnik zwrócił mapę { $width } × { $height }'), []);
  assert.deepEqual(codeNamesIn('Skarbiec += Σ pieniądz netto'), ['assign']);
  assert.deepEqual(codeNamesIn('pula −= próg, pula ×= zachowanie'), ['assign']);
});

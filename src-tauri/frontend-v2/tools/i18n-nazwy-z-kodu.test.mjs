// K2 (R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224): values in locales/pl and locales/en must not contain code names
// (camelCase, snake_case, UPPER_SNAKE, file names, backticks, function calls, layer names). Exceptions: an explicit list
// in `i18n-nazwy-z-kodu.exceptions.json` with a reason; an exception with no matching hit fails the test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { codeNamesIn } from './i18n-nazwy-z-kodu-lib.mjs';

const LOCALES = new URL('../../../locales/', import.meta.url);
const EXCEPTIONS = JSON.parse(readFileSync(new URL('./i18n-nazwy-z-kodu.exceptions.json', import.meta.url), 'utf8'));

/** Message values `key -> text` from an .ftl file (the `key =` line and indented continuation lines; comments are skipped). */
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

/** K2 violations in `root` (the locales directory): hits without an exception and exceptions without a hit. */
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
  for (const id of Object.keys(EXCEPTIONS)) if (!hits.has(id)) out.push(`exception without a hit (fails): ${id}`);
  return out;
}

test('K2: pl and en values contain no code names (apart from the exception list with reasons)', () => {
  const v = nazwyViolations();
  assert.deepEqual(v, [], v.join('\n'));
});

test('K2: every exception has a reason (at least 30 characters) and names pl: or en:', () => {
  for (const [id, reason] of Object.entries(EXCEPTIONS)) {
    assert.match(id, /^(pl|en):[\w-]+$/, id);
    assert.ok(typeof reason === 'string' && reason.length >= 30, `missing reason: ${id}`);
  }
});

test('K2: patterns detect code names and do not catch Polish inflection or abbreviations', () => {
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
  assert.deepEqual(codeNamesIn('Uruchom aplikację Tauri.'), ['word']);
  assert.deepEqual(codeNamesIn('Tryb MOCK nie zastępuje zwykłego startu.'), ['word']);
  assert.deepEqual(codeNamesIn('nieznany błąd (odrzucone null/undefined)'), ['word']);
  assert.deepEqual(codeNamesIn('(brak hooka silnika)'), ['word']);
  assert.deepEqual(codeNamesIn('Równowaga W'), ['word']); // R6: etykieta z kodu bez nawiasów (poz. 44)
});

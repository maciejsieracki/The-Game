// Guard: files converted to Fluent must not keep visible Polish literals (EN would show a mix).
// A literal is Polish when it has Polish diacritics, a word that occurs in `locales/pl/*.ftl` and not in
// `locales/en/*.ftl`, one of the extra words below, or a bare `z` / `i` glued between values. Comparison
// values, keys, console/Error messages and `t()` arguments are not visible text; of `replace(a, b)` only the
// searched `a` is skipped, because `b` is drawn. Intentional leftovers
// (internal ids, values translated when drawn, data names) are listed in `i18n-visible-text.allow.json`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OVERLAY_MARK } from './i18n-overlay.mjs';
import { isTechnicalException, visiblePolish } from './i18n-visible-text-lib.mjs';
import { plainPlTexts, reasonsOf, scanSource } from './i18n-visible-text-scan.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const allowUrl = new URL('./i18n-visible-text.allow.json', import.meta.url);
const walk = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

// Rozszerzenie (R-CLAUDE-D5-I18N-TEKSTY-UI-B-20261223, krok 4): w oznaczonych plikach literał bez polskich znaków,
// wyglądający na nazwę lub zwrot („Hunowie”, „utrzymanie zero”), też jest widocznym tekstem, dopóki nie trafi na listę.
const PLAIN_REASON = 'bez-znakow';

function current() {
  const out = {};
  const plTexts = plainPlTexts();
  for (const file of walk(join(root, 'src')).sort()) {
    if (!file.endsWith('.ts') || file.endsWith('i18nValues.ts')) continue;
    const source = readFileSync(file, 'utf8');
    if (!source.includes(OVERLAY_MARK)) continue;
    const plain = scanSource(source, file, plTexts).filter((row) => row.reasons.includes(PLAIN_REASON)).map((row) => row.text);
    const rel = relative(root, file).replaceAll('\\', '/');
    const found = [...new Set([...visiblePolish(source, file), ...plain])]
      .filter((text) => !isTechnicalException(rel, text)).sort();
    if (found.length) out[rel] = found;
  }
  return out;
}

test('plain Polish names without diacritics are candidates, English words and identifiers are not', () => {
  const plTexts = plainPlTexts();
  assert.deepEqual(reasonsOf('Zorgonie', plTexts), ['bez-znakow']);
  assert.deepEqual(reasonsOf('wiatr zorgon', plTexts), ['bez-znakow']);
  assert.deepEqual(reasonsOf('Multiplayer', plTexts), ['bez-znakow']);
  assert.deepEqual(reasonsOf('nb-next', plTexts), []);
  // Polish word without diacritics: a visible-Polish candidate by the dictionary, not a plain-name candidate.
  assert.ok(!reasonsOf('kamien', plTexts).includes('bez-znakow'));
});

test('the scanner sees visible Polish with and without diacritics, not compared values', () => {
  const found = visiblePolish("a.title = 'teren: '; b = '= Wycofaj'; if (x === 'Kamień') c = `· klamra: ${y}`; t('brak-klucza');", 'x.ts');
  assert.deepEqual(found, ['= Wycofaj', 'teren:', '· klamra: {}']);
});

test('dictionary words and joiners are found, ids and lookups are not', () => {
  const found = visiblePolish("a = 'karta'; b = 'maleje'; c = 'stolica'; d = `${n} z ${m}`; e = x + ' i ' + y; "
    + "f.className = 'okolica-info-link gold'; g = dep('tury'); h = '<span class=\\'x\\'></span>';", 'x.ts');
  assert.deepEqual(found, ['i', 'karta', 'maleje', 'stolica', '{} z {}']);
});

test('replacement texts, "korekta" and "Sz" are visible, the searched text is not', () => {
  const found = visiblePolish("a = s.replace('Kamień', 'Żelazo'); b = s.replaceAll('tury', '<i title=\\'Sz\\'></i>'); "
    + "row('Auto-korekta'); c = `${n} Sz`;", 'x.ts');
  assert.deepEqual(found, ["<i title='Sz'></i>", 'Auto-korekta', '{} Sz', 'Żelazo']);
});

test('converted files keep no visible Polish literal outside the allow list', () => {
  const now = current();
  if (process.env.I18N_VISIBLE_WRITE) {
    // Nit 5 (Final Control r4): zapis przepisuje allow.json z bieżącego stanu i po cichu dopisywałby wyjątki poza diffem.
    // W CI zapis jest zablokowany, a każdy dopisany wpis jest wypisany na stderr (widoczny w logu i w diffie).
    if (process.env.CI) throw new Error('I18N_VISIBLE_WRITE jest zablokowane w CI (allow.json zmienia się tylko w diffie)');
    const before = JSON.parse(readFileSync(allowUrl, 'utf8'));
    for (const [file, texts] of Object.entries(now)) {
      for (const x of texts) if (!(before[file] ?? []).includes(x)) console.error(`I18N_VISIBLE_WRITE dopisuje ${file}: ${x}`);
    }
    writeFileSync(allowUrl, `${JSON.stringify(now, null, 1)}\n`);
  }
  const allow = JSON.parse(readFileSync(allowUrl, 'utf8'));
  const extra = Object.entries(now)
    .flatMap(([file, texts]) => texts.filter((x) => !(allow[file] ?? []).includes(x)).map((x) => `${file}: ${x}`));
  assert.deepEqual(extra, []);
});

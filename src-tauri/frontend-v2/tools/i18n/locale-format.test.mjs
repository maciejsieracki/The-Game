// R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231 (K3): number, date and sort locale depends on the UI language.
// PL keeps pl-PL, EN gets en-GB. The test bundles the pure TS module (same approach as i18n.test.mjs).
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { buildSync } from 'esbuild';
import { reverseI18n, loadMessages, LOCALE_MARK, OVERLAY_MARK } from '../i18n-overlay.mjs';

const dir = mkdtempSync(join(tmpdir(), 'civ-locale-'));
const out = join(dir, 'locale.mjs');
buildSync({
  entryPoints: [new URL('../../src/i18n/locale.ts', import.meta.url).pathname],
  bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent',
});
const { localeForLanguage, currentLocale, setLocaleLanguageSource, PL_LOCALE, EN_LOCALE } = await import(out);
rmSync(dir, { recursive: true, force: true });

// Sample names where order depends on the locale: in PL the L-stroke letter is a separate letter after L; in EN it sorts like L.
const NAMES = ['Łódź', 'Lublin', 'Zamość', 'Zakopane']; // i18n-allow: sort test data needs Polish letters to exercise PL collation

test('language PL -> pl-PL, EN -> en-GB, unknown language -> en-GB', () => {
  assert.equal(localeForLanguage('pl'), 'pl-PL');
  assert.equal(localeForLanguage('en'), 'en-GB');
  assert.equal(localeForLanguage('de'), 'en-GB');
  assert.equal(PL_LOCALE, 'pl-PL');
  assert.equal(EN_LOCALE, 'en-GB');
});

test('name sort depends on the language (PL: L-stroke after L; EN: like L)', () => {
  const sortWith = (lang) => [...NAMES].sort((a, b) => a.localeCompare(b, localeForLanguage(lang)));
  assert.deepEqual(sortWith('pl'), ['Lublin', 'Łódź', 'Zakopane', 'Zamość']); // i18n-allow: expected PL order
  assert.deepEqual(sortWith('en'), ['Łódź', 'Lublin', 'Zakopane', 'Zamość']); // i18n-allow: expected EN order
});

test('date with time: PL format (dd.mm.yyyy) differs from EN (dd/mm/yyyy) and matches Intl for each locale', () => {
  const d = new Date('2026-12-31T13:05:00Z');
  const opts = { dateStyle: 'short', timeStyle: 'short', timeZone: 'UTC' };
  const pl = d.toLocaleString(localeForLanguage('pl'), opts);
  const en = d.toLocaleString(localeForLanguage('en'), opts);
  assert.equal(pl, d.toLocaleString('pl-PL', opts));
  assert.equal(en, d.toLocaleString('en-GB', opts));
  assert.notEqual(pl, en);
  assert.match(pl, /31\.12\.2026/);
  assert.match(en, /31\/12\/2026/);
});

test('numbers: thousands separator depends on the language', () => {
  assert.equal((1234567).toLocaleString(localeForLanguage('en')), '1,234,567');
  assert.notEqual((1234567).toLocaleString(localeForLanguage('pl')), '1,234,567');
});

// K2: the locale follows the current language on every call (views read it at render time).
test('currentLocale reads the language on each call: a language change applies at the next render', () => {
  let language = 'pl';
  setLocaleLanguageSource(() => language);
  assert.equal(currentLocale(), 'pl-PL');
  language = 'en';
  assert.equal(currentLocale(), 'en-GB');
  assert.deepEqual([...NAMES].sort((a, b) => a.localeCompare(b, currentLocale())), ['Łódź', 'Lublin', 'Zakopane', 'Zamość']); // i18n-allow: expected EN order
  language = 'pl';
  assert.equal(currentLocale(), PL_LOCALE);
});

// K1: the former 'pl'/'pl-PL' literals of the views now call currentLocale() (no literal left there).
// scienceHubSnapshotLogic.ts and perfReport.ts take the narrow mark `// i18n-locale` (locale calls only, no overlay mark),
// so the visible-text gate does not scan their Polish era names / report labels (item 132 stays open).
const K1_SITES = [
  'src/ui/endScreen1E.ts', 'src/ui/saveLoadDialog.ts', 'src/ui/diploListHud.ts',
  'src/ui/cityPanel/k06a-fundament.ts', 'src/ui/cityPanel/k07b-p2.ts', 'src/ui/newGameFlow.ts',
  'src/ui/scienceHubSnapshotLogic.ts', 'src/ui/perfReport.ts',
];
const FE_SRC = new URL('../../src/', import.meta.url);

test('K1: each listed site takes its locale from currentLocale(), with no fixed pl/pl-PL literal left', () => {
  for (const file of K1_SITES) {
    const text = readFileSync(new URL(file.replace(/^src\//, ''), FE_SRC), 'utf8');
    assert.match(text, /currentLocale\(\)/, file);
    assert.doesNotMatch(text, /localeCompare\([^)]*, 'pl'\)|'pl-PL'/, file);
  }
});

// Guard: the overlay reverses only the locale calls of its exact forms, so the byte gates keep the pinned sha
// and a change elsewhere in the same file still changes the reversed text (the gate stays red).
test('overlay reverses exactly the locale calls to the pinned literals and keeps other changes visible', () => {
  const marked = [
    "import { currentLocale } from '../i18n'; // i18n-overlay",
    'const a = d.toLocaleString(currentLocale(), { dateStyle: "short" });',
    "const b = x.localeCompare(y.name, currentLocale());",
    'const c = q.trim().toLocaleLowerCase(currentLocale());',
    '',
  ].join('\n');
  const reversed = reverseI18n(marked, new Map());
  assert.equal(reversed, [
    "const a = d.toLocaleString('pl-PL', { dateStyle: \"short\" });",
    "const b = x.localeCompare(y.name, 'pl');",
    "const c = q.trim().toLocaleLowerCase('pl-PL');",
    '',
  ].join('\n'));
  const mutated = reverseI18n(marked.replace('const c', 'const extra = 1;\nconst c'), new Map());
  assert.notEqual(mutated, reversed);
  assert.match(mutated, /const extra = 1;/);
  // A call outside the exact forms (other locale argument) is not reversed.
  const other = reverseI18n("import { currentLocale } from '../i18n'; // i18n-overlay\nd.toLocaleString(getLocale());\n", new Map());
  assert.equal(other, 'd.toLocaleString(getLocale());\n');
});

// Narrow locale mark (R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231, addendum after r2): the mark must not contain the
// overlay mark, so the visible-text gate (which scans only overlay-marked files) skips these two files.
test('locale-only files carry the narrow mark, not the overlay mark, and the overlay still reverses their locale calls', () => {
  assert.equal(LOCALE_MARK.includes(OVERLAY_MARK), false);
  for (const file of ['src/ui/scienceHubSnapshotLogic.ts']) {
    const text = readFileSync(new URL(file.replace(/^src\//, ''), FE_SRC), 'utf8');
    assert.equal(text.includes(OVERLAY_MARK), false, file);
    assert.equal(text.includes(LOCALE_MARK), true, file);
    // Reversed text: the import line is gone and the locale call is the web literal again (no t() expansion here).
    const reversed = reverseI18n(text, new Map());
    assert.doesNotMatch(reversed, /i18n-locale|currentLocale/, file);
    assert.match(reversed, /localeCompare\(b\.name, 'pl'\)|toLocaleString\('pl-PL'\)/, file);
    // Guard: another change in the same file stays in the reversed text, so the byte gate stays red.
    const mutated = reverseI18n(text.replace(/\n(export )/, '\nconst zmianaTest = 1;\n$1'), new Map());
    assert.notEqual(mutated, reversed, file);
    assert.match(mutated, /const zmianaTest = 1;/, file);
  }
});

// src/ui/perfReport.ts also has t() texts (R-CLAUDE-D5-I18N-RAPORT-CZASOW), so its locale import carries the overlay mark.
test('perfReport has only the overlay mark and its locale call is reversed to the web literal', () => {
  const text = readFileSync(new URL('ui/perfReport.ts', FE_SRC), 'utf8');
  assert.equal(text.includes(OVERLAY_MARK), true);
  assert.equal(text.includes(LOCALE_MARK), false);
  const reversed = reverseI18n(text, loadMessages());
  assert.doesNotMatch(reversed, /currentLocale/);
  assert.match(reversed, /toLocaleString\('pl-PL'\)/);
});

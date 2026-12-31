// R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231 (K3): number, date and sort locale depends on the UI language.
// PL keeps pl-PL, EN gets en-GB. The test bundles the pure TS module (same approach as i18n.test.mjs).
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { buildSync } from 'esbuild';

const dir = mkdtempSync(join(tmpdir(), 'civ-locale-'));
const out = join(dir, 'locale.mjs');
buildSync({
  entryPoints: [new URL('../../src/i18n/locale.ts', import.meta.url).pathname],
  bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent',
});
const { localeForLanguage, PL_LOCALE, EN_LOCALE } = await import(out);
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

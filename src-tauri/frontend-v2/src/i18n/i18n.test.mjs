import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { buildSync } from 'esbuild';
import { FluentResource } from '@fluent/bundle';

// Bundle the pure core (TS) for Node; the .ftl files are read from the shared repo-level locales/.
const dir = mkdtempSync(join(tmpdir(), 'civ-i18n-'));
const out = join(dir, 'core.mjs');
buildSync({ entryPoints: [new URL('./core.ts', import.meta.url).pathname], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent' });
const { createI18n, sourcesFromGlob } = await import(out);
rmSync(dir, { recursive: true, force: true });

const localesDir = new URL('../../../../locales/', import.meta.url);
const glob = {};
for (const lang of readdirSync(localesDir)) {
  for (const f of readdirSync(new URL(`${lang}/`, localesDir)).filter((n) => n.endsWith('.ftl'))) {
    glob[`../../../../locales/${lang}/${f}`] = readFileSync(new URL(`${lang}/${f}`, localesDir), 'utf8');
  }
}
const sources = sourcesFromGlob(glob);

function keysOf(lang) {
  const keys = new Set();
  for (const text of Object.values(sources[lang])) for (const e of new FluentResource(text).body) if (e.id) keys.add(e.id);
  return keys;
}

function captureWarn(fn) {
  const orig = console.warn;
  const calls = [];
  console.warn = (...a) => calls.push(a.join(' '));
  try { fn(); } finally { console.warn = orig; }
  return calls;
}

test('pl and en translate with arguments and plurals', () => {
  const i = createI18n(sources, 'pl');
  assert.equal(i.language, 'pl');
  assert.equal(i.t('turn-counter', { turn: 5 }), 'Tura 5');
  assert.equal(i.t('units-count', { count: 1 }), '1 jednostka');
  assert.equal(i.t('units-count', { count: 3 }), '3 jednostki');
  assert.equal(i.t('units-count', { count: 5 }), '5 jednostek');
  i.setLanguage('en');
  assert.equal(i.t('turn-counter', { turn: 5 }), 'Turn 5');
  assert.equal(i.t('units-count', { count: 1 }), '1 unit');
  assert.equal(i.t('units-count', { count: 2 }), '2 units');
});

test('negotiation: system list, regional variant, unknown falls back to EN', () => {
  assert.equal(createI18n(sources, ['de-DE', 'pl-PL', 'en']).language, 'pl');
  assert.equal(createI18n(sources, 'en-GB').language, 'en');
  assert.equal(createI18n(sources, ['de', 'fr']).language, 'en');
  assert.equal(createI18n(sources, []).language, 'en');
});

test('missing key returns [key] and warns once', () => {
  const i = createI18n(sources, 'pl');
  const calls = captureWarn(() => {
    assert.equal(i.t('no-such-key'), '[no-such-key]');
    assert.equal(i.t('no-such-key'), '[no-such-key]');
  });
  assert.equal(calls.length, 1);
  assert.match(calls[0], /no-such-key/);
});

test('key missing in active language falls back to EN text', () => {
  const partial = { pl: { 'a.ftl': 'only-pl = tylko' }, en: { 'a.ftl': 'only-pl = only\nonly-en = english' } };
  const i = createI18n(partial, 'pl');
  assert.equal(i.t('only-en'), 'english');
  assert.equal(i.t('only-pl'), 'tylko');
});

test('language change notifies subscribers, only on real change; unsubscribe works', () => {
  const i = createI18n(sources, 'pl');
  const seen = [];
  const off = i.onLanguageChange((l) => seen.push(l));
  i.setLanguage('en');
  i.setLanguage('en-US');
  assert.deepEqual(seen, ['en']);
  off();
  i.setLanguage('pl');
  assert.deepEqual(seen, ['en']);
});

test('key parity pl <-> en', () => {
  assert.ok(sources.pl && sources.en);
  assert.deepEqual([...keysOf('pl')].sort(), [...keysOf('en')].sort());
  assert.ok(keysOf('pl').size > 0);
});

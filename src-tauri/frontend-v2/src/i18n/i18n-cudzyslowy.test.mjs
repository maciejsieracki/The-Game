// Guard for quote pairs and round brackets in locales (R-CLAUDE-D5-I18N-CUDZYSLOWY-SRC,
// extended by R-CLAUDE-D5-I18N-NAWIASY-SRC-20261224).
// Rule: a quote pair or a round bracket opened in a Fluent message must be closed inside that
// same message, because the code must not append the closing glyph to t()/tx() output.
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { buildSync } from 'esbuild';
import { FluentResource } from '@fluent/bundle';

// Bundle the pure core (TS) for Node, as the sibling i18n.test.mjs does.
const dir = mkdtempSync(join(tmpdir(), 'civ-i18n-cudzyslowy-'));
const out = join(dir, 'core.mjs');
buildSync({ entryPoints: [fileURLToPath(new URL('./core.ts', import.meta.url))], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent' });
const { createI18n } = await import(out);
rmSync(dir, { recursive: true, force: true });

const localesDir = new URL('../../../../locales/', import.meta.url);

/** Every .ftl file of every language, read from the shared repo-level locales/. */
function readLocales() {
  const files = [];
  for (const lang of readdirSync(localesDir).sort()) {
    for (const file of readdirSync(new URL(`${lang}/`, localesDir)).filter((n) => n.endsWith('.ftl')).sort()) {
      files.push({ lang, file, text: readFileSync(new URL(`${lang}/${file}`, localesDir), 'utf8') });
    }
  }
  return files;
}

/**
 * Collects the visible text of a message value (@fluent/bundle 0.19 AST: a string, or an
 * array of strings and placeable objects) as one string per sentence. Variable placeables
 * are dropped, so a pair split around `{ $label }` is still seen as one pair. Each variant
 * of a select expression is a sentence of its own.
 */
function textsOf(value, out) {
  if (typeof value === 'string') {
    out.push(value);
    return out;
  }
  let text = '';
  for (const part of value ?? []) {
    if (typeof part === 'string') text += part;
    else if (part.type === 'str') text += part.value;
    else if (part.type === 'select') for (const v of part.variants) textsOf(v.value, out);
  }
  out.push(text);
  return out;
}

/** Returns a description of the first quote or bracket problem in `text`, or null when all pairs are closed. */
function quoteProblem(text) {
  const stack = [];
  for (const ch of text) {
    if (ch === '«' || ch === '“' || ch === '„' || ch === '(') {
      stack.push(ch);
    } else if (ch === ')') {
      if (stack.length === 0) return '")" closes nothing';
      const open = stack.pop();
      if (open !== '(') return `")" closes "${open}"`;
    } else if (ch === '"') {
      // ASCII quotes open and close the same way: a pending ASCII or „ opener is closed by it.
      const top = stack[stack.length - 1];
      if (top === '"' || top === '„') stack.pop();
      else stack.push('"');
    } else if (ch === '»' || ch === '”') {
      if (stack.length === 0) return `"${ch}" closes nothing`;
      const open = stack.pop();
      const expected = open === '«' ? '»' : '”';
      if (ch !== expected) return `"${ch}" closes "${open}"`;
    }
  }
  return stack.length ? `"${stack[stack.length - 1]}" is never closed` : null;
}

/**
 * Explicit, reasoned exceptions: `lang/file:key` -> reason. Empty by design;
 * an entry needs a written reason and an owner decision.
 */
const EXCEPTIONS = new Map();

test('locales: every quote pair opened in a message is closed in the same message', () => {
  const problems = [];
  for (const { lang, file, text } of readLocales()) {
    for (const entry of new FluentResource(text).body) {
      const patterns = [];
      if (entry.value != null) patterns.push({ slot: '', value: entry.value });
      for (const [name, value] of Object.entries(entry.attributes ?? {})) patterns.push({ slot: `.${name}`, value });
      for (const { slot, value } of patterns) {
        for (const sentence of textsOf(value, [])) {
          const problem = quoteProblem(sentence);
          const id = `${lang}/${file}:${entry.id}${slot}`;
          if (problem && !EXCEPTIONS.has(id)) problems.push(`${id}: ${problem}`);
        }
      }
    }
  }
  assert.equal(problems.length, 0, `quote pairs not closed inside their message:\n  ${problems.join('\n  ')}`);
});

test('quoteProblem: round brackets are paired inside one message', () => {
  assert.equal(quoteProblem('Za malo zlota (0/120)'), null);
  assert.equal(quoteProblem('(see "Buildings" in the breakdown below) and cap.'), null);
  assert.equal(quoteProblem('Regen = % of max (balance parameter, see "Replenishment" above) x.'), null);
  assert.match(quoteProblem('Za malo zlota ('), /never closed/);
  assert.match(quoteProblem('Za malo zlota (0/120'), /never closed/);
  assert.match(quoteProblem('stray)'), /closes nothing/);
  assert.match(quoteProblem('(a „b)'), /closes/);
});

test('quoteProblem: detects an unclosed or mismatched pair and accepts the used styles', () => {
  assert.equal(quoteProblem('Nadpisać istniejący zapis «»?'), null);
  assert.equal(quoteProblem('Overwrite the existing save "X"?'), null);
  assert.equal(quoteProblem('button “Found city” here'), null);
  assert.equal(quoteProblem('przycisku „Traktat handlowy"'), null);
  assert.match(quoteProblem('Nadpisać istniejący zapis «'), /never closed/);
  assert.match(quoteProblem('Overwrite the existing save "X'), /never closed/);
  assert.match(quoteProblem('stray »'), /closes nothing/);
  assert.match(quoteProblem('«X”'), /closes/);
});

const sources = {};
for (const { lang, file, text } of readLocales()) (sources[lang] ??= {})[file] = text;

test('sld-overwrite-1: PL output is unchanged and the label is inside the locale', () => {
  const label = 'Zapis Łódź "1" {x}';
  const pl = createI18n(sources, 'pl');
  const text = pl.t('sld-overwrite-1', { label });
  assert.equal(text, `Nadpisać istniejący zapis «${label}»?`);
  assert.equal(text, 'Nadpisać istniejący zapis «' + label + '»?');
  assert.doesNotMatch(text, /[\u2068\u2069]/);
});

test('sld-overwrite-1: EN closes the quote pair inside the locale', () => {
  const en = createI18n(sources, 'en');
  assert.equal(en.t('sld-overwrite-1', { label: 'X' }), 'Overwrite the existing save “X”?');
});

test('bmhd-technologia: PL output is unchanged and EN closes its quote pair', () => {
  const label = 'Żelazo "II" {y}';
  assert.equal(createI18n(sources, 'pl').t('bmhd-technologia', { techLabel: label }), 'Technologia: «' + label + '»');
  assert.equal(createI18n(sources, 'en').t('bmhd-technologia', { techLabel: 'Iron' }), 'Technology: “Iron”');
});

test('mlo-save-label: PL output is unchanged and EN uses curly quotes', () => {
  const label = 'Zapis „Ó” {z}';
  assert.equal(createI18n(sources, 'pl').t('mlo-save-label', { label }), '«' + label + '»');
  assert.equal(createI18n(sources, 'en').t('mlo-save-label', { label: 'Autosave' }), '“Autosave”');
});

test('dnml-zamknij-to-okno-i: the closing quote lives in the locale, PL output is unchanged', () => {
  const label = 'Traktat handlowy';
  assert.equal(
    createI18n(sources, 'pl').t('dnml-zamknij-to-okno-i', { label }),
    label + ' — zamknij to okno i użyj przycisku „' + label + '"',
  );
  assert.equal(
    createI18n(sources, 'en').t('dnml-zamknij-to-okno-i', { label: 'Trade treaty' }),
    'Trade treaty — close this window and use the button “Trade treaty”',
  );
});

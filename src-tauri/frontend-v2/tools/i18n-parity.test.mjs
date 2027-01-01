/**
 * i18n-parity.test.mjs: `locales/pl` and `locales/en` keep the same messages, attributes, variables and plural
 * categories, the Fluent sources parse without Junk, and the literal `t()` calls in `src/` pass exactly the
 * variables their messages use (R-CLAUDE-D5-I18N-EN-PRZEGLAD-20261223, criteria K1-K4).
 *
 * Equal key counts prove nothing about names and variables, so each check compares content. Fluent drops a
 * broken message silently at runtime (`FluentResource` skips it), so the parser check parses every entry alone.
 * Exceptions live in `i18n-parity.exceptions.json` next to this file; each needs a reason, and an exception
 * that no longer matches anything fails the test, so the list cannot go stale.
 */
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { FluentBundle, FluentResource } from '@fluent/bundle';
import ts from 'typescript';

export const LOCALES = fileURLToPath(new URL('../../../locales/', import.meta.url));
export const SRC = fileURLToPath(new URL('../src/', import.meta.url));
export const EXCEPTIONS = JSON.parse(readFileSync(new URL('./i18n-parity.exceptions.json', import.meta.url), 'utf8'));
/** CLDR plural categories a count selector must cover in each language. */
export const REQUIRED_PLURALS = { pl: ['one', 'few', 'many', 'other'], en: ['one', 'other'] };
const PLURAL_CATEGORIES = new Set(['zero', 'one', 'two', 'few', 'many', 'other']);
/** A selector key that is an exact number, e.g. `[1]`; it matches one value and names no CLDR category. */
const NUMERIC_KEY = /^-?\d+(\.\d+)?$/;
/** Only English has `data.ftl`: Polish shows the Rust catalog data as it is, so these keys have no pl twin. */
const DATA_FILE = 'data.ftl';
const LANGS = ['en', 'pl'];
/** A top-level entry starts at column 0; indented lines and a `}` at column 0 continue the entry. */
const ENTRY_START = /^(-?[A-Za-z][A-Za-z0-9_-]*)\s*=/;
const TRANSLATORS = new Set(['t', 'tx', 'i18nT']);

/** Reads every `.ftl` file of `en` and `pl` under `root`. */
export function readLocales(root = LOCALES) {
  const out = {};
  for (const lang of LANGS) {
    const dir = join(root, lang);
    out[lang] = readdirSync(dir).filter((f) => f.endsWith('.ftl')).sort()
      .map((file) => ({ file, text: readFileSync(join(dir, file), 'utf8') }));
  }
  return out;
}

/** Splits one language into entries; each entry must parse alone into exactly one message or term of its id. */
export function parseLocale(files) {
  const entries = new Map();
  const problems = [];
  for (const { file, text } of files) {
    let cur = null;
    const blocks = [];
    text.split('\n').forEach((line, i) => {
      if (line.trim() === '') { if (cur) cur.lines.push(line); return; }
      if (/^[ \t}]/.test(line)) {
        if (cur) cur.lines.push(line);
        else problems.push(`K4 ${file}:${i + 1} Junk: ${line.trim().slice(0, 60)}`);
        return;
      }
      cur = null;
      if (line.startsWith('#')) return;
      const m = ENTRY_START.exec(line);
      if (m) { cur = { id: m[1], line: i + 1, lines: [line] }; blocks.push(cur); return; }
      problems.push(`K4 ${file}:${i + 1} Junk: ${line.trim().slice(0, 60)}`);
    });
    for (const b of blocks) {
      const body = new FluentResource(b.lines.join('\n')).body;
      if (body.length !== 1 || body[0].id !== b.id) {
        problems.push(`K4 ${file}:${b.line} ${b.id}: błąd składni (wpis pominięty przez parser)`);
        continue;
      }
      if (entries.has(b.id)) {
        problems.push(`K4 ${b.id}: zdublowany klucz (${entries.get(b.id).file}:${entries.get(b.id).line} i ${file}:${b.line})`);
        continue;
      }
      entries.set(b.id, { id: b.id, file, line: b.line, value: body[0].value, attributes: body[0].attributes });
    }
  }
  return { entries, problems };
}

/** Variable names used by a pattern, nested selectors and term arguments included. */
export function varsOf(node, out = new Set()) {
  if (Array.isArray(node)) node.forEach((n) => varsOf(n, out));
  else if (node && typeof node === 'object') {
    if (node.type === 'var') out.add(node.name);
    else if (node.type === 'select') { varsOf(node.selector, out); node.variants.forEach((v) => varsOf(v.value, out)); }
    else if (node.type === 'func' || node.type === 'term') node.args.forEach((a) => varsOf(a, out));
    else if (node.type === 'narg') varsOf(node.value, out);
  }
  return out;
}

/** Every select expression of a pattern, in document order. */
export function selectsOf(node, out = []) {
  if (Array.isArray(node)) node.forEach((n) => selectsOf(n, out));
  else if (node && typeof node === 'object' && node.type === 'select') {
    out.push(node);
    node.variants.forEach((v) => selectsOf(v.value, out));
  }
  return out;
}

const keyName = (k) => (k.type === 'num' ? String(k.value) : k.value);
const patternsOf = (entry) => [entry.value, ...Object.values(entry.attributes)].filter((p) => p !== null);
const messageVars = (entry) => {
  const out = new Set();
  patternsOf(entry).forEach((p) => varsOf(p, out));
  return out;
};
const sorted = (set) => [...set].sort().join(', ');

/** K1-K4 over `root`/{en,pl}. Returns the violations; an empty list means parity holds. */
export function checkParity(root = LOCALES, exceptions = EXCEPTIONS) {
  const violations = [];
  const files = readLocales(root);
  const parsed = Object.fromEntries(LANGS.map((lang) => [lang, parseLocale(files[lang])]));
  for (const lang of LANGS) violations.push(...parsed[lang].problems);
  if (files.pl.some((f) => f.file === DATA_FILE)) violations.push('K1 pl/data.ftl: tylko en ma wyjątek data.ftl');

  // K4: the Fluent runtime itself must accept each language without duplicate ids across files.
  for (const lang of LANGS) {
    const bundle = new FluentBundle(lang, { useIsolating: false });
    for (const { file, text } of files[lang]) {
      for (const err of bundle.addResource(new FluentResource(text))) violations.push(`K4 ${lang}/${file}: ${err.message}`);
    }
  }

  const en = parsed.en.entries;
  const pl = parsed.pl.entries;
  // K1: keys, attributes and value presence. English-only keys are allowed only from data.ftl.
  for (const [id, e] of pl) if (!en.has(id)) violations.push(`K1 ${id}: tylko w pl (${e.file}:${e.line})`);
  for (const [id, e] of en) if (!pl.has(id) && e.file !== DATA_FILE) violations.push(`K1 ${id}: tylko w en (${e.file}:${e.line})`);
  for (const [id, p] of pl) {
    const e = en.get(id);
    if (!e) continue;
    const pa = sorted(Object.keys(p.attributes));
    const ea = sorted(Object.keys(e.attributes));
    if (pa !== ea) violations.push(`K1 ${id}: atrybuty pl [${pa}] a en [${ea}]`);
    if ((p.value === null) !== (e.value === null)) violations.push(`K1 ${id}: wartość istnieje tylko w jednym języku`);
    // K2: the same variables in the whole message, and the same variables in the default variant of each select.
    const pv = sorted(messageVars(p));
    const ev = sorted(messageVars(e));
    if (pv !== ev) violations.push(`K2 ${id}: zmienne pl {${pv}} a en {${ev}}`);
    const ps = selectsOf(patternsOf(p));
    const es = selectsOf(patternsOf(e));
    if (ps.length !== es.length) violations.push(`K2 ${id}: selektorów pl ${ps.length}, en ${es.length}`);
    ps.forEach((s, i) => {
      const other = es[i];
      if (other && sorted(varsOf(s.selector)) !== sorted(varsOf(other.selector))) {
        violations.push(`K2 ${id}: selektor pl {${sorted(varsOf(s.selector))}} a en {${sorted(varsOf(other.selector))}}`);
      }
    });
  }
  // K2 per language: every variant uses what the default variant uses; count selectors cover the CLDR categories.
  const used = new Set();
  for (const lang of LANGS) {
    for (const [id, e] of parsed[lang].entries) {
      for (const s of selectsOf(patternsOf(e))) {
        const def = sorted(varsOf(s.variants[s.star].value));
        for (const v of s.variants) {
          if (sorted(varsOf(v.value)) !== def) {
            violations.push(`K2 ${lang}:${id}: wariant [${keyName(v.key)}] ma zmienne {${sorted(varsOf(v.value))}}, domyślny {${def}}`);
          }
        }
        // A count selector names CLDR categories. `[1] … *[other]` matches exact numbers only and names no category:
        // it breaks K2 unless an exception with a reason names it (`<lang>:<id>:numeric`), so the exception is visible.
        const keys = s.variants.map((v) => keyName(v.key));
        const categorical = keys.some((k) => PLURAL_CATEGORIES.has(k) && k !== 'other');
        if (!categorical) {
          if (!keys.some((k) => NUMERIC_KEY.test(k))) continue;
          const ex = `${lang}:${id}:numeric`;
          if (exceptions[ex] !== undefined) used.add(ex);
          else violations.push(`K2 ${lang}:${id}: selektor liczbowy [${keys.join(', ')}] bez kategorii CLDR (wymagane: ${REQUIRED_PLURALS[lang].join(', ')})`);
          continue;
        }
        for (const cat of REQUIRED_PLURALS[lang]) {
          if (keys.includes(cat)) continue;
          const ex = `${lang}:${id}:${cat}`;
          if (exceptions[ex] !== undefined) used.add(ex);
          else violations.push(`K2 ${lang}:${id}: brak kategorii liczebnikowej [${cat}] (wymagane: ${REQUIRED_PLURALS[lang].join(', ')})`);
        }
      }
    }
  }
  for (const [ex, reason] of Object.entries(exceptions)) {
    if (typeof reason !== 'string' || reason.trim() === '') violations.push(`K2 wyjątek ${ex}: brak uzasadnienia`);
    else if (!used.has(ex)) violations.push(`K2 wyjątek ${ex}: nieaktualny (nic już nie wymaga wyjątku)`);
  }
  return violations;
}

/**
 * K3: literal `t('key', { … })` calls in `src/` pass exactly the variables the value of `key` uses, in every
 * language. Keys built at runtime and argument objects with spreads are not provable; they are counted, not checked.
 */
export function checkCode(srcDir = SRC, root = LOCALES) {
  const files = readLocales(root);
  const messages = Object.fromEntries(LANGS.map((lang) => [lang, parseLocale(files[lang]).entries]));
  const violations = [];
  const unchecked = [];
  let checked = 0;
  const walk = (dir) => readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
  for (const file of walk(srcDir).filter((f) => f.endsWith('.ts') && !f.includes('.test.')).sort()) {
    const rel = file.slice(srcDir.length);
    const sf = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
    const visit = (node) => {
      if (ts.isCallExpression(node)) {
        const callee = node.expression;
        const isTranslator = (ts.isIdentifier(callee) && TRANSLATORS.has(callee.text))
          || (ts.isPropertyAccessExpression(callee) && callee.name.text === 't');
        const where = `${rel}:${sf.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;
        if (isTranslator && node.arguments.length > 0) {
          const [keyArg, argsArg] = node.arguments;
          if (!ts.isStringLiteralLike(keyArg)) unchecked.push(`${where} klucz dynamiczny`);
          else {
            const key = keyArg.text;
            const passed = new Set();
            let provable = true;
            if (argsArg && ts.isObjectLiteralExpression(argsArg)) {
              for (const p of argsArg.properties) {
                if (ts.isShorthandPropertyAssignment(p)) passed.add(p.name.text);
                else if (ts.isPropertyAssignment(p) && (ts.isIdentifier(p.name) || ts.isStringLiteralLike(p.name))) passed.add(p.name.text);
                else provable = false;
              }
            } else if (argsArg) provable = false;
            if (!provable) unchecked.push(`${where} t('${key}'): argumenty nieliterale`);
            else {
              checked++;
              for (const lang of LANGS) {
                const entry = messages[lang].get(key);
                if (!entry) { violations.push(`K3 ${where} t('${key}'): brak klucza w ${lang}`); continue; }
                if (entry.value === null) { violations.push(`K3 ${where} t('${key}'): ${lang} ma tylko atrybuty`); continue; }
                const need = varsOf(entry.value);
                for (const v of need) if (!passed.has(v)) violations.push(`K3 ${where} t('${key}') [${lang}]: brak zmiennej $${v}`);
                for (const v of passed) if (!need.has(v)) violations.push(`K3 ${where} t('${key}') [${lang}]: zmienna ${v} nieużywana w komunikacie`);
              }
            }
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
  }
  return { violations, checked, unchecked };
}

function mutated(mutate) {
  const dir = mkdtempSync(join(tmpdir(), 'i18n-parity-'));
  try {
    cpSync(LOCALES, dir, { recursive: true });
    mutate(dir);
    return dir;
  } catch (err) {
    rmSync(dir, { recursive: true, force: true });
    throw err;
  }
}
function edit(dir, lang, file, change) {
  const path = join(dir, lang, file);
  writeFileSync(path, change(readFileSync(path, 'utf8')));
}

test('real locales keep parity: keys, attributes, variables, plural categories, no Junk', (t) => {
  const violations = checkParity();
  const files = Object.values(readLocales()).flat().length;
  t.diagnostic(`plików .ftl (en+pl): ${files}; wyjątków K2: ${Object.keys(EXCEPTIONS).length}`);
  assert.deepEqual(violations, []);
});

test('real front sources pass exactly the variables their literal keys use (K3)', (t) => {
  const { violations, checked, unchecked } = checkCode();
  t.diagnostic(`sprawdzone wywołania t/tx/i18nT z literalnym kluczem: ${checked}; niesprawdzone: ${unchecked.length}`);
  for (const u of unchecked) t.diagnostic(`niesprawdzone: ${u}`);
  assert.deepEqual(violations, []);
});

test('mutation: a key removed from en is reported (K1)', () => {
  const dir = mutated((d) => edit(d, 'en', 'common.ftl', (s) => s.replace(/^turn-counter = .*\n/m, '')));
  try {
    const v = checkParity(dir);
    assert.ok(v.some((x) => x.startsWith('K1 turn-counter: tylko w pl')), v.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('mutation: a variable dropped from one plural variant of en is reported (K2)', () => {
  const dir = mutated((d) => edit(d, 'en', 'common.ftl', (s) => s.replace('[one] { $count } unit', '[one] unit')));
  try {
    const v = checkParity(dir);
    assert.ok(v.some((x) => x.startsWith('K2 en:units-count: wariant [one]')), v.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('mutation: a new en-only key outside data.ftl is reported (K1)', () => {
  const dir = mutated((d) => edit(d, 'en', 'common.ftl', (s) => `${s}probe-en-only = Probe\n`));
  try {
    const v = checkParity(dir);
    assert.ok(v.some((x) => x.startsWith('K1 probe-en-only: tylko w en')), v.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('en-only key inside en/data.ftl is the allowed exception (K1)', () => {
  const dir = mutated((d) => edit(d, 'en', 'data.ftl', (s) => `${s}data-probe-en = Probe\n`));
  try {
    const v = checkParity(dir);
    assert.ok(!v.some((x) => x.includes('data-probe-en')), v.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('mutation: a new pl-only key is reported (K1)', () => {
  const dir = mutated((d) => edit(d, 'pl', 'common.ftl', (s) => `${s}probe-pl-only = Próba\n`));
  try {
    const v = checkParity(dir);
    assert.ok(v.some((x) => x.startsWith('K1 probe-pl-only: tylko w pl')), v.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('mutation: a pl/data.ftl file is reported (K1 exception is en-only)', () => {
  const dir = mutated((d) => writeFileSync(join(d, 'pl', 'data.ftl'), 'data-probe-pl = Próba\n'));
  try {
    const v = checkParity(dir);
    assert.ok(v.some((x) => x.startsWith('K1 pl/data.ftl')), v.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('mutation: a missing CLDR category in pl is reported (K2)', () => {
  const dir = mutated((d) => edit(d, 'pl', 'common.ftl', (s) => s.replace('    [few] { $count } jednostki\n', '')));
  try {
    const v = checkParity(dir);
    assert.ok(v.some((x) => x.startsWith('K2 pl:units-count: brak kategorii liczebnikowej [few]')), v.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('mutation: a numeric-only count selector without an exception is reported (K2)', () => {
  const dir = mutated((d) => edit(d, 'pl', 'common.ftl', (s) => `${s}probe-num = { $n ->\n    [1] jeden\n   *[other] inne\n  }\n`));
  try {
    const v = checkParity(dir);
    assert.ok(v.some((x) => x.startsWith('K2 pl:probe-num: selektor liczbowy')), v.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('mutation: a broken message in pl is reported as Junk or a syntax error (K4)', () => {
  const dir = mutated((d) => edit(d, 'pl', 'common.ftl', (s) => `${s}bad-key = { $x\n`));
  try {
    const v = checkParity(dir);
    assert.ok(v.some((x) => x.includes('bad-key') && x.startsWith('K4')), v.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('mutation: a key duplicated across files of one language is reported (K4)', () => {
  const dir = mutated((d) => edit(d, 'en', 'menu.ftl', (s) => `${s}turn-counter = Turn { $turn }\n`));
  try {
    const v = checkParity(dir);
    assert.ok(v.some((x) => x.startsWith('K4 turn-counter: zdublowany klucz')), v.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('mutation: a message value with a changed variable name is reported (K2 and K3)', () => {
  const dir = mutated((d) => edit(d, 'en', 'common.ftl', (s) => s.replace('Turn { $turn }', 'Turn { $tur }')));
  const src = mkdtempSync(join(tmpdir(), 'i18n-parity-src-'));
  try {
    mkdirSync(join(src, 'ui'), { recursive: true });
    writeFileSync(join(src, 'ui', 'probe.ts'), "export const a = () => t('turn-counter', { turn: 1 });\n");
    assert.ok(checkParity(dir).some((x) => x.startsWith('K2 turn-counter: zmienne')));
    assert.ok(checkCode(src, dir).violations.some((x) => x.includes("brak zmiennej $tur")));
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(src, { recursive: true, force: true });
  }
});

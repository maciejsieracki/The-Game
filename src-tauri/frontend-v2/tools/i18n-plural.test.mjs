/**
 * i18n-plural.test.mjs: guard of the "plural" entries of i18n-web-divergence.json (R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223,
 * Final Control R2 point 3) and mutations of the overlay that expands them.
 *
 * Rules for each plural entry: a reason; `value` is the locales/pl text (one line, whitespace collapsed); the web text
 * `webValue` shows the same variables; every variant of the locale text differs from the web text only in the words listed in
 * `changedWords` (the list is exact: a listed word must really change, and no other word may change); the entry's key is
 * used by a file with the overlay mark; each `<nazwa>Num` selector is used in the locale only as a selector.
 */
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { FluentBundle, FluentResource } from '@fluent/bundle';
import { loadMessages, OVERLAY_MARK, pinnedBytes, reverseI18n } from './i18n-overlay.mjs';

const LOCALES = new URL('../../../locales/', import.meta.url);
const SRC = new URL('../src/', import.meta.url);
export const DIVERGENCE = JSON.parse(readFileSync(new URL('./i18n-web-divergence.json', import.meta.url), 'utf8'));

/** Sample number per CLDR category of pl (the variant text is rendered with it). */
const SAMPLE = { one: 1, few: 2, many: 5, other: 1.5 };
const CATEGORIES = Object.keys(SAMPLE);

/** Raw text of `key` in `root/<lang>/*.ftl` (all lines of the message), or null. */
export function ftlRaw(key, lang, root = LOCALES) {
  const dir = new URL(`${lang}/`, root);
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.ftl')).sort()) {
    const lines = readFileSync(new URL(file, dir), 'utf8').split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].startsWith(`${key} = `)) continue;
      let text = lines[i].slice(key.length + 3);
      for (let j = i + 1; j < lines.length && /^\s+\S/.test(lines[j]); j++) text += `\n${lines[j]}`;
      return text;
    }
  }
  return null;
}

/** The value as the divergence file declares it: one line, whitespace around line breaks collapsed. */
export const oneLine = (text) => text.replace(/\s*\n\s*/g, ' ').trim();

/** Uses of `name` in a parsed pattern: plain references and selects on it (the selector is counted apart). */
function refs(node, name, acc = { vars: 0, selects: 0 }) {
  if (Array.isArray(node)) {
    for (const n of node) refs(n, name, acc);
  } else if (node !== null && typeof node === 'object') {
    if (node.type === 'var' && node.name === name) acc.vars += 1;
    if (node.type === 'select') {
      if (node.selector?.type === 'var' && node.selector.name === name) acc.selects += 1;
      for (const v of node.variants) refs(v.value, name, acc);
    } else {
      for (const k of Object.keys(node)) if (k !== 'type') refs(node[k], name, acc);
    }
  }
  return acc;
}

/** Fluent variables written in a text (`{ $x }`), as a sorted unique list. */
const varsOf = (text) => [...new Set([...text.matchAll(/\{ \$(\w+) \}/g)].map((m) => m[1]))].sort();

/** Words of `text` with the placeholders replaced by their text, one token per word. */
const tokens = (text) => text.split(/\s+/).filter(Boolean);

/** Words of `a` that are not part of a longest common subsequence with `b` (word level). */
function unmatched(a, b) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
    dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  }
  const out = new Set();
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) { out.add(a[i]); i++; } else j++;
  }
  while (i < n) out.add(a[i++]);
  return out;
}

/** Every `Num` selector of the entry, with the displayed variable of the same name without `Num`. */
const selectorsOf = (entry) => entry.selectors;

/** The key is used by a file of src/ that has the overlay mark, with the key as a string literal. */
function usedInOverlay(key, srcRoot = SRC) {
  const walk = (dir) => readdirSync(dir).flatMap((n) => {
    const p = new URL(`${n}${statSync(new URL(`${n}`, dir)).isDirectory() ? '/' : ''}`, dir);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
  return walk(srcRoot).filter((p) => p.pathname.endsWith('.ts') && !p.pathname.endsWith('.test.ts')).some((p) => {
    const text = readFileSync(p, 'utf8');
    return text.includes(OVERLAY_MARK) && text.includes(`'${key}'`);
  });
}

/**
 * Violations of the plural guard for every entry of `div` (empty list = all rules hold).
 * `root` is a `locales/` directory; `srcRoot` a `src/` directory (the usage rule).
 */
export function pluralViolations(root = LOCALES, div = DIVERGENCE, srcRoot = SRC) {
  const out = [];
  for (const e of div.entries.filter((x) => x.kind === 'plural')) {
    const where = `${e.lang}:${e.key}`;
    if (typeof e.reason !== 'string' || e.reason.trim().length < 40) out.push(`plural ${where}: brak uzasadnienia`);
    if (e.lang !== 'pl') out.push(`plural ${where}: odmiana dotyczy tylko pl`);
    if (!Array.isArray(e.selectors) || e.selectors.length === 0 || !e.selectors.every((s) => /Num$/.test(s))) {
      out.push(`plural ${where}: selectors musi być niepustą listą nazw <nazwa>Num`);
      continue;
    }
    const raw = ftlRaw(e.key, 'pl', root);
    if (raw === null) { out.push(`plural ${where}: brak klucza w locales/pl`); continue; }
    if (oneLine(raw) !== e.value) out.push(`plural ${where}: wartość w locales/pl (${oneLine(raw)}) różni się od zadeklarowanej (${e.value})`);
    const ast = new FluentResource(`${e.key} = ${raw}`).body[0].value;
    for (const s of selectorsOf(e)) {
      const r = refs(ast, s);
      if (r.selects !== 1 || r.vars !== 0) out.push(`plural ${where}: $${s} nie jest wyłącznie selektorem w locales (select ${r.selects}, odwołania ${r.vars})`);
    }
    if (JSON.stringify(varsOf(e.webValue)) !== JSON.stringify(varsOf(e.value))) {
      out.push(`plural ${where}: zmienne webValue [${varsOf(e.webValue)}] a value [${varsOf(e.value)}]`);
    }
    // Every combination of forms, rendered by the real bundle, against the web text. Placeholders are the same on both sides.
    const webBundle = new FluentBundle('pl', { useIsolating: false });
    webBundle.addResource(new FluentResource(`${e.key} = ${e.webValue}`));
    const localeBundle = new FluentBundle('pl', { useIsolating: false });
    localeBundle.addResource(new FluentResource(`${e.key} = ${raw}`));
    const vars = [...new Set([...varsOf(e.webValue), ...varsOf(e.value)])];
    const combos = e.selectors.reduce((acc, s) => acc.flatMap((c) => CATEGORIES.map((cat) => ({ ...c, [s]: cat }))), [{}]);
    const changed = new Set();
    for (const combo of combos) {
      const args = {};
      for (const v of vars) args[v] = ' X ';
      for (const s of e.selectors) {
        const n = SAMPLE[combo[s]];
        args[s] = n;
        args[s.slice(0, -'Num'.length)] = String(n);
      }
      const errs = [];
      const web = tokens(webBundle.formatPattern(webBundle.getMessage(e.key).value, args, errs));
      const got = tokens(localeBundle.formatPattern(localeBundle.getMessage(e.key).value, args, errs));
      if (errs.length) out.push(`plural ${where}: błąd Fluent ${errs.map(String).join('; ')}`);
      for (const w of unmatched(web, got)) changed.add(w);
    }
    const declared = new Set(e.changedWords);
    const extra = [...changed].filter((w) => !declared.has(w));
    const stale = [...declared].filter((w) => !changed.has(w));
    if (extra.length) out.push(`plural ${where}: zmieniono słowa spoza listy changedWords: ${extra.join(', ')}`);
    if (stale.length) out.push(`plural ${where}: słowa z changedWords nie zmieniają się (wpis nieaktualny): ${stale.join(', ')}`);
    if (!usedInOverlay(e.key, srcRoot)) out.push(`plural ${where}: klucz nieużywany w pliku z ${OVERLAY_MARK} (wpis martwy)`);
  }
  return out;
}

test('odmiana: wszystkie wpisy plural spełniają reguły strażnika (powód, wartość, zmienne, dokładna lista zmienionych słów, użycie)', () => {
  const v = pluralViolations();
  assert.deepEqual(v, [], v.join('\n'));
});

test('inflection: there are 54 plural divergence entries (48 from the list (k04c/k04d borderradius removed, R-CLAUDE-D5-TEKSTY-K04CD): 52 minus two gainslots, W2, plus 2 bonus keys, objection 1 of defence r5, plus the building counter and the trade label, plus hex-liczba and cac-garrison-units-count from R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225), each has a Num selector', () => {
  const plural = DIVERGENCE.entries.filter((e) => e.kind === 'plural');
  assert.equal(plural.length, 54);
  assert.ok(plural.every((e) => e.selectors.length >= 1));
});

/** A copy of the locales (pl and en) in a temporary directory; `change` edits the pl file text. */
function copyLocales(change) {
  const dir = mkdtempSync(join(tmpdir(), 'plural-'));
  cpSync(new URL('pl/', LOCALES), join(dir, 'pl'), { recursive: true });
  cpSync(new URL('en/', LOCALES), join(dir, 'en'), { recursive: true });
  const root = new URL(`file://${dir}/`);
  change(dir);
  return { root, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

/** Replaces `from` by `to` in the pl file that holds `key`. */
function editKey(dir, key, from, to) {
  for (const f of readdirSync(join(dir, 'pl'))) {
    const p = join(dir, 'pl', f);
    const text = readFileSync(p, 'utf8');
    if (text.includes(`${key} = `)) {
      const at = text.indexOf(`${key} = `);
      const end = text.indexOf('\n', at + 1);
      const block = text.slice(at, end === -1 ? undefined : end);
      assert.ok(block.includes(from) || text.slice(at).includes(from), `${key}: brak „${from}”`);
      writeFileSync(p, text.slice(0, at) + text.slice(at).replace(from, to));
      return;
    }
  }
  throw new Error(`brak klucza ${key}`);
}

test('mutacja: zmiana innego słowa zdania (poza listą changedWords) czerwieni wpis z nazwą klucza', () => {
  const c = copyLocales((dir) => editKey(dir, 'dddy-wymiana-co-ture-przez', 'Wymiana co turę', 'Wymiany co turę'));
  try {
    const v = pluralViolations(c.root);
    assert.ok(v.some((x) => x.includes('dddy-wymiana-co-ture-przez') && x.includes('Wymiany')), v.join('\n'));
  } finally { c.cleanup(); }
});

test('mutacja: słowo dopisane do changedWords, którego odmiana nie zmienia, czerwieni (lista nieaktualna)', () => {
  const div = structuredClone(DIVERGENCE);
  const entry = div.entries.find((e) => e.key === 'dtbt-wybierz-czas-umowy-od');
  entry.changedWords = [...entry.changedWords, 'czas'];
  const v = pluralViolations(LOCALES, div);
  assert.ok(v.some((x) => x.includes('dtbt-wybierz-czas-umowy-od') && x.includes('czas')), v.join('\n'));
});

test('mutacja: wartość w locales różna od zadeklarowanej czerwieni', () => {
  const c = copyLocales((dir) => editKey(dir, 'hd-duza-liczba-osiedla-miast', 'Duża liczba', 'Duża ilość'));
  try {
    const v = pluralViolations(c.root);
    assert.ok(v.some((x) => x.includes('hd-duza-liczba-osiedla-miast') && x.includes('różni się')), v.join('\n'));
  } finally { c.cleanup(); }
});

test('mutacja: wpis bez powodu czerwieni', () => {
  const div = structuredClone(DIVERGENCE);
  div.entries.find((e) => e.key === 'hd-duza-liczba-osiedla-miast').reason = 'za krótki';
  const v = pluralViolations(LOCALES, div);
  assert.ok(v.some((x) => x.includes('hd-duza-liczba-osiedla-miast') && x.includes('uzasadnienia')), v.join('\n'));
});

test('mutacja: klucz bez użycia w pliku z nakładką (wpis martwy) czerwieni', () => {
  const div = structuredClone(DIVERGENCE);
  // A plural entry whose key no overlay file uses (copy of a real entry under another key with a locale text of its own).
  div.entries.push({ ...structuredClone(div.entries.find((e) => e.key === 'hd-duza-liczba-osiedla-miast')), key: 'hd-duza-liczba-osiedla-miast-nieuzyty' });
  const v = pluralViolations(LOCALES, div);
  assert.ok(v.some((x) => x.includes('hd-duza-liczba-osiedla-miast-nieuzyty')), v.join('\n'));
});

const SNIPPET = (call) => `import { t } from '../i18n'; ${OVERLAY_MARK}\nexport const a = (n: number) => \`\${${call}}\`;\n`;

test('nakładka: klucz plural z argumentem <nazwa> i <nazwa>Num rozwija się do webValue (Num tylko wybiera formę)', () => {
  const src = SNIPPET("t('ng-city-limit-opt', { count: String(n), countNum: n })");
  assert.equal(pinnedBytes(Buffer.from(src)).toString('utf8'), 'export const a = (n: number) => `${n} miast`;\n');
});

test('nakładka: dodatkowy argument bez wpisu w dodatku czerwieni (unused arguments)', () => {
  const src = SNIPPET("t('ng-city-limit-opt', { count: String(n), countNum: n, extra: 1 })");
  assert.throws(() => pinnedBytes(Buffer.from(src)), /unused arguments/);
});

test('nakładka: klucz z selektorem bez wpisu plural nie rozwija się (usunięcie wpisu czerwieni)', () => {
  const src = `import { t } from '../i18n'; ${OVERLAY_MARK}\nexport const a = (n: number) => \`\${t('ng-city-limit-opt', { count: String(n), countNum: n })}\`;\n`;
  assert.throws(() => reverseI18n(src, loadMessages('pl')), /cannot be expanded/);
});

test('nakładka: <nazwa>Num użyty w locales także jako zwykła zmienna nie jest pomijany (kontrola na kopii locales)', () => {
  const src = SNIPPET("t('ng-city-limit-opt', { count: String(n), countNum: n })");
  const c = copyLocales((dir) => editKey(dir, 'ng-city-limit-opt', '{ $count }', '{ $count } { $countNum }'));
  try {
    assert.throws(() => pinnedBytes(Buffer.from(src), c.root), /unused arguments/);
  } finally { c.cleanup(); }
});

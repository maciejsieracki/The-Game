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
import ts from 'typescript';
import { loadMessages, OVERLAY_MARK } from './i18n-overlay.mjs';
import { DATA_KEY_ACCESSORS } from './i18n-keys.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const allowUrl = new URL('./i18n-visible-text.allow.json', import.meta.url);
const PL = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
/** Words (three letters or more) of all message texts of one language. */
function wordsOf(lang) {
  const words = new Set();
  const collect = (pattern) => {
    for (const el of typeof pattern === 'string' ? [pattern] : pattern) {
      if (typeof el === 'string') (el.toLowerCase().match(/\p{L}{3,}/gu) ?? []).forEach((w) => words.add(w));
      else if (el.type === 'str') collect(el.value);
      else if (el.type === 'select') el.variants.forEach((v) => collect(v.value));
    }
  };
  for (const value of loadMessages(lang).values()) collect(value);
  return words;
}
const english = wordsOf('en');
// The extra words are Polish texts without diacritics that have no message yet.
const POLISH_WORDS = new Set([...wordsOf('pl'), 'klamra', 'nastawienie', 'jednorazowo', 'wycofaj', 'zablokowana',
  'korekta', 'sz']
  .filter((w) => !english.has(w)));
// ` z ` / ` i ` between two values (too short for the dictionary).
const JOINER = /(^|[\s>])[zi]\s/;

/** Drawn part of a literal: without tags, technical attributes and lower-case ids such as CSS classes. */
function drawnWords(text) {
  const drawn = text
    // The value may be continued by the next literal (`'class="name' + flag`).
    .replace(/\b(class|style|id|type|role|data-[\w-]+)="[^"]*("|$)/g, ' ')
    .replace(/<\/?[a-zA-Z][\w-]*/g, ' ')
    .replace(/(^|[\s".#])[a-z0-9]*(?:[-_][a-z0-9{}]+)+(?=$|[\s"\[])/g, '$1 ');
  return drawn.toLowerCase().match(/\p{L}+/gu) ?? [];
}

const SKIP_METHODS = new Set(['includes', 'startsWith', 'endsWith', 'indexOf', 'querySelector', 'querySelectorAll',
  'getAttribute', 'get', 'has', 'set', 'split', 'warn', 'error', 'log', 'info', 'debug']);
// Only the first argument (what is searched for) is internal; the replacement is drawn.
const REPLACE_METHODS = new Set(['replace', 'replaceAll']);
const TRANSLATORS = new Set(['t', 'tx', 'i18nT', 'valueLabel']);
// `dep('name')` / `valueProxy('name')` look a host function up by name.
const LOOKUPS = new Set(['dep', 'valueProxy']);

function internal(node) {
  const p = node.parent;
  if (ts.isImportDeclaration(p) || ts.isExportDeclaration(p) || ts.isLiteralTypeNode(p)) return true;
  if ((ts.isPropertyAssignment(p) || ts.isPropertySignature(p)) && p.name === node) return true;
  if (ts.isElementAccessExpression(p) && p.argumentExpression === node) return true;
  if (ts.isCaseClause(p)) return true;
  if (ts.isBinaryExpression(p) && /^(===|!==|==|!=|in)$/.test(p.operatorToken.getText())) return true;
  if (ts.isCallExpression(p)) {
    const callee = p.expression.getText();
    if (TRANSLATORS.has(callee) || LOOKUPS.has(callee) || callee.startsWith('console.')) return true;
    const method = callee.split('.').pop();
    // `extra(unit, 'Klasa')`: the name of a data field, which must stay literal (i18n-keys.mjs).
    if (DATA_KEY_ACCESSORS.has(method) && p.arguments[1] === node) return true;
    return REPLACE_METHODS.has(method) ? p.arguments[0] === node : SKIP_METHODS.has(method);
  }
  return ts.isNewExpression(p) && /(Error|^Set|^Map)$/.test(p.expression.getText());
}

/** Static text of a literal, without HTML/CSS comments. */
function textOf(node) {
  const raw = ts.isTemplateExpression(node)
    ? node.head.text + node.templateSpans.map((s) => `{}${s.literal.text}`).join('')
    : node.text;
  return raw.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, '');
}

export function visiblePolish(source, file) {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const found = [];
  const visit = (node) => {
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node)) && !internal(node)) {
      const raw = textOf(node);
      const text = raw.trim();
      // Style sheets are long literals with selectors; their Polish is in comments, stripped above.
      const polish = PL.test(text) || JOINER.test(raw) || drawnWords(text).some((w) => POLISH_WORDS.has(w));
      if (polish && !/\{\s*[a-z-]+\s*:[^}]*;/.test(text)) found.push(text.slice(0, 120));
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return [...new Set(found)].sort();
}

const walk = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

function current() {
  const out = {};
  for (const file of walk(join(root, 'src')).sort()) {
    if (!file.endsWith('.ts') || file.endsWith('i18nValues.ts')) continue;
    const source = readFileSync(file, 'utf8');
    if (!source.includes(OVERLAY_MARK)) continue;
    const found = visiblePolish(source, file);
    if (found.length) out[relative(root, file).replaceAll('\\', '/')] = found;
  }
  return out;
}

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

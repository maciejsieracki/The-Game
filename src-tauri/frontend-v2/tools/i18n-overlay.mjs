/**
 * i18n-overlay.mjs: second layer of the byte-copy gates for files whose UI texts moved to Fluent
 * (R-CLAUDE-I18N-TEKSTY-UI-B-20261222, ECHO F1 "codemod + second manifest").
 *
 * A converted file differs from its pinned web source only by `t()` calls that replace text. `reverseI18n`
 * expands every such call back into source text using `locales/pl/*.ftl`, so the byte gates keep comparing
 * with the SAME sha256 as before: a match proves that the Polish text is byte for byte the web text and that
 * nothing else changed. There is no list of accepted differences.
 *
 * Only these exact forms are reversed; anything else stays and makes the byte gate fail:
 *   import { t } from '../i18n'; // i18n-overlay       -> line removed (at most one, also `{ t as tx }`)
 *   import { valueLabel } from './i18nValues'; // i18n-overlay
 *                                                       -> line removed, `valueLabel(expr)` -> `expr`
 *   import { … } from './formatPlI18n'; // i18n-overlay -> `import { … } from './formatPl';`
 *   t('key')  /  t("key")                               -> '<text>'  /  "<text>"
 *   `…${t('key')}…`                                     -> `…<text>…`
 *   t('key', { name: String(expr) }) in a template      -> <text> with `{ $name }` as `${expr}`
 *   q'`…`  /  q"`…`  (marker: block comment)            -> the template was a quoted string '…' / "…"
 *   t('key'<comment uU or ul>)                          -> non-ASCII text written as `\uXXXX` (upper/lower hex)
 *   get name() { return t('key'); }                     -> name: '<text>' (module-level objects: read when drawn)
 *   <comment =NAME>t('key')                             -> NAME; `const NAME = '<PL text of key>';` in the file
 *   t('key', { n: String(expr), nNum: expr }) where key has a "plural" entry in i18n-web-divergence.json
 *                                                       -> webValue with `${expr}` (nNum only selects the form, see PLURAL_ENTRIES)
 *   import { currentLocale } from '../i18n'; // i18n-overlay (or '../i18n/locale'; or the mark `// i18n-locale` alone)
 *                                                       -> line removed; then, in that file only (R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231):
 *   x.toLocaleString(currentLocale(), …) / x.toLocaleLowerCase(currentLocale()) -> x.toLocaleString('pl-PL', …) / …('pl-PL')
 *   x.localeCompare(y, currentLocale())                 -> x.localeCompare(y, 'pl')
 * In a file that aliases the import (`t as tx`) the calls are `tx(…)`.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { FluentResource } from '@fluent/bundle';
import ts from 'typescript';

export const OVERLAY_MARK = '// i18n-overlay';
/**
 * R-CLAUDE-D5-I18N-FORMAT-I-SORTOWANIE-20261231 (dopisek po r2): narrower mark for a file whose only conversion is the locale.
 * It does NOT contain OVERLAY_MARK, so the visible-text gate (which scans only OVERLAY_MARK files) leaves the file alone.
 * The overlay reverses only the `currentLocale()` calls in such a file (see LOCALE_IMPORT); no `t()` is expanded.
 */
export const LOCALE_MARK = '// i18n-locale';
const QUOTED_MARK = /\/\*q(['"])\*\/`/g;
// The only lines the overlay may remove or rewrite (a looser rule would let any code hide behind the mark).
const T_IMPORT = /^import \{ t(?: as (tx|i18nT))? \} from '(?:\.\.\/)+i18n'; \/\/ i18n-overlay$/;
const LOCALE_IMPORT = /^import \{ currentLocale \} from '(?:\.\.\/)+i18n(?:\/locale)?'; \/\/ i18n-(?:overlay|locale)$/;
// Locale literal the web pin used for each formatting method (the only pairs the overlay reverses).
const PIN_LOCALE_ARG = new Map([['toLocaleString', [0, 'pl-PL']], ['toLocaleLowerCase', [0, 'pl-PL']], ['localeCompare', [1, 'pl']]]);
const VALUES_IMPORT = /^import \{ (valueLabel) \} from '(?:\.\/|(?:\.\.\/)+(?:ui\/)?)i18nValues'; \/\/ i18n-overlay$/;
const COUNT_IMPORT = /^(import \{ [\w, ]+ \} from '(?:\.\/|(?:\.\.\/)+(?:ui\/)?)formatPl)I18n'; \/\/ i18n-overlay$/;

/**
 * K4 (R-CLAUDE-D5-I18N-NUMER-ZGLOSZENIA-20261223): keys whose locale text differs from the web on purpose are listed in
 * `i18n-web-divergence.json`. The byte gates expand them to `webValue` (the text the web still shows), so the pinned sha
 * stays the web sha; the locale itself is checked against `value` in `i18n-ticket-number.test.mjs`.
 */
const DIVERGENCE_FILE = new URL('./i18n-web-divergence.json', import.meta.url);

/**
 * R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223 (wariant A): entries of kind "plural" (key -> entry). The key's locale text selects
 * its form by `<nazwa>Num` (a number), while the displayed text stays `<nazwa>` (String(n)). The byte gates expand such a key to
 * `webValue`, and `<nazwa>Num` is skipped only when `expand` checks the conditions below.
 */
const PLURAL_ENTRIES = new Map(JSON.parse(readFileSync(DIVERGENCE_FILE, 'utf8')).entries
  .filter((e) => e.kind === 'plural').map((e) => [e.key, e]));
/** messages map -> key -> selectors (`<nazwa>Num`) used in the locale only as selectors (set by `webPolishMessages`). */
const SELECTOR_ONLY = new WeakMap();

/** Uses of `name` in a parsed Fluent pattern: plain variable references, and selects on it (the selector is counted apart). */
function refsOf(node, name, acc) {
  if (Array.isArray(node)) {
    for (const n of node) refsOf(n, name, acc);
  } else if (node !== null && typeof node === 'object') {
    if (node.type === 'var' && node.name === name) acc.vars += 1;
    if (node.type === 'select') {
      if (node.selector?.type === 'var' && node.selector.name === name) acc.selects += 1;
      for (const v of node.variants) refsOf(v.value, name, acc);
    } else {
      for (const k of Object.keys(node)) if (k !== 'type') refsOf(node[k], name, acc);
    }
  }
  return acc;
}

/** key -> Fluent pattern of `locales/<lang>/*.ftl`. */
export function loadMessages(lang = 'pl', localesDir = new URL('../../../locales/', import.meta.url)) {
  const messages = new Map();
  const dir = new URL(`${lang}/`, localesDir);
  for (const file of readdirSync(dir).filter((n) => n.endsWith('.ftl')).sort()) {
    for (const entry of new FluentResource(readFileSync(new URL(file, dir), 'utf8')).body) {
      if (entry.value !== null) messages.set(entry.id, entry.value);
    }
  }
  return messages;
}

/** Polish messages as the web shows them: `loadMessages('pl')` with the listed divergences replaced by their `webValue`. */
function webPolishMessages(localesDir) {
  const messages = loadMessages('pl', localesDir);
  const localeOnly = new Map();
  for (const e of PLURAL_ENTRIES.values()) {
    const ok = e.selectors.filter((sel) => {
      const refs = refsOf(messages.get(e.key), sel, { vars: 0, selects: 0 });
      return refs.selects === 1 && refs.vars === 0;
    });
    localeOnly.set(e.key, new Set(ok));
  }
  SELECTOR_ONLY.set(messages, localeOnly);
  const divergence = JSON.parse(readFileSync(DIVERGENCE_FILE, 'utf8')).entries.filter((e) => e.lang === 'pl');
  for (const d of divergence) {
    const [entry] = new FluentResource(`${d.key} = ${d.webValue}`).body;
    if (!entry || entry.value === null) throw new Error(`i18n-web-divergence: webValue ${d.key} nie jest wzorcem Fluent`);
    messages.set(d.key, entry.value);
  }
  return messages;
}

/**
 * K4 on rendered text: replaces each declared `value` in `text` by its `webValue`. A Fluent variable (`{ $X }`) in `value`
 * matches any text and its rendered value is copied into `webValue`, so keys with variables expand as well.
 * Returns the text and the number of replacements.
 */
export function expandDivergence(text, entries) {
  let out = text;
  let n = 0;
  for (const d of entries) {
    if (d.kind === 'plural') continue;
    const names = [...d.value.matchAll(/\{ \$(\w+) \}/g)].map((m) => m[1]);
    const pattern = d.value.split(/\{ \$\w+ \}/)
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('(.+?)');
    out = out.replace(new RegExp(pattern, 'g'), (...m) => {
      n += 1;
      let web = d.webValue;
      names.forEach((name, i) => { web = web.replaceAll(`{ $${name} }`, () => m[1 + i]); });
      return web;
    });
  }
  return { out, n };
}

/** Source escaping of a message text for a literal delimited by `quote`. */
export function escapeFor(quote, text) {
  const out = text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n');
  if (quote === '`') return out.replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
  return out.replace(new RegExp(quote, 'g'), `\\${quote}`);
}

/** `String(expr)` -> `expr` (the codemod wraps arguments so Fluent does not format numbers). */
function argumentSource(node, sf) {
  if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'String' && node.arguments.length === 1) {
    return node.arguments[0].getText(sf);
  }
  return node.getText(sf);
}

const hexEscape = (text, upper) => text.replace(/[^\x00-\x7f]/g, (c) => {
  const hex = c.charCodeAt(0).toString(16).padStart(4, '0');
  return `\\u${upper ? hex.toUpperCase() : hex}`;
});

function expand(call, sf, messages, quote) {
  if (call.arguments.length > 2) throw new Error(`i18n-overlay: ${call.getText(sf)}: too many arguments`);
  const [keyNode, argsNode] = call.arguments;
  const key = keyNode.text;
  const pattern = messages.get(key);
  if (pattern === undefined) throw new Error(`i18n-overlay: no message "${key}"`);
  const args = new Map();
  if (argsNode) {
    if (!ts.isObjectLiteralExpression(argsNode)) throw new Error(`i18n-overlay: ${key}: arguments must be an object literal`);
    for (const p of argsNode.properties) {
      let value;
      if (ts.isShorthandPropertyAssignment(p) && !p.objectAssignmentInitializer) value = p.name.text;
      else if (ts.isPropertyAssignment(p) && ts.isIdentifier(p.name)) value = argumentSource(p.initializer, sf);
      else throw new Error(`i18n-overlay: ${key}: unsupported argument`);
      // A repeated name would silently drop the first expression.
      if (args.has(p.name.text)) throw new Error(`i18n-overlay: ${key}: repeated argument`);
      args.set(p.name.text, value);
    }
  }
  // Plural key: `<nazwa>Num` is only the selector of the form when `<nazwa>` is passed as the displayed text and the locale uses
  // `<nazwa>Num` nowhere else. Otherwise the argument stays and the call fails below ("unused arguments").
  const plural = PLURAL_ENTRIES.get(key);
  if (plural) {
    const onlySel = SELECTOR_ONLY.get(messages)?.get(key) ?? new Set();
    for (const sel of plural.selectors) {
      const count = sel.slice(0, -'Num'.length);
      if (args.has(count) && args.has(sel) && onlySel.has(sel)) args.delete(sel);
    }
  }
  const used = new Set();
  const parts = (typeof pattern === 'string' ? [pattern] : pattern).map((el) => {
    if (typeof el === 'string') return escapeFor(quote, el);
    if (el.type === 'str') return escapeFor(quote, el.value);
    if (el.type === 'var' && quote === '`' && args.has(el.name)) {
      used.add(el.name);
      return { raw: `\${${args.get(el.name)}}` };
    }
    throw new Error(`i18n-overlay: ${key}: element ${el.type} cannot be expanded here`);
  });
  if (used.size !== args.size) throw new Error(`i18n-overlay: ${key}: unused arguments`);
  const style = /\/\*u([Ul])\*\/\)$/.exec(call.getText(sf));
  return parts.map((p) => (typeof p === 'object' ? p.raw : style ? hexEscape(p, style[1] === 'U') : p)).join('');
}

// Polish messages per locales directory (the default one, or a directory passed by a test); not one global value.
const polishByDir = new Map();

/**
 * Bytes the byte-copy gates compare: a converted file is expanded back first, any other file is unchanged.
 * `localesDir` (URL of a `locales/` directory) is optional; the tests use it to change one line of a `.ftl` copy.
 */
export function pinnedBytes(buf, localesDir) {
  if (!isMarked(buf)) return buf;
  const key = localesDir === undefined ? '' : String(localesDir);
  if (!polishByDir.has(key)) polishByDir.set(key, webPolishMessages(localesDir));
  return Buffer.from(reverseI18n(buf.toString('utf8'), polishByDir.get(key)), 'utf8');
}

/** A file the overlay expands: the overlay mark, or the narrower locale mark (locale calls only). */
function isMarked(text) {
  return text.includes(OVERLAY_MARK) || text.includes(LOCALE_MARK);
}

/** Removes or rewrites the import lines of the overlay; returns the text and the names of the calls to expand. */
function reverseImports(source) {
  let translator = null;
  let valueCall = null;
  let localeCall = false;
  const lines = source.split('\n').flatMap((line) => {
    const tr = T_IMPORT.exec(line);
    if (tr && !translator) {
      translator = tr[1] ?? 't';
      return [];
    }
    if (LOCALE_IMPORT.test(line) && !localeCall) {
      localeCall = true;
      return [];
    }
    const value = VALUES_IMPORT.exec(line);
    if (value && !valueCall) {
      valueCall = value[1];
      return [];
    }
    return [line.replace(COUNT_IMPORT, "$1';")];
  });
  return { text: lines.join('\n'), translator, valueCall, localeCall };
}

/** `x.toLocaleString(currentLocale(), …)` etc. -> the literal the web pin has at that call (see PIN_LOCALE_ARG). */
function reverseLocaleCalls(source) {
  let text = source;
  const sf = ts.createSourceFile('overlay.ts', text, ts.ScriptTarget.Latest, true);
  const edits = [];
  const visit = (node) => {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && PIN_LOCALE_ARG.has(node.expression.name.text)) {
      const [index, literal] = PIN_LOCALE_ARG.get(node.expression.name.text);
      const arg = node.arguments[index];
      if (arg && ts.isCallExpression(arg) && ts.isIdentifier(arg.expression) && arg.expression.text === 'currentLocale' && arg.arguments.length === 0) {
        edits.push([arg.getStart(sf), arg.end, `'${literal}'`]);
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  for (const [start, end, replacement] of edits.reverse()) text = text.slice(0, start) + replacement + text.slice(end);
  return text;
}

/** Replaces the outermost calls of `names` (nested ones are handled in the next pass). */
function reverseCalls(source, translator, valueCall, messages) {
  let text = source;
  for (;;) {
    const sf = ts.createSourceFile('overlay.ts', text, ts.ScriptTarget.Latest, true);
    const edits = [];
    const visit = (node) => {
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
        const name = node.expression.text;
        if (name === translator && node.arguments.length >= 1 && ts.isStringLiteralLike(node.arguments[0])) {
          const keyQuote = node.arguments[0].getText(sf)[0];
          const parent = node.parent;
          let start = node.getStart(sf);
          let end = node.end;
          if (ts.isTemplateSpan(parent) && parent.expression === node) {
            start = text.lastIndexOf('${', start);
            end = text.indexOf('}', end) + 1;
            edits.push([start, end, expand(node, sf, messages, '`')]);
          } else {
            const quote = node.arguments.length > 1 ? '`' : keyQuote;
            edits.push([start, end, `${quote}${expand(node, sf, messages, quote)}${quote}`]);
          }
          return;
        }
        if (name === valueCall && node.arguments.length === 1) {
          edits.push([node.getStart(sf), node.end, node.arguments[0].getText(sf)]);
          return;
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(sf);
    if (!edits.length) return text;
    for (const [start, end, replacement] of edits.reverse()) text = text.slice(0, start) + replacement + text.slice(end);
  }
}

/** Returns the source as it was before the conversion; unchanged when the file has no overlay mark. */
export function reverseI18n(source, messages) {
  if (!isMarked(source)) return source;
  let { text, translator, valueCall, localeCall } = reverseImports(source);
  if (localeCall) text = reverseLocaleCalls(text);
  if (translator) {
    const fn = translator;
    // Module-level objects: the text is read when it is drawn, so it follows the language.
    const getter = new RegExp(`get (\\[[A-Za-z_$][\\w$.]*\\]|[A-Za-z_$][\\w$]*|\\d+|'[^'\\\\\\n]*')\\(\\) \\{ return ${fn}\\('([a-z0-9][a-z0-9_-]*)'\\); \\}`, 'g');
    text = text.replace(getter, (all, name, key) => {
      const value = messages.get(key);
      if (typeof value !== 'string') throw new Error(`i18n-overlay: no plain message "${key}"`);
      return `${name}: '${escapeFor("'", value)}'`;
    });
    // A text held by a module constant (which must not be translated at import time): the call names the constant.
    const constant = new RegExp(`\\/\\*=([A-Za-z_$][\\w$]*)\\*\\/${fn}\\('([a-z0-9][a-z0-9_-]*)'\\)`, 'g');
    text = text.replace(constant, (all, name, key) => {
      const value = messages.get(key);
      // The constant may be written as several literals joined with `+`.
      const holds = (rest) => {
        const m = /^\s*('(?:[^'\\\n]|\\.)*'(?:\s*\+\s*'(?:[^'\\\n]|\\.)*')*)\s*;/.exec(rest);
        return !!m && [...m[1].matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map((x) => x[1]).join('') === escapeFor("'", value);
      };
      if (typeof value !== 'string' || !text.split(`const ${name} =`).slice(1).some(holds)) {
        throw new Error(`i18n-overlay: ${key}: constant ${name} does not hold the PL text of this message`);
      }
      return name;
    });
  }
  text = reverseCalls(text, translator, valueCall, messages);
  // Templates that were quoted strings before the conversion.
  for (;;) {
    QUOTED_MARK.lastIndex = 0;
    const m = QUOTED_MARK.exec(text);
    if (!m) return text;
    let i = m.index + m[0].length;
    while (i < text.length && text[i] !== '`') i += text[i] === '\\' ? 2 : 1;
    text = text.slice(0, m.index) + m[1] + text.slice(m.index + m[0].length, i) + m[1] + text.slice(i + 1);
  }
}

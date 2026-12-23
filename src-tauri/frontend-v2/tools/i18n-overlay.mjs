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
 * In a file that aliases the import (`t as tx`) the calls are `tx(…)`.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { FluentResource } from '@fluent/bundle';
import ts from 'typescript';

export const OVERLAY_MARK = '// i18n-overlay';
const QUOTED_MARK = /\/\*q(['"])\*\/`/g;
// The only lines the overlay may remove or rewrite (a looser rule would let any code hide behind the mark).
const T_IMPORT = /^import \{ t(?: as (tx|i18nT))? \} from '(?:\.\.\/)+i18n'; \/\/ i18n-overlay$/;
const VALUES_IMPORT = /^import \{ (valueLabel) \} from '(?:\.\/|(?:\.\.\/)+(?:ui\/)?)i18nValues'; \/\/ i18n-overlay$/;
const COUNT_IMPORT = /^(import \{ [\w, ]+ \} from '(?:\.\/|(?:\.\.\/)+(?:ui\/)?)formatPl)I18n'; \/\/ i18n-overlay$/;

/**
 * K4 (R-CLAUDE-D5-I18N-NUMER-ZGLOSZENIA-20261223): keys whose locale text differs from the web on purpose are listed in
 * `i18n-web-divergence.json`. The byte gates expand them to `webValue` (the text the web still shows), so the pinned sha
 * stays the web sha; the locale itself is checked against `value` in `i18n-ticket-number.test.mjs`.
 */
const DIVERGENCE_FILE = new URL('./i18n-web-divergence.json', import.meta.url);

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
  if (!buf.includes(OVERLAY_MARK)) return buf;
  const key = localesDir === undefined ? '' : String(localesDir);
  if (!polishByDir.has(key)) polishByDir.set(key, webPolishMessages(localesDir));
  return Buffer.from(reverseI18n(buf.toString('utf8'), polishByDir.get(key)), 'utf8');
}

/** Removes or rewrites the import lines of the overlay; returns the text and the names of the calls to expand. */
function reverseImports(source) {
  let translator = null;
  let valueCall = null;
  const lines = source.split('\n').flatMap((line) => {
    const tr = T_IMPORT.exec(line);
    if (tr && !translator) {
      translator = tr[1] ?? 't';
      return [];
    }
    const value = VALUES_IMPORT.exec(line);
    if (value && !valueCall) {
      valueCall = value[1];
      return [];
    }
    return [line.replace(COUNT_IMPORT, "$1';")];
  });
  return { text: lines.join('\n'), translator, valueCall };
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
  if (!source.includes(OVERLAY_MARK)) return source;
  let { text, translator, valueCall } = reverseImports(source);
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

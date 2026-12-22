/**
 * i18n-overlay.mjs: second layer of the byte-copy gates for files whose UI texts moved to Fluent
 * (R-CLAUDE-I18N-TEKSTY-UI-B-20261222, ECHO F1 "codemod + second manifest").
 *
 * A converted file differs from its pinned web source only by `t()` calls that replace text. `reverseI18n`
 * expands every such call back into source text using `locales/pl/*.ftl`, so the byte gates keep comparing
 * with the SAME sha256 as before: a match proves that the Polish text is byte for byte the web text and that
 * nothing else changed. There is no list of accepted differences.
 *
 * Forms produced by `i18n-codemod.mjs` (and the only ones reversed here):
 *   import { t } from '../i18n'; // i18n-overlay      -> line removed
 *   t('key')  /  t("key")                              -> '<text>'  /  "<text>"
 *   `…${t('key')}…`                                    -> `…<text>…`
 *   t('key', { name: String(expr) }) in a template     -> <text> with `{ $name }` as `${expr}`
 *   q'`…`  /  q"`…`  (marker: block comment)           -> the template was a quoted string '…' / "…"
 *   `…${<comment =NAME>t('key')}…`                      -> `…${NAME}…`; `NAME = '<PL text of key>'` must be in the file
 */
import { readdirSync, readFileSync } from 'node:fs';
import { FluentResource } from '@fluent/bundle';
import ts from 'typescript';

export const OVERLAY_MARK = '// i18n-overlay';
const QUOTED_MARK = /\/\*q(['"])\*\/`/g;
const CONSTANT_CALL = /\$\{\/\*=([A-Za-z_$][\w$]*)\*\/t\('([a-z0-9][a-z0-9_-]*)'\)\}/g;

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

function expand(call, sf, messages, quote) {
  const [keyNode, argsNode] = call.arguments;
  const key = keyNode.text;
  const pattern = messages.get(key);
  if (pattern === undefined) throw new Error(`i18n-overlay: no message "${key}"`);
  const args = new Map();
  if (argsNode) {
    if (!ts.isObjectLiteralExpression(argsNode)) throw new Error(`i18n-overlay: ${key}: arguments must be an object literal`);
    for (const p of argsNode.properties) {
      if (ts.isShorthandPropertyAssignment(p)) args.set(p.name.text, p.name.text);
      else if (ts.isPropertyAssignment(p)) args.set(p.name.getText(sf), argumentSource(p.initializer, sf));
      else throw new Error(`i18n-overlay: ${key}: unsupported argument`);
    }
  }
  const used = new Set();
  const parts = (typeof pattern === 'string' ? [pattern] : pattern).map((el) => {
    if (typeof el === 'string') return escapeFor(quote, el);
    if (el.type === 'str') return escapeFor(quote, el.value);
    if (el.type === 'var' && quote === '`' && args.has(el.name)) {
      used.add(el.name);
      return `\${${args.get(el.name)}}`;
    }
    throw new Error(`i18n-overlay: ${key}: element ${el.type} cannot be expanded here`);
  });
  if (used.size !== args.size) throw new Error(`i18n-overlay: ${key}: unused arguments`);
  return parts.join('');
}

function isOverlayCall(node) {
  return ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 't'
    && node.arguments.length >= 1 && ts.isStringLiteralLike(node.arguments[0]);
}

let polish = null;

/** Bytes the byte-copy gates compare: a converted file is expanded back first, any other file is unchanged. */
export function pinnedBytes(buf) {
  if (!buf.includes(OVERLAY_MARK)) return buf;
  polish ??= loadMessages('pl');
  return Buffer.from(reverseI18n(buf.toString('utf8'), polish), 'utf8');
}

/** Returns the source as it was before the conversion; unchanged when the file has no overlay import. */
export function reverseI18n(source, messages) {
  if (!source.includes(OVERLAY_MARK)) return source;
  let text = source.split('\n').filter((line) => !(line.startsWith('import ') && line.endsWith(OVERLAY_MARK))).join('\n');
  // A text held by a module constant (which must not be translated at import time): the call names the constant.
  text = text.replace(CONSTANT_CALL, (all, name, key) => {
    const value = messages.get(key);
    if (typeof value !== 'string' || !text.includes(`const ${name} = '${escapeFor("'", value)}';`)) {
      throw new Error(`i18n-overlay: ${key}: constant ${name} does not hold the PL text of this message`);
    }
    return `\${${name}}`;
  });
  // One call per pass (innermost first is not needed: arguments never contain `t()` in the produced forms).
  for (;;) {
    const sf = ts.createSourceFile('overlay.ts', text, ts.ScriptTarget.Latest, true);
    let found = null;
    const visit = (node) => {
      if (found) return;
      if (isOverlayCall(node)) found = node;
      else ts.forEachChild(node, visit);
    };
    visit(sf);
    if (!found) break;
    const keyQuote = found.arguments[0].getText(sf)[0];
    const parent = found.parent;
    let start = found.getStart(sf);
    let end = found.end;
    let replacement;
    if (ts.isTemplateSpan(parent) && parent.expression === found) {
      start = text.lastIndexOf('${', start);
      end = text.indexOf('}', end) + 1;
      replacement = expand(found, sf, messages, '`');
    } else {
      const quote = found.arguments.length > 1 ? '`' : keyQuote;
      replacement = `${quote}${expand(found, sf, messages, quote)}${quote}`;
    }
    text = text.slice(0, start) + replacement + text.slice(end);
  }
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

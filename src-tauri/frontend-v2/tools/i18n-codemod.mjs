#!/usr/bin/env node
/**
 * i18n-codemod.mjs: moves UI texts of one source file to Fluent (R-CLAUDE-I18N-TEKSTY-UI-B-20261222).
 *
 * Usage (from `src-tauri/frontend-v2/`): node tools/i18n-codemod.mjs <spec.mjs>
 *
 * The spec exports `default` as `{ name, files: { 'src/ui/x.ts': [[pl, key, en, vars?], …] } }`.
 * `pl` is the text exactly as written in the source; `{v}` in it stands for `${vars.v}`; `vars.$whole` limits the
 * entry to literals that consist of exactly this text (use it for single words). Surrounding spaces and
 * markup stay in the source. Messages are appended to `locales/{pl,en}/<name>.ftl`; an existing key with the
 * same texts is reused. The result is reversible by `i18n-overlay.mjs`, which is checked here for every file.
 * Identifiers are never converted (`i18n-keys.mjs`): data field keys, lookups, comparisons and the values of
 * class / id / data-* attributes stay literal even when they are spelled like a text of the spec.
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import ts from 'typescript';
import { loadMessages, OVERLAY_MARK, reverseI18n } from './i18n-overlay.mjs';
import { inKeyAttribute, keyUses, textBefore, valueUse } from './i18n-keys.mjs';

const ROOT = new URL('../', import.meta.url);
const LOCALES = new URL('../../../locales/', import.meta.url);

/** Fluent value of a source text: special characters become string placeables, `{v}` becomes `{ $v }`. */
export function fluentValue(text, vars = {}) {
  let out = '';
  const re = /\{([a-zA-Z]\w*)\}/g;
  let last = 0;
  const literal = (s) => s.replace(/[{}]/g, (c) => `{"${c}"}`).replace(/\n/g, '{"\\u000A"}');
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (!(m[1] in vars)) continue;
    out += literal(text.slice(last, m.index)) + `{ $${m[1]} }`;
    last = m.index + m[0].length;
  }
  out += literal(text.slice(last));
  if (/^\s/.test(out)) out = `{""}${out}`;
  if (/^[[*.]/.test(out)) out = `{"${out[0]}"}${out.slice(1)}`;
  if (/\s$/.test(out)) out = `${out}{""}`;
  return out;
}

/**
 * First position of `raw` in `body` that is not glued to a letter on either side and is not (part of) the value
 * of an identifying attribute; `lead` is the text the literal is appended to.
 */
function indexOfWord(body, raw, from = 0, lead = '') {
  for (let at = body.indexOf(raw, from); at >= 0; at = body.indexOf(raw, at + 1)) {
    const before = /^\p{L}/u.test(raw) && /\p{L}-?$/u.test(body.slice(Math.max(0, at - 2), at));
    const after = /\p{L}$/u.test(raw) && /^-?\p{L}/u.test(body.slice(at + raw.length, at + raw.length + 2));
    // An escape such as `\n` right before the text is not part of a word.
    if ((!before || body[at - 2] === '\\') && !after && !inKeyAttribute(lead + body.slice(0, at))) return at;
  }
  return -1;
}

function replaceWord(body, raw, replacement, lead) {
  let out = body;
  for (let at = indexOfWord(out, raw, 0, lead); at >= 0; at = indexOfWord(out, raw, at + replacement.length, lead)) {
    out = out.slice(0, at) + replacement + out.slice(at + raw.length);
  }
  return out;
}

/** The innermost string/template literal whose source contains `raw`, skipping already converted ones. */
function findLiteral(sf, raw, whole) {
  const hits = [];
  const visit = (node) => {
    ts.forEachChild(node, visit);
    if (!(ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateExpression(node))) return;
    if (ts.isImportDeclaration(node.parent) || ts.isLiteralTypeNode(node.parent)) return;
    if (ts.isCallExpression(node.parent) && node.parent.expression.getText(sf) === 't') return;
    const body = node.getText(sf).slice(1, -1);
    const lead = textBefore(node);
    if (whole ? body !== raw || inKeyAttribute(lead) : indexOfWord(body, raw, 0, lead) < 0) return;
    if (valueUse(node)) return;
    if (hits.some((h) => h.getStart(sf) >= node.getStart(sf) && h.end <= node.end)) return;
    hits.push(node);
  };
  visit(sf);
  return hits;
}

/** `true` when a local declaration named `t` covers one of the inserted calls. */
function shadowed(source) {
  const sf = ts.createSourceFile('x.ts', source, ts.ScriptTarget.Latest, true);
  const scopes = [];
  const calls = [];
  const visit = (node) => {
    if ((ts.isVariableDeclaration(node) || ts.isParameter(node) || ts.isBindingElement(node) || ts.isFunctionDeclaration(node))
      && node.name && ts.isIdentifier(node.name) && node.name.text === 't') {
      let scope = node.parent;
      while (scope && !(ts.isFunctionLike(scope) || ts.isBlock(scope) || ts.isSourceFile(scope) || ts.isForStatement(scope)
        || ts.isForOfStatement(scope) || ts.isForInStatement(scope) || ts.isCatchClause(scope))) scope = scope.parent;
      scopes.push(scope);
    }
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 't') calls.push(node);
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return calls.filter((c) => scopes.some((s) => c.getStart(sf) >= s.getStart(sf) && c.end <= s.end))
    .map((c) => sf.getLineAndCharacterOfPosition(c.getStart(sf)).line + 1);
}

export function convert(source, entries, path) {
  let text = source;
  // Longest first, so that a short word never matches inside a sentence that has its own message.
  for (const [pl, key, , allVars = {}] of [...entries].sort((a, b) => b[0].length - a[0].length)) {
    const { $whole: wholeOnly = false, ...vars } = allVars;
    const raw = pl.replace(/\{([a-zA-Z]\w*)\}/g, (all, v) => (v in vars ? `\${${vars[v]}}` : all));
    const names = Object.keys(vars);
    const args = names.length ? `, { ${names.map((v) => `${v}: String(${vars[v]})`).join(', ')} }` : '';
    let done = 0;
    for (;;) {
      const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
      const node = findLiteral(sf, raw, wholeOnly)[0];
      if (!node) break;
      // A module-level constant would be translated once, at import, and would keep that language.
      let fn = node.parent;
      while (fn && !ts.isFunctionLike(fn)) fn = fn.parent;
      if (!fn) throw new Error(`${path}: module-level text cannot be a t() call: ${node.getText(sf)}`);
      const start = node.getStart(sf);
      const whole = text.slice(start, node.end);
      const quote = whole[0];
      const body = whole.slice(1, -1);
      let next;
      if (body === raw && (quote !== '`' || names.length === 0)) {
        next = names.length ? null : `t(${quote}${key}${quote})`;
      }
      if (next === undefined) {
        const replaced = replaceWord(body, raw, `\${t('${key}'${args})}`, textBefore(node));
        if (quote === '`') next = `\`${replaced}\``;
        else {
          if (body.includes('`') || body.includes('${')) throw new Error(`${path}: quoted literal cannot become a template: ${whole}`);
          next = `/*q${quote}*/\`${replaced}\``;
        }
      }
      if (next === null) throw new Error(`${path}: a whole quoted literal cannot take arguments: ${whole}`);
      console.log(`  ${path}:${sf.getLineAndCharacterOfPosition(start).line + 1} ${key}`);
      text = text.slice(0, start) + next + text.slice(node.end);
      done += 1;
    }
    if (done === 0) throw new Error(`${path}: text not found: ${raw}`);
  }
  if (!text.includes(OVERLAY_MARK)) {
    const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
    const imports = sf.statements.filter(ts.isImportDeclaration);
    const depth = path.split('/').length - 2;
    const line = `import { t } from '${'../'.repeat(depth)}i18n'; ${OVERLAY_MARK}`;
    const at = imports.length ? imports[imports.length - 1].end : sf.statements[0].getStart(sf);
    text = imports.length ? `${text.slice(0, at)}\n${line}${text.slice(at)}` : `${text.slice(0, at)}${line}\n${text.slice(at)}`;
  }
  // What the rules above cannot see (e.g. a converted text kept in a constant and used as a key later).
  const uses = (s) => keyUses(s, path).map((hit) => hit.replace(/^\d+: /, ''));
  const old = uses(source);
  const added = uses(text).filter((hit) => !old.includes(hit));
  if (added.length) throw new Error(`${path}: a translated text would become an identifier: ${added.join('; ')}`);
  return text;
}

function addMessages(name, entries) {
  const known = { pl: loadMessages('pl'), en: loadMessages('en') };
  const added = { pl: [], en: [] };
  const seen = new Map();
  for (const [pl, key, en, allVars = {}] of entries) {
    const { $whole, ...vars } = allVars;
    const values = { pl: fluentValue(pl, vars), en: fluentValue(en, vars) };
    const before = seen.get(key);
    if (before) {
      if (before.pl !== values.pl || before.en !== values.en) throw new Error(`key "${key}" used for two texts`);
      continue;
    }
    seen.set(key, values);
    if (known.pl.has(key)) throw new Error(`key "${key}" already exists in locales`);
    added.pl.push(`${key} = ${values.pl}`);
    added.en.push(`${key} = ${values.en}`);
  }
  return added;
}

async function main(specPath) {
  const spec = (await import(pathToFileURL(resolve(specPath)).href)).default;
  const all = Object.values(spec.files).flat();
  const added = addMessages(spec.name, all);
  const results = [];
  for (const [path, entries] of Object.entries(spec.files)) {
    const url = new URL(path, ROOT);
    const source = readFileSync(url, 'utf8');
    const out = convert(source, entries, path);
    const lines = shadowed(out);
    if (lines.length) throw new Error(`${path}: \`t\` is shadowed at lines ${lines.join(', ')}`);
    results.push({ url, path, source, out });
  }
  for (const lang of ['pl', 'en']) {
    const file = new URL(`${lang}/${spec.name}.ftl`, LOCALES);
    const head = existsSync(file) ? '' : `# UI texts moved by tools/i18n-codemod.mjs (R-CLAUDE-I18N-TEKSTY-UI-B-20261222); ${lang === 'pl' ? 'web text verbatim' : 'English draft'}.\n`;
    const block = Object.entries(spec.files).map(([path, entries]) => {
      const keys = new Set(entries.map((e) => `${e[1]} = `));
      const lines = added[lang].filter((l) => [...keys].some((k) => l.startsWith(k)));
      added[lang] = added[lang].filter((l) => !lines.includes(l));
      return lines.length ? `\n# ${path}\n${lines.join('\n')}\n` : '';
    }).join('');
    appendFileSync(file, head + block);
  }
  const messages = loadMessages('pl');
  for (const { url, path, source, out } of results) {
    writeFileSync(url, out);
    const back = reverseI18n(out, messages);
    // A file converted earlier compares with its reversed form, not with the converted one.
    if (back !== reverseI18n(source, messages)) throw new Error(`${path}: conversion is not reversible`);
    console.log(`ok ${path}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main(process.argv[2]);
}

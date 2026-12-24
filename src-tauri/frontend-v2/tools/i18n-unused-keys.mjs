/**
 * i18n-unused-keys.mjs: which message keys of locales/ nothing uses (R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224).
 *
 * A report, not a gate: it prints a summary, optionally writes TSV files, and exits 0 whatever it finds.
 * Classes, checked in this order:
 *   a  name used in production front code (src-tauri/frontend-v2/, not tests or tools)
 *   b  name used in production Rust code (rust-port/, src-tauri/, not tests)
 *   c  no a/b, but a key-like prefix from production code can build it (dynamic key, uncertain)
 *   d  name only outside production code: tests, harnesses, fixtures, tools, docs, data, other files;
 *      kinds `substring` = the name occurs only inside a longer name, or in a file the name scan skips
 *   e  name nowhere in the repository (outside locales/ and dyspozycje/, git grep -F, every file size) and no
 *      dynamic prefix builds it; kinds `value-in-front` = the plain text of the key is written in front code, which
 *      is a suspected hard-coded text, so the proposal says "check by hand", not "remove"
 * Scope of the claims:
 *   - "name used" is a hyphen-aligned match anywhere in the file text, comments included. That is the conservative
 *     direction: a hit can only move a key out of class e, never into it. Comments in front files count as use.
 *     This file lives under tools/, so its own text is test kind and never feeds class a.
 *   - class e means "the name is written nowhere in the repository"; it does not prove the key is unused. A key
 *     can be built from data: translator calls whose key no prefix explains are listed in unexplained-calls.tsv.
 *   - the name scan reads the checked-out files only, and skips text files above NAME_SCAN_LIMIT bytes. The class e
 *     test (gitGrep) reads the index, so it also covers files a sparse checkout leaves out, and files of any size.
 *   - unconnected panel (a proposal, not a class): a class d or e key whose family (its first hyphen segment, e.g.
 *     the prefix shared by the keys of one panel) is used only by class a files that src/main.ts does not reach at run time (static import,
 *     re-export or import(); type-only imports load no code and are not followed). Such keys stay (dispatch U6). The
 *     family rule is a heuristic over names; keys.tsv lists the owner files.
 *
 * Usage: node tools/i18n-unused-keys.mjs [--out <dir>]   (<dir>/keys.tsv, <dir>/prefixes.tsv, <dir>/unexplained-calls.tsv)
 */
import ts from 'typescript';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FluentResource } from '@fluent/bundle';
import { loadMessages } from './i18n-overlay.mjs';
import { staticText, translatorNames } from './i18n-keys.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
export const NAME_SCAN_LIMIT = 2e6;
const SKIPPED = /^(locales|dyspozycje)\//;
const BINARY = /\.(png|jpe?g|gif|webp|ico|ttf|woff2?|otf|glb|gltf|bin|wasm|zip|gz|tar|xlsx|docx|pdf|mp3|ogg|wav|mp4|webm)$/i;
const GENERATED = /(^|\/)(node_modules|\.target|target)\//;
const TEST_PATH = /(\.test\.[cm]?[jt]sx?$|\.spec\.|\.fixture\.|fixture|harness|testTranslator|(^|\/)tools\/|(^|\/)tests?\/|__tests__|_test\.rs$|(^|\/)benches\/)/i;
const PREFIX_WORD = /^[a-z][a-z0-9_]*(?:-[a-z0-9_]+)*-?$/;
const RUN = /[A-Za-z0-9_-]+/g;
const PLACEHOLDER = '\u0001';
/** Text after a computed part that has the shape of a key (`${p}-ui-x`): an unexplained template is listed for it. */
const KEY_SHAPE = /\u0001-[a-z]/;
/** The entry of the front bundle, from which unconnected panels are told apart (dispatch U6). */
export const ENTRY = 'src-tauri/frontend-v2/src/main.ts';

/** Source kind of a repo path, or `null` when the path is not scanned (the locales themselves, dispatch records). */
export function kindOf(path) {
  if (SKIPPED.test(path)) return null;
  if (TEST_PATH.test(path)) return 'test';
  if (path.startsWith('src-tauri/frontend-v2/') && /\.(tsx?|mjs|js|html)$/.test(path)) return 'front';
  if (path.endsWith('.rs') && /^(rust-port|src-tauri)\//.test(path)) return 'rust';
  if (/\.(md|txt|adoc|rst)$/i.test(path)) return 'doc';
  return 'other';
}

/** Every run of key characters in `text` without its edge hyphens: a name counts when it stands alone (`sld-load`
 * is not used by `sld-load-title`), and `${x}-ui-x` still has the name `ui-x`. */
export function nameCandidates(text) {
  const out = new Set();
  for (const [run] of text.matchAll(RUN)) out.add(run.replace(/^-+|-+$/g, ''));
  return out;
}

const usable = (prefix) => prefix.length >= 3 && PREFIX_WORD.test(prefix);
const isPlus = (n) => ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.PlusToken;
const isLiteral = (n) => ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n);

/** Static text before the first computed part of a key expression (`''` when it starts with one). */
const staticHead = (e) => staticText(e).split(PLACEHOLDER)[0];
/** The expression inside parentheses, `as`, `!` and `satisfies` wrappers: the node whose own visit must be skipped. */
const unwrap = (n) => (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isNonNullExpression(n)
  || ts.isSatisfiesExpression(n) ? unwrap(n.expression) : n);

/** Dynamic key prefixes of a TS/JS production file, and the translator calls whose key is not analysable. */
export function frontPrefixes(text, file) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const names = translatorNames(sf);
  const prefixes = new Map();
  const unknown = [];
  const translated = new Set();
  const line = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const add = (n, head, origin, whole = head) => {
    const at = `${file}:${line(n)}`;
    if (usable(head)) prefixes.set(`${head}|${at}`, { prefix: head, where: at, origin });
    // A translator key with no readable prefix is always listed; so is a template or concatenation with a key-shaped
    // text after a computed part, whose head is a variable (`${p}-ui-x`), so that it cannot hide in the prefix list.
    else if (origin === 'translator' || (origin === 'template' && KEY_SHAPE.test(whole))) {
      unknown.push({ where: at, origin, text: n.getText(sf).slice(0, 60) });
    }
  };
  const visit = (n) => {
    // A helper that builds a key from a literal prefix and a computed part, e.g. named(t, 'tile-improvement', key).
    if (ts.isCallExpression(n) && n.arguments.some((a) => !isLiteral(a))) {
      for (const a of n.arguments) if (isLiteral(a)) add(a, a.text, 'argument');
    }
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && names.has(n.expression.text) && n.arguments[0]
      && !isLiteral(n.arguments[0])) {
      const arg = n.arguments[0];
      translated.add(unwrap(arg));
      add(arg, staticHead(arg), 'translator');
    } else if (!translated.has(n) && (ts.isTemplateExpression(n) || (isPlus(n) && !isPlus(n.parent)))) {
      add(n, staticHead(n), 'template', staticText(n));
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return { prefixes: [...prefixes.values()], unknown };
}

/** Dynamic key prefixes of a Rust file: string literals with a {...} placeholder (format!, write!, ...). */
export function rustPrefixes(text, file) {
  const out = [];
  let at = 0;
  let lines = 1;
  for (const m of text.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)) {
    lines += text.slice(at, m.index).split('\n').length - 1;
    at = m.index;
    const s = m[1];
    const open = s.indexOf('{');
    if (open < 0 || s[open + 1] === '{') continue;
    const prefix = s.slice(0, open);
    if (usable(prefix)) out.push({ prefix, where: `${file}:${lines}`, origin: 'format' });
  }
  return out;
}

/** The text of a message without placeables, or `null` when it has any (`Tura { $turn }`). In this version of
 * @fluent/bundle a value is a string, or an array of text pieces and placeable objects. */
const plainText = (value) => {
  if (typeof value === 'string') return value;
  return value.every((piece) => typeof piece === 'string') ? value.join('') : null;
};

/** Keys of pl and en (`loadMessages`, as the i18n tests read them) with their .ftl file, line and plain text; pl wins. */
export function keyLocations(localesDir) {
  const where = new Map();
  for (const lang of ['pl', 'en']) {
    for (const key of loadMessages(lang, localesDir).keys()) if (!where.has(key)) where.set(key, null);
    const dir = new URL(`${lang}/`, localesDir);
    for (const file of readdirSync(dir).filter((n) => n.endsWith('.ftl')).sort()) {
      const text = readFileSync(new URL(file, dir), 'utf8');
      const lineOf = new Map();
      for (const m of text.matchAll(/^([a-zA-Z][a-zA-Z0-9_-]*)\s*=/gm)) {
        if (!lineOf.has(m[1])) lineOf.set(m[1], text.slice(0, m.index).split('\n').length);
      }
      for (const e of new FluentResource(text).body) {
        if (e.value !== null && where.get(e.id) === null) {
          where.set(e.id, { file, line: lineOf.get(e.id) ?? 0, text: plainText(e.value) });
        }
      }
    }
  }
  return where;
}

/** Run-time module specifiers of a TS/JS file: `import`, `export … from` and `import()`. Type-only imports are skipped. */
export function moduleSpecifiers(text, file) {
  const out = [];
  const visit = (n) => {
    if (ts.isImportDeclaration(n) && !n.importClause?.isTypeOnly && isLiteral(n.moduleSpecifier)) out.push(n.moduleSpecifier.text);
    else if (ts.isExportDeclaration(n) && !n.isTypeOnly && n.moduleSpecifier && isLiteral(n.moduleSpecifier)) out.push(n.moduleSpecifier.text);
    else if (ts.isCallExpression(n) && n.expression.kind === ts.SyntaxKind.ImportKeyword && n.arguments[0] && isLiteral(n.arguments[0])) {
      out.push(n.arguments[0].text);
    }
    ts.forEachChild(n, visit);
  };
  visit(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true));
  return out;
}

/** The files a relative specifier can name, in the order TypeScript tries them (`./x.js` names `./x.ts`). */
const candidatesOf = (base) => {
  const stem = base.replace(/\.(m?js|tsx?)$/, '');
  return [base, `${stem}.ts`, `${stem}.tsx`, `${stem}.mjs`, `${stem}.js`, `${base}/index.ts`, `${base}/index.tsx`, `${base}/index.js`];
};

/** Front files that `entry` reaches at run time, or `null` when `entry` is not among the sources (then no panel is
 * inferred: a missing root is not a proof that every module is unconnected). */
export function reachableFrom(entry, sources) {
  const files = new Map(sources.filter((s) => s.kind === 'front' && /\.(tsx?|mjs|js)$/.test(s.path)).map((s) => [s.path, s.text]));
  if (!files.has(entry)) return null;
  const seen = new Set();
  const queue = [entry];
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    for (const spec of moduleSpecifiers(files.get(file), file)) {
      if (!spec.startsWith('.')) continue;
      const hit = candidatesOf(posix.join(posix.dirname(file), spec)).find((c) => files.has(c));
      if (hit) queue.push(hit);
    }
  }
  return seen;
}

/** The family of a key: its first hyphen segment with the hyphen (the prefix its panel's keys share), or `null`. */
const familyOf = (key) => (key.indexOf('-') > 0 ? key.slice(0, key.indexOf('-') + 1) : null);

/** Classifies every key; pure apart from `grepKey`, so the test can feed it a small fixture. */
export function analyze({ keys, sources, grepKey = (key) => sources.filter((s) => s.text.includes(key)).map((s) => s.path) }) {
  const hits = new Map();
  const prefixes = [];
  const unknown = [];
  for (const src of sources) {
    for (const name of nameCandidates(src.text)) {
      if (!keys.has(name)) continue;
      if (!hits.has(name)) hits.set(name, new Map());
      const byKind = hits.get(name);
      byKind.set(src.kind, [...(byKind.get(src.kind) ?? []), src.path]);
    }
    if (src.kind === 'front' && /\.(tsx?|mjs|js)$/.test(src.path)) {
      const found = frontPrefixes(src.text, src.path);
      prefixes.push(...found.prefixes);
      unknown.push(...found.unknown);
    }
    if (src.kind === 'rust') prefixes.push(...rustPrefixes(src.text, src.path));
  }
  // A literal helper argument is a key stem only when it ends at a hyphen of some key: `warn` is not, `tile-improvement` is.
  const stems = new Set();
  for (const key of keys.keys()) for (let i = key.indexOf('-'); i >= 0; i = key.indexOf('-', i + 1)) stems.add(key.slice(0, i));
  const usableStems = prefixes.filter((p) => p.origin !== 'argument' || stems.has(p.prefix));
  const rows = [];
  for (const [key, loc] of keys) {
    const byKind = hits.get(key) ?? new Map();
    const dyn = usableStems.filter((p) => key.startsWith(p.prefix));
    let cls;
    let evidence;
    if (byKind.has('front')) [cls, evidence] = ['a', byKind.get('front')];
    else if (byKind.has('rust')) [cls, evidence] = ['b', byKind.get('rust')];
    else if (dyn.length) [cls, evidence] = ['c', dyn.map((p) => `${p.prefix}* (${p.where})`)];
    else if (byKind.size) [cls, evidence] = ['d', [...byKind.values()].flat()];
    else [cls, evidence] = ['e', []];
    rows.push({ key, file: loc.file, line: loc.line, cls, kinds: [...byKind.keys()].sort().join('+'), evidence });
  }
  // Class e is the grep test of the dispatch (U4): the plain name must occur nowhere, not even inside a longer name.
  for (const row of rows.filter((r) => r.cls === 'e')) {
    const inside = grepKey(row.key);
    if (inside.length) {
      Object.assign(row, { cls: 'd', kinds: 'substring', evidence: inside });
      continue;
    }
    const text = keys.get(row.key).text;
    const written = text && text.length >= 3 ? sources.filter((s) => s.kind === 'front' && s.text.includes(text)).map((s) => s.path) : [];
    if (written.length) Object.assign(row, { kinds: 'value-in-front', evidence: written });
  }
  // Unconnected panel: the family of a class d or e key is used only by class a files that the entry does not reach.
  const reached = reachableFrom(ENTRY, sources);
  if (reached) {
    const familyFiles = new Map();
    for (const row of rows.filter((r) => r.cls === 'a')) {
      const family = familyOf(row.key);
      if (family) familyFiles.set(family, [...new Set([...(familyFiles.get(family) ?? []), ...row.evidence])]);
    }
    for (const row of rows.filter((r) => r.cls === 'd' || r.cls === 'e')) {
      const family = familyOf(row.key);
      const files = family && familyFiles.get(family);
      if (files && files.every((f) => !reached.has(f))) row.panel = { family, files };
    }
  }
  for (const p of usableStems) p.keysWithPrefix = [...keys.keys()].filter((k) => k.startsWith(p.prefix)).length;
  return { rows, prefixes: usableStems, unknown, reached };
}

/** What the class means for the removal proposal (dispatch U6). */
export function proposal(row) {
  if (row.panel) {
    return `keep: unconnected panel (stays): family ${row.panel.family} is used only by files src/main.ts does not reach: ${row.panel.files.slice(0, 3).join(', ')}`;
  }
  if (row.cls === 'd') {
    if (row.kinds === 'test') return 'keep until checked: used only in test or harness code, cause not assigned';
    if (row.kinds === 'substring') return 'check by hand: name occurs only inside a longer name or in a file outside the name scan';
    return 'check by hand: used only outside production code';
  }
  if (row.cls === 'e' && row.kinds === 'value-in-front') return 'check by hand: plain text written in front code (suspected hard-coded text), not a removal candidate';
  return { a: 'used', b: 'used (Rust)', c: 'uncertain: dynamic prefix', e: 'orphan: candidate for removal in a separate topic' }[row.cls];
}

/** `git grep -F` of a plain name, without a size limit: the paths that contain it. Two passes, so the whole repository
 * is covered even when a sparse checkout leaves files out of the working tree (this worktree skips gra-robocza/):
 * `--cached` reads the index (every tracked file), `--untracked` the untracked files that are not ignored. Outside
 * locales/ and dyspozycje/, as the dispatch's U4 test requires. */
export function gitGrep(key, root = ROOT) {
  const found = new Set();
  for (const scope of ['--cached', '--untracked']) {
    try {
      const out = execFileSync('git', ['-C', root, 'grep', '-F', '-l', scope, '-e', key, '--', ':!locales', ':!dyspozycje'],
        { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8');
      for (const path of out.split('\n')) if (path) found.add(path);
    } catch (err) {
      if (err.status !== 1) throw err;
    }
  }
  return [...found];
}

/** Sources for the name scan: tracked and untracked, not ignored, text only, not generated, up to NAME_SCAN_LIMIT bytes.
 * `large` lists the bigger text files, which only the class e test (gitGrep) sees. */
export function listSources(root = ROOT) {
  const paths = execFileSync('git', ['-C', root, 'ls-files', '--cached', '--others', '--exclude-standard', '-z'], { maxBuffer: 1 << 28 })
    .toString('utf8').split('\0').filter(Boolean);
  const sources = [];
  const large = [];
  for (const path of paths) {
    if (BINARY.test(path) || GENERATED.test(path)) continue;
    const kind = kindOf(path);
    if (!kind) continue;
    const abs = root + path;
    const st = statSync(abs, { throwIfNoEntry: false });
    if (!st || !st.isFile()) continue;
    if (st.size > NAME_SCAN_LIMIT) {
      large.push(path);
      continue;
    }
    const text = readFileSync(abs, 'utf8');
    if (!text.includes('\0')) sources.push({ path, kind, text });
  }
  return { sources, large };
}

function main(argv) {
  const outAt = argv.indexOf('--out');
  const keys = keyLocations(new URL('../../../locales/', import.meta.url));
  const { sources, large } = listSources();
  const { rows, prefixes, unknown, reached } = analyze({ keys, sources, grepKey: (key) => gitGrep(key) });
  const count = (pred) => rows.filter(pred).length;
  console.log(`keys (pl + en): ${rows.length}`);
  for (const c of 'abcde') console.log(`  class ${c}: ${count((r) => r.cls === c)}`);
  console.log(`  class d, kinds substring: ${count((r) => r.cls === 'd' && r.kinds === 'substring')}`);
  console.log(`  class e, kinds value-in-front (check by hand): ${count((r) => r.cls === 'e' && r.kinds === 'value-in-front')}`);
  console.log(`  class d or e, unconnected panel (stays): ${count((r) => r.panel)}`);
  console.log(`front files reached from ${ENTRY}: ${reached ? reached.size : 'entry not among the sources, no panel inferred'}`);
  console.log(`dynamic prefixes: ${prefixes.length} (front: ${prefixes.filter((p) => p.origin !== 'format').length}, rust: ${prefixes.filter((p) => p.origin === 'format').length}; with no key: ${prefixes.filter((p) => p.keysWithPrefix === 0).length})`);
  console.log(`translator calls whose key no prefix explains: ${unknown.filter((u) => u.origin === 'translator').length}`);
  console.log(`templates and concatenations with a key-shaped text and no usable head: ${unknown.filter((u) => u.origin === 'template').length}`);
  console.log(`text files over ${NAME_SCAN_LIMIT} bytes, not name-scanned (class e test still covers them): ${large.length}`);
  const files = [...new Set(rows.map((r) => r.file))].sort();
  for (const f of files) console.log(`  ${f}: ${'abcde'.split('').map((c) => `${c}=${count((r) => r.file === f && r.cls === c)}`).join(' ')}`);
  if (outAt >= 0) {
    const dir = argv[outAt + 1];
    mkdirSync(dir, { recursive: true });
    const esc = (s) => String(s ?? '').replace(/\s+/g, ' ');
    const lines = ['key\tftl_file\tline\tclass\tkinds\tevidence\tproposal'];
    for (const r of rows.filter((x) => x.cls !== 'a' && x.cls !== 'b')) {
      lines.push([r.key, r.file, r.line, r.cls, r.kinds, esc(r.evidence.slice(0, 3).join(', ')), proposal(r)].join('\t'));
    }
    writeFileSync(`${dir}/keys.tsv`, `${lines.join('\n')}\n`);
    const pre = ['prefix\twhere\torigin\tkeys_with_prefix', ...prefixes.map((p) => `${p.prefix}\t${p.where}\t${p.origin}\t${p.keysWithPrefix}`)];
    writeFileSync(`${dir}/prefixes.tsv`, `${pre.join('\n')}\n`);
    const unexplained = ['where\torigin\tcode', ...unknown.map((u) => `${u.where}\t${u.origin}\t${esc(u.text)}`)];
    writeFileSync(`${dir}/unexplained-calls.tsv`, `${unexplained.join('\n')}\n`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));

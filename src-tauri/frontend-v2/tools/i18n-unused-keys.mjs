/**
 * i18n-unused-keys.mjs: which message keys of locales/ nothing uses (R-CLAUDE-D5-I18N-KLUCZE-NIEUZYWANE-20261224).
 *
 * A report, not a gate: it prints a summary, optionally writes TSV files, and exits 0 whatever it finds.
 * Classes, checked in this order:
 *   a  name used in production front code (src-tauri/frontend-v2/, not tests or tools)
 *   b  name used in production Rust code (rust-port/, src-tauri/, not tests)
 *   c  no a/b, but a key-like prefix from production code can build it (dynamic key, uncertain)
 *   d  name only outside production code: tests, harnesses, fixtures, tools, docs, data, other files
 *   e  name nowhere in the repository (outside locales/ and dyspozycje/) and no dynamic prefix builds it
 * "Name used" is a hyphen-aligned match anywhere in the file text, comments included. That is the conservative
 * direction: a hit can only move a key out of class e, never into it. Translator calls with a non-literal key that
 * no prefix explains are listed as a warning, because only the literal search covers them.
 *
 * Usage: node tools/i18n-unused-keys.mjs [--out <dir>]   (<dir>/keys.tsv, <dir>/prefixes.tsv, <dir>/unexplained-calls.tsv)
 */
import ts from 'typescript';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { FluentResource } from '@fluent/bundle';
import { loadMessages } from './i18n-overlay.mjs';
import { translatorNames } from './i18n-keys.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const SKIPPED = /^(locales|dyspozycje)\//;
const BINARY = /\.(png|jpe?g|gif|webp|ico|ttf|woff2?|otf|glb|gltf|bin|wasm|zip|gz|tar|xlsx|docx|pdf|mp3|ogg|wav|mp4|webm)$/i;
const GENERATED = /(^|\/)(node_modules|\.target|target)\//;
const TEST_PATH = /(\.test\.[cm]?[jt]sx?$|\.spec\.|\.fixture\.|fixture|harness|testTranslator|(^|\/)tools\/|(^|\/)tests?\/|__tests__|_test\.rs$|(^|\/)benches\/)/i;
const PREFIX_WORD = /^[a-z][a-z0-9_]*(?:-[a-z0-9_]+)*-?$/;
const RUN = /[A-Za-z0-9_-]+/g;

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

/** Static text before the first placeholder of a key expression, or `null` when it has none. */
function staticHead(e) {
  if (ts.isTemplateExpression(e)) return e.head.text;
  if (isPlus(e)) {
    let left = e.left;
    while (isPlus(left)) left = left.left;
    if (ts.isTemplateExpression(left)) return left.head.text;
    return ts.isStringLiteral(left) ? left.text : null;
  }
  return null;
}

/** Dynamic key prefixes of a TS/JS production file, and the translator calls whose key is not analysable. */
export function frontPrefixes(text, file) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const names = translatorNames(sf);
  const prefixes = new Map();
  const unknown = [];
  const translated = new Set();
  const line = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const add = (n, head, origin) => {
    const at = `${file}:${line(n)}`;
    if (usable(head)) prefixes.set(`${head}|${at}`, { prefix: head, where: at, origin });
    else if (origin === 'translator') unknown.push({ where: at, text: n.getText(sf).slice(0, 60) });
  };
  const visit = (n) => {
    // A helper that builds a key from a literal prefix and a computed part, e.g. named(t, 'tile-improvement', key).
    if (ts.isCallExpression(n) && n.arguments.some((a) => !isLiteral(a))) {
      for (const a of n.arguments) if (isLiteral(a)) add(a, a.text, 'argument');
    }
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && names.has(n.expression.text) && n.arguments[0]
      && !isLiteral(n.arguments[0])) {
      const arg = n.arguments[0];
      translated.add(arg);
      const head = staticHead(arg);
      if (head === null) unknown.push({ where: `${file}:${line(arg)}`, text: arg.getText(sf).slice(0, 60) });
      else add(arg, head, 'translator');
    } else if (!translated.has(n) && (ts.isTemplateExpression(n) || (isPlus(n) && !isPlus(n.parent)))) {
      const head = staticHead(n);
      if (head !== null) add(n, head, 'template');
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

/** Keys of pl and en (`loadMessages`, as the i18n tests read them) with their .ftl file and line; pl wins. */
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
        if (e.value !== null && where.get(e.id) === null) where.set(e.id, { file, line: lineOf.get(e.id) ?? 0 });
      }
    }
  }
  return where;
}

/** Classifies every key; pure, so the test can feed it a small fixture. */
export function analyze({ keys, sources }) {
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
    const inside = sources.filter((src) => src.text.includes(row.key)).map((src) => src.path);
    if (inside.length) Object.assign(row, { cls: 'd', kinds: 'substring', evidence: inside });
  }
  return { rows, prefixes: usableStems, unknown };
}

/** What the class means for the removal proposal (dispatch U6). */
export function proposal(row) {
  if (row.cls === 'd') return row.kinds === 'test' ? 'keep: used only by tests/harnesses (panel not yet connected)' : 'check by hand: used only outside production code';
  return { a: 'used', b: 'used (Rust)', c: 'uncertain: dynamic prefix', e: 'orphan: candidate for removal in a separate topic' }[row.cls];
}

/** Sources of the repository: tracked and untracked, not ignored, text only, not generated. */
export function listSources(root = ROOT) {
  const paths = execFileSync('git', ['-C', root, 'ls-files', '--cached', '--others', '--exclude-standard', '-z'], { maxBuffer: 1 << 28 })
    .toString('utf8').split('\0').filter(Boolean);
  const out = [];
  for (const path of paths) {
    if (BINARY.test(path) || GENERATED.test(path)) continue;
    const kind = kindOf(path);
    if (!kind) continue;
    const abs = root + path;
    const st = statSync(abs, { throwIfNoEntry: false });
    if (!st || !st.isFile() || st.size > 2e6) continue;
    const text = readFileSync(abs, 'utf8');
    if (!text.includes('\0')) out.push({ path, kind, text });
  }
  return out;
}

function main(argv) {
  const outAt = argv.indexOf('--out');
  const keys = keyLocations(new URL('../../../locales/', import.meta.url));
  const { rows, prefixes, unknown } = analyze({ keys, sources: listSources() });
  const count = (pred) => rows.filter(pred).length;
  console.log(`keys (pl + en): ${rows.length}`);
  for (const c of 'abcde') console.log(`  class ${c}: ${count((r) => r.cls === c)}`);
  console.log(`dynamic prefixes: ${prefixes.length} (front: ${prefixes.filter((p) => p.origin !== 'format').length}, rust: ${prefixes.filter((p) => p.origin === 'format').length})`);
  console.log(`translator calls whose key no prefix explains: ${unknown.length}`);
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
    const pre = ['prefix\twhere\torigin', ...prefixes.map((p) => `${p.prefix}\t${p.where}\t${p.origin}`)];
    writeFileSync(`${dir}/prefixes.tsv`, `${pre.join('\n')}\n`);
    const unexplained = ['where\tcode', ...unknown.map((u) => `${u.where}\t${esc(u.text)}`)];
    writeFileSync(`${dir}/unexplained-calls.tsv`, `${unexplained.join('\n')}\n`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));

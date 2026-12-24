#!/usr/bin/env node
// Guard for the `paths:` filter of .github/workflows/frontend-v2.yml (R-CLAUDE-D5-CI-FRONTEND-SCIEZKI).
//
// Rule: every file outside src-tauri/frontend-v2 that a step of frontend-v2.yml reads from disk must match a
// `paths:` entry of that workflow, or the change to it would not start the workflow. Both `pull_request` and
// `push` must list the same paths.
//
// Method (static, no test is executed):
//   1. CI roots: every *.test.mjs under src/ and tools/ (the "Testy frontend-v2" step runs them all), the
//      npm scripts named in `run:` lines of the workflow (followed through `npm run` calls inside scripts) and
//      the files they name, the typecheck tsconfig `include` entries.
//   2. Closure: from each root, every frontend-v2 code file (.mjs .cjs .js .ts .tsx) named by a path that
//      resolves to an existing file (relative import, spawn name, `join`/`resolve`/`new URL` result) or by a
//      string value of a reached JSON file (manifests name scripts this way) is read and scanned.
//   3. Reads: in each scanned file, string literals and the results of `join`, `resolve`, `dirname`,
//      `fileURLToPath` and `new URL` calls are evaluated (string literals, `import.meta.url`, top-level
//      `const` values of the same file, `__dirname`-style constants such as `const ROOT = resolve(...)`).
//      A value that resolves to a file or directory of the repository outside src-tauri/frontend-v2 is a read
//      (a directory read counts every file below it). Template literals `prefix${x}` count as reads of the
//      directory `prefix`. `.git` is not a read. `gra/` is the web pin: it is read through `git show`/
//      `git archive` only and is listed as a pin reference, not a read.
//   4. A path-building call whose value cannot be evaluated (a variable without a known value) is an
//      "unresolved" site. It fails the check unless tools/check-frontend-ci-paths.exceptions.json lists the
//      file, the call text and a reason. An exception that matches nothing is stale and fails too.
//   5. Zero reads found is an error: the scanner or the workflow is broken, not a pass.
//
// CLI:   node tools/check-frontend-ci-paths.mjs            (exit 0 = consistent, 1 = violations)
// Tests: node --test tools/check-frontend-ci-paths.test.mjs

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { stripComments } from './check-dom-harness-ci.mjs';

const CODE_RE = /\.(mjs|cjs|js|ts|tsx|mts)$/;
const CALL_NAMES = ['join', 'resolve', 'dirname', 'fileURLToPath'];
const TOP_DIRS = /^(rust-port|locales|dyspozycje|docs|src-tauri|tests|\.github|tools|src|gra)\//;
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git']);
const EXCEPTIONS_FILE = 'tools/check-frontend-ci-paths.exceptions.json';
const WORKFLOW = '.github/workflows/frontend-v2.yml';
/** Read targets of an exception that are not repo paths (see checkCiPaths). */
export const MARKERS = new Set(['tmp', 'pin', 'outside', 'none']);

/** GitHub `paths:` glob to RegExp: `**` any characters (including `/`), `*` and `?` stay in one segment. */
export function globToRegExp(glob) {
  let out = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      if (glob[i + 2] === '/') { out += '(?:.*/)?'; i += 2; } else { out += '.*'; i += 1; }
    } else if (c === '*') out += '[^/]*';
    else if (c === '?') out += '[^/]';
    else out += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${out}$`);
}

/** `paths:` items of the `pull_request` and `push` triggers of the workflow, in file order. */
export function parseTriggerPaths(text) {
  const result = { pull_request: [], push: [] };
  let trigger = null;
  let inPaths = false;
  let keyIndent = -1;
  let inOn = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+$/, '');
    if (/^"?on"?:\s*$/.test(line)) { inOn = true; continue; }
    if (inOn && /^\S/.test(line)) inOn = false;
    if (!inOn) continue;
    const trig = line.match(/^(\s{2})(pull_request|push|workflow_dispatch):\s*$/);
    if (trig) { trigger = trig[2]; inPaths = false; continue; }
    const key = line.match(/^(\s*)paths:\s*$/);
    if (key && trigger && trigger !== 'workflow_dispatch') { inPaths = true; keyIndent = key[1].length; continue; }
    if (!inPaths) continue;
    if (line.trim() === '' || line.trim().startsWith('#')) continue;
    const item = line.match(/^(\s*)-\s*"?([^"]+?)"?\s*$/);
    if (item && item[1].length > keyIndent) {
      if (!item[2].startsWith('!')) result[trigger].push(item[2]);
      continue;
    }
    inPaths = false;
  }
  return result;
}

/** npm scripts run by the workflow `run:` lines, expanded through `npm run` calls inside the scripts. */
function scriptRoots(workflowText, scripts) {
  const names = new Set();
  const queue = [];
  for (const m of workflowText.matchAll(/npm run ([\w:.-]+)/g)) queue.push(m[1]);
  while (queue.length) {
    const name = queue.shift();
    if (names.has(name) || !Object.prototype.hasOwnProperty.call(scripts, name)) continue;
    names.add(name);
    for (const m of scripts[name].matchAll(/npm run ([\w:.-]+)/g)) queue.push(m[1]);
  }
  return names;
}

/** String literals of a comment-free source: { value, dynamic } (`dynamic`: template with `${`, value = prefix). */
export function stringLiterals(src) {
  const out = [];
  for (let i = 0; i < src.length; i++) {
    const q = src[i];
    if (q !== "'" && q !== '"' && q !== '`') continue;
    let j = i + 1;
    while (j < src.length && src[j] !== q) {
      if (src[j] === '\\') j++;
      else if (q !== '`' && src[j] === '\n') break;
      j++;
    }
    const body = src.slice(i + 1, j);
    if (q === '`' && body.includes('${')) {
      out.push({ value: body.slice(0, body.indexOf('${')), dynamic: true, index: i, end: j });
    } else if (!body.includes('\n')) {
      out.push({ value: body.replace(/\\(.)/g, '$1'), dynamic: false, index: i, end: j });
    }
    i = j;
  }
  return out;
}

/** Splits the argument list that starts at src[open] === '(' on top-level commas. */
export function parseArgs(src, open) {
  const args = [];
  let depth = 0;
  let start = open + 1;
  let i = open;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < src.length && src[j] !== c) { if (src[j] === '\\') j++; j++; }
      i = j;
    } else if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') {
      depth--;
      if (depth === 0) {
        const last = src.slice(start, i).trim();
        if (last !== '' || args.length > 0) args.push(last);
        return { args: args.filter((a) => a !== ''), end: i };
      }
    } else if (c === ',' && depth === 1) {
      args.push(src.slice(start, i).trim());
      start = i + 1;
    }
  }
  return null;
}

/** Right-hand side of `const NAME = ...` up to the first `;` or line end outside brackets. */
function constRhs(src, index) {
  let depth = 0;
  for (let i = index; i < src.length; i++) {
    const c = src[i];
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < src.length && src[j] !== c) { if (src[j] === '\\') j++; j++; }
      i = j;
    } else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if ((c === ';' || c === '\n') && depth <= 0) return src.slice(index, i).trim();
  }
  return src.slice(index).trim();
}

/**
 * True when the line `line` (1-based) names git and a subcommand that reads a revision's object store (show, archive,
 * ls-tree, cat-file) on the same line. Such a read goes to the pin, not to the working tree. Only the same line counts:
 * a neighbouring git line must not excuse a disk read.
 */
export function isGitCall(lines, line) {
  const text = lines[line - 1] ?? '';
  return /\bgit\b/.test(text) && /\b(show|archive|ls-tree|cat-file)\b/.test(text);
}

/** Calls whose value is a temporary directory created by the test itself: never a repo read. */
const TMP_CALLS = new Set(['tmpdir', 'mkdtempSync', 'mkdtemp']);

/**
 * Evaluates a path expression. Values: absolute path strings, { url } for URLs and { tmp: true } for temporary
 * directories. Returns undefined when the expression depends on something this scanner cannot know.
 * `names` maps a call name in the source to the path builder it stands for (only names imported from
 * node:path / node:url count, so Array#join or Promise.resolve are not paths).
 */
export function evalExpr(expr, ctx) {
  const e = expr.trim();
  if (e === '') return undefined;
  const lit = e.match(/^(['"`])((?:[^'"`\\]|\\.)*)\1$/s);
  if (lit) return lit[2].includes('${') ? undefined : lit[2].replace(/\\(.)/g, '$1');
  if (e === 'import.meta.url') return { url: pathToFileURL(ctx.file).href };
  if (/^[A-Za-z_$][\w$]*$/.test(e)) return ctx.env.get(e);
  const call = e.match(/^(new\s+URL|[A-Za-z_$][\w$.]*)\s*\(/);
  if (!call) return undefined;
  const open = e.indexOf('(', call[0].length - 1);
  const parsed = parseArgs(e, open);
  if (!parsed || parsed.end !== e.length - 1) return undefined;
  const callee = call[1].replace(/\s+/g, ' ');
  if (TMP_CALLS.has(callee.replace(/^\w+\./, ''))) return { tmp: true };
  const name = callee === 'new URL' ? 'new URL' : (ctx.names.get(callee) ?? (callee === 'new URL' ? 'new URL' : undefined));
  if (!name) return undefined;
  const vals = parsed.args.map((a) => evalExpr(a, ctx));
  if (vals.some((v) => v === undefined)) return undefined;
  if (vals.some((v) => v && v.tmp === true)) return { tmp: true };
  const asPath = (v) => (typeof v === 'string' ? v : v.url ? fileURLToPath(v.url) : undefined);
  if (name === 'new URL') {
    const base = vals[1] === undefined ? undefined : typeof vals[1] === 'string' ? pathToFileURL(vals[1]).href : vals[1].url;
    if (typeof vals[0] !== 'string' || (vals[1] !== undefined && !base)) return undefined;
    return { url: new URL(vals[0], base).href };
  }
  if (name === 'fileURLToPath') return asPath(vals[0]);
  if (name === 'dirname') return path.dirname(asPath(vals[0]));
  if (name === 'resolve') return path.resolve(ctx.dir, ...vals.map(asPath));
  if (name === 'join') return path.resolve(ctx.dir, path.join(...vals.map(asPath)));
  return undefined;
}

/** Which callee names of a file are path builders: `join`, `resolve`, ... imported from node:path / node:url. */
export function pathBuilderNames(src) {
  const names = new Map();
  for (const m of src.matchAll(/import\s+(?:(\*\s+as\s+)?([\w$]+)\s*,?\s*)?(?:\{([^}]*)\})?\s*from\s+['"](node:)?(path|url|os)['"]/g)) {
    const mod = m[5];
    if (m[2] && (mod === 'path' || mod === 'url')) names.set(`${m[2]}`, 'module');
    for (const part of (m[3] ?? '').split(',')) {
      const [orig, alias] = part.trim().split(/\s+as\s+/);
      if (!orig) continue;
      const local = (alias ?? orig).trim();
      if (['join', 'resolve', 'dirname', 'fileURLToPath'].includes(orig.trim())) names.set(local, orig.trim());
      if (orig.trim() === 'tmpdir' || orig.trim() === 'mkdtempSync') names.set(local, 'tmp');
    }
  }
  return names;
}

/**
 * Parameters of `function` declarations and arrow functions. `name = expr` binds the name to the default (the only
 * value the scanner can know); a plain or destructured parameter is unknown, so its names are unbound (an empty
 * expression evaluates to undefined). A name with an unknown value anywhere in the file is not bound (fail closed).
 */
export function paramBindings(src) {
  const out = [];
  const add = (args) => {
    for (const a of args) {
      const d = a.match(/^([A-Za-z_$][\w$]*)\s*=\s*([\s\S]+)$/);
      if (d) out.push({ name: d[1], rhs: () => d[2].trim() });
      else for (const id of a.match(/[A-Za-z_$][\w$]*/g) ?? []) out.push({ name: id, rhs: () => '' });
    }
  };
  for (const m of src.matchAll(/\bfunction\s*[\w$]*\s*\(/g)) {
    const parsed = parseArgs(src, m.index + m[0].length - 1);
    if (parsed) add(parsed.args);
  }
  for (const m of src.matchAll(/\(([^()]*)\)\s*=>/g)) {
    const parsed = parseArgs(src, m.index);
    if (parsed) add(parsed.args);
  }
  return out;
}

/** Top-level and local `const`/`let NAME = expr` and parameters of one file in source order; a name bound twice is dropped. */
function fileBindings(src, file) {
  const names = pathBuilderNames(src);
  // `path.join(...)` style: a default or namespace import of node:path (or node:url) gives a module name.
  const moduleNames = [...names].filter(([, v]) => v === 'module').map(([k]) => k);
  const ctx = { file, dir: path.dirname(file), env: new Map(), names: new Map() };
  for (const [k, v] of names) if (v !== 'module') ctx.names.set(k, v);
  for (const mod of moduleNames) for (const f of ['join', 'resolve', 'dirname', 'fileURLToPath']) ctx.names.set(`${mod}.${f}`, f);
  // A name is bound when every `const`/`let` of that name in the file evaluates to the same value. Three passes
  // let a constant refer to one declared after it in source order (a name bound twice is checked the same way).
  const decls = [...src.matchAll(/\b(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*/g)]
    .map((m) => ({ name: m[1], rhs: () => constRhs(src, m.index + m[0].length) }));
  decls.push(...paramBindings(src));
  for (let pass = 0; pass < 3; pass++) {
    const values = new Map();
    for (const d of decls) {
      const v = evalExpr(d.rhs(), ctx);
      const list = values.get(d.name) ?? [];
      list.push(v);
      values.set(d.name, list);
    }
    for (const [name, list] of values) {
      const first = list[0];
      if (first === undefined) { ctx.env.delete(name); continue; }
      if (list.every((v) => JSON.stringify(v) === JSON.stringify(first))) ctx.env.set(name, first);
      else ctx.env.delete(name);
    }
  }
  return ctx;
}

function insideDir(p, dir) {
  return p === dir || p.startsWith(dir + path.sep);
}

function walkFiles(dir, out = []) {
  for (const name of readdirSync(dir).sort()) {
    if (SKIP_DIRS.has(name)) continue;
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walkFiles(p, out);
    else out.push(p);
  }
  return out;
}

/** Returns the path when it exists on disk, otherwise undefined. */
function existing(p) {
  return existsSync(p) ? p : undefined;
}

/**
 * Scans the CI closure of frontend-v2.yml.
 * @param {{ feDir: string, repoRoot: string, workflowText: string, scripts: Record<string,string>, testFiles: string[] }} input
 * @returns {{ reads: Map<string, string[]>, pinRefs: Map<string, string[]>, unresolved: Array<{file: string, line: number, call: string}>, scanned: string[] }}
 */
export function scanCi({ feDir, repoRoot, workflowText, scripts, testFiles }) {
  const reads = new Map();
  const pinRefs = new Map();
  const unresolved = [];
  const scanned = new Set();
  const queue = [];
  const addRead = (rel, ref) => {
    if (!reads.has(rel)) reads.set(rel, []);
    reads.get(rel).push(ref);
  };
  const relTo = (abs, base) => path.relative(base, abs).split(path.sep).join('/');
  const jsonQueue = [];
  // The exceptions file is this guard's own data: its strings are read targets to check, not manifest paths to scan.
  const exceptionsAbs = path.join(feDir, EXCEPTIONS_FILE);
  const enqueue = (abs) => {
    if (CODE_RE.test(abs) && !scanned.has(abs)) { scanned.add(abs); queue.push(abs); }
    else if (abs.endsWith('.json') && abs !== exceptionsAbs && !scanned.has(abs)) { scanned.add(abs); jsonQueue.push(abs); }
  };

  // Resolves one path value found in a file; values outside the repo are ignored. `lines` are the comment-free
  // lines of the source (null for JSON manifests, whose gra/ values are pin names passed on as data).
  const classify = (abs, fromFile, line, lines) => {
    if (!abs || !insideDir(abs, repoRoot)) return;
    const rel = relTo(abs, repoRoot);
    const ref = `${relTo(fromFile, repoRoot)}:${line}`;
    if (insideDir(abs, feDir)) {
      if (existing(abs) && statSync(abs).isFile()) enqueue(abs);
      return;
    }
    if (rel === 'gra' || rel.startsWith('gra/')) {
      // The web pin is read only through git object commands (show, archive, ls-tree, cat-file; see isGitCall).
      // Any other gra/ path is read from disk: it is a read and must be covered by paths, like any other.
      if (lines === null || isGitCall(lines, line)) {
        if (!pinRefs.has(rel)) pinRefs.set(rel, []);
        pinRefs.get(rel).push(ref);
        return;
      }
    }
    if (rel === '.git' || rel.startsWith('.git/') || rel.includes('/.git/') || rel.includes('node_modules')) return;
    if (!existing(abs)) return;
    if (statSync(abs).isDirectory()) {
      // An ancestor of the frontend (the repo root, src-tauri) is a base for paths, not a read of its files.
      if (insideDir(feDir, abs)) return;
      for (const f of walkFiles(abs)) addRead(relTo(f, repoRoot), ref);
    } else addRead(rel, ref);
  };

  // Scans literal values and path-building calls of one source text.
  const scanSource = (file, src, isJson) => {
    const stripped = isJson ? src : stripComments(src);
    const srcLines = isJson ? null : stripped.split('\n');
    const base = isJson ? [feDir, repoRoot, path.dirname(file)] : [path.dirname(file), feDir, repoRoot];
    const lineOf = (index) => stripped.slice(0, index).split('\n').length;
    if (isJson) {
      for (const m of stripped.matchAll(/"((?:[^"\\\n]|\\.)*)"/g)) {
        const v = m[1];
        if (!TOP_DIRS.test(v) && !v.startsWith('./') && !v.startsWith('../')) continue;
        for (const b of base) {
          const abs = path.resolve(b, v);
          if (existing(abs)) { classify(abs, file, lineOf(m.index), isJson ? null : srcLines); break; }
        }
      }
      return;
    }
    const ctx = fileBindings(stripped, file);
    const literals = stringLiterals(stripped);
    const inLiteral = (index) => literals.some((l) => index > l.index && index < l.end);
    const builderRe = /(?<![\w$.])(join|resolve|dirname|fileURLToPath)\s*\(|(?<![\w$])([\w$]+\.(?:join|resolve|dirname|fileURLToPath))\s*\(|new\s+URL\s*\(/g;
    for (const m of stripped.matchAll(builderRe)) {
      if (inLiteral(m.index)) continue; // builder text inside a string is data, not a call
      const callee = m[1] ?? m[2] ?? 'new URL';
      const open = stripped.indexOf('(', m.index);
      const parsed = parseArgs(stripped, open);
      if (!parsed) continue;
      const callText = stripped.slice(m.index, parsed.end + 1).replace(/\s+/g, ' ');
      if (callee !== 'new URL' && !ctx.names.has(callee)) continue; // not a path builder in this file
      const value = evalExpr(stripped.slice(m.index, parsed.end + 1), ctx);
      if (value === undefined) {
        unresolved.push({ file: relTo(file, repoRoot), line: lineOf(m.index), call: callText.slice(0, 200) });
        continue;
      }
      if (value.tmp) continue;
      const abs = typeof value === 'string' ? value : fileURLToPath(value.url);
      classify(abs, file, lineOf(m.index), srcLines);
    }
    for (const lit of literals) {
      const v = lit.value;
      // A `gra/` name in a plain string is a pin name (the web pin read through git, or a copy made by git archive).
      // It is no read by itself: a path built from it is a call (classified above, or unresolved and declared).
      if (v === 'gra' || v.startsWith('gra/')) continue;
      if (!TOP_DIRS.test(v) && !v.startsWith('./') && !v.startsWith('../')) continue;
      if (/\s/.test(v) && !v.includes('/')) continue;
      if (lit.dynamic) {
        if (!v.endsWith('/')) continue;
        for (const b of base) {
          const abs = path.resolve(b, v);
          if (existing(abs)) { classify(abs, file, lineOf(lit.index), srcLines); break; }
        }
        continue;
      }
      for (const b of base) {
        const abs = path.resolve(b, v);
        if (existing(abs)) { classify(abs, file, lineOf(lit.index), srcLines); break; }
      }
    }
  };

  // CI roots: every frontend-v2 test file, the scripts of the workflow and the typecheck inputs.
  for (const t of testFiles) enqueue(path.join(feDir, t));
  for (const name of scriptRoots(workflowText, scripts)) {
    for (const tok of scripts[name].matchAll(/([\w./-]+\.(?:mjs|cjs|js|ts|json|sh))\b/g)) {
      for (const b of [feDir, path.join(feDir, 'tools', 'dom-harness')]) {
        const abs = path.resolve(b, tok[1]);
        if (existing(abs) && statSync(abs).isFile()) { if (insideDir(abs, feDir)) enqueue(abs); else classify(abs, path.join(feDir, 'package.json'), 0, null); break; }
      }
    }
  }
  for (const tsconfig of ['tsconfig.json', 'tools/dom-harness/tsconfig.json']) {
    const abs = path.join(feDir, tsconfig);
    if (!existsSync(abs)) continue;
    const cfg = JSON.parse(readFileSync(abs, 'utf8').replace(/\/\/.*$/gm, ''));
    for (const inc of cfg.include ?? []) {
      const p = path.resolve(path.dirname(abs), inc);
      if (existsSync(p) && statSync(p).isDirectory()) for (const f of walkFiles(p)) { if (insideDir(f, feDir)) enqueue(f); else classify(f, abs, 0, null); }
      else if (insideDir(p, feDir)) enqueue(p);
      else classify(p, abs, 0, null);
    }
  }

  // Closure: code files and JSON manifests reached by a path value. JSON string values are scanned too, since
  // manifests name the scripts that a step runs. Repeat until nothing new is reached.
  while (queue.length || jsonQueue.length) {
    while (queue.length) {
      const file = queue.shift();
      scanSource(file, readFileSync(file, 'utf8'), false);
    }
    while (jsonQueue.length) {
      const file = jsonQueue.shift();
      scanSource(file, readFileSync(file, 'utf8'), true);
    }
  }
  return {
    reads,
    pinRefs,
    unresolved,
    scanned: [...scanned].map((f) => relTo(f, feDir)).sort(),
  };
}

/**
 * Coverage and exceptions check. Pure apart from reading the files named by the exceptions.
 * Exceptions (`exceptions.unresolved`): one entry per unresolved call, `{ file, wywolania: [{ wywolanie, cel, powod }] }`.
 * `wywolanie` is the call text, `powod` the reason (min. 40 characters) and `cel` the read target of that call:
 *   - a repo path (file or directory) it reads; it must exist and be covered by `paths` (every file below a directory);
 *   - a marker (MARKERS): `tmp` a temporary directory made by the test or harness; `pin` a directory filled from a
 *     git object (git archive/show) outside the repo; `outside` a path outside the repo (tool or browser cache);
 *     `none` no file is read (the value is compared or written, never opened for reading).
 * A target under `gra/` is never accepted: the web pin is read through git only.
 */
export function checkCiPaths({ scan, paths, exceptions, repoRoot }) {
  const errors = [];
  const globs = paths.map((p) => ({ glob: p, re: globToRegExp(p) }));
  const covered = (rel) => globs.some((g) => g.re.test(rel));
  const uncoveredReads = [...scan.reads.keys()].filter((r) => !covered(r)).sort();
  for (const r of uncoveredReads) {
    errors.push(`read outside the paths of frontend-v2.yml: ${r} (read by ${scan.reads.get(r).slice(0, 3).join(', ')})`);
  }
  if (scan.reads.size === 0) {
    errors.push('no external reads found: the scanner or the workflow is broken (an empty result is not a pass)');
  }
  const accepted = new Map(); // file -> [{ wywolanie, cel, powod }]; one entry covers every occurrence of its call text
  for (const e of exceptions.unresolved) {
    for (const w of e.wywolania ?? []) {
      if (typeof w.powod !== 'string' || w.powod.trim().length < 40) errors.push(`exception without a reason (min. 40 characters): ${e.file} ${w.wywolanie}`);
      const cels = Array.isArray(w.cel) ? w.cel : [w.cel];
      if (cels.length === 0 || cels.some((c) => typeof c !== 'string' || c.trim() === '')) errors.push(`exception without a read target (cel): ${e.file} ${w.wywolanie}`);
      accepted.set(e.file, [...(accepted.get(e.file) ?? []), w]);
    }
  }
  const celCache = new Map();
  /** Problems of one read target: outside paths, under gra/, missing (stale) or outside the repository. */
  const celProblems = (cel) => {
    if (MARKERS.has(cel)) return [];
    if (!celCache.has(cel)) {
      let problems = [];
      const abs = path.resolve(repoRoot, cel);
      if (cel === 'gra' || cel.startsWith('gra/')) problems = ['gra/ is read through git show/archive only'];
      else if (!insideDir(abs, repoRoot)) problems = ['target outside the repository'];
      else if (!existsSync(abs)) problems = ['target does not exist (stale)'];
      else {
        const files = statSync(abs).isDirectory() ? walkFiles(abs) : [abs];
        problems = files.map((f) => path.relative(repoRoot, f).split(path.sep).join('/')).filter((r) => !covered(r)).map((r) => `${r} is outside paths`);
      }
      celCache.set(cel, problems);
    }
    return celCache.get(cel);
  };
  const found = new Map();
  for (const u of scan.unresolved) {
    found.set(u.file, [...(found.get(u.file) ?? []), u.call]);
  }
  for (const [file, calls] of found) {
    const list = accepted.get(file) ?? [];
    const used = new Set();
    for (const c of new Set(calls)) {
      const w = list.find((x) => x.wywolanie === c);
      if (!w) {
        errors.push(`path not resolved by the scanner, add it to the exceptions with its read target and a reason: ${file} ${c}`);
        continue;
      }
      used.add(w);
      for (const cel of Array.isArray(w.cel) ? w.cel : [w.cel]) {
        if (typeof cel !== 'string' || cel.trim() === '') continue; // reported above as a missing read target
        for (const problem of celProblems(cel)) errors.push(`unresolved call reads outside paths (or cannot be checked): ${file} ${c} -> ${cel}: ${problem}`);
      }
    }
    for (const w of list) if (!used.has(w)) errors.push(`stale exception, no such unresolved call any more: ${file} ${w.wywolanie}`);
    accepted.delete(file);
  }
  for (const [file, list] of accepted) {
    for (const w of list) errors.push(`stale exception, no such unresolved call any more: ${file} ${w.wywolanie}`);
  }
  return {
    errors,
    uncoveredReads,
    readCount: scan.reads.size,
    unresolvedCount: scan.unresolved.length,
    pinRefCount: scan.pinRefs.size,
    scannedCount: scan.scanned.length,
  };
}

/** Reads the real inputs of the repo. */
export function loadRepoInputs(feDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')) {
  const repoRoot = path.resolve(feDir, '..', '..');
  const workflowText = readFileSync(path.join(repoRoot, WORKFLOW), 'utf8');
  const pkg = JSON.parse(readFileSync(path.join(feDir, 'package.json'), 'utf8'));
  const testFiles = ['src', 'tools']
    .flatMap((d) => walkFiles(path.join(feDir, d)))
    .filter((f) => f.endsWith('.test.mjs'))
    .map((f) => path.relative(feDir, f).split(path.sep).join('/'))
    .sort();
  const exceptions = JSON.parse(readFileSync(path.join(feDir, EXCEPTIONS_FILE), 'utf8'));
  return { feDir, repoRoot, workflowText, scripts: pkg.scripts ?? {}, testFiles, exceptions };
}

export function runCheck(inputs, { workflowText = inputs.workflowText } = {}) {
  const triggers = parseTriggerPaths(workflowText);
  const scan = scanCi({ ...inputs, workflowText });
  const result = checkCiPaths({ scan, paths: triggers.push, exceptions: inputs.exceptions, repoRoot: inputs.repoRoot });
  if (JSON.stringify(triggers.push) !== JSON.stringify(triggers.pull_request)) {
    result.errors.push('paths of push and pull_request differ');
  }
  return { ...result, triggers, scan };
}

// CLI entry point.
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const inputs = loadRepoInputs();
  const result = runCheck(inputs);
  console.log(`check-frontend-ci-paths: files scanned: ${result.scannedCount}; reads outside frontend-v2: ${result.readCount}; gra/ pin references (not reads): ${result.pinRefCount}; unresolved calls (with exceptions): ${result.unresolvedCount}`);
  if (result.errors.length > 0) {
    for (const e of result.errors) console.error(`check-frontend-ci-paths: ${e}`);
    console.error(`check-frontend-ci-paths: violations: ${result.errors.length}`);
    process.exit(1);
  }
  console.log('check-frontend-ci-paths: ok');
}

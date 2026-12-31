#!/usr/bin/env node
// Guard for tools/dom-harness/run-*.mjs (R-CLAUDE-D5-HARNESS-RUST-PATH-CI).
//
// Rule: every run-*.mjs harness is either executed by a CI workflow, or has an explicit entry with a reason in
// tools/dom-harness-ci-exceptions.json. Stale entries (file gone, or file now run by CI) are errors too.
//
// Reachability is computed from CI roots: `npm run <script>` calls in .github/workflows/*.yml (the script's
// `dom-harness/<file>.mjs` command) and direct `dom-harness/<file>.mjs` references there. From a reached harness
// file we follow only execution edges: `import ... from './x.mjs'` and quoted file names ('x.mjs') in code that a
// runner passes to spawn. Comments are stripped before the scan (stripComments), so a file name mentioned in a
// comment, quoted or not, is not coverage. A runner spawned by another runner (run-newgame-current.mjs ->
// run-repin-ui2f.mjs) therefore counts as run.
//
// CLI:   node tools/check-dom-harness-ci.mjs          (exit 0 = consistent, 1 = violations)
//        node tools/check-dom-harness-ci.mjs --list   (also prints the harnesses not run by CI)
// Tests: node --test tools/check-dom-harness-ci.test.mjs

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const NPM_RUN_RE = /npm run ([\w:.-]+)/g;
const DIRECT_RE = /dom-harness\/([\w.-]+\.mjs)/g;
// Shell loop in a workflow: `for h in a b c; do ... "tools/dom-harness/$h.mjs" ...; done`. Every listed word is a CI root
// when the loop body runs the harness through the loop variable (R-CLAUDE-D5-STRAZNIK-HARNESS-PETLA).
const FOR_LOOP_RE = /\bfor\s+(\w+)\s+in\s+([^;\n]+);\s*do\b([\s\S]*?)\bdone\b/g;
const WORD_RE = /^[\w.-]+$/;
const IMPORT_RE = /(?:\bfrom\s+|\bimport\s*\(\s*)['"](?:\.\.?\/)?([\w.-]+\.mjs)['"]/g;
const QUOTED_RE = /['"](?:[\w.-]+\/)*([\w.-]+\.mjs)['"]/g;
const RUN_FILE_RE = /^run-.+\.mjs$/;
const MIN_REASON_LENGTH = 20;

/**
 * Replaces // line comments and block comments with whitespace, leaving string literals ('', "", ``) untouched so
 * that code such as 'http://host/*' is not mistaken for a comment. An unterminated ' or " ends at the line end.
 * Regex literals are not parsed; a quote inside one can only hide code from the scan (a false "not run by CI"),
 * never add coverage.
 * @param {string} src
 * @returns {string}
 */
export function stripComments(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    const next = src[i + 1];
    if (c === '/' && next === '/') {
      const end = src.indexOf('\n', i);
      i = end === -1 ? src.length : end;
    } else if (c === '/' && next === '*') {
      const end = src.indexOf('*/', i + 2);
      out += ' ';
      i = end === -1 ? src.length : end + 2;
    } else if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < src.length && src[j] !== c) {
        if (src[j] === '\\') j++;
        else if (c !== '`' && src[j] === '\n') break;
        j++;
      }
      out += src.slice(i, Math.min(j + 1, src.length));
      i = j + 1;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/**
 * Pure check. Inputs are plain data so the test can feed synthetic repos.
 * @param {{ harnessFiles: string[], readHarness: (name: string) => string, scripts: Record<string, string>,
 *           workflowTexts: string[], exceptions: Record<string, string> }} input
 * @returns {{ errors: string[], uncovered: string[], covered: string[] }}
 */
export function checkDomHarnessCi({ harnessFiles, readHarness, scripts, workflowTexts, exceptions }) {
  const known = new Set(harnessFiles);
  const covered = new Set();
  const queue = [];
  const reach = (name) => {
    if (known.has(name) && !covered.has(name)) {
      covered.add(name);
      queue.push(name);
    }
  };
  const reachFromCommand = (text) => {
    for (const m of text.matchAll(DIRECT_RE)) reach(m[1]);
  };

  // CI roots: npm scripts invoked by a workflow, and direct dom-harness references in a workflow.
  for (const wf of workflowTexts) {
    // YAML comments are not commands: whole comment lines and trailing ` # ...` comments are removed, so a loop or
    // a file name quoted in a comment is not coverage. (A ` #` inside a quoted string only hides code: never adds coverage.)
    const code = wf
      .split('\n')
      .filter((line) => !/^\s*#/.test(line))
      .map((line) => line.replace(/\s#.*$/, ''))
      .join('\n');
    for (const m of code.matchAll(NPM_RUN_RE)) {
      if (Object.prototype.hasOwnProperty.call(scripts, m[1])) reachFromCommand(scripts[m[1]]);
    }
    for (const m of code.matchAll(DIRECT_RE)) reach(m[1]);
    for (const m of code.matchAll(FOR_LOOP_RE)) {
      const [, variable, words, body] = m;
      // The harness must be started by `node` through the loop variable; a mere mention (echo, a log line) is not a run.
      const runsByVariable = new RegExp(`\\bnode\\b[^\\n;|&]*dom-harness/\\$\\{?${variable}\\}?\\.mjs`);
      if (!runsByVariable.test(body)) continue;
      for (const word of words.trim().split(/\s+/)) {
        if (WORD_RE.test(word)) reach(`${word}.mjs`);
      }
    }
  }
  // Transitive closure over execution edges (import or spawned file name) from reached harness files.
  while (queue.length > 0) {
    const src = stripComments(readHarness(queue.shift()));
    for (const re of [IMPORT_RE, QUOTED_RE]) {
      for (const m of src.matchAll(re)) reach(m[1]);
    }
  }

  const errors = [];
  const runFiles = harnessFiles.filter((f) => RUN_FILE_RE.test(f)).sort();
  const uncovered = runFiles.filter((f) => !covered.has(f));

  for (const f of uncovered) {
    if (!Object.prototype.hasOwnProperty.call(exceptions, f)) {
      errors.push(`not run by CI and without an entry in dom-harness-ci-exceptions.json: ${f}`);
    }
  }
  for (const [f, reason] of Object.entries(exceptions)) {
    if (!known.has(f)) {
      errors.push(`exception entry for a missing harness file: ${f}`);
      continue;
    }
    if (!RUN_FILE_RE.test(f)) {
      errors.push(`exception refers to a file outside the run-*.mjs pattern: ${f}`);
    }
    if (covered.has(f)) {
      errors.push(`stale exception, CI already runs this harness (remove the entry): ${f}`);
    }
    if (typeof reason !== 'string' || reason.trim().length < MIN_REASON_LENGTH) {
      errors.push(`exception without a reason (min. ${MIN_REASON_LENGTH} characters): ${f}`);
    }
  }

  return { errors, uncovered, covered: [...covered].sort() };
}

/** Reads the real repo inputs: harness dir, package.json scripts, workflows, exceptions list. */
export function loadRepoInputs(toolsDir = fileURLToPath(new URL('.', import.meta.url))) {
  const harnessDir = join(toolsDir, 'dom-harness');
  const repoRoot = resolve(toolsDir, '../../..');
  const workflowsDir = join(repoRoot, '.github', 'workflows');
  if (!existsSync(harnessDir) || !existsSync(workflowsDir)) {
    throw new Error(`missing harness dir (${harnessDir}) or workflows dir (${workflowsDir})`);
  }
  const pkg = JSON.parse(readFileSync(join(toolsDir, '..', 'package.json'), 'utf8'));
  const workflowTexts = readdirSync(workflowsDir)
    .filter((n) => /\.ya?ml$/.test(n))
    .sort()
    .map((n) => readFileSync(join(workflowsDir, n), 'utf8'));
  const exceptions = JSON.parse(readFileSync(join(toolsDir, 'dom-harness-ci-exceptions.json'), 'utf8'));
  const harnessFiles = readdirSync(harnessDir).filter((n) => n.endsWith('.mjs')).sort();
  return {
    harnessFiles,
    readHarness: (name) => readFileSync(join(harnessDir, name), 'utf8'),
    scripts: pkg.scripts ?? {},
    workflowTexts,
    exceptions,
  };
}

// CLI entry point.
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const result = checkDomHarnessCi(loadRepoInputs());
  if (process.argv.includes('--list')) {
    console.log(`run-*.mjs outside CI (with an entry): ${result.uncovered.length}`);
    for (const f of result.uncovered) console.log(`  ${f}`);
  }
  if (result.errors.length > 0) {
    for (const e of result.errors) console.error(`check-dom-harness-ci: ${e}`);
    console.error(`check-dom-harness-ci: violations: ${result.errors.length}`);
    process.exit(1);
  }
  console.log(`check-dom-harness-ci: ok; harness files reached from CI: ${result.covered.length}; run-*.mjs outside CI with an entry: ${result.uncovered.length}`);
}

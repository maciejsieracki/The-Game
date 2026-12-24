#!/usr/bin/env node
// Guard for tools/dom-harness/run-*.mjs (R-CLAUDE-D5-HARNESS-RUST-PATH-CI).
//
// Rule: every run-*.mjs harness is either executed by a CI workflow, or has an explicit entry with a reason in
// tools/dom-harness-ci-exceptions.json. Stale entries (file gone, or file now run by CI) are errors too.
//
// Reachability is computed from CI roots: `npm run <script>` calls in .github/workflows/*.yml (the script's
// `dom-harness/<file>.mjs` command) and direct `dom-harness/<file>.mjs` references there. From a reached harness
// file we follow only execution edges: `import ... from './x.mjs'` and quoted file names ('x.mjs') that a runner
// passes to spawn. Unquoted mentions in comments do NOT count, so a doc reference is not coverage. A runner spawned by
// another runner (run-newgame-current.mjs -> run-repin-ui2f.mjs) therefore counts as run.
//
// CLI:   node tools/check-dom-harness-ci.mjs          (exit 0 = consistent, 1 = violations)
//        node tools/check-dom-harness-ci.mjs --list   (also prints the harnesses not run by CI)
// Tests: node --test tools/check-dom-harness-ci.test.mjs

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';

const NPM_RUN_RE = /npm run ([\w:.-]+)/g;
const DIRECT_RE = /dom-harness\/([\w.-]+\.mjs)/g;
const IMPORT_RE = /(?:\bfrom\s+|\bimport\s*\(\s*)['"](?:\.\.?\/)?([\w.-]+\.mjs)['"]/g;
const QUOTED_RE = /['"](?:[\w.-]+\/)*([\w.-]+\.mjs)['"]/g;
const RUN_FILE_RE = /^run-.+\.mjs$/;
const MIN_REASON_LENGTH = 20;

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
    for (const m of wf.matchAll(NPM_RUN_RE)) {
      if (Object.prototype.hasOwnProperty.call(scripts, m[1])) reachFromCommand(scripts[m[1]]);
    }
    for (const m of wf.matchAll(DIRECT_RE)) reach(m[1]);
  }
  // Transitive closure over execution edges (import or spawned file name) from reached harness files.
  while (queue.length > 0) {
    const src = readHarness(queue.shift());
    for (const re of [IMPORT_RE, QUOTED_RE]) {
      for (const m of src.matchAll(re)) reach(m[1]);
    }
  }

  const errors = [];
  const runFiles = harnessFiles.filter((f) => RUN_FILE_RE.test(f)).sort();
  const uncovered = runFiles.filter((f) => !covered.has(f));

  for (const f of uncovered) {
    if (!Object.prototype.hasOwnProperty.call(exceptions, f)) {
      errors.push(`nieuruchamiany w CI i bez wpisu w dom-harness-ci-exceptions.json: ${f}`);
    }
  }
  for (const [f, reason] of Object.entries(exceptions)) {
    if (!known.has(f)) {
      errors.push(`wpis dla nieistniejącego pliku harnessu: ${f}`);
      continue;
    }
    if (!RUN_FILE_RE.test(f)) {
      errors.push(`wpis dotyczy pliku spoza wzorca run-*.mjs: ${f}`);
    }
    if (covered.has(f)) {
      errors.push(`wpis nieaktualny, harness jest już uruchamiany w CI (usuń wpis): ${f}`);
    }
    if (typeof reason !== 'string' || reason.trim().length < MIN_REASON_LENGTH) {
      errors.push(`wpis bez uzasadnienia (min. ${MIN_REASON_LENGTH} znaków): ${f}`);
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
    throw new Error(`brak katalogu harnessu (${harnessDir}) lub workflowów (${workflowsDir})`);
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
    console.log(`run-*.mjs poza CI (z wpisem): ${result.uncovered.length}`);
    for (const f of result.uncovered) console.log(`  ${f}`);
  }
  if (result.errors.length > 0) {
    for (const e of result.errors) console.error(`check-dom-harness-ci: ${e}`);
    console.error(`check-dom-harness-ci: naruszeń: ${result.errors.length}`);
    process.exit(1);
  }
  console.log(`check-dom-harness-ci: ok; plików harnessu osiągniętych z CI: ${result.covered.length}; run-*.mjs poza CI z wpisem: ${result.uncovered.length}`);
}

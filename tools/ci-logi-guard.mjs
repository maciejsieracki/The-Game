#!/usr/bin/env node
// ci-logi-guard.mjs - guard: a test command in a workflow keeps its log for a red job.
// Topic: R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231.
//
// Rule 1: a line that runs a test command (cargo test, node --test, node tests/...,
// bash *.test.sh, npm run harness:*, node tools/dom-harness/*, node tools/ignorowane-testy.mjs --uruchom;
// not cargo test --no-run) goes through .github/scripts/run-logged.sh, so its output is kept in
// ${RUNNER_TEMP}/test-logs/. Lines in EXEMPT_LINES keep their own logs and are not checked;
// EXEMPT_FILES (whole files) is empty.
// Rule 2: a job with a wrapped line has, as its LAST step, an upload-artifact step
// that runs only on failure(), uses the pinned SHA, and uploads
// ${{ runner.temp }}/test-logs/. The last step matters: a step after it could fail
// without an upload.
// Rule 3: the wrapper script exists and is executable (checked with --root).
// Rule 4: in a job on a windows-* runner, a step that calls the wrapper sets shell: bash.
//
// Usage: node tools/ci-logi-guard.mjs [--root <repo dir>]
// Exit: 0 = no violation, 1 = violation, 2 = configuration or IO error.
// No external dependencies; the YAML reading follows the layout of this repository
// (jobs at 2 spaces, steps start with "      - ").

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const WRAPPER = '.github/scripts/run-logged.sh';
export const UPLOAD_SHA = 'actions/upload-artifact@b7c566a772e6b6bfb58ed0dc250532a479d7789f';
// Explicit exceptions. EXEMPT_FILES (whole files) is empty since round 2: every test command
// of every workflow goes through run-logged.sh or has a line exemption in EXEMPT_LINES.
export const EXEMPT_FILES = new Map();

// Line exemptions: a test command that keeps its own log and its own failure()-only upload.
// Matched by file, job and trimmed line text, so a changed line is a violation until it is reviewed again.
export const EXEMPT_LINES = [
  {
    file: 'tauri-gpu3d.yml',
    job: 'gpu3d',
    text: 'cargo test --locked --features gpu3d -- --test-threads=1 2>&1 \\',
    reason: 'the pipeline tees its GPU log to $RUNNER_TEMP/gpu3d-tests.log; job gpu3d uploads it from the failure()-only step "Test log (only on failure)"',
  },
];

const JOB_HEADER = /^  ([A-Za-z0-9_.-]+):\s*$/;
const STEP_HEADER = /^      - /;
const TEST_COMMAND = /^(?:run:\s*)?(?:cargo(?:\s+\+\S+)?\s+test\b|node\s+--test\b|node\s+tests\/|bash\s+\S*\.test\.sh\b|npm\s+run\s+harness:|node\s+"?tools\/dom-harness\/|node\s+"?(?:\$GITHUB_WORKSPACE\/)?tools\/ignorowane-testy\.mjs"?\s+--uruchom\b)/;
const UPLOAD_PATH = /path:\s*\$\{\{\s*runner\.temp\s*\}\}\/test-logs\//;

// The trimmed text of a line that runs a test command (no comments, no --no-run), or null.
function testCommand(line) {
  const trimmed = line.trim();
  if (trimmed.startsWith('#') || /--no-run\b/.test(trimmed)) return null;
  return TEST_COMMAND.test(trimmed) ? trimmed : null;
}

// Jobs of a workflow text: [{ id, lines: [{ no, text }] }] with 1-based line numbers.
export function parseJobs(text) {
  const all = text.split('\n');
  const jobs = [];
  let inJobs = false;
  let current = null;
  all.forEach((text, i) => {
    if (/^jobs:\s*$/.test(text)) {
      inJobs = true;
      return;
    }
    if (!inJobs) return;
    if (/^\S/.test(text)) {
      inJobs = false;
      current = null;
      return;
    }
    const header = JOB_HEADER.exec(text);
    if (header) {
      current = { id: header[1], lines: [] };
      jobs.push(current);
      return;
    }
    if (current) current.lines.push({ no: i + 1, text });
  });
  return jobs;
}

// Steps of a job: arrays of lines, each step starting at a "      - " line.
function stepsOf(job) {
  const steps = [];
  for (const line of job.lines) {
    if (STEP_HEADER.test(line.text)) steps.push([line]);
    else if (steps.length > 0) steps.at(-1).push(line);
  }
  return steps;
}

// Rule 5: two run-logged.sh calls of one job must not share a NAME (the wrapper appends to the same log).
// Static NAMEs are compared as written. A NAME whose $VARs are all loop variables is expanded over the fixed
// word lists of their "for VAR in WORDS; do" loops of the same job (cartesian product); every expanded name is compared too. A NAME that cannot be
// resolved statically (e.g. built from a file path) is not checked here: run-logged.sh appends at runtime.
const RUN_LOGGED_CALL = /run-logged\.sh\s+("?)([^\s"]+)\1\s/;
const FOR_LOOP = /\bfor\s+([A-Za-z_]\w*)\s+in\s+([^;]+);\s*do\b/;

// Loops are read in line order: a call is expanded over the words of the nearest loop of its variable
// that precedes it (a later loop with the same variable does not rewrite the earlier call's words).
export function nameCollisions(file, job) {
  const loops = new Map();
  const seen = new Map();
  const violations = [];
  for (const line of job.lines) {
    const trimmed = line.text.trim();
    if (trimmed.startsWith('#')) continue;
    const loop = FOR_LOOP.exec(trimmed);
    if (loop) loops.set(loop[1], loop[2].trim().split(/\s+/));
    const call = RUN_LOGGED_CALL.exec(trimmed);
    if (!call) continue;
    const no = line.no;
    const name = call[2];
    const vars = [...name.matchAll(/\$\{?(\w+)\}?/g)].map((m) => m[1]);
    let names = [name];
    if (vars.length > 0) {
      // Every variable must come from a loop with a static word list; otherwise the NAME is runtime-only.
      // The expansion is the cartesian product over the distinct variables (dom-$h-$k: all pairs).
      const unique = [...new Set(vars)];
      if (unique.some((v) => !loops.has(v) || loops.get(v).some((w) => w.includes('$')))) continue;
      let combos = [{}];
      for (const v of unique) combos = combos.flatMap((c) => loops.get(v).map((w) => ({ ...c, [v]: w })));
      names = combos.map((c) => name.replace(/\$\{?(\w+)\}?/g, (_, v) => c[v]));
    }
    for (const resolved of names) {
      if (seen.has(resolved)) {
        violations.push(`${file}:${no}: job ${job.id} reuses run-logged.sh NAME ${resolved} (first at line ${seen.get(resolved)}); the log would be appended to`);
      } else {
        seen.set(resolved, no);
      }
    }
  }
  return violations;
}

export function findViolations(workflows) {
  const violations = [];
  for (const [file, text] of workflows) {
    const exempt = EXEMPT_FILES.has(file);
    for (const job of parseJobs(text)) {
      let wrapped = false;
      for (const line of job.lines) {
        if (line.text.includes('run-logged.sh')) wrapped = true;
        const command = testCommand(line.text);
        if (command === null || exempt) continue;
        if (EXEMPT_LINES.some((e) => e.file === file && e.job === job.id && e.text === command)) continue;
        if (!line.text.includes(WRAPPER.split('/').pop())) {
          violations.push(`${file}:${line.no}: test command in job ${job.id} is not wrapped by run-logged.sh: ${command}`);
        }
      }
      violations.push(...nameCollisions(file, job));
      if (!wrapped || exempt) continue;
      const steps = stepsOf(job);
      const last = steps.at(-1) ?? [];
      // Rule 4: on a windows-* runner the default shell is pwsh, which does not run the .sh wrapper;
      // a step that calls the wrapper must set shell: bash itself.
      const windows = job.lines.some((l) => /^    runs-on:\s*windows-/.test(l.text));
      if (windows) {
        for (const step of steps) {
          const body = step.map((l) => l.text).join('\n');
          if (body.includes(WRAPPER.split('/').pop()) && !/^\s*shell:\s*bash\s*$/m.test(body)) {
            violations.push(`${file}:${step[0].no}: job ${job.id} runs on windows and its run-logged.sh step has no shell: bash`);
          }
        }
      }
      const uploadIndex = steps.findIndex((step) => {
        const body = step.map((l) => l.text).join('\n');
        return body.includes(UPLOAD_SHA) && /if:\s*failure\(\)/.test(body) && UPLOAD_PATH.test(body);
      });
      if (uploadIndex === -1) {
        violations.push(`${file}: job ${job.id} runs a wrapped test command but has no failure()-only test-logs upload step`);
      } else if (steps[uploadIndex] !== last) {
        violations.push(`${file}: the test-logs upload in job ${job.id} is not its last step`);
      }
    }
  }
  return violations;
}

export function readWorkflows(root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')) {
  const dir = path.join(root, '.github', 'workflows');
  const files = readdirSync(dir).filter((f) => f.endsWith('.yml')).sort();
  if (files.length === 0) throw new Error(`no workflow files in ${dir}`);
  return new Map(files.map((f) => [f, readFileSync(path.join(dir, f), 'utf8')]));
}

export function scriptViolations(root) {
  const file = path.join(root, WRAPPER);
  try {
    if ((statSync(file).mode & 0o111) === 0) return [`${WRAPPER} is not executable`];
  } catch {
    return [`${WRAPPER} is missing`];
  }
  return [];
}

function main(argv) {
  const rootIndex = argv.indexOf('--root');
  const root = rootIndex === -1 ? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') : path.resolve(argv[rootIndex + 1] ?? '');
  let workflows;
  try {
    workflows = readWorkflows(root);
  } catch (error) {
    console.error(`ci-logi-guard: ${error.message}`);
    return 2;
  }
  const jobs = [...workflows.values()].flatMap((text) => parseJobs(text));
  if (jobs.length === 0) {
    console.error('ci-logi-guard: no jobs found (the guard would be silently green)');
    return 2;
  }
  const violations = [...findViolations(workflows), ...scriptViolations(root)];
  for (const v of violations) console.error(`ci-logi-guard: ${v}`);
  if (violations.length === 0) console.log(`ci-logi-guard: ok (${workflows.size} workflows, ${jobs.length} jobs)`);
  return violations.length === 0 ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}

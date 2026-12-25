#!/usr/bin/env node
// rust-testy-po-lint.mjs - guard: a test step after a lint step must still run.
// Topic: R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224.
//
// Rule, checked for every job of every workflow in .github/workflows:
//   - a LINT step runs `cargo fmt`, `cargo clippy` or the batched fmt check
//     (fmt-check-batches.sh);
//   - a TEST step runs `cargo test`, a python unittest, or installs
//     mesa-vulkan-drivers (the lavapipe adapter the gpu tests need);
//   - when a TEST step comes after a LINT step of the same job, a red lint step
//     must not hide it. The `if:` of the TEST step has to contain
//     `success() || failure()` and `steps.<id>.outcome == 'success'`, where <id>
//     is an earlier step of the same job (the install step that has to pass, so
//     a failed checkout or Rust install does not add a second, misleading error);
//   - the condition must not contain `always()`, and neither step may set
//     `continue-on-error`, so a red step still turns the job red;
//   - the job itself must not set `continue-on-error: true` when it has a lint or
//     test step. The job-level key sits outside `steps:` (before or after it),
//     so it is searched in all lines of the job.
//
// Third rule (topic R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225, round 2): a job
// with a job-level `defaults.run.working-directory` that the checkout creates (any
// path except `.`, `${{ github.workspace }}` and `${{ runner.temp }}`, which exist
// before the checkout) must not have a `run:` step placed before that checkout,
// unless the step sets its own working-directory. Such a step fails at its start
// with "No such file or directory". actionlint does not check this. Steps after the
// checkout with `always()` are NOT covered by this rule (see the test file).
//
// Usage: node tools/rust-testy-po-lint.mjs [--root <repo dir>]
// Exit: 0 = no violation, 1 = violation, 2 = configuration or IO error
// (for example no jobs found, which would make the guard silently green).
//
// No external dependencies. The YAML reading is deliberately simple and follows
// the GitHub Actions layout used in this repository: jobs at 2 spaces, steps
// start with "      - ", step keys at 8 spaces. tools/rust-testy-po-lint.test.mjs
// covers the limits of this reading.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const JOB_HEADER = /^  ([A-Za-z0-9_.-]+):\s*$/;
const TOP_LEVEL_KEY = /^[A-Za-z"']/;
const JOBS_KEY = /^jobs:\s*$/;
const STEPS_KEY = /^    steps:\s*$/;
const STEP_HEADER = /^      - /;
const HEADER_NAME = /^ {6}- name:\s*(.*)$/;
const STEP_KEY = /^ {8}([A-Za-z-]+):\s*(.*)$/;
const JOB_CONTINUE_ON_ERROR = /^ {4}continue-on-error:\s*(.*)$/;
const LINT = /\bcargo\s+(?:\+\S+\s+)?(?:fmt|clippy)\b|fmt-check/;
const TEST = /\bcargo\s+(?:\+\S+\s+)?test\b|\bunittest\b|\bmesa-vulkan-drivers\b/;
const SUCCESS_OR_FAILURE = /success\(\)\s*\|\|\s*failure\(\)/;
const OUTCOME_REF = /steps\.([A-Za-z0-9_-]+)\.outcome\s*==\s*'success'/;
const ALWAYS = /\balways\(\)/;
const DEFAULTS_KEY = /^ {4}defaults:\s*$/;
const DEFAULT_WORKING_DIRECTORY = /^ {8}working-directory:\s*(.*)$/;
const JOB_LEVEL_KEY = /^ {4}[^\s#]/;
const RUN_KEY = /^ {8}run:/;
const STEP_WORKING_DIRECTORY = /^ {8}working-directory:/;
const CHECKOUT = /\bactions\/checkout@/;
const PRE_CHECKOUT_DIRECTORIES = new Set(['.', '${{ github.workspace }}', '${{ runner.temp }}']);

function unquote(value) {
  return value.trim().replace(/^(["'])(.*)\1$/, '$2');
}

// True unless the value is empty or `false`. An expression such as
// `${{ matrix.soft }}` counts as set: the guard cannot evaluate it.
function continueOnErrorSet(value) {
  const v = unquote(value.replace(/\s+#.*$/, ''));
  return v !== '' && v !== 'false';
}

// Facts about one step: its name, `if:` value, `id:`, continue-on-error flag and
// the text used to classify it as lint or test (comments and key lines such as
// name, if and id are left out of that text).
export function stepFacts(stepLines) {
  const facts = { name: '', ifValue: null, id: null, continueOnError: false, body: '' };
  const body = [];
  for (const raw of stepLines) {
    const trimmed = raw.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    const headerName = HEADER_NAME.exec(raw);
    if (headerName) {
      facts.name = unquote(headerName[1]);
      continue;
    }
    const key = STEP_KEY.exec(raw);
    if (key) {
      const [, k, v] = key;
      if (k === 'if') {
        facts.ifValue = unquote(v);
        continue;
      }
      if (k === 'id') {
        facts.id = unquote(v);
        continue;
      }
      if (k === 'name') continue;
      if (k === 'continue-on-error') facts.continueOnError = continueOnErrorSet(v);
    }
    body.push(raw);
  }
  facts.body = body.join('\n');
  return facts;
}

// Steps of one job, in order. jobLines are the lines between a job header and the
// next job or top-level key.
export function parseSteps(jobLines) {
  const stepsAt = jobLines.findIndex((l) => STEPS_KEY.test(l));
  if (stepsAt < 0) return [];
  const steps = [];
  let current = null;
  for (const line of jobLines.slice(stepsAt + 1)) {
    if (STEP_HEADER.test(line)) {
      current = [];
      steps.push(current);
    }
    if (current) current.push(line);
  }
  return steps;
}

// Problems with the condition of a test step that follows a lint step.
// ids: step ids defined by the earlier steps of the same job.
function checkTestStep(facts, ids) {
  if (facts.ifValue === null) {
    return ["no 'if:' (a red lint step would skip this test step)"];
  }
  const problems = [];
  if (!SUCCESS_OR_FAILURE.test(facts.ifValue)) {
    problems.push("'if:' lacks success() || failure()");
  }
  const ref = OUTCOME_REF.exec(facts.ifValue);
  if (!ref) {
    problems.push("'if:' lacks steps.<id>.outcome == 'success'");
  } else if (!ids.has(ref[1])) {
    problems.push(`'if:' refers to '${ref[1]}', no earlier step of this job has that id`);
  }
  if (ALWAYS.test(facts.ifValue)) {
    problems.push("'if:' uses always(), so a cancelled run would continue");
  }
  return problems;
}

// True when a job-level `continue-on-error` is set to anything but false. Job keys are at 4
// spaces and sit outside parseSteps, so all lines of the job are searched.
function jobSetsContinueOnError(jobLines) {
  return jobLines.some((l) => {
    const m = JOB_CONTINUE_ON_ERROR.exec(l);
    return m !== null && continueOnErrorSet(m[1]);
  });
}

// The job-level default working-directory, or null. The defaults block sits at 4
// spaces and its keys at 8 spaces; the block ends at the next job-level key.
export function jobDefaultWorkingDirectory(jobLines) {
  const at = jobLines.findIndex((l) => DEFAULTS_KEY.test(l));
  if (at < 0) return null;
  for (const line of jobLines.slice(at + 1)) {
    if (JOB_LEVEL_KEY.test(line)) return null;
    const m = DEFAULT_WORKING_DIRECTORY.exec(line);
    if (m) return unquote(m[1].replace(/\s+#.*$/, ''));
  }
  return null;
}

// Third rule: a run step placed before the checkout must set its own
// working-directory when the job default is a path the checkout creates.
// steps: the step line lists of the job, in order.
function checkWorkingDirectory(job, steps, file) {
  const directory = jobDefaultWorkingDirectory(job.lines);
  if (directory === null || PRE_CHECKOUT_DIRECTORIES.has(directory)) return [];
  const checkoutAt = steps.findIndex((lines) => CHECKOUT.test(lines.join('\n')));
  const violations = [];
  steps.forEach((stepLines, index) => {
    if (checkoutAt >= 0 && index >= checkoutAt) return;
    if (!stepLines.some((l) => RUN_KEY.test(l))) return;
    if (stepLines.some((l) => STEP_WORKING_DIRECTORY.test(l))) return;
    const facts = stepFacts(stepLines);
    violations.push({
      file,
      job: job.name,
      step: facts.name || `step #${index + 1}`,
      problem: `run step can start before the checkout that creates job working-directory '${directory}'; give the step its own working-directory`,
    });
  });
  return violations;
}

// Checks one job. Returns { guarded, violations }: guarded counts the test steps
// that follow a lint step in this job.
export function checkJob(job, file) {
  const violations = [];
  let guarded = 0;
  let lintSeen = false;
  let hasLintOrTest = false;
  const ids = new Set();
  const steps = parseSteps(job.lines);
  steps.forEach((stepLines, index) => {
    const facts = stepFacts(stepLines);
    const label = facts.name || `step #${index + 1}`;
    const report = (problem) => violations.push({ file, job: job.name, step: label, problem });
    const isLint = LINT.test(facts.body);
    const isTest = TEST.test(facts.body);
    if (isLint || isTest) hasLintOrTest = true;
    if ((isLint || isTest) && facts.continueOnError) {
      report('continue-on-error would hide a red result');
    }
    if (isTest && lintSeen) {
      guarded += 1;
      checkTestStep(facts, ids).forEach(report);
    }
    if (isLint) lintSeen = true;
    if (facts.id) ids.add(facts.id);
  });
  violations.push(...checkWorkingDirectory(job, steps, file));
  if (hasLintOrTest && jobSetsContinueOnError(job.lines)) {
    violations.push({
      file,
      job: job.name,
      step: '(job)',
      problem: 'job-level continue-on-error would hide a red result',
    });
  }
  return { guarded, violations };
}

// Checks one workflow text. Returns { jobs, guarded, violations }.
export function checkWorkflow(text, file) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => JOBS_KEY.test(l));
  const jobs = [];
  if (start >= 0) {
    let job = null;
    for (let i = start + 1; i < lines.length; i++) {
      const line = lines[i];
      if (TOP_LEVEL_KEY.test(line)) break;
      const header = JOB_HEADER.exec(line);
      if (header) {
        job = { name: header[1], lines: [] };
        jobs.push(job);
        continue;
      }
      if (job) job.lines.push(line);
    }
  }
  const result = { jobs: jobs.length, guarded: 0, violations: [] };
  for (const job of jobs) {
    const checked = checkJob(job, file);
    result.guarded += checked.guarded;
    result.violations.push(...checked.violations);
  }
  return result;
}

// files: [{ name, text }]
export function checkWorkflows(files) {
  const total = { jobs: 0, guarded: 0, violations: [] };
  for (const f of files) {
    const r = checkWorkflow(f.text, f.name);
    total.jobs += r.jobs;
    total.guarded += r.guarded;
    total.violations.push(...r.violations);
  }
  return total;
}

export function readWorkflowFiles(root) {
  const dir = path.join(root, '.github', 'workflows');
  return readdirSync(dir)
    .filter((f) => /\.ya?ml$/.test(f))
    .sort()
    .map((f) => ({ name: `.github/workflows/${f}`, text: readFileSync(path.join(dir, f), 'utf8') }));
}

export function runOnRepo(root) {
  return checkWorkflows(readWorkflowFiles(root));
}

function formatResult(r) {
  const lines = r.violations.map(
    (v) => `FAIL      ${v.file} job=${v.job} step="${v.step}": ${v.problem}`,
  );
  lines.push(
    `razem: jobs=${r.jobs} test-steps-after-lint=${r.guarded} violations=${r.violations.length}`,
  );
  return lines.join('\n');
}

export function main(argv) {
  const i = argv.indexOf('--root');
  const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const root = i >= 0 ? path.resolve(argv[i + 1] ?? '') : defaultRoot;
  let result;
  try {
    result = runOnRepo(root);
  } catch (err) {
    process.stderr.write(`rust-testy-po-lint: blad: ${err.message}\n`);
    return 2;
  }
  if (result.jobs === 0) {
    process.stderr.write('rust-testy-po-lint: blad: no jobs found in .github/workflows\n');
    return 2;
  }
  process.stdout.write(formatResult(result) + '\n');
  return result.violations.length > 0 ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}

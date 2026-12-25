// Guard for the Windows cargo check job (.github/workflows/tauri-windows-check.yml).
// Checks that the job compiles the src-tauri test code on Windows (--all-targets) for the
// default feature set and for gpu3d, that the plain steps stay, that none of the required
// steps is disabled by `if:` or `continue-on-error:` (on the step or on its job), and that
// the file read by include_str! in the test code is a trigger path of both events.
// Run: node --test tools/tauri-windows-check.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORKFLOW = '.github/workflows/tauri-windows-check.yml';
const TEST_INPUT_JS = 'src-tauri/frontend-v2/public/map3d/input.js';

// Commands the job must run in the src-tauri directory (exact text of the `run:` line).
export const REQUIRED_RUNS = [
  'cargo check --locked',
  'cargo check --locked --features gpu3d',
  'cargo check --locked --all-targets',
  'cargo check --locked --all-targets --features gpu3d',
];

// Value of `key:` (or `- key:`) at the given indent prefix (regex source), or null.
function keyValue(block, key, prefix = '[ \\t]+') {
  const m = new RegExp(`^${prefix}(?:- )?${key}:[ \\t]*(.+?)[ \\t]*$`, 'm').exec(block);
  return m ? m[1] : null;
}

// Returns the jobs of the workflow as text blocks (each starts with its `  <name>:` line).
function jobBlocks(text) {
  const start = text.search(/^jobs:[ \t]*$/m);
  if (start < 0) return [];
  return text.slice(start).split(/\n(?=  [A-Za-z0-9_-]+:[ \t]*\n)/).slice(1);
}

// Returns the steps as { dir, run, if, continueOnError, jobIf, jobContinueOnError } for every
// step with a single-line `run:`. The job-level keys are read from the job header (the part
// before `steps:`); the step-level keys are read from the step block only.
export function stepRuns(text) {
  const out = [];
  for (const job of jobBlocks(text)) {
    const stepsAt = job.search(/^    steps:[ \t]*$/m);
    const header = stepsAt >= 0 ? job.slice(0, stepsAt) : job;
    const jobIf = keyValue(header, 'if', ' {4}');
    const jobContinueOnError = keyValue(header, 'continue-on-error', ' {4}');
    const stepsText = stepsAt >= 0 ? job.slice(stepsAt) : '';
    for (const block of stepsText.split(/\n(?=[ \t]+- name:)/)) {
      // Step keys are indented 6 or more; the first non-blank line indented 5 or less ends the step.
      const lines = block.split('\n');
      const end = lines.findIndex((line, i) => i > 0 && /^ {0,5}\S/.test(line));
      const own = (end >= 0 ? lines.slice(0, end) : lines).join('\n');
      const run = keyValue(own, 'run');
      if (run === null) continue;
      out.push({
        dir: keyValue(own, 'working-directory') ?? '.',
        run,
        if: keyValue(own, 'if'),
        continueOnError: keyValue(own, 'continue-on-error'),
        jobIf,
        jobContinueOnError,
      });
    }
  }
  return out;
}

// Returns the `paths:` entries of the `pull_request:` and `push:` sections separately.
export function triggerPaths(text) {
  const sections = {};
  for (const name of ['pull_request', 'push']) {
    const start = text.indexOf(`\n  ${name}:`);
    assert.ok(start >= 0, `${name} section missing`);
    const rest = text.slice(start + 1);
    const end = rest.slice(1).search(/\n  [a-z_]+:/);
    const section = end >= 0 ? rest.slice(0, end + 1) : rest;
    sections[name] = [...section.matchAll(/^\s+- "([^"]+)"/gm)].map((m) => m[1]);
  }
  return sections;
}

// Reasons why a step cannot count as a plain gate; an empty list means it can.
// `continue-on-error: false` is allowed; any other value (true or an expression) is not.
function stepBlockers(step) {
  const out = [];
  if (step.if !== null) out.push(`if: ${step.if}`);
  if (step.continueOnError !== null && step.continueOnError !== 'false') {
    out.push(`continue-on-error: ${step.continueOnError}`);
  }
  if (step.jobIf !== null) out.push(`job-level if: ${step.jobIf}`);
  if (step.jobContinueOnError !== null && step.jobContinueOnError !== 'false') {
    out.push(`job-level continue-on-error: ${step.jobContinueOnError}`);
  }
  return out;
}

// Returns the list of problems; an empty list means the guard is green.
export function findProblems(text) {
  const problems = [];
  const steps = stepRuns(text);
  for (const run of REQUIRED_RUNS) {
    const matches = steps.filter((s) => s.run === run && s.dir === 'src-tauri');
    if (matches.length === 0) {
      problems.push(`missing step "${run}" in directory src-tauri`);
    } else if (!matches.some((s) => stepBlockers(s).length === 0)) {
      for (const s of matches) {
        problems.push(`step "${run}" is disabled: ${stepBlockers(s).join(', ')}`);
      }
    }
  }
  const paths = triggerPaths(text);
  for (const name of ['pull_request', 'push']) {
    if (!paths[name].includes(TEST_INPUT_JS)) {
      problems.push(`${TEST_INPUT_JS} is not in paths of ${name}`);
    }
  }
  return problems;
}

const realText = readFileSync(path.join(REPO_ROOT, WORKFLOW), 'utf8');

// Inserts one line right before the `run:` line of the given command (same indent as `run:`).
function insertBeforeRun(runCommand, extraLine) {
  const lines = realText.split('\n');
  const idx = lines.findIndex((line) => line.trim() === `run: ${runCommand}`);
  assert.ok(idx >= 0, `run line not found: ${runCommand}`);
  const indent = /^\s*/.exec(lines[idx])[0];
  lines.splice(idx, 0, `${indent}${extraLine}`);
  return lines.join('\n');
}

// Inserts one line at job-key indent (4 spaces) into the check job, before its `runs-on:` line.
function insertJobKey(extraLine) {
  const lines = realText.split('\n');
  const idx = lines.findIndex((line) => line === '    runs-on: windows-latest');
  assert.ok(idx >= 0, 'runs-on line of the check job not found');
  lines.splice(idx, 0, `    ${extraLine}`);
  return lines.join('\n');
}

test('workflow: default and gpu3d steps compile test code (--all-targets) next to the plain steps', () => {
  assert.deepEqual(findProblems(realText), []);
});

test('workflow: include_str! file of the src-tauri test code is a trigger path of both events', () => {
  const paths = triggerPaths(realText);
  assert.ok(paths.pull_request.includes(TEST_INPUT_JS));
  assert.ok(paths.push.includes(TEST_INPUT_JS));
});

test('mutation: removing --all-targets from the default step is reported (red)', () => {
  const mutated = realText
    .split('\n')
    .map((line) => (line.trim() === 'run: cargo check --locked --all-targets' ? line.replace(' --all-targets', '') : line))
    .join('\n');
  assert.ok(findProblems(mutated).some((p) => p.includes('"cargo check --locked --all-targets"')), findProblems(mutated).join(' | '));
});

test('mutation: removing --all-targets from the gpu3d step is reported (red)', () => {
  const mutated = realText
    .split('\n')
    .map((line) => (line.trim() === 'run: cargo check --locked --all-targets --features gpu3d' ? line.replace(' --all-targets', '') : line))
    .join('\n');
  assert.ok(findProblems(mutated).some((p) => p.includes('"cargo check --locked --all-targets --features gpu3d"')), findProblems(mutated).join(' | '));
});

test('mutation: dropping the input.js trigger path from the push list is reported (red)', () => {
  const mutated = realText
    .split('\n')
    .filter((line) => !(line.trim() === `- "${TEST_INPUT_JS}"` && line.startsWith('      - ')))
    .join('\n');
  assert.ok(findProblems(mutated).some((p) => p.includes('is not in paths')), findProblems(mutated).join(' | '));
});

for (const run of REQUIRED_RUNS) {
  test(`mutation: "if: false" on the step "${run}" is reported (red)`, () => {
    const mutated = insertBeforeRun(run, 'if: false');
    assert.ok(findProblems(mutated).some((p) => p.includes(`"${run}"`) && p.includes('if: false')), findProblems(mutated).join(' | '));
  });

  test(`mutation: "continue-on-error: true" on the step "${run}" is reported (red)`, () => {
    const mutated = insertBeforeRun(run, 'continue-on-error: true');
    assert.ok(findProblems(mutated).some((p) => p.includes(`"${run}"`) && p.includes('continue-on-error: true')), findProblems(mutated).join(' | '));
  });
}

test('mutation: "if: false" on the check job is reported (red)', () => {
  const mutated = insertJobKey('if: false');
  assert.ok(findProblems(mutated).some((p) => p.includes('job-level if: false')), findProblems(mutated).join(' | '));
});

test('mutation: "continue-on-error: true" on the check job is reported (red)', () => {
  const mutated = insertJobKey('continue-on-error: true');
  assert.ok(findProblems(mutated).some((p) => p.includes('job-level continue-on-error: true')), findProblems(mutated).join(' | '));
});

test('continue-on-error: false on a required step stays green', () => {
  const mutated = insertBeforeRun('cargo check --locked --all-targets --features gpu3d', 'continue-on-error: false');
  assert.deepEqual(findProblems(mutated), []);
});

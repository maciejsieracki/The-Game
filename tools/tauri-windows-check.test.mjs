// Guard for the Windows cargo check job (.github/workflows/tauri-windows-check.yml).
// Checks that the job compiles the src-tauri test code on Windows (--all-targets) for the
// default feature set and for gpu3d, that the plain steps stay, that none of the required
// steps is disabled by `if:` or `continue-on-error:` (on the step or on its job, also when the
// job-level key is written after `steps:`, quoted, or with its value on a following line), that
// only steps of the windows-latest job count
// (a green copy on another runner does not hide a disabled Windows step; a job header with a
// trailing comment still ends the previous job, and an unrecognized header is reported), and that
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

// Key pattern (regex source). YAML accepts a quoted key ("if", 'if') and spaces before the colon,
// so both are read.
function keyPattern(key) {
  return `["']?${key}["']?[ \\t]*:`;
}

// All values of `key:` (or `- key:`) at the given indent prefix (regex source), in text order.
// A key with nothing after the colon gives '' (its value is on a following line); the caller
// counts that as a blocker.
function keyValues(block, key, prefix = '[ \\t]+') {
  return [...block.matchAll(new RegExp(`^${prefix}(?:- )?${keyPattern(key)}[ \\t]*(.*?)[ \\t]*$`, 'gm'))].map((m) => m[1]);
}

// First value of `key:` at the given indent prefix (regex source), or null.
function keyValue(block, key, prefix = '[ \\t]+') {
  return keyValues(block, key, prefix)[0] ?? null;
}

// Returns the jobs of the workflow as text blocks (each starts with its header line). Every line
// at indent 2 that is not a comment starts a job, so a header with a trailing comment or a quoted
// name also ends the previous job; a header in another form is reported by findProblems.
function jobBlocks(text) {
  const start = text.search(/^jobs:[ \t]*$/m);
  if (start < 0) return [];
  return text.slice(start).split(/\n(?=  [^ #\n])/).slice(1);
}

// Job header: plain or quoted name, colon, optional trailing comment.
const JOB_HEADER = /^  (?:"([A-Za-z0-9_-]+)"|'([A-Za-z0-9_-]+)'|([A-Za-z0-9_-]+))[ \t]*:(?:[ \t]+#.*)?[ \t]*$/;

// Name of the job whose block starts with the given header line, or null when it is not recognized.
function jobName(job) {
  const m = JOB_HEADER.exec(job.split('\n', 1)[0]);
  return m === null ? null : (m[1] ?? m[2] ?? m[3]);
}

// Returns the steps as { job, runsOn, dir, run, if, continueOnError, jobIf, jobContinueOnError }
// for every step with a single-line `run:`. Job-level keys (indent 4) are read from the whole job
// block, so a key written after `steps:` counts too. Step-level keys are read from the step's own
// block only. Every occurrence of a key is kept, so a second `if:` cannot hide the first one.
export function stepRuns(text) {
  const out = [];
  for (const job of jobBlocks(text)) {
    const name = jobName(job);
    const runsOn = keyValue(job, 'runs-on', ' {4}');
    const jobIf = keyValues(job, 'if', ' {4}');
    const jobContinueOnError = keyValues(job, 'continue-on-error', ' {4}');
    const stepsAt = job.search(/^    steps:[ \t]*$/m);
    if (stepsAt < 0) continue;
    const stepsText = job.slice(stepsAt);
    // Items of the steps list share one indent (6 in this workflow); split before each item,
    // so a step whose first key is `- if:` or `- run:` is still a separate step.
    const item = /^( +)- /m.exec(stepsText);
    if (item === null) continue;
    const splitRe = new RegExp(`\\n(?=${item[1]}- )`);
    // A step ends at the first non-blank line indented less than its items (job key or comment).
    const endRe = new RegExp(`^ {0,${item[1].length - 1}}\\S`);
    for (const block of stepsText.split(splitRe)) {
      const lines = block.split('\n');
      const end = lines.findIndex((line, i) => i > 0 && endRe.test(line));
      const own = (end >= 0 ? lines.slice(0, end) : lines).join('\n');
      const run = keyValue(own, 'run');
      if (run === null) continue;
      out.push({
        job: name,
        runsOn,
        dir: keyValue(own, 'working-directory') ?? '.',
        run,
        if: keyValues(own, 'if'),
        continueOnError: keyValues(own, 'continue-on-error'),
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
// An empty value means the value sits on a following line. It is not read, so it counts as a blocker.
const shownValue = (value) => (value === '' ? 'value on a following line' : value);

// A YAML comment (whitespace, `#`, rest of the line) is not part of the value: `false # x` is `false`.
const yamlValue = (value) => value.replace(/[ \t]+#.*$/, '').trim();

function stepBlockers(step) {
  const out = [];
  for (const raw of step.if) out.push(`if: ${shownValue(yamlValue(raw))}`);
  for (const raw of step.continueOnError) {
    const value = yamlValue(raw);
    if (value !== 'false') out.push(`continue-on-error: ${shownValue(value)}`);
  }
  for (const raw of step.jobIf) out.push(`job-level if: ${shownValue(yamlValue(raw))}`);
  for (const raw of step.jobContinueOnError) {
    const value = yamlValue(raw);
    if (value !== 'false') out.push(`job-level continue-on-error: ${shownValue(value)}`);
  }
  return out;
}

// Returns the list of problems; an empty list means the guard is green.
export function findProblems(text) {
  const problems = [];
  // Fail closed: a job header in a form this guard does not read cannot be checked, so it is a problem.
  for (const job of jobBlocks(text)) {
    if (jobName(job) === null) problems.push(`unrecognized job header: ${job.split('\n', 1)[0]}`);
  }
  const steps = stepRuns(text);
  for (const run of REQUIRED_RUNS) {
    // Only steps of the Windows job count: a copy of the command on another runner proves nothing.
    const matches = steps.filter((s) => s.run === run && s.dir === 'src-tauri' && s.runsOn === 'windows-latest');
    if (matches.length === 0) {
      problems.push(`missing step "${run}" in directory src-tauri on windows-latest`);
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

// Indents an inserted key at `indent`. A second line of `extraLine` (after '\n') is a value written
// on a following line, indented two spaces deeper than its key.
function indentLines(indent, extraLine) {
  const [first, ...rest] = extraLine.split('\n');
  return [`${indent}${first}`, ...rest.map((line) => `${indent}  ${line}`)];
}

// Inserts the key line(s) right before the `run:` line of the given command (same indent as `run:`).
function insertBeforeRun(runCommand, extraLine, text = realText) {
  const lines = text.split('\n');
  const idx = lines.findIndex((line) => line.trim() === `run: ${runCommand}`);
  assert.ok(idx >= 0, `run line not found: ${runCommand}`);
  const indent = /^\s*/.exec(lines[idx])[0];
  lines.splice(idx, 0, ...indentLines(indent, extraLine));
  return lines.join('\n');
}

// Inserts the key line(s) at job-key indent (4 spaces) into the check job, before its `runs-on:` line.
function insertJobKey(extraLine) {
  const lines = realText.split('\n');
  const idx = lines.findIndex((line) => line === '    runs-on: windows-latest');
  assert.ok(idx >= 0, 'runs-on line of the check job not found');
  lines.splice(idx, 0, ...indentLines('    ', extraLine));
  return lines.join('\n');
}

// Inserts the key line(s) at job-key indent (4 spaces) after the last step of the check job,
// i.e. right before the next job (shared-deps-guard).
function insertJobKeyAfterSteps(extraLine, text = realText) {
  const lines = text.split('\n');
  const idx = lines.findIndex((line) => line === '  shared-deps-guard:');
  assert.ok(idx >= 0, 'shared-deps-guard job not found');
  lines.splice(idx, 0, ...indentLines('    ', extraLine));
  return lines.join('\n');
}

// Makes `if: <value>` the first key of the step item (`- if: ...`) that runs the given command.
function insertAsFirstStepKey(runCommand, extraLine, text = realText) {
  const lines = text.split('\n');
  const runIdx = lines.findIndex((line) => line.trim() === `run: ${runCommand}`);
  assert.ok(runIdx >= 0, `run line not found: ${runCommand}`);
  let itemIdx = runIdx;
  while (!/^ {6}- /.test(lines[itemIdx])) itemIdx -= 1;
  lines.splice(itemIdx, 1, `      - ${extraLine}`, lines[itemIdx].replace(/^ {6}- /, '        '));
  return lines.join('\n');
}

// Appends a step running the given command to the last job of the workflow (shared-deps-guard,
// ubuntu-latest), i.e. a green duplicate of a Windows step that lives on another runner.
function appendLinuxDuplicateStep(text, runCommand) {
  return `${text.replace(/\n*$/, '\n')}      - name: duplicate on linux\n        working-directory: src-tauri\n        run: ${runCommand}\n`;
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

// A YAML comment after a value is not part of the value: `continue-on-error: false # x` is still false.
test('continue-on-error: false # komentarz on a required step stays green', () => {
  const mutated = insertBeforeRun('cargo check --locked --all-targets --features gpu3d', 'continue-on-error: false # komentarz');
  assert.deepEqual(findProblems(mutated), []);
});

test('continue-on-error: false # komentarz on the check job stays green', () => {
  const mutated = insertJobKey('continue-on-error: false # komentarz');
  assert.deepEqual(findProblems(mutated), []);
});

test('mutation: "if: false # komentarz" on a required step is still reported (red)', () => {
  const run = 'cargo check --locked --all-targets --features gpu3d';
  const mutated = insertBeforeRun(run, 'if: false # komentarz');
  assert.ok(findProblems(mutated).some((p) => p.includes(`step "${run}" is disabled`) && p.includes('if: false')), findProblems(mutated).join(' | '));
});

test('mutation: "if: false" on the check job placed after its steps is reported (red)', () => {
  const mutated = insertJobKeyAfterSteps('if: false');
  assert.ok(findProblems(mutated).some((p) => p.includes('job-level if: false')), findProblems(mutated).join(' | '));
});

test('mutation: "continue-on-error: true" on the check job placed after its steps is reported (red)', () => {
  const mutated = insertJobKeyAfterSteps('continue-on-error: true');
  assert.ok(findProblems(mutated).some((p) => p.includes('job-level continue-on-error: true')), findProblems(mutated).join(' | '));
});

for (const run of REQUIRED_RUNS) {
  test(`mutation: "if: false" as the first key of the step "${run}" is reported as disabled (red)`, () => {
    const mutated = insertAsFirstStepKey(run, 'if: false');
    assert.ok(findProblems(mutated).some((p) => p.includes(`step "${run}" is disabled`) && p.includes('if: false')), findProblems(mutated).join(' | '));
  });
}

test('mutation: disabled Windows gpu3d step is not hidden by a green duplicate on linux (red)', () => {
  const run = 'cargo check --locked --all-targets --features gpu3d';
  const mutated = appendLinuxDuplicateStep(insertBeforeRun(run, 'if: false', realText), run);
  assert.ok(findProblems(mutated).some((p) => p.includes(`step "${run}" is disabled`) && p.includes('if: false')), findProblems(mutated).join(' | '));
});

test('mutation: Windows step removed while a green duplicate stays on linux is reported as missing (red)', () => {
  const run = 'cargo check --locked --all-targets --features gpu3d';
  const mutated = appendLinuxDuplicateStep(realText.split('\n').filter((line) => line.trim() !== `run: ${run}`).join('\n'), run);
  assert.ok(findProblems(mutated).some((p) => p.includes(`missing step "${run}" in directory src-tauri`)), findProblems(mutated).join(' | '));
});

// YAML reads a quoted key, a space before the colon and a value on a following line the same way
// as the plain forms, so the guard reads them as well.
for (const run of REQUIRED_RUNS) {
  test(`mutation: quoted "if": false on the step "${run}" is reported (red)`, () => {
    const mutated = insertBeforeRun(run, '"if": false');
    assert.ok(findProblems(mutated).some((p) => p.includes(`"${run}"`) && p.includes('if: false')), findProblems(mutated).join(' | '));
  });

  test(`mutation: quoted 'continue-on-error': true on the step "${run}" is reported (red)`, () => {
    const mutated = insertBeforeRun(run, "'continue-on-error': true");
    assert.ok(findProblems(mutated).some((p) => p.includes(`"${run}"`) && p.includes('continue-on-error: true')), findProblems(mutated).join(' | '));
  });

  test(`mutation: "if : false" with a space before the colon on the step "${run}" is reported (red)`, () => {
    const mutated = insertBeforeRun(run, 'if : false');
    assert.ok(findProblems(mutated).some((p) => p.includes(`"${run}"`) && p.includes('if: false')), findProblems(mutated).join(' | '));
  });

  test(`mutation: "if:" with its value false on a following line of the step "${run}" is reported (red)`, () => {
    const mutated = insertBeforeRun(run, 'if:\nfalse');
    assert.ok(findProblems(mutated).some((p) => p.includes(`"${run}"`) && p.includes('if: value on a following line')), findProblems(mutated).join(' | '));
  });

  test(`quoted "continue-on-error": false on the step "${run}" stays green`, () => {
    const mutated = insertBeforeRun(run, '"continue-on-error": false');
    assert.deepEqual(findProblems(mutated), []);
  });
}

test('mutation: quoted "if": false on the check job is reported (red)', () => {
  const mutated = insertJobKey('"if": false');
  assert.ok(findProblems(mutated).some((p) => p.includes('job-level if: false')), findProblems(mutated).join(' | '));
});

test('mutation: quoted "continue-on-error": true on the check job is reported (red)', () => {
  const mutated = insertJobKey('"continue-on-error": true');
  assert.ok(findProblems(mutated).some((p) => p.includes('job-level continue-on-error: true')), findProblems(mutated).join(' | '));
});

test('mutation: "if:" with its value false on a following line of the check job placed after its steps is reported (red)', () => {
  const mutated = insertJobKeyAfterSteps('if:\nfalse');
  assert.ok(findProblems(mutated).some((p) => p.includes('job-level if: value on a following line')), findProblems(mutated).join(' | '));
});

// A job header may carry a trailing comment (`name:  # ...`) or a quoted name. Such a header is
// still a job boundary, so a disabled Windows step cannot be attributed to the next job.
function withHeader(text, from, to) {
  assert.ok(text.includes(`\n${from}\n`), `job header not found: ${from}`);
  return text.replace(`\n${from}\n`, `\n${to}\n`);
}

test('mutation: job header with a trailing comment does not hide a disabled Windows step (red)', () => {
  const run = 'cargo check --locked --all-targets --features gpu3d';
  const commented = withHeader(realText, '  shared-deps-guard:', '  shared-deps-guard:  # komentarz');
  const mutated = appendLinuxDuplicateStep(insertBeforeRun(run, 'if: false', commented), run);
  assert.ok(findProblems(mutated).some((p) => p.includes(`step "${run}" is disabled`) && p.includes('if: false')), findProblems(mutated).join(' | '));
});

test('mutation: quoted job header with a trailing comment does not hide a disabled Windows step (red)', () => {
  const run = 'cargo check --locked --all-targets';
  const quoted = withHeader(realText, '  shared-deps-guard:', '  "shared-deps-guard":  # komentarz');
  const mutated = appendLinuxDuplicateStep(insertBeforeRun(run, "'continue-on-error': true", quoted), run);
  assert.ok(findProblems(mutated).some((p) => p.includes(`step "${run}" is disabled`) && p.includes('continue-on-error: true')), findProblems(mutated).join(' | '));
});

test('mutation: unrecognized job header is reported (fail closed, red)', () => {
  const mutated = withHeader(realText, '  shared-deps-guard:', '  shared-deps-guard:x');
  assert.ok(findProblems(mutated).some((p) => p.includes('unrecognized job header')), findProblems(mutated).join(' | '));
});

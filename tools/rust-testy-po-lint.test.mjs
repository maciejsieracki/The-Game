// Tests for tools/rust-testy-po-lint.mjs (topic R-CLAUDE-D5-CI-RENDERER-TESTY-PO-CLIPPY-20261224).
// Run: node --test tools/rust-testy-po-lint.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkWorkflow, main, runOnRepo } from './rust-testy-po-lint.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RENDERER = path.join(REPO, '.github', 'workflows', 'rust-renderer.yml');
const GUARDED = "(success() || failure()) && steps.rust.outcome == 'success'";

// Fixture builders. Every element of a step is one line.
function job(name, ...steps) {
  return [`  ${name}:`, '    runs-on: ubuntu-latest', '    steps:', ...steps.flat()].join('\n');
}

function workflow(...jobs) {
  return ['name: fixture', '', '"on":', '  push:', '', 'jobs:', ...jobs, ''].join('\n');
}

const install = ['      - name: Install Rust', '        id: rust', '        uses: dtolnay/rust-toolchain@1.100.1'];
const fmt = ['      - name: Format check', '        run: cargo fmt --all -- --check'];
const clippy = ['      - name: Clippy', '        run: cargo clippy --locked --all-targets -- -D warnings'];

function testStep(ifLine, name = 'Tests') {
  const lines = [`      - name: ${name}`];
  if (ifLine !== null) lines.push(`        if: ${ifLine}`);
  lines.push('        run: cargo test --locked --all-targets');
  return lines;
}

function violationsOf(text) {
  return checkWorkflow(text, 'fixture.yml').violations;
}

// Removes one key line of the named step (the step name is matched as a prefix).
function removeStepKey(text, stepPrefix, key) {
  const lines = text.split('\n');
  const at = lines.findIndex((l) => l.startsWith(`      - name: ${stepPrefix}`));
  assert.ok(at >= 0, `step not found: ${stepPrefix}`);
  for (let i = at + 1; i < lines.length && !lines[i].startsWith('      - '); i++) {
    if (lines[i].startsWith(`        ${key}:`)) {
      lines.splice(i, 1);
      return lines.join('\n');
    }
  }
  assert.fail(`no '${key}:' in step ${stepPrefix}`);
}

function quiet(fn) {
  const original = process.stdout.write;
  let out = '';
  process.stdout.write = (chunk) => {
    out += chunk;
    return true;
  };
  try {
    return { code: fn(), out };
  } finally {
    process.stdout.write = original;
  }
}

test('the repository workflows pass the rule and contain the guarded test steps', () => {
  const r = runOnRepo(REPO);
  assert.deepEqual(r.violations, []);
  // rust-renderer linux 2 (lavapipe install, gpu tests), rust-engine linux 4, windows 3, civ-i18n 1.
  assert.ok(r.guarded >= 10, `guarded test steps: ${r.guarded}`);
});

test('mutation: removing the if of the gpu test step turns the guard red', () => {
  const text = removeStepKey(readFileSync(RENDERER, 'utf8'), 'Tests (feature gpu', 'if');
  const v = violationsOf(text);
  assert.equal(v.length, 1);
  assert.equal(v[0].job, 'linux');
  assert.match(v[0].step, /^Tests \(feature gpu/);
  assert.match(v[0].problem, /no 'if:'/);
});

const GPU_STEP_IF = "if: (success() || failure()) && steps.rust.outcome == 'success'\n        run: |\n          set -eo pipefail";

test('mutation: dropping the outcome check of the gpu test step turns the guard red', () => {
  const original = readFileSync(RENDERER, 'utf8');
  const text = original.replace(GPU_STEP_IF, "if: success() || failure()\n        run: |\n          set -eo pipefail");
  assert.notEqual(text, original, 'mutation did not apply');
  const v = violationsOf(text);
  assert.equal(v.length, 1);
  assert.match(v[0].step, /^Tests \(feature gpu/);
  assert.match(v[0].problem, /lacks steps\.<id>\.outcome/);
});

test('mutation: always() in the condition of the gpu test step turns the guard red', () => {
  const original = readFileSync(RENDERER, 'utf8');
  const text = original.replace(GPU_STEP_IF, "if: always() && steps.rust.outcome == 'success'\n        run: |\n          set -eo pipefail");
  assert.notEqual(text, original, 'mutation did not apply');
  const v = violationsOf(text);
  // The condition also loses success() || failure(), so two findings are expected.
  assert.ok(v.length >= 1);
  assert.ok(v.every((x) => /^Tests \(feature gpu/.test(x.step)));
  assert.ok(v.some((x) => /always\(\)/.test(x.problem)));
});

// Topic R-CLAUDE-D5-CI-RENDERER-TESTY-DWA-RAZY-20261230: the linux job runs the tests once,
// as the feature gpu build of all targets (no separate CPU-only test step). The clippy
// steps keep the build without the gpu feature checked.
function linuxJob(text) {
  const start = text.indexOf('\n  linux:\n');
  const end = text.indexOf('\n  msrv:\n');
  assert.ok(start >= 0 && end > start, 'linux job not found in rust-renderer.yml');
  return text.slice(start, end);
}

function linuxTestRuns(text) {
  return linuxJob(text)
    .split('\n')
    .filter((l) => /\bcargo\s+test\b/.test(l) && !/^\s*#/.test(l));
}

test('linux job runs the tests once: the feature gpu build of all targets', () => {
  const runs = linuxTestRuns(readFileSync(RENDERER, 'utf8'));
  assert.equal(runs.length, 1, runs.join('\n'));
  assert.match(runs[0], /cargo test --locked --all-targets --features gpu\b/);
});

test('mutation: removing the gpu test step turns the linux job check red', () => {
  const original = readFileSync(RENDERER, 'utf8');
  const start = original.indexOf('      - name: Tests (feature gpu');
  const end = original.indexOf('\n  msrv:\n');
  assert.ok(start > 0 && end > start, 'mutation did not apply');
  const text = original.slice(0, start) + original.slice(end + 1);
  assert.equal(linuxTestRuns(text).length, 0);
});

test('mutation: dropping --all-targets from the gpu test run turns the linux job check red', () => {
  // The first occurrence is in the linux job (it is defined before msrv).
  const original = readFileSync(RENDERER, 'utf8');
  const text = original.replace(
    'cargo test --locked --all-targets --features gpu --no-fail-fast',
    'cargo test --locked --features gpu --no-fail-fast',
  );
  assert.notEqual(text, original, 'mutation did not apply');
  assert.doesNotMatch(linuxTestRuns(text)[0] ?? '', /--all-targets --features gpu\b/);
});

test('a test step after red fmt with the full condition passes', () => {
  const r = checkWorkflow(workflow(job('linux', install, fmt, testStep(GUARDED))), 'fixture.yml');
  assert.equal(r.guarded, 1);
  assert.deepEqual(r.violations, []);
});

test('a test step after red fmt without if fails', () => {
  const v = violationsOf(workflow(job('linux', install, fmt, testStep(null))));
  assert.equal(v.length, 1);
  assert.equal(v[0].step, 'Tests');
  assert.match(v[0].problem, /no 'if:'/);
});

test('a condition without success() || failure() fails', () => {
  const v = violationsOf(workflow(job('linux', install, fmt, testStep("steps.rust.outcome == 'success'"))));
  assert.equal(v.length, 1);
  assert.match(v[0].problem, /lacks success\(\) \|\| failure\(\)/);
});

test('a condition that names an id defined later in the job fails', () => {
  const v = violationsOf(workflow(job('linux', fmt, testStep(GUARDED), install)));
  assert.equal(v.length, 1);
  assert.match(v[0].problem, /no earlier step of this job has that id/);
});

test('a condition that names an unknown step id fails', () => {
  const v = violationsOf(
    workflow(job('linux', install, fmt, testStep("(success() || failure()) && steps.nope.outcome == 'success'"))),
  );
  assert.equal(v.length, 1);
  assert.match(v[0].problem, /'nope', no earlier step/);
});

test('a test step before the lint step needs no condition', () => {
  const r = checkWorkflow(workflow(job('linux', install, testStep(null), fmt)), 'fixture.yml');
  assert.equal(r.guarded, 0);
  assert.deepEqual(r.violations, []);
});

test('a job without lint steps needs no condition on its test steps', () => {
  const r = checkWorkflow(workflow(job('linux', install, testStep(null))), 'fixture.yml');
  assert.equal(r.guarded, 0);
  assert.deepEqual(r.violations, []);
});

test('lint and test in different jobs are independent', () => {
  const r = checkWorkflow(
    workflow(job('lint', install, fmt), job('tests', install, testStep(null))),
    'fixture.yml',
  );
  assert.equal(r.guarded, 0);
  assert.deepEqual(r.violations, []);
});

test('continue-on-error on a lint or test step is a violation', () => {
  const fmtContinue = [...fmt, '        continue-on-error: true'];
  const v = violationsOf(workflow(job('linux', install, fmtContinue, testStep(GUARDED))));
  assert.equal(v.length, 1);
  assert.equal(v[0].step, 'Format check');
  assert.match(v[0].problem, /continue-on-error/);
});

test('job-level continue-on-error before steps is a violation', () => {
  const j = job('linux', install, fmt, testStep(GUARDED));
  const withKey = j.replace('    steps:', '    continue-on-error: true\n    steps:');
  const v = violationsOf(workflow(withKey));
  assert.equal(v.length, 1);
  assert.equal(v[0].job, 'linux');
  assert.equal(v[0].step, '(job)');
  assert.match(v[0].problem, /job-level continue-on-error/);
});

test('job-level continue-on-error after steps is a violation too', () => {
  const v = violationsOf(
    workflow(job('linux', install, fmt, testStep(GUARDED), ['    continue-on-error: true'])),
  );
  assert.equal(v.length, 1);
  assert.equal(v[0].step, '(job)');
});

test('continue-on-error set to an expression is a violation (the guard cannot evaluate it)', () => {
  const stepExpr = [...fmt, '        continue-on-error: ${{ matrix.soft }}'];
  const v1 = violationsOf(workflow(job('linux', install, stepExpr, testStep(GUARDED))));
  assert.equal(v1.length, 1);
  assert.equal(v1[0].step, 'Format check');
  const jobExpr = workflow(job('linux', install, fmt, testStep(GUARDED), ['    continue-on-error: ${{ matrix.soft }}']));
  const v2 = violationsOf(jobExpr);
  assert.equal(v2.length, 1);
  assert.equal(v2[0].step, '(job)');
  const stepFalse = [...fmt, '        continue-on-error: false  # never soft']
  assert.deepEqual(violationsOf(workflow(job('linux', install, stepFalse, testStep(GUARDED)))), []);
});

test('job-level continue-on-error: false and a job without lint or test steps pass', () => {
  const r = checkWorkflow(
    workflow(job('linux', install, fmt, testStep(GUARDED), ['    continue-on-error: false'])),
    'fixture.yml',
  );
  assert.deepEqual(r.violations, []);
  const plain = checkWorkflow(
    workflow(job('deploy', ['    continue-on-error: true'], install)),
    'fixture.yml',
  );
  assert.deepEqual(plain.violations, []);
});

test('mutation: job-level continue-on-error under timeout-minutes of the linux job turns the guard red', () => {
  const original = readFileSync(RENDERER, 'utf8');
  const text = original.replace(
    '    timeout-minutes: 30\n    defaults:',
    '    timeout-minutes: 30\n    continue-on-error: true\n    defaults:',
  );
  assert.notEqual(text, original, 'mutation did not apply');
  const v = violationsOf(text);
  assert.equal(v.length, 1);
  assert.equal(v[0].job, 'linux');
  assert.equal(v[0].step, '(job)');
});

test('the lavapipe install is a test prerequisite and needs the condition', () => {
  const lavapipe = [
    '      - name: Install Mesa lavapipe',
    '        run: |',
    '          apt-install.sh --no-install-recommends mesa-vulkan-drivers libvulkan1',
  ];
  const v = violationsOf(workflow(job('linux', install, fmt, lavapipe)));
  assert.equal(v.length, 1);
  assert.match(v[0].step, /^Install Mesa lavapipe/);
  assert.match(v[0].problem, /no 'if:'/);
});

test('python unittest counts as a test step', () => {
  const unit = ['      - name: Test groups', '        run: python3 -m unittest discover -s tests/suites'];
  const v = violationsOf(workflow(job('linux', install, fmt, unit)));
  assert.equal(v.length, 1);
  assert.equal(v[0].step, 'Test groups');
});

test('the batched windows fmt check counts as a lint step', () => {
  const batched = [
    '      - name: Format check (batched)',
    '        run: bash ../../.github/scripts/fmt-check-batches.sh',
  ];
  const v = violationsOf(workflow(job('windows', install, batched, testStep(null))));
  assert.equal(v.length, 1);
  assert.equal(v[0].job, 'windows');
});

test('a comment or a step name that mentions cargo test is not a test step', () => {
  const commented = ['      # cargo test is run later', '      - name: cargo test notes', '        run: echo ok'];
  const r = checkWorkflow(workflow(job('linux', install, fmt, commented)), 'fixture.yml');
  assert.equal(r.guarded, 0);
  assert.deepEqual(r.violations, []);
});

test('main: exit 1 on a violation, 0 when clean, 2 without workflows or jobs', () => {
  // Both allocations sit inside the try, so a failing mkdtemp still cleans up the one that succeeded.
  let root;
  let empty;
  try {
    root = mkdtempSync(path.join(os.tmpdir(), 'rust-testy-po-lint-'));
    empty = mkdtempSync(path.join(os.tmpdir(), 'rust-testy-po-lint-none-'));
    const wf = path.join(root, '.github', 'workflows');
    mkdirSync(wf, { recursive: true });

    writeFileSync(path.join(wf, 'ci.yml'), workflow(job('linux', install, fmt, testStep(null))));
    const red = quiet(() => main(['--root', root]));
    assert.equal(red.code, 1);
    assert.match(red.out, /violations=1/);

    writeFileSync(path.join(wf, 'ci.yml'), workflow(job('linux', install, fmt, testStep(GUARDED))));
    assert.equal(quiet(() => main(['--root', root])).code, 0);

    writeFileSync(path.join(wf, 'ci.yml'), 'name: no jobs here\n');
    assert.equal(quiet(() => main(['--root', root])).code, 2);

    assert.equal(quiet(() => main(['--root', empty])).code, 2);
  } finally {
    // Both temporary roots are removed after the assertions, also when one of them fails.
    if (root !== undefined) rmSync(root, { recursive: true, force: true });
    if (empty !== undefined) rmSync(empty, { recursive: true, force: true });
  }
});

// Third rule (topic R-CLAUDE-D5-CI-GPU3D-NAJWOLNIEJSZE-20261225): a run step before the
// checkout needs its own working-directory when the job default is a path the checkout creates.
const GPU3D = path.join(REPO, '.github', 'workflows', 'tauri-gpu3d.yml');
const CHECKOUT_STEP = ['      - name: Checkout', '        uses: actions/checkout@v4'];
const CLOCK_STEP = ['      - name: Job clock start', '        run: echo "T=$(date +%s)" >> "$GITHUB_ENV"'];

function jobInDirectory(directory, ...steps) {
  return [
    '  gpu:',
    '    runs-on: ubuntu-latest',
    '    defaults:',
    '      run:',
    `        working-directory: ${directory}`,
    '    steps:',
    ...steps.flat(),
  ].join('\n');
}

test('working-directory: a run step before the checkout without its own directory is a violation', () => {
  const v = violationsOf(workflow(jobInDirectory('src-tauri', CLOCK_STEP, CHECKOUT_STEP, install)));
  assert.equal(v.length, 1);
  assert.equal(v[0].job, 'gpu');
  assert.equal(v[0].step, 'Job clock start');
  assert.match(v[0].problem, /before the checkout that creates job working-directory 'src-tauri'/);
});

test('working-directory: a run step before the checkout with its own directory passes', () => {
  const clock = [CLOCK_STEP[0], '        working-directory: ${{ github.workspace }}', CLOCK_STEP[1]];
  assert.deepEqual(violationsOf(workflow(jobInDirectory('src-tauri', clock, CHECKOUT_STEP))), []);
});

test('working-directory: a directory that exists before the checkout needs no step directory', () => {
  for (const dir of ['.', '${{ github.workspace }}', '${{ runner.temp }}']) {
    assert.deepEqual(violationsOf(workflow(jobInDirectory(dir, CLOCK_STEP, CHECKOUT_STEP))), [], dir);
  }
});

test('working-directory: run steps after the checkout are outside this rule (always() included)', () => {
  const summary = ['      - name: Summary', '        if: always()', '        run: node tools/x.mjs'];
  assert.deepEqual(violationsOf(workflow(jobInDirectory('src-tauri', CHECKOUT_STEP, summary))), []);
});

test('working-directory: a job without defaults.run is not checked by this rule', () => {
  assert.deepEqual(violationsOf(workflow(job('linux', CLOCK_STEP, CHECKOUT_STEP))), []);
});

test('mutation: removing the working-directory of the job clock step turns the guard red', () => {
  const text = removeStepKey(readFileSync(GPU3D, 'utf8'), 'Job clock start', 'working-directory');
  const v = violationsOf(text);
  assert.equal(v.length, 1);
  assert.equal(v[0].step, 'Job clock start');
  assert.match(v[0].problem, /before the checkout/);
});

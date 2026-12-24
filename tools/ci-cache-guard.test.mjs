// Self-test of tools/ci-cache-guard.mjs: one fixture per rule, plus the real
// workflows of the repository, which must pass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkWorkflow } from './ci-cache-guard.mjs';

const GOOD_CARGO_JOB = `name: good
"on":
  push:
  pull_request:
permissions:
  contents: read
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Rust version for the cargo cache key
        id: rustc
        run: echo "version=$(rustc -V | tr ' ()' '___')" >> "$GITHUB_OUTPUT"

      - name: Restore cargo cache (dependencies only)
        continue-on-error: true
        uses: actions/cache/restore@v4
        with:
          path: |
            ~/.cargo/registry/cache
            target
          key: cargo-\${{ runner.os }}-\${{ runner.arch }}-\${{ github.job }}-\${{ steps.rustc.outputs.version }}-\${{ hashFiles('Cargo.lock') }}

      - name: Build
        run: cargo build --locked

      - name: Prune own crates before saving the cargo cache
        id: prune
        if: success() && github.event_name == 'push'
        continue-on-error: true
        run: bash ../.github/scripts/ci-cargo-cache-prune.sh Cargo.toml

      - name: Save cargo cache (push only, after pruning)
        if: success() && github.event_name == 'push' && steps.prune.outcome == 'success'
        continue-on-error: true
        uses: actions/cache/save@v4
        with:
          path: |
            ~/.cargo/registry/cache
            target
          key: cargo-\${{ runner.os }}-\${{ runner.arch }}-\${{ github.job }}-\${{ steps.rustc.outputs.version }}-\${{ hashFiles('Cargo.lock') }}
`;

// Replaces the first occurrence; fails the test if the anchor is missing.
function mutate(text, from, to) {
  assert.ok(text.includes(from), `fixture anchor missing: ${from}`);
  return text.replace(from, to);
}

test('a well-formed cargo cache job passes', () => {
  assert.deepEqual(checkWorkflow('good.yml', GOOD_CARGO_JOB), []);
});

test('save without push condition is rejected (pull_request must not write)', () => {
  const bad = mutate(GOOD_CARGO_JOB,
    "if: success() && github.event_name == 'push' && steps.prune.outcome == 'success'",
    "if: success() && steps.prune.outcome == 'success'");
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes('must have if: success() && github.event_name')), problems.join('\n'));
});

test('cargo key without the rustc version is rejected', () => {
  const bad = mutate(GOOD_CARGO_JOB,
    '${{ steps.rustc.outputs.version }}-${{ hashFiles(\'Cargo.lock\') }}\n\n      - name: Build',
    '${{ hashFiles(\'Cargo.lock\') }}\n\n      - name: Build');
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes('steps.rustc.outputs.version')), problems.join('\n'));
});

test('cargo key without a Cargo.lock hash is rejected', () => {
  const bad = mutate(GOOD_CARGO_JOB, "hashFiles('Cargo.lock') }}\n\n      - name: Build", "hashFiles('go.sum') }}\n\n      - name: Build");
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes('must hash a Cargo.lock')), problems.join('\n'));
});

test('cargo save that does not wait for a successful prune is rejected', () => {
  const bad = mutate(GOOD_CARGO_JOB,
    "if: success() && github.event_name == 'push' && steps.prune.outcome == 'success'",
    "if: success() && github.event_name == 'push'");
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes("wait for steps.prune.outcome == 'success'")), problems.join('\n'));
});

test('cargo save without any prune step in the workflow is rejected', () => {
  const bad = mutate(GOOD_CARGO_JOB,
    'ci-cargo-cache-prune.sh Cargo.toml', 'echo no-prune-here');
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes('no ci-cargo-cache-prune.sh step')), problems.join('\n'));
});

test('a save step that can fail the job (no continue-on-error) is rejected', () => {
  const bad = mutate(GOOD_CARGO_JOB,
    "        continue-on-error: true\n        uses: actions/cache/save@v4",
    '        uses: actions/cache/save@v4');
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes('must be continue-on-error: true')), problems.join('\n'));
});

test('a key without the job name is rejected', () => {
  const bad = mutate(GOOD_CARGO_JOB, "${{ github.job }}-${{ steps.rustc", "${{ steps.rustc");
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes('must contain runner.os, runner.arch and github.job')), problems.join('\n'));
});

test('plain actions/cache is rejected', () => {
  const bad = mutate(GOOD_CARGO_JOB, 'uses: actions/cache/restore@v4', 'uses: actions/cache@v4');
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes('plain actions/cache@')), problems.join('\n'));
});

test('a prune step that runs after failures (no success()) is rejected', () => {
  const bad = mutate(GOOD_CARGO_JOB,
    "if: success() && github.event_name == 'push'\n        continue-on-error: true\n        run: bash",
    "if: github.event_name == 'push'\n        continue-on-error: true\n        run: bash");
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes('prune step')), problems.join('\n'));
});

test('dropping permissions contents: read is rejected', () => {
  const bad = mutate(GOOD_CARGO_JOB, 'permissions:\n  contents: read\n', 'permissions:\n  contents: write\n');
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes('contents: read')), problems.join('\n'));
});

test('a workflow without cache steps is not checked for cache rules', () => {
  const plain = 'name: plain\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n      - name: Checkout\n        uses: actions/checkout@v4\n';
  assert.deepEqual(checkWorkflow('plain.yml', plain), []);
});

const APT_JOB_TEMPLATE = `name: apt
"on":
  push:
  pull_request:
permissions:
  contents: read
jobs:
  gpu3d:
    runs-on: ubuntu-latest
    steps:
      - name: Apt candidate versions (cache key)
        id: apt-keys
        run: echo "candidates=abc" >> "$GITHUB_OUTPUT"

      - name: Restore apt package cache
        id: apt-cache
        continue-on-error: true
        uses: actions/cache/restore@v4
        with:
          path: \${{ runner.temp }}/apt-debs
          key: apt-debs-\${{ runner.os }}-\${{ runner.arch }}-\${{ github.job }}-\${{ steps.apt-keys.outputs.candidates }}

      - name: Install packages
        id: apt-install
        run: apt-get install -y file

      - name: Save apt package cache (push only, complete install, cache miss)
        if: success() && github.event_name == 'push' && steps.apt-cache.outputs.cache-hit != 'true'
        continue-on-error: true
        uses: actions/cache/save@v4
        with:
          path: \${{ runner.temp }}/apt-debs
          key: apt-debs-\${{ runner.os }}-\${{ runner.arch }}-\${{ github.job }}-\${{ steps.apt-keys.outputs.candidates }}

      - name: Save partial apt package cache (push only, failed install)
        if: failure() && github.event_name == 'push' && steps.apt-install.outcome == 'failure'
        continue-on-error: true
        uses: actions/cache/save@v4
        with:
          path: \${{ runner.temp }}/apt-debs
          key: apt-partial-\${{ runner.os }}-\${{ runner.arch }}-\${{ github.job }}-\${{ steps.apt-keys.outputs.candidates }}-\${{ github.run_id }}-\${{ github.run_attempt }}
`;

test('a well-formed apt job with a partial save passes', () => {
  assert.deepEqual(checkWorkflow('apt.yml', APT_JOB_TEMPLATE), []);
});

test('a partial apt save that runs on success is rejected', () => {
  const bad = mutate(APT_JOB_TEMPLATE,
    "if: failure() && github.event_name == 'push' && steps.apt-install.outcome == 'failure'",
    "if: success() && github.event_name == 'push' && steps.apt-install.outcome == 'failure'");
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes('must have if: failure()')), problems.join('\n'));
});

test('a partial apt save not tied to the install outcome is rejected', () => {
  const bad = mutate(APT_JOB_TEMPLATE,
    "if: failure() && github.event_name == 'push' && steps.apt-install.outcome == 'failure'",
    "if: failure() && github.event_name == 'push'");
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes("steps.apt-install.outcome == 'failure'")), problems.join('\n'));
});

test('an apt save of the exact key still needs success() (no partial exception)', () => {
  const bad = mutate(APT_JOB_TEMPLATE,
    "if: success() && github.event_name == 'push' && steps.apt-cache.outputs.cache-hit != 'true'",
    "if: failure() && github.event_name == 'push' && steps.apt-cache.outputs.cache-hit != 'true'");
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes('must have if: success()')), problems.join('\n'));
});

test('a restore step that can fail the job (no continue-on-error) is rejected', () => {
  const bad = mutate(GOOD_CARGO_JOB,
    "        continue-on-error: true\n        uses: actions/cache/restore@v4",
    '        uses: actions/cache/restore@v4');
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes('restore step') && p.includes('must be continue-on-error: true')), problems.join('\n'));
});

test('continue-on-error only inside a comment does not count for a restore step', () => {
  const bad = mutate(GOOD_CARGO_JOB,
    "        continue-on-error: true\n        uses: actions/cache/restore@v4",
    '        # continue-on-error: true\n        uses: actions/cache/restore@v4');
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes('must be continue-on-error: true')), problems.join('\n'));
});

test('an apt restore step that can fail the job is rejected', () => {
  const bad = mutate(APT_JOB_TEMPLATE,
    "        continue-on-error: true\n        uses: actions/cache/restore@v4",
    '        uses: actions/cache/restore@v4');
  const problems = checkWorkflow('bad.yml', bad);
  assert.ok(problems.some((p) => p.includes('restore step "Restore apt package cache"')), problems.join('\n'));
});

test('the repository workflows satisfy every cache rule', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const dir = path.join(root, '.github', 'workflows');
  const problems = readdirSync(dir)
    .filter((f) => f.endsWith('.yml'))
    .flatMap((f) => checkWorkflow(f, readFileSync(path.join(dir, f), 'utf8')));
  assert.deepEqual(problems, []);
});

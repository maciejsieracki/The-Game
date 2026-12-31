// Tests for tools/msrv-spojnosc.mjs. Run: node --test tools/msrv-spojnosc.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CI_RUST_VERSION,
  CRATE_DIRS,
  COMMON_MSRV,
  checkRepo,
  isMsrvJob,
  normalizeVersion,
  readNumericToolchainPins,
  readPackageRustVersion,
  readWorkflowJobs,
} from './msrv-spojnosc.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WF = '.github/workflows';

function manifest(rustVersion) {
  const line = rustVersion === null ? '' : `rust-version = "${rustVersion}"\n`;
  return `[package]\nname = "x"\nversion = "0.1.0"\nedition = "2021"\n${line}\n[dependencies]\nserde = "1"\n`;
}

// One job of a fixture workflow. pin: version string, or null for no install step.
// cargo: whether the job runs a cargo command (default true).
function job({ key, name = null, pin = null, cargo = true }) {
  const lines = [`  ${key}:`];
  if (name !== null) lines.push(`    name: ${name}`);
  lines.push('    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4');
  if (pin !== null) lines.push(`      - name: Install Rust ${pin}`, `        uses: dtolnay/rust-toolchain@${pin}`);
  if (cargo) lines.push('      - name: Check', '        run: cargo check --locked');
  return lines.join('\n');
}

function workflow(jobs) {
  return ['name: fixture', '', 'on:', '  push:', '', 'jobs:', ...jobs.map(job), ''].join('\n');
}

// Default fixture: every workflow of the repo in a consistent state.
function defaultWorkflows() {
  return {
    [`${WF}/msrv.yml`]: [
      { key: 'engine', name: 'civ-engine on MSRV 1.88 (library)', pin: `${COMMON_MSRV}.0` },
      { key: 'declaration-guard', name: 'Declaration guard', cargo: false },
    ],
    [`${WF}/rust-renderer.yml`]: [
      { key: 'msrv-gpu', name: 'MSRV 1.88 compile of test targets (feature gpu, no run)', pin: `${COMMON_MSRV}.0` },
      { key: 'renderer', name: 'Renderer tests', pin: CI_RUST_VERSION },
    ],
    [`${WF}/rust-engine.yml`]: [{ key: 'engine', name: 'Engine tests', pin: CI_RUST_VERSION }],
  };
}

// Build a fixture repo with every crate and every workflow present and consistent.
// overrides.crates: dir -> rust-version (null = no key); overrides.workflows: file -> jobs | null (absent).
function makeFixture(overrides = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'msrv-spojnosc-'));
  for (const dir of CRATE_DIRS) {
    const full = path.join(root, dir);
    mkdirSync(full, { recursive: true });
    const version = Object.hasOwn(overrides.crates ?? {}, dir) ? overrides.crates[dir] : COMMON_MSRV;
    writeFileSync(path.join(full, 'Cargo.toml'), manifest(version));
  }
  const workflows = { ...defaultWorkflows(), ...(overrides.workflows ?? {}) };
  mkdirSync(path.join(root, WF), { recursive: true });
  for (const [file, jobs] of Object.entries(workflows)) {
    if (jobs === null) continue;
    writeFileSync(path.join(root, file), workflow(jobs));
  }
  return root;
}

function withFixture(overrides, fn) {
  const root = makeFixture(overrides);
  try {
    return fn(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

// 1-based line number of the first line of `text` that contains `needle`.
function lineOf(text, needle) {
  return text.split('\n').findIndex((line) => line.includes(needle)) + 1;
}

test('the repository itself is consistent with the common MSRV and the CI Rust version', () => {
  assert.deepEqual(checkRepo(repoRoot), []);
});

test('a consistent fixture produces no violations', () => {
  withFixture({}, (root) => assert.deepEqual(checkRepo(root), []));
});

test('a crate without rust-version is reported', () => {
  withFixture({ crates: { 'rust-port/engine': null } }, (root) => {
    const violations = checkRepo(root);
    assert.equal(violations.length, 1);
    assert.match(violations[0], /^rust-port\/engine\/Cargo\.toml: \[package\] has no rust-version/);
  });
});

test('a crate with a different rust-version is reported', () => {
  withFixture({ crates: { 'src-tauri': '1.87' } }, (root) => {
    const violations = checkRepo(root);
    assert.equal(violations.length, 1);
    assert.match(violations[0], /^src-tauri\/Cargo\.toml: rust-version "1\.87" differs/);
  });
});

test('rust-version outside the [package] table does not count', () => {
  withFixture({ crates: { 'rust-port/client': null } }, (root) => {
    const file = path.join(root, 'rust-port/client/Cargo.toml');
    writeFileSync(file, '[package]\nname = "x"\n\n[dependencies]\nrust-version = "1.88"\n');
    const violations = checkRepo(root);
    assert.equal(violations.length, 1);
    assert.match(violations[0], /rust-port\/client\/Cargo\.toml: \[package\] has no rust-version/);
  });
});

test('a missing manifest is reported', () => {
  withFixture({}, (root) => {
    rmSync(path.join(root, 'rust-port/i18n/Cargo.toml'));
    assert.deepEqual(checkRepo(root), ['rust-port/i18n/Cargo.toml: manifest not found']);
  });
});

// ---- toolchain pins (MSRV jobs and CI jobs across every workflow) ----

test('mutation: an MSRV job pinned to another version is reported with its line', () => {
  const jobs = defaultWorkflows()[`${WF}/rust-renderer.yml`].map((j) => (j.key === 'msrv-gpu' ? { ...j, pin: '1.87.0' } : j));
  const text = workflow(jobs);
  withFixture({ workflows: { [`${WF}/rust-renderer.yml`]: jobs } }, (root) => {
    const violations = checkRepo(root);
    assert.equal(violations.length, 1);
    assert.equal(violations[0], `${WF}/rust-renderer.yml:${lineOf(text, 'dtolnay/rust-toolchain@1.87.0')}: toolchain pin 1.87.0 differs from MSRV version "${COMMON_MSRV}" (job "msrv-gpu")`);
  });
});

test('mutation: a regular job moved back to @stable is a moving channel and is reported', () => {
  withFixture({ workflows: { [`${WF}/rust-engine.yml`]: [{ key: 'engine', name: 'Engine tests', pin: 'stable' }] } }, (root) => {
    const violations = checkRepo(root);
    assert.equal(violations.length, 1);
    assert.match(violations[0], /^\.github\/workflows\/rust-engine\.yml:\d+: job "engine" uses moving toolchain channel "stable"/);
  });
});

test('mutation: a regular job pinned to the MSRV version is reported', () => {
  withFixture({ workflows: { [`${WF}/rust-engine.yml`]: [{ key: 'engine', name: 'Engine tests', pin: `${COMMON_MSRV}.0` }] } }, (root) => {
    const violations = checkRepo(root);
    assert.equal(violations.length, 1);
    assert.match(violations[0], new RegExp(`^\\.github/workflows/rust-engine\\.yml:\\d+: toolchain pin ${COMMON_MSRV}\\.0 differs from CI version "${CI_RUST_VERSION.replace(/\./g, '\\.')}"`));
  });
});

test('mutation: one workflow with another CI version is reported', () => {
  withFixture({ workflows: { [`${WF}/rust-engine.yml`]: [{ key: 'engine', name: 'Engine tests', pin: '1.99.0' }] } }, (root) => {
    const violations = checkRepo(root);
    assert.equal(violations.length, 1);
    assert.match(violations[0], /toolchain pin 1\.99\.0 differs from CI version/);
  });
});

test('mutation: an MSRV job raised to the CI version is reported', () => {
  withFixture({ workflows: { [`${WF}/msrv.yml`]: [{ key: 'engine', name: 'civ-engine on MSRV 1.88', pin: CI_RUST_VERSION }] } }, (root) => {
    const violations = checkRepo(root);
    assert.equal(violations.length, 1);
    assert.match(violations[0], /toolchain pin 1\.100\.1 differs from MSRV version "1\.88"/);
  });
});

test('mutation: a job that runs cargo without an install step is reported', () => {
  withFixture({ workflows: { [`${WF}/rust-engine.yml`]: [{ key: 'engine', name: 'Engine tests', pin: null }] } }, (root) => {
    const violations = checkRepo(root);
    assert.equal(violations.length, 1);
    assert.match(violations[0], /^\.github\/workflows\/rust-engine\.yml:\d+: job "engine" runs cargo without a dtolnay\/rust-toolchain install step/);
  });
});

test('a new workflow file is found by the directory scan, without a hand-kept list', () => {
  withFixture({ workflows: { [`${WF}/new-job.yml`]: [{ key: 'lint', name: 'Lint', pin: 'nightly' }] } }, (root) => {
    const violations = checkRepo(root);
    assert.equal(violations.length, 1);
    assert.match(violations[0], /^\.github\/workflows\/new-job\.yml:\d+: job "lint" uses moving toolchain channel "nightly"/);
  });
});

test('a directory with zero toolchain pins is reported', () => {
  const none = (key) => [{ key, name: key, pin: null, cargo: false }];
  withFixture({ workflows: { [`${WF}/msrv.yml`]: none('a'), [`${WF}/rust-renderer.yml`]: none('b'), [`${WF}/rust-engine.yml`]: none('c') } }, (root) => {
    const violations = checkRepo(root);
    assert.ok(violations.some((v) => v.startsWith(`${WF}: no dtolnay/rust-toolchain pin in any workflow`)), violations.join('\n'));
  });
});

test('a directory without workflow files is reported', () => {
  withFixture({ workflows: { [`${WF}/msrv.yml`]: null, [`${WF}/rust-renderer.yml`]: null, [`${WF}/rust-engine.yml`]: null } }, (root) => {
    const violations = checkRepo(root);
    assert.ok(violations.includes(`${WF}: no workflow files found`), violations.join('\n'));
  });
});

test('msrv.yml without an MSRV pin is reported', () => {
  withFixture({ workflows: { [`${WF}/msrv.yml`]: [{ key: 'engine', name: 'civ-engine on MSRV 1.88', pin: null, cargo: false }] } }, (root) => {
    const violations = checkRepo(root);
    assert.equal(violations.length, 1);
    assert.match(violations[0], /^\.github\/workflows\/msrv\.yml: no numeric dtolnay\/rust-toolchain pin/);
  });
});

test('a rustup call with a moving channel is reported even when a pin exists', () => {
  const jobs = [{ key: 'engine', name: 'Engine tests', pin: CI_RUST_VERSION }];
  const text = workflow(jobs).replace('        run: cargo check --locked', '        run: rustup default nightly && cargo check --locked');
  withFixture({ workflows: {} }, (root) => {
    writeFileSync(path.join(root, `${WF}/rust-engine.yml`), text);
    const violations = checkRepo(root);
    assert.equal(violations.length, 1);
    assert.match(violations[0], /job "engine" installs a moving channel through rustup/);
  });
});

test('another toolchain action (not covered by the guard) is reported', () => {
  const text = workflow([{ key: 'engine', name: 'Engine tests', pin: null }]).replace(
    '      - uses: actions/checkout@v4',
    '      - uses: actions/checkout@v4\n      - uses: actions-rs/toolchain@v1',
  );
  withFixture({ workflows: {} }, (root) => {
    writeFileSync(path.join(root, `${WF}/rust-engine.yml`), text);
    const violations = checkRepo(root);
    assert.ok(violations.some((v) => /job "engine" uses actions-rs\/toolchain, not covered by this guard/.test(v)), violations.join('\n'));
  });
});

test('a commented-out pin is not a pin', () => {
  const text = workflow([{ key: 'engine', name: 'Engine tests', pin: CI_RUST_VERSION }]).replace(
    '      - name: Check',
    '      # uses: dtolnay/rust-toolchain@stable\n      - name: Check',
  );
  withFixture({ workflows: {} }, (root) => {
    writeFileSync(path.join(root, `${WF}/rust-engine.yml`), text);
    assert.deepEqual(checkRepo(root), []);
  });
});

// ---- helpers ----

test('"1.88" and "1.88.0" are treated as the same version', () => {
  assert.equal(normalizeVersion('1.88.0'), normalizeVersion('1.88'));
  assert.notEqual(normalizeVersion('1.88.1'), normalizeVersion('1.88'));
  assert.equal(readPackageRustVersion('[package]\nrust-version = "1.88.0"\n'), '1.88.0');
});

test('readPackageRustVersion returns null when [package] is absent', () => {
  assert.equal(readPackageRustVersion('[workspace]\nrust-version = "1.88"\n'), null);
});

test('readNumericToolchainPins ignores the stable channel and reports 1-based lines', () => {
  const text = 'steps:\n  - uses: dtolnay/rust-toolchain@stable\n  - uses: dtolnay/rust-toolchain@1.88.0\n';
  assert.deepEqual(readNumericToolchainPins(text), [{ line: 3, version: '1.88.0' }]);
});

test('isMsrvJob classifies by job name, falling back to the key', () => {
  assert.equal(isMsrvJob({ key: 'src-tauri', name: 'civ-desktop on MSRV 1.88 (default features)' }), true);
  assert.equal(isMsrvJob({ key: 'msrv-check', name: null }), false);
  assert.equal(isMsrvJob({ key: 'MSRV', name: null }), true);
  assert.equal(isMsrvJob({ key: 'engine', name: 'Engine tests' }), false);
});

test('readWorkflowJobs: job names, pins, cargo lines; ~/.cargo paths and CARGO_* variables are not cargo commands', () => {
  const text = [
    'name: t',
    'env:',
    '  CARGO_TERM_COLOR: always',
    'jobs:',
    '  first:',
    '    name: "Engine on MSRV 1.88"',
    '    env:',
    '      CARGO_INCREMENTAL: 0',
    '    steps:',
    '      - uses: actions/cache@v4',
    '        with:',
    '          path: ~/.cargo/registry',
    '      - uses: dtolnay/rust-toolchain@1.88.0',
    '      - name: Build with cargo',
    '        run: cargo check --locked',
    '  second:',
    '    steps:',
    '      - run: |',
    '          cargo test --locked',
  ].join('\n');
  const [first, second] = readWorkflowJobs(text);
  assert.equal(first.name, 'Engine on MSRV 1.88');
  assert.deepEqual(first.pins.map((p) => [p.line, p.ref]), [[13, '1.88.0']]);
  assert.deepEqual(first.cargoLines, [15]);
  assert.equal(second.name, null);
  assert.deepEqual(second.pins, []);
  assert.deepEqual(second.cargoLines, [19]);
});

// R-CLAUDE-D5-CI-MSRV-RENDERER-NO-RUN-20261230: the msrv job of rust-renderer.yml
// compiles the renderer test targets on the MSRV (1.88) and never runs them.
// Removing that compile step, or adding a run of the tests or a lavapipe install
// back to the job, turns this test red.
test('rust-renderer.yml: msrv job compiles the test targets on 1.88, no run, no lavapipe', () => {
  const text = readFileSync(path.join(repoRoot, WF, 'rust-renderer.yml'), 'utf8');
  const start = text.indexOf('\n  msrv:\n');
  assert.notEqual(start, -1, 'job msrv is missing in rust-renderer.yml');
  const rest = text.slice(start + 1);
  const end = rest.indexOf('\n  web-compare:\n');
  const job = end === -1 ? rest : rest.slice(0, end);
  assert.match(job, /dtolnay\/rust-toolchain@b0370f15e7a32973a9170f1a645263f87c5f1d19 # 1\.88\.0/);
  assert.equal(
    job.split(/\r?\n/).filter((l) => /^\s+run: cargo test --locked --all-targets --features gpu --no-run$/.test(l)).length,
    1,
    'msrv job must compile the test targets once (cargo test --locked --all-targets --features gpu --no-run)',
  );
  const cargoTestLines = job.split(/\r?\n/).filter((l) => /\bcargo test\b/.test(l));
  assert.ok(
    cargoTestLines.every((l) => /--no-run$/.test(l)),
    'msrv job must not run cargo test without --no-run (every cargo test line must end with --no-run)',
  );
  assert.doesNotMatch(job, /--no-fail-fast|--test-threads|mesa-vulkan-drivers/);
  assert.match(job, /^\s+name: MSRV 1\.88\b/m, 'job name must keep the MSRV marker (msrv-spojnosc pins it)');
});

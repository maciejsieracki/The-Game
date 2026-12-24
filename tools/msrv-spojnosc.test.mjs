// Tests for tools/msrv-spojnosc.mjs. Run: node --test tools/msrv-spojnosc.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  CRATE_DIRS,
  COMMON_MSRV,
  MSRV_PIN_FILES,
  checkRepo,
  normalizeVersion,
  readNumericToolchainPins,
  readPackageRustVersion,
} from './msrv-spojnosc.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function manifest(rustVersion) {
  const line = rustVersion === null ? '' : `rust-version = "${rustVersion}"\n`;
  return `[package]\nname = "x"\nversion = "0.1.0"\nedition = "2021"\n${line}\n[dependencies]\nserde = "1"\n`;
}

// Build a fixture repo with every crate and both workflows present and consistent.
function makeFixture(overrides = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'msrv-spojnosc-'));
  for (const dir of CRATE_DIRS) {
    const full = path.join(root, dir);
    mkdirSync(full, { recursive: true });
    const version = Object.hasOwn(overrides.crates ?? {}, dir) ? overrides.crates[dir] : COMMON_MSRV;
    writeFileSync(path.join(full, 'Cargo.toml'), manifest(version));
  }
  const wfDir = path.join(root, '.github', 'workflows');
  mkdirSync(wfDir, { recursive: true });
  for (const file of MSRV_PIN_FILES) {
    const pin = Object.hasOwn(overrides.pins ?? {}, file) ? overrides.pins[file] : `${COMMON_MSRV}.0`;
    const body = pin === null ? 'jobs: {}\n' : `jobs:\n  msrv:\n    steps:\n      - uses: dtolnay/rust-toolchain@${pin}\n`;
    writeFileSync(path.join(root, file), body);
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

test('the repository itself is consistent with the common MSRV', () => {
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

test('a numeric pin that differs from the common MSRV is reported with its line', () => {
  withFixture({ pins: { '.github/workflows/rust-renderer.yml': '1.87.0' } }, (root) => {
    const violations = checkRepo(root);
    assert.equal(violations.length, 1);
    assert.match(violations[0], /^\.github\/workflows\/rust-renderer\.yml:4: toolchain pin 1\.87\.0 differs/);
  });
});

test('msrv.yml without any numeric pin is reported', () => {
  withFixture({ pins: { '.github/workflows/msrv.yml': null } }, (root) => {
    const violations = checkRepo(root);
    assert.equal(violations.length, 1);
    assert.match(violations[0], /^\.github\/workflows\/msrv\.yml: no numeric dtolnay\/rust-toolchain pin/);
  });
});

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

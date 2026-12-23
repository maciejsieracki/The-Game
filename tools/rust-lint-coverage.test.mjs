// Testy strazника pokrycia fmt + clippy (tools/rust-lint-coverage.mjs).
// Uruchomienie: node --test tools/rust-lint-coverage.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  checkCoverage,
  parseJobs,
  trackedCargoManifests,
  normalizeDir,
} from './rust-lint-coverage.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

// Zadanie z fmt i clippy -D warnings w katalogu rust-port/foo (domyslne working-directory).
const WORKFLOW_FOO = `name: fixture
"on": push
jobs:
  lint:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - uses: actions/checkout@v4
      - name: Format
        run: cargo fmt --all -- --check
      - name: Clippy
        run: cargo clippy --locked --all-targets -- -D warnings
`;

const MANIFESTS = ['rust-port/foo/Cargo.toml'];
const NO_EXC = [];

function covered(workflowTexts, manifests = MANIFESTS, exceptions = NO_EXC) {
  return checkCoverage({ manifests, workflowTexts, exceptions });
}

test('crate z fmt i clippy -D warnings w tym samym zadaniu jest pokryty', () => {
  const r = covered([WORKFLOW_FOO]);
  assert.deepEqual(r.covered, ['rust-port/foo/Cargo.toml']);
  assert.deepEqual(r.uncovered, []);
});

test('sam fmt bez clippy -D warnings daje brak pokrycia', () => {
  const r = covered([WORKFLOW_FOO.replace(/ {6}- name: Clippy[\s\S]*$/, '')]);
  assert.deepEqual(r.uncovered, ['rust-port/foo/Cargo.toml']);
});

test('clippy bez -D warnings nie liczy sie jako pokrycie', () => {
  const r = covered([WORKFLOW_FOO.replace('-- -D warnings', '')]);
  assert.deepEqual(r.uncovered, ['rust-port/foo/Cargo.toml']);
});

test('fmt i clippy w roznych zadaniach nie tworza pokrycia', () => {
  const wf = `name: split
"on": push
jobs:
  fmt:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - run: cargo fmt --all -- --check
  clippy:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - run: cargo clippy --all-targets -- -D warnings
`;
  assert.deepEqual(covered([wf]).uncovered, ['rust-port/foo/Cargo.toml']);
});

test('--manifest-path wskazuje katalog crate a', () => {
  const wf = `name: mp
"on": push
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - run: cargo fmt --manifest-path rust-port/bar/Cargo.toml -- --check
      - run: cargo clippy --locked --manifest-path rust-port/bar/Cargo.toml -- -D warnings
`;
  const r = covered([wf], ['rust-port/bar/Cargo.toml']);
  assert.deepEqual(r.covered, ['rust-port/bar/Cargo.toml']);
});

test('working-directory kroku nadpisuje domyslne zadania', () => {
  const wf = `name: step-override
"on": push
jobs:
  lint:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - name: Lint other
        working-directory: rust-port/other
        run: |
          cargo fmt --all -- --check
          cargo clippy --all-targets -- -D warnings
`;
  const r = covered([wf], ['rust-port/foo/Cargo.toml', 'rust-port/other/Cargo.toml']);
  assert.deepEqual(r.covered, ['rust-port/other/Cargo.toml']);
  assert.deepEqual(r.uncovered, ['rust-port/foo/Cargo.toml']);
});

test('sztuczny nowy crate bez zadania CI jest czerwony', () => {
  const r = covered([WORKFLOW_FOO], [...MANIFESTS, 'rust-port/sztuczny/Cargo.toml']);
  assert.deepEqual(r.uncovered, ['rust-port/sztuczny/Cargo.toml']);
});

test('wyjatek z powodem zwalnia crate, ale bez powodu jest blad konfiguracji', () => {
  const r = covered([], MANIFESTS, [{ manifest: 'rust-port/foo/Cargo.toml', reason: 'test' }]);
  assert.deepEqual(r.excepted.map((e) => e.manifest), ['rust-port/foo/Cargo.toml']);
  assert.throws(
    () => covered([], MANIFESTS, [{ manifest: 'rust-port/foo/Cargo.toml', reason: '  ' }]),
    /wyjatek bez powodu/,
  );
});

test('wyjatek bez sledzonego Cargo.toml jest nieaktualny', () => {
  const r = covered([], [], [{ manifest: 'rust-port/gone/Cargo.toml', reason: 'x' }]);
  assert.deepEqual(r.stale, ['rust-port/gone/Cargo.toml']);
});

test('gra* jest poza zakresem, pozostale Cargo.toml sa sledzone', () => {
  const files = [
    'gra/Cargo.toml',
    'gra-robocza/x/Cargo.toml',
    'gra-kanon/Cargo.toml',
    'rust-port/foo/Cargo.toml',
    'rust-port/foo/src/lib.rs',
    'src-tauri/Cargo.toml',
  ];
  assert.deepEqual(trackedCargoManifests(files), ['rust-port/foo/Cargo.toml', 'src-tauri/Cargo.toml']);
});

test('parser zadan zatrzymuje sie na kluczu najwyzszego poziomu', () => {
  const wf = `name: p
jobs:
  a:
    runs-on: x
  b:
    runs-on: y
concurrency:
  group: z
`;
  assert.deepEqual(parseJobs(wf).map((j) => j.name), ['a', 'b']);
  assert.ok(!parseJobs(wf)[1].lines.some((l) => l.includes('group: z')));
});

test('normalizacja katalogow', () => {
  assert.equal(normalizeDir('"./rust-port/foo/"'), 'rust-port/foo');
  assert.equal(normalizeDir(''), '.');
  assert.equal(normalizeDir('.'), '.');
});

test('CLI na prawdziwym repo: kazdy sledzony crate pokryty albo jawny wyjatek', () => {
  const root = path.resolve(here, '..');
  const res = spawnSync(process.execPath, [path.join(here, 'rust-lint-coverage.mjs'), '--root', root], {
    encoding: 'utf8',
  });
  assert.equal(res.status, 0, res.stdout + res.stderr);
});

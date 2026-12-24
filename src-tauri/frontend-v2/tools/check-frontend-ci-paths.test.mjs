// Tests of the paths guard (check-frontend-ci-paths.mjs). They run in the "Testy frontend-v2" step of the workflow.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { checkLog, checkWorkflow, globToRegExp, parseTriggerPaths } from './check-frontend-ci-paths.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const line = (abs, script = 'src/x.test.mjs') => `${abs}\t${script}\n`;

/** A temporary repository: frontend-v2 with one test file, plus the given files (repo-relative path -> text). */
function fixtureRepo(files = {}) {
  const repoRoot = mkdtempSync(path.join(os.tmpdir(), 'ci-paths-'));
  const feDir = path.join(repoRoot, 'src-tauri/frontend-v2');
  mkdirSync(path.join(feDir, 'src'), { recursive: true });
  writeFileSync(path.join(feDir, 'src/a.test.mjs'), '');
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(repoRoot, rel)), { recursive: true });
    writeFileSync(path.join(repoRoot, rel), text);
  }
  const check = (log, paths) => checkLog(log, { feDir, repoRoot, paths });
  return { repoRoot, feDir, check, cleanup: () => rmSync(repoRoot, { recursive: true, force: true }) };
}

test('globToRegExp and parseTriggerPaths: ** crosses directories, * stays in one segment; only push and pull_request paths count', () => {
  assert.ok(globToRegExp('gra/**').test('gra/data/ui-params.json'));
  assert.ok(!globToRegExp('rust-port/engine/data/*.json').test('rust-port/engine/data/derived/a.json'));
  assert.ok(!globToRegExp('gra/**').test('grafika/a.ts'));
  const yml = [
    'name: x', '"on":', '# comment at column 0 inside the trigger block', '  pull_request:', '    paths:', '      - "a/**"', '      - "b.json"',
    '  push:', '    branches:', '      - main', '    paths:', '      - "a/**"', '      - "b.json"', '  workflow_dispatch:', '', 'jobs: {}', '',
  ].join('\n');
  assert.deepEqual(parseTriggerPaths(yml), { pull_request: ['a/**', 'b.json'], push: ['a/**', 'b.json'] });
});

test('checkLog: a read outside paths is an error that names the file, the reading script and the line for paths', () => {
  const repo = fixtureRepo({ 'rust-port/engine/data/civs.json': '{}' });
  try {
    const result = repo.check(line(path.join(repo.repoRoot, 'rust-port/engine/data/civs.json'), 'src/y.test.mjs'), ['src-tauri/frontend-v2/**']);
    assert.equal(result.uncovered.length, 1);
    assert.match(result.errors[0], /read outside paths: rust-port\/engine\/data\/civs\.json \(read by src\/y\.test\.mjs\); add to paths .*: "rust-port\/engine\/data\/civs\.json"/);
  } finally {
    repo.cleanup();
  }
});

test('checkLog: covered reads pass; reads inside frontend-v2, of its ancestors, of .git, node_modules or relative paths are not reads', () => {
  const repo = fixtureRepo({ 'gra/data/a.json': '', 'node_modules/x/index.js': '' });
  try {
    const log = [
      line(path.join(repo.repoRoot, 'gra/data/a.json')),
      line(path.join(repo.feDir, 'src/a.test.mjs')),
      line(repo.repoRoot),
      line(repo.feDir),
      line(path.join(repo.repoRoot, 'node_modules/x/index.js')),
      line(path.join(repo.repoRoot, '.git/HEAD')),
      'relative/path.txt\tsrc/x.test.mjs\n',
    ].join('');
    const result = repo.check(log, ['gra/**']);
    assert.deepEqual(result.errors, []);
    assert.equal(result.touched, 1);
  } finally {
    repo.cleanup();
  }
});

test('checkLog: an absent path outside paths is a lookup, not a read (documented rule in check-frontend-ci-paths.mjs): no error, not counted', () => {
  const repo = fixtureRepo({ 'gra/data/a.json': '' });
  try {
    const log = line(path.join(repo.repoRoot, 'gra/data/a.json')) + line(path.join(repo.repoRoot, 'rust-port/engine/data/missing.json'));
    const result = repo.check(log, ['gra/**']);
    assert.deepEqual(result.errors, []);
    assert.equal(result.touched, 1);
  } finally {
    repo.cleanup();
  }
});

test('checkLog: a file that a step opens below an ancestor of frontend-v2 is a read; the ancestor directory itself is not', () => {
  const repo = fixtureRepo({ 'src-tauri/src/other.rs': '', 'gra/data/a.json': '' });
  try {
    const opened = repo.check(line(path.join(repo.repoRoot, 'src-tauri/src/other.rs')), ['gra/**']);
    assert.deepEqual(opened.uncovered, ['src-tauri/src/other.rs']);
    const ancestor = repo.check(line(path.join(repo.repoRoot, 'gra/data/a.json')) + line(path.join(repo.repoRoot, 'src-tauri')), ['gra/**']);
    assert.deepEqual(ancestor.errors, []);
    assert.equal(ancestor.touched, 1);
  } finally {
    repo.cleanup();
  }
});

test('checkLog: a read of a directory counts every file below it; the suggested line is the directory glob', () => {
  const repo = fixtureRepo({ 'src-tauri/src/gpu3d/a.rs': '', 'src-tauri/src/gpu3d/testdata/b.json': '' });
  try {
    const log = line(path.join(repo.repoRoot, 'src-tauri/src/gpu3d'), 'tools/dom-harness/mutate-i18n-panels.mjs');
    const narrow = repo.check(log, ['src-tauri/src/gpu3d/testdata/**']);
    assert.deepEqual(narrow.uncovered, ['src-tauri/src/gpu3d/a.rs']);
    assert.match(narrow.errors[0], /read by tools\/dom-harness\/mutate-i18n-panels\.mjs\); add to paths .*: "src-tauri\/src\/gpu3d\/\*\*"/);
    const wide = repo.check(log, ['src-tauri/src/gpu3d/**']);
    assert.deepEqual(wide.errors, []);
    assert.equal(wide.touched, 2);
  } finally {
    repo.cleanup();
  }
});

test('checkLog: an empty set of reads is an error, not a pass', () => {
  const repo = fixtureRepo();
  try {
    const result = repo.check('', ['gra/**']);
    assert.equal(result.errors.length, 1);
    assert.match(result.errors[0], /no reads outside frontend-v2 recorded/);
  } finally {
    repo.cleanup();
  }
});

test('mutation: removing the path of a read turns the check red; restoring it turns the check green', () => {
  const repo = fixtureRepo({ 'rust-port/engine/data/civs.json': '{}' });
  try {
    const log = line(path.join(repo.repoRoot, 'rust-port/engine/data/civs.json'));
    assert.deepEqual(repo.check(log, ['src-tauri/frontend-v2/**', 'rust-port/engine/data/**']).errors, []);
    assert.equal(repo.check(log, ['src-tauri/frontend-v2/**']).errors.length, 1);
  } finally {
    repo.cleanup();
  }
});

test('workflow: push and pull_request paths that differ are a violation', () => {
  const repo = fixtureRepo({ 'locales/en/a.ftl': '' });
  try {
    const workflow = [
      '"on":', '  pull_request:', '    paths:', '      - "src-tauri/frontend-v2/**"', '      - "locales/**"',
      '  push:', '    paths:', '      - "src-tauri/frontend-v2/**"', 'jobs: {}', '',
    ].join('\n');
    const result = checkWorkflow(workflow, line(path.join(repo.repoRoot, 'locales/en/a.ftl')), { feDir: repo.feDir, repoRoot: repo.repoRoot });
    assert.ok(result.errors.some((e) => /paths of push and pull_request differ/.test(e)));
  } finally {
    repo.cleanup();
  }
});

test('real workflow: push and pull_request list the same paths, and the job checks its probe log with the guard', () => {
  const text = readFileSync(path.join(REPO_ROOT, '.github/workflows/frontend-v2.yml'), 'utf8');
  const triggers = parseTriggerPaths(text);
  assert.ok(triggers.push.length > 0, 'no paths under push');
  assert.deepEqual(triggers.push, triggers.pull_request);
  assert.match(text, /node tools\/check-frontend-ci-paths\.mjs --dynamic/);
});

test('real workflow: every node step loads the read probe; NODE_OPTIONS never goes through GITHUB_ENV, which GitHub refuses', () => {
  const text = readFileSync(path.join(REPO_ROOT, '.github/workflows/frontend-v2.yml'), 'utf8');
  assert.doesNotMatch(text, /echo "NODE_OPTIONS=/, 'GitHub refuses NODE_OPTIONS in GITHUB_ENV: the job turns red and the log stays empty');
  assert.match(text, /echo "READ_PROBE=--import=\$GITHUB_WORKSPACE\/src-tauri\/frontend-v2\/tools\/check-frontend-ci-paths\.probe\.mjs"/);
  const steps = text.split(/^(?= {6}- )/m).map((step) => step.replace(/^ *#.*$/gm, ''));
  const nodeSteps = steps.filter((step) => /^ {8}run:/m.test(step) && /\bnode --test |\bnpm run /.test(step));
  assert.ok(nodeSteps.length > 0, 'no node step found: the workflow or this test is broken');
  const without = nodeSteps.filter((step) => !step.includes('NODE_OPTIONS: ${{ env.READ_PROBE }}'));
  assert.deepEqual(without.map((step) => step.split('\n')[0].trim()), []);
});

// Tests for tools/workflows-node24.mjs. Run: node --test tools/workflows-node24.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { ACTION_RUNTIMES, checkRepo, checkWorkflowText, extractUses } from './workflows-node24.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function workflow(usesLine) {
  return ['name: fixture', 'on: push', 'jobs:', '  job:', '    runs-on: ubuntu-latest', '    steps:', `      - ${usesLine}`].join('\n') + '\n';
}

test('extractUses finds uses lines and skips comments', () => {
  const text = ['# uses: actions/cache@v4', '    steps:', '      - uses: actions/checkout@v5', "        uses: 'actions/setup-node@v5'", ''].join('\n');
  assert.deepEqual(
    extractUses(text).map((u) => u.ref),
    ['actions/checkout@v5', 'actions/setup-node@v5'],
  );
});

test('red on the known Node 20 action actions/cache@v4', () => {
  const violations = checkWorkflowText('fixture.yml', workflow('uses: actions/cache@v4'));
  assert.equal(violations.length, 1);
  assert.match(violations[0], /actions\/cache@v4 runs on node20/);
  assert.match(violations[0], /fixture\.yml:7:/);
});

test('red on the known Node 20 action actions/upload-artifact@v4', () => {
  const violations = checkWorkflowText('fixture.yml', workflow('uses: actions/upload-artifact@v4'));
  assert.equal(violations.length, 1);
  assert.match(violations[0], /actions\/upload-artifact@v4 runs on node20/);
});

test('mutation: the same fixture is green once cache is moved to v5 (node24)', () => {
  assert.deepEqual(checkWorkflowText('fixture.yml', workflow('uses: actions/cache@v5')), []);
});

test('an unlisted action reference is a violation, not a silent pass', () => {
  const violations = checkWorkflowText('fixture.yml', workflow('uses: example/unknown@v1'));
  assert.equal(violations.length, 1);
  assert.match(violations[0], /example\/unknown@v1 is not listed/);
});

test('every map entry cites the action.yml of its own tag (evidence is not mismatched)', () => {
  // Structural check only: each source URL points at the same action and tag as its key.
  // It does NOT re-fetch action.yml; runs.using values were checked by hand against raw.githubusercontent.com on 2026-12-31.
  for (const [ref, entry] of Object.entries(ACTION_RUNTIMES)) {
    const [action, tag] = ref.split('@');
    assert.ok(entry.source.endsWith(`/${action}/${tag}/action.yml`), `${ref} cites ${entry.source}`);
  }
});

test('map snapshot: the recorded runtimes are the expected ones (a regression guard, not an independent proof of runtimes)', () => {
  const node20 = Object.entries(ACTION_RUNTIMES)
    .filter(([, e]) => e.runs_using === 'node20')
    .map(([ref]) => ref)
    .sort();
  assert.deepEqual(node20, ['actions/cache@v4', 'actions/upload-artifact@v4']);
});

test('real repo: no forbidden runtime and at least one uses: reference', () => {
  const result = checkRepo(repoRoot);
  assert.deepEqual(result.violations, []);
  assert.ok(result.refs > 0);
});

test('mutation on the real repo: cache SHA back to cache@v4 in tools-testy.yml turns it red', () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'wf-node24-'));
  try {
    cpSync(path.join(repoRoot, '.github/workflows'), path.join(tmp, '.github/workflows'), { recursive: true });
    const file = path.join(tmp, '.github/workflows/tools-testy.yml');
    const original = readFileSync(file, 'utf8');
    const pinned = 'uses: actions/cache@caa296126883cff596d87d8935842f9db880ef25';
    assert.ok(original.includes(pinned), 'fixture precondition: tools-testy.yml pins cache to its SHA');
    writeFileSync(file, original.replace(pinned, 'uses: actions/cache@v4'));
    const result = checkRepo(tmp);
    assert.equal(result.violations.length, 1);
    assert.match(result.violations[0], /tools-testy\.yml:\d+: actions\/cache@v4 runs on node20/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

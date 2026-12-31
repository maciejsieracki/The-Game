// Tests for tools/workflows-sha-pin.mjs. Run: node --test tools/workflows-sha-pin.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkRepo, checkWorkflowText } from './workflows-sha-pin.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECKOUT = 'actions/checkout@fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09';
const TOOLCHAIN = 'dtolnay/rust-toolchain@be52e43a62bf64eb2a436df752ae83cd2f34e88b';

function workflow(body) {
  return ['name: fixture', 'on: push', 'jobs:', '  job:', '    runs-on: ubuntu-latest', '    steps:', ...body].join('\n') + '\n';
}

test('a SHA pin with a version comment is green', () => {
  const text = workflow([`      - uses: ${CHECKOUT} # v5`, '        with:', '          persist-credentials: false']);
  assert.deepEqual(checkWorkflowText('fixture.yml', text), []);
});

test('red on a moving tag (actions/checkout@v5)', () => {
  const violations = checkWorkflowText('fixture.yml', workflow(['      - uses: actions/checkout@v5']));
  assert.equal(violations.length, 1);
  assert.match(violations[0], /fixture\.yml:7: actions\/checkout@v5 is not pinned to a full 40-character commit SHA/);
});

test('red on a SHA pin without a version comment', () => {
  const violations = checkWorkflowText('fixture.yml', workflow([`      - uses: ${CHECKOUT}`]));
  assert.equal(violations.length, 1);
  assert.match(violations[0], /has no version comment/);
});

test('red on a dtolnay SHA pin without the toolchain input', () => {
  const violations = checkWorkflowText('fixture.yml', workflow([`      - uses: ${TOOLCHAIN} # 1.100.1`, '        id: rust']));
  assert.equal(violations.length, 1);
  assert.match(violations[0], /needs "with: toolchain: 1\.100\.1" \(found none\)/);
});

test('red on a dtolnay SHA pin whose toolchain input differs from the comment', () => {
  const text = workflow([`      - uses: ${TOOLCHAIN} # 1.100.1`, '        with:', '          toolchain: 1.88.0']);
  const violations = checkWorkflowText('fixture.yml', text);
  assert.equal(violations.length, 1);
  assert.match(violations[0], /found 1\.88\.0/);
});

test('green on a dtolnay SHA pin with matching toolchain input and components', () => {
  const text = workflow([`      - uses: ${TOOLCHAIN} # 1.100.1`, '        with:', '          toolchain: 1.100.1', '          components: rustfmt, clippy']);
  assert.deepEqual(checkWorkflowText('fixture.yml', text), []);
});

test('the toolchain input of a later step does not count for an earlier step', () => {
  const text = workflow([
    `      - uses: ${TOOLCHAIN} # 1.100.1`,
    '      - name: other',
    '        with:',
    '          toolchain: 1.100.1',
  ]);
  const violations = checkWorkflowText('fixture.yml', text);
  assert.equal(violations.length, 1);
  assert.match(violations[0], /found none/);
});

test('real repo: every uses: reference is a full SHA with a version comment', () => {
  const result = checkRepo(repoRoot);
  assert.deepEqual(result.violations, []);
  assert.ok(result.refs > 0);
});

test('mutation on the real repo: one checkout SHA back to @v5 in tools-testy.yml turns it red', () => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'wf-sha-pin-'));
  try {
    cpSync(path.join(repoRoot, '.github/workflows'), path.join(tmp, '.github/workflows'), { recursive: true });
    const file = path.join(tmp, '.github/workflows/tools-testy.yml');
    const original = readFileSync(file, 'utf8');
    assert.ok(original.includes(`uses: ${CHECKOUT} # v5`), 'fixture precondition: tools-testy.yml pins checkout to its SHA');
    writeFileSync(file, original.replace(`uses: ${CHECKOUT} # v5`, 'uses: actions/checkout@v5'));
    const result = checkRepo(tmp);
    assert.equal(result.violations.length, 1);
    assert.match(result.violations[0], /tools-testy\.yml:\d+: actions\/checkout@v5 is not pinned/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

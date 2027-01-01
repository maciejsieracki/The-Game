// Tests of the trigger guard (tools/ci-wyzwalacze.mjs). R-CLAUDE-D5-CI-KOLEJKA-GALEZIE-20261231.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  WIP_BRANCH,
  SAMPLE_CLAUDE_BRANCH,
  findViolations,
  globToRegExp,
  parseTriggers,
  pushCovers,
  readWorkflows,
} from './ci-wyzwalacze.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const WORKFLOWS_DIR = path.join(here, '..', '.github', 'workflows');

// A workflow of the usual shape: a pull_request trigger, a push trigger with the claude
// exclusion, and workflow_dispatch.
const GOOD = `name: Przyklad

"on":
  pull_request:
    paths:
      - "src/**"
  push:
    # komentarz
    branches-ignore:
      - "rust-port-wip/claude-*"
    paths:
      - "src/**"
  workflow_dispatch:

permissions:
  contents: read

jobs:
  j:
    runs-on: ubuntu-latest
    steps:
      - run: echo push
`;

const withWorkflows = (extra = {}) => {
  const m = readWorkflows(WORKFLOWS_DIR);
  for (const [k, v] of Object.entries(extra)) {
    if (v === null) m.delete(k);
    else m.set(k, v);
  }
  return m;
};

test('globToRegExp: a single star does not cross /, a double star does', () => {
  assert.ok(globToRegExp('rust-port-wip/claude-*').test('rust-port-wip/claude-d5-x'));
  assert.ok(!globToRegExp('rust-port-wip/claude-*').test('rust-port-wip/claude-d5/x'));
  assert.ok(globToRegExp('autobot/**').test('autobot/a/b'));
  assert.ok(!globToRegExp('rust-port-wip/claude-*').test(WIP_BRANCH));
});

test('parseTriggers: reads on, push, branches-ignore and workflow_dispatch', () => {
  const t = parseTriggers(GOOD);
  assert.equal(t.found, true);
  assert.equal(t.dispatch, true);
  assert.equal(t.pullRequest, true);
  assert.deepEqual(t.push.branchesIgnore, ['rust-port-wip/claude-*']);
  assert.equal(t.push.branches, null);
});

test('parseTriggers: push without a key (push:) is a plain push on all branches', () => {
  const t = parseTriggers('"on":\n  push:\n  pull_request:\n  workflow_dispatch:\n');
  assert.deepEqual(t.push, { branches: null, branchesIgnore: [] });
});

test('pushCovers: excluding claude-* does not exclude civ3', () => {
  const t = parseTriggers(GOOD);
  assert.equal(pushCovers(t.push, SAMPLE_CLAUDE_BRANCH), false);
  assert.equal(pushCovers(t.push, WIP_BRANCH), true);
  assert.equal(pushCovers(parseTriggers('"on":\n  push:\n').push, SAMPLE_CLAUDE_BRANCH), true);
  assert.equal(pushCovers(null, WIP_BRANCH), false);
});

test('repository passes the guard (all workflows)', () => {
  assert.deepEqual(findViolations(readWorkflows(WORKFLOWS_DIR)), []);
});

test('repository: every workflow has workflow_dispatch and no push covering claude-*', () => {
  for (const [file, text] of readWorkflows(WORKFLOWS_DIR)) {
    const t = parseTriggers(text);
    assert.equal(t.dispatch, true, `${file}: no workflow_dispatch`);
    assert.equal(pushCovers(t.push, SAMPLE_CLAUDE_BRANCH), false, `${file}: push obejmuje claude-*`);
  }
});

test('mutation: new workflow with a push and no claude-* exclusion fails', () => {
  const bad = GOOD.replace('    branches-ignore:\n      - "rust-port-wip/claude-*"\n', '');
  const v = findViolations(withWorkflows({ 'nowy.yml': bad }));
  assert.ok(v.some((m) => m.startsWith('nowy.yml') && m.includes('covers branch')), v.join('\n'));
});

test('mutation: workflow without workflow_dispatch fails', () => {
  const bad = GOOD.replace('  workflow_dispatch:\n', '');
  const v = findViolations(withWorkflows({ 'nowy.yml': bad }));
  assert.ok(v.some((m) => m.startsWith('nowy.yml') && m.includes('workflow_dispatch')), v.join('\n'));
});

test('mutation: push with a branch list covering claude-* fails', () => {
  const bad = GOOD
    .replace('    branches-ignore:\n      - "rust-port-wip/claude-*"\n', '    branches:\n      - "rust-port-wip/claude-*"\n      - "rust-port-wip/civ3-claude-20261220"\n');
  const v = findViolations(withWorkflows({ 'nowy.yml': bad }));
  assert.ok(v.some((m) => m.startsWith('nowy.yml') && m.includes('covers branch')), v.join('\n'));
});

test('mutation: push without civ3 (no branch filter) fails when civ3 is not excluded', () => {
  const bad = GOOD.replace('    branches-ignore:\n      - "rust-port-wip/claude-*"\n', '    branches-ignore:\n      - "rust-port-wip/claude-*"\n      - "rust-port-wip/civ3-claude-20261220"\n');
  const v = findViolations(withWorkflows({ 'nowy.yml': bad }));
  assert.ok(v.some((m) => m.startsWith('nowy.yml') && m.includes('does not cover')), v.join('\n'));
});

test('mutation: removing the exclusion from an existing workflow fails', () => {
  const m = readWorkflows(WORKFLOWS_DIR);
  const text = m.get('msrv.yml');
  const bad = text.replace(/    branches-ignore:\n      - "rust-port-wip\/claude-\*"\n/, '');
  assert.notEqual(bad, text);
  const v = findViolations(withWorkflows({ 'msrv.yml': bad }));
  assert.ok(v.some((x) => x.startsWith('msrv.yml') && x.includes('covers branch')), v.join('\n'));
});

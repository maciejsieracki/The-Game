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

test('globToRegExp: gwiazdka nie przechodzi przez /, dwie gwiazdki przechodzą', () => {
  assert.ok(globToRegExp('rust-port-wip/claude-*').test('rust-port-wip/claude-d5-x'));
  assert.ok(!globToRegExp('rust-port-wip/claude-*').test('rust-port-wip/claude-d5/x'));
  assert.ok(globToRegExp('autobot/**').test('autobot/a/b'));
  assert.ok(!globToRegExp('rust-port-wip/claude-*').test(WIP_BRANCH));
});

test('parseTriggers: czyta on, push, branches-ignore i workflow_dispatch', () => {
  const t = parseTriggers(GOOD);
  assert.equal(t.found, true);
  assert.equal(t.dispatch, true);
  assert.equal(t.pullRequest, true);
  assert.deepEqual(t.push.branchesIgnore, ['rust-port-wip/claude-*']);
  assert.equal(t.push.branches, null);
});

test('parseTriggers: push bez klucza (push:) to zwykły push na wszystkie gałęzie', () => {
  const t = parseTriggers('"on":\n  push:\n  pull_request:\n  workflow_dispatch:\n');
  assert.deepEqual(t.push, { branches: null, branchesIgnore: [] });
});

test('pushCovers: wykluczenie claude-* nie wyłącza civ3', () => {
  const t = parseTriggers(GOOD);
  assert.equal(pushCovers(t.push, SAMPLE_CLAUDE_BRANCH), false);
  assert.equal(pushCovers(t.push, WIP_BRANCH), true);
  assert.equal(pushCovers(parseTriggers('"on":\n  push:\n').push, SAMPLE_CLAUDE_BRANCH), true);
  assert.equal(pushCovers(null, WIP_BRANCH), false);
});

test('repozytorium przechodzi strażnika (wszystkie workflowy)', () => {
  assert.deepEqual(findViolations(readWorkflows(WORKFLOWS_DIR)), []);
});

test('repozytorium: każdy workflow ma workflow_dispatch i nie ma pusha na claude-*', () => {
  for (const [file, text] of readWorkflows(WORKFLOWS_DIR)) {
    const t = parseTriggers(text);
    assert.equal(t.dispatch, true, `${file}: brak workflow_dispatch`);
    assert.equal(pushCovers(t.push, SAMPLE_CLAUDE_BRANCH), false, `${file}: push obejmuje claude-*`);
  }
});

test('mutacja: nowy workflow z pushem bez wykluczenia claude-* czerwieni', () => {
  const bad = GOOD.replace('    branches-ignore:\n      - "rust-port-wip/claude-*"\n', '');
  const v = findViolations(withWorkflows({ 'nowy.yml': bad }));
  assert.ok(v.some((m) => m.startsWith('nowy.yml') && m.includes('obejmuje gałąź')), v.join('\n'));
});

test('mutacja: workflow bez workflow_dispatch czerwieni', () => {
  const bad = GOOD.replace('  workflow_dispatch:\n', '');
  const v = findViolations(withWorkflows({ 'nowy.yml': bad }));
  assert.ok(v.some((m) => m.startsWith('nowy.yml') && m.includes('workflow_dispatch')), v.join('\n'));
});

test('mutacja: push z listą gałęzi obejmującą claude-* czerwieni', () => {
  const bad = GOOD
    .replace('    branches-ignore:\n      - "rust-port-wip/claude-*"\n', '    branches:\n      - "rust-port-wip/claude-*"\n      - "rust-port-wip/civ3-claude-20261220"\n');
  const v = findViolations(withWorkflows({ 'nowy.yml': bad }));
  assert.ok(v.some((m) => m.startsWith('nowy.yml') && m.includes('obejmuje gałąź')), v.join('\n'));
});

test('mutacja: push bez civ3 (bez filtra gałęzi) czerwieni, gdy brak wykluczenia civ3', () => {
  const bad = GOOD.replace('    branches-ignore:\n      - "rust-port-wip/claude-*"\n', '    branches-ignore:\n      - "rust-port-wip/claude-*"\n      - "rust-port-wip/civ3-claude-20261220"\n');
  const v = findViolations(withWorkflows({ 'nowy.yml': bad }));
  assert.ok(v.some((m) => m.startsWith('nowy.yml') && m.includes('nie obejmuje')), v.join('\n'));
});

test('mutacja: usunięcie wykluczenia z istniejącego workflow czerwieni', () => {
  const m = readWorkflows(WORKFLOWS_DIR);
  const text = m.get('msrv.yml');
  const bad = text.replace(/    branches-ignore:\n      - "rust-port-wip\/claude-\*"\n/, '');
  assert.notEqual(bad, text);
  const v = findViolations(withWorkflows({ 'msrv.yml': bad }));
  assert.ok(v.some((x) => x.startsWith('msrv.yml') && x.includes('obejmuje gałąź')), v.join('\n'));
});

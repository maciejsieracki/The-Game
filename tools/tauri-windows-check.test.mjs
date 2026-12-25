// Guard for the Windows cargo check job (.github/workflows/tauri-windows-check.yml).
// Checks that the job compiles the src-tauri test code on Windows (--all-targets) for the
// default feature set and for gpu3d, that the plain steps stay, and that the file read by
// include_str! in the test code is a trigger path of both events.
// Run: node --test tools/tauri-windows-check.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORKFLOW = '.github/workflows/tauri-windows-check.yml';
const TEST_INPUT_JS = 'src-tauri/frontend-v2/public/map3d/input.js';

// Commands the job must run in the src-tauri directory (exact text of the `run:` line).
export const REQUIRED_RUNS = [
  'cargo check --locked',
  'cargo check --locked --features gpu3d',
  'cargo check --locked --all-targets',
  'cargo check --locked --all-targets --features gpu3d',
];

// Returns the steps as { dir, run } for every single-line `run:`.
export function stepRuns(text) {
  const out = [];
  for (const block of text.split(/\n(?=\s+- name:)/)) {
    const run = /^\s+run:\s*(.+?)\s*$/m.exec(block);
    if (!run) continue;
    const dir = /^\s+working-directory:\s*(\S+)\s*$/m.exec(block);
    out.push({ dir: dir ? dir[1] : '.', run: run[1] });
  }
  return out;
}

// Returns the `paths:` entries of the `pull_request:` and `push:` sections separately.
export function triggerPaths(text) {
  const sections = {};
  for (const name of ['pull_request', 'push']) {
    const start = text.indexOf(`\n  ${name}:`);
    assert.ok(start >= 0, `${name} section missing`);
    const rest = text.slice(start + 1);
    const end = rest.slice(1).search(/\n  [a-z_]+:/);
    const section = end >= 0 ? rest.slice(0, end + 1) : rest;
    sections[name] = [...section.matchAll(/^\s+- "([^"]+)"/gm)].map((m) => m[1]);
  }
  return sections;
}

// Returns the list of problems; an empty list means the guard is green.
export function findProblems(text) {
  const problems = [];
  const steps = stepRuns(text);
  for (const run of REQUIRED_RUNS) {
    if (!steps.some((s) => s.run === run && s.dir === 'src-tauri')) {
      problems.push(`missing step "${run}" in directory src-tauri`);
    }
  }
  const paths = triggerPaths(text);
  for (const name of ['pull_request', 'push']) {
    if (!paths[name].includes(TEST_INPUT_JS)) {
      problems.push(`${TEST_INPUT_JS} is not in paths of ${name}`);
    }
  }
  return problems;
}

const realText = readFileSync(path.join(REPO_ROOT, WORKFLOW), 'utf8');

test('workflow: default and gpu3d steps compile test code (--all-targets) next to the plain steps', () => {
  assert.deepEqual(findProblems(realText), []);
});

test('workflow: include_str! file of the src-tauri test code is a trigger path of both events', () => {
  const paths = triggerPaths(realText);
  assert.ok(paths.pull_request.includes(TEST_INPUT_JS));
  assert.ok(paths.push.includes(TEST_INPUT_JS));
});

test('mutation: removing --all-targets from the default step is reported (red)', () => {
  const mutated = realText
    .split('\n')
    .map((line) => (line.trim() === 'run: cargo check --locked --all-targets' ? line.replace(' --all-targets', '') : line))
    .join('\n');
  assert.ok(findProblems(mutated).some((p) => p.includes('"cargo check --locked --all-targets"')), findProblems(mutated).join(' | '));
});

test('mutation: removing --all-targets from the gpu3d step is reported (red)', () => {
  const mutated = realText
    .split('\n')
    .map((line) => (line.trim() === 'run: cargo check --locked --all-targets --features gpu3d' ? line.replace(' --all-targets', '') : line))
    .join('\n');
  assert.ok(findProblems(mutated).some((p) => p.includes('"cargo check --locked --all-targets --features gpu3d"')), findProblems(mutated).join(' | '));
});

test('mutation: dropping the input.js trigger path from the push list is reported (red)', () => {
  const mutated = realText
    .split('\n')
    .filter((line) => !(line.trim() === `- "${TEST_INPUT_JS}"` && line.startsWith('      - ')))
    .join('\n');
  assert.ok(findProblems(mutated).some((p) => p.includes('is not in paths')), findProblems(mutated).join(' | '));
});

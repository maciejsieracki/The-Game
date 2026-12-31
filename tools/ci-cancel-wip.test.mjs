// Guard of cancel-in-progress on the branch rust-port-wip/civ3-claude-20261220.
// R-CLAUDE-D5-CI-CANCEL-WIP-20261231.
// On that branch a run in progress finishes; a newer push must not cancel it. On every other
// branch the flag stays as it was: true in the workflows that had true, and the event rule in
// code-language.yml. Each cancel-in-progress line must be the one of this list, not a literal
// true or false that would silently change the rule.
// Limit of the GitHub queue (K4, R-CLAUDE-D5-CI-ANULOWANIA-20261231): a concurrency group keeps at most one
// pending run, and a newly pending run cancels the previous pending one (no job starts). With a group per
// ref, pushes that arrived while another run was in progress were cancelled before any job ran. On the
// branch the group therefore also contains github.sha, so every push gets its own group and its own full run.
// This applies to every workflow with the branch rule (13 files). The description is next to the concurrency
// block of .github/workflows/tauri-gpu3d.yml.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readWorkflows } from './ci-persist-credentials.mjs';

export const WIP_REF = 'refs/heads/rust-port-wip/civ3-claude-20261220';
export const WIP_EXPR = `\${{ github.ref != '${WIP_REF}' }}`;

// Workflows whose cancel-in-progress is not the branch rule, with the reason.
export const CANCEL_EXCEPTIONS = [
  {
    file: 'code-language.yml',
    expr: "${{ github.event_name == 'pull_request' }}",
    reason: 'cancels only pull_request runs; a push to the branch has a run_id group and is never cancelled',
  },
];

const CANCEL_LINE = /^\s*cancel-in-progress:\s*(.*?)\s*$/gm;

// [{file, value}] for every cancel-in-progress line of every workflow.
export function cancelLines(workflows) {
  const found = [];
  for (const [file, text] of workflows) {
    for (const m of text.matchAll(CANCEL_LINE)) found.push({ file, value: m[1] });
  }
  return found;
}

// Violations as text: a line that is neither the branch rule nor a listed exception.
export function findCancelViolations(workflows) {
  const violations = [];
  for (const { file, value } of cancelLines(workflows)) {
    const exception = CANCEL_EXCEPTIONS.find((e) => e.file === file);
    if (value === WIP_EXPR) continue;
    if (exception && value === exception.expr) continue;
    violations.push(`${file}: cancel-in-progress is "${value}", expected the branch rule`);
  }
  return violations;
}

// The group of every branch-rule workflow must key the branch by github.sha (K2). Per-ref groups let GitHub
// cancel a pending run when a newer one joins, so a push was dropped with no job started.
export const GROUP_SHA_PART = `github.ref == '${WIP_REF}' && github.sha || github.ref }}`;
const GROUP_LINE = /^\s*group:\s*(.*?)\s*$/m;

// Violations as text: a workflow that has the branch rule but whose group line lacks the github.sha part.
export function findGroupViolations(workflows) {
  const violations = [];
  for (const [file, text] of workflows) {
    if (!text.includes(WIP_EXPR)) continue;
    const m = text.match(GROUP_LINE);
    if (!m || !m[1].includes(GROUP_SHA_PART)) {
      violations.push(`${file}: concurrency group is not keyed by github.sha on the branch`);
    }
  }
  return violations;
}

function withFile(workflows, file, edit) {
  const copy = new Map(workflows);
  const before = copy.get(file);
  assert.ok(before !== undefined, `no workflow ${file}`);
  const after = edit(before);
  assert.notEqual(after, before, `the edit did not change ${file}`);
  copy.set(file, after);
  return copy;
}

test('the repository workflows follow the branch rule', () => {
  const workflows = readWorkflows();
  const lines = cancelLines(workflows);
  assert.ok(lines.length >= 14, `found ${lines.length} cancel-in-progress lines`);
  const branchRule = lines.filter((l) => l.value === WIP_EXPR);
  assert.ok(branchRule.length >= 13, `found ${branchRule.length} branch-rule lines`);
  assert.deepEqual(findCancelViolations(workflows), []);
});

test('every exception has a file, an expression and a reason', () => {
  for (const e of CANCEL_EXCEPTIONS) {
    assert.ok(e.file && e.expr, JSON.stringify(e));
    assert.ok(e.reason && e.reason.trim().length > 0, `no reason for ${e.file}`);
  }
});

test('mutation: a literal true in a workflow is red', () => {
  const workflows = readWorkflows();
  const mutated = withFile(workflows, 'tools-testy.yml', (text) =>
    text.replace(`cancel-in-progress: ${WIP_EXPR}`, 'cancel-in-progress: true'));
  const violations = findCancelViolations(mutated);
  assert.equal(violations.length, 1, violations.join('\n'));
  assert.match(violations[0], /^tools-testy\.yml: cancel-in-progress is "true"/);
});

test('mutation: the rule with another ref is red', () => {
  const workflows = readWorkflows();
  const mutated = withFile(workflows, 'msrv.yml', (text) =>
    text.replace(`cancel-in-progress: ${WIP_EXPR}`, "cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}"));
  const violations = findCancelViolations(mutated);
  assert.equal(violations.length, 1, violations.join('\n'));
  assert.match(violations[0], /^msrv\.yml: cancel-in-progress is/);
});

test('mutation: the exception of code-language.yml with a literal is red', () => {
  const workflows = readWorkflows();
  const mutated = withFile(workflows, 'code-language.yml', (text) =>
    text.replace("cancel-in-progress: ${{ github.event_name == 'pull_request' }}", 'cancel-in-progress: true'));
  const violations = findCancelViolations(mutated);
  assert.equal(violations.length, 1, violations.join('\n'));
  assert.match(violations[0], /^code-language\.yml: cancel-in-progress is "true"/);
});

test('the branch-rule workflows key the group by github.sha', () => {
  const workflows = readWorkflows();
  const keyed = [...workflows].filter(([, text]) => text.includes(GROUP_SHA_PART));
  assert.ok(keyed.length >= 13, `found ${keyed.length} keyed groups`);
  assert.deepEqual(findGroupViolations(workflows), []);
});

test('mutation: a per-ref group on the branch is red', () => {
  const workflows = readWorkflows();
  const mutated = withFile(workflows, 'tools-testy.yml', (text) =>
    text.replace(GROUP_SHA_PART, "}}").replace("github.ref == 'refs/heads/rust-port-wip/civ3-claude-20261220' && github.sha || github.ref", 'github.ref'));
  const violations = findGroupViolations(mutated);
  assert.equal(violations.length, 1, violations.join('\n'));
  assert.match(violations[0], /^tools-testy\.yml: concurrency group/);
});

test('mutation: a per-ref group in tauri-gpu3d with the suffix is red', () => {
  const workflows = readWorkflows();
  const mutated = withFile(workflows, 'tauri-gpu3d.yml', (text) =>
    text.replace(`github.ref == '${WIP_REF}' && github.sha || github.ref }}-`, 'github.ref }}-'));
  const violations = findGroupViolations(mutated);
  assert.equal(violations.length, 1, violations.join('\n'));
  assert.match(violations[0], /^tauri-gpu3d\.yml: concurrency group/);
});

// Tests of the persist-credentials guard (tools/ci-persist-credentials.mjs).
// R-CLAUDE-D5-CI-PERSIST-CREDENTIALS-20261231.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TOKEN_EXCEPTIONS,
  findViolations,
  isCheckoutStep,
  parseWorkflow,
  readWorkflows,
} from './ci-persist-credentials.mjs';

const CHECKOUT_LINE = '      - uses: actions/checkout@fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09 # v5\n';
const PERSIST_LINE = '          persist-credentials: false\n';

// A copy of the repository workflows with one file's text replaced.
function withFile(workflows, file, edit) {
  const copy = new Map(workflows);
  const before = copy.get(file);
  assert.ok(before !== undefined, `no workflow ${file}`);
  const after = edit(before);
  assert.notEqual(after, before, `the edit did not change ${file}`);
  copy.set(file, after);
  return copy;
}

// The job that a step appended at the end of a workflow text belongs to.
const lastJobId = (text) => parseWorkflow(text).at(-1).id;

test('the repository workflows pass the guard', () => {
  const workflows = readWorkflows();
  assert.ok(workflows.size >= 10, `found ${workflows.size} workflow files`);
  const checkouts = [...workflows.values()]
    .flatMap((text) => parseWorkflow(text))
    .flatMap((job) => job.steps)
    .filter(isCheckoutStep);
  assert.ok(checkouts.length >= 20, `found ${checkouts.length} checkout steps`);
  assert.deepEqual(findViolations(workflows), []);
});

test('every exception has a file, a job and a reason', () => {
  assert.ok(TOKEN_EXCEPTIONS.length > 0);
  for (const e of TOKEN_EXCEPTIONS) {
    assert.ok(e.file && e.job, JSON.stringify(e));
    assert.ok(e.reason && e.reason.trim().length > 0, `no reason for ${e.file}#${e.job}`);
  }
});

test('mutation: a checkout without persist-credentials is red', () => {
  const workflows = readWorkflows();
  const mutated = withFile(workflows, 'tools-testy.yml', (text) => text.replace(PERSIST_LINE, ''));
  const violations = findViolations(mutated);
  assert.equal(violations.length, 1, violations.join('\n'));
  assert.match(violations[0], /^tools-testy\.yml#tools-testy: actions\/checkout without persist-credentials/);
});

test('mutation: a new job with a checkout outside the exceptions is red', () => {
  const workflows = readWorkflows();
  const mutated = withFile(workflows, 'tools-testy.yml', (text) =>
    `${text}\n  extra-job:\n    runs-on: ubuntu-latest\n    steps:\n${CHECKOUT_LINE}`);
  const violations = findViolations(mutated);
  assert.ok(violations.some((v) => v.startsWith('tools-testy.yml#extra-job: actions/checkout without')), violations.join('\n'));
});

test('mutation: persist-credentials: false in a job that fetches origin is red', () => {
  const workflows = readWorkflows();
  const mutated = withFile(workflows, 'frontend-v2.yml', (text) =>
    text.replace(CHECKOUT_LINE, `${CHECKOUT_LINE}        with:\n${PERSIST_LINE}`));
  const violations = findViolations(mutated);
  assert.ok(violations.some((v) => v.startsWith('frontend-v2.yml#frontend-v2: persist-credentials: false, but the job needs the token')), violations.join('\n'));
});

test('mutation: a new git fetch in a job without the token is red', () => {
  const workflows = readWorkflows();
  const mutated = withFile(workflows, 'tools-testy.yml', (text) =>
    `${text}      - name: Fetch\n        run: git fetch --depth=1 origin main\n`);
  const violations = findViolations(mutated);
  const prefix = `tools-testy.yml#${lastJobId(mutated.get('tools-testy.yml'))}: runs git against origin but is not listed`;
  assert.ok(violations.some((v) => v.startsWith(prefix)), violations.join('\n'));
});

test('mutation: every network git form in a job without the token is red', () => {
  const forms = [
    'git fetch --depth=1 origin main',
    'git -c protocol.version=2 fetch origin main',
    'git -C "$GITHUB_WORKSPACE" -c core.quotepath=off fetch origin main',
    'git --git-dir=.git fetch origin main',
    'git ls-remote origin main',
    'git submodule update --init',
    'git remote update',
    'git lfs pull',
    'git lfs fetch origin main',
  ];
  for (const form of forms) {
    const workflows = readWorkflows();
    const mutated = withFile(workflows, 'tools-testy.yml', (text) =>
      `${text}      - name: Network\n        run: ${form}\n`);
    const violations = findViolations(mutated);
    const prefix = `tools-testy.yml#${lastJobId(mutated.get('tools-testy.yml'))}: runs git against origin but is not listed`;
    assert.ok(violations.some((v) => v.startsWith(prefix)), `${form}\n${violations.join('\n')}`);
  }
});

test('local git commands are not network steps', () => {
  const forms = [
    'git -C "$GITHUB_WORKSPACE" archive abc gra/src | tar -x',
    'git show HEAD:file',
    'git status --porcelain',
    'git config --global core.autocrlf false',
  ];
  for (const form of forms) {
    const mutated = withFile(readWorkflows(), 'tools-testy.yml', (text) =>
      `${text}      - name: Local\n        run: ${form}\n`);
    assert.deepEqual(findViolations(mutated), [], form);
  }
});

test('a git command in a comment is not a network step', () => {
  const workflows = readWorkflows();
  const mutated = withFile(workflows, 'tools-testy.yml', (text) =>
    `${text}      # git fetch --depth=1 origin main\n`);
  assert.deepEqual(findViolations(mutated), []);
});

test('mutation: an exception whose fetch step is gone is red', () => {
  const workflows = readWorkflows();
  const mutated = withFile(workflows, 'frontend-v2.yml', (text) =>
    text.replace('bash .github/scripts/web-pins.sh fetch frontend-v2', 'echo no-fetch'));
  const violations = findViolations(mutated);
  assert.ok(violations.some((v) => v.startsWith('frontend-v2.yml#frontend-v2: listed in TOKEN_EXCEPTIONS, but no step runs git')), violations.join('\n'));
});

test('parser: the step of a job ends at the next step item', () => {
  const [job] = parseWorkflow([
    'jobs:',
    '  one:',
    '    steps:',
    '      - uses: actions/checkout@v4',
    '        with:',
    '          persist-credentials: false',
    '      - run: echo hi',
    '',
  ].join('\n'));
  assert.equal(job.steps.length, 2);
  assert.equal(isCheckoutStep(job.steps[0]), true);
  assert.equal(isCheckoutStep(job.steps[1]), false);
});

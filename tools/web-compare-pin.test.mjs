// Guard of the web pin of the web_compare job (rust-renderer.yml, job web-compare).
// build-web.sh archives the PIN default (PIN=${PIN:-<sha>}); the job fetches the pins listed for
// web-compare in .github/scripts/web-pins.tsv with --depth=1, before build-web.sh runs. The two
// must name the same commit, and the job must not check out full history again.
// Reads files only: no git, no network, no cargo.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILD_WEB = path.join(ROOT, 'rust-port', 'renderer', 'tools', 'web_compare', 'build-web.sh');
const PIN_LIST = path.join(ROOT, '.github', 'scripts', 'web-pins.tsv');
const WORKFLOW = path.join(ROOT, '.github', 'workflows', 'rust-renderer.yml');
const JOB = 'web-compare';

const read = (file) => readFileSync(file, 'utf8');

// Rows of the pin list: name, full SHA, jobs (comma-separated). Comments and blank lines are skipped.
function pinRows() {
  return read(PIN_LIST)
    .split(/\r?\n/)
    .filter((line) => line !== '' && !line.startsWith('#'))
    .map((line) => line.split('\t'))
    .map(([name, sha, jobs = '']) => ({ name, sha, jobs: jobs.split(',').map((job) => job.trim()) }));
}

// The PIN default of build-web.sh: the short SHA that `git archive` gets.
function builtPin() {
  const match = /^PIN=\$\{PIN:-([0-9a-f]{7,40})\}\s*$/m.exec(read(BUILD_WEB));
  assert.ok(match, 'build-web.sh has no PIN=${PIN:-<hex sha>} default line');
  return match[1];
}

// The text of one job of the workflow, from its key line to the next job key.
function jobText(workflow, job) {
  const lines = workflow.split(/\r?\n/);
  const start = lines.indexOf(`  ${job}:`);
  assert.ok(start >= 0, `job ${job} not found in rust-renderer.yml`);
  let end = lines.findIndex((line, index) => index > start && /^  [A-Za-z][\w-]*:\s*$/.test(line));
  if (end < 0) end = lines.length;
  return lines.slice(start, end).join('\n');
}

// The steps of a job: one string per step, starting at a "      - " line.
function jobSteps(job) {
  return jobText(read(WORKFLOW), job).split(/\r?\n(?=      - )/).slice(1);
}

test('the PIN of build-web.sh is exactly one commit of the pin list, and that commit is listed for web-compare', () => {
  const pin = builtPin();
  const matching = pinRows().filter((row) => row.sha.startsWith(pin));
  assert.equal(matching.length, 1, `rows of web-pins.tsv whose SHA starts with ${pin}: ${matching.length}`);
  assert.ok(matching[0].jobs.includes(JOB), `${matching[0].name} is not listed for ${JOB} in web-pins.tsv`);
});

test('web-compare fetches its pins with web-pins.sh before build-web.sh runs', () => {
  const steps = jobSteps(JOB);
  const fetchAt = steps.findIndex((step) => step.includes(`bash .github/scripts/web-pins.sh fetch ${JOB}`));
  const buildAt = steps.findIndex((step) => step.includes('tools/web_compare/build-web.sh'));
  assert.ok(fetchAt >= 0, `no step runs web-pins.sh fetch ${JOB}`);
  assert.ok(buildAt > fetchAt, `build-web.sh (step ${buildAt}) must run after the pin fetch (step ${fetchAt})`);
});

test('web-compare checks out shallow: no fetch-depth in its checkout, and the pin is not set by an env override', () => {
  const steps = jobSteps(JOB);
  const checkoutAt = steps.findIndex((step) => step.includes('uses: actions/checkout@'));
  assert.ok(checkoutAt >= 0, 'web-compare has no checkout step');
  assert.ok(!/fetch-depth:/.test(steps[checkoutAt]), `checkout step still sets fetch-depth:\n${steps[checkoutAt]}`);
  assert.ok(!/^\s+PIN:/m.test(jobText(read(WORKFLOW), JOB)), 'the job overrides PIN; the listed pin would not be the one built');
});

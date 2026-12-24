// Tests for tools/ci-raport.mjs. No network: API responses are saved in tools/ci-raport-fixtures/.
// Uruchom: node --test tools/ci-raport.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import {
  runsPath,
  jobsPath,
  collectRuns,
  collectJobs,
  secondsBetween,
  median,
  osOf,
  fmtDur,
  summarize,
  renderMarkdown,
  parseArgs,
  buildReport,
} from './ci-raport.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtureDir = path.join(here, 'ci-raport-fixtures');
const fixtureRuns = JSON.parse(readFileSync(path.join(fixtureDir, 'runs.json'), 'utf8'));
const fixtureJobs = JSON.parse(readFileSync(path.join(fixtureDir, 'jobs.json'), 'utf8'));
const jobsByRun = new Map(Object.entries(fixtureJobs).map(([id, jobs]) => [Number(id), jobs]));
const REPO = 'maciejsieracki/The-Game';
const BRANCH = 'rust-port-wip/civ3-claude-20261220';
const NOW = new Date('2026-12-24T12:00:00Z');

// Fake `gh api`: serves runs pages and jobs lists from memory, fails on anything else.
function fakeApi(runs, jobs, total = runs.length) {
  const calls = [];
  const api = (endpoint) => {
    calls.push(endpoint);
    const url = new URL(endpoint, 'https://fixture.invalid/');
    if (url.pathname.endsWith('/actions/runs')) {
      const page = Number(url.searchParams.get('page'));
      const per = Number(url.searchParams.get('per_page'));
      return { total_count: total, workflow_runs: runs.slice((page - 1) * per, page * per) };
    }
    const m = url.pathname.match(/\/actions\/runs\/(\d+)\/jobs$/);
    if (m) return { jobs: jobs.get(Number(m[1])) ?? [] };
    throw new Error(`nieoczekiwany endpoint: ${endpoint}`);
  };
  return { api, calls };
}

function fixtureSummary(now = NOW) {
  return summarize({ runs: fixtureRuns, jobsByRun, repo: REPO, branch: BRANCH, now });
}

test('API paths: branch with a slash is encoded, pages of 100', () => {
  assert.equal(
    runsPath(REPO, BRANCH, 2),
    'repos/maciejsieracki/The-Game/actions/runs?branch=rust-port-wip%2Fciv3-claude-20261220&per_page=100&page=2',
  );
  assert.equal(jobsPath(REPO, 42), 'repos/maciejsieracki/The-Game/actions/runs/42/jobs?per_page=100&page=1');
  assert.equal(jobsPath(REPO, 42, 3), 'repos/maciejsieracki/The-Game/actions/runs/42/jobs?per_page=100&page=3');
});

test('collectJobs follows job pages: a run with 230 jobs keeps all of them', () => {
  const allJobs = Array.from({ length: 230 }, (_, i) => ({ id: i + 1, name: `job ${i + 1}`, conclusion: 'success' }));
  const calls = [];
  const api = (endpoint) => {
    calls.push(endpoint);
    const url = new URL(endpoint, 'https://fixture.invalid/');
    const page = Number(url.searchParams.get('page'));
    const per = Number(url.searchParams.get('per_page'));
    return { total_count: allJobs.length, jobs: allJobs.slice((page - 1) * per, page * per) };
  };
  const byRun = collectJobs(api, { repo: REPO }, [{ id: 7, status: 'completed' }]);
  assert.equal(byRun.get(7).length, 230);
  assert.equal(calls.length, 3, 'three pages: 100 + 100 + 30');
});

test('collectRuns follows pages and returns exactly maxRuns', () => {
  const runs = Array.from({ length: 250 }, (_, i) => ({ id: i + 1, status: 'queued' }));
  const { api, calls } = fakeApi(runs, new Map());
  assert.equal(collectRuns(api, { repo: REPO, branch: BRANCH, maxRuns: 120 }).length, 120);
  assert.equal(calls.length, 2, 'dwie strony: 100 + 20');
  const { api: api2 } = fakeApi(runs, new Map());
  assert.equal(collectRuns(api2, { repo: REPO, branch: BRANCH, maxRuns: 1000 }).length, 250);
});

test('collectRuns stops when a page is empty (no endless loop)', () => {
  const { api } = fakeApi([{ id: 1 }], new Map(), 500);
  assert.equal(collectRuns(api, { repo: REPO, branch: BRANCH, maxRuns: 300 }).length, 1);
});

test('collectJobs does not ask for jobs of runs in progress', () => {
  const { api, calls } = fakeApi([], new Map());
  const runs = [{ id: 1, status: 'completed' }, { id: 2, status: 'in_progress' }];
  const byRun = collectJobs(api, { repo: REPO }, runs);
  assert.deepEqual([...byRun.keys()], [1]);
  assert.equal(calls.length, 1);
});

test('median: odd, even and empty input', () => {
  assert.equal(median([5, 1, 3]), 3);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([]), null);
});

test('time between marks and rejection of incomplete data', () => {
  assert.equal(secondsBetween('2026-12-24T10:00:00Z', '2026-12-24T10:04:39Z'), 279);
  assert.equal(secondsBetween(null, '2026-12-24T10:00:00Z'), null);
  assert.equal(secondsBetween('2026-12-24T10:05:00Z', '2026-12-24T10:00:00Z'), null);
});

test('operating system is read from job labels', () => {
  assert.equal(osOf(['ubuntu-latest']), 'linux');
  assert.equal(osOf(['windows-latest']), 'windows');
  assert.equal(osOf(['macos-14']), 'macos');
  assert.equal(osOf(['self-hosted']), 'inne');
  assert.equal(osOf(undefined), 'inne');
});

test('time format: m:ss, missing data written as words', () => {
  assert.equal(fmtDur(279), '4:39');
  assert.equal(fmtDur(59.6), '1:00');
  assert.equal(fmtDur(null), 'brak danych');
});

test('fixture sample: run counters, run in progress skipped', () => {
  const s = fixtureSummary();
  assert.equal(s.sample.total, 7);
  assert.equal(s.sample.done, 6);
  assert.equal(s.sample.inProgress, 1);
  assert.deepEqual(s.runCounts, { green: 2, red: 2, cancelled: 2, other: 0 });
});

test('run in progress is not a row in the table', () => {
  const s = fixtureSummary();
  assert.ok(s.rows.every((r) => r.last === null || r.last.runId !== 51510160188));
});

test('job median uses finished jobs only; cancelled jobs do not lower it', () => {
  const s = fixtureSummary();
  const bridge = s.rows.find((r) => r.job.startsWith('bridge contract'));
  assert.equal(bridge.runs, 2);
  assert.equal(bridge.red, 1);
  assert.equal(bridge.cancelled, 1);
  assert.equal(bridge.durationMedian, 279);
  assert.equal(bridge.durationMin, 279);
  assert.equal(bridge.durationMax, 279);
  assert.equal(bridge.longestStep.name, 'Bridge contract (node tests/bridge_contract.cjs)');
  assert.equal(bridge.longestStep.median, 194);
});

test('job that is only cancelled: duration and longest step are missing data, not zero', () => {
  const s = fixtureSummary();
  const gpu = s.rows.find((r) => r.workflow.startsWith('Tauri gpu3d'));
  assert.equal(gpu.durationMedian, null);
  assert.equal(gpu.longestStep, null);
  const md = renderMarkdown(s);
  assert.match(md, /gpu3d tests on lavapipe.*brak danych \| brak danych \| brak danych/);
});

test('red runs from the last 7 days are in the report, with the step name', () => {
  const s = fixtureSummary();
  assert.equal(s.redRuns.length, 2);
  const bridgeRed = s.redRuns.find((r) => r.runId === 51510160030);
  assert.deepEqual(bridgeRed.failed, [
    { job: 'bridge contract (handler list, engine test, Tauri shell probe)', steps: ['Bridge contract (node tests/bridge_contract.cjs)'] },
  ]);
});

test('red runs older than 7 days are skipped', () => {
  const s = fixtureSummary(new Date('2027-02-01T00:00:00Z'));
  assert.equal(s.redRuns.length, 0);
  assert.match(renderMarkdown(s), /Czerwone przebiegi w próbie z ostatnich 7 dni: brak/);
});

test('minute cost is marked as an estimate and sums per-workflow medians', () => {
  const s = fixtureSummary();
  assert.equal(s.cost.estimateOnly, true);
  // 279 (bridge) + 57 (cargo guard) + 127 (code language) + 428 (rust lint: 91+228+67+42)
  assert.equal(s.cost.perOs.linux, 891);
  assert.equal(s.cost.perOs.windows, 0);
  assert.match(renderMarkdown(s), /SZACUNEK/);
});

// Synthetic run for cost tests: one workflow that exists only in these tests.
function ghostRun(id, event, conclusion = 'success') {
  return { id, name: 'Ghost workflow', status: 'completed', conclusion, event, run_number: 1, head_sha: 'abcdef1234', created_at: '2026-12-24T10:00:00Z' };
}

function ghostJobs(seconds) {
  const start = Date.parse('2026-12-24T10:00:00Z');
  return [{ name: 'ghost job', conclusion: 'success', started_at: '2026-12-24T10:00:00Z', completed_at: new Date(start + seconds * 1000).toISOString(), labels: ['ubuntu-latest'], steps: [] }];
}

test('minute cost ignores a manual (workflow_dispatch) run', () => {
  const jobs = new Map([...jobsByRun, [900001, ghostJobs(600)]]);
  const s = summarize({ runs: [...fixtureRuns, ghostRun(900001, 'workflow_dispatch')], jobsByRun: jobs, repo: REPO, branch: BRANCH, now: NOW });
  assert.equal(s.cost.byWorkflow.find((w) => w.workflow === 'Ghost workflow'), undefined);
  assert.equal(s.cost.perOs.linux, 891);
});

test('minute cost counts the same run when it is a push (control for the test above)', () => {
  const jobs = new Map([...jobsByRun, [900001, ghostJobs(600)]]);
  const s = summarize({ runs: [...fixtureRuns, ghostRun(900001, 'push')], jobsByRun: jobs, repo: REPO, branch: BRANCH, now: NOW });
  assert.equal(s.cost.byWorkflow.find((w) => w.workflow === 'Ghost workflow').perOs.linux, 600);
  assert.equal(s.cost.perOs.linux, 891 + 600);
});

test('minute cost: a red run without job data is not a sample (no data, not zero)', () => {
  const s = summarize({ runs: [...fixtureRuns, ghostRun(900002, 'push', 'failure')], jobsByRun, repo: REPO, branch: BRANCH, now: NOW });
  assert.equal(s.cost.byWorkflow.find((w) => w.workflow === 'Ghost workflow'), undefined);
  assert.equal(s.cost.perOs.linux, 891);
});

test('empty sample: missing data written as words, no table of zeros', () => {
  const s = summarize({ runs: [], jobsByRun: new Map(), repo: REPO, branch: BRANCH, now: NOW });
  const md = renderMarkdown(s);
  assert.match(md, /Brak danych: API nie zwróciło żadnego przebiegu/);
  assert.doesNotMatch(md, /\| Workflow \|/);
});

test('runs still in progress: no job data is shown, not zero', () => {
  const runs = [{ id: 9, name: 'X', status: 'in_progress', conclusion: null, run_number: 1, head_sha: 'abcdef1234', created_at: '2026-12-24T10:00:00Z' }];
  const md = renderMarkdown(summarize({ runs, jobsByRun: new Map(), repo: REPO, branch: BRANCH, now: NOW }));
  assert.match(md, /W toku, pominięte: 1/);
  assert.match(md, /Brak danych o jobach/);
});

test('a | character in a name is escaped in the table', () => {
  const runs = [{ id: 5, name: 'A|B', status: 'completed', conclusion: 'success', run_number: 1, head_sha: 'abcdef1234', created_at: '2026-12-24T10:00:00Z' }];
  const jobs = new Map([[5, [{ name: 'j', conclusion: 'success', started_at: '2026-12-24T10:00:00Z', completed_at: '2026-12-24T10:01:00Z', labels: ['ubuntu-latest'], steps: [] }]]]);
  const md = renderMarkdown(summarize({ runs, jobsByRun: jobs, repo: REPO, branch: BRANCH, now: NOW }));
  assert.match(md, /\| A\\\|B \| j \|/);
});

test('parseArgs: branch required, --runs positive, unknown option rejected', () => {
  assert.throws(() => parseArgs([]), /podaj nazwę gałęzi/);
  assert.throws(() => parseArgs(['x', '--runs', '0']), /--runs/);
  assert.throws(() => parseArgs(['x', '--zle']), /nieznana opcja/);
  const o = parseArgs(['x', '--runs', '50', '--json']);
  assert.equal(o.branch, 'x');
  assert.equal(o.runs, 50);
  assert.equal(o.json, true);
});

test('buildReport assembles the sample from a fake API (no network)', () => {
  const { api } = fakeApi(fixtureRuns, jobsByRun);
  const s = buildReport({ repo: REPO, branch: BRANCH, runs: 100 }, api, NOW);
  assert.equal(s.sample.total, 7);
  assert.equal(s.rows.length, fixtureSummary().rows.length);
});

// Testy raportu CI (tools/ci-raport.mjs). Bez sieci: odpowiedzi API są zapisane w tools/ci-raport-fixtures/.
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

test('ścieżki API: gałąź z ukośnikiem jest zakodowana, paginacja po 100', () => {
  assert.equal(
    runsPath(REPO, BRANCH, 2),
    'repos/maciejsieracki/The-Game/actions/runs?branch=rust-port-wip%2Fciv3-claude-20261220&per_page=100&page=2',
  );
  assert.equal(jobsPath(REPO, 42), 'repos/maciejsieracki/The-Game/actions/runs/42/jobs?per_page=100');
});

test('collectRuns idzie po stronach i zwraca dokładnie maxRuns', () => {
  const runs = Array.from({ length: 250 }, (_, i) => ({ id: i + 1, status: 'queued' }));
  const { api, calls } = fakeApi(runs, new Map());
  assert.equal(collectRuns(api, { repo: REPO, branch: BRANCH, maxRuns: 120 }).length, 120);
  assert.equal(calls.length, 2, 'dwie strony: 100 + 20');
  const { api: api2 } = fakeApi(runs, new Map());
  assert.equal(collectRuns(api2, { repo: REPO, branch: BRANCH, maxRuns: 1000 }).length, 250);
});

test('collectRuns kończy się, gdy strona jest pusta (nie pętli w nieskończoność)', () => {
  const { api } = fakeApi([{ id: 1 }], new Map(), 500);
  assert.equal(collectRuns(api, { repo: REPO, branch: BRANCH, maxRuns: 300 }).length, 1);
});

test('collectJobs nie pyta o joby przebiegów w toku', () => {
  const { api, calls } = fakeApi([], new Map());
  const runs = [{ id: 1, status: 'completed' }, { id: 2, status: 'in_progress' }];
  const byRun = collectJobs(api, { repo: REPO }, runs);
  assert.deepEqual([...byRun.keys()], [1]);
  assert.equal(calls.length, 1);
});

test('mediana: nieparzysta, parzysta, pusta', () => {
  assert.equal(median([5, 1, 3]), 3);
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(median([]), null);
});

test('czas między znacznikami i odrzucenie niepełnych danych', () => {
  assert.equal(secondsBetween('2026-12-24T10:00:00Z', '2026-12-24T10:04:39Z'), 279);
  assert.equal(secondsBetween(null, '2026-12-24T10:00:00Z'), null);
  assert.equal(secondsBetween('2026-12-24T10:05:00Z', '2026-12-24T10:00:00Z'), null);
});

test('system operacyjny z etykiet joba', () => {
  assert.equal(osOf(['ubuntu-latest']), 'linux');
  assert.equal(osOf(['windows-latest']), 'windows');
  assert.equal(osOf(['macos-14']), 'macos');
  assert.equal(osOf(['self-hosted']), 'inne');
  assert.equal(osOf(undefined), 'inne');
});

test('format czasu: m:ss, brak danych słowami', () => {
  assert.equal(fmtDur(279), '4:39');
  assert.equal(fmtDur(59.6), '1:00');
  assert.equal(fmtDur(null), 'brak danych');
});

test('próbka z fixtures: liczniki przebiegów, w toku pominięty', () => {
  const s = fixtureSummary();
  assert.equal(s.sample.total, 7);
  assert.equal(s.sample.done, 6);
  assert.equal(s.sample.inProgress, 1);
  assert.deepEqual(s.runCounts, { green: 2, red: 2, cancelled: 2, other: 0 });
});

test('przebieg w toku nie wchodzi do wierszy tabeli', () => {
  const s = fixtureSummary();
  assert.ok(s.rows.every((r) => r.last === null || r.last.runId !== 51510160188));
});

test('mediana joba bierze tylko joby zakończone; anulowane nie zaniżają czasu', () => {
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

test('job tylko anulowany: czas i najdłuższy krok to brak danych, nie zero', () => {
  const s = fixtureSummary();
  const gpu = s.rows.find((r) => r.workflow.startsWith('Tauri gpu3d'));
  assert.equal(gpu.durationMedian, null);
  assert.equal(gpu.longestStep, null);
  const md = renderMarkdown(s);
  assert.match(md, /gpu3d tests on lavapipe.*brak danych \| brak danych \| brak danych/);
});

test('czerwone przebiegi z ostatnich 7 dni są w raporcie, z nazwą kroku', () => {
  const s = fixtureSummary();
  assert.equal(s.redRuns.length, 2);
  const bridgeRed = s.redRuns.find((r) => r.runId === 51510160030);
  assert.deepEqual(bridgeRed.failed, [
    { job: 'bridge contract (handler list, engine test, Tauri shell probe)', steps: ['Bridge contract (node tests/bridge_contract.cjs)'] },
  ]);
});

test('czerwone sprzed 7 dni są pomijane', () => {
  const s = fixtureSummary(new Date('2027-02-01T00:00:00Z'));
  assert.equal(s.redRuns.length, 0);
  assert.match(renderMarkdown(s), /Czerwone przebiegi w próbie z ostatnich 7 dni: brak/);
});

test('koszt minut jest oznaczony jako szacunek i sumuje mediany per workflow', () => {
  const s = fixtureSummary();
  assert.equal(s.cost.estimateOnly, true);
  // 279 (bridge) + 57 (cargo guard) + 127 (code language) + 428 (rust lint: 91+228+67+42)
  assert.equal(s.cost.perOs.linux, 891);
  assert.equal(s.cost.perOs.windows, 0);
  assert.match(renderMarkdown(s), /SZACUNEK/);
});

test('pusta próbka: brak danych słowami, nie tabela z zerami', () => {
  const s = summarize({ runs: [], jobsByRun: new Map(), repo: REPO, branch: BRANCH, now: NOW });
  const md = renderMarkdown(s);
  assert.match(md, /Brak danych: API nie zwróciło żadnego przebiegu/);
  assert.doesNotMatch(md, /\| Workflow \|/);
});

test('same przebiegi w toku: brak danych o jobach, nie zero', () => {
  const runs = [{ id: 9, name: 'X', status: 'in_progress', conclusion: null, run_number: 1, head_sha: 'abcdef1234', created_at: '2026-12-24T10:00:00Z' }];
  const md = renderMarkdown(summarize({ runs, jobsByRun: new Map(), repo: REPO, branch: BRANCH, now: NOW }));
  assert.match(md, /W toku, pominięte: 1/);
  assert.match(md, /Brak danych o jobach/);
});

test('w tabeli znak | w nazwie jest escapowany', () => {
  const runs = [{ id: 5, name: 'A|B', status: 'completed', conclusion: 'success', run_number: 1, head_sha: 'abcdef1234', created_at: '2026-12-24T10:00:00Z' }];
  const jobs = new Map([[5, [{ name: 'j', conclusion: 'success', started_at: '2026-12-24T10:00:00Z', completed_at: '2026-12-24T10:01:00Z', labels: ['ubuntu-latest'], steps: [] }]]]);
  const md = renderMarkdown(summarize({ runs, jobsByRun: jobs, repo: REPO, branch: BRANCH, now: NOW }));
  assert.match(md, /\| A\\\|B \| j \|/);
});

test('parseArgs: gałąź wymagana, --runs dodatnie, nieznana opcja odrzucona', () => {
  assert.throws(() => parseArgs([]), /podaj nazwę gałęzi/);
  assert.throws(() => parseArgs(['x', '--runs', '0']), /--runs/);
  assert.throws(() => parseArgs(['x', '--zle']), /nieznana opcja/);
  const o = parseArgs(['x', '--runs', '50', '--json']);
  assert.equal(o.branch, 'x');
  assert.equal(o.runs, 50);
  assert.equal(o.json, true);
});

test('buildReport składa próbę z fake API (bez sieci)', () => {
  const { api } = fakeApi(fixtureRuns, jobsByRun);
  const s = buildReport({ repo: REPO, branch: BRANCH, runs: 100 }, api, NOW);
  assert.equal(s.sample.total, 7);
  assert.equal(s.rows.length, fixtureSummary().rows.length);
});

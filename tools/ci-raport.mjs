#!/usr/bin/env node
// CI status report for one branch (temat R-CLAUDE-D5-RAPORT-CI-ZBIORCZY-20261224).
//
// Reads the latest GitHub Actions runs of a branch through `gh api` (REST, read-only)
// and prints a Markdown table: workflow, job, run counts (green / red / cancelled),
// median and spread of the job duration, the longest step, and the last run.
// It also lists red runs from the last 7 days and an estimate of machine minutes.
// It never reruns, comments or writes anything to GitHub.
//
// Usage:  node tools/ci-raport.mjs <branch> [--repo owner/name] [--runs N] [--json]
// Tests:  node --test tools/ci-raport.test.mjs   (no network, saved API responses)
//
// Counting rules:
//  - Job duration comes only from jobs that ended in success or failure. Cancelled
//    jobs are partial and are not used for medians.
//  - Runs still in progress are skipped and counted separately.
//  - Missing data is written as words ("brak danych"), never as zero.
//  - Machine minutes are an ESTIMATE: the median cost of one full run of each workflow,
//    summed over workflows. It is not a measurement of one push.
//  - Only runs triggered by `push` (event === 'push') count for machine minutes.
//    Manual (workflow_dispatch) and pull_request runs do not. A run without job data
//    is not a sample: it is left out, not counted as zero.

import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const DEFAULT_REPO = 'maciejsieracki/The-Game';
const PER_PAGE = 100;
const DAY_MS = 24 * 60 * 60 * 1000;
const RED_CONCLUSIONS = new Set(['failure', 'timed_out']);
const TIMED_CONCLUSIONS = new Set(['success', 'failure', 'timed_out']);
const FULL_RUN_CONCLUSIONS = new Set(['success', 'failure', 'timed_out']);

// Calls `gh api` in read-only mode (-X GET) and returns the parsed JSON.
export function ghApi(endpoint) {
  const r = spawnSync('gh', ['api', '-X', 'GET', endpoint], {
    encoding: 'utf8',
    maxBuffer: 512 * 1024 * 1024,
  });
  if (r.error) throw new Error(`gh nie działa: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`gh api ${endpoint} zakończył się kodem ${r.status}: ${r.stderr.trim()}`);
  return JSON.parse(r.stdout);
}

export function runsPath(repo, branch, page) {
  return `repos/${repo}/actions/runs?branch=${encodeURIComponent(branch)}&per_page=${PER_PAGE}&page=${page}`;
}

export function jobsPath(repo, runId, page = 1) {
  return `repos/${repo}/actions/runs/${runId}/jobs?per_page=${PER_PAGE}&page=${page}`;
}

// Collects up to maxRuns runs, newest first, following pages of per_page=100.
export function collectRuns(api, { repo, branch, maxRuns }) {
  const out = [];
  let total = Infinity;
  for (let page = 1; out.length < maxRuns && out.length < total; page++) {
    const data = api(runsPath(repo, branch, page));
    total = data.total_count ?? 0;
    const items = data.workflow_runs ?? [];
    if (items.length === 0) break;
    out.push(...items);
  }
  return out.slice(0, maxRuns);
}

// Fetches jobs (with steps) for every completed run, following pages of per_page=100
// until total_count is reached, so a run with more than 100 jobs is not cut short.
// Runs in progress have no final data.
export function collectJobs(api, { repo }, runs) {
  const byRun = new Map();
  for (const run of runs) {
    if (run.status !== 'completed') continue;
    const jobs = [];
    let total = Infinity;
    for (let page = 1; jobs.length < total; page++) {
      const data = api(jobsPath(repo, run.id, page));
      total = data.total_count ?? 0;
      const items = data.jobs ?? [];
      if (items.length === 0) break;
      jobs.push(...items);
    }
    byRun.set(run.id, jobs);
  }
  return byRun;
}

export function secondsBetween(start, end) {
  if (!start || !end) return null;
  const s = Date.parse(start);
  const e = Date.parse(end);
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return null;
  return Math.round((e - s) / 1000);
}

export function median(xs) {
  if (xs.length === 0) return null;
  const sorted = [...xs].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function osOf(labels = []) {
  const text = labels.join(' ').toLowerCase();
  if (text.includes('windows')) return 'windows';
  if (text.includes('macos')) return 'macos';
  if (text.includes('ubuntu') || text.includes('linux')) return 'linux';
  return 'inne';
}

export function fmtDur(sec) {
  if (sec === null || sec === undefined) return 'brak danych';
  const total = Math.round(sec);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function classify(conclusion) {
  if (conclusion === 'success') return 'green';
  if (RED_CONCLUSIONS.has(conclusion)) return 'red';
  if (conclusion === 'cancelled') return 'cancelled';
  return 'other';
}

function failedPartsOf(run, jobs) {
  const parts = [];
  for (const job of jobs) {
    if (!RED_CONCLUSIONS.has(job.conclusion)) continue;
    const steps = (job.steps ?? []).filter((s) => RED_CONCLUSIONS.has(s.conclusion)).map((s) => s.name);
    parts.push({ job: job.name, steps });
  }
  return parts;
}

// Pure function: no network. `runs` and `jobsByRun` come from collectRuns / collectJobs.
export function summarize({ runs, jobsByRun, repo, branch, now = new Date() }) {
  const done = runs.filter((r) => r.status === 'completed');
  const inProgress = runs.length - done.length;
  const sinceMs = now.getTime() - 7 * DAY_MS;

  const runCounts = { green: 0, red: 0, cancelled: 0, other: 0 };
  const jobGroups = new Map();
  const workflowCosts = new Map(); // workflow -> [{ linux, windows, macos, inne }]

  for (const run of done) {
    const jobs = jobsByRun.get(run.id) ?? [];
    runCounts[classify(run.conclusion)] += 1;

    const runCost = { linux: 0, windows: 0, macos: 0, inne: 0 };
    for (const job of jobs) {
      const key = `${run.name}\u0000${job.name}`;
      if (!jobGroups.has(key)) {
        jobGroups.set(key, {
          workflow: run.name,
          job: job.name,
          os: osOf(job.labels),
          runs: 0,
          green: 0,
          red: 0,
          cancelled: 0,
          other: 0,
          durations: [],
          steps: new Map(),
          last: null,
        });
      }
      const g = jobGroups.get(key);
      g.runs += 1;
      g[classify(job.conclusion)] += 1;

      if (TIMED_CONCLUSIONS.has(job.conclusion)) {
        const dur = secondsBetween(job.started_at, job.completed_at);
        if (dur !== null) {
          g.durations.push(dur);
          runCost[osOf(job.labels)] += dur;
        }
        for (const step of job.steps ?? []) {
          if (!TIMED_CONCLUSIONS.has(step.conclusion)) continue;
          const sd = secondsBetween(step.started_at, step.completed_at);
          if (sd === null) continue;
          if (!g.steps.has(step.name)) g.steps.set(step.name, []);
          g.steps.get(step.name).push(sd);
        }
      }
      if (!g.last || Date.parse(run.created_at) > Date.parse(g.last.createdAt)) {
        g.last = { runNumber: run.run_number, runId: run.id, sha: run.head_sha.slice(0, 9), createdAt: run.created_at };
      }
    }

    if (FULL_RUN_CONCLUSIONS.has(run.conclusion) && run.event === 'push' && jobs.length > 0) {
      if (!workflowCosts.has(run.name)) workflowCosts.set(run.name, []);
      workflowCosts.get(run.name).push(runCost);
    }
  }

  const rows = [...jobGroups.values()]
    .map((g) => {
      let longest = null;
      for (const [name, durs] of g.steps) {
        const med = median(durs);
        if (longest === null || med > longest.median) longest = { name, median: med };
      }
      const sorted = [...g.durations].sort((a, b) => a - b);
      return {
        workflow: g.workflow,
        job: g.job,
        os: g.os,
        runs: g.runs,
        green: g.green,
        red: g.red,
        cancelled: g.cancelled,
        other: g.other,
        durationMedian: median(g.durations),
        durationMin: sorted.length ? sorted[0] : null,
        durationMax: sorted.length ? sorted[sorted.length - 1] : null,
        longestStep: longest,
        last: g.last,
      };
    })
    .sort((a, b) => (a.workflow === b.workflow ? a.job.localeCompare(b.job) : a.workflow.localeCompare(b.workflow)));

  const cost = { linux: 0, windows: 0, macos: 0, inne: 0 };
  const costByWorkflow = [];
  for (const [workflow, samples] of [...workflowCosts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const perOs = {};
    for (const os of Object.keys(cost)) {
      const m = median(samples.map((s) => s[os])) ?? 0;
      perOs[os] = m;
      cost[os] += m;
    }
    costByWorkflow.push({ workflow, runsUsed: samples.length, perOs });
  }

  const redRuns = done
    .filter((r) => RED_CONCLUSIONS.has(r.conclusion) && Date.parse(r.created_at) >= sinceMs)
    .map((r) => ({
      runNumber: r.run_number,
      runId: r.id,
      workflow: r.name,
      sha: r.head_sha.slice(0, 9),
      createdAt: r.created_at,
      failed: failedPartsOf(r, jobsByRun.get(r.id) ?? []),
    }));

  const oldest = runs.length ? runs.reduce((a, r) => (Date.parse(r.created_at) < Date.parse(a.created_at) ? r : a)) : null;
  const newest = runs.length ? runs.reduce((a, r) => (Date.parse(r.created_at) > Date.parse(a.created_at) ? r : a)) : null;

  return {
    repo,
    branch,
    readAt: now.toISOString(),
    sample: {
      total: runs.length,
      done: done.length,
      inProgress,
      oldest: oldest ? oldest.created_at : null,
      newest: newest ? newest.created_at : null,
    },
    runCounts,
    rows,
    redRuns,
    cost: { estimateOnly: true, perOs: cost, byWorkflow: costByWorkflow },
  };
}

function cell(v) {
  return String(v).replace(/\|/g, '\\|');
}

export function renderMarkdown(s) {
  const lines = [];
  lines.push(`Odczyt: ${s.readAt} (UTC), repo \`${s.repo}\`, gałąź \`${s.branch}\`.`);
  if (s.sample.total === 0) {
    lines.push('');
    lines.push('Brak danych: API nie zwróciło żadnego przebiegu dla tej gałęzi.');
    return lines.join('\n') + '\n';
  }
  lines.push(
    `Próba: ${s.sample.total} przebiegów (od ${s.sample.oldest} do ${s.sample.newest}). ` +
      `Zakończone: ${s.sample.done}. W toku, pominięte: ${s.sample.inProgress}.`,
  );
  const rc = s.runCounts;
  lines.push(
    `Wyniki przebiegów (zakończone): zielone ${rc.green}, czerwone ${rc.red}, anulowane ${rc.cancelled}, inne ${rc.other}.`,
  );
  lines.push('');
  if (s.rows.length === 0) {
    lines.push('Brak danych o jobach: w próbie nie ma zakończonego przebiegu z jobami.');
  } else {
    lines.push('| Workflow | Job | Przebiegi | Zielone | Czerwone | Anulowane | Mediana czasu joba | Rozrzut min–maks | Najdłuższy krok (mediana) | Ostatni przebieg (id runu) |');
    lines.push('| --- | --- | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |');
    for (const r of s.rows) {
      const spread = r.durationMin === null ? 'brak danych' : `${fmtDur(r.durationMin)}–${fmtDur(r.durationMax)}`;
      const step = r.longestStep ? `${cell(r.longestStep.name)} (${fmtDur(r.longestStep.median)})` : 'brak danych';
      const last = r.last ? `run ${r.last.runId} (nr ${r.last.runNumber} w workflow, ${r.last.sha})` : 'brak danych';
      lines.push(
        `| ${cell(r.workflow)} | ${cell(r.job)} | ${r.runs} | ${r.green} | ${r.red} | ${r.cancelled} | ${fmtDur(r.durationMedian)} | ${spread} | ${step} | ${last} |`,
      );
    }
  }
  lines.push('');
  if (s.redRuns.length === 0) {
    lines.push(`Czerwone przebiegi w próbie z ostatnich 7 dni: brak (próba sięga od ${s.sample.oldest}).`);
  } else {
    lines.push('Czerwone przebiegi z ostatnich 7 dni (w próbie):');
    for (const r of s.redRuns) {
      const parts = r.failed.length
        ? r.failed.map((f) => `${f.job}: ${f.steps.length ? f.steps.join(', ') : 'brak nazwy kroku'}`).join('; ')
        : 'brak jobów z porażką';
      lines.push(`- run ${r.runId} (nr ${r.runNumber} w workflow, ${r.sha}, ${r.createdAt}) ${r.workflow}: ${parts}`);
    }
  }
  lines.push('');
  const perOs = s.cost.perOs;
  const min = (sec) => (sec / 60).toFixed(1);
  lines.push(
    `Koszt minut (SZACUNEK: mediana kosztu pełnego przebiegu każdego workflow z wyzwalaczem push i jobami, suma po workflow; nie pomiar jednego pusha): ` +
      `linux ${min(perOs.linux)} min, windows ${min(perOs.windows)} min, macos ${min(perOs.macos)} min, inne ${min(perOs.inne)} min.`,
  );
  return lines.join('\n') + '\n';
}

export function parseArgs(argv) {
  const opts = { repo: DEFAULT_REPO, runs: 100, json: false, branch: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--repo') opts.repo = argv[++i];
    else if (a === '--runs') opts.runs = Number(argv[++i]);
    else if (a === '--json') opts.json = true;
    else if (a.startsWith('--')) throw new Error(`nieznana opcja ${a}`);
    else if (opts.branch === null) opts.branch = a;
    else throw new Error(`nadmiarowy argument ${a}`);
  }
  if (!opts.branch) throw new Error('podaj nazwę gałęzi, np. node tools/ci-raport.mjs rust-port-wip/civ3-claude-20261220');
  if (!Number.isInteger(opts.runs) || opts.runs < 1) throw new Error('--runs musi być dodatnią liczbą całkowitą');
  return opts;
}

export function buildReport(opts, api = ghApi, now = new Date()) {
  const runs = collectRuns(api, { repo: opts.repo, branch: opts.branch, maxRuns: opts.runs });
  const jobsByRun = collectJobs(api, { repo: opts.repo }, runs);
  return summarize({ runs, jobsByRun, repo: opts.repo, branch: opts.branch, now });
}

function isMain() {
  return process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isMain()) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    const report = buildReport(opts);
    process.stdout.write(opts.json ? JSON.stringify(report, null, 2) + '\n' : renderMarkdown(report));
  } catch (err) {
    process.stderr.write(`ci-raport: ${err.message}\n`);
    process.exit(1);
  }
}

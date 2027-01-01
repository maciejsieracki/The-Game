#!/usr/bin/env node
// Guard: every actions/checkout step in .github/workflows keeps no token in the git config
// (persist-credentials: false), except the jobs that run git against origin after the checkout.
// Those jobs need the token, so they are listed in TOKEN_EXCEPTIONS with the reason.
// R-CLAUDE-D5-CI-PERSIST-CREDENTIALS-20261231.
//
// Run: node tools/ci-persist-credentials.mjs   (exit 1 on any violation)
//
// The parser is line based, like the other guards in tools/. It reads the layout this
// repository uses: job keys are two spaces deep under `jobs:`, step items start at six
// spaces. The granularity is the job: a job that runs a network git command keeps the
// token for all of its checkouts, because a step may run after any of them.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Jobs that keep the token on purpose. `reason` names the step that needs it.
export const TOKEN_EXCEPTIONS = [
  {
    file: 'frontend-v2.yml',
    job: 'frontend-v2',
    reason: 'step "Fetch web pin objects" runs web-pins.sh fetch (git fetch --depth=1 origin <sha>)',
  },
  {
    file: 'rust-engine.yml',
    job: 'linux',
    reason: 'step "Fetch web pin object" runs web-pins.sh fetch rust-engine (git fetch origin <sha>)',
  },
  {
    file: 'rust-engine.yml',
    job: 'windows',
    reason: 'step "Fetch web pin object" runs web-pins.sh fetch rust-engine (git fetch origin <sha>)',
  },
  {
    file: 'rust-engine.yml',
    job: 'linux-slow',
    reason: 'step "Fetch web pin object" runs web-pins.sh fetch rust-engine (git fetch origin <sha>)',
  },
  {
    file: 'rust-engine.yml',
    job: 'windows-slow',
    reason: 'step "Fetch web pin object" runs web-pins.sh fetch rust-engine (git fetch origin <sha>)',
  },
  {
    file: 'rust-renderer.yml',
    job: 'web-compare',
    reason: 'step "Fetch web pin object" runs web-pins.sh fetch web-compare (git fetch origin <sha>)',
  },
  {
    file: 'rust-renderer.yml',
    job: 'web-compare-high-1',
    reason: 'step "Fetch web pin object" runs web-pins.sh fetch web-compare (git fetch origin <sha>), split of web-compare (R-CLAUDE-D5-CI-WEB-COMPARE-PODZIAL-20270101)',
  },
  {
    file: 'rust-renderer.yml',
    job: 'web-compare-high-2',
    reason: 'step "Fetch web pin object" runs web-pins.sh fetch web-compare (git fetch origin <sha>), split of web-compare (R-CLAUDE-D5-CI-WEB-COMPARE-PODZIAL-20270101)',
  },
  {
    file: 'rust-renderer.yml',
    job: 'web-compare-low',
    reason: 'step "Fetch web pin object" runs web-pins.sh fetch web-compare (git fetch origin <sha>), split of web-compare (R-CLAUDE-D5-CI-WEB-COMPARE-PODZIAL-20270101)',
  },
];

const CHECKOUT_USES = /^\s*(?:-\s+)?uses:\s*actions\/checkout@/;
const PERSIST_FALSE = /^\s*persist-credentials:\s*false\s*$/;
// A git command that talks to a remote, or the pin fetch script that runs one. Global options
// (`-C <path>`, `-c <key>=<value>`, `--git-dir=<path>`, ...) may come before the subcommand.
// `submodule update` and `remote update` fetch from remotes; `lfs pull` and `lfs fetch` download objects.
const NETWORK_GIT = new RegExp(
  String.raw`\bgit\s+(?:(?:-[Cc]\s+\S+|--[\w-]+(?:=\S+)?)\s+)*` +
    String.raw`(?:fetch|ls-remote|pull|push|clone|remote\s+update|submodule\s+update|lfs\s+(?:pull|fetch))\b` +
    String.raw`|\bweb-pins\.sh"?\s+fetch\b`,
);

const isComment = (line) => line.trim().startsWith('#');

// Returns [{ id, lines, steps: [{ lines }] }] for the jobs of one workflow text.
export function parseWorkflow(text) {
  const jobs = [];
  let inJobs = false;
  let job = null;
  let step = null;
  for (const line of text.split(/\r?\n/)) {
    if (/^\S/.test(line)) {
      inJobs = line === 'jobs:';
      job = null;
      step = null;
      continue;
    }
    if (!inJobs) continue;
    const jobMatch = /^ {2}([A-Za-z0-9_-]+):\s*$/.exec(line);
    if (jobMatch) {
      job = { id: jobMatch[1], lines: [], steps: [] };
      jobs.push(job);
      step = null;
      continue;
    }
    if (!job) continue;
    // A job-level key (`steps:`, `env:`, ...) ends the step that was open.
    if (/^ {4}\S/.test(line)) step = null;
    if (/^ {6}- /.test(line)) {
      step = { lines: [] };
      job.steps.push(step);
    }
    job.lines.push(line);
    if (step) step.lines.push(line);
  }
  return jobs;
}

export const isCheckoutStep = (step) =>
  step.lines.some((line) => !isComment(line) && CHECKOUT_USES.test(line));

export const isNetworkGitLine = (line) => !isComment(line) && NETWORK_GIT.test(line);

// `workflows`: Map of file name -> workflow text. Returns the list of violations (empty = pass).
export function findViolations(workflows) {
  const violations = [];
  for (const [file, text] of workflows) {
    for (const job of parseWorkflow(text)) {
      const key = `${file}#${job.id}`;
      const exception = TOKEN_EXCEPTIONS.find((e) => e.file === file && e.job === job.id);
      const network = job.lines.some(isNetworkGitLine);
      if (exception && !network) {
        violations.push(`${key}: listed in TOKEN_EXCEPTIONS, but no step runs git against origin`);
      }
      const checkouts = job.steps.filter(isCheckoutStep);
      if (checkouts.length === 0) continue;
      if (network && !exception) {
        violations.push(`${key}: runs git against origin but is not listed in TOKEN_EXCEPTIONS`);
      }
      for (const step of checkouts) {
        const persistOff = step.lines.some((line) => !isComment(line) && PERSIST_FALSE.test(line));
        if (exception && persistOff) {
          violations.push(`${key}: persist-credentials: false, but the job needs the token (${exception.reason})`);
        }
        if (!exception && !persistOff) {
          violations.push(`${key}: actions/checkout without persist-credentials: false`);
        }
      }
    }
  }
  for (const e of TOKEN_EXCEPTIONS) {
    const text = workflows.get(e.file);
    if (text === undefined) {
      violations.push(`${e.file}: TOKEN_EXCEPTIONS names a file that does not exist`);
      continue;
    }
    if (!parseWorkflow(text).some((job) => job.id === e.job)) {
      violations.push(`${e.file}#${e.job}: TOKEN_EXCEPTIONS names a job that does not exist`);
    }
    if (!e.reason || e.reason.trim() === '') {
      violations.push(`${e.file}#${e.job}: TOKEN_EXCEPTIONS entry without a reason`);
    }
  }
  return violations;
}

const here = path.dirname(fileURLToPath(import.meta.url));
export const WORKFLOW_DIR = path.resolve(here, '..', '.github', 'workflows');

// Map of file name -> text for every *.yml in the workflow directory.
export function readWorkflows(dir = WORKFLOW_DIR) {
  const workflows = new Map();
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.yml')).sort()) {
    workflows.set(name, readFileSync(path.join(dir, name), 'utf8'));
  }
  return workflows;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const violations = findViolations(readWorkflows());
  for (const v of violations) console.error(`::error::${v}`);
  console.log(`ci-persist-credentials: ${violations.length} violation(s)`);
  process.exit(violations.length === 0 ? 0 : 1);
}

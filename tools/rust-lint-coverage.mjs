#!/usr/bin/env node
// rust-lint-coverage.mjs - straznik pokrycia fmt + clippy dla crate'ow Rust.
// Temat: R-CLAUDE-D5-FMT-CLIPPY-WSZYSTKIE-20261223.
//
// Regula: kazdy sledzony Cargo.toml (poza gra*) musi miec w jakims zadaniu
// (job) workflow GitHub Actions oba polecenia w katalogu tego crate'a:
//   - `cargo fmt ...`
//   - `cargo clippy ... -D warnings` (albo -Dwarnings)
// Katalog wynika z working-directory kroku/zadania albo z --manifest-path.
// Fmt i clippy musza byc w TYM SAMYM zadaniu. Crate bez takiego zadania
// i bez jawnego wyjatku z powodem = czerwien (exit 1).
//
// Uzycie:
//   node tools/rust-lint-coverage.mjs [--root <katalog repo>]
//
// Exit: 0 = zielono, 1 = brak pokrycia albo nieaktualny wyjatek, 2 = blad konfiguracji/IO.
//
// Bez zaleznosci zewnetrznych. Parser YAML jest celowo prosty (wciecia GitHub
// Actions: jobs na poziomie 2 spacji, kroki "      - ", klucze na 8 spacji).
// Granice parsera pokrywa tools/rust-lint-coverage.test.mjs.

import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Jawne wyjatki: crate, ktory swiadomie NIE jest w CI. Kazdy wpis MUSI miec powod.
export const EXCEPTIONS = Object.freeze([
  {
    manifest: 'rust-port/spike-gpu-embed/Cargo.toml',
    reason:
      'Spike RR-T1 (osadzanie GPU w Tauri). Nic w kodzie repo od niego nie zalezy, ' +
      'a CI go nie buduje; wlaczenie do CI wymaga decyzji wlasciciela (RR-T1 Windows).',
  },
]);

const GRA_TOP = /^gra[^/]*\//;
const JOB_HEADER = /^  ([A-Za-z0-9_.-]+):\s*$/;
const TOP_LEVEL_KEY = /^[A-Za-z"']/;
const STEP_HEADER = /^      - /;
const JOBS_KEY = /^jobs:\s*$/;
const STEPS_KEY = /^    steps:\s*$/;
const WORKING_DIR = /^\s*working-directory:\s*(.+?)\s*$/;
const MANIFEST_PATH = /--manifest-path[=\s]+(\S+)/;
const CARGO_FMT = /\bcargo\s+(?:\+\S+\s+)?fmt\b/;
const CARGO_CLIPPY_DENY =
  /\bcargo\s+(?:\+\S+\s+)?clippy\b.*(?:-D\s+warnings|-Dwarnings)/;

function stripQuotes(value) {
  return value.replace(/^["']|["']$/g, '');
}

// Normalizacja katalogu: bez cudzyslowow, bez ./ i bez konczacego /. Pusty -> ".".
export function normalizeDir(value) {
  const v = stripQuotes(String(value).trim());
  if (v === '') return '.';
  const n = path.posix.normalize(v);
  return n.length > 1 && n.endsWith('/') ? n.slice(0, -1) : n;
}

// Sledzone Cargo.toml bez gra* (pierwszy segment zaczynajacy sie od "gra").
export function trackedCargoManifests(files) {
  return files
    .map((f) => f.split(path.sep).join('/'))
    .filter((f) => path.posix.basename(f) === 'Cargo.toml')
    .filter((f) => !GRA_TOP.test(f));
}

// Zadania (jobs) z tresci workflow. Zwraca [{ name, lines }].
export function parseJobs(text) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => JOBS_KEY.test(l));
  if (start < 0) return [];
  const jobs = [];
  let job = null;
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (TOP_LEVEL_KEY.test(line)) break; // nastepna sekcja najwyzszego poziomu
    const header = JOB_HEADER.exec(line);
    if (header) {
      job = { name: header[1], lines: [] };
      jobs.push(job);
      continue;
    }
    if (job) job.lines.push(line);
  }
  return jobs;
}

// Katalogi, w ktorych zadanie uruchamia fmt i clippy -D warnings.
// Zwraca { fmt: Set, clippy: Set } - przecina sie je per zadanie w checkCoverage.
export function analyzeJob(job) {
  const lines = job.lines;
  const stepsAt = lines.findIndex((l) => STEPS_KEY.test(l));
  const header = stepsAt < 0 ? lines : lines.slice(0, stepsAt);
  let defaultDir = '.';
  for (const l of header) {
    const m = WORKING_DIR.exec(l);
    if (m) defaultDir = normalizeDir(m[1]);
  }
  const steps = [];
  if (stepsAt >= 0) {
    let current = null;
    for (const l of lines.slice(stepsAt + 1)) {
      if (STEP_HEADER.test(l)) {
        current = [];
        steps.push(current);
      }
      if (current) current.push(l);
    }
  }
  const out = { fmt: new Set(), clippy: new Set() };
  for (const step of steps) {
    let stepDir;
    for (const l of step) {
      const m = WORKING_DIR.exec(l);
      if (m) stepDir = normalizeDir(m[1]);
    }
    const base = stepDir ?? defaultDir;
    for (const l of step) {
      if (!/\bcargo\b/.test(l)) continue;
      const mp = MANIFEST_PATH.exec(l);
      const dir = mp ? normalizeDir(path.posix.dirname(stripQuotes(mp[1]))) : base;
      if (CARGO_FMT.test(l)) out.fmt.add(dir);
      if (CARGO_CLIPPY_DENY.test(l)) out.clippy.add(dir);
    }
  }
  return out;
}

// Katalogi pokryte przez jedno zadanie: fmt I clippy -D warnings w tym samym zadaniu.
export function coveredDirs(workflowTexts) {
  const covered = new Set();
  for (const text of workflowTexts) {
    for (const job of parseJobs(text)) {
      const a = analyzeJob(job);
      for (const d of a.fmt) if (a.clippy.has(d)) covered.add(d);
    }
  }
  return covered;
}

function validateExceptions(exceptions) {
  for (const e of exceptions) {
    if (typeof e.manifest !== 'string' || e.manifest === '') {
      throw new Error('wyjatek bez pola manifest');
    }
    if (typeof e.reason !== 'string' || e.reason.trim() === '') {
      throw new Error(`wyjatek bez powodu: ${e.manifest}`);
    }
  }
}

// Glowna regula. manifests: sciezki Cargo.toml (repo-relative); workflowTexts: tresci YAML.
export function checkCoverage({ manifests, workflowTexts, exceptions = EXCEPTIONS }) {
  validateExceptions(exceptions);
  const covered = coveredDirs(workflowTexts);
  const reasons = new Map(exceptions.map((e) => [e.manifest, e.reason]));
  const tracked = new Set(manifests);
  const result = { covered: [], excepted: [], uncovered: [], stale: [] };
  for (const m of manifests) {
    const dir = normalizeDir(path.posix.dirname(m));
    if (covered.has(dir)) result.covered.push(m);
    else if (reasons.has(m)) result.excepted.push({ manifest: m, reason: reasons.get(m) });
    else result.uncovered.push(m);
  }
  for (const e of exceptions) if (!tracked.has(e.manifest)) result.stale.push(e.manifest);
  return result;
}

function gitTrackedFiles(root) {
  const out = execFileSync('git', ['-C', root, 'ls-files', '-z', '--', '*Cargo.toml'], {
    encoding: 'utf8',
  });
  return out.split('\0').filter(Boolean);
}

function readWorkflows(root) {
  const dir = path.join(root, '.github', 'workflows');
  return readdirSync(dir)
    .filter((f) => /\.ya?ml$/.test(f))
    .sort()
    .map((f) => readFileSync(path.join(dir, f), 'utf8'));
}

export function runOnRepo(root) {
  return checkCoverage({
    manifests: trackedCargoManifests(gitTrackedFiles(root)),
    workflowTexts: readWorkflows(root),
  });
}

function formatResult(r) {
  const lines = [];
  for (const m of r.covered) lines.push(`OK        ${m}`);
  for (const e of r.excepted) lines.push(`WYJATEK   ${e.manifest} - ${e.reason}`);
  for (const m of r.uncovered) lines.push(`BRAK      ${m} - brak zadania z fmt + clippy -D warnings`);
  for (const m of r.stale) lines.push(`NIEAKTUALNY ${m} - wyjatek bez sledzonego Cargo.toml`);
  lines.push(
    `razem: pokryte=${r.covered.length} wyjatki=${r.excepted.length} ` +
      `brak=${r.uncovered.length} nieaktualne=${r.stale.length}`,
  );
  return lines.join('\n');
}

export function main(argv) {
  const i = argv.indexOf('--root');
  const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const root = i >= 0 ? path.resolve(argv[i + 1] ?? '') : defaultRoot;
  let result;
  try {
    result = runOnRepo(root);
  } catch (err) {
    process.stderr.write(`rust-lint-coverage: blad: ${err.message}\n`);
    return 2;
  }
  process.stdout.write(formatResult(result) + '\n');
  return result.uncovered.length > 0 || result.stale.length > 0 ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}

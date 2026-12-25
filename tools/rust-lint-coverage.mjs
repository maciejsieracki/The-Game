#!/usr/bin/env node
// rust-lint-coverage.mjs - straznik pokrycia fmt + clippy dla crate'ow Rust.
// Temat: R-CLAUDE-D5-FMT-CLIPPY-WSZYSTKIE-20261223.
// Second rule (tests, topic R-CLAUDE-D5-CI-TESTY-CLIENT-VIEWMODEL-20261224): every tracked
// crate with #[test] functions needs a `cargo ... test` step in its directory, in any job.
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
const CARGO_TEST = /\bcargo\s+(?:\+\S+\s+)?test\b/;
// `cargo test --no-run` only compiles the test binaries; no test runs.
const CARGO_TEST_NO_RUN = /--no-run\b/;
// Test functions in a crate's sources: #[test], path attributes such as
// #[tokio::test(flavor = "...")] or #[async_std::test], #[rstest], #[test_case(...)].
const TEST_ATTR = /#\[(?:[A-Za-z_][A-Za-z0-9_]*::)?test\b|#\[(?:rstest|test_case)\b/;
const YAML_COMMENT = /^\s*#/;
// Keys that let a job or step fail without failing the workflow, or never run.
const JOB_KEY_LINE = /^ {4}(continue-on-error|if):\s*(.*)$/;
const STEP_KEY_LINE = /^(?: {8}|      - )(continue-on-error|if):\s*(.*)$/;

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

// True when a continue-on-error / if key makes the job or step unable to fail the
// workflow: continue-on-error with any value other than false, or if: false.
export function isNonBlockingKey(key, rawValue) {
  const value = rawValue
    .replace(/\s+#.*$/, '')
    .trim()
    .replace(/^\$\{\{\s*|\s*\}\}$/g, '')
    .trim();
  const v = stripQuotes(value).toLowerCase();
  if (key === 'continue-on-error') return v !== 'false';
  return v === 'false';
}

// Katalogi, w ktorych zadanie uruchamia fmt i clippy -D warnings.
// Returns { fmt: Set, clippy: Set, test: Set }. fmt and clippy are intersected per job in
// checkCoverage; test (any cargo test option) is checked separately in checkTestCoverage.
// YAML comment lines (starting with #) are not commands.
// test counts only blocking jobs and steps that actually run tests (not --no-run, not
// continue-on-error, not if: false). fmt and clippy are deliberately unchanged here.
export function analyzeJob(job) {
  const lines = job.lines;
  const stepsAt = lines.findIndex((l) => STEPS_KEY.test(l));
  const header = stepsAt < 0 ? lines : lines.slice(0, stepsAt);
  let defaultDir = '.';
  for (const l of header) {
    const m = WORKING_DIR.exec(l);
    if (m) defaultDir = normalizeDir(m[1]);
  }
  const jobBlocking = !header.some((l) => {
    const m = JOB_KEY_LINE.exec(l);
    return m !== null && isNonBlockingKey(m[1], m[2]);
  });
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
  const out = { fmt: new Set(), clippy: new Set(), test: new Set() };
  for (const step of steps) {
    let stepDir;
    for (const l of step) {
      const m = WORKING_DIR.exec(l);
      if (m) stepDir = normalizeDir(m[1]);
    }
    const base = stepDir ?? defaultDir;
    const stepBlocking = !step.some((l) => {
      const m = STEP_KEY_LINE.exec(l);
      return m !== null && isNonBlockingKey(m[1], m[2]);
    });
    for (const l of step) {
      if (!/\bcargo\b/.test(l) || YAML_COMMENT.test(l)) continue;
      const mp = MANIFEST_PATH.exec(l);
      const dir = mp ? normalizeDir(path.posix.dirname(stripQuotes(mp[1]))) : base;
      if (CARGO_FMT.test(l)) out.fmt.add(dir);
      if (CARGO_CLIPPY_DENY.test(l)) out.clippy.add(dir);
      if (CARGO_TEST.test(l) && !CARGO_TEST_NO_RUN.test(l) && jobBlocking && stepBlocking) {
        out.test.add(dir);
      }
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

// Directories where ANY step of ANY workflow job runs `cargo ... test`.
export function testedDirs(workflowTexts) {
  const tested = new Set();
  for (const text of workflowTexts) {
    for (const job of parseJobs(text)) {
      for (const d of analyzeJob(job).test) tested.add(d);
    }
  }
  return tested;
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

// Second rule (tests). Explicit exceptions: a crate with #[test] functions that no
// workflow runs with `cargo test`. Each entry MUST carry a reason.
export const TEST_EXCEPTIONS = Object.freeze([
  {
    manifest: 'rust-port/spike-gpu-embed/Cargo.toml',
    reason:
      'Spike RR-T1 (GPU embedding in Tauri). Same exception as the fmt/clippy rule: ' +
      'nothing in the repo depends on it and no workflow runs its 44 tests.',
  },
]);

// crates: [{ manifest, hasTests }]. A crate without tests needs no coverage.
// A crate with tests is covered when a step of ANY job runs `cargo ... test`
// with that crate's directory (working-directory or --manifest-path).
// An exception is stale when the crate has no tests or is already covered.
export function checkTestCoverage({ crates, workflowTexts, exceptions = TEST_EXCEPTIONS }) {
  validateExceptions(exceptions);
  const tested = testedDirs(workflowTexts);
  const reasons = new Map(exceptions.map((e) => [e.manifest, e.reason]));
  const withTests = crates.filter((c) => c.hasTests).map((c) => c.manifest);
  const result = { covered: [], excepted: [], uncovered: [], stale: [] };
  for (const m of withTests) {
    const dir = normalizeDir(path.posix.dirname(m));
    if (tested.has(dir)) result.covered.push(m);
    else if (reasons.has(m)) result.excepted.push({ manifest: m, reason: reasons.get(m) });
    else result.uncovered.push(m);
  }
  for (const e of exceptions) {
    const dir = normalizeDir(path.posix.dirname(e.manifest));
    if (!withTests.includes(e.manifest) || tested.has(dir)) result.stale.push(e.manifest);
  }
  return result;
}

// Crate has tests when a tracked .rs file under its directory contains #[test] or
// #[tokio::test]. Files under a nested crate (its own Cargo.toml) belong to that crate.
export function testCrates(manifests, rustFiles, readText) {
  const dirs = manifests.map((m) => normalizeDir(path.posix.dirname(m)));
  return manifests.map((manifest, i) => {
    const dir = dirs[i];
    const prefix = dir === '.' ? '' : `${dir}/`;
    const nested = dirs.filter((d) => d !== dir && d.startsWith(prefix));
    const hasTests = rustFiles.some((f) => {
      if (!f.startsWith(prefix)) return false;
      if (nested.some((d) => f.startsWith(`${d}/`))) return false;
      return TEST_ATTR.test(readText(f));
    });
    return { manifest, hasTests };
  });
}

function gitTrackedRustFiles(root) {
  const out = execFileSync('git', ['-C', root, 'ls-files', '-z', '--', '*.rs'], {
    encoding: 'utf8',
  });
  return out.split('\0').filter(Boolean);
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

// Returns { fmt, tests }: the fmt/clippy rule and the test rule, both over the same manifests.
export function runOnRepo(root) {
  const manifests = trackedCargoManifests(gitTrackedFiles(root));
  const workflowTexts = readWorkflows(root);
  const rustFiles = gitTrackedRustFiles(root);
  const readText = (f) => readFileSync(path.join(root, f), 'utf8');
  return {
    fmt: checkCoverage({ manifests, workflowTexts }),
    tests: checkTestCoverage({
      crates: testCrates(manifests, rustFiles, readText),
      workflowTexts,
    }),
  };
}

// English output for the test rule (new code, see tools/i18n KOD-EN check).
function formatTestResult(r) {
  const lines = [];
  for (const m of r.covered) lines.push(`TESTS OK     ${m}`);
  for (const e of r.excepted) lines.push(`TESTS EXC    ${e.manifest} - ${e.reason}`);
  for (const m of r.uncovered) {
    lines.push(`TESTS MISS   ${m} - no blocking step runs cargo test in this crate directory`);
  }
  for (const m of r.stale) lines.push(`TESTS STALE  ${m} - exception not needed (no tests or covered)`);
  lines.push(
    `tests total: covered=${r.covered.length} exceptions=${r.excepted.length} ` +
      `missing=${r.uncovered.length} stale=${r.stale.length}`,
  );
  return lines.join('\n');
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
  process.stdout.write(formatResult(result.fmt) + '\n' + formatTestResult(result.tests) + '\n');
  const failed = [result.fmt, result.tests].some((r) => r.uncovered.length > 0 || r.stale.length > 0);
  return failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}

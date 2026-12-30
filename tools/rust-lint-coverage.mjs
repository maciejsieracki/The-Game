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
// A job-level key (exactly four spaces of indentation). Step keys are indented further.
const JOB_LEVEL_KEY = /^ {4}([A-Za-z_][\w-]*):/;
// Keys that let a job or step fail without failing the workflow, or never run.
const JOB_KEY_LINE = /^ {4}(continue-on-error|if):\s*(.*)$/;
const STEP_KEY_LINE = /^(?: {8}|      - )(continue-on-error|if):\s*(.*)$/;
const STEP_NAME_LINE = /^(?: {6}- | {8})name:\s*(.*\S)\s*$/;
// Any `||` after the cargo command on the same logical line hides its failure, e.g.
// `|| true`, `|| :`, `|| exit 0`, `|| /bin/true`, `|| (exit 0)`, `|| cat log.txt`.
const OR_FALLBACK = /\|\|/;
// `; true` (or `; :`, `; exit 0`) at the end of the line: the last command decides the exit code.
const SEMICOLON_SUCCESS_END = /;\s*(?:true\b|:|exit\s+0\b)\s*$/;
// `! cargo ...` or `! ( ... cargo ... )`: a negated command passes when cargo fails.
const NEGATED_CARGO = /(?:^|[\s;&|(])!\s*(?:cargo\b|\(\s*(?:[^()]*\s)?cargo\b)/;
// `&` that puts the command in the background: not `&&`, `&>`, `>&` (2>&1) or `|&`.
const BACKGROUND_AMP = /(?<![&>|])&(?![&>])/;
// `;` that runs another command after the cargo command on the same line.
const SEMICOLON_SEPARATOR = /;/;
// `||` or `&&` before the cargo command on the same logical line: the command may be skipped.
const BEFORE_CHAIN = /\|\||&&/;
// `&&` after the cargo command: a failing cargo does not trigger errexit inside an && list,
// so a later command of the step (`cargo test && echo ok` + `echo done`) lets the step pass.
const AND_AFTER = /&&/;
// Quoted strings are data: `--skip "a|b"` contains no pipe.
const QUOTED = /"[^"]*"|'[^']*'/g;
// Run script of a step: `run: <command>` on one line, or `run: |` / `run: >` block scalar.
const RUN_KEY = /^(?: {8}|      - )run:\s*(.*)$/;
const BLOCK_SCALAR = /^[|>][-+0-9]*(?:\s+#.*)?$/;
// Keywords that open a condition (if/elif/while/until) and keywords that open its body (then/do).
const COND_KW = /\b(?:if|elif|while|until)\b/g;
const BODY_KW = /\b(?:then|do)\b/g;
// `set -e`, `set -eo pipefail`, `set -o errexit` in the run script turn errexit on.
const SET_ERREXIT = /\bset\s+(?:-\w*e\w*\b|-o\s+errexit\b)/;
// A single pipe (not `||`): without pipefail the exit code of cargo is lost.
const PIPE = /(?<!\|)\|(?!\|)/;
// Any shell set to bash, and a plain `shell: bash`. A plain `shell: bash` runs
// `bash --noprofile --norc -eo pipefail {0}`; a template counts only when it names pipefail,
// so `shell: bash -e {0}` (no pipefail) is not treated as pipefail.
const SHELL_BASH = /\bshell:\s*["']?bash\b/;
const SHELL_PLAIN_BASH = /\bshell:\s*["']?bash["']?\s*(?:#.*)?$/;
const PIPEFAIL_WORD = /\bpipefail\b/;
// `set +e`, `set +eo pipefail`, `set +o errexit`, `set +o pipefail` turn off the failure check.
const PIPEFAIL_OFF = /\bset\s+\+\w*e|\bset\s+\+o\s+(?:errexit|pipefail)\b/;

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
      // headerLine: 1-based file line of the job key; job.lines[k] is file line headerLine + 1 + k.
      job = { name: header[1], lines: [], headerLine: i + 1 };
      jobs.push(job);
      continue;
    }
    if (job) job.lines.push(line);
  }
  return jobs;
}

// True when a continue-on-error / if key makes the job or step unable to fail the
// workflow, or to run on a green run: continue-on-error with any value other than false,
// if with a falsy value (false, 0, empty string, null, ~, optionally in ${{ }}),
// and if: failure() / cancelled() (they run only after a red or cancelled run).
export function isNonBlockingKey(key, rawValue) {
  const value = rawValue
    .replace(/\s+#.*$/, '')
    .trim()
    .replace(/^\$\{\{\s*|\s*\}\}$/g, '')
    .trim();
  const v = stripQuotes(value).toLowerCase();
  if (key === 'continue-on-error') return v !== 'false';
  return ['false', '0', '', 'null', '~', 'failure()', 'cancelled()'].includes(v);
}

// Run script of a step: the `run:` value on one line, or the lines of a `run: |` / `run: >` block.
// Other step keys (name:, with:, env:, shell:) are not commands. Returns [{ index, text }],
// index being the position of the physical line in the step.
function runScriptLines(sl) {
  const out = [];
  for (let i = 0; i < sl.length; i++) {
    const m = RUN_KEY.exec(sl[i]);
    if (!m) continue;
    const keyCol = sl[i].indexOf('run:');
    const value = m[1].trim();
    if (BLOCK_SCALAR.test(value)) {
      let j = i + 1;
      while (j < sl.length && (sl[j].trim() === '' || sl[j].search(/\S/) > keyCol)) {
        if (sl[j].trim() !== '') out.push({ index: j, text: sl[j].trim() });
        j++;
      }
      i = j - 1;
    } else if (value !== '') {
      out.push({ index: i, text: value });
    }
  }
  return out;
}

// Joins a backslash-continued command into one logical line and drops blank lines and shell
// comments. Returns [{ index, text }], index being the position of the first physical line.
function logicalGroups(lines) {
  const groups = [];
  for (let j = 0; j < lines.length; j++) {
    const first = lines[j].index;
    let text = lines[j].text;
    while (text.endsWith('\\') && j + 1 < lines.length) {
      j++;
      text = `${text.slice(0, -1)} ${lines[j].text}`;
    }
    if (text !== '' && !text.startsWith('#')) groups.push({ index: first, text });
  }
  return groups;
}

// Index of the last match of a global regex in s, or -1.
function lastMatch(re, s) {
  let idx = -1;
  for (const m of s.matchAll(re)) idx = m.index;
  return idx;
}

// Katalogi, w ktorych zadanie uruchamia fmt i clippy -D warnings.
// Returns { fmt: Set, clippy: Set, test: Set, bypass: [...] }. fmt and clippy are intersected
// per job in checkCoverage; test (any cargo test option) is checked separately in checkTestCoverage.
// YAML comment lines (starting with #) are not commands.
// A cargo fmt / clippy -D warnings / cargo test (not --no-run) command counts as coverage only
// when it can fail a green-or-red run through the workflow: its job and step are not
// continue-on-error / if: false (or other falsy if) / if: failure(), no set +e, no `||`
// after the command, no `; true` at the end, no `! cargo` negation, and no pipe without pipefail.
// Every such command that is not blocking is also recorded in `bypass` (kind, index into
// job.lines, reason), and bypassFindings turns those records into failures.
// Ways a workflow step can pass (or skip) a red check. Each one that applies to a cargo
// fmt, clippy -D warnings or cargo test command in the run script makes it a BYPASS:
//   1. continue-on-error on the job or the step (any value other than false)
//   2. if: false, a falsy if, if: failure() or if: cancelled() on the job or the step
//   3. set +e, set +o errexit, set +o pipefail
//   4. || after the command: || true, || :, || exit 0, || echo, || cat log, || (exit 0)
//   5. ; true, ; :, ; exit 0 at the end of the line
//   6. ! cargo ..., ! ( ... cargo ... )
//   7. chained after || or && on the same line (true || cargo, true && cargo: conservative)
//   8. in the condition of if, elif, while or until (a failure only selects a branch)
//   9. backgrounded with a single & (not &&, 2>&1, >&, &>)
//  10. piped with | and no pipefail (shell: bash and -eo pipefail count as pipefail)
//  11. no errexit in the shell (shell: bash {0}, shell: sh {0}, shell: pwsh, the default on
//      Windows runners and on a runs-on expression such as ${{ matrix.os }}) and a later
//      command in the step (echo done, ; echo): only the last command of the step sets its exit code
//  12. && after the command and a later command in the step (cargo test && echo ok; echo done):
//      errexit does not stop the step on a failing && list that is not its last command
// Not a command at all: cargo in a step name:, with: or env: value (only run scripts count).
// Known limits of this text-based check (no shell parser): if: expressions other than the
// literal forms above (e.g. if: 1 == 2), reusable workflows, YAML anchors, $(cargo ...),
// eval, and run scripts that build commands from variables.
export function analyzeJob(job) {
  const { jobLevel, steps } = splitJob(job.lines);
  // Job-level keys (defaults, continue-on-error, if, shell) count wherever they are placed,
  // also after the steps block, which is valid YAML.
  let defaultDir = '.';
  for (const l of jobLevel) {
    const m = WORKING_DIR.exec(l);
    if (m) defaultDir = normalizeDir(m[1]);
  }
  const jobBlocking = !jobLevel.some((l) => {
    const m = JOB_KEY_LINE.exec(l);
    return m !== null && isNonBlockingKey(m[1], m[2]);
  });
  const jobPipefail = jobLevel.some((l) => !YAML_COMMENT.test(l) && pipefailShell(l));
  const jobShell = shellValue(jobLevel);
  const runsOn = jobLevel.map((l) => /^\s*runs-on:\s*(.*)$/.exec(l)).find((m) => m !== null)?.[1] ?? '';
  // A runs-on expression (e.g. ${{ matrix.os }}) may be a Windows runner, whose default shell is pwsh.
  const windowsRunner = /windows/i.test(runsOn) || runsOn.includes('${{');
  const out = { fmt: new Set(), clippy: new Set(), test: new Set(), bypass: [] };
  for (const step of steps) {
    const sl = step.lines;
    let stepDir;
    for (const l of sl) {
      const m = WORKING_DIR.exec(l);
      if (m) stepDir = normalizeDir(m[1]);
    }
    const base = stepDir ?? defaultDir;
    const stepName = sl.map((l) => STEP_NAME_LINE.exec(l)).find((m) => m !== null)?.[1] ?? '(unnamed)';
    const stepBlocking = !sl.some((l) => {
      const m = STEP_KEY_LINE.exec(l);
      return m !== null && isNonBlockingKey(m[1], m[2]);
    });
    const stepReason = !jobBlocking
      ? 'job-level continue-on-error or if: lets the job pass or skip without running this check'
      : !stepBlocking
        ? 'step-level continue-on-error or if: lets the step pass or skip without running this check'
        : sl.some((l) => PIPEFAIL_OFF.test(l))
          ? 'set +e or set +o errexit/pipefail in this step turns off the failure check'
          : null;
    // A step-level shell (any shell, e.g. pwsh) replaces the job-level one, so it alone decides pipefail.
    const stepShell = sl.find((l) => !YAML_COMMENT.test(l) && /\bshell:/.test(l));
    const pipefailOn =
      (stepShell !== undefined ? pipefailShell(stepShell) : jobPipefail) ||
      sl.some((l) => PIPEFAIL_WORD.test(l));
    // Errexit is decided apart from pipefail. Without errexit (e.g. shell: bash {0}) a failed
    // command does not stop the step, so only the last command of the step sets its exit code.
    const groups = logicalGroups(runScriptLines(sl));
    const errexit =
      groups.some((g) => SET_ERREXIT.test(g.text)) || shellHasErrexit(shellValue(sl) ?? jobShell, windowsRunner);
    let condOpen = false; // an if/elif/while/until condition continues onto the next line
    for (let gi = 0; gi < groups.length; gi++) {
      const { index: gIndex, text: l } = groups[gi];
      const p = l.search(/\bcargo\b/);
      const before = p >= 0 ? l.slice(0, p) : l;
      const kc = lastMatch(COND_KW, before);
      const kb = lastMatch(BODY_KW, before);
      const inCondition = kc >= 0 ? kc > kb : condOpen && kb < 0;
      const kcAll = lastMatch(COND_KW, l);
      const kbAll = lastMatch(BODY_KW, l);
      condOpen = kcAll >= 0 ? kcAll > kbAll : condOpen && kbAll < 0;
      if (p < 0) continue;
      const kinds = [];
      if (CARGO_FMT.test(l)) kinds.push('fmt');
      if (CARGO_CLIPPY_DENY.test(l)) kinds.push('clippy');
      if (CARGO_TEST.test(l) && !CARGO_TEST_NO_RUN.test(l)) kinds.push('test');
      if (kinds.length === 0) continue;
      const mp = MANIFEST_PATH.exec(l);
      const dir = mp ? normalizeDir(path.posix.dirname(stripQuotes(mp[1]))) : base;
      const afterCargo = l.slice(p);
      const laterCommand = gi < groups.length - 1 || SEMICOLON_SEPARATOR.test(afterCargo);
      const reason =
        stepReason ??
        (inCondition
          ? 'in an if, elif, while or until condition: a failure only selects a branch'
          : OR_FALLBACK.test(afterCargo) || SEMICOLON_SUCCESS_END.test(l)
            ? 'a || fallback or a trailing ; true after the command hides its failure'
            : BEFORE_CHAIN.test(before)
              ? 'chained after || or && on the same line: the command may be skipped and the step may pass'
              : NEGATED_CARGO.test(l)
                ? 'negated with ! : the step passes when this command fails'
                : BACKGROUND_AMP.test(afterCargo)
                  ? 'run in background with &: the step does not wait for the command result'
                  : AND_AFTER.test(afterCargo) && laterCommand
                    ? 'chained with && after the command and a later command follows: a failing cargo does not stop the step'
                    : PIPE.test(l.replace(QUOTED, '""')) && !pipefailOn
                    ? 'piped with | and no pipefail: the exit code of cargo is lost in this step'
                    : !errexit && laterCommand
                      ? 'no errexit in this shell and a later command follows: only that command sets the step exit code'
                      : null);
      const index = step.start + gIndex;
      for (const kind of kinds) {
        if (reason === null) out[kind].add(dir);
        else out.bypass.push({ index, kind, step: stepName, reason });
      }
    }
  }
  return out;
}

// Splits job.lines into the job-level lines (everything outside the steps block, including
// keys placed after it) and the steps. Each step is { start, lines } with start an index into
// job.lines. A job-level key line (four spaces) ends the steps block.
function splitJob(lines) {
  const jobLevel = [];
  const steps = [];
  let key = null;
  let current = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const k = JOB_LEVEL_KEY.exec(line);
    if (k) {
      key = k[1];
      current = null;
    }
    if (key === 'steps') {
      if (k) continue; // the steps: key itself
      if (STEP_HEADER.test(line)) {
        current = { start: i, lines: [] };
        steps.push(current);
      }
      if (current) current.lines.push(line);
    } else {
      jobLevel.push(line);
    }
  }
  return { jobLevel, steps };
}

// True when a shell: line (plain or templated) makes the step run with pipefail:
// plain `shell: bash`, or a template that names pipefail.
function pipefailShell(line) {
  return SHELL_PLAIN_BASH.test(line) || (SHELL_BASH.test(line) && PIPEFAIL_WORD.test(line));
}

// Value of the shell: key among the given lines (quotes and trailing comment removed), or undefined.
function shellValue(lines) {
  let value;
  for (const l of lines) {
    if (YAML_COMMENT.test(l)) continue;
    const m = /^\s*(?:-\s+)?shell:\s*(.+?)\s*$/.exec(l);
    if (m) value = stripQuotes(m[1].replace(/\s+#.*$/, '').trim());
  }
  return value;
}

// Whether a step's shell exits at the first failing command (errexit). Runner defaults:
// `bash -e {0}` on Linux and macOS, PowerShell on Windows (no errexit for native commands).
// Plain `shell: bash` is `bash --noprofile --norc -eo pipefail {0}`, plain `shell: sh` is
// `sh -e {0}`. A bash or sh template has errexit only when its flags before {0} include e
// (-e, -eo, -o errexit). Any other shell is treated as having no errexit.
function shellHasErrexit(shell, windowsRunner) {
  if (shell === undefined) return !windowsRunner;
  if (!/^(?:bash|sh)\b/.test(shell)) return false;
  if (!shell.includes('{0}')) return true;
  const flags = shell.slice(0, shell.indexOf('{0}'));
  return /(?:^|\s)-[a-zA-Z]*e[a-zA-Z]*(?=\s|$)/.test(flags) || /-o\s+errexit\b/.test(flags);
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

function readWorkflowFiles(root) {
  const dir = path.join(root, '.github', 'workflows');
  return readdirSync(dir)
    .filter((f) => /\.ya?ml$/.test(f))
    .sort()
    .map((f) => ({ file: `.github/workflows/${f}`, text: readFileSync(path.join(dir, f), 'utf8') }));
}

// Commands that look like fmt / clippy -D warnings / cargo test but cannot fail a run
// (see analyzeJob). workflows: [{ file, text }]. Each finding names file, line, job, step, reason.
export function bypassFindings(workflows) {
  const found = [];
  for (const { file, text } of workflows) {
    for (const job of parseJobs(text)) {
      for (const b of analyzeJob(job).bypass) {
        found.push({
          file,
          line: job.headerLine + 1 + b.index,
          job: job.name,
          step: b.step,
          kind: b.kind,
          reason: b.reason,
        });
      }
    }
  }
  return found;
}

// Returns { fmt, tests, bypass }: the fmt/clippy rule, the test rule and the bypass check,
// all over the same manifests and workflows.
export function runOnRepo(root) {
  const manifests = trackedCargoManifests(gitTrackedFiles(root));
  const workflowFiles = readWorkflowFiles(root);
  const workflowTexts = workflowFiles.map((w) => w.text);
  const rustFiles = gitTrackedRustFiles(root);
  const readText = (f) => readFileSync(path.join(root, f), 'utf8');
  return {
    fmt: checkCoverage({ manifests, workflowTexts }),
    tests: checkTestCoverage({
      crates: testCrates(manifests, rustFiles, readText),
      workflowTexts,
    }),
    bypass: bypassFindings(workflowFiles),
  };
}

// English output for the bypass check (new code, see tools/i18n KOD-EN check).
function formatBypass(findings) {
  const lines = [];
  for (const b of findings) {
    lines.push(
      `BYPASS    ${b.file}:${b.line} job=${b.job} step="${b.step}" ${b.kind} - ${b.reason}`,
    );
  }
  lines.push(`bypass total: ${findings.length}`);
  return lines.join('\n');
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
  process.stdout.write(
    formatResult(result.fmt) + '\n' + formatTestResult(result.tests) + '\n' + formatBypass(result.bypass) + '\n',
  );
  const failed =
    [result.fmt, result.tests].some((r) => r.uncovered.length > 0 || r.stale.length > 0) ||
    result.bypass.length > 0;
  return failed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}

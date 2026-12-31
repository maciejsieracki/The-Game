#!/usr/bin/env node
// ignorowane-testy.mjs - guard and runner for the #[ignore] tests of the gpu3d
// feature of src-tauri and of the renderer crate.
// Topic: R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225.
//
// Guard (default, --straznik), no build needed:
//   - every #[ignore] in src-tauri/src and rust-port/renderer (*.rs) must give a
//     reason, #[ignore = "..."], and must have an entry in the list
//     tools/ignorowane-testy-lista.json;
//   - the attribute is found also when it shares a line with other attributes
//     (`#[test] #[ignore = "x"]`); a conditional `#[cfg_attr(..., ignore)]` is red,
//     because its reason cannot be checked;
//   - every list entry must still match an #[ignore] in the source (a removed
//     test or a removed attribute turns the guard red). A test is recognised by
//     its file and its fn name only: moving it inside the file (a line added above
//     it, for example by another team) does not turn the guard red;
//   - the list itself must be valid (ids unique, fields present, known crate
//     and feature values).
//
// Runner (--uruchom), needs cargo and a GPU adapter (Mesa lavapipe in CI):
//   - each group of entries (crate, feature, target, profile) is built once with
//     `cargo test --no-run --message-format=json`; the test binary is taken from
//     that JSON;
//   - each listed test then runs alone: the binary itself with
//     `--ignored --exact <full name>`, one process per test, with a time limit per
//     test. Cargo is not in the timed step, so the times are test times only;
//   - all tests run even when one of them fails;
//   - a test is green only when its own output shows `running 1 test` and
//     `test result: ok. 1 passed; 0 failed`, and no SKIPPED line is printed
//     (a missing adapter prints SKIPPED, and a filter that matches nothing
//     prints `running 0 tests`; both are red);
//   - the runner sets REQUIRE_GPU=1, so the helpers that check that variable
//     fail instead of skipping;
//   - each test writes its own section (table row and measurement lines, no
//     thresholds) to stdout and, when set, to $GITHUB_STEP_SUMMARY as soon as it
//     ends, and a "running now" line before it starts, so a run cut off by a time
//     limit still names the test that was running.
//
// Usage (the flags are fixed: the workflow calls them):
//   node tools/ignorowane-testy.mjs [--straznik] [--root <repo dir>]
//   node tools/ignorowane-testy.mjs --uruchom [--root <repo dir>] [--grupa <klucz>] [--tylko <id>]
//   node tools/ignorowane-testy.mjs --grupy [--root <repo dir>]
// The guard also checks the time budget of the manual job (job ignorowane in the
// workflow): every build group must fit in its timeout-minutes with its build and
// the setup reserve. --grupy prints the build group keys as a JSON array; the guard checks that the
// matrix of the workflow names the same keys.
// Exit: --straznik 0 = ok, 1 = violation, 2 = configuration or IO error;
//       --uruchom  0 = every listed test green, 1 = at least one test red
//                  (its name is printed), 2 = configuration error (including an
//                  unknown or missing --tylko or --grupa value: an empty run is never green).
//
// No external dependencies.

import { spawnSync } from 'node:child_process';
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// File names, workflow job name and JSON keys are data shared with the list file and
// the workflow, so their values stay as they are; only the JS names are English.
export const LIST_FILE = 'tools/ignorowane-testy-lista.json';
export const RUST_DIRS = ['src-tauri/src', 'rust-port/renderer'];
const SKIPPED_DIRS = new Set(['target', '.target', 'node_modules', 'dist']);
const ALLOWED_CRATES = new Set(['src-tauri', 'rust-port/renderer']);
const ALLOWED_FEATURES = new Set(['', 'gpu3d', 'gpu']);
const ALLOWED_PROFILES = new Set(['dev', 'release']);
const SECONDS_MAX = 3600;
// Time limit of one test-binary build (cargo test --no-run). A build that hangs
// turns into a FAIL of its group, so the other groups still run.
export const BUILD_LIMIT_SECONDS = 3600;
// The workflow that runs the manual job, and the job whose time budget the guard checks.
export const WORKFLOW_FILE = '.github/workflows/tauri-gpu3d.yml';
export const JOB_IGNOROWANE = 'ignorowane';
// Reserve for the steps before the build (checkout, Node, apt install, Rust install).
// Estimate, not a measurement: GitHub puts no cap on these steps.
export const SETUP_RESERVE_SECONDS = 3600;
// Fields of one list entry, named in the guard message for a new #[ignore].
// The "opis" text at the top of the list explains each field.
export const ENTRY_FIELDS = [
  'id', 'crate', 'plik', 'funkcja', 'pelnaNazwa', 'cel', 'feature', 'profil',
  'powod', 'dzial', 'gpu', 'zapisuje', 'srodowisko', 'limitSekund', 'opis',
];
// Measurement lines kept per test in the Step Summary; the rest is counted in a marker.
export const MEASUREMENT_LINE_LIMIT = 80;

const FN_LINE = /\bfn\s+([A-Za-z_]\w*)\s*[(<]/;

// Splits the attributes at the start of one trimmed line: `#[a] #[b = "x"] rest`
// gives attributes ['a', 'b = "x"'] and rest 'rest'. A line that does not start
// with an attribute gives attributes [] and rest = the whole line. An attribute
// that does not close on this line is left in rest (treated as code).
export function readAttributes(t) {
  const attributes = [];
  let pos = 0;
  while (t.startsWith('#[', pos)) {
    let depth = 0;
    let inString = false;
    let end = -1;
    for (let j = pos + 1; j < t.length; j++) {
      const c = t[j];
      if (c === '"' && t[j - 1] !== '\\') inString = !inString;
      else if (!inString && c === '[') depth++;
      else if (!inString && c === ']') {
        depth--;
        if (depth === 0) {
          end = j;
          break;
        }
      }
    }
    if (end === -1) break;
    attributes.push(t.slice(pos + 2, end).trim());
    pos = end + 1;
    while (t[pos] === ' ') pos++;
  }
  return { attributes, rest: t.slice(pos).trim() };
}

// The ignore attribute named by one attribute text, or null.
// form 'ignore': `ignore` or `ignore = "reason"` (reason is the reason or null).
// form 'cfg_attr': `cfg_attr(..., ignore)`; its reason cannot be checked, so the
// guard refuses it.
function classifyAttribute(text) {
  const m = /^ignore(?:\s*=\s*"((?:[^"\\]|\\.)*)")?$/.exec(text);
  if (m) return { reason: m[1] ?? null, form: 'ignore' };
  if (/^cfg_attr\s*\(/.test(text) && /\bignore\b/.test(text)) return { reason: null, form: 'cfg_attr' };
  return null;
}

// Finds every #[ignore] in one Rust source text. Returns
// [{ plik, line, name, reason, form }]; name is null when no fn follows the
// attribute, reason is null for a bare #[ignore].
export function findIgnored(text, plik) {
  const lines = text.split('\n');
  const found = [];
  let pending = null;
  const close = (name) => {
    found.push({ plik, line: pending.line, name, reason: pending.reason, form: pending.form });
    pending = null;
  };
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (t === '' || t.startsWith('//')) continue;
    const { attributes, rest } = readAttributes(t);
    const ign = attributes.map(classifyAttribute).find((x) => x !== null);
    if (ign) {
      if (pending !== null) close(null);
      pending = { line: i + 1, reason: ign.reason, form: ign.form };
    }
    // Attribute-only lines (#[ignore], #[test], #[allow(...)]) wait for the fn line.
    if (attributes.length > 0 && rest === '') continue;
    if (pending !== null) {
      const fn = FN_LINE.exec(rest);
      close(fn ? fn[1] : null);
    }
  }
  if (pending !== null) close(null);
  return found;
}

// Validates the list shape. Returns a list of problem strings (empty = valid).
export function checkList(list) {
  const problems = [];
  if (!Array.isArray(list) || list.length === 0) {
    return ['the list must be a non-empty array of entries'];
  }
  const ids = new Set();
  for (const [n, e] of list.entries()) {
    const where = `entry ${n + 1} (${e?.id ?? 'no id'})`;
    if (typeof e?.id !== 'string' || e.id === '') problems.push(`${where}: missing id`);
    else if (ids.has(e.id)) problems.push(`${where}: duplicate id`);
    else ids.add(e.id);
    for (const field of ['plik', 'funkcja', 'pelnaNazwa', 'powod', 'dzial']) {
      if (typeof e?.[field] !== 'string' || e[field].trim() === '') problems.push(`${where}: missing field ${field}`);
    }
    if (!ALLOWED_CRATES.has(e?.crate)) problems.push(`${where}: crate not in ${[...ALLOWED_CRATES].join(', ')}`);
    if (!ALLOWED_FEATURES.has(e?.feature ?? '')) problems.push(`${where}: feature not in the allowed set`);
    if (!ALLOWED_PROFILES.has(e?.profil)) problems.push(`${where}: profil must be dev or release`);
    if (e?.cel !== 'lib' && !(typeof e?.cel === 'string' && /^test:[A-Za-z_][\w]*$/.test(e.cel))) {
      problems.push(`${where}: cel must be "lib" or "test:<test file name>"`);
    }
    if (!Number.isInteger(e?.limitSekund) || e.limitSekund <= 0 || e.limitSekund > SECONDS_MAX) {
      problems.push(`${where}: limitSekund must be an integer in 1..${SECONDS_MAX}`);
    }
    if (typeof e?.gpu !== 'boolean') problems.push(`${where}: field gpu must be true or false`);
    if (!Array.isArray(e?.srodowisko) || e.srodowisko.some((x) => typeof x !== 'string' || x.trim() === '')) {
      problems.push(`${where}: field srodowisko must be an array of strings (environment variables and files read or written by the test; empty array when none)`);
    }
  }
  return problems;
}

// Compares the #[ignore] found in the source with the list. Returns problems.
export function compareWithList(found, list) {
  const problems = [];
  const inList = new Map();
  for (const e of list) {
    const key = `${e.plik}::${e.funkcja}`;
    if (inList.has(key)) problems.push(`duplicate list entry: ${key}`);
    inList.set(key, e);
  }
  const inCode = new Map();
  let named = 0;
  for (const z of found) {
    const where = `${z.plik}:${z.line}`;
    if (z.name === null) {
      problems.push(`${where}: #[ignore] is not in front of a fn`);
      continue;
    }
    named++;
    if (z.form === 'cfg_attr') {
      problems.push(`${where}: ${z.name}: #[cfg_attr(..., ignore)] is not supported, use #[ignore = "..."]`);
    } else if (z.reason === null || z.reason.trim() === '') {
      problems.push(`${where}: ${z.name}: missing reason in #[ignore = "..."]`);
    }
    const key = `${z.plik}::${z.name}`;
    // Two #[ignore] fns with one name in one file cannot be told apart by name (the
    // runner selects by name with --exact), so both are red. The second one must not
    // silently replace the first in the map (round-3 objection 1).
    if (inCode.has(key)) {
      const first = inCode.get(key);
      problems.push(`${where}: ${z.name}: test name ambiguous in file (second #[ignore] with the same name, first at line ${first.line})`);
      continue;
    }
    inCode.set(key, z);
    if (!inList.has(key)) problems.push(
      `${where}: ${z.name}: #[ignore] not in ${LIST_FILE}. Add an entry to the "testy" array in that file, fields: ${ENTRY_FIELDS.join(', ')}`,
    );
  }
  for (const [key, e] of inList) {
    const z = inCode.get(key);
    if (!z) {
      problems.push(`${e.id}: ${key}: list entry without #[ignore] in the code (test removed or attribute dropped)`);
    }
  }
  // Count check: every #[ignore] with a name is one list entry, and the other way round.
  if (named !== list.length) {
    problems.push(`number of #[ignore] with a name in the source (${named}) differs from the number of list entries (${list.length})`);
  }
  return problems;
}

// Reads the result of one single-test run. `code` is the exit code (124 = killed by
// timeout), `timedOut` is set when the runner had to kill it.
export function judgeResult({ code, stdout = '', stderr = '', limitSekund, timedOut = false, real = null }) {
  const text = `${stdout}\n${stderr}`;
  // A test that ignores SIGTERM is killed by `timeout --kill-after` with SIGKILL and
  // exits 137. 137 also means an OOM kill, so it counts as a timeout only when the
  // run took the whole limit (real time is measured around the timeout command).
  const hitLimit = code === 137 && real !== null && real >= limitSekund;
  if (timedOut || code === 124 || hitLimit) return { result: 'TIMEOUT', reason: `limit ${limitSekund} s` };
  if (code !== 0) return { result: 'FAIL', reason: `exit code ${code}` };
  if (/SKIPPED/.test(text)) {
    return { result: 'FAIL', reason: 'SKIPPED in output (no GPU adapter or the test was skipped)' };
  }
  if (/^running 0 tests?$/m.test(stdout)) return { result: 'FAIL', reason: 'zero tests ran (bad filter)' };
  if (!/^running 1 test$/m.test(stdout)) return { result: 'FAIL', reason: 'not exactly one test ran' };
  if (!/^test result: ok\. 1 passed; 0 failed;/m.test(stdout)) {
    return { result: 'FAIL', reason: 'no "ok. 1 passed; 0 failed" result line' };
  }
  return { result: 'OK', reason: '' };
}

// Picks the one test binary from the output of `cargo test --no-run
// --message-format=json`. Zero or several test binaries is a build failure of the group.
export function pickTestBinary(text) {
  const binaries = [];
  for (const line of String(text ?? '').split('\n')) {
    const t = line.trim();
    if (!t.startsWith('{')) continue;
    let obj;
    try {
      obj = JSON.parse(t);
    } catch {
      continue;
    }
    if (obj.reason === 'compiler-artifact' && obj.profile?.test === true && typeof obj.executable === 'string') {
      binaries.push(obj.executable);
    }
  }
  if (binaries.length !== 1) {
    return { error: `expected exactly one test binary (found ${binaries.length})` };
  }
  return { binary: binaries[0] };
}

// Runs every entry and records each result. A failure or an exception in one test
// never stops the others. `deps.build(e)` builds the test binary of the group of
// `e` once, before its first test; `deps.runTest(e, binary)` runs one test.
// Optional hooks: `deps.before(e)` before a test starts, `deps.onResult(r)` after its
// result is recorded (the runner writes the Step Summary section there).
export function runAll(list, deps) {
  const results = [];
  const built = new Map();
  for (const e of list) {
    const group = buildGroupKey(e);
    if (!built.has(group)) built.set(group, buildGroup(e, deps));
    const { error, binary } = built.get(group);
    let r;
    if (error !== null) {
      r = { e, result: 'FAIL', reason: error, stdout: '', stderr: '', real: null, user: null };
    } else {
      // The "running now" line is written after the build, right before the test starts,
      // so it never claims a test is running while cargo is still compiling.
      deps.before?.(e);
      let raw;
      try {
        raw = deps.runTest(e, binary);
      } catch (err) {
        raw = { code: 1, stdout: '', stderr: String(err?.message ?? err), real: null, user: null };
      }
      const judged = judgeResult({ ...raw, limitSekund: e.limitSekund });
      r = {
        e,
        ...judged,
        stdout: raw.stdout ?? '',
        stderr: raw.stderr ?? '',
        real: raw.real ?? null,
        user: raw.user ?? null,
      };
    }
    results.push(r);
    deps.onResult?.(r);
  }
  return results;
}

// Builds one group. Returns { error, binary }: error is null when the group has a test binary.
function buildGroup(e, deps) {
  let build;
  try {
    build = deps.build(e);
  } catch (err) {
    build = { code: 1, stdout: '', stderr: String(err?.message ?? err) };
  }
  if (build.code !== 0) {
    return { error: `build failed (exit code ${build.code}): ${tail(build.stderr)}`, binary: null };
  }
  const found = pickTestBinary(build.stdout);
  if (found.error) return { error: found.error, binary: null };
  return { error: null, binary: found.binary };
}

export function buildGroupKey(e) {
  return [e.crate, e.feature || '-', e.cel, e.profil].join('|');
}

// Build groups in the order of their first entry. Each group is one matrix job of the
// workflow, so every entry runs in exactly one job (its group is its build key).
export function planGroups(list) {
  return [...new Set(list.map(buildGroupKey))];
}

// Worst case of one group: the time limit of each of its tests plus one capped build.
export function groupBudget(list, key) {
  const sum = list
    .filter((e) => buildGroupKey(e) === key)
    .reduce((acc, e) => acc + e.limitSekund, 0);
  return sum + BUILD_LIMIT_SECONDS;
}

// Reads one top-level job of a workflow file (job key at 2 spaces, properties at 4).
// Returns { limitMinutes, block } or { error }.
export function readJob(ymlText, name) {
  const lines = ymlText.split('\n');
  const start = lines.findIndex((l) => l === `  ${name}:`);
  if (start === -1) return { error: `job ${name} not found in ${WORKFLOW_FILE}` };
  const block = [];
  for (let i = start + 1; i < lines.length && !/^  [A-Za-z0-9_-]+:\s*$/.test(lines[i]); i++) {
    block.push(lines[i]);
  }
  const hit = block.map((l) => /^    timeout-minutes:\s*(\d+)\s*(#.*)?$/.exec(l)).find(Boolean);
  if (!hit) return { error: `job ${name}: no timeout-minutes in ${WORKFLOW_FILE}` };
  return { limitMinutes: Number(hit[1]), block: block.join('\n') };
}

// The time budget of the manual job: every group must fit in its timeout with its
// build and the setup reserve. A red result names the group and the numbers.
export function checkTimeBudgets(list, ymlText) {
  const job = readJob(ymlText, JOB_IGNOROWANE);
  if (job.error) return [job.error];
  const problems = [];
  if (!job.block.includes('--uruchom --grupa')) {
    problems.push(`job ${JOB_IGNOROWANE}: the run step must select one build group with --uruchom --grupa`);
  }
  const limitSekund = job.limitMinutes * 60;
  for (const key of planGroups(list)) {
    const total = groupBudget(list, key) + SETUP_RESERVE_SECONDS;
    if (total > limitSekund) {
      problems.push(`group ${key}: timeout-minutes ${job.limitMinutes} is too short: tests + build + setup reserve = ${total} s, limit ${limitSekund} s`);
    }
  }
  return problems;
}

// The matrix of the manual job is a static list of the build groups. Each group must
// appear in it exactly once, and the list must not name a group that is not in the list.
export function checkMatrix(list, ymlText) {
  const job = readJob(ymlText, JOB_IGNOROWANE);
  if (job.error) return [job.error];
  const hit = /^\s+grupa:\s*(\[[^\]]*\])/m.exec(job.block);
  if (!hit) return [`job ${JOB_IGNOROWANE}: strategy.matrix.grupa must be a static list of build groups`];
  let matrix;
  try {
    matrix = JSON.parse(hit[1]);
  } catch (err) {
    return [`job ${JOB_IGNOROWANE}: strategy.matrix.grupa is not a JSON list: ${err.message}`];
  }
  const expected = planGroups(list);
  const problems = [];
  for (const key of expected) {
    const count = matrix.filter((k) => k === key).length;
    if (count !== 1) problems.push(`group ${key}: the matrix names it ${count} times, it must be named exactly once`);
  }
  for (const key of matrix) {
    if (!expected.includes(key)) problems.push(`matrix group ${key} is not a build group of the list`);
  }
  return problems;
}

// `--grupa <klucz>` narrows the run to one build group (keys from --grupy). A missing or
// unknown key is an error: an empty run must never look green.
export function filterGroup(list, args) {
  const i = args.indexOf('--grupa');
  if (i === -1) return { selected: list };
  const key = args[i + 1];
  if (key === undefined || key.startsWith('--')) {
    return { error: 'ignorowane-testy: --grupa needs a group key (see --grupy)' };
  }
  const selected = list.filter((e) => buildGroupKey(e) === key);
  if (selected.length === 0) {
    return { error: `ignorowane-testy: --grupa ${key}: no such group (available: ${planGroups(list).join(', ')})` };
  }
  return { selected };
}

// The cargo arguments that build the test binary of an entry (mode 'build') or
// select it for a check (mode 'run'; the runner itself runs the binary, not cargo).
export function cargoArgs(e, { mode }) {
  const args = ['cargo', 'test', '--locked'];
  if (e.profil === 'release') args.push('--release');
  if (e.feature) args.push('--features', e.feature);
  args.push(...(e.cel === 'lib' ? ['--lib'] : ['--test', e.cel.slice('test:'.length)]));
  if (mode === 'build') args.push('--no-run', '--message-format=json');
  return args;
}

// The arguments of the test binary: one test by its full name, with its own output.
export function binaryArgs(e, binary) {
  return [binary, '--ignored', '--exact', e.pelnaNazwa, '--nocapture', '--test-threads=1'];
}

// `--tylko <id>` narrows the run to one listed test. A missing or unknown id is an
// error: an empty run must never look green.
export function selectTests(list, args) {
  const i = args.indexOf('--tylko');
  if (i === -1) return { selected: list };
  const id = args[i + 1];
  if (id === undefined || id.startsWith('--')) {
    return { error: 'ignorowane-testy: --tylko needs a test id from the list (e.g. --tylko T01)' };
  }
  const selected = list.filter((e) => e.id === id);
  if (selected.length === 0) {
    return { error: `ignorowane-testy: --tylko ${id}: no such id in the list (available: ${list.map((e) => e.id).join(', ')})` };
  }
  return { selected };
}

// Header of the Step Summary (or of the run log).
export function summaryHeader() {
  return [
    '## #[ignore] tests gpu3d and renderer (manual run)',
    '',
    'Each test runs on its own. Its section is appended when the test ends, so an interrupted run shows what was done and what was running. Real and user time in seconds; the build is before the clock starts. Measurements without thresholds.',
    '',
  ].join('\n') + '\n';
}

// Line written before a test starts: if the run is cut off, it names the test that was running.
export function testStartLine(e) {
  return `Running now: ${e.id} \`${e.pelnaNazwa}\` (limit ${e.limitSekund} s)\n\n`;
}

// The measurement text of one output line, or null for a cargo/libtest status line.
// With --nocapture libtest prints `test <name> ... ` before the test's own println!,
// so a measurement can share a line with that prefix: only the prefix is dropped.
export function measurementLine(line) {
  let t = line.trim();
  const prefix = /^test \S+ \.\.\. (.*)$/.exec(t);
  if (prefix) t = prefix[1].trim();
  if (t === '' || /^(ok|FAILED|ignored)$/.test(t)) return null;
  if (/^(running |test result|Finished|Running |Compiling |Blocking |TIME real )/.test(t)) return null;
  return t;
}

// The libtest lines that prove one run: the count line (`running 1 test` is the
// green case) and the result line (`test result: ok. 1 passed; 0 failed; ...`).
// They are the same lines judgeResult reads, shown in the section so the Step Summary
// carries the proof, not only the verdict.
export function proofLines(stdout) {
  return String(stdout ?? '')
    .split('\n')
    .map((l) => l.replace(/\r$/, '').trim())
    .filter((l) => /^running \d+ tests?$/.test(l) || /^test result: /.test(l));
}

// Section of one finished test: result row, then the libtest proof lines, then its
// measurement lines (no thresholds).
export function testSection(r) {
  const lines = [];
  lines.push(`### ${r.e.id} \`${r.e.pelnaNazwa}\`: ${r.result}`);
  lines.push('');
  lines.push('| result | real s | user s | reason |');
  lines.push('|---|---|---|---|');
  lines.push(`| ${r.result} | ${fmt(r.real)} | ${fmt(r.user)} | ${r.reason || '-'} |`);
  lines.push('');
  const proof = proofLines(r.stdout);
  lines.push('Proof of the run (libtest lines from the test output):');
  lines.push('');
  lines.push('```text');
  lines.push(...(proof.length ? proof : ['(no "running" or "test result" lines in the test output)']));
  lines.push('```');
  lines.push('');
  // Tests print measurements with println! (stdout) or eprintln! (stderr), so both
  // streams are read.
  const all = `${r.stdout}\n${r.stderr}`
    .split('\n')
    .map(measurementLine)
    .filter((l) => l !== null);
  const measurements = all.slice(0, MEASUREMENT_LINE_LIMIT);
  const cut = all.length - measurements.length;
  if (cut > 0) measurements.push(`(cut ${cut} measurement lines, limit ${MEASUREMENT_LINE_LIMIT} per test)`);
  lines.push(`<details><summary>${r.e.id} ${r.e.funkcja}: ${r.result}</summary>`);
  lines.push('');
  lines.push('```text');
  lines.push(...(measurements.length ? measurements : ['(no measurement lines)']));
  lines.push('```');
  lines.push('</details>');
  return lines.join('\n') + '\n';
}

// Closing lines: the count of green tests and the names of the red ones.
export function finalSummary(results) {
  const green = results.filter((r) => r.result === 'OK').length;
  const lines = [];
  lines.push(`Result: ${green} of ${results.length} green.`);
  lines.push('');
  const red = results.filter((r) => r.result !== 'OK');
  if (red.length === 0) {
    lines.push('Failing tests: 0.');
  } else {
    lines.push(`Failing tests (${red.length}):`);
    for (const r of red) lines.push(`- ${r.e.id} \`${r.e.pelnaNazwa}\`: ${r.result}, ${r.reason} (owner ${r.e.dzial})`);
  }
  return lines.join('\n') + '\n';
}

// The whole Step Summary as one text (header, one section per test, closing lines).
export function formatSummary(results) {
  return summaryHeader() + results.map(testSection).join('\n') + '\n' + finalSummary(results);
}

function fmt(x) {
  return x === null || x === undefined ? '-' : x.toFixed(1);
}

function tail(text, n = 12) {
  return String(text ?? '').trim().split('\n').slice(-n).join(' | ');
}

// Reads `TIME real X user Y sys Z` (bash `time` with TIMEFORMAT) from stderr.
export function readTime(stderr) {
  const m = /^TIME real ([\d.]+) user ([\d.]+) sys ([\d.]+)$/m.exec(String(stderr ?? ''));
  return m ? { real: Number(m[1]), user: Number(m[2]) } : { real: null, user: null };
}

export function findFiles(dir, extension = '.rs') {
  const out = [];
  const walk = (current) => {
    for (const ent of readdirSync(current, { withFileTypes: true })) {
      if (ent.isDirectory()) {
        if (!SKIPPED_DIRS.has(ent.name)) walk(path.join(current, ent.name));
      } else if (ent.isFile() && ent.name.endsWith(extension)) {
        out.push(path.join(current, ent.name));
      }
    }
  };
  walk(dir);
  return out.sort();
}

// The list file is an object; the entries are its `testy` array.
function loadList(root) {
  const text = readFileSync(path.join(root, LIST_FILE), 'utf8');
  const data = JSON.parse(text);
  if (!data || !Array.isArray(data.testy)) throw new Error(`missing "testy" array in ${LIST_FILE}`);
  return data.testy;
}

export function guard(root) {
  let list;
  try {
    list = loadList(root);
  } catch (err) {
    return { code: 2, lines: [`ignorowane-testy: error: cannot read ${LIST_FILE}: ${err.message}`] };
  }
  const listProblems = checkList(list);
  if (listProblems.length > 0) {
    return { code: 1, lines: listProblems.map((p) => `ignorowane-testy: ${p}`) };
  }
  const found = [];
  for (const dir of RUST_DIRS) {
    for (const file of findFiles(path.join(root, dir))) {
      const rel = path.relative(root, file).split(path.sep).join('/');
      found.push(...findIgnored(readFileSync(file, 'utf8'), rel));
    }
  }
  if (found.length === 0) {
    return { code: 2, lines: ['ignorowane-testy: error: no #[ignore] found in the source (wrong path?)'] };
  }
  const problems = compareWithList(found, list);
  if (problems.length > 0) {
    return { code: 1, lines: problems.map((p) => `ignorowane-testy: ${p}`) };
  }
  let ymlText;
  try {
    ymlText = readFileSync(path.join(root, WORKFLOW_FILE), 'utf8');
  } catch (err) {
    return { code: 2, lines: [`ignorowane-testy: error: cannot read ${WORKFLOW_FILE}: ${err.message}`] };
  }
  const ymlProblems = [...checkMatrix(list, ymlText), ...checkTimeBudgets(list, ymlText)];
  if (ymlProblems.length > 0) {
    return { code: 1, lines: ymlProblems.map((p) => `ignorowane-testy: ${p}`) };
  }
  return {
    code: 0,
    lines: [`ignorowane-testy: OK: ${found.length} #[ignore] in the source, ${list.length} list entries, all with a reason`],
  };
}

// Turns the spawnSync result of one build into { code, stdout, stderr }. A build cut
// off by its time limit gets exit code 124 (the same as a timed-out test) and a
// named reason, so the group is red with a readable cause.
export function buildResult(r, limitSekund = BUILD_LIMIT_SECONDS) {
  if (r.error?.code === 'ETIMEDOUT') {
    return { code: 124, stdout: r.stdout ?? '', stderr: `build time limit of ${limitSekund} s exceeded` };
  }
  return { code: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

// Real runner: spawns cargo (build) and the test binaries (tests). Only used from main().
function runReal(root, selected, { before, onResult }) {
  const env = { ...process.env, REQUIRE_GPU: '1' };
  const deps = {
    before,
    onResult,
    build(e) {
      const [cmd, ...args] = cargoArgs(e, { mode: 'build' });
      const r = spawnSync(cmd, args, {
        cwd: path.join(root, e.crate),
        env,
        encoding: 'utf8',
        maxBuffer: 1 << 28,
        timeout: BUILD_LIMIT_SECONDS * 1000,
      });
      return buildResult(r);
    },
    runTest(e, binary) {
      // $1 = time limit in seconds, the rest is the test binary and its arguments.
      // `time` writes the TIME line to stderr; timeout exits 124 when it kills the command.
      const script = 'TIMEFORMAT="TIME real %R user %U sys %S"; limit="$1"; shift; time timeout --kill-after=30 "$limit" "$@"';
      const r = spawnSync(
        'bash',
        ['-c', script, 'bash', String(e.limitSekund), ...binaryArgs(e, binary)],
        {
          cwd: path.join(root, e.crate),
          env,
          encoding: 'utf8',
          maxBuffer: 1 << 28,
          timeout: (e.limitSekund + 120) * 1000,
        },
      );
      const time = readTime(r.stderr);
      return {
        code: r.status,
        stdout: r.stdout ?? '',
        stderr: r.stderr ?? '',
        timedOut: r.signal !== null && r.status === null,
        ...time,
      };
    },
  };
  return runAll(selected, deps);
}

export function main(argv, { root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') } = {}) {
  const args = argv;
  const indexOf = (flag) => args.indexOf(flag);
  if (indexOf('--root') !== -1) root = path.resolve(args[indexOf('--root') + 1]);
  if (args.includes('--grupy')) {
    let list;
    try {
      list = loadList(root);
    } catch (err) {
      process.stderr.write(`ignorowane-testy: error: ${err.message}\n`);
      return 2;
    }
    const problems = checkList(list);
    if (problems.length > 0) {
      for (const p of problems) process.stderr.write(`ignorowane-testy: ${p}\n`);
      return 2;
    }
    process.stdout.write(JSON.stringify(planGroups(list)) + '\n');
    return 0;
  }
  if (args.includes('--uruchom')) {
    let list;
    try {
      list = loadList(root);
    } catch (err) {
      process.stderr.write(`ignorowane-testy: error: ${err.message}\n`);
      return 2;
    }
    const problems = checkList(list);
    if (problems.length > 0) {
      for (const p of problems) process.stderr.write(`ignorowane-testy: ${p}\n`);
      return 2;
    }
    const group = filterGroup(list, args);
    if (group.error) {
      process.stderr.write(`${group.error}\n`);
      return 2;
    }
    const choice = selectTests(group.selected, args);
    if (choice.error) {
      process.stderr.write(`${choice.error}\n`);
      return 2;
    }
    const summaryFile = process.env.GITHUB_STEP_SUMMARY;
    const emit = (text) => {
      process.stdout.write(text);
      if (summaryFile) appendFileSync(summaryFile, text);
    };
    emit(summaryHeader());
    const results = runReal(root, choice.selected, {
      before: (e) => emit(testStartLine(e)),
      onResult: (r) => emit(testSection(r)),
    });
    emit(finalSummary(results));
    const red = results.filter((r) => r.result !== 'OK');
    for (const r of red) process.stderr.write(`ignorowane-testy: RED ${r.e.id} ${r.e.pelnaNazwa}: ${r.result}, ${r.reason}\n`);
    return red.length > 0 ? 1 : 0;
  }
  const result = guard(root);
  for (const l of result.lines) (result.code === 0 ? process.stdout : process.stderr).write(l + '\n');
  return result.code;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  process.exitCode = main(process.argv.slice(2));
}

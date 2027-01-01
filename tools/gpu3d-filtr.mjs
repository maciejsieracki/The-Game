#!/usr/bin/env node
// Local gpu3d test gate (R-CLAUDE-D5-BRAMKI-GPU3D-LOKALNIE-20261230).
//
// Runs the gpu3d tests of src-tauri (cargo test --features gpu3d, serial, REQUIRE_GPU=1) for the
// modules that the changed files can affect, the way tauri-gpu3d.yml runs the full set in CI.
//
// Selection rule (pure function selectTests, tested in tools/gpu3d-filtr.test.mjs):
//   1. A file under src-tauri/ that is not a gpu3d module (Cargo files, lib.rs, bridge code,
//      frontend-v2 files the tests read) selects the whole set.
//   2. A file under rust-port/, locales/, the CI workflow, its apt script or gpu3d-czasy.mjs
//      selects the whole set (path dependencies and CI inputs of the test binary).
//   3. Anything under src-tauri/src/gpu3d/testdata/ selects the whole set (test data).
//   4. A shared module (SHARED_MODULES: mod, scene, runtime, pacing, surface, present, recovery,
//      camera) selects the whole set.
//   5. Any other gpu3d module X: if another src-tauri source names X (word match, declarations
//      "mod X;" excluded), the whole set is selected. If another gpu3d module names X, the whole
//      set is selected too: the measured graph is dense, the transitive closure of a module used
//      by others reaches almost every module, so no narrower filter is safe. Only a module that
//      nothing else names selects its own filter; in this repo that is the test-only modules
//      e2e_tests, resize_leak_tests and siege_tests. Cost: in this repo rule 5 selects the whole
//      set for 26 of the 29 modules, so a local run is usually the full set (about 12 minutes
//      with a cold build, see the gate note in tools/bramki-przed-push.map.json).
//   6. Any other file selects nothing (the gate says so and runs no cargo).
// The filter of a module is "gpu3d::X::": every test of that module has that path prefix.
// Known residual risk: a dependency with no module name in the source text (a trait method or an
// inferred type reached from another module without a path through the defining module) is not
// seen by the word match. The gate accepts this; CI runs the whole set.
//
// Result (exit code): 0 green (the log shows passed tests and no SKIPPED line), 1 red (cargo
// failed), 3 not checked (no adapter, SKIPPED, 0 tests run, no test result line, no cargo, a run
// cut by the time limit, or no e2e adapter name for a run that includes the e2e test). Never green
// without evidence.
//
// Usage:  node tools/gpu3d-filtr.mjs --baza <sha> [--plan] [--cel-cargo <dir>]
//   --baza <sha>      base commit: changed files are read against it (the gate passes {BAZA})
//   --plan            print the selection and the command only, run nothing
//   --cel-cargo <dir> CARGO_TARGET_DIR for the run (kept afterwards). Without it, a CARGO_TARGET_DIR
//                     set by the caller is used (bramki-przed-push.mjs sets it); only when neither
//                     is set does the run use a temporary directory, removed at the end (cold build,
//                     about 6 minutes).
// Tests: node --test tools/gpu3d-filtr.test.mjs

import { execFileSync, spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { createRunTracker, installAbortCleanup } from './sprzatanie-biegu.mjs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { changedFiles } from './bramki-przed-push.mjs';

export const GPU3D_DIR = 'src-tauri/src/gpu3d';
export const TESTDATA_DIR = `${GPU3D_DIR}/testdata`;
export const SHARED_MODULES = ['mod', 'scene', 'runtime', 'pacing', 'surface', 'present', 'recovery', 'camera'];
// Files outside src-tauri/ whose change alters the gpu3d test binary or the tests' inputs.
const INPUTS_OUTSIDE_SRC_TAURI = [
  /^rust-port\//,
  /^locales\//,
  /^\.github\/workflows\/tauri-gpu3d\.yml$/,
  /^\.github\/scripts\/apt-install\.sh$/,
  /^tools\/gpu3d-czasy\.mjs$/,
];
const REQUIRED_E2E_MODULE = 'e2e_tests';
export const EXIT_GREEN = 0;
export const EXIT_RED = 1;
export const EXIT_NOT_CHECKED = 3;
// The same limit as timeout-minutes of the gpu3d job in tauri-gpu3d.yml (30). A run cut by it is
// not checked, never red.
export const CARGO_TIMEOUT_MS = 30 * 60 * 1000;
// The three result labels are the gate contract (bramki-przed-push.mjs), kept as they are.
const LABELS = { green: 'ZIELONA', red: 'CZERWONA', 'not-checked': 'NIE SPRAWDZONO' };

export class UsageError extends Error {}

// Selection. `texts` maps a gpu3d module name (file base name without .rs) to its source text;
// `otherTexts` holds the texts of the other src-tauri sources (outside gpu3d) that may name a module.
// Returns { mode: 'none' | 'selected' | 'all', modules: string[], reasons: string[] }.
// A changed module gets its own filter only when nothing else names it (no other gpu3d module,
// no other src-tauri source). Otherwise the change can reach other tests, so the whole set runs.
export function selectTests(changed, texts, otherTexts = new Map()) {
  const reasons = [];
  const modules = new Set();
  let whole = false;
  for (const file of changed) {
    const reason = reasonForFile(file);
    if (reason === 'none') {
      continue;
    }
    if (reason === 'all') {
      whole = true;
      reasons.push(`${file}: input outside the gpu3d modules (compiled with the tests or read by them): whole set`);
      continue;
    }
    const name = reason.slice('module:'.length);
    if (SHARED_MODULES.includes(name)) {
      whole = true;
      reasons.push(`${file}: shared module ${name}: whole set`);
      continue;
    }
    if ([...otherTexts.values()].some((text) => namesModule(text, name))) {
      whole = true;
      reasons.push(`${file}: module ${name} is used outside gpu3d: whole set`);
      continue;
    }
    const users = closure(name, texts).length - 1;
    if (users > 0) {
      whole = true;
      reasons.push(`${file}: module ${name} is used by ${users} other gpu3d modules (directly or not): whole set`);
      continue;
    }
    modules.add(name);
    reasons.push(`${file}: module ${name} is used by no other module: filter gpu3d::${name}::`);
  }
  if (whole) {
    return { mode: 'all', modules: [], reasons };
  }
  if (modules.size === 0) {
    return { mode: 'none', modules: [], reasons };
  }
  return { mode: 'selected', modules: [...modules].sort(), reasons };
}

// What a single changed file selects: 'all', 'none', or 'module:<name>'.
export function reasonForFile(file) {
  const f = file.replaceAll('\\', '/');
  if (f.startsWith(`${TESTDATA_DIR}/`)) {
    return 'all';
  }
  if (f.startsWith(`${GPU3D_DIR}/`)) {
    const rest = f.slice(GPU3D_DIR.length + 1);
    if (!rest.includes('/') && rest.endsWith('.rs')) {
      return `module:${rest.slice(0, -'.rs'.length)}`;
    }
    return 'all';
  }
  if (f.startsWith('src-tauri/')) {
    return 'all';
  }
  if (INPUTS_OUTSIDE_SRC_TAURI.some((re) => re.test(f))) {
    return 'all';
  }
  return 'none';
}

// The module and every gpu3d module that names it (transitively), sorted.
export function closure(module, texts) {
  const result = new Set([module]);
  const queue = [module];
  while (queue.length > 0) {
    const target = queue.shift();
    for (const [name, text] of texts) {
      if (result.has(name) || !namesModule(text, target)) {
        continue;
      }
      result.add(name);
      queue.push(name);
    }
  }
  return [...result].sort();
}

// A module that names X in a declaration only ("pub mod X;" in mod.rs) does not depend on X's
// code, so those lines do not count; otherwise mod.rs would name every module.
const MODULE_DECLARATION = /^\s*(?:pub(?:\([^)]*\))?\s+)?mod\s+\w+\s*;\s*$/gm;

function namesModule(text, name) {
  return new RegExp(`\\b${name}\\b`).test(text.replace(MODULE_DECLARATION, ''));
}

// Filters for cargo test: one prefix per module; the whole set has none.
export function cargoFilters(selection) {
  if (selection.mode !== 'selected') {
    return [];
  }
  return selection.modules.map((m) => `gpu3d::${m}::`);
}

// Classifies one cargo run. `output` is stdout and stderr together; `code` is the exit code.
// Returns { status, code, reason }: status is 'green', 'red' or 'not-checked'.
export function classifyRun({ code, output, selection }) {
  const notChecked = (reason) => ({ status: 'not-checked', code: EXIT_NOT_CHECKED, reason });
  if (/SKIPPED/.test(output)) {
    return notChecked('SKIPPED in the log: no wgpu adapter, or a test was skipped (REQUIRE_GPU=1 did not hold)');
  }
  if (/GPU adapter required|no GPU adapter/.test(output)) {
    return notChecked('no GPU adapter (Mesa lavapipe): the test could not run');
  }
  if (code !== 0) {
    return { status: 'red', code: EXIT_RED, reason: `cargo test exited with code ${code}` };
  }
  const lines = [...output.matchAll(/^test result: (ok|FAILED)\. (\d+) passed/gm)];
  if (lines.length === 0) {
    return notChecked("no 'test result' line in the log (cargo did not finish the tests)");
  }
  const ran = lines.reduce((sum, m) => sum + Number(m[2]), 0);
  if (ran === 0) {
    return notChecked('0 tests run (the filter matched nothing, or the set has no tests)');
  }
  const needsE2e = selection.mode === 'all' || selection.modules.includes(REQUIRED_E2E_MODULE);
  if (needsE2e && !/e2e: name=/.test(output)) {
    return notChecked("no 'e2e: name=' line (adapter unknown) for a run that includes the e2e test");
  }
  return { status: 'green', code: EXIT_GREEN, reason: `tests run: ${ran}` };
}

// Combines the runs of one gate: any red run makes the gate red (a real failure is definitive),
// else any not-checked run makes it not checked, else it is green with all runs passed.
export function aggregateRuns(results) {
  if (results.length === 0) {
    return { status: 'not-checked', code: EXIT_NOT_CHECKED, reason: 'no test runs' };
  }
  const reasonsOf = (status) => results.filter((r) => r.status === status).map((r) => r.reason).join('; ');
  if (results.some((r) => r.status === 'red')) {
    return { status: 'red', code: EXIT_RED, reason: reasonsOf('red') };
  }
  if (results.some((r) => r.status === 'not-checked')) {
    return { status: 'not-checked', code: EXIT_NOT_CHECKED, reason: reasonsOf('not-checked') };
  }
  return { status: 'green', code: EXIT_GREEN, reason: results.map((r) => r.reason).join('; ') };
}

// Cargo arguments of one run (the same settings as tauri-gpu3d.yml).
export function cargoArgs(filters) {
  return ['test', '--locked', '--features', 'gpu3d', ...filters, '--', '--test-threads=1'];
}

// Environment of one run: the same build settings as tauri-gpu3d.yml, plus REQUIRE_GPU=1.
export function cargoEnv(targetDir, base = process.env) {
  return {
    ...base,
    REQUIRE_GPU: '1',
    // Pinned to Vulkan. tauri-gpu3d.yml sets no WGPU_BACKEND; the runner has only the lavapipe
    // Vulkan driver (mesa-vulkan-drivers) and no GL driver, so an unpinned local run could pick a
    // GL adapter that CI does not have. An explicit WGPU_BACKEND in the environment wins.
    WGPU_BACKEND: base.WGPU_BACKEND ?? 'vulkan',
    CARGO_TARGET_DIR: targetDir,
    CARGO_INCREMENTAL: '0',
    CARGO_PROFILE_DEV_DEBUG: '0',
    CARGO_PROFILE_TEST_DEBUG: '0',
    CARGO_PROFILE_TEST_OPT_LEVEL: '1',
    CARGO_BUILD_JOBS: base.CARGO_BUILD_JOBS ?? '2',
  };
}

// The cargo target directory of one gate run: the --cel-cargo option, else the CARGO_TARGET_DIR the
// caller set (bramki-przed-push.mjs does), else a temporary directory made by this run. Only a
// directory this run made (own: true) is removed afterwards.
export function chooseCargoTarget({ option, env, makeTemp }) {
  if (option !== null) {
    return { dir: option, own: false };
  }
  if (env) {
    return { dir: path.resolve(env), own: false };
  }
  return { dir: makeTemp(), own: true };
}

// Reason for a cargo run that did not finish (spawn failure or the time limit).
export function describeRunError(error) {
  if (error.code === 'ETIMEDOUT') {
    return `cargo test exceeded the ${CARGO_TIMEOUT_MS / 60000} min limit (timeout-minutes of tauri-gpu3d.yml)`;
  }
  return `cargo could not be started (${error.code})`;
}

// Reads the source text of every gpu3d module (direct children of GPU3D_DIR).
export function readModuleTexts(root) {
  const dir = path.join(root, GPU3D_DIR);
  const texts = new Map();
  for (const name of readdirSync(dir)) {
    if (name.endsWith('.rs')) {
      texts.set(name.slice(0, -'.rs'.length), readFileSync(path.join(dir, name), 'utf8'));
    }
  }
  return texts;
}

// Reads the other src-tauri sources (outside gpu3d): they may name a gpu3d module too.
export function readOtherTexts(root) {
  const dir = path.join(root, 'src-tauri', 'src');
  const texts = new Map();
  for (const name of readdirSync(dir, { recursive: true })) {
    const rel = String(name).replaceAll('\\', '/');
    if (!rel.endsWith('.rs') || rel.startsWith('gpu3d/')) {
      continue;
    }
    texts.set(rel, readFileSync(path.join(dir, rel), 'utf8'));
  }
  return texts;
}

export function parseArgs(argv) {
  const opts = { base: null, plan: false, cargoTarget: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--plan') {
      opts.plan = true;
    } else if (arg === '--baza' || arg === '--cel-cargo') {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) {
        throw new UsageError(`${arg} needs a value`);
      }
      if (arg === '--baza') {
        opts.base = value;
      } else {
        opts.cargoTarget = path.resolve(value);
      }
      i += 1;
    } else {
      throw new UsageError(`unknown option: ${arg}`);
    }
  }
  if (opts.base === null) {
    throw new UsageError('option --baza <sha> is required');
  }
  return opts;
}

function gitRoot() {
  return execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
}

export function main(argv) {
  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    if (err instanceof UsageError) {
      process.stderr.write(`gpu3d-filtr: ${err.message}\n`);
      return 2;
    }
    throw err;
  }
  const root = gitRoot();
  const { files } = changedFiles(root, opts.base);
  const selection = selectTests(files, readModuleTexts(root), readOtherTexts(root));
  const filters = cargoFilters(selection);
  process.stdout.write(`gpu3d-filtr: changed files: ${files.length}\n`);
  for (const reason of selection.reasons) {
    process.stdout.write(`  reason: ${reason}\n`);
  }
  if (selection.mode === 'none') {
    process.stdout.write('gpu3d-filtr: no changed file affects the gpu3d tests; not applicable, nothing run\n');
    return EXIT_GREEN;
  }
  const scope = selection.mode === 'all' ? 'whole set' : `filters: ${filters.join(' ')}`;
  const command = selection.mode === 'all'
    ? `cargo ${cargoArgs([]).join(' ')} (in src-tauri, REQUIRE_GPU=1)`
    : filters.map((f) => `cargo ${cargoArgs([f]).join(' ')}`).join(' ; ') + ' (in src-tauri, REQUIRE_GPU=1)';
  process.stdout.write(`gpu3d-filtr: selection: ${scope}\n`);
  process.stdout.write(`gpu3d-filtr: command: ${command}\n`);
  if (opts.plan) {
    process.stdout.write('(--plan: nothing run)\n');
    return EXIT_GREEN;
  }
  const tracker = createRunTracker();
  const target = chooseCargoTarget({
    option: opts.cargoTarget,
    env: process.env.CARGO_TARGET_DIR,
    makeTemp: () => tracker.mkTemp('gpu3d-filtr-cargo-'),
  });
  const uninstallAbort = installAbortCleanup(tracker);
  process.stdout.write(`gpu3d-filtr: CARGO_TARGET_DIR: ${target.dir}\n`);
  try {
    // cargo test takes one test filter, so each selected module is one run (the binary is built once).
    const runs = selection.mode === 'all'
      ? [{ filter: null, runSelection: selection }]
      : selection.modules.map((m) => ({
        filter: `gpu3d::${m}::`,
        runSelection: { mode: 'selected', modules: [m], reasons: [] },
      }));
    const results = [];
    for (const { filter, runSelection } of runs) {
      const args = cargoArgs(filter === null ? [] : [filter]);
      process.stdout.write(`gpu3d-filtr: run: cargo ${args.join(' ')}\n`);
      const run = spawnSync('cargo', args, {
        cwd: path.join(root, 'src-tauri'),
        env: cargoEnv(target.dir),
        encoding: 'utf8',
        maxBuffer: 1 << 28,
        timeout: CARGO_TIMEOUT_MS,
      });
      if (run.error) {
        results.push({ status: 'not-checked', code: EXIT_NOT_CHECKED, reason: describeRunError(run.error) });
        break;
      }
      const output = `${run.stdout ?? ''}${run.stderr ?? ''}`;
      process.stdout.write(output);
      results.push(classifyRun({ code: run.status ?? 1, output, selection: runSelection }));
    }
    const result = aggregateRuns(results);
    process.stdout.write(`gpu3d-filtr: ${LABELS[result.status]}: ${result.reason}\n`);
    return result.code;
  } finally {
    // Only a directory this run created is registered, so this removes nothing for a given CARGO_TARGET_DIR.
    tracker.cleanup();
    uninstallAbort();
  }
}

const isMain = process.argv[1] !== undefined && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  process.exitCode = main(process.argv.slice(2));
}

#!/usr/bin/env node
// Rust toolchain guard for the Rust port (topic R-CLAUDE-D5-MSRV-DEKLARACJA-20261223,
// extended by R-CLAUDE-D5-CI-WERSJA-RUST-PRZYPIETA-20261224).
//
// Checks, without dependencies outside Node:
//  1. Every crate in CRATE_DIRS declares `rust-version` in its own [package]
//     table, and the value equals COMMON_MSRV (ignoring a trailing ".0").
//  2. Every workflow under .github/workflows (found by scanning the directory,
//     no hand-kept list) pins Rust in each job that runs cargo:
//      - a job whose name contains "MSRV" pins COMMON_MSRV,
//      - every other job pins CI_RUST_VERSION,
//      - a moving channel (stable, beta, nightly, ...) is a violation,
//      - a cargo command in a job without a dtolnay/rust-toolchain step is a violation,
//      - zero pins in the whole directory is a violation (the guard would check nothing).
//     msrv.yml must still contain an MSRV job with a pin.
//
// Single source of the versions: COMMON_MSRV (MSRV jobs) and CI_RUST_VERSION (all
// regular jobs). Workflows repeat the literal version; this guard makes them agree.
//
// Scope: spike-gpu-embed is a standalone crate (own [workspace]), but its declared
// rust-version is checked like the others. A wrong declaration there was a real
// defect (1.87 declared, build fails on 1.87 because of darling/time needing 1.88).
// It is NOT built in CI by the MSRV job; only its declaration is guarded.
//
// Usage:  node tools/msrv-spojnosc.mjs [repo-root]   (0 = consistent, 1 = violations, 2 = input/IO error)
// Tests:  node --test tools/msrv-spojnosc.test.mjs

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The one MSRV shared by all port crates. Keep in sync with the MSRV jobs in
// .github/workflows (checked below).
export const COMMON_MSRV = '1.88';

// The one Rust version used by every regular CI job (rustfmt, clippy, tests, guards).
// Single source of this version: the workflows repeat it literally, and this guard
// fails when they disagree, when a job uses a moving channel, or when a job runs
// cargo without installing a toolchain.
//
// How to raise it (one deliberate step, not a side effect of a new rustc release):
//  1. Check that the action ref exists: `git ls-remote https://github.com/dtolnay/rust-toolchain <version>`.
//  2. Set CI_RUST_VERSION here and replace `dtolnay/rust-toolchain@<old>` and the
//     "Install Rust <old>" step names in every regular job of .github/workflows/*.yml.
//     MSRV jobs stay on COMMON_MSRV.
//  3. Run `node tools/msrv-spojnosc.mjs` and `node --test tools/msrv-spojnosc.test.mjs`.
//     Run the rust-lint and actionlint gates too: a new rustc can add clippy lints.
//  Who: the Operator of the topic, with the orchestrator's decision in the register.
export const CI_RUST_VERSION = '1.100.1';

// Crates whose rust-version must equal COMMON_MSRV (paths relative to repo root).
export const CRATE_DIRS = [
  'src-tauri',
  'rust-port/engine',
  'rust-port/client',
  'rust-port/view-model',
  'rust-port/i18n',
  'rust-port/renderer',
  'rust-port/spike-gpu-embed',
  'rust-port/renderer/tools/web_compare/engine_inputs',
];

// Workflow directory scanned for toolchain pins (every *.yml / *.yaml in it).
export const WORKFLOW_DIR = '.github/workflows';

// Workflows that must exist (they hold the MSRV jobs).
export const MSRV_PIN_FILES = ['.github/workflows/msrv.yml', '.github/workflows/rust-renderer.yml'];

// Workflow that must contain at least one MSRV job with a pin (the MSRV job itself).
export const MSRV_JOB_FILE = '.github/workflows/msrv.yml';

const NUMERIC_VERSION = /^\d+\.\d+(?:\.\d+)?$/;

// Normalise "1.88.0" and "1.88" to the same form for comparison.
export function normalizeVersion(version) {
  return version.replace(/\.0$/, '');
}

// Return the rust-version declared inside the [package] table, or null.
// Keys in other tables (e.g. [dependencies]) are ignored on purpose.
export function readPackageRustVersion(tomlText) {
  let inPackage = false;
  for (const rawLine of tomlText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith('[')) {
      inPackage = line === '[package]';
      continue;
    }
    if (!inPackage) continue;
    const match = /^rust-version\s*=\s*"([^"]+)"/.exec(line);
    if (match) return match[1];
  }
  return null;
}

// dtolnay/rust-toolchain pin: either a numeric tag (@1.88.0) or a full SHA followed by the
// version comment (@<40 hex> # 1.88.0). The version is group 1 (tag) or group 2 (SHA form comment).
const DTOLNAY_PIN = /dtolnay\/rust-toolchain@(?:(\d+\.\d+(?:\.\d+)?)\b|[0-9a-f]{40}\s+#\s*(\d+\.\d+(?:\.\d+)?)\b)/;

// Return every numeric toolchain pin in a workflow file as { line, version }.
export function readNumericToolchainPins(workflowText) {
  const pins = [];
  workflowText.split(/\r?\n/).forEach((text, index) => {
    const match = DTOLNAY_PIN.exec(text);
    if (match) pins.push({ line: index + 1, version: match[1] ?? match[2] });
  });
  return pins;
}

// A job is an MSRV job when its name (or its key, if it has no name) contains the word MSRV.
export function isMsrvJob(job) {
  return /\bMSRV\b/.test(job.name ?? job.key);
}

// Comment lines never count as pins, channels or cargo commands.
function isCommentLine(text) {
  return /^\s*#/.test(text);
}

// True for a shell line that runs cargo as a command (not ~/.cargo paths, not CARGO_* variables,
// not step or job names that merely mention cargo).
function isCargoCommand(text) {
  if (isCommentLine(text) || /^\s*(-\s+)?(name|uses):/.test(text)) return false;
  return /(^|[\s;&|(`'"])cargo(\s|$)/.test(text);
}

// Split the `jobs:` section of a workflow into jobs. Each job records its key, its
// job-level name (4-space `name:`), dtolnay pins, unsupported toolchain actions,
// moving-channel rustup calls and the lines that run cargo.
export function readWorkflowJobs(workflowText) {
  const jobs = [];
  let inJobs = false;
  let current = null;
  workflowText.split(/\r?\n/).forEach((text, index) => {
    const lineNo = index + 1;
    if (/^jobs:\s*$/.test(text)) {
      inJobs = true;
      return;
    }
    if (!inJobs) return;
    if (/^\S/.test(text) && !/^\s*#/.test(text)) {
      inJobs = false;
      current = null;
      return;
    }
    const header = /^  ([A-Za-z0-9_-]+):\s*$/.exec(text);
    if (header) {
      current = { key: header[1], name: null, pins: [], otherActions: [], movingLines: [], cargoLines: [] };
      jobs.push(current);
      return;
    }
    if (!current) return;
    const nameMatch = /^    name:\s*["']?(.+?)["']?\s*$/.exec(text);
    if (nameMatch && current.name === null) current.name = nameMatch[1];
    if (isCommentLine(text)) return;
    const pin = /uses:\s*["']?dtolnay\/rust-toolchain@(?:[0-9a-f]{40}\s+#\s*(\S+)|([^\s"']+))/.exec(text);
    if (pin) current.pins.push({ line: lineNo, ref: pin[1] ?? pin[2] });
    const other = /uses:\s*["']?(actions-rs\/toolchain|actions-rust-lang\/setup-rust-toolchain)@/.exec(text);
    if (other) current.otherActions.push({ line: lineNo, action: other[1] });
    if (!/^\s*(-\s+)?name:/.test(text) && /\brustup\b[^#]*\b(stable|beta|nightly)\b/.test(text)) {
      current.movingLines.push(lineNo);
    }
    if (isCargoCommand(text)) current.cargoLines.push(lineNo);
  });
  return jobs;
}

// Workflow files found in WORKFLOW_DIR, as repo-relative paths, sorted.
export function listWorkflowFiles(root) {
  const dir = path.join(root, WORKFLOW_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => /\.ya?ml$/.test(name))
    .sort()
    .map((name) => `${WORKFLOW_DIR}/${name}`);
}

// Every job of every workflow under `root`, with its file and its MSRV classification.
export function readToolchainInventory(root) {
  const files = listWorkflowFiles(root);
  const jobs = [];
  for (const file of files) {
    for (const job of readWorkflowJobs(readFileSync(path.join(root, file), 'utf8'))) {
      jobs.push({ file, ...job, isMsrv: isMsrvJob(job) });
    }
  }
  return { files, jobs };
}

// Check crate declarations under `root`. Returns an array of violation strings.
export function checkCrateDeclarations(root, crateDirs = CRATE_DIRS, common = COMMON_MSRV) {
  const violations = [];
  for (const dir of crateDirs) {
    const manifest = path.join(root, dir, 'Cargo.toml');
    if (!existsSync(manifest)) {
      violations.push(`${dir}/Cargo.toml: manifest not found`);
      continue;
    }
    const declared = readPackageRustVersion(readFileSync(manifest, 'utf8'));
    if (declared === null) {
      violations.push(`${dir}/Cargo.toml: [package] has no rust-version (expected "${common}")`);
    } else if (normalizeVersion(declared) !== normalizeVersion(common)) {
      violations.push(`${dir}/Cargo.toml: rust-version "${declared}" differs from common MSRV "${common}"`);
    }
  }
  return violations;
}

// Check toolchain pins of every workflow under `root`. Returns an array of violation strings.
export function checkToolchainPins(root, msrv = COMMON_MSRV, ci = CI_RUST_VERSION) {
  const violations = [];
  for (const file of MSRV_PIN_FILES) {
    if (!existsSync(path.join(root, file))) violations.push(`${file}: workflow not found`);
  }
  const { files, jobs } = readToolchainInventory(root);
  if (files.length === 0) {
    violations.push(`${WORKFLOW_DIR}: no workflow files found`);
  }
  let pinCount = 0;
  for (const job of jobs) {
    const expected = job.isMsrv ? msrv : ci;
    const label = job.isMsrv ? 'MSRV' : 'CI';
    pinCount += job.pins.length;
    for (const pin of job.pins) {
      if (!NUMERIC_VERSION.test(pin.ref)) {
        violations.push(`${job.file}:${pin.line}: job "${job.key}" uses moving toolchain channel "${pin.ref}" (expected ${label} version "${expected}")`);
      } else if (normalizeVersion(pin.ref) !== normalizeVersion(expected)) {
        violations.push(`${job.file}:${pin.line}: toolchain pin ${pin.ref} differs from ${label} version "${expected}" (job "${job.key}")`);
      }
    }
    for (const action of job.otherActions) {
      violations.push(`${job.file}:${action.line}: job "${job.key}" uses ${action.action}, not covered by this guard (use dtolnay/rust-toolchain@${expected})`);
    }
    for (const line of job.movingLines) {
      violations.push(`${job.file}:${line}: job "${job.key}" installs a moving channel through rustup (expected ${label} version "${expected}")`);
    }
    if (job.pins.length === 0 && job.cargoLines.length > 0) {
      violations.push(`${job.file}:${job.cargoLines[0]}: job "${job.key}" runs cargo without a dtolnay/rust-toolchain install step`);
    }
  }
  if (files.length > 0 && pinCount === 0) {
    violations.push(`${WORKFLOW_DIR}: no dtolnay/rust-toolchain pin in any workflow (the guard would check nothing)`);
  }
  const msrvPinned = jobs.some((job) => job.file === MSRV_JOB_FILE && job.isMsrv && job.pins.length > 0);
  if (files.includes(MSRV_JOB_FILE) && !msrvPinned) {
    violations.push(`${MSRV_JOB_FILE}: no numeric dtolnay/rust-toolchain pin (the MSRV job must pin "${msrv}")`);
  }
  return violations;
}

// Run every check against `root`. Returns the list of violations (empty = consistent).
export function checkRepo(root) {
  return [...checkCrateDeclarations(root), ...checkToolchainPins(root)];
}

function main(argv) {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const root = path.resolve(argv[2] ?? path.join(here, '..'));
  if (!existsSync(root)) {
    console.error(`msrv-spojnosc: repo root not found: ${root}`);
    return 2;
  }
  const violations = checkRepo(root);
  if (violations.length > 0) {
    console.error(`msrv-spojnosc: ${violations.length} violation(s) (MSRV ${COMMON_MSRV}, CI Rust ${CI_RUST_VERSION}):`);
    for (const v of violations) console.error(`  - ${v}`);
    return 1;
  }
  const { files, jobs } = readToolchainInventory(root);
  const pins = jobs.reduce((sum, job) => sum + job.pins.length, 0);
  const msrvPins = jobs.filter((job) => job.isMsrv).reduce((sum, job) => sum + job.pins.length, 0);
  console.log(
    `msrv-spojnosc: OK, ${CRATE_DIRS.length} crates, ${files.length} workflow files, ${pins} toolchain pins ` +
      `(${msrvPins} MSRV ${COMMON_MSRV}, ${pins - msrvPins} CI ${CI_RUST_VERSION})`,
  );
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv);
}

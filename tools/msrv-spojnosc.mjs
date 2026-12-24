#!/usr/bin/env node
// MSRV declaration guard for the Rust port (topic R-CLAUDE-D5-MSRV-DEKLARACJA-20261223).
//
// Checks, without dependencies outside Node:
//  1. Every crate in CRATE_DIRS declares `rust-version` in its own [package]
//     table, and the value equals COMMON_MSRV (ignoring a trailing ".0").
//  2. Every numeric `dtolnay/rust-toolchain@<version>` pin in MSRV_PIN_FILES
//     equals COMMON_MSRV, and msrv.yml has at least one such pin, so the MSRV
//     job cannot silently drift away from the declared version.
//
// Scope: spike-gpu-embed is a standalone crate (own [workspace]), but its declared
// rust-version is checked like the others. A wrong declaration there was a real
// defect (1.87 declared, build fails on 1.87 because of darling/time needing 1.88).
// It is NOT built in CI by the MSRV job; only its declaration is guarded.
//
// Usage:  node tools/msrv-spojnosc.mjs [repo-root]   (0 = consistent, 1 = violations, 2 = input/IO error)
// Tests:  node --test tools/msrv-spojnosc.test.mjs

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The one MSRV shared by all port crates. Keep in sync with the MSRV job in
// .github/workflows/msrv.yml and rust-renderer.yml (checked below).
export const COMMON_MSRV = '1.88';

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

// Workflows whose numeric toolchain pins must equal COMMON_MSRV.
export const MSRV_PIN_FILES = ['.github/workflows/msrv.yml', '.github/workflows/rust-renderer.yml'];

// Workflow that must contain at least one numeric pin (the MSRV job itself).
export const MSRV_JOB_FILE = '.github/workflows/msrv.yml';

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

// Return every numeric toolchain pin in a workflow file as { line, version }.
export function readNumericToolchainPins(workflowText) {
  const pins = [];
  workflowText.split(/\r?\n/).forEach((text, index) => {
    const match = /dtolnay\/rust-toolchain@(\d+\.\d+(?:\.\d+)?)\b/.exec(text);
    if (match) pins.push({ line: index + 1, version: match[1] });
  });
  return pins;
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

// Check toolchain pins in the workflow files under `root`.
export function checkToolchainPins(root, pinFiles = MSRV_PIN_FILES, jobFile = MSRV_JOB_FILE, common = COMMON_MSRV) {
  const violations = [];
  for (const file of pinFiles) {
    const full = path.join(root, file);
    if (!existsSync(full)) {
      violations.push(`${file}: workflow not found`);
      continue;
    }
    const pins = readNumericToolchainPins(readFileSync(full, 'utf8'));
    if (file === jobFile && pins.length === 0) {
      violations.push(`${file}: no numeric dtolnay/rust-toolchain pin (the MSRV job must pin "${common}")`);
    }
    for (const pin of pins) {
      if (normalizeVersion(pin.version) !== normalizeVersion(common)) {
        violations.push(`${file}:${pin.line}: toolchain pin ${pin.version} differs from common MSRV "${common}"`);
      }
    }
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
    console.error(`msrv-spojnosc: ${violations.length} violation(s) against common MSRV ${COMMON_MSRV}:`);
    for (const v of violations) console.error(`  - ${v}`);
    return 1;
  }
  console.log(`msrv-spojnosc: OK, ${CRATE_DIRS.length} crates and ${MSRV_PIN_FILES.length} workflow files use MSRV ${COMMON_MSRV}`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv);
}

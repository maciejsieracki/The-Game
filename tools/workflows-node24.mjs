#!/usr/bin/env node
// Node runtime guard for GitHub Actions workflows (topic R-CLAUDE-D5-CI-CACHE-NODE24-20261231).
//
// Every `uses:` reference under .github/workflows must be listed in ACTION_RUNTIMES,
// and no listed action may run on a forbidden runtime (node12, node16, node20).
// The runtime of each entry is the `runs.using` value read from that tag's action.yml
// (fetched from raw.githubusercontent.com on 2026-12-31, see `source`). A version number
// remembered from elsewhere is not evidence: add an entry only after reading its action.yml.
//
// Usage:  node tools/workflows-node24.mjs [repo-root]   (0 = ok, 1 = violations, 2 = input/IO error)
// Tests:  node --test tools/workflows-node24.test.mjs

import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const WORKFLOW_DIR = '.github/workflows';

// Runtimes that GitHub Actions no longer runs for new work: any reference to them is a violation.
export const FORBIDDEN_RUNTIMES = new Set(['node12', 'node16', 'node20']);

const RAW = 'https://raw.githubusercontent.com';

// Evidence: runs.using from each action.yml at the pinned commit (fetched on 2026-12-31, see `source`).
// Keys are the pinned refs as written in the workflows (full commit SHA, see workflows-sha-pin.mjs).
export const ACTION_RUNTIMES = {
  // Tag refs: kept as runtime reference for the known-bad and known-good versions. Workflows no longer
  // use them (they must be SHA-pinned, see workflows-sha-pin.mjs); the guard still reads them correctly.
  'actions/cache@v4': { runs_using: 'node20', source: `${RAW}/actions/cache/v4/action.yml` },
  'actions/cache@v5': { runs_using: 'node24', source: `${RAW}/actions/cache/v5/action.yml` },
  'actions/checkout@v5': { runs_using: 'node24', source: `${RAW}/actions/checkout/v5/action.yml` },
  'actions/setup-node@v5': { runs_using: 'node24', source: `${RAW}/actions/setup-node/v5/action.yml` },
  'actions/upload-artifact@v4': { runs_using: 'node20', source: `${RAW}/actions/upload-artifact/v4/action.yml` },
  'actions/upload-artifact@v6': { runs_using: 'node24', source: `${RAW}/actions/upload-artifact/v6/action.yml` },
  'dtolnay/rust-toolchain@1.88.0': { runs_using: 'composite', source: `${RAW}/dtolnay/rust-toolchain/1.88.0/action.yml` },
  'dtolnay/rust-toolchain@1.100.1': { runs_using: 'composite', source: `${RAW}/dtolnay/rust-toolchain/1.100.1/action.yml` },
  'actions/cache@caa296126883cff596d87d8935842f9db880ef25': { runs_using: 'node24', source: `${RAW}/actions/cache/caa296126883cff596d87d8935842f9db880ef25/action.yml` },
  'actions/checkout@fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09': { runs_using: 'node24', source: `${RAW}/actions/checkout/fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09/action.yml` },
  'actions/setup-node@a0853c24544627f65ddf259abe73b1d18a591444': { runs_using: 'node24', source: `${RAW}/actions/setup-node/a0853c24544627f65ddf259abe73b1d18a591444/action.yml` },
  'actions/upload-artifact@b7c566a772e6b6bfb58ed0dc250532a479d7789f': { runs_using: 'node24', source: `${RAW}/actions/upload-artifact/b7c566a772e6b6bfb58ed0dc250532a479d7789f/action.yml` },
  'dtolnay/rust-toolchain@be52e43a62bf64eb2a436df752ae83cd2f34e88b': { runs_using: 'composite', source: `${RAW}/dtolnay/rust-toolchain/be52e43a62bf64eb2a436df752ae83cd2f34e88b/action.yml` },
  'dtolnay/rust-toolchain@b0370f15e7a32973a9170f1a645263f87c5f1d19': { runs_using: 'composite', source: `${RAW}/dtolnay/rust-toolchain/b0370f15e7a32973a9170f1a645263f87c5f1d19/action.yml` },
};

// Returns [{ line, ref }] for every non-comment `uses:` line in a workflow text.
export function extractUses(text) {
  const found = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i].trimStart();
    if (trimmed.startsWith('#')) continue;
    const match = /^(?:-\s+)?uses:\s*['"]?([^\s'"#]+)/.exec(trimmed);
    if (match) found.push({ line: i + 1, ref: match[1] });
  }
  return found;
}

// Returns a list of violation strings for one workflow file's text.
export function checkWorkflowText(file, text) {
  const violations = [];
  for (const { line, ref } of extractUses(text)) {
    if (ref.startsWith('./')) continue; // local actions: none in this repo; not a runtime claim
    const entry = ACTION_RUNTIMES[ref];
    if (!entry) {
      violations.push(`${file}:${line}: ${ref} is not listed in ACTION_RUNTIMES (read its action.yml first)`);
    } else if (FORBIDDEN_RUNTIMES.has(entry.runs_using)) {
      violations.push(`${file}:${line}: ${ref} runs on ${entry.runs_using} (forbidden; evidence ${entry.source})`);
    }
  }
  return violations;
}

// Checks every .yml/.yaml file in <root>/.github/workflows.
// Returns { violations, files, refs }. Throws if the directory is missing.
export function checkRepo(root) {
  const dir = path.join(root, WORKFLOW_DIR);
  if (!existsSync(dir)) throw new Error(`missing ${WORKFLOW_DIR} under ${root}`);
  const files = readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).sort();
  const violations = [];
  let refs = 0;
  for (const f of files) {
    const text = readFileSync(path.join(dir, f), 'utf8');
    refs += extractUses(text).length;
    violations.push(...checkWorkflowText(`${WORKFLOW_DIR}/${f}`, text));
  }
  // Zero references would mean the guard checks nothing.
  if (refs === 0) violations.push(`${WORKFLOW_DIR}: no uses: references found (guard would check nothing)`);
  return { violations, files, refs };
}

function main(argv) {
  const root = path.resolve(argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
  let result;
  try {
    result = checkRepo(root);
  } catch (err) {
    process.stderr.write(`workflows-node24: ${err.message}\n`);
    return 2;
  }
  if (result.violations.length > 0) {
    for (const v of result.violations) process.stdout.write(`${v}\n`);
    process.stdout.write(`FAIL: ${result.violations.length} violation(s) in ${result.refs} uses: reference(s)\n`);
    return 1;
  }
  process.stdout.write(`OK: ${result.refs} uses: reference(s) in ${result.files.length} workflow file(s), no forbidden runtime\n`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv);
}

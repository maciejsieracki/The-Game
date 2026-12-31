#!/usr/bin/env node
// Pin guard for GitHub Actions workflows (topic R-CLAUDE-D5-CI-AKCJE-SHA-20261231).
//
// Every `uses:` reference under .github/workflows must be pinned to a full 40-character commit SHA,
// followed by a version comment (`# v5`, `# 1.100.1`). A moving tag (`@v5`) or branch is a violation,
// because the tag can be moved to other code without any change in this repo.
// dtolnay/rust-toolchain is the exception that carries its version in the ref: the SHA is pinned,
// so the toolchain must be passed explicitly as `with: toolchain: <version>` and must equal the comment.
// Local actions (`./...`) are not checked here.
//
// Usage:  node tools/workflows-sha-pin.mjs [repo-root]   (0 = ok, 1 = violations, 2 = input/IO error)
// Tests:  node --test tools/workflows-sha-pin.test.mjs

import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { extractUses } from './workflows-node24.mjs';

export const WORKFLOW_DIR = '.github/workflows';

const SHA_REF = /^[^@\s]+\/[^@\s]+@[0-9a-f]{40}$/;
const VERSION_COMMENT = /@[0-9a-f]{40}\s+#\s*(\S+)/;

// Value of `toolchain:` in the `with:` block of the step whose `uses:` is on lines[usesIndex], or null.
// The step's keys sit at the column of `uses`; the inputs sit deeper than that column.
export function toolchainInput(lines, usesIndex) {
  const keyCol = lines[usesIndex].indexOf('uses:');
  for (let j = usesIndex + 1; j < lines.length; j += 1) {
    const line = lines[j];
    if (line.trim() === '' || line.trimStart().startsWith('#')) continue;
    const indent = line.length - line.trimStart().length;
    if (indent < keyCol || (indent === keyCol && line.trimStart().startsWith('- '))) break;
    const match = /^\s*toolchain:\s*(\S+)\s*$/.exec(line);
    if (match && indent > keyCol) return match[1];
  }
  return null;
}

// Returns a list of violation strings for one workflow file's text.
export function checkWorkflowText(file, text) {
  const violations = [];
  const lines = text.split(/\r?\n/);
  for (const { line, ref } of extractUses(text)) {
    if (ref.startsWith('./')) continue;
    if (!SHA_REF.test(ref)) {
      violations.push(`${file}:${line}: ${ref} is not pinned to a full 40-character commit SHA`);
      continue;
    }
    const comment = VERSION_COMMENT.exec(lines[line - 1]);
    if (!comment) {
      violations.push(`${file}:${line}: ${ref} has no version comment (expected "# <version>" after the SHA)`);
      continue;
    }
    if (ref.startsWith('dtolnay/rust-toolchain@')) {
      const toolchain = toolchainInput(lines, line - 1);
      if (toolchain !== comment[1]) {
        violations.push(`${file}:${line}: dtolnay/rust-toolchain pinned by SHA needs "with: toolchain: ${comment[1]}" (found ${toolchain ?? 'none'})`);
      }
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
  if (refs === 0) violations.push(`${WORKFLOW_DIR}: no uses: references found (guard would check nothing)`);
  return { violations, files, refs };
}

function main(argv) {
  const root = path.resolve(argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
  let result;
  try {
    result = checkRepo(root);
  } catch (err) {
    process.stderr.write(`workflows-sha-pin: ${err.message}\n`);
    return 2;
  }
  if (result.violations.length > 0) {
    for (const v of result.violations) process.stdout.write(`${v}\n`);
    process.stdout.write(`FAIL: ${result.violations.length} violation(s) in ${result.refs} uses: reference(s)\n`);
    return 1;
  }
  process.stdout.write(`OK: ${result.refs} uses: reference(s) in ${result.files.length} workflow file(s), all pinned to full SHA\n`);
  return 0;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv);
}

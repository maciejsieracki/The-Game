// Guard for the CI cache rules of the cargo dependency cache
// (R-CLAUDE-D5-CI-CACHE-CARGO). It reads .github/workflows/*.yml as text and
// reports every rule violation. Run without arguments on the repository, or
// import checkWorkflow() in tests.
//
// Rules, per workflow file:
//  1. Cache steps use only the official actions/cache/restore and actions/cache/save.
//  2. Every key contains runner.os, runner.arch and github.job.
//  3. A cargo key (prefix "cargo-") also contains the rustc version output and
//     hashFiles() of a Cargo.lock.
//  4. A save step runs only after success() on push, and is continue-on-error,
//     so a cache problem never fails the job. The exception is a partial apt
//     save (key prefix "apt-partial-"): it runs only after failure() of the
//     install step (steps.apt-install.outcome == 'failure') on push, under a key
//     per branch and candidate set (no run id), so the packages downloaded so far
//     are kept and the number of partial entries stays bounded (K1).
//  5. A cargo cache save runs after a prune step (ci-cargo-cache-prune.sh) that
//     succeeded, so own crates are never stored.
//  6. The workflow keeps "permissions: contents: read".
//  7. A restore step is continue-on-error: true, so a missing or unreadable
//     entry is a normal build or download, not a failed job (K5). Comment lines
//     do not count as the option.

import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PRUNE_SCRIPT = 'ci-cargo-cache-prune.sh';

// True when the step has an active (not commented) continue-on-error: true line.
function hasActiveContinueOnError(block) {
  return block
    .split('\n')
    .filter((line) => !/^\s*#/.test(line))
    .some((line) => /^\s*continue-on-error:\s*true\s*$/.test(line));
}

// Splits the job steps of a workflow into blocks; a step starts at "      - ".
function splitSteps(text) {
  const lines = text.split(/\r?\n/);
  const blocks = [];
  let current = null;
  for (const line of lines) {
    if (/^ {6}- /.test(line)) {
      if (current) blocks.push(current);
      current = [line];
    } else if (current) {
      // A line at job level (indent 0 or 2 that is not a step) ends the step.
      if (/^ {0,4}\S/.test(line) && line.trim() !== '') {
        blocks.push(current);
        current = null;
      } else {
        current.push(line);
      }
    }
  }
  if (current) blocks.push(current);
  return blocks.map((lines) => lines.join('\n'));
}

// True when a non-comment line of the step runs the prune script. Comments that
// merely mention the script name do not count.
function runsPrune(block) {
  return block
    .split('\n')
    .filter((line) => !/^\s*#/.test(line))
    .some((line) => line.includes(PRUNE_SCRIPT));
}

function valueOf(block, key) {
  const match = block.match(new RegExp(`^\\s*(?:- )?${key}:\\s*(.*)$`, 'm'));
  return match ? match[1].trim() : null;
}

export function checkWorkflow(fileName, text) {
  const problems = [];
  const report = (msg) => problems.push(`${fileName}: ${msg}`);
  const blocks = splitSteps(text);
  const hasPrune = blocks.some(runsPrune);

  if (/actions\/cache@/.test(text)) {
    report('plain actions/cache@ is not allowed; use actions/cache/restore or actions/cache/save');
  }

  blocks.forEach((block, index) => {
    const name = valueOf(block, 'name') ?? `step ${index + 1}`;
    const isRestore = /uses:\s*actions\/cache\/restore@/.test(block);
    const isSave = /uses:\s*actions\/cache\/save@/.test(block);

    if (runsPrune(block)) {
      const ifValue = valueOf(block, 'if') ?? '';
      if (!/^success\(\) &&/.test(ifValue) || !ifValue.includes("github.event_name == 'push'")) {
        report(`prune step "${name}" must have if: success() && github.event_name == 'push'`);
      }
      if (!/^\s*id:\s*prune\s*$/m.test(block)) {
        report(`prune step "${name}" must have id: prune`);
      }
    }

    if (!isRestore && !isSave) {
      return;
    }

    if (isRestore && !hasActiveContinueOnError(block)) {
      report(`restore step "${name}" must be continue-on-error: true (a missing or unreadable cache entry is a normal build, not a failure)`);
    }

    const key = valueOf(block, 'key');
    if (!key) {
      report(`cache step "${name}" has no key`);
      return;
    }
    if (!key.includes('runner.os') || !key.includes('runner.arch') || !key.includes('github.job')) {
      report(`cache step "${name}" key must contain runner.os, runner.arch and github.job`);
    }

    if (key.startsWith('cargo-')) {
      if (!key.includes('steps.rustc.outputs.version')) {
        report(`cargo cache step "${name}" key must contain steps.rustc.outputs.version`);
      }
      if (!/hashFiles\('[^']*Cargo\.lock'\)/.test(key)) {
        report(`cargo cache step "${name}" key must hash a Cargo.lock`);
      }
    }

    if (isSave) {
      const ifValue = valueOf(block, 'if') ?? '';
      if (key.startsWith('apt-partial-')) {
        if (!ifValue.includes('failure()') || !ifValue.includes("github.event_name == 'push'")) {
          report(`partial save step "${name}" must have if: failure() && github.event_name == 'push'`);
        }
        if (!ifValue.includes("steps.apt-install.outcome == 'failure'")) {
          report(`partial save step "${name}" must wait for steps.apt-install.outcome == 'failure'`);
        }
      } else if (!ifValue.includes('success()') || !ifValue.includes("github.event_name == 'push'")) {
        report(`save step "${name}" must have if: success() && github.event_name == 'push'`);
      }
      if (!/continue-on-error:\s*true/.test(block)) {
        report(`save step "${name}" must be continue-on-error: true (a cache problem is not a build failure)`);
      }
      if (key.startsWith('cargo-')) {
        if (!ifValue.includes("steps.prune.outcome == 'success'")) {
          report(`cargo save step "${name}" must wait for steps.prune.outcome == 'success'`);
        }
        if (!hasPrune) {
          report(`cargo save step "${name}" has no ${PRUNE_SCRIPT} step in this workflow`);
        }
      }
    }
  });

  const hasCacheSteps = blocks.some((b) => /uses:\s*actions\/cache\/(restore|save)@/.test(b));
  if (hasCacheSteps && !/^permissions:\s*\n\s+contents:\s*read\s*$/m.test(text)) {
    report('workflow with cache steps must keep "permissions: contents: read"');
  }
  return problems;
}

function main() {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const dir = path.join(root, '.github', 'workflows');
  const problems = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.yml')).sort()) {
    problems.push(...checkWorkflow(file, readFileSync(path.join(dir, file), 'utf8')));
  }
  const scriptPath = path.join(root, '.github', 'scripts', PRUNE_SCRIPT);
  if (!readFileSync(scriptPath, 'utf8').includes('cargo clean --manifest-path')) {
    problems.push(`${PRUNE_SCRIPT}: must run cargo clean per local package`);
  }
  if (problems.length > 0) {
    for (const p of problems) console.error(p);
    process.exit(1);
  }
  console.log('ci-cache-guard: all cache rules hold');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main();
}

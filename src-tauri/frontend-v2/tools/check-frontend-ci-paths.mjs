#!/usr/bin/env node
// Paths guard of .github/workflows/frontend-v2.yml (R-CLAUDE-D5-CI-FRONTEND-SCIEZKI). The node steps log their reads to one
// file (check-frontend-ci-paths.probe.mjs). A repository file outside src-tauri/frontend-v2 that was read must match `paths:`,
// or a change to it would not start the workflow. A directory read counts every file below it. Empty log = error. No exceptions.
// CLI:   node tools/check-frontend-ci-paths.mjs --dynamic <probe-log>   (0 = ok, 1 = violations, 2 = usage)
// Tests: node --test tools/check-frontend-ci-paths.test.mjs

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const WORKFLOW = '.github/workflows/frontend-v2.yml';

/** GitHub `paths:` glob to RegExp: `**` matches any characters, `*` and `?` stay within one path segment. */
export function globToRegExp(glob) {
  const re = glob
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*\/|\*\*|\*|\?/g, (m) => ({ '**/': '(?:.*/)?', '**': '.*', '*': '[^/]*', '?': '[^/]' })[m]);
  return new RegExp(`^${re}$`);
}

/** `paths:` items under the pull_request and push triggers of the workflow text. */
export function parseTriggerPaths(text) {
  const result = { pull_request: [], push: [] };
  let trigger = null;
  let inOn = false;
  let inPaths = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (line.trim() === '' || line.trimStart().startsWith('#')) continue;
    if (/^\S/.test(line)) { inOn = /^"?on"?:/.test(line); trigger = null; inPaths = false; continue; }
    if (!inOn) continue;
    const head = line.match(/^ {2}(pull_request|push|workflow_dispatch):$/);
    if (head) { trigger = head[1]; inPaths = false; continue; }
    if (/^ {4}paths:$/.test(line) && trigger && trigger !== 'workflow_dispatch') { inPaths = true; continue; }
    const item = line.match(/^ {6}- "(.+)"$/);
    if (inPaths && item) result[trigger].push(item[1]);
    else if (!item) inPaths = false;
  }
  return result;
}

const within = (p, dir) => p === dir || p.startsWith(dir + path.sep);
const toRel = (base, abs) => path.relative(base, abs).split(path.sep).join('/');

function walkFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

/** Repository files outside frontend-v2 read by the probe (lines "<absolute path>\t<main script>") and not covered by `paths`. */
export function checkLog(logText, { feDir, repoRoot, paths }) {
  const globs = paths.map(globToRegExp);
  const reads = new Map(); // repo-relative file -> { origin: logged path, scripts }
  for (const line of logText.split(/\r?\n/)) {
    const [logged, script = '(unknown)'] = line.split('\t');
    if (!logged || !path.isAbsolute(logged)) continue;
    const abs = path.resolve(logged);
    // Not reads. Paths outside the repo, and frontend-v2 itself (its own trigger covers it). Ancestors of frontend-v2 (src-tauri,
    // rust-port, the repo root): tools probe them for existence or walk up the tree looking for package.json and tsconfig.json.
    // Listing an ancestor (readdirSync of it) is not counted; a file that a step opens below an ancestor is logged on its own
    // line and is counted. Known limit: renaming an entry of an ancestor does not start the workflow.
    // Counting the ancestor itself would walk the whole tree and demand paths for files no step opened.
    if (!within(abs, repoRoot) || within(abs, feDir) || within(feDir, abs)) continue;
    const rel = toRel(repoRoot, abs);
    // Not reads either: .git and node_modules, and absent paths. The probe logs every existsSync/statSync call, so a walk-up
    // lookup of an absent config (tsconfig.json, package.json) lands in the log with no content read behind it; counting it
    // would turn red on any PR that adds such a file. Known limit: a step whose behavior depends on an absent repo file
    // (existence check, then a branch) is not caught here. Such a file must go into paths by hand, with a reason in the workflow.
    if (/(^|\/)(\.git|node_modules)(\/|$)/.test(rel) || !existsSync(abs)) continue;
    for (const file of statSync(abs).isDirectory() ? walkFiles(abs) : [abs]) {
      const read = toRel(repoRoot, file);
      if (!reads.has(read)) reads.set(read, { origin: rel, scripts: new Set() });
      reads.get(read).scripts.add(script);
    }
  }
  const uncovered = [...reads.keys()].filter((r) => !globs.some((g) => g.test(r))).sort();
  const errors = uncovered.map((r) => {
    const { origin, scripts } = reads.get(r);
    const line = origin === r ? r : `${origin}/**`;
    return `read outside paths: ${r} (read by ${[...scripts].sort().join(', ')}); add to paths of ${WORKFLOW}: "${line}"`;
  });
  if (reads.size === 0) errors.push('no reads outside frontend-v2 recorded: the probe or its log is broken (an empty result is not a pass)');
  return { errors, touched: reads.size, uncovered };
}

/** Violations of the workflow text against a probe log: push and pull_request paths differ, or a read is not covered. */
export function checkWorkflow(workflowText, logText, opts) {
  const { push, pull_request: pr } = parseTriggerPaths(workflowText);
  const errors = JSON.stringify(push) === JSON.stringify(pr) ? [] : [`paths of push and pull_request differ in ${WORKFLOW}`];
  if (push.length === 0) errors.push(`no paths under push in ${WORKFLOW}`);
  const result = checkLog(logText, { ...opts, paths: push });
  return { ...result, errors: [...errors, ...result.errors] };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const at = process.argv.indexOf('--dynamic');
  if (at === -1 || !process.argv[at + 1]) {
    console.error('usage: node tools/check-frontend-ci-paths.mjs --dynamic <probe-log>');
    process.exit(2);
  }
  const logPath = process.argv[at + 1];
  const feDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const repoRoot = path.resolve(feDir, '..', '..');
  if (!existsSync(logPath)) {
    console.error(`check-frontend-ci-paths: probe log missing, the read log step did not run (an earlier step of this job failed or was skipped, e.g. npm ci): ${logPath}`);
    process.exit(1);
  }
  const result = checkWorkflow(readFileSync(path.join(repoRoot, WORKFLOW), 'utf8'), readFileSync(logPath, 'utf8'), { feDir, repoRoot });
  console.log(`check-frontend-ci-paths: repo files read outside frontend-v2: ${result.touched}; not covered by paths: ${result.uncovered.length}`);
  for (const e of result.errors) console.error(`check-frontend-ci-paths: ${e}`);
  if (result.errors.length > 0) process.exit(1);
  console.log('check-frontend-ci-paths: ok');
}

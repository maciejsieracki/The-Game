#!/usr/bin/env node
// Guard: triggers of the workflows in .github/workflows (R-CLAUDE-D5-CI-KOLEJKA-GALEZIE-20261231).
// Two rules:
//   1. A push to a branch of the rust-port-wip/claude-* family does not start the workflow
//      (the work branches of the agents run no full CI; the pull_request trigger is unchanged).
//   2. Every workflow has workflow_dispatch, so it can be started by hand.
// The push trigger on rust-port-wip/civ3-claude-20261220 stays as it was: the guard checks that
// this branch is still covered by every push trigger that has no branches filter.
//
// Run: node tools/ci-wyzwalacze.mjs   (exit 1 on any violation)
//
// The parser is line based, like the other guards in tools/. It reads the layout of this
// repository: the `on:` block (written "on": here) has its keys two spaces deep, the keys of
// `push:` four spaces deep, and the list items six spaces deep.

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// A name of a branch of the claude family, and the integration branch that must keep its push CI.
export const SAMPLE_CLAUDE_BRANCH = 'rust-port-wip/claude-d5-przyklad';
export const WIP_BRANCH = 'rust-port-wip/civ3-claude-20261220';

// Glob of a GitHub branch filter: `*` does not cross `/`, `**` does.
export function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*') {
      if (glob[i + 1] === '*') {
        re += '.*';
        i++;
      } else {
        re += '[^/]*';
      }
    } else {
      re += c.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
    }
  }
  return new RegExp(`^${re}$`);
}

const unquote = (s) => s.trim().replace(/^(["'])(.*)\1$/, '$2');

// Returns { dispatch, pullRequest, push } where push is null (no push trigger) or
// { branches: string[] | null, branchesIgnore: string[] }.
export function parseTriggers(text) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => /^("on"|on):\s*$/.test(l));
  if (start < 0) return { dispatch: false, pullRequest: false, push: null, found: false };
  const result = { dispatch: false, pullRequest: false, push: null, found: true };
  let inPush = false;
  let listKey = null;
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i];
    if (l.trim() === '' || l.trimStart().startsWith('#')) continue;
    if (!l.startsWith(' ')) break; // the next top-level key ends the on block
    const indent = l.length - l.trimStart().length;
    if (indent === 2) {
      inPush = /^ {2}push:\s*$/.test(l);
      listKey = null;
      if (inPush) result.push = { branches: null, branchesIgnore: [] };
      if (/^ {2}workflow_dispatch:/.test(l)) result.dispatch = true;
      if (/^ {2}pull_request:/.test(l)) result.pullRequest = true;
      continue;
    }
    if (inPush && indent === 4) {
      const m = /^ {4}(branches|branches-ignore):\s*(.*)$/.exec(l);
      listKey = null;
      if (m) {
        const key = m[1] === 'branches' ? 'branches' : 'branchesIgnore';
        result.push[key] = result.push[key] ?? [];
        listKey = key;
        if (m[2].trim().startsWith('[')) {
          result.push[key].push(...m[2].replace(/[[\]]/g, '').split(',').map(unquote).filter(Boolean));
        }
      }
      continue;
    }
    if (inPush && listKey && indent === 6 && /^ {6}-\s/.test(l)) {
      result.push[listKey].push(unquote(l.replace(/^ {6}-\s*/, '')));
    }
  }
  return result;
}

// Does this push trigger start the workflow for the branch name?
export function pushCovers(push, branch) {
  if (!push) return false;
  const matches = (patterns) => patterns.some((p) => globToRegExp(p).test(branch));
  if (push.branches) return matches(push.branches) && !matches(push.branchesIgnore);
  return !matches(push.branchesIgnore);
}

// workflows: Map file name -> text. Returns a list of violation messages (empty when all pass).
export function findViolations(workflows) {
  const out = [];
  for (const [file, text] of workflows) {
    const t = parseTriggers(text);
    if (!t.found) {
      out.push(`${file}: brak bloku "on:"`);
      continue;
    }
    if (!t.dispatch) out.push(`${file}: brak workflow_dispatch (nie da się uruchomić ręcznie)`);
    if (t.push && pushCovers(t.push, SAMPLE_CLAUDE_BRANCH)) {
      out.push(`${file}: push obejmuje gałąź ${SAMPLE_CLAUDE_BRANCH} (dodaj branches-ignore: "rust-port-wip/claude-*")`);
    }
    if (t.push && !t.push.branches && !pushCovers(t.push, WIP_BRANCH)) {
      out.push(`${file}: push nie obejmuje ${WIP_BRANCH} (CI integracji ma działać jak przedtem)`);
    }
  }
  return out;
}

export function readWorkflows(dir) {
  const map = new Map();
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.yml')).sort()) {
    map.set(name, readFileSync(path.join(dir, name), 'utf8'));
  }
  return map;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const violations = findViolations(readWorkflows(path.join(here, '..', '.github', 'workflows')));
  if (violations.length > 0) {
    for (const v of violations) console.error(`BLAD: ${v}`);
    process.exit(1);
  }
  console.log('ci-wyzwalacze: OK');
}

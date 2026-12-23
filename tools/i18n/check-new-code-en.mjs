#!/usr/bin/env node
// New-code English check.
//
// Scans the lines ADDED between a base revision and a head revision and
// reports Polish diacritic letters in them (code, comments and string
// literals alike). Only lines that are new relative to the merge-base of base
// and head are checked, so existing code is never reported. A line whose text
// was removed somewhere else in the same diff is a moved line, not a new one,
// and is skipped.
//
// Usage:
//   node tools/i18n/check-new-code-en.mjs --base <rev> [--head <rev>]
//        [--mode warn|error] [--fallback-base <rev>] [--repo <dir>] [--json]
//
// Environment equivalents: LANG_LINT_BASE, LANG_LINT_HEAD, LANG_LINT_MODE,
// LANG_LINT_FALLBACK_BASE. Command-line values win over the environment.
//
// Base all zeros (a new branch or a first push) means there is no previous
// state to diff against. The script then needs --fallback-base and lints
// against the merge-base with it; without it, the run fails.
//
// Exit codes: 0 = no hits, or hits in warn mode (default);
//             1 = hits in error mode;
//             2 = usage or git error (bad base, missing object, shallow
//                 history, no merge base). An error never exits 0.
//
// Dependency-free: Node.js 18+ and git only.

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const SCOPE_DIRS = ['rust-port/', 'src-tauri/', 'tools/', '.github/'];
export const SCOPE_EXTENSIONS = ['.rs', '.ts', '.tsx', '.mjs', '.js', '.sh', '.yml'];

// Every exclusion is listed here, each with its reason. Path exclusions apply
// to a file; line exclusions apply to one added line. Data files (.json and
// similar) are outside SCOPE_EXTENSIONS, so they are excluded by extension.
export const EXCLUSIONS = Object.freeze({
  paths: Object.freeze([
    {
      id: 'outside-port-scope',
      pattern: /^(gra|dyspozycje|docs)\//,
      reason: 'game client, run records and documentation are not port code',
    },
    {
      id: 'locales',
      pattern: /(^|\/)locales\//,
      reason: 'Fluent translation files are localized by design',
    },
    {
      id: 'fixtures-and-vectors',
      pattern: /(^|\/)([\w-]*fixtures|vectors)\//,
      reason: 'recorded fixtures and test vectors are data, not code',
    },
    {
      id: 'pinned-web-copies',
      pattern: /(^|\/)pin-[^/]*$|(^|\/)pinned\//,
      reason: 'pinned copies of web sources and their manifests',
    },
  ]),
  lines: Object.freeze([
    {
      id: 'web-citation',
      pattern: /(?:\/\/|#|\/\*|--)\s*web:/,
      reason: 'comment quotes a name from the web version',
    },
  ]),
  // Inline exception: `i18n-allow: <reason>` on the added line. A marker with
  // no reason text is ignored, so the line still counts as a hit.
  allowMarker: /i18n-allow:\s*(\S.*?)\s*$/,
});

// Polish letters with diacritics, written as escapes so this file has none.
const POLISH_DIACRITICS = /[\u0104\u0105\u0106\u0107\u0118\u0119\u0141\u0142\u0143\u0144\u00D3\u00F3\u015A\u015B\u0179\u017A\u017B\u017C]/;
const COMMENT_LINE = /^\s*(\/\/|#(?!\[)|\/\*|\*|--|<!--)/;
const ZERO_REV = /^0+$/;
const HUNK_HEADER = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/;

export class LintError extends Error {
  constructor(message) {
    super(message);
    this.name = 'LintError';
  }
}

// Returns null when the file is in scope, otherwise the reason it is not.
export function outOfScopeReason(filePath) {
  if (!SCOPE_DIRS.some((dir) => filePath.startsWith(dir))) {
    return 'outside scope directories';
  }
  if (!SCOPE_EXTENSIONS.includes(path.posix.extname(filePath))) {
    return 'extension not in scope list';
  }
  const excluded = EXCLUSIONS.paths.find((entry) => entry.pattern.test(filePath));
  return excluded ? `excluded: ${excluded.id}` : null;
}

// Parses `git diff --unified=0` output into added and removed lines.
// Header lines (+++/---) are recognized only before the first hunk of a file,
// so a content line such as `-- comment` is still read as a removed line.
export function parseUnifiedDiff(text) {
  const added = [];
  const removed = [];
  let file = null;
  let newLine = 0;
  let inHeader = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('diff --git ')) {
      inHeader = true;
      file = null;
      continue;
    }
    if (line.startsWith('@@')) {
      inHeader = false;
      const match = HUNK_HEADER.exec(line);
      newLine = match ? Number(match[1]) : 0;
      continue;
    }
    if (inHeader) {
      if (line.startsWith('+++ ')) {
        const target = line.slice(4);
        file = target === '/dev/null' ? null : target.replace(/^b\//, '');
      }
      continue;
    }
    if (line.startsWith('+')) {
      added.push({ file, line: newLine, text: line.slice(1) });
      newLine += 1;
    } else if (line.startsWith('-')) {
      removed.push({ file, text: line.slice(1) });
    }
  }
  return { added, removed };
}

function git(repo, args) {
  const result = spawnSync('git', ['-C', repo, '-c', 'core.quotePath=false', ...args], {
    encoding: 'utf8',
    maxBuffer: 1024 * 1024 * 1024,
  });
  if (result.error) {
    throw new LintError(`cannot run git: ${result.error.message}`);
  }
  return {
    status: result.status,
    stdout: result.stdout ?? '',
    stderr: (result.stderr ?? '').trim(),
  };
}

function resolveCommit(repo, rev, label) {
  if (rev.startsWith('-')) {
    throw new LintError(`${label} "${rev}" looks like an option, not a revision`);
  }
  const result = git(repo, ['rev-parse', '--verify', '--quiet', `${rev}^{commit}`]);
  if (result.status !== 0) {
    throw new LintError(
      `${label} "${rev}" is not a commit in this clone; in a shallow clone fetch it first ` +
        '(git fetch --deepen=N, or git fetch origin <rev>)',
    );
  }
  return result.stdout.trim();
}

function fragmentAround(text, index) {
  const from = Math.max(0, index - 30);
  const to = Math.min(text.length, index + 50);
  return text.slice(from, to).trim();
}

// Lints the lines added between merge-base(base, head) and head.
export function lintRange({ repo = process.cwd(), base, head = 'HEAD', fallbackBase } = {}) {
  if (!base) {
    throw new LintError('--base is required (or LANG_LINT_BASE)');
  }
  const repoCheck = git(repo, ['rev-parse', '--is-inside-work-tree']);
  if (repoCheck.status !== 0) {
    throw new LintError(`not a git work tree: ${repo}`);
  }

  const notes = [];
  let baseRev = base;
  if (ZERO_REV.test(base)) {
    if (!fallbackBase) {
      throw new LintError(
        'base is all zeros (new branch or first push) and no --fallback-base was given, ' +
          'so there is nothing to diff against',
      );
    }
    notes.push(`base is all zeros; linting against fallback base ${fallbackBase}`);
    baseRev = fallbackBase;
  }

  const baseSha = resolveCommit(repo, baseRev, 'base');
  const headSha = resolveCommit(repo, head, 'head');

  const mergeBaseResult = git(repo, ['merge-base', baseSha, headSha]);
  const mergeBase = mergeBaseResult.stdout.trim();
  if (mergeBaseResult.status !== 0 || !mergeBase) {
    throw new LintError(
      `no merge base between ${baseSha.slice(0, 12)} and ${headSha.slice(0, 12)}: ` +
        'history may be too shallow (git fetch --deepen=N or --unshallow), ' +
        'or the histories are unrelated',
    );
  }

  const diff = git(repo, [
    'diff', '-M', '--unified=0', '--no-color', '--no-ext-diff', mergeBase, headSha,
  ]);
  if (diff.status !== 0) {
    throw new LintError(`git diff failed: ${diff.stderr}`);
  }

  const { added, removed } = parseUnifiedDiff(diff.stdout);
  const removedCounts = new Map();
  for (const entry of removed) {
    const key = entry.text.trim();
    if (key) {
      removedCounts.set(key, (removedCounts.get(key) ?? 0) + 1);
    }
  }

  const scannedFiles = new Set();
  const hits = [];
  const allowed = [];
  let inScopeAddedLines = 0;
  let movedSkipped = 0;
  let webSkipped = 0;

  for (const entry of added) {
    if (!entry.file || outOfScopeReason(entry.file)) {
      continue;
    }
    inScopeAddedLines += 1;
    scannedFiles.add(entry.file);

    const key = entry.text.trim();
    if (key && (removedCounts.get(key) ?? 0) > 0) {
      removedCounts.set(key, removedCounts.get(key) - 1);
      movedSkipped += 1;
      continue;
    }
    if (!POLISH_DIACRITICS.test(entry.text)) {
      continue;
    }
    if (EXCLUSIONS.lines.some((entryRule) => entryRule.pattern.test(entry.text))) {
      webSkipped += 1;
      continue;
    }
    const marker = EXCLUSIONS.allowMarker.exec(entry.text);
    if (marker) {
      allowed.push({ file: entry.file, line: entry.line, reason: marker[1] });
      continue;
    }
    hits.push({
      file: entry.file,
      line: entry.line,
      kind: COMMENT_LINE.test(entry.text) ? 'comment' : 'code-or-literal',
      fragment: fragmentAround(entry.text, entry.text.search(POLISH_DIACRITICS)),
    });
  }

  return {
    base: baseSha,
    head: headSha,
    mergeBase,
    notes,
    addedLines: added.length,
    inScopeAddedLines,
    scannedFiles: scannedFiles.size,
    movedSkipped,
    webSkipped,
    allowed,
    hits,
  };
}

const VALUE_OPTIONS = new Map([
  ['--base', 'base'],
  ['--head', 'head'],
  ['--mode', 'mode'],
  ['--fallback-base', 'fallbackBase'],
  ['--repo', 'repo'],
]);

export function parseArgs(argv, env = {}) {
  const opts = {
    base: env.LANG_LINT_BASE,
    head: env.LANG_LINT_HEAD || 'HEAD',
    mode: env.LANG_LINT_MODE || 'warn',
    fallbackBase: env.LANG_LINT_FALLBACK_BASE,
    repo: process.cwd(),
    json: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--json') {
      opts.json = true;
      continue;
    }
    const key = VALUE_OPTIONS.get(arg);
    if (!key) {
      throw new LintError(`unknown argument: ${arg}`);
    }
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) {
      throw new LintError(`${arg} needs a value`);
    }
    opts[key] = value;
    i += 1;
  }
  if (opts.mode !== 'warn' && opts.mode !== 'error') {
    throw new LintError(`--mode must be "warn" or "error", got "${opts.mode}"`);
  }
  return opts;
}

// GitHub workflow command escaping.
const escapeData = (s) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const escapeProperty = (s) => escapeData(s).replace(/:/g, '%3A').replace(/,/g, '%2C');

// Runs the CLI and returns { exitCode, stdout, stderr } without exiting.
export function runCli(argv, env = process.env) {
  let opts;
  try {
    opts = parseArgs(argv, env);
    const result = lintRange(opts);
    const level = opts.mode === 'error' ? 'error' : 'warning';
    const exitCode = result.hits.length > 0 && opts.mode === 'error' ? 1 : 0;
    if (opts.json) {
      return { exitCode, stdout: `${JSON.stringify({ mode: opts.mode, exitCode, ...result }, null, 2)}\n`, stderr: '' };
    }
    let stdout = '';
    for (const note of result.notes) {
      stdout += `note: ${note}\n`;
    }
    for (const hit of result.hits) {
      const message = `Polish diacritic in new ${hit.kind} line: "${hit.fragment}". Write new code and comments in English.`;
      stdout += `::${level} file=${escapeProperty(hit.file)},line=${hit.line},title=New code in English::${escapeData(message)}\n`;
      stdout += `${hit.file}:${hit.line}: ${hit.kind}: ${hit.fragment}\n`;
    }
    stdout +=
      `new-code-en: ${result.hits.length} hit(s); ${result.inScopeAddedLines} in-scope added line(s) ` +
      `in ${result.scannedFiles} file(s) checked; moved ${result.movedSkipped}; ` +
      `web-citations ${result.webSkipped}; allowed ${result.allowed.length}; mode=${opts.mode}\n`;
    return { exitCode, stdout, stderr: '' };
  } catch (err) {
    if (!(err instanceof LintError)) {
      throw err;
    }
    return { exitCode: 2, stdout: '', stderr: `error: ${err.message}\n` };
  }
}

const isMain = process.argv[1] !== undefined
  && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  const outcome = runCli(process.argv.slice(2));
  process.stdout.write(outcome.stdout);
  process.stderr.write(outcome.stderr);
  process.exitCode = outcome.exitCode;
}

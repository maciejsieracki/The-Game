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
//        [--mode warn|error] [--fallback-base <rev>] [--default-branch <rev>]
//        [--base-candidate <ref-pattern>]... [--own-branch <name>]
//        [--repo <dir>] [--json]
//
// Environment equivalents: LANG_LINT_BASE, LANG_LINT_HEAD, LANG_LINT_MODE,
// LANG_LINT_FALLBACK_BASE, LANG_LINT_DEFAULT_BRANCH, LANG_LINT_OWN_BRANCH.
// Command-line values win over the environment.
//
// Base all zeros (a new branch or a first push) means there is no previous
// state to diff against. The script then needs --fallback-base and chooses the
// base among the fallback and the --base-candidate refs (glob patterns for
// git for-each-ref). The chosen base is the one whose merge-base with head is
// closest: the candidate with the fewest commits from that merge-base to head
// wins, so a new branch cut from a work branch is linted against that branch,
// not against the whole default branch. A tie goes to the fallback, then to
// the candidate that sorts first. --own-branch is never a candidate, and a
// candidate at head itself is skipped. Without a usable candidate the fallback
// is the base.
//
// Base ahead of head (a push that rewound history, or base and head swapped):
// the range is empty, so the run exits 0 with zero in-scope lines, and the
// result notes "base ... is ahead of head". A rewound push adds no new lines,
// so this is not an error; the note keeps the empty result from being silent.
//
// Scope: git itself limits the diff to the in-scope directories and extensions
// (SCOPE_PATHSPECS), so changes outside the scope never reach this process. A
// rename across the scope boundary keeps both of its paths in the diff, so it
// is still detected as a rename (renamePartnerPathspecs). The diff is written
// to a temporary file and read line by line in chunks; it is never held as one
// string. The exclusions are still applied in JS.
//
// Merges: when the range base..head contains a merge commit, the lines that
// came in through the merge belong to the other parent, not to this range.
// With --default-branch the diff then starts at merge-base(default branch,
// head), so a merged-in default-branch line is not reported. When the default
// branch already contains head (a push to it, as in CI, where origin/<default>
// is head itself), that anchor would make the diff empty; the diff then starts
// at base instead, so direct commits to the default branch are still checked.
// The cost of that fallback: lines that a merged-in feature branch brought in
// are reported again on the push, although the pull request already reported
// them. That is a duplicate annotation, never a missed line, and the result
// notes it.
// Without --default-branch, a push whose range contains a merge reports the
// merged-in lines too. The workflow always passes it. A PR base is already the
// default branch tip, so a PR never reports a line that is already on the
// default branch.
//
// Exit codes: 0 = no hits, or hits in warn mode (default);
//             1 = hits in error mode;
//             2 = usage or git error (bad base, missing object, shallow
//                 history, no merge base, diff too large or unreadable). An
//                 error never exits 0, and it prints one line, never a stack.
//
// Dependency-free: Node.js 18+ and git only.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const SCOPE_DIRS = ['rust-port/', 'src-tauri/', 'tools/', '.github/'];
export const SCOPE_EXTENSIONS = ['.rs', '.ts', '.tsx', '.mjs', '.js', '.sh', '.yml'];
// The same scope as git pathspecs, so git limits the diff to these files.
export const SCOPE_PATHSPECS = SCOPE_DIRS.flatMap((dir) =>
  SCOPE_EXTENSIONS.map((ext) => `:(glob)${dir}**/*${ext}`));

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
      pattern: /(^|\/)[\w-]*(fixtures|vectors)\//,
      reason: 'test vector and fixture directories, including their helper and generator scripts, excluded per K2',
    },
    {
      id: 'pinned-web-copies',
      pattern: /(^|\/)pin-manifest[^/]*$|(^|\/)pinned\//,
      reason: 'pinned copies of web sources and their manifests; the pinned/ part is reserved for such copies, and no pinned/ directory exists in the measured pin trees (b8c8bdfc7, e2e8b0fe), so it excludes nothing there',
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
// Bytes read per chunk when the diff file is streamed.
const READ_CHUNK_BYTES = 1024 * 1024;
// Output limit for git commands that print to stdout. The diff itself goes to a
// file, so only small outputs (revisions, counts) pass through this limit.
const GIT_OUTPUT_LIMIT_BYTES = 64 * 1024 * 1024;
// Rename detection limit (git -l) for every diff and name-status listing of the
// range. Git skips exhaustive rename detection above its default of 1000 files,
// and then a file moved across the scope boundary is reported as a removal plus
// an addition. 20000 covers the whole work branch history (measured: 11402 is
// the number git asks for); the cost of exhaustive detection grows with the
// number of files, so a much larger range is the only case that is slow.
export const RENAME_LIMIT = 20000;
// git prints this warning on stderr when the rename limit was exceeded anyway.
const RENAME_SKIPPED_WARNING = 'exhaustive rename detection was skipped';

export class LintError extends Error {
  constructor(message) {
    super(message);
    this.name = 'LintError';
  }
}

// Returns null when the file is in scope, otherwise the reason it is not.
// Explicit path exclusions are checked first, so every listed exclusion
// reports its own id (also for paths outside SCOPE_DIRS such as gra/).
export function outOfScopeReason(filePath) {
  const excluded = EXCLUSIONS.paths.find((entry) => entry.pattern.test(filePath));
  if (excluded) {
    return `excluded: ${excluded.id}`;
  }
  if (!SCOPE_DIRS.some((dir) => filePath.startsWith(dir))) {
    return 'outside scope directories';
  }
  if (!SCOPE_EXTENSIONS.includes(path.posix.extname(filePath))) {
    return 'extension not in scope list';
  }
  return null;
}

// Single-character escapes git writes inside a C-quoted path, as byte values.
const C_ESCAPE_BYTES = new Map([
  ['a', 0x07], ['b', 0x08], ['t', 0x09], ['n', 0x0a], ['v', 0x0b],
  ['f', 0x0c], ['r', 0x0d], ['"', 0x22], ['\\', 0x5c],
]);

// Undoes git's C-style quoting of a path: "a\"b", "tab\tx", and octal
// escapes such as \303\263 for the bytes of other characters. An unquoted
// path is returned unchanged.
export function unquoteGitPath(raw) {
  if (raw.length < 2 || !raw.startsWith('"') || !raw.endsWith('"')) {
    return raw;
  }
  const src = Buffer.from(raw.slice(1, -1), 'utf8');
  const out = [];
  for (let i = 0; i < src.length; i += 1) {
    if (src[i] !== 0x5c || i + 1 >= src.length) {
      out.push(src[i]);
      continue;
    }
    const octal = src.toString('latin1', i + 1, i + 4);
    if (/^[0-7]{3}$/.test(octal)) {
      out.push(parseInt(octal, 8));
      i += 3;
      continue;
    }
    const escaped = C_ESCAPE_BYTES.get(String.fromCharCode(src[i + 1]));
    if (escaped !== undefined) {
      out.push(escaped);
      i += 1;
      continue;
    }
    out.push(src[i]);
  }
  return Buffer.from(out).toString('utf8');
}

const diffHeaderPath = (raw, prefix) => {
  // git appends a TAB after a path that contains a space; it is not part of
  // the name, and keeping it would drop the file from the scope. A path with
  // a quote, a backslash, a TAB or a control character is written C-quoted
  // ("...") even with core.quotePath=false, so it is unquoted first; otherwise
  // the prefix check fails and the file is skipped without a word.
  const target = unquoteGitPath(raw.replace(/\t$/, ''));
  return target === '/dev/null' ? null : target.replace(prefix, '');
};

// Returns a function that takes one line of `git diff --unified=0` output per
// call and reports each added and each removed line through the callbacks.
// Added lines carry the new path and removed lines the old path, so a removed
// line is attributed to the file it was removed from (a rename or a deletion
// included). Header lines (---/+++) are recognized only before the first hunk
// of a file, so a content line such as `-- comment` is still read as a removed
// line. One parser per pass: the state belongs to one walk over the diff.
export function createDiffParser({ onAdded, onRemoved }) {
  let file = null;
  let oldFile = null;
  let newLine = 0;
  let inHeader = false;
  return (line) => {
    if (line.startsWith('diff --git ')) {
      inHeader = true;
      file = null;
      oldFile = null;
      return;
    }
    if (line.startsWith('@@')) {
      inHeader = false;
      const match = HUNK_HEADER.exec(line);
      newLine = match ? Number(match[1]) : 0;
      return;
    }
    if (inHeader) {
      if (line.startsWith('--- ')) {
        oldFile = diffHeaderPath(line.slice(4), /^a\//);
      } else if (line.startsWith('+++ ')) {
        file = diffHeaderPath(line.slice(4), /^b\//);
      }
      return;
    }
    if (line.startsWith('+')) {
      onAdded({ file, line: newLine, text: line.slice(1) });
      newLine += 1;
    } else if (line.startsWith('-')) {
      onRemoved({ file: oldFile, text: line.slice(1) });
    }
  };
}

// Parses `git diff --unified=0` output held in one string (small inputs and
// tests). The file-based path uses createDiffParser through forEachLine.
export function parseUnifiedDiff(text) {
  const added = [];
  const removed = [];
  const feed = createDiffParser({
    onAdded: (entry) => added.push(entry),
    onRemoved: (entry) => removed.push(entry),
  });
  for (const line of text.split('\n')) {
    feed(line);
  }
  return { added, removed };
}

// Calls onLine for every line of a file, reading it in chunks of chunkBytes, so
// the file is never held in memory as one string. Lines are split on the byte
// 0x0A before decoding, so a multi-byte letter split across two chunks is
// decoded whole.
export function forEachLine(filePath, onLine, chunkBytes = READ_CHUNK_BYTES) {
  let fd;
  try {
    fd = fs.openSync(filePath, 'r');
    const chunk = Buffer.allocUnsafe(chunkBytes);
    let pending = Buffer.alloc(0);
    for (;;) {
      const bytes = fs.readSync(fd, chunk, 0, chunk.length, null);
      if (bytes === 0) {
        break;
      }
      const data = pending.length === 0
        ? chunk.subarray(0, bytes)
        : Buffer.concat([pending, chunk.subarray(0, bytes)]);
      let start = 0;
      let newline = data.indexOf(0x0a, start);
      while (newline !== -1) {
        onLine(data.toString('utf8', start, newline));
        start = newline + 1;
        newline = data.indexOf(0x0a, start);
      }
      pending = Buffer.from(data.subarray(start));
    }
    if (pending.length > 0) {
      onLine(pending.toString('utf8'));
    }
  } catch (err) {
    throw toLintError(err);
  } finally {
    if (fd !== undefined) {
      fs.closeSync(fd);
    }
  }
}

// Maps a failure that is not a LintError to one (a string or buffer over V8's
// limit, a missing temporary directory, a read error). The CLI then reports one
// readable line with exit 2 and no stack trace.
// A child process output over maxBuffer: spawnSync reports ENOBUFS, exec reports
// ERR_CHILD_PROCESS_STDIO_MAXBUFFER, and ERR_BUFFER_TOO_LARGE is the runtime limit.
const isBufferError = (err) => Boolean(err)
  && ['ENOBUFS', 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER', 'ERR_BUFFER_TOO_LARGE'].includes(err.code);

export function toLintError(err) {
  if (err instanceof LintError) {
    return err;
  }
  if (err && err.code === 'ERR_STRING_TOO_LONG') {
    return new LintError(
      'the diff is too large to process in one piece; narrow the range (for example a closer --base) and retry',
    );
  }
  if (isBufferError(err)) {
    return new LintError('git output exceeded the buffer size; narrow the range and retry');
  }
  const detail = err && err.message ? err.message : String(err);
  return new LintError(`unexpected failure: ${detail}`);
}

// Runs git and returns its status and output. An output over maxBuffer is the
// buffer error (readable LintError), not a spawn error.
export function git(repo, args, { maxBuffer = GIT_OUTPUT_LIMIT_BYTES } = {}) {
  const result = spawnSync('git', ['-C', repo, '-c', 'core.quotePath=false', ...args], {
    encoding: 'utf8',
    maxBuffer,
  });
  if (result.error) {
    if (isBufferError(result.error)) {
      throw toLintError(result.error);
    }
    throw new LintError(`cannot run git ${args[0]}: ${result.error.message}`);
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

// Short branch name of a ref: refs/remotes/origin/x, refs/heads/x and origin/x
// all become x.
function branchName(ref) {
  return ref
    .replace(/^refs\/remotes\/origin\//, '')
    .replace(/^refs\/heads\//, '')
    .replace(/^origin\//, '');
}

// Full names of the refs matching any of the glob patterns, sorted.
function listCandidateRefs(repo, patterns) {
  const refs = new Set();
  for (const pattern of patterns) {
    if (pattern.startsWith('-')) {
      throw new LintError(`base candidate "${pattern}" looks like an option, not a ref pattern`);
    }
    const listed = git(repo, ['for-each-ref', '--format=%(refname)', pattern]);
    if (listed.status !== 0) {
      throw new LintError(`cannot list base candidates matching "${pattern}": ${listed.stderr}`);
    }
    for (const ref of listed.stdout.split('\n')) {
      if (ref) {
        refs.add(ref);
      }
    }
  }
  return [...refs].sort();
}

// Zero base: the fallback (the default branch) and the candidates compete. The
// winner has the fewest commits from its merge-base with head to head, so it is
// the closest branch that head was cut from. Ties keep the earlier option; the
// fallback is first. Without a usable option the fallback is chosen, and the
// merge-base check later reports any unrelated history.
function chooseZeroBase({ repo, headSha, fallbackBase, candidatePatterns, ownBranch }) {
  const fallbackSha = resolveCommit(repo, fallbackBase, 'fallback base');
  const ownName = ownBranch ? branchName(ownBranch) : null;
  const options = [{ kind: 'fallback base', label: fallbackBase, sha: fallbackSha }];
  for (const ref of listCandidateRefs(repo, candidatePatterns)) {
    if (ownName !== null && branchName(ref) === ownName) {
      continue;
    }
    const resolved = git(repo, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
    if (resolved.status !== 0) {
      continue;
    }
    const sha = resolved.stdout.trim();
    if (sha === headSha || sha === fallbackSha) {
      continue;
    }
    options.push({ kind: 'candidate base', label: ref, sha });
  }

  const measured = [];
  for (const option of options) {
    const mergeBase = git(repo, ['merge-base', option.sha, headSha]);
    if (mergeBase.status !== 0 || !mergeBase.stdout.trim()) {
      continue;
    }
    const base = mergeBase.stdout.trim();
    const count = git(repo, ['rev-list', '--count', `${base}..${headSha}`]);
    if (count.status !== 0) {
      throw new LintError(`cannot count commits in ${base.slice(0, 12)}..${headSha.slice(0, 12)}: ${count.stderr}`);
    }
    measured.push({ ...option, count: Number(count.stdout.trim()) });
  }

  const best = measured.reduce((acc, option) => (acc === null || option.count < acc.count ? option : acc), null)
    ?? { ...options[0], count: null };
  const notes = [`base is all zeros; linting against ${best.kind} ${best.label}`];
  if (measured.length > 1) {
    notes.push(
      'base options, commits from merge-base to head: ' +
        measured.map((option) => `${option.label}=${option.count}`).join(', '),
    );
  }
  return { sha: best.sha, notes };
}

// True when git's pathspec for the scope (SCOPE_PATHSPECS) selects the file.
const inPathspec = (filePath) => SCOPE_DIRS.some((dir) => filePath.startsWith(dir))
  && SCOPE_EXTENSIONS.includes(path.posix.extname(filePath));

// Rename partners. Git detects a rename only when both of its paths are in the
// diff, so a pathspec alone would turn a file moved across the scope boundary
// into a new file (or a removal into a plain deletion) and change the result.
// The name-status list of the whole range finds those renames; both paths of
// each such rename go into the pathspec, and the result matches an unrestricted
// diff. The list is names only, never content. The rename limit applies to this
// list too: above it git skips the exhaustive search (a warning on stderr), and
// then the result says so (`incomplete`) instead of hiding it.
export function renamePartnerPathspecs(repo, mergeBase, headSha, renameLimit = RENAME_LIMIT) {
  const listed = git(repo, [
    'diff', '-M', `-l${renameLimit}`, '--name-status', '-z', '--no-color', mergeBase, headSha,
  ]);
  if (listed.status !== 0) {
    throw new LintError(`git diff --name-status failed: ${listed.stderr}`);
  }
  const incomplete = listed.stderr.includes(RENAME_SKIPPED_WARNING);
  // With -z: "<status>\0<path>\0" for a change, "<status>\0<old>\0<new>\0" for a rename.
  const tokens = listed.stdout.split('\0');
  const partners = new Set();
  for (let i = 0; i < tokens.length;) {
    const status = tokens[i];
    if (status === '') {
      i += 1;
    } else if (status.startsWith('R')) {
      const oldPath = tokens[i + 1];
      const newPath = tokens[i + 2];
      if (inPathspec(oldPath) !== inPathspec(newPath)) {
        partners.add(oldPath);
        partners.add(newPath);
      }
      i += 3;
    } else {
      i += 2;
    }
  }
  return {
    pathspecs: [...partners].map((filePath) => `:(literal)${filePath}`),
    incomplete,
  };
}

// Arguments of the git diff that feeds the lint. After `--` comes the pathspec:
// the lint scope (SCOPE_PATHSPECS, always) plus the rename partners. The output
// goes to a file, never to memory.
export function rangeDiffArgs({
  mergeBase, headSha, diffFile, partnerPathspecs = [], renameLimit = RENAME_LIMIT,
}) {
  return [
    'diff', '-M', `-l${renameLimit}`, '--unified=0', '--no-color', '--no-ext-diff',
    `--output=${diffFile}`, mergeBase, headSha, '--', ...SCOPE_PATHSPECS, ...partnerPathspecs,
  ];
}

function makeWorkDir() {
  try {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'new-code-en-'));
  } catch (err) {
    throw new LintError(`cannot create a temporary directory for the diff in ${os.tmpdir()}: ${err.message}`);
  }
}

// Lints the lines added between merge-base(base, head) and head.
export function lintRange({
  repo = process.cwd(), base, head = 'HEAD', fallbackBase, defaultBranch,
  baseCandidates = [], ownBranch,
} = {}) {
  if (!base) {
    throw new LintError('--base is required (or LANG_LINT_BASE)');
  }
  const repoCheck = git(repo, ['rev-parse', '--is-inside-work-tree']);
  if (repoCheck.status !== 0) {
    throw new LintError(`not a git work tree: ${repo}`);
  }

  const notes = [];
  const zeroBase = ZERO_REV.test(base);
  if (zeroBase && !fallbackBase) {
    throw new LintError(
      'base is all zeros (new branch or first push) and no --fallback-base was given, ' +
        'so there is nothing to diff against',
    );
  }
  const headSha = resolveCommit(repo, head, 'head');
  let baseSha;
  if (zeroBase) {
    const choice = chooseZeroBase({
      repo, headSha, fallbackBase, candidatePatterns: baseCandidates, ownBranch,
    });
    notes.push(...choice.notes);
    baseSha = choice.sha;
  } else {
    baseSha = resolveCommit(repo, base, 'base');
  }

  // The diff starts at merge-base(anchor, head). The anchor is the base, except
  // when the range holds a merge and a default branch is given: then lines
  // merged in from the default branch are not new in this range.
  let anchor = baseSha;
  if (defaultBranch) {
    const merges = git(repo, ['rev-list', '--merges', '--max-count=1', `${baseSha}..${headSha}`]);
    if (merges.status !== 0) {
      throw new LintError(`cannot list merges in ${baseSha.slice(0, 12)}..${headSha.slice(0, 12)}: ${merges.stderr}`);
    }
    if (merges.stdout.trim()) {
      anchor = resolveCommit(repo, defaultBranch, 'default branch');
      if (git(repo, ['merge-base', '--is-ancestor', headSha, anchor]).status === 0) {
        // Head is already on the default branch (a push to it): merge-base would
        // be head and the diff empty. Lint from the base instead.
        anchor = baseSha;
        notes.push(
          `range ${baseSha.slice(0, 12)}..${headSha.slice(0, 12)} contains a merge and ` +
            `${defaultBranch} already contains head; linting against base, so direct commits ` +
            `to ${defaultBranch} are checked. Lines merged in from other branches are reported ` +
            'again here (duplicates of the pull request run)',
        );
      } else {
        notes.push(
          `range ${baseSha.slice(0, 12)}..${headSha.slice(0, 12)} contains a merge; ` +
            `linting against merge-base with ${defaultBranch}, so lines merged in are not reported`,
        );
      }
    }
  }

  const mergeBaseResult = git(repo, ['merge-base', anchor, headSha]);
  const mergeBase = mergeBaseResult.stdout.trim();
  if (mergeBaseResult.status !== 0 || !mergeBase) {
    throw new LintError(
      `no merge base between ${anchor.slice(0, 12)} and ${headSha.slice(0, 12)}: ` +
        'history may be too shallow (git fetch --deepen=N or --unshallow), ' +
        'or the histories are unrelated',
    );
  }
  if (mergeBase === headSha && anchor !== headSha) {
    // The merge-base is head itself: base is a descendant of head, so the
    // diff below is empty. Not an error (a rewound push adds no lines), but noted.
    notes.push(
      `base ${anchor.slice(0, 12)} is ahead of head ${headSha.slice(0, 12)}; ` +
        'empty range, no lines are linted (history was rewound, or base and head are swapped)',
    );
  }

  const workDir = makeWorkDir();
  try {
    const diffFile = path.join(workDir, 'range.diff');
    // git limits the diff to the lint scope (plus rename partners), and
    // --output writes it to a file instead of memory.
    const partners = renamePartnerPathspecs(repo, mergeBase, headSha);
    if (partners.incomplete) {
      notes.push(
        `rename detection stopped at ${RENAME_LIMIT} files (git -l); a file moved across the ` +
          'scope boundary may be reported as a removal and an addition, so its Polish lines can be hits',
      );
    }
    const diff = git(repo, rangeDiffArgs({
      mergeBase, headSha, diffFile, partnerPathspecs: partners.pathspecs,
    }));
    if (diff.status !== 0) {
      throw new LintError(`git diff failed: ${diff.stderr}`);
    }

    // Pass 1: lines removed from in-scope files, counted by their text. Only
    // removals from in-scope files count, so a copy from an excluded file (for
    // example locales/) is still a hit.
    const removedCounts = new Map();
    forEachLine(diffFile, createDiffParser({
      onAdded: () => {},
      onRemoved: (entry) => {
        if (!entry.file || outOfScopeReason(entry.file)) {
          return;
        }
        const key = entry.text.trim();
        if (key) {
          removedCounts.set(key, (removedCounts.get(key) ?? 0) + 1);
        }
      },
    }));

    // Pass 2: added lines, classified against the removal counts.
    const scannedFiles = new Set();
    const hits = [];
    const allowed = [];
    let addedLines = 0;
    let inScopeAddedLines = 0;
    let movedSkipped = 0;
    let webSkipped = 0;
    forEachLine(diffFile, createDiffParser({
      onAdded: (entry) => {
        addedLines += 1;
        if (!entry.file || outOfScopeReason(entry.file)) {
          return;
        }
        inScopeAddedLines += 1;
        scannedFiles.add(entry.file);

        const key = entry.text.trim();
        if (key && (removedCounts.get(key) ?? 0) > 0) {
          removedCounts.set(key, removedCounts.get(key) - 1);
          movedSkipped += 1;
          return;
        }
        if (!POLISH_DIACRITICS.test(entry.text)) {
          return;
        }
        if (EXCLUSIONS.lines.some((entryRule) => entryRule.pattern.test(entry.text))) {
          webSkipped += 1;
          return;
        }
        const marker = EXCLUSIONS.allowMarker.exec(entry.text);
        if (marker) {
          allowed.push({ file: entry.file, line: entry.line, reason: marker[1] });
          return;
        }
        hits.push({
          file: entry.file,
          line: entry.line,
          kind: COMMENT_LINE.test(entry.text) ? 'comment' : 'code-or-literal',
          fragment: fragmentAround(entry.text, entry.text.search(POLISH_DIACRITICS)),
        });
      },
      onRemoved: () => {},
    }));

    return {
      base: baseSha,
      head: headSha,
      mergeBase,
      notes,
      addedLines,
      inScopeAddedLines,
      scannedFiles: scannedFiles.size,
      movedSkipped,
      webSkipped,
      allowed,
      hits,
    };
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

const VALUE_OPTIONS = new Map([
  ['--base', 'base'],
  ['--head', 'head'],
  ['--mode', 'mode'],
  ['--fallback-base', 'fallbackBase'],
  ['--default-branch', 'defaultBranch'],
  ['--base-candidate', 'baseCandidates'],
  ['--own-branch', 'ownBranch'],
  ['--repo', 'repo'],
]);

export function parseArgs(argv, env = {}) {
  const opts = {
    base: env.LANG_LINT_BASE,
    head: env.LANG_LINT_HEAD || 'HEAD',
    mode: env.LANG_LINT_MODE || 'warn',
    fallbackBase: env.LANG_LINT_FALLBACK_BASE,
    defaultBranch: env.LANG_LINT_DEFAULT_BRANCH,
    ownBranch: env.LANG_LINT_OWN_BRANCH,
    baseCandidates: [],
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
    if (key === 'baseCandidates') {
      opts.baseCandidates.push(value);
    } else {
      opts[key] = value;
    }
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

// Runs the CLI and returns { exitCode, stdout, stderr } without exiting. Every
// failure, LintError or not, returns exit code 2 with one line on stderr.
export function runCli(argv, env = process.env) {
  try {
    const opts = parseArgs(argv, env);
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
    return { exitCode: 2, stdout: '', stderr: `error: ${toLintError(err).message}\n` };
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

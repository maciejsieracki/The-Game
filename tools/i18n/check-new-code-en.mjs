#!/usr/bin/env node
// New-code English check (blocking by default).
//
// Reports Polish diacritic letters in the lines that a push or a pull request
// adds: code, comments, test names and string literals alike. Existing code is
// never reported.
//
// Which lines count ("own commits"): the net diff of the range (see "Two ranges"
// below) is the content the range adds. Each added line is then attributed with
// git blame to the commit that introduced it at head, and it counts only when
// that commit is an own commit: a non-merge commit on the first-parent path of
// head that is reachable from neither base, nor a --base-candidate branch tip, nor
// the fallback base. A line brought in by a merge or by a
// candidate branch belongs to the branch it was written on, and was linted when
// that branch was pushed, so it is not counted for the merging author. The one
// exception is a line that a merge commit adds and that no parent of that merge has
// (a line written by hand while resolving a conflict): blame gives the merge, and the
// line counts as the merger's own. A line that some parent already has in the same
// file was brought in by the merge and is not counted.
//
// A zero base whose --base-candidate patterns match no ref in this clone is NOT
// CHECKED (exit 3) with the fetch that creates the ref. Without the ref the base is
// the default branch, and the whole of its history would be linted.
//
// The fallback base (the default branch) is excluded too: after a rebase onto a
// newer default branch, the commits that came in with it are reachable from it.
// Its tip is never excluded when it is head itself (a push to the default branch).
//
// A line removed and added again in the range (same text) is a moved line and
// is not a hit, as before.
//
// Two ranges of lines:
//   - pull request (default): merge-base(base, head)..head, what the pull request
//     shows;
//   - push (--push): base..head, the net change from the previous tip of the
//     branch. After a rebase the previous tip and the rebased tip share a merge
//     base older than the rebased lines, so the merge-base range would report the
//     lines the previous tip already had (linted at its push); the net range does
//     not. A new branch (zero base) has no previous tip, so it keeps the merge base:
//     the fork point is where its own lines start.
//
// Usage:
//   node tools/i18n/check-new-code-en.mjs --base <rev> [--head <rev>]
//        [--mode error|warn] [--fallback-base <rev>] [--push]
//        [--base-candidate <ref-pattern>]... [--own-branch <name>]
//        [--unlinted-ref <ref-pattern>]...
//        [--repo <dir>] [--json] [--check-merged-side]
//   node tools/i18n/check-new-code-en.mjs --report [--head <rev>] [--repo <dir>] [--json]
//
// Report mode (--report): not a range check. It judges every in-scope line of the tracked
// tree at head with the same detection, judging and dispensations, lists the findings
// grouped by department (dyspozycje/autobot/workflow/DZIALY.md) and never blocks: the exit
// code is 0 with any number of findings (usage and configuration errors still exit 2, a check
// that did not finish still exits 3). --base, --mode and the range options are not used.
// Attribution is by directory (see DEPARTMENT_RULES); the lines are those of the head
// revision, so the working tree does not change the report.
//
// Unlinted refs (--unlinted-ref, glob patterns as for --base-candidate): branches that the
// CI does not lint on push (rust-port-wip/claude-*). A line a merge brings in from such a
// branch was never linted, so a commit reachable from an unlinted tip, and not from the
// base, a candidate or the fallback, counts as an own commit even when it is not on the
// first-parent path of head. Without the option nothing changes.
//
// Environment equivalents: LANG_LINT_BASE, LANG_LINT_HEAD, LANG_LINT_MODE,
// LANG_LINT_FALLBACK_BASE, LANG_LINT_OWN_BRANCH. Command-line values win. The own
// branch is only read from these (never from the checked-out branch). With an all-zero base
// it changes the zero base: a candidate named like it that sits at head is then skipped (CI
// pushes the branch itself and lints it from the default branch), so the own branch must be
// given explicitly. With a non-zero base it changes nothing.
//
// Base all zeros (a new branch or a first push) means there is no previous
// state to diff against. The script then needs --fallback-base and chooses the
// base among the fallback and the --base-candidate refs (glob patterns for
// git for-each-ref): the candidate with the fewest commits from its merge-base
// to head wins, a tie goes to the fallback. A candidate at head is skipped only when it
// is the own branch; another candidate at head is the zero base (no commits to head).
// A candidate named like --own-branch is a candidate too when its tip is not head:
// it is then the previous tip of the branch being pushed, and a merge made on that branch
// starts from it. The local gate has no --own-branch, so its own branch is not known there.
// Its tip is excluded from the counted commits like any other candidate tip, so the
// commits it already has are not counted again (see candidateExclusions).
//
// Severity of a Polish-looking added line (own lines only):
//   - block (a hit, exit 1 in error mode): a word with diacritics anywhere, except
//     the quoted case below; an unaccented word (a stem from the list UNACCENTED_POLISH)
//     in a comment or a test name, when it is an ordinary word and not part of a name;
//   - warn (listed, exit 0 in every mode): an unaccented word in code, a string
//     literal or a message, and an unaccented word that is part of a name in a
//     comment or a test name (snake_case, camelCase, kebab-case, a path, a call
//     `name(`, a member `obj.field`) or quoted in backticks;
//   - quoted (not listed): a comment with diacritics only inside backticks, the
//     quoted name of the game data (`Wloczknik`), e.g. a unit name.
// Dispensations (a block line is still reported; these lines are not):
//   - a trailing comment (`//` or `/*` after code, `#` after a space in .sh and
//     .yml) is judged as a comment: it blocks and is never dispensed;
//   - web citations: a backtick-quoted name after `web:` in a comment quotes the web
//     version; only that span is exempt, the rest of the line is judged;
//   - inline: `i18n-allow: <reason>` on the added line; a marker with no reason
//     text is ignored, so the line still counts as a hit. Comments and test names
//     are never dispensed: a marker on them is ignored (they block);
//   - list: tools/i18n/kod-en-dopuszczenia.tsv at the head revision, one entry per
//     line: path, TAB, exact trimmed text of the line, TAB, reason. An entry with
//     no reason is a configuration error (exit 2), so it is red.
//
// Base ahead of head (a push that rewound history): the range is empty, the run
// exits 0 with zero lines, and the result notes "base ... is ahead of head".
//
// Scope: git limits the diff to the in-scope directories and extensions
// (SCOPE_PATHSPECS). A rename across the scope boundary keeps both paths in the
// diff (renamePartnerPathspecs), so it is still a rename and not new code.
//
// Merge heads, only with --check-merged-side (the local gate passes it; CI does not).
// When the head is a merge of two sides, the lines the merge brings in from the side
// that is not wip are checked too (the first-parent path of the head is checked as
// before). The wip side is the parent that is exactly a candidate or fallback tip, or
// else the one parent that lies on the same line of history as a candidate tip (the
// fallback counts only for an exact match: the default branch is an ancestor of almost
// every branch, so it cannot tell the sides apart). The other side's own commits (its
// first-parent path, minus commits reachable from the reference tips) are checked
// against the lines the merge adds relative to the wip side (git diff wip..head). So a
// line that is already on wip is not reported, and a line the other branch wrote is.
// Commits deeper than the head are not checked; the notes say how many. When the wip
// side cannot be determined, the other side is reported as not checked (exit 3).
// Without the flag a merge head is linted on its first-parent path only, and the other
// side is not checked; the lines written by hand in the head merge are counted either
// way (see "Which lines count"). CI runs without the flag because the other side's
// lines were linted when their own branch was pushed.
//
// Exit codes: 0 = no hits, or hits in warn mode;
//             1 = hits in error mode (the default);
//             2 = usage error, configuration error (exception list), or a bug of
//                 this script (an unexpected exception): red;
//             3 = the check did not finish, which is not a defect in the code:
//                 a failure of the check itself (missing base or fallback
//                 object, shallow history, no merge base, git error), or, with
//                 --check-merged-side, a merge head whose wip side cannot be
//                 determined. Each prints one line
//                 on stderr, never a stack. The caller must show it as NOT
//                 CHECKED, never as red or green. In error mode hits win: with
//                 hits the exit code is 1. In warn mode a hit does not block
//                 (exit 0), but a not-checked side still gives 3.
//
// Dependency-free: Node.js 18+ and git only.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRunTracker, installAbortCleanup } from '../sprzatanie-biegu.mjs';

export const SCOPE_DIRS = ['rust-port/', 'src-tauri/', 'tools/', '.github/'];
export const SCOPE_EXTENSIONS = ['.rs', '.ts', '.tsx', '.mjs', '.js', '.sh', '.yml'];
// The same scope as git pathspecs, so git limits the diff to these files.
export const SCOPE_PATHSPECS = SCOPE_DIRS.flatMap((dir) =>
  SCOPE_EXTENSIONS.map((ext) => `:(glob)${dir}**/*${ext}`));

// The dispensation list, read at the head revision.
export const EXCEPTION_LIST_FILE = 'tools/i18n/kod-en-dopuszczenia.tsv';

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
      pattern: /(?:\/\/|#|\/\*|--)\s*web:\s*`[^`]*`/,
      // The quoted name alone (after the marker and `web:`) is the exempt span; the
      // marker stays, so the rest of the comment is still a comment and is judged.
      span: /(?<=(?:\/\/|#|\/\*|--)\s*web:\s*)`[^`]*`/,
      reason: 'comment quotes a name from the web version in backticks; only the quoted span is exempt, the rest of the line is judged',
    },
  ]),
  // Inline exception: `i18n-allow: <reason>` on the added line. A marker with
  // no reason text is ignored, so the line still counts as a hit.
  allowMarker: /i18n-allow:\s*(\S.*?)\s*$/,
});

// Polish letters with diacritics, written as escapes so this file has none.
const POLISH_LETTERS = '\u0104\u0105\u0106\u0107\u0118\u0119\u0141\u0142\u0143\u0144\u00D3\u00F3\u015A\u015B\u0179\u017A\u017B\u017C';
const POLISH_DIACRITICS = new RegExp(`[${POLISH_LETTERS}]`);
const POLISH_WORD = new RegExp(`[\\p{L}\\p{M}]*[${POLISH_LETTERS}][\\p{L}\\p{M}]*`, 'u');
// Polish words written without diacritics (B5). Substring match on purpose: Polish
// words are inflected and camelCase joins them. English words that contain one of
// these stems are excluded by a lookahead: brake, brakes and braking; bitwise;
// armies, ArmIK, Armistice, Armin, Armiger, armillary and Armitage; and
// linearMipmapLinear, matched through its join (lookbehind on line). Whether a match
// blocks is decided by isPlainWord and judgeLine.
const UNACCENTED_POLISH = /(?:nie ma|bledu|wiersz|zapisz|dodaj|usun|ustaw|jednostk|gracz|bitw(?!ise)|brak(?!e|ing)|prosze|zmien|sprawdz|wczytaj|wyjatk|wersj|nastepn|poprzedn|zamknij|anuluj|potwierdz|kolejn|(?<!line)armi(?!es|k|stic|n|ger|llar|tage)|zasieg|miast)/i; // i18n-allow: slowa polskie bez diakrytykow (B5), zamierzone
const UNACCENTED_GLOBAL = new RegExp(UNACCENTED_POLISH.source, 'gi');
const isPolish = (text) => POLISH_DIACRITICS.test(text) || UNACCENTED_POLISH.test(text);

// Letters, marks, digits and underscore: the characters of one name or one word.
const WORD_CHAR = /[\p{L}\p{M}\p{N}_]/u;
const BACKTICK_SPAN = /`[^`]*`/g;

// The text with backtick-quoted spans blanked to spaces. The length is kept, so
// indexes into the blanked text are indexes into the line. A name quoted in backticks
// in a comment is a citation of the game data, not prose.
export const blankQuoted = (text) => text.replace(BACKTICK_SPAN, (span) => ' '.repeat(span.length));

// True when the match [start, end) is an ordinary word and not part of a name. The
// run of word characters around the match must have no digit, no underscore and no
// camelCase join (brakePower, ArmIK). It must not touch a path separator, a call
// bracket, `::`, or a dotted, kebab or colon join with another word (obj.pole,
// kebab-case, a::b). A full stop, comma or colon followed by a space ends a sentence.
export function isPlainWord(text, start, end) {
  const at = (i) => (i >= 0 && i < text.length ? text[i] : '');
  let from = start;
  while (from > 0 && WORD_CHAR.test(at(from - 1))) {
    from -= 1;
  }
  let to = end;
  while (to < text.length && WORD_CHAR.test(at(to))) {
    to += 1;
  }
  const run = text.slice(from, to);
  if (/[\d_]/.test(run) || /\p{Ll}\p{Lu}/u.test(run)) {
    return false;
  }
  const left = at(from - 1);
  const right = at(to);
  if (left === '/' || left === '\\' || right === '/' || right === '\\' || right === '(') {
    return false;
  }
  if (at(from - 2) + at(from - 1) === '::' || at(to) + at(to + 1) === '::') {
    return false;
  }
  if (/[.\-:]/.test(left) && WORD_CHAR.test(at(from - 2))) {
    return false;
  }
  if (/[.\-:]/.test(right) && WORD_CHAR.test(at(to + 1))) {
    return false;
  }
  return true;
}

// The first unaccented word of the text that is an ordinary word (see isPlainWord).
function findPlainUnaccented(text) {
  for (const match of text.matchAll(UNACCENTED_GLOBAL)) {
    if (isPlainWord(text, match.index, match.index + match[0].length)) {
      return match;
    }
  }
  return null;
}

// Decides what a Polish-looking added line is (kind from hitKind). Returns null when
// the line has none, otherwise { severity, word, index } with severity:
//   'block'  a hit: diacritics (outside the quoted case), or an ordinary unaccented
//            word in a comment or a test name;
//   'quoted' a comment whose diacritics are only inside backticks, and that has no
//            ordinary unaccented word outside the backticks: a quoted name, not a hit;
//   'warn'   an unaccented word that does not block (code, literal, message, a name).
// The ordinary unaccented word is checked before the quoted case: a comment that
// quotes a name with diacritics and also has an ordinary word outside the quote blocks.
export function judgeLine(text, kind) {
  const prose = kind === 'comment' ? blankQuoted(text) : text;
  const diacritic = POLISH_WORD.exec(prose);
  if (diacritic) {
    return { severity: 'block', word: diacritic[0], index: diacritic.index };
  }
  const scope = proseScopeOf(text, kind);
  const plain = scope ? findPlainUnaccented(blankQuoted(scope.text)) : null;
  if (plain) {
    return { severity: 'block', word: plain[0], index: scope.offset + plain.index };
  }
  if (POLISH_DIACRITICS.test(text)) {
    return { severity: 'quoted', word: '', index: -1 };
  }
  const any = UNACCENTED_POLISH.exec(text);
  return any ? { severity: 'warn', word: any[0], index: any.index } : null;
}

// The part of a line where an unaccented word can block: the whole line of a comment;
// for a test name only the title, the first string of test(, it( or describe(. So an
// identifier on a fn line of a test file (a parameter, for example) is code, a
// warning, and not a test name. Returns null when the line has no title.
const TEST_TITLE = /\b(?:test|it|describe)\s*\(\s*(["'`])((?:\\.|(?!\1).)*)\1/;
function proseScopeOf(text, kind) {
  if (kind === 'comment') {
    return { text, offset: 0 };
  }
  if (kind !== 'test-name') {
    return null;
  }
  const title = TEST_TITLE.exec(text);
  return title ? { text: title[2], offset: title.index + title[0].length - 1 - title[2].length } : null;
}
// A line that starts a comment. A continuation line of a block comment starts with
// `*` followed by a space, a slash or the end of the line (` * text`, ` */`), and an
// SQL or Lua comment with `--` and a space. `*brak = 3;` and `---` are code.
const COMMENT_LINE = /^\s*(\/\/|#(?!\[)|\/\*|\*(?=[\s/]|$)|--(?=\s|$)|<!--)/;
const TEST_FILE = /(\.(test|spec)\.[cm]?[jt]sx?$|(^|\/)tests?\/|_test\.rs$)/;
const TEST_NAME = /\b(?:test|it|describe)\s*\(\s*["'`]|\bfn\s+\w/;
const STRING_LITERAL = /(["'`])(?:\\.|(?!\1).)*\1/g;
const MESSAGE_CONTEXT = /\b(?:throw|Error|panic|format|println|eprintln|console|alert|message|msg|title|label|text|hint|tooltip|toast|bail|anyhow|warn)\b/i;
const ZERO_REV = /^0+$/;
// Bytes read per chunk when a diff file is streamed.
const READ_CHUNK_BYTES = 1024 * 1024;
// Output limit for git commands that print to stdout.
const GIT_OUTPUT_LIMIT_BYTES = 64 * 1024 * 1024;
// Rename detection limit (git -l). Above it git skips exhaustive rename
// detection and a file moved across the scope boundary is a removal and an
// addition. 20000 covers the measured work branch history (11402 files).
export const RENAME_LIMIT = 20000;
// git prints this warning on stderr when the rename limit was exceeded anyway.
const RENAME_SKIPPED_WARNING = 'exhaustive rename detection was skipped';

// Polish labels of the hit kinds, written as escapes (see POLISH_LETTERS).
const KIND_LABEL = Object.freeze({
  comment: 'komentarz',
  'test-name': 'nazwa testu',
  message: 'komunikat dla ludzi',
  literal: 'litera\u0142 w kodzie',
  code: 'kod',
});

export class LintError extends Error {
  constructor(message) {
    super(message);
    this.name = 'LintError';
  }
}

// A usage mistake of the caller (arguments, missing base argument).
export class UsageError extends LintError {
  constructor(message) {
    super(message);
    this.name = 'UsageError';
  }
}

// A mistake in the dispensation list. The check is red until it is fixed.
export class ConfigError extends LintError {
  constructor(message) {
    super(message);
    this.name = 'ConfigError';
  }
}

// An exception this script did not expect (a bug of the script itself, not a clone or git
// problem). It is red, exit 2: it is never reported as a check that did not finish.
export class ScriptError extends LintError {
  constructor(message) {
    super(message);
    this.name = 'ScriptError';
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
      const match = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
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
      'diff jest za du\u017Cy, by przetworzy\u0107 go za jednym razem; zaw\u0119\u017A zakres (np. bli\u017Csze --base) i pon\u00F3w',
    );
  }
  if (isBufferError(err)) {
    return new LintError('wyj\u015Bcie git przekroczy\u0142o limit bufora; zaw\u0119\u017A zakres i pon\u00F3w');
  }
  const detail = err && err.message ? err.message : String(err);
  return new ScriptError(`nieoczekiwana awaria: ${detail}`);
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
    throw new LintError(`nie mo\u017Cna uruchomi\u0107 git ${args[0]}: ${result.error.message}`);
  }
  return {
    status: result.status,
    stdout: result.stdout ?? '',
    stderr: (result.stderr ?? '').trim(),
  };
}

function resolveCommit(repo, rev, label) {
  if (rev.startsWith('-')) {
    throw new UsageError(`${label} "${rev}" wygl\u0105da na opcj\u0119, a nie na rewizj\u0119`);
  }
  const result = git(repo, ['rev-parse', '--verify', '--quiet', `${rev}^{commit}`]);
  if (result.status !== 0) {
    // A remote-tracking name (origin/main) gets the exact fetch that creates it.
    const hint = rev.startsWith('origin/')
      ? `; gotowe polecenie: git fetch --no-tags origin ${rev.slice('origin/'.length)}:refs/remotes/${rev}`
      : '';
    throw new LintError(
      `${label} "${rev}" nie jest commitem w tym klonie; w p\u0142ytkim klonie pobierz go najpierw ` +
        '(git fetch --deepen=N albo git fetch origin <rewizja>); mo\u017Cliwe te\u017C, \u017Ce obiekt usuni\u0119to przy force-push' +
        hint,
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

// True when a candidate ref is the branch being checked (CI: the pushed branch; locally: the
// current branch). Only such a candidate is skipped when its tip is head: after a push its
// remote-tracking ref already points at head, and the pushed commits must still be linted.
// Any other candidate at head is a branch that already holds head, so head adds no own lines.
function isOwnCandidate(ref, ownBranch) {
  return typeof ownBranch === 'string' && ownBranch !== '' && branchName(ref) === branchName(ownBranch);
}

// Full names of the refs matching any of the glob patterns, sorted.
function listCandidateRefs(repo, patterns) {
  const refs = new Set();
  for (const pattern of patterns) {
    if (pattern.startsWith('-')) {
      throw new UsageError(`kandydat bazy "${pattern}" wygl\u0105da na opcj\u0119, a nie na wzorzec referencji`);
    }
    const listed = git(repo, ['for-each-ref', '--format=%(refname)', pattern]);
    if (listed.status !== 0) {
      throw new LintError(`nie mo\u017Cna wylistowa\u0107 kandydat\u00F3w bazy pasuj\u0105cych do "${pattern}": ${listed.stderr}`);
    }
    for (const ref of listed.stdout.split('\n')) {
      if (ref) {
        refs.add(ref);
      }
    }
  }
  return [...refs].sort();
}

// Full names of the refs matching the glob patterns whose tip contains sha (sha is an ancestor of the
// tip, or the tip itself), as one for-each-ref --contains per pattern. Same answer as a merge-base
// --is-ancestor per ref, without a process per ref.
export function refsContaining(repo, sha, patterns) {
  const refs = new Set();
  for (const pattern of patterns) {
    if (pattern.startsWith('-')) {
      throw new UsageError(`kandydat bazy "${pattern}" wygl\u0105da na opcj\u0119, a nie na wzorzec referencji`);
    }
    const listed = git(repo, ['for-each-ref', '--contains', sha, '--format=%(refname)', pattern]);
    if (listed.status !== 0) {
      throw new LintError(`nie mo\u017Cna wylistowa\u0107 kandydat\u00F3w bazy pasuj\u0105cych do "${pattern}": ${listed.stderr}`);
    }
    for (const ref of listed.stdout.split('\n')) {
      if (ref) {
        refs.add(ref);
      }
    }
  }
  return refs;
}

// Zero base: the fallback (the default branch) and the candidates compete. The
// winner has the fewest commits from its merge-base with head to head, so it is
// the closest branch that head was cut from. Ties keep the earlier option; the
// fallback is first. Without a usable option the fallback is chosen, and the
// merge-base check later reports any unrelated history.
function chooseZeroBase({ repo, headSha, fallbackBase, candidatePatterns, ownBranch }) {
  const fallbackSha = resolveCommit(repo, fallbackBase, '--fallback-base');
  const options = [{ kind: 'fallback base', label: fallbackBase, sha: fallbackSha }];
  for (const ref of listCandidateRefs(repo, candidatePatterns)) {
    const resolved = git(repo, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
    if (resolved.status !== 0) {
      continue;
    }
    const sha = resolved.stdout.trim();
    // A candidate at head is the branch being pushed (its own remote-tracking ref) and is skipped;
    // another candidate at head holds head, so it is the closest base (zero commits to head).
    if (sha === fallbackSha || (sha === headSha && isOwnCandidate(ref, ownBranch))) {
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
      throw new LintError(`nie mo\u017Cna policzy\u0107 commit\u00F3w w ${base.slice(0, 12)}..${headSha.slice(0, 12)}: ${count.stderr}`);
    }
    measured.push({ ...option, count: Number(count.stdout.trim()) });
  }

  const best = measured.reduce((acc, option) => (acc === null || option.count < acc.count ? option : acc), null)
    ?? { ...options[0], count: null };
  const notes = [`base is all zeros; linting against ${best.kind} ${best.label}`];
  if (best.count === 0) {
    notes.push(
      `HEAD ${headSha.slice(0, 12)} has no commits beyond ${best.label} (${best.sha.slice(0, 12)}): ` +
        'no own lines to check against that SHA; they were linted on that branch',
    );
  }
  if (measured.length > 1) {
    notes.push(
      'base options, commits from merge-base to head: ' +
        measured.map((option) => `${option.label}=${option.count}`).join(', '),
    );
  }
  return { sha: best.sha, notes };
}

// Shas of the tips of the candidate branches, sorted. A candidate at head itself is skipped;
// every other candidate counts, the own branch included.
function candidateTips(repo, headSha, candidatePatterns) {
  if (candidatePatterns.length === 0) {
    return [];
  }
  const shas = new Set();
  for (const ref of listCandidateRefs(repo, candidatePatterns)) {
    const resolved = git(repo, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
    if (resolved.status !== 0) {
      continue;
    }
    const sha = resolved.stdout.trim();
    if (sha !== headSha) {
      shas.add(sha);
    }
  }
  return [...shas];
}

// Shas of the candidate branches whose commits are not counted (already linted
// on that branch). The branch being pushed is excluded like any other candidate:
// its remote-tracking tip holds the commits it already pushed, which were linted
// at that push. A candidate at head itself is never excluded: a push at the wip tip with a
// non-zero base still counts base..head (CI behaviour, see the H5 test).
function candidateExclusions({ repo, headSha, candidatePatterns }) {
  return candidateTips(repo, headSha, candidatePatterns);
}

// The own commits of base..head: first-parent path of head, merges left out. With merges, the
// merges on that path are listed instead (their shas), so the caller can tell whether head is one.
function ownCommits(repo, headSha, baseSha, excluded, { merges = false } = {}) {
  const listed = git(repo, [
    'rev-list', '--first-parent', ...(merges ? ['--merges'] : ['--no-merges']),
    headSha, '--not', baseSha, ...excluded,
  ]);
  if (listed.status !== 0) {
    throw new LintError(`nie mo\u017Cna wylistowa\u0107 commit\u00F3w ${baseSha.slice(0, 12)}..${headSha.slice(0, 12)}: ${listed.stderr}`);
  }
  return listed.stdout.split('\n').filter(Boolean);
}

// Commits of base..head (all parents, merges left out) that an unlinted ref also reaches,
// where the unlinted ref has them beyond base and the excluded tips. Such a commit came in
// through a merge from a branch the CI does not lint on push, so it is counted as own.
function unlintedOwnCommits(repo, headSha, baseSha, excluded, patterns) {
  const tips = new Set();
  for (const ref of listCandidateRefs(repo, patterns)) {
    const resolved = git(repo, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
    if (resolved.status === 0) {
      tips.add(resolved.stdout.trim());
    }
  }
  if (tips.size === 0) {
    return [];
  }
  const inRange = git(repo, ['rev-list', '--no-merges', headSha, '--not', baseSha, ...excluded]);
  if (inRange.status !== 0) {
    throw new LintError(`nie mo\u017Cna wylistowa\u0107 commit\u00F3w ${baseSha.slice(0, 12)}..${headSha.slice(0, 12)}: ${inRange.stderr}`);
  }
  const headSide = new Set(inRange.stdout.split('\n').filter(Boolean));
  // One rev-list over all unlinted tips: a repository can hold hundreds of such branches.
  const listed = git(repo, ['rev-list', '--no-merges', ...tips, '--not', baseSha, ...excluded]);
  if (listed.status !== 0) {
    throw new LintError(`nie mo\u017Cna wylistowa\u0107 commit\u00F3w ga\u0142\u0119zi bez CI na pushu: ${listed.stderr}`);
  }
  return listed.stdout.split('\n').filter((sha) => sha && headSide.has(sha));
}

// Parents of a commit, full shas (empty for a root commit).
function parentsOf(repo, sha) {
  const listed = git(repo, ['rev-list', '--parents', '-n', '1', sha]);
  if (listed.status !== 0) {
    throw new LintError(`nie mo\u017Cna odczyta\u0107 rodzic\u00F3w commitu ${sha.slice(0, 12)}: ${listed.stderr}`);
  }
  return listed.stdout.trim().split(' ').slice(1);
}

// The trimmed lines of a file in each parent of a merge commit, as one set. A line of the merge that
// some parent has was brought in by the merge; a line that no parent has was written by hand in the
// merge. The sets are cached per merge and file in `cache`.
function mergeParentLines(repo, mergeSha, file, cache) {
  const key = `${mergeSha}\u0000${file}`;
  if (!cache.has(key)) {
    const lines = new Set();
    for (const parent of parentsOf(repo, mergeSha)) {
      const shown = git(repo, ['show', `${parent}:${file}`]);
      if (shown.status === 0) {
        for (const row of shown.stdout.split('\n')) {
          lines.add(row.trim());
        }
      }
    }
    cache.set(key, lines);
  }
  return cache.get(key);
}

function isAncestor(repo, ancestor, descendant) {
  return git(repo, ['merge-base', '--is-ancestor', ancestor, descendant]).status === 0;
}

// The wip side of a merge head. The parent that is exactly a reference tip (a candidate
// or the fallback) wins. Otherwise the one parent that lies on the same line of history as
// a candidate tip (either contains it or is contained in it). The fallback is not used for
// that second test: the default branch is an ancestor of almost every branch, so both
// sides would look like wip. Anything else is undetermined: { wip: null, other: null, reason }.
export function pickWipSide(repo, parents, { exact: exactRefs, candidates }) {
  const exact = parents.filter((parent) => exactRefs.includes(parent));
  const related = exact.length > 0 ? exact : parents.filter((parent) => candidates.some(
    (ref) => isAncestor(repo, ref, parent) || isAncestor(repo, parent, ref),
  ));
  if (related.length === 1) {
    const [wip] = related;
    return { wip, other: parents.find((parent) => parent !== wip), reason: null };
  }
  const reason = related.length === 0
    ? 'nie ustalono strony wip scalenia: \u017Cadna ze stron nie le\u017Cy na linii historii kandydata wip ' +
      '(w tym klonie brak kandydata albo strony s\u0105 z innej linii; git fetch --no-tags origin <ga\u0142\u0105\u017A wip>:refs/remotes/origin/<ga\u0142\u0105\u017A wip>); ' +
      'linie drugiej strony nie zosta\u0142y sprawdzone'
    : 'nie ustalono strony wip scalenia: obie strony pasuj\u0105 do tipu kandydata wip albo domy\u015Blnej ga\u0142\u0119zi ' +
      'albo le\u017C\u0105 na linii historii kandydata wip; linie drugiej strony nie zosta\u0142y sprawdzone';
  return { wip: null, other: null, reason };
}

// True when git's pathspec for the scope (SCOPE_PATHSPECS) selects the file.
const inPathspec = (filePath) => SCOPE_DIRS.some((dir) => filePath.startsWith(dir))
  && SCOPE_EXTENSIONS.includes(path.posix.extname(filePath));

// Rename partners from `git diff|log --name-status -z` output. A rename whose two
// paths differ in scope is a rename across the boundary: both paths must be in
// the diff, or git sees a removal and an addition. Names only, never content.
// With -z: "<status>\0<path>\0" for a change, "<status>\0<old>\0<new>\0" for a rename.
function renamePartnersFromNameStatus(stdout) {
  const tokens = stdout.split('\0');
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
  return partners;
}

// Rename partners of a diff between two revisions (kept for diff callers). `from` is
// the merge base for a pull request and the previous tip for a push.
export function renamePartnerPathspecs(repo, from, headSha, renameLimit = RENAME_LIMIT) {
  const listed = git(repo, [
    'diff', '-M', `-l${renameLimit}`, '--name-status', '-z', '--no-color', from, headSha,
  ]);
  if (listed.status !== 0) {
    throw new LintError(`git diff --name-status nie powi\u00F3d\u0142 si\u0119: ${listed.stderr}`);
  }
  return {
    pathspecs: [...renamePartnersFromNameStatus(listed.stdout)].map((filePath) => `:(literal)${filePath}`),
    incomplete: listed.stderr.includes(RENAME_SKIPPED_WARNING),
  };
}

// The commit that introduced each line of a file at head, from git blame:
// final line number -> full sha. Used only for the files that carry a candidate hit.
export function blameLines(repo, headSha, file) {
  const shown = git(repo, ['blame', '--porcelain', headSha, '--', file]);
  if (shown.status !== 0) {
    throw new LintError(`nie mo\u017Cna przypisa\u0107 linii pliku ${file} do commit\u00F3w na czubku: ${shown.stderr}`);
  }
  const owner = new Map();
  for (const row of shown.stdout.split('\n')) {
    const match = /^([0-9a-f]{40}) \d+ (\d+)/.exec(row);
    if (match) {
      owner.set(Number(match[2]), match[1]);
    }
  }
  return owner;
}

// Arguments of the git diff that feeds the lint. After `--` comes the pathspec:
// the lint scope (SCOPE_PATHSPECS, always) plus the rename partners. The output
// goes to a file, never to memory.
// `from` is the merge base for a pull request and the previous tip for a push.
export function rangeDiffArgs({
  from, headSha, diffFile, partnerPathspecs = [], renameLimit = RENAME_LIMIT,
}) {
  return [
    'diff', '-M', `-l${renameLimit}`, '--unified=0', '--no-color', '--no-ext-diff',
    `--output=${diffFile}`, from, headSha, '--', ...SCOPE_PATHSPECS, ...partnerPathspecs,
  ];
}

// Every work directory of this run is registered here, so an interrupted run (SIGINT, SIGTERM)
// removes it too. Only paths created by this process are registered (see sprzatanie-biegu.mjs).
const runTracker = createRunTracker();

export function makeWorkDir() {
  try {
    return runTracker.mkTemp('new-code-en-');
  } catch (err) {
    throw new LintError(`nie mo\u017Cna utworzy\u0107 katalogu tymczasowego dla diffa w ${os.tmpdir()}: ${err.message}`);
  }
}

// Removes the work directories of this run on normal exit and on SIGINT / SIGTERM.
export function installGateAbortCleanup() {
  return installAbortCleanup(runTracker);
}

// The dispensation list at the head revision. A missing file means no entries.
export function parseExceptionList(text) {
  const entries = new Map();
  text.split('\n').forEach((raw, index) => {
    const line = raw.replace(/\r$/, '');
    if (!line.trim() || line.trimStart().startsWith('#')) {
      return;
    }
    const where = `wiersz ${index + 1}`;
    const fields = line.split('\t');
    if (fields.length !== 3) {
      throw new ConfigError(`${where}: oczekiwano 3 p\u00F3l oddzielonych TAB (\u015Bcie\u017Cka, dok\u0142adny tekst linii, pow\u00F3d), znaleziono ${fields.length}. Jak poprawi\u0107: wpis ma wygl\u0105da\u0107 tak: \u015Bcie\u017Cka<TAB>dok\u0142adny tekst linii<TAB>pow\u00F3d`);
    }
    const [file, text, reason] = fields.map((field) => field.trim());
    if (!file || !text) {
      throw new ConfigError(`${where}: brak \u015Bcie\u017Cki albo dok\u0142adnego tekstu linii. Jak poprawi\u0107: uzupe\u0142nij oba pola`);
    }
    if (!reason) {
      throw new ConfigError(`${where}: ${file}: wpis bez powodu; ka\u017Cde dopuszczenie wymaga powodu w trzecim polu (po drugim TAB). Jak poprawi\u0107: dopisz pow\u00F3d po drugim TAB, np. pow\u00F3d: litera\u0142 nazwy jednostki z danych gry`);
    }
    entries.set(`${file}\u0000${text}`, reason);
  });
  return entries;
}

function loadExceptionList(repo, headSha) {
  const shown = git(repo, ['show', `${headSha}:${EXCEPTION_LIST_FILE}`]);
  if (shown.status !== 0) {
    return new Map();
  }
  return parseExceptionList(shown.stdout);
}

// Hit kind: comment, test name, message for a person (a string literal with a
// message-like context), literal (a string literal), or code. The kind of a line
// with a trailing comment is the kind of its code part (judgeAddedLine judges the
// comment apart). A test line is a test name only when no Polish literal is in it,
// or when the Polish text is the title (the first string of test(, it( or
// describe(). A Polish literal in the body of a test (a unit name the test uses)
// is a literal, so its line can be dispensed with a reason. A fn line with a Polish
// literal is a literal too: its identifier is no test title, and the literal is the
// data it returns.
export function hitKind(file, text) {
  if (COMMENT_LINE.test(text)) {
    return 'comment';
  }
  const literals = text.match(STRING_LITERAL) ?? [];
  const polishLiteral = literals.some(isPolish);
  const title = TEST_TITLE.exec(text);
  const titlePolish = title !== null && isPolish(title[2]);
  if (TEST_FILE.test(file) && TEST_NAME.test(text) && (!polishLiteral || titlePolish)) {
    return 'test-name';
  }
  if (polishLiteral) {
    return MESSAGE_CONTEXT.test(text) ? 'message' : 'literal';
  }
  return 'code';
}

// Files whose single quote opens a string (JavaScript, TypeScript, shell, YAML); in
// Rust a single quote is a char literal or a lifetime (CHAR_LITERAL).
const SINGLE_QUOTE_STRING = /\.(?:m?jsx?|tsx?|sh|yml)$/;
const SHELL_LIKE = /\.(?:sh|yml)$/;
const CHAR_LITERAL = /'(?:\\[^']*|[^'\\])'/y;

// The end index of a regular expression literal that starts at text[start] (a `/`),
// or -1 when the slash is a division or the literal does not close on this line.
// A slash starts a literal after an operator or an opening bracket, or at the start
// of the line; `//` and `/*` are comments and never a literal. A class `[...]` may
// hold a slash. `return /x/` is not recognized (it reads as a division): a known
// limit, the quote of such a literal can still be read as a string start.
function regexLiteralEnd(text, start) {
  const before = text.slice(0, start).trimEnd();
  const prev = before.slice(-1);
  if (text[start + 1] === '/' || text[start + 1] === '*' || (prev !== '' && !REGEX_PREFIX.test(prev))) {
    return -1;
  }
  let inClass = false;
  for (let j = start + 1; j < text.length; j += 1) {
    const ch = text[j];
    if (ch === '\\') {
      j += 1;
    } else if (inClass) {
      inClass = ch !== ']';
    } else if (ch === '[') {
      inClass = true;
    } else if (ch === '/') {
      return j;
    }
  }
  return -1;
}
// The characters after which a slash starts a regular expression literal.
const REGEX_PREFIX = /[(,=:[!&|?{};+\-*%<>~^]/;
const JS_LIKE = /\.(?:m?jsx?|tsx?)$/;

// Splits a line into its code and its trailing comment: `//` or `/*` after code in
// code files, `#` after a space in shell and YAML files. A marker inside a string
// literal or a regular expression literal (JavaScript and TypeScript) is not a
// comment. A whole-line comment is all comment. The comment keeps its marker, so
// comment.length is the length of the line's suffix.
export function splitTrailingComment(text, file = '') {
  if (COMMENT_LINE.test(text)) {
    return { code: '', comment: text };
  }
  const shell = SHELL_LIKE.test(file);
  const singleIsString = SINGLE_QUOTE_STRING.test(file);
  const jsLike = JS_LIKE.test(file);
  let quote = null;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\' && !(shell && quote === "'")) {
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }
    } else if (ch === '"' || ch === '`' || (ch === "'" && singleIsString)) {
      quote = ch;
    } else if (ch === "'") {
      CHAR_LITERAL.lastIndex = i;
      if (CHAR_LITERAL.test(text)) {
        i = CHAR_LITERAL.lastIndex - 1;
      }
    } else if (jsLike && ch === '/' && regexLiteralEnd(text, i) !== -1) {
      i = regexLiteralEnd(text, i);
    } else if (shell
      ? ch === '#' && /\s/.test(text[i - 1] ?? '')
      : ch === '/' && (text[i + 1] === '/' || text[i + 1] === '*')) {
      return { code: text.slice(0, i), comment: text.slice(i) };
    }
  }
  return { code: text, comment: '' };
}

// Rank of a verdict when a line has more than one: a block of a comment or a test
// name is the strongest (it is never dispensed), then any other block, a warning,
// and a quoted name (not a hit).
const verdictRank = (verdict) => {
  if (verdict.severity === 'block') {
    return verdict.kind === 'comment' || verdict.kind === 'test-name' ? 4 : 3;
  }
  return verdict.severity === 'warn' ? 2 : 1;
};

// The verdict of one added line, or null. The trailing comment is judged as a comment
// and the code part by its hit kind; the verdict of the strongest part is returned,
// with its kind and its index in the whole line.
export function judgeAddedLine(file, text) {
  const { code, comment } = splitTrailingComment(text, file);
  const verdicts = [];
  if (comment.trim()) {
    const verdict = judgeLine(comment, 'comment');
    if (verdict) {
      const offset = text.length - comment.length;
      verdicts.push({ ...verdict, kind: 'comment', index: verdict.index < 0 ? -1 : verdict.index + offset });
    }
  }
  if (code.trim()) {
    const kind = hitKind(file, code);
    const verdict = judgeLine(code, kind);
    if (verdict) {
      verdicts.push({ ...verdict, kind });
    }
  }
  if (verdicts.length === 0) {
    return null;
  }
  return verdicts.reduce((best, verdict) => (verdictRank(verdict) > verdictRank(best) ? verdict : best));
}

// Lints the own lines of base..head (see the header).
// One range of the check. The lines that the range adds to diffFrom are attributed (blame at
// head) to the own commits: the first-parent path of ownTip (default: head), without the
// commits in skipOwn. Returns the result, the own commits, the scanned files, the reference
// tips and the parents of head. lintRange adds the merge side on top of it.
function lintOneRange({
  repo = process.cwd(), base, head = 'HEAD', fallbackBase, baseCandidates = [], push = false,
  ownTip = null, skipOwn = new Set(), checkMergedSide = false, ownBranch = undefined,
  unlintedRefs = [],
} = {}) {
  if (!base) {
    throw new UsageError('--base jest wymagany (albo LANG_LINT_BASE); podaj rewizj\u0119 bazy, np. --base <sha>');
  }
  const repoCheck = git(repo, ['rev-parse', '--is-inside-work-tree']);
  if (repoCheck.status !== 0) {
    throw new UsageError(`nie jest katalogiem roboczym git: ${repo}; uruchom polecenie w repozytorium albo podaj --repo <katalog>`);
  }

  const notes = [];
  const zeroBase = ZERO_REV.test(base);
  if (zeroBase && !fallbackBase) {
    throw new UsageError(
      'baza to same zera (nowa ga\u0142\u0105\u017A albo pierwszy push), a nie podano --fallback-base, wi\u0119c nie ma z czym por\u00F3wna\u0107. ' +
        'Jak poprawi\u0107: podaj --fallback-base <domy\u015Blna ga\u0142\u0105\u017A>',
    );
  }
  const headSha = resolveCommit(repo, head, '--head');
  // A manual run on an unlinted branch (head inside an unlinted ref): a candidate that already holds
  // head would make its commits look linted there, which is false for a branch the CI never lints.
  // A zero base then compares with the fallback alone, so the unlinted lines are linted.
  // One for-each-ref --contains over all unlinted refs: a merge-base --is-ancestor per ref (hundreds
  // of claude-* branches) cost a process each, most of the gate's run time.
  const headOnUnlinted = zeroBase && unlintedRefs.length > 0
    && [...refsContaining(repo, headSha, unlintedRefs)].some((ref) => {
      const tip = git(repo, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
      return tip.status === 0;
    });
  const zeroCandidates = headOnUnlinted ? [] : baseCandidates;
  let baseSha;
  if (zeroBase) {
    const choice = chooseZeroBase({
      repo, headSha, fallbackBase, candidatePatterns: zeroCandidates, ownBranch,
    });
    notes.push(...choice.notes);
    baseSha = choice.sha;
  } else {
    baseSha = resolveCommit(repo, base, '--base');
  }

  const mergeBaseResult = git(repo, ['merge-base', baseSha, headSha]);
  const mergeBase = mergeBaseResult.stdout.trim();
  if (mergeBaseResult.status !== 0 || !mergeBase) {
    throw new LintError(
      `brak wsp\u00F3lnej bazy mi\u0119dzy ${baseSha.slice(0, 12)} a ${headSha.slice(0, 12)}: ` +
        'historia mo\u017Ce by\u0107 zbyt p\u0142ytka (git fetch --deepen=N albo --unshallow) ' +
        'albo historie s\u0105 niezwi\u0105zane',
    );
  }
  // A zero base that is a descendant of head (head is an old branch tip, see chooseZeroBase) is no
  // rewind: its note above already says that head has no own lines.
  if (mergeBase === headSha && baseSha !== headSha && !zeroBase) {
    notes.push(
      `base ${baseSha.slice(0, 12)} is ahead of head ${headSha.slice(0, 12)}; ` +
        'empty range, no lines are linted (history was rewound, or base and head are swapped)',
    );
  }
  // The net diff of the range: a push takes it from the previous tip (base), a pull
  // request from the merge base (see the header). A new branch has no previous tip: its
  // zero base is only the closest candidate, so its lines are taken from the merge base,
  // the fork point, as a pull request would take them.
  const diffFrom = push && !zeroBase ? baseSha : mergeBase;

  const excluded = candidateExclusions({
    repo, headSha, candidatePatterns: zeroCandidates,
  });
  if (excluded.length > 0) {
    notes.push(
      `commits reachable from ${excluded.length} candidate branch tip(s) are not counted; ` +
        'they belong to that branch and were linted there',
    );
  }
  // The fallback base tip (the default branch) is excluded too: after a rebase onto a
  // newer default branch, the commits that came in with it are reachable from it, and
  // they were linted on the default branch. Never excluded when it is head itself.
  const fallbackSha = fallbackBase ? resolveCommit(repo, fallbackBase, '--fallback-base') : null;
  const fallbackExcluded = fallbackSha !== null && fallbackSha !== headSha ? [fallbackSha] : [];
  if (fallbackExcluded.length > 0) {
    notes.push(
      `commits reachable from the fallback base ${fallbackBase} are not counted; ` +
        'they belong to the default branch and were linted there',
    );
  }
  const excludedAll = [...excluded, ...fallbackExcluded];
  const ownFrom = ownTip === null ? headSha : resolveCommit(repo, ownTip, '--own-tip');
  const headParents = parentsOf(repo, headSha);
  // The wip side of a merge head is looked for among all candidate tips, the own branch
  // included: a merge made on the wip branch starts from its own remote-tracking tip.
  const wipTips = checkMergedSide && ownTip === null && headParents.length > 1
    ? candidateTips(repo, headSha, baseCandidates)
    : excluded;
  // A merge head without any wip ref: its wip side cannot be placed, so pickWipSide reports it as
  // NOT CHECKED (exit 3) with the fetch command. Its own range is not linted in the meantime, so the
  // default branch never becomes the base of the whole history.
  const noWipRef = checkMergedSide && ownTip === null && headParents.length > 1 && wipTips.length === 0;
  // A zero base with candidate patterns that match no ref in this clone: the wip line that head sits
  // on is unknown, and the closest base is the default branch, so the whole of its history would be
  // linted. That is NOT CHECKED (exit 3) with the fetch that creates the ref. A merge head under
  // --check-merged-side keeps its own message (noWipRef).
  const unresolvedWip = zeroBase && !noWipRef && baseCandidates.length > 0
    && listCandidateRefs(repo, baseCandidates).length === 0;
  const notChecked = noWipRef || unresolvedWip;
  const pickRefs = [...wipTips, ...fallbackExcluded];
  // With the merge pass (--check-merged-side) a merge head is counted by that pass, not as a
  // merge left unlinted here. Without it the head is one more merge not linted, as on base.
  const headIsMerge = checkMergedSide && ownTip === null && headParents.length > 1 ? 1 : 0;
  const firstParentOwn = notChecked ? [] : ownCommits(repo, ownFrom, baseSha, excludedAll);
  const unlintedOwn = notChecked || unlintedRefs.length === 0
    ? []
    : unlintedOwnCommits(repo, ownFrom, baseSha, excludedAll, unlintedRefs);
  if (unlintedOwn.length > 0) {
    notes.push(
      `${unlintedOwn.length} commit(s) reached through a merge from an unlinted branch (${unlintedRefs.join(', ')}) are counted: ` +
        'that branch is not linted on push, so its lines were never checked',
    );
  }
  const commits = notChecked
    ? []
    : [...new Set([...firstParentOwn, ...unlintedOwn])].filter((sha) => !skipOwn.has(sha));
  const mergesListed = notChecked ? [] : ownCommits(repo, ownFrom, baseSha, excludedAll, { merges: true });
  // Head adds nothing to the base (for example, head is the tip of a candidate branch): say so with
  // the SHA, so an empty count is not read as "checked and clean". Notes above already cover the rest.
  if (commits.length === 0 && baseSha !== headSha && !unresolvedWip
    && !notes.some((note) => note.startsWith('HEAD ') || note.includes('is ahead of head'))) {
    notes.push(
      `no own commits in ${baseSha.slice(0, 12)}..${headSha.slice(0, 12)}: no own lines to check against base ${baseSha.slice(0, 12)}`,
    );
  }
  // The head merge is left out of the count only when it is listed: a head that an excluded tip
  // already contains is not in the list, and subtracting it anyway gave -1 (scenario M3).
  const headCountedByMergePass = headIsMerge === 1 && mergesListed.includes(headSha);
  const mergesSkipped = mergesListed.length - (headCountedByMergePass ? 1 : 0);
  if (mergesSkipped > 0) {
    notes.push(
      `${mergesSkipped} merge commit(s) on the first-parent path: lines a merge brings in from a parent ` +
        'belong to that parent and are not counted; only lines that no parent has (written by hand in the merge) are counted',
    );
  }
  const exceptions = loadExceptionList(repo, headSha);

  const result = {
    base: baseSha,
    head: headSha,
    mergeBase,
    diffFrom,
    notes,
    ownCommits: commits.length,
    mergesSkipped,
    mergedInSkipped: 0,
    addedLines: 0,
    inScopeAddedLines: 0,
    scannedFiles: 0,
    movedSkipped: 0,
    webSkipped: 0,
    quotedSkipped: 0,
    allowed: [],
    hits: [],
    warnings: [],
    unchecked: [],
  };
  if (unresolvedWip) {
    // Polish text with \u escapes (see POLISH_LETTERS): the fetch that creates the wip ref.
    result.unchecked.push(
      `brak refu wip pasuj\u0105cego do ${baseCandidates.join(', ')} w tym klonie, wi\u0119c nie wiadomo, ` +
        'na kt\u00F3rej linii historii le\u017Cy HEAD; linie nie zosta\u0142y sprawdzone ' +
        '(bez tego refu baza zerowa pad\u0142aby na ca\u0142\u0105 histori\u0119 domy\u015Blnej ga\u0142\u0119zi); ' +
        'gotowe polecenie: git fetch --no-tags origin <ga\u0142\u0105\u017A wip>:refs/remotes/origin/<ga\u0142\u0105\u017A wip>',
    );
  }
  if (commits.length === 0) {
    return {
      result, commits, scanned: new Set(), refs: pickRefs, candidateRefs: wipTips, headParents,
    };
  }

  const workDir = makeWorkDir();
  try {
    const diffFile = path.join(workDir, 'range.diff');
    // The net diff of the range: the content this range adds to diffFrom. It is
    // limited to the lint scope (plus rename partners) and written to a file.
    const partners = renamePartnerPathspecs(repo, diffFrom, headSha);
    if (partners.incomplete) {
      notes.push(
        `rename detection stopped at ${RENAME_LIMIT} files (git -l); a file moved across the ` +
          'scope boundary may be reported as a removal and an addition, so its Polish lines can be hits',
      );
    }
    const diff = git(repo, rangeDiffArgs({
      from: diffFrom, headSha, diffFile, partnerPathspecs: partners.pathspecs,
    }));
    if (diff.status !== 0) {
      throw new LintError(`git diff nie powi\u00F3d\u0142 si\u0119: ${diff.stderr}`);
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

    // Pass 2: added lines. A Polish-looking line that is not moved, web-cited, or
    // dispensed is a candidate with its severity (judgeLine); whether it is ours is
    // decided next, with blame.
    const scannedFiles = new Set();
    const candidates = [];
    forEachLine(diffFile, createDiffParser({
      onAdded: (entry) => {
        result.addedLines += 1;
        if (!entry.file || outOfScopeReason(entry.file)) {
          return;
        }
        result.inScopeAddedLines += 1;
        scannedFiles.add(entry.file);

        const key = entry.text.trim();
        if (key && (removedCounts.get(key) ?? 0) > 0) {
          removedCounts.set(key, removedCounts.get(key) - 1);
          result.movedSkipped += 1;
          return;
        }
        if (!isPolish(entry.text)) {
          return;
        }
        // A web citation (a backtick-quoted name after `web:`) is exempt as a span
        // only: it is blanked to spaces, its length kept, and the rest is judged.
        let text = entry.text;
        const citation = EXCLUSIONS.lines.find((rule) => rule.pattern.test(text));
        if (citation) {
          text = text.replace(citation.span, (span) => ' '.repeat(span.length));
          result.webSkipped += 1;
        }
        const verdict = judgeAddedLine(entry.file, text);
        if (verdict === null) {
          return;
        }
        if (verdict.severity === 'quoted') {
          result.quotedSkipped += 1;
          return;
        }
        const { kind } = verdict;
        // Comments and test names are never dispensed (they block); a diacritic
        // word in literals, messages and code can be, with a reason (inline marker
        // or list). A warning needs no dispensation.
        if (verdict.severity === 'block' && kind !== 'comment' && kind !== 'test-name') {
          const marker = EXCLUSIONS.allowMarker.exec(entry.text);
          if (marker) {
            result.allowed.push({ file: entry.file, line: entry.line, source: 'inline', reason: marker[1] });
            return;
          }
          const listed = exceptions.get(`${entry.file}\u0000${key}`);
          if (listed !== undefined) {
            result.allowed.push({ file: entry.file, line: entry.line, source: 'list', reason: listed });
            return;
          }
        }
        candidates.push({ ...entry, ...verdict });
      },
      onRemoved: () => {},
    }));
    result.scannedFiles = scannedFiles.size;

    // Ownership: a candidate is a finding only when the commit that introduced its
    // line at head is an own commit. A line that came in with a merged branch or
    // with a candidate branch is counted in mergedInSkipped, never as a finding.
    const ownSet = new Set(commits);
    // A line that blame gives to a merge of the range is the merger's own only when no parent of that
    // merge has it (a line written by hand while resolving a conflict); see mergeParentLines.
    const mergeSet = new Set(mergesListed);
    const parentLinesCache = new Map();
    const owners = new Map();
    for (const entry of candidates) {
      if (!owners.has(entry.file)) {
        owners.set(entry.file, blameLines(repo, headSha, entry.file));
      }
      const commit = owners.get(entry.file).get(entry.line);
      if (commit === undefined) {
        throw new LintError(`nie mo\u017Cna przypisa\u0107 linii ${entry.line} pliku ${entry.file} do commitu na czubku`);
      }
      const handWritten = mergeSet.has(commit)
        && !mergeParentLines(repo, commit, entry.file, parentLinesCache).has(entry.text.trim());
      if (!ownSet.has(commit) && !handWritten) {
        result.mergedInSkipped += 1;
        continue;
      }
      const finding = {
        file: entry.file,
        line: entry.line,
        commit: commit.slice(0, 12),
        kind: entry.kind,
        severity: entry.severity,
        word: entry.word,
        fragment: fragmentAround(entry.text, entry.index),
      };
      (entry.severity === 'block' ? result.hits : result.warnings).push(finding);
    }
    return {
      result, commits, scanned: scannedFiles, refs: pickRefs, candidateRefs: wipTips, headParents,
    };
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

// Lints the own lines of base..head (see the header). With checkMergedSide, a merge head's
// other side is checked as well, against the wip side (see the header, "Merge heads").
export function lintRange(opts = {}) {
  const repo = opts.repo ?? process.cwd();
  const pass = lintOneRange(opts);
  const { result } = pass;
  if (!opts.checkMergedSide || pass.headParents.length < 2) {
    return result;
  }
  if (pass.headParents.length > 2) {
    result.unchecked.push(
      `scalenie o ${pass.headParents.length} rodzicach: strona wip nie jest ustalona, linie pozosta\u0142ych stron nie zosta\u0142y sprawdzone`,
    );
    return result;
  }
  const side = pickWipSide(repo, pass.headParents, { exact: pass.refs, candidates: pass.candidateRefs });
  if (side.reason !== null) {
    result.unchecked.push(side.reason);
    return result;
  }
  // The other side's own commits, judged against wip: the lines the merge adds to wip
  // (diff wip..head) that blame to those commits. The head pass already covered its own
  // first-parent commits, so they are skipped here.
  const other = lintOneRange({
    ...opts,
    head: result.head,
    base: side.wip,
    ownTip: side.other,
    skipOwn: new Set(pass.commits),
    push: false,
  });
  const sideResult = other.result;
  result.hits.push(...sideResult.hits);
  result.warnings.push(...sideResult.warnings);
  result.allowed.push(...sideResult.allowed);
  for (const key of ['addedLines', 'inScopeAddedLines', 'movedSkipped', 'webSkipped', 'quotedSkipped', 'mergedInSkipped']) {
    result[key] += sideResult[key];
  }
  result.ownCommits += sideResult.ownCommits;
  result.mergesSkipped += sideResult.mergesSkipped;
  result.scannedFiles = new Set([...pass.scanned, ...other.scanned]).size;
  result.notes.push(
    `merge head ${result.head.slice(0, 12)}: the other side ${side.other.slice(0, 12)} is checked against the wip side ` +
      `${side.wip.slice(0, 12)}: ${sideResult.ownCommits} own commit(s) not on wip; ` +
      'lines written by hand in the head merge are counted by the head pass',
  );
  if (sideResult.mergesSkipped > 0) {
    result.notes.push(
      `${sideResult.mergesSkipped} merge commit(s) deeper than the head on the other side: lines a merge brings in ` +
        'from a parent belong to that parent and are not counted; lines that no parent has are counted',
    );
  }
  return result;
}

// Report of the whole tracked tree (--report). The same detection, judging and
// dispensations as the blocking check, applied to every in-scope line of the head
// revision instead of the lines a range adds (no blame, no moved-line pass). Nothing
// blocks: the exit code is 0 with any number of findings; errors of the check itself
// keep their codes (2 and 3). Findings are grouped by department (DZIALY.md, the
// AutoBot departments). The first matching rule wins; a heuristic rule is a guess
// from the file name and is marked as one in the report.
const DEPARTMENT_DEFAULT = Object.freeze({ dept: 'D5 CI-NARZEDZIA-I18N', basis: 'regula domyslna' });
export const DEPARTMENT_RULES = Object.freeze([
  { dept: 'D1 RENDERER', basis: 'katalog', pattern: /^rust-port\/renderer\// },
  { dept: 'D1 RENDERER', basis: 'katalog', pattern: /^tools\/web_compare\// },
  { dept: 'D2 OKNO', basis: 'katalog', pattern: /^src-tauri\/src\/gpu3d\// },
  { dept: 'D4 MAPGEN', basis: 'katalog', pattern: /^rust-port\/engine\/src\/mapgen\// },
  {
    dept: 'D3 SILNIK-DTO',
    basis: 'heurystyka: nazwa pliku lub katalogu dto, render, bridge',
    pattern: /^rust-port\/engine\/src\/(?:.*\/)?(?:dto|render|bridge)[^/]*(?:\/|\.rs$)/,
  },
  { dept: 'D3 SILNIK-DTO', basis: 'heurystyka: nazwa pliku', pattern: /^src-tauri\/src\/render_payload\.rs$/ },
  { dept: 'D4 MAPGEN', basis: 'nazwa: testy mapgen (DZIALY.md, sekcja D4)', pattern: /^rust-port\/engine\/tests\/[^/]*mapgen[^/]*\.rs$/ },
  { dept: 'D5 CI-NARZEDZIA-I18N', basis: 'katalog: testy silnika (DZIALY.md, sekcja D5)', pattern: /^rust-port\/engine\/tests\// },
  { dept: 'D6 ROZGRYWKA', basis: 'katalog: reszta rust-port/engine/src', pattern: /^rust-port\/engine\/src\// },
]);

// The department of a file and the basis of the assignment.
export function departmentOf(file) {
  const rule = DEPARTMENT_RULES.find((entry) => entry.pattern.test(file));
  return rule ?? DEPARTMENT_DEFAULT;
}

// The in-scope files of the head revision (tracked, as git lists them).
function reportFiles(repo, headSha) {
  const listed = git(repo, ['ls-tree', '-r', '-z', '--name-only', headSha]);
  if (listed.status !== 0) {
    throw new LintError(`nie mozna odczytac drzewa ${headSha.slice(0, 12)}: ${listed.stderr}`);
  }
  return listed.stdout.split('\0').filter((file) => file !== '' && outOfScopeReason(file) === null);
}

function reportFileLines(repo, headSha, file) {
  const shown = git(repo, ['show', `${headSha}:${file}`]);
  if (shown.status !== 0) {
    throw new LintError(`nie mozna odczytac ${file} w ${headSha.slice(0, 12)}: ${shown.stderr}`);
  }
  return shown.stdout.split('\n');
}

// Judges every in-scope line of the head revision. Returns the files count, the lines
// count, the findings (hits and warnings, each with its department) and the dispensed
// lines with their reason. Dispensations are the same as in the blocking check.
export function reportTree(opts = {}) {
  const repo = opts.repo ?? process.cwd();
  const headSha = resolveCommit(repo, opts.head ?? 'HEAD', '--head');
  const exceptions = loadExceptionList(repo, headSha);
  const files = reportFiles(repo, headSha);
  const result = {
    head: headSha,
    files: files.length,
    linesScanned: 0,
    quotedSkipped: 0,
    webSkipped: 0,
    allowed: [],
    hits: [],
    warnings: [],
  };
  for (const file of files) {
    const lines = reportFileLines(repo, headSha, file);
    result.linesScanned += lines.length;
    lines.forEach((raw, index) => {
      const text = raw.replace(/\r$/, '');
      if (!isPolish(text)) {
        return;
      }
      let judged = text;
      const citation = EXCLUSIONS.lines.find((rule) => rule.pattern.test(text));
      if (citation) {
        judged = text.replace(citation.span, (span) => ' '.repeat(span.length));
        result.webSkipped += 1;
      }
      const verdict = judgeAddedLine(file, judged);
      if (verdict === null) {
        return;
      }
      if (verdict.severity === 'quoted') {
        result.quotedSkipped += 1;
        return;
      }
      const { kind } = verdict;
      const entry = {
        file,
        line: index + 1,
        department: departmentOf(file).dept,
        kind,
        severity: verdict.severity,
        word: verdict.word,
        fragment: fragmentAround(judged, verdict.index),
      };
      if (verdict.severity === 'block' && kind !== 'comment' && kind !== 'test-name') {
        const marker = EXCLUSIONS.allowMarker.exec(text);
        if (marker) {
          result.allowed.push({ ...entry, source: 'inline', reason: marker[1] });
          return;
        }
        const listed = exceptions.get(`${file}\u0000${text.trim()}`);
        if (listed !== undefined) {
          result.allowed.push({ ...entry, source: 'list', reason: listed });
          return;
        }
      }
      (verdict.severity === 'block' ? result.hits : result.warnings).push(entry);
    });
  }
  return result;
}

// The report as text: a header, the findings grouped by department in file and line
// order, and a summary line. Always exit 0 in the caller.
export function reportText(result) {
  const groups = new Map();
  for (const finding of [...result.hits, ...result.warnings]) {
    const list = groups.get(finding.department) ?? [];
    list.push(finding);
    groups.set(finding.department, list);
  }
  const sortKey = (entry) => `${entry.file}\u0000${String(entry.line).padStart(8, '0')}`;
  let stdout = `raport: polskie linie w drzewie ${result.head.slice(0, 12)} (tryb raportu, nie blokuje; kod 0)\n`;
  stdout += `zakres: ${result.files} plikow, ${result.linesScanned} linii; zasady i dopuszczenia jak w trybie blokujacym\n`;
  stdout += 'zasada dzialow: katalogi wg dyspozycje/autobot/workflow/DZIALY.md; heurystyka po nazwie pliku dla D3 ';
  stdout += '(rust-port/engine/src: dto, render, bridge; src-tauri/src/render_payload.rs); ';
  stdout += 'reszta rust-port/engine/src = D6; testy mapgen (nazwa w rust-port/engine/tests) = D4; ';
  stdout += 'pozostale testy silnika = D5; pozostale pliki = D5 (regula domyslna)\n';
  for (const dept of [...groups.keys()].sort()) {
    const list = groups.get(dept).sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : 1));
    const hits = list.filter((entry) => entry.severity === 'block').length;
    stdout += `== ${dept}: trafienia ${hits}, ostrzezenia ${list.length - hits}\n`;
    for (const entry of list) {
      const label = entry.severity === 'block' ? 'trafienie' : 'ostrzezenie';
      stdout += `${entry.file}:${entry.line} [${label}, ${KIND_LABEL[entry.kind]}, "${entry.word}"] ${entry.fragment}\n`;
    }
  }
  const allowedByList = result.allowed.filter((entry) => entry.source === 'list').length;
  stdout += `podsumowanie: trafienia ${result.hits.length}, ostrzezenia ${result.warnings.length}, `
    + `dopuszczone ${result.allowed.length} (lista ${allowedByList}, inline ${result.allowed.length - allowedByList}), `
    + `quoted ${result.quotedSkipped}, web ${result.webSkipped}\n`;
  return stdout;
}

const VALUE_OPTIONS = new Map([
  ['--base', 'base'],
  ['--head', 'head'],
  ['--mode', 'mode'],
  ['--fallback-base', 'fallbackBase'],
  ['--base-candidate', 'baseCandidates'],
  ['--unlinted-ref', 'unlintedRefs'],
  ['--own-branch', 'ownBranch'],
  ['--repo', 'repo'],
]);

export function parseArgs(argv, env = {}) {
  const opts = {
    base: env.LANG_LINT_BASE,
    head: env.LANG_LINT_HEAD || 'HEAD',
    mode: env.LANG_LINT_MODE || 'error',
    fallbackBase: env.LANG_LINT_FALLBACK_BASE,
    ownBranch: env.LANG_LINT_OWN_BRANCH,
    baseCandidates: [],
    unlintedRefs: [],
    repo: process.cwd(),
    json: false,
    push: false,
    checkMergedSide: false,
    report: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--json') {
      opts.json = true;
      continue;
    }
    if (arg === '--report') {
      opts.report = true;
      continue;
    }
    if (arg === '--push') {
      opts.push = true;
      continue;
    }
    if (arg === '--check-merged-side') {
      opts.checkMergedSide = true;
      continue;
    }
    const key = VALUE_OPTIONS.get(arg);
    if (!key) {
      throw new UsageError(`nieznany argument: ${arg}`);
    }
    const value = argv[i + 1];
    if (value === undefined || value.startsWith('--')) {
      throw new UsageError(`${arg} wymaga warto\u015Bci`);
    }
    if (key === 'baseCandidates' || key === 'unlintedRefs') {
      opts[key].push(value);
    } else {
      opts[key] = value;
    }
    i += 1;
  }
  if (opts.mode !== 'warn' && opts.mode !== 'error') {
    throw new UsageError(`--mode musi by\u0107 "warn" albo "error", podano "${opts.mode}"`);
  }
  return opts;
}

// Polish texts of the messages, with letters as escapes (see POLISH_LETTERS).
const WHAT_DIACRITIC = 'Polskie znaki';
const WHAT_PLAIN = 'Polskie s\u0142owo bez znak\u00F3w diakrytycznych';
const WARN_PREFIX = 'Ostrze\u017Cenie, nie blokuje: ';

// Polish message for one finding: file, line, the word found, how to fix it, and how
// to dispense it (a block). A warning names the same things and says it does not block.
export function hitMessage(hit) {
  const what = POLISH_DIACRITICS.test(hit.word) ? WHAT_DIACRITIC : WHAT_PLAIN;
  const head = `${what} (${KIND_LABEL[hit.kind]}) w nowej linii: "${hit.word}" w ` +
    `${hit.file}:${hit.line}.`;
  if (hit.severity !== 'block') {
    return `${WARN_PREFIX}${head} Nie wp\u0142ywa na wynik; napisz kod i komentarze po angielsku.`;
  }
  if (hit.kind === 'comment' || hit.kind === 'test-name') {
    return `${head} Jak poprawi\u0107: komentarze i nazwy test\u00F3w nie maj\u0105 dopuszczenia: napisz po angielsku.`;
  }
  return `${head} Jak poprawi\u0107: napisz kod i komentarze po angielsku. ` +
    'Jak dopu\u015Bci\u0107 z powodem: dopisz na tej linii "i18n-allow: <pow\u00F3d>" ' +
    `albo wpis w ${EXCEPTION_LIST_FILE} (\u015Bcie\u017Cka, TAB, dok\u0142adny tekst linii, TAB, pow\u00F3d).`;
}

// GitHub workflow command escaping.
const escapeData = (s) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const escapeProperty = (s) => escapeData(s).replace(/:/g, '%3A').replace(/,/g, '%2C');

// Exit code of a failure: 2 for the caller's mistakes (usage, exception list) and for a bug of
// this script (ScriptError), 3 for a check that did not finish because of the clone or git (see
// the header). The caller reports 2 as red and 3 as not checked.
export function exitCodeOfFailure(err) {
  return err instanceof UsageError || err instanceof ConfigError || err instanceof ScriptError ? 2 : 3;
}

// Maps an error to the one line the CLI prints.
export function describeFailure(err) {
  if (err instanceof UsageError) {
    return `error: ${err.message}`;
  }
  if (err instanceof ConfigError) {
    return `error: ${EXCEPTION_LIST_FILE}: ${err.message}`;
  }
  if (err instanceof ScriptError) {
    return `error: b\u0142\u0105d samego skryptu kontroli, to nie wynik sprawdzania kodu: ${err.message}`;
  }
  return `error: awaria kontroli, to nie wina kodu: ${err.message}`;
}

// Runs the CLI and returns { exitCode, stdout, stderr } without exiting. Every failure is
// one line on stderr; its exit code is 2 or 3 (see exitCodeOfFailure). The own branch is
// only what --own-branch or LANG_LINT_OWN_BRANCH says (CI passes the pushed branch). It is
// never taken from the checked-out branch: a local run on a branch whose remote-tracking tip
// is HEAD then gets that tip as the zero base, so nothing already pushed is counted again.
export function runCli(argv, env = process.env) {
  try {
    const opts = parseArgs(argv, env);
    if (opts.report) {
      // Report mode: nothing blocks, so the exit code is 0 with any findings (--base, --mode
      // and the range options are not used).
      const report = reportTree(opts);
      const stdout = opts.json
        ? `${JSON.stringify({ mode: 'report', exitCode: 0, ...report }, null, 2)}\n`
        : reportText(report);
      return { exitCode: 0, stdout, stderr: '' };
    }
    const result = lintRange(opts);
    // A not-checked side is never green, in either mode. In error mode a hit wins (1); in warn mode
    // a hit is only a warning, so it does not replace the not-checked code (3).
    let exitCode = 0;
    if (opts.mode === 'error' && result.hits.length > 0) {
      exitCode = 1;
    } else if (result.unchecked.length > 0) {
      exitCode = 3;
    }
    if (opts.json) {
      return { exitCode, stdout: `${JSON.stringify({ mode: opts.mode, exitCode, ...result }, null, 2)}\n`, stderr: '' };
    }
    let stdout = '';
    for (const note of result.notes) {
      stdout += `note: ${note}\n`;
    }
    for (const reason of result.unchecked) {
      stdout += `nie sprawdzono: ${reason}\n`;
    }
    for (const finding of [...result.hits, ...result.warnings]) {
      const blocking = finding.severity === 'block';
      const level = opts.mode === 'error' && blocking ? 'error' : 'warning';
      const title = blocking ? 'Nowy kod po polsku' : 'Nowy kod po polsku (ostrze\u017Cenie)';
      const message = hitMessage(finding);
      stdout += `::${level} file=${escapeProperty(finding.file)},line=${finding.line},title=${title}::${escapeData(message)}\n`;
      stdout += `${finding.file}:${finding.line}: ${finding.kind}: ${finding.fragment}\n`;
    }
    stdout +=
      `new-code-en: ${result.hits.length} hit(s); ${result.warnings.length} warning(s); ` +
      `${result.inScopeAddedLines} in-scope added line(s) ` +
      `in ${result.scannedFiles} file(s) checked; own commits ${result.ownCommits}; ` +
      `merges not linted ${result.mergesSkipped}; merged-in not counted ${result.mergedInSkipped}; ` +
      `moved ${result.movedSkipped}; ` +
      `web-citations ${result.webSkipped}; quoted ${result.quotedSkipped}; ` +
      `allowed ${result.allowed.length}; mode=${opts.mode}\n`;
    return { exitCode, stdout, stderr: '' };
  } catch (err) {
    const failure = toLintError(err);
    return { exitCode: exitCodeOfFailure(failure), stdout: '', stderr: `${describeFailure(failure)}\n` };
  }
}

const isMain = process.argv[1] !== undefined
  && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  installGateAbortCleanup();
  const outcome = runCli(process.argv.slice(2));
  process.stdout.write(outcome.stdout);
  process.stderr.write(outcome.stderr);
  process.exitCode = outcome.exitCode;
}

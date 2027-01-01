// Tests for check-new-code-en.mjs. Run: node --test tools/i18n/check-new-code-en.test.mjs
// Every fixture is built in a throwaway git repository created with mkdtemp.
// Polish letters are written as \u escapes so this file passes its own check.

import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ConfigError, EXCEPTION_LIST_FILE, EXCLUSIONS, LintError, RENAME_LIMIT, SCOPE_PATHSPECS, UsageError, forEachLine,
  git as runGit, hitKind, outOfScopeReason, parseExceptionList, parseUnifiedDiff, rangeDiffArgs,
  renamePartnerPathspecs, toLintError, unquoteGitPath, blankQuoted, judgeLine, judgeAddedLine,
  splitTrailingComment, describeFailure, exitCodeOfFailure, parseArgs, departmentOf, DEPARTMENT_RULES,
  refsContaining,
} from './check-new-code-en.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.join(HERE, 'check-new-code-en.mjs');
const ZERO_SHA = '0'.repeat(40);

// Polish text (ASCII-only in this source).
const PL_COMMENT = '// Obs\u0142uga gracza\n';
const PL_LITERAL = 'const label = "Zr\u00F3b ruch";\n';
const CLEAN_RS = 'pub fn tura() -> u32 { 1 }\n';
const CLEAN_JS = 'export const tura = 1;\n';

function git(repo, args) {
  const result = spawnSync(
    'git',
    ['-C', repo, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
      '-c', 'commit.gpgsign=false', ...args],
    { encoding: 'utf8' },
  );
  if (result.status !== 0) {
    throw new Error(`git ${args.join(' ')} failed: ${result.stderr}`);
  }
  return result.stdout.trim();
}

// Every temporary directory is recorded here and removed after the run.
const tempDirs = [];
after(() => {
  for (const dir of tempDirs) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function tempDir(prefix) {
  const dir = mkdtempSync(path.join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

function makeRepo() {
  const dir = tempDir('new-code-en-');
  git(dir, ['init', '-q', '-b', 'main']);
  return dir;
}

// Writes files, removes the listed paths, commits everything, returns the SHA.
function commit(repo, files, message, removed = []) {
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(repo, rel);
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, content);
  }
  for (const rel of removed) {
    rmSync(path.join(repo, rel), { force: true });
  }
  git(repo, ['add', '-A']);
  git(repo, ['commit', '-q', '--allow-empty', '-m', message]);
  return git(repo, ['rev-parse', 'HEAD']);
}

function lint(repo, args) {
  const result = spawnSync(process.execPath, [SCRIPT, '--repo', repo, ...args], { encoding: 'utf8' });
  return { code: result.status, stdout: result.stdout, stderr: result.stderr };
}

// JSON runs default to warn mode, so a test that counts hits reads exit 0; a test
// about the blocking exit code passes --mode error explicitly.
function lintJson(repo, args) {
  const mode = args.includes('--mode') ? [] : ['--mode', 'warn'];
  const result = lint(repo, [...args, ...mode, '--json']);
  return { code: result.code, stderr: result.stderr, ...(result.stdout ? JSON.parse(result.stdout) : {}) };
}

test('exclusion table: every entry has an id and a reason', () => {
  for (const entry of [...EXCLUSIONS.paths, ...EXCLUSIONS.lines]) {
    assert.ok(entry.id, 'entry needs an id');
    assert.ok(entry.reason && entry.reason.length > 10, `entry ${entry.id} needs a reason`);
  }
});

test('hit: Polish comment in new in-scope code, warn mode exits 0 with annotation', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'rust-port/engine/src/lib.rs': CLEAN_RS }, 'base');
  commit(repo, { 'rust-port/engine/src/lib.rs': CLEAN_RS + PL_COMMENT }, 'add comment');

  const run = lint(repo, ['--base', base, '--mode', 'warn']);
  assert.equal(run.code, 0);
  assert.match(run.stdout, /^::warning file=rust-port\/engine\/src\/lib\.rs,line=2,title=/m);

  const json = lintJson(repo, ['--base', base, '--mode', 'warn']);
  assert.equal(json.hits.length, 1);
  assert.equal(json.hits[0].file, 'rust-port/engine/src/lib.rs');
  assert.equal(json.hits[0].line, 2);
  assert.equal(json.hits[0].kind, 'comment');
});

test('hit: error mode exits 1 with error annotation, clean diff exits 0', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/i18n/a.mjs': CLEAN_JS }, 'base');
  commit(repo, { 'tools/i18n/a.mjs': CLEAN_JS + PL_LITERAL }, 'literal');
  const hit = lint(repo, ['--base', base, '--mode', 'error']);
  assert.equal(hit.code, 1);
  assert.match(hit.stdout, /^::error file=tools\/i18n\/a\.mjs,line=2/m);

  const clean = makeRepo();
  const cleanBase = commit(clean, { 'tools/i18n/a.mjs': CLEAN_JS }, 'base');
  commit(clean, { 'tools/i18n/a.mjs': CLEAN_JS + 'export const x = 2;\n' }, 'clean');
  const ok = lint(clean, ['--base', cleanBase, '--mode', 'error']);
  assert.equal(ok.code, 0);
  assert.match(ok.stdout, /0 hit\(s\)/);
});

test('hit: a string with a label is reported as message, clean lines are checked but not hit', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'src-tauri/src/a.rs': CLEAN_RS }, 'base');
  commit(repo, { 'src-tauri/src/a.rs': CLEAN_RS + PL_LITERAL }, 'literal');
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.hits.length, 1);
  assert.equal(json.hits[0].kind, 'message');
  assert.ok(json.inScopeAddedLines >= 1);
});

test('scope: .sh and .yml under tools/ and .github/ are checked', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'seed.txt': 'x\n' }, 'base');
  commit(repo, {
    'tools/run.sh': `# Uruchomi\u0107 test\n`,
    '.github/workflows/x.yml': `# Obs\u0142uga\n`,
  }, 'scripts');
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.hits.length, 2);
});

// [expected reason from outOfScopeReason, file]. The reason names the exclusion
// id, so a test fails if a file is excluded by a different rule than intended.
const PATH_EXCLUSIONS = [
  ['excluded: outside-port-scope', 'gra/src/a.ts'],
  ['excluded: outside-port-scope', 'dyspozycje/tools/a.mjs'],
  ['excluded: outside-port-scope', 'docs/guide/a.mjs'],
  ['excluded: locales', 'rust-port/i18n/locales/pl.mjs'],
  ['excluded: fixtures-and-vectors', 'rust-port/engine/tests/fixtures/v.rs'],
  ['excluded: fixtures-and-vectors', 'rust-port/renderer/tests/repin3d_fixtures/x.ts'],
  ['excluded: fixtures-and-vectors', 'tools/i18n/vectors/v.mjs'],
  ['excluded: fixtures-and-vectors', 'rust-port/engine/tests/p6_m08_vectors/gen_m08_vectors.mjs'],
  ['excluded: fixtures-and-vectors', 'rust-port/engine/tests/p6_repin_unit_replace_vectors/x.rs'],
  ['excluded: pinned-web-copies', 'tools/pin-manifest.mjs'],
  ['excluded: pinned-web-copies', 'rust-port/pinned/copy.rs'],
  ['outside scope directories', 'src/app.ts'],
  ['extension not in scope list', 'tools/data.json'],
  ['extension not in scope list', 'rust-port/engine/README.md'],
];

for (const [reason, file] of PATH_EXCLUSIONS) {
  const id = reason.replace(/^excluded: /, '');
  test(`exclusion ${id}: ${file} is not scanned (reason: ${reason})`, () => {
    assert.equal(outOfScopeReason(file), reason);
    const repo = makeRepo();
    const base = commit(repo, { 'seed.txt': 'x\n' }, 'base');
    commit(repo, { [file]: PL_COMMENT + PL_LITERAL }, 'excluded file');
    const json = lintJson(repo, ['--base', base]);
    assert.equal(json.exitCode, 0);
    assert.equal(json.hits.length, 0);
    assert.equal(json.inScopeAddedLines, 0);
  });
}

// Git C-quotes paths with a quote, a backslash, a TAB or a control character
// even with core.quotePath=false. Such files must be scanned, not skipped.
test('C-quoted paths: quote, backslash and TAB in file names are scanned', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'seed.txt': 'x\n' }, 'base');
  commit(repo, {
    'tools/a"b.mjs': PL_COMMENT,
    'tools/back\\slash.mjs': PL_COMMENT,
    'tools/tab\tx.mjs': PL_COMMENT,
  }, 'quoted names');
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.exitCode, 0);
  assert.equal(json.scannedFiles, 3);
  assert.equal(json.hits.length, 3);
  assert.deepEqual(json.hits.map((hit) => hit.file).sort(), ['tools/a"b.mjs', 'tools/back\\slash.mjs', 'tools/tab\tx.mjs'].sort());
});

test('unquoteGitPath: undoes C-style quoting and returns plain paths unchanged', () => {
  assert.equal(unquoteGitPath('"b/tools/a\\"b.mjs"'), 'b/tools/a"b.mjs');
  assert.equal(unquoteGitPath('"b/tools/back\\\\slash.mjs"'), 'b/tools/back\\slash.mjs');
  assert.equal(unquoteGitPath('"b/tools/tab\\tx.mjs"'), 'b/tools/tab\tx.mjs');
  // Octal escapes are UTF-8 bytes: \303\263 is the letter o with acute (U+00F3).
  assert.equal(unquoteGitPath('"b/tools/\\303\\263.mjs"'), 'b/tools/\u00F3.mjs');
  assert.equal(unquoteGitPath('b/tools/plain.mjs'), 'b/tools/plain.mjs');
});

test('control: the same content in an in-scope path is a hit', () => {
  assert.equal(outOfScopeReason('rust-port/i18n/pl.mjs'), null);
  const repo = makeRepo();
  const base = commit(repo, { 'seed.txt': 'x\n' }, 'base');
  commit(repo, { 'rust-port/i18n/pl.mjs': PL_COMMENT + PL_LITERAL }, 'in scope');
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.hits.length, 2);
});

test('line exclusion: a backtick-quoted web citation is exempt and counted', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + '// web: `Obs\u0142uga gracza`\n' }, 'web');
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.hits.length, 0);
  assert.equal(json.webSkipped, 1);
});

test('line exclusion: web citation is recognized after #, -- and /* comment markers too', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.sh': 'echo ok\n', 'tools/b.yml': 'a: 1\n', 'tools/c.mjs': CLEAN_JS }, 'base');
  commit(repo, {
    'tools/a.sh': 'echo ok\n# web: `Obs\u0142uga gracza`\n',
    'tools/b.yml': 'a: 1\n-- web: `Obs\u0142uga gracza`\n',
    'tools/c.mjs': CLEAN_JS + '/* web: `Obs\u0142uga gracza` */\n',
  }, 'web forms');
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.hits.length, 0);
  assert.equal(json.webSkipped, 3);
});

// Only the quoted name is exempt: Polish prose after web: and a trailing comment still block.
test('line exclusion: only the quoted web name is exempt; prose after web: still blocks', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, {
    'tools/a.mjs': CLEAN_JS
      + '// web: `Wloczkarz` brak danych w silniku\n' // i18n-allow: test data, Polish word by design
      + '// web: Obs\u0142uga gracza\n'
      + 'let q = 1; // web: brak danych w silniku\n', // i18n-allow: test data, Polish word by design
  }, 'web prose');
  const json = lintJson(repo, ['--base', base]);
  assert.deepEqual(json.hits.map((hit) => [hit.line, hit.kind, hit.word]), [
    [2, 'comment', 'brak'], [3, 'comment', 'Obs\u0142uga'], [4, 'comment', 'brak'],
  ]);
  assert.equal(json.webSkipped, 1);
});

test('line exclusion: i18n-allow with a reason skips the line and records the reason', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, {
    'tools/a.mjs': CLEAN_JS + 'const key = "Obs\u0142uga"; // i18n-allow: legacy save-file key\n',
  }, 'allowed');
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.hits.length, 0);
  assert.equal(json.allowed.length, 1);
  assert.equal(json.allowed[0].reason, 'legacy save-file key');
});

test('line exclusion: i18n-allow without a reason does not exempt the line', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + '// Obs\u0142uga // i18n-allow:\n' }, 'no reason');
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.hits.length, 1);
  assert.equal(json.allowed.length, 0);
});

test('K4 new branch: zero base without --fallback-base fails loudly', () => {
  const repo = makeRepo();
  commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  const run = lint(repo, ['--base', ZERO_SHA]);
  assert.equal(run.code, 2);
  assert.match(run.stderr, /same zera/);
});

test('K4 new branch: zero base with --fallback-base lints only the branch own lines', () => {
  const repo = makeRepo();
  const main = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'main');
  git(repo, ['checkout', '-q', '-b', 'feature']);
  commit(repo, { 'tools/a.mjs': CLEAN_JS + PL_COMMENT }, 'feature hit');
  const json = lintJson(repo, ['--base', ZERO_SHA, '--fallback-base', main]);
  assert.equal(json.exitCode, 0);
  assert.equal(json.hits.length, 1);
  assert.equal(json.mergeBase, main);
  assert.match(json.notes[0], /fallback base/);
});

test('K4 base ahead of head (rewound push): exit 0, empty range, note says base is ahead', () => {
  const repo = makeRepo();
  const first = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'first');
  const second = commit(repo, { 'tools/a.mjs': CLEAN_JS + PL_COMMENT }, 'second, Polish comment');
  const json = lintJson(repo, ['--base', second, '--head', first]);
  assert.equal(json.exitCode, 0);
  assert.equal(json.hits.length, 0);
  assert.equal(json.inScopeAddedLines, 0);
  assert.equal(json.mergeBase, first);
  assert.match(json.notes[0], /is ahead of head/);
  const same = lintJson(repo, ['--base', first, '--head', first]);
  assert.equal(same.exitCode, 0);
  assert.equal(same.notes.length, 0, 'base equal to head is an empty range without a note');
});

test('K4 rename without content change: no hits, even if the Polish line predates the base', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'rust-port/engine/src/a.rs': CLEAN_RS + PL_COMMENT }, 'base');
  commit(repo, { 'rust-port/engine/src/b.rs': CLEAN_RS + PL_COMMENT }, 'rename', ['rust-port/engine/src/a.rs']);
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.hits.length, 0);
  assert.equal(json.inScopeAddedLines, 0);
});

test('K4 rename with a changed Polish line: only the changed line is a hit, under the new path', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'rust-port/engine/src/a.rs': CLEAN_RS + PL_COMMENT }, 'base');
  commit(repo, {
    'rust-port/engine/src/b.rs': CLEAN_RS + '// Obs\u0142ugi gracza (zmiana)\n',
  }, 'rename and edit', ['rust-port/engine/src/a.rs']);
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.hits.length, 1);
  assert.equal(json.hits[0].file, 'rust-port/engine/src/b.rs');
  assert.equal(json.hits[0].line, 2);
});

test('K4 moved line between files is not new and is not a hit', () => {
  const repo = makeRepo();
  const base = commit(repo, {
    'rust-port/engine/src/a.rs': CLEAN_RS + PL_COMMENT,
    'rust-port/engine/src/b.rs': 'pub fn b() {}\n',
  }, 'base');
  commit(repo, {
    'rust-port/engine/src/a.rs': CLEAN_RS,
    'rust-port/engine/src/b.rs': 'pub fn b() {}\n' + PL_COMMENT,
  }, 'move');
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.hits.length, 0);
  assert.equal(json.movedSkipped, 1);
});

test('K4 line removed from an excluded file is not a move: the same text added to code is a hit', () => {
  const repo = makeRepo();
  const base = commit(repo, {
    'rust-port/i18n/locales/pl.mjs': PL_COMMENT,
    'tools/a.mjs': CLEAN_JS,
  }, 'base');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + PL_COMMENT }, 'copy from locales into code', ['rust-port/i18n/locales/pl.mjs']);
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.exitCode, 0);
  assert.equal(json.movedSkipped, 0);
  assert.deepEqual(json.hits.map((hit) => [hit.file, hit.line]), [['tools/a.mjs', 2]]);
});

test('K4 line removed from a deleted in-scope file is a move: not a hit', () => {
  const repo = makeRepo();
  const base = commit(repo, {
    'tools/old.mjs': PL_COMMENT + CLEAN_JS,
  }, 'base');
  commit(repo, { 'tools/new.mjs': CLEAN_JS + PL_COMMENT }, 'moved to a new file', ['tools/old.mjs']);
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.exitCode, 0);
  assert.equal(json.hits.length, 0);
  assert.equal(json.movedSkipped, 1);
});

test('K4 merge, PR base (base = main tip): a Polish line already on main is not re-reported', () => {
  const repo = makeRepo();
  commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'main root');
  git(repo, ['checkout', '-q', '-b', 'feature']);
  commit(repo, { 'tools/feature.mjs': CLEAN_JS }, 'feature clean');
  git(repo, ['checkout', '-q', 'main']);
  const mainTip = commit(repo, { 'tools/main.mjs': CLEAN_JS + PL_COMMENT }, 'main hit');
  git(repo, ['checkout', '-q', 'feature']);
  git(repo, ['merge', '-q', '--no-edit', 'main']);
  const json = lintJson(repo, ['--base', mainTip, '--head', 'HEAD']);
  assert.equal(json.exitCode, 0);
  assert.equal(json.hits.length, 0);
  assert.equal(json.inScopeAddedLines, 1);
});

// B1: a dev merges wip into the dev branch. The wip lines were linted on the wip
// push; the dev is charged only for the dev's own lines.
test('B1 dev merges wip into own branch: merged-in wip line is not counted, the own Polish line is', () => {
  const repo = makeRepo();
  const main = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'main root');
  git(repo, ['checkout', '-q', '-b', 'wip']);
  commit(repo, { 'tools/wip.mjs': CLEAN_JS + PL_COMMENT }, 'wip commit with a Polish comment');
  git(repo, ['checkout', '-q', main]);
  git(repo, ['checkout', '-q', '-b', 'dev']);
  const devBefore = commit(repo, { 'tools/dev.mjs': CLEAN_JS }, 'dev clean');
  commit(repo, { 'tools/dev.mjs': CLEAN_JS + PL_LITERAL }, 'dev own Polish literal');
  git(repo, ['merge', '-q', '--no-edit', 'wip']);

  const withCandidate = lintJson(repo, [
    '--base', devBefore, '--own-branch', 'dev', '--base-candidate', 'refs/heads/wip', '--mode', 'error',
  ]);
  assert.equal(withCandidate.exitCode, 1);
  assert.deepEqual(withCandidate.hits.map((hit) => hit.file), ['tools/dev.mjs']);
  assert.equal(withCandidate.hits[0].kind, 'message');

  // Without the candidate option the blame check alone gives the same answer.
  const withoutCandidate = lintJson(repo, ['--base', devBefore]);
  assert.deepEqual(withoutCandidate.hits.map((hit) => hit.file), ['tools/dev.mjs']);
  assert.equal(withoutCandidate.mergedInSkipped, 1);
});

// B1: an orchestrator merges a feature branch into wip. The feature line was
// linted on the feature push; the merger is not charged for it. A later direct
// commit of the merger is checked.
test('B1 orchestrator merges a feature branch into wip: merged-in feature line is not counted, a direct commit is', () => {
  const repo = makeRepo();
  const main = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'main root');
  git(repo, ['checkout', '-q', '-b', 'feature']);
  commit(repo, { 'tools/feature.mjs': CLEAN_JS + PL_COMMENT }, 'feature commit with a Polish comment');
  git(repo, ['checkout', '-q', main]);
  git(repo, ['checkout', '-q', '-b', 'wip']);
  const wipBefore = commit(repo, { 'tools/wip.mjs': CLEAN_JS }, 'wip clean');
  commit(repo, { 'tools/wip2.mjs': CLEAN_JS }, 'wip own clean commit, so the range has an own commit');
  git(repo, ['merge', '-q', '--no-edit', 'feature']);
  const mergeTip = git(repo, ['rev-parse', 'HEAD']);

  const merged = lintJson(repo, [
    '--base', wipBefore, '--own-branch', 'wip', '--base-candidate', 'refs/heads/feature',
  ]);
  assert.equal(merged.exitCode, 0);
  assert.equal(merged.hits.length, 0);
  assert.equal(merged.mergedInSkipped, 1);

  commit(repo, { 'tools/wip.mjs': CLEAN_JS + PL_COMMENT }, 'direct wip commit with a Polish comment');
  const direct = lintJson(repo, ['--base', mergeTip, '--own-branch', 'wip']);
  assert.deepEqual(direct.hits.map((hit) => [hit.file, hit.kind]), [['tools/wip.mjs', 'comment']]);
});

// Churn: a Polish line added and rewritten in English in the same range is not a
// hit, because the range diff (what the pull request shows) does not contain it.
test('net diff: a Polish line added and rewritten in English inside the range is not a hit', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + PL_COMMENT }, 'first: Polish comment');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + '// Handling of the player\n' }, 'second: rewritten in English');
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.exitCode, 0);
  assert.equal(json.hits.length, 0);
});

test('dispensation list: an entry with path, exact line text and reason allows the line (source list)', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/i18n/a.mjs': CLEAN_JS }, 'base');
  const head = commit(repo, {
    'tools/i18n/a.mjs': CLEAN_JS + PL_LITERAL,
    [EXCEPTION_LIST_FILE]: 'tools/i18n/a.mjs\tconst label = "Zr\u00F3b ruch";\tgame data name, test vector\n',
  }, 'literal with a reason in the list');
  assert.equal(head.length, 40);
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.exitCode, 0);
  assert.equal(json.hits.length, 0);
  assert.deepEqual(json.allowed.map((entry) => [entry.source, entry.reason]), [['list', 'game data name, test vector']]);
});

test('dispensation list: an entry without a reason is a configuration error, red with exit 2', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/i18n/a.mjs': CLEAN_JS }, 'base');
  commit(repo, {
    'tools/i18n/a.mjs': CLEAN_JS + PL_LITERAL,
    [EXCEPTION_LIST_FILE]: 'tools/i18n/a.mjs\tconst label = "Zr\u00F3b ruch";\t\n',
  }, 'entry without a reason');
  const run = lint(repo, ['--base', base]);
  assert.equal(run.code, 2);
  assert.match(run.stderr, /^error: tools\/i18n\/kod-en-dopuszczenia\.tsv: wiersz 1: .*wpis bez powodu/m);
  assert.match(run.stderr, /Jak poprawi\u0107: dopisz pow\u00F3d/);
});

test('dispensation list: a line with the wrong number of fields is a configuration error', () => {
  assert.throws(() => parseExceptionList('tools/a.mjs\tonly two fields\n'), (err) => err instanceof ConfigError
    && /oczekiwano 3 p\u00F3l/.test(err.message));
  const entries = parseExceptionList('# comment\n\ntools/a.mjs\tx = "Zr\u00F3b";\tpowod\n');
  assert.equal(entries.get('tools/a.mjs\u0000x = "Zr\u00F3b";'), 'powod');
});

// B3: the annotation names the file, the line, the word found, how to fix it and
// how to dispense it. The text is Polish.
test('B3 message: the annotation names file, line, the word found, the fix and the dispensation, in Polish', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + PL_COMMENT }, 'comment');
  const run = lint(repo, ['--base', base]);
  assert.equal(run.code, 1);
  assert.match(run.stdout, /^::error file=tools\/a\.mjs,line=2,title=Nowy kod po polsku::/m);
  assert.match(run.stdout, /tools\/a\.mjs:2: comment:/);
  assert.match(run.stdout, /"Obs\u0142uga"/);
  // A comment is never dispensed, so the annotation names no dispensation route.
  assert.match(run.stdout, /Jak poprawi\u0107: komentarze i nazwy test\u00F3w nie maj\u0105 dopuszczenia: napisz po angielsku\./);
  assert.doesNotMatch(run.stdout, /i18n-allow/);
  assert.doesNotMatch(run.stdout, /kod-en-dopuszczenia\.tsv/);
});

test('B3 message: a Polish literal names the inline marker and the list as the dispensation', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + PL_LITERAL }, 'literal');
  const run = lint(repo, ['--base', base]);
  assert.equal(run.code, 1);
  assert.match(run.stdout, /Jak dopu\u015Bci\u0107 z powodem: dopisz na tej linii "i18n-allow: <pow\u00F3d>"/);
  assert.match(run.stdout, /kod-en-dopuszczenia\.tsv/);
});

// B6: a failure of the check itself (base object missing) is not a defect in the code.
test('B6 infrastructure: a missing base object is a check failure that says it is not the code', () => {
  const repo = makeRepo();
  commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  const run = lint(repo, ['--base', '1234567890abcdef1234567890abcdef12345678']);
  assert.equal(run.code, 3);
  assert.match(run.stderr, /^error: awaria kontroli, to nie wina kodu: --base "1234567890ab.*" nie jest commitem w tym klonie/m);
});

// B5: unaccented Polish words block as well; English words with the same stems do not (next two tests).
test('B5 unaccented Polish word is a hit; an English line is not', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + '// brak wpisu w tabeli\n' + '// the marker is missing\n' }, 'unaccented'); // i18n-allow: test data, Polish word by design
  const json = lintJson(repo, ['--base', base]);
  assert.deepEqual(json.hits.map((hit) => [hit.line, hit.kind, hit.word]), [[2, 'comment', 'brak']]); // i18n-allow: test data, Polish word by design
});

// B5: English words that contain a Polish stem (brake, bitwise, armies, ArmIK, linearMipmapLinear) are not hits.
test('B5 English words with a Polish stem are not hits', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, {
    'tools/a.mjs': CLEAN_JS
      + '// Brake power is computed per army, see the linear interpolation below.\n'
      + 'export const brakePowerArmy = (armies) => armies * 2;\n'
      + 'export const bitwiseMask = 0xff;\n'
      + 'const kit = ArmIkKit;\n'
      + 'const filter = TextureFilter.LinearMipmapLinear;\n'
      + 'const enemy = enemy_armies.length;\n',
  }, 'english');
  const json = lintJson(repo, ['--base', base]);
  assert.deepEqual(json.hits, []);
});

// B5: Polish forms next to those exclusions still hit (the forms are in the test body).
test('B5 Polish stems next to the English exclusions still hit', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + '// bitwy\n' + '// Obsluga armii\n' + '// brakuje wpisu\n' }, 'polish'); // i18n-allow: test data, Polish words by design
  const json = lintJson(repo, ['--base', base]);
  assert.deepEqual(json.hits.map((hit) => hit.word), ['bitw', 'armi', 'brak']); // i18n-allow: test data, Polish words by design
});

// B5 round 2: an unaccented word blocks only as an ordinary word in a comment or a test name.
test('B5 r2: an unaccented word in code or in a literal is a warning, so error mode still exits 0', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + 'export const koszt_armii = 1;\n' + 'const tag = "brak wpisu";\n' }, 'code and literal'); // i18n-allow: test data, Polish words by design
  const run = lint(repo, ['--base', base, '--mode', 'error']);
  assert.equal(run.code, 0);
  assert.match(run.stdout, /^::warning file=tools\/a\.mjs,line=2,title=Nowy kod po polsku \(ostrze/m);
  const json = lintJson(repo, ['--base', base]);
  assert.deepEqual(json.hits, []);
  assert.deepEqual(json.warnings.map((hit) => [hit.line, hit.kind, hit.severity]), [[2, 'code', 'warn'], [3, 'literal', 'warn']]);
});

test('B5 r2: a name in a comment (snake_case, call, path) is a warning; an ordinary word in the same file blocks', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, {
    'tools/a.mjs': CLEAN_JS
      + '// see koszt_armii and brakuje(x) and tools/brak.mjs\n' // i18n-allow: test data, Polish names by design
      + '// wpis brak\n', // i18n-allow: test data, Polish word by design
  }, 'names and a word');
  const json = lintJson(repo, ['--base', base]);
  assert.deepEqual(json.hits.map((hit) => [hit.line, hit.word]), [[3, 'brak']]); // i18n-allow: test data, Polish word by design
  assert.deepEqual(json.warnings.map((hit) => [hit.line, hit.kind]), [[2, 'comment']]);
});

test('B5 r2: an unaccented word quoted in backticks in a comment is a warning, not a hit', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + '// nazwa `brak` z danych gry\n' }, 'quoted unaccented'); // i18n-allow: test data, Polish word by design
  const json = lintJson(repo, ['--base', base]);
  assert.deepEqual(json.hits, []);
  assert.equal(json.warnings.length, 1);
});

test('B5 r2: diacritics quoted in backticks in a comment are not a hit alone; an ordinary word outside the quote blocks', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, {
    'tools/a.mjs': CLEAN_JS
      + '// Jednostka `W\u0142\u00F3cznik` z danych gry\n' // i18n-allow: test data, Polish words by design
      + '// Zasi\u0119g `W\u0142\u00F3cznik`\n'
      + 'const unit = `W\u0142\u00F3cznik`;\n'
      + '// see `W\u0142\u00F3cznik` in the data\n',
  }, 'quoted diacritics');
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.quotedSkipped, 1);
  assert.deepEqual(json.hits.map((hit) => [hit.line, hit.kind, hit.word]), [
    [2, 'comment', 'Jednostk'], [3, 'comment', 'Zasi\u0119g'], [4, 'literal', 'W\u0142\u00F3cznik'],
  ]);
});

test('B5 r2: in a test name a plain unaccented word blocks, a name only warns', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/x.test.mjs': CLEAN_JS }, 'base');
  commit(repo, {
    'tools/x.test.mjs': CLEAN_JS
      + "\u0074est('brak wpisu', () => {});\n" // i18n-allow: test data, Polish word by design
      + "test('koszt_armii liczy', () => {});\n", // i18n-allow: test data, Polish name by design
  }, 'test names');
  const json = lintJson(repo, ['--base', base]);
  assert.deepEqual(json.hits.map((hit) => [hit.line, hit.kind, hit.word]), [[2, 'test-name', 'brak']]);
  assert.deepEqual(json.warnings.map((hit) => [hit.line, hit.kind]), [[3, 'test-name']]);
});

test('B5 r2 message: a plain unaccented hit is named as a plain word, a warning says it does not block', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + '// brak wpisu\n' + 'export const koszt_armii = 1;\n' }, 'plain and name'); // i18n-allow: test data, Polish word by design
  const run = lint(repo, ['--base', base, '--mode', 'error']);
  assert.equal(run.code, 1);
  assert.match(run.stdout, /Polskie s\u0142owo bez znak\u00F3w diakrytycznych \(komentarz\)/);
  assert.match(run.stdout, /^::warning file=tools\/a\.mjs,line=3,title=Nowy kod po polsku \(ostrze.*Ostrze.*nie blokuje/m);
});

test('B5 r2 judgeLine: ordinary words block, names and quoted words do not', () => {
  assert.equal(judgeLine('// brak wpisu', 'comment').severity, 'block'); // i18n-allow: test data, Polish word by design
  assert.equal(judgeLine('// Brak.', 'comment').severity, 'block'); // i18n-allow: test data, Polish word by design
  assert.equal(judgeLine('// wiersz: Brak', 'comment').severity, 'block'); // i18n-allow: test data, Polish word by design
  assert.equal(judgeLine('// liczBraki', 'comment').severity, 'warn'); // i18n-allow: test data, Polish name by design
  assert.equal(judgeLine('// zob. obiekt.brak', 'comment').severity, 'warn'); // i18n-allow: test data, Polish word by design
  assert.equal(judgeLine('// a-brak-b', 'comment').severity, 'warn'); // i18n-allow: test data, Polish word by design
  assert.equal(judgeLine('// a::brak', 'comment').severity, 'warn'); // i18n-allow: test data, Polish word by design
  assert.equal(judgeLine('// the brake is on', 'comment'), null);
  assert.equal(judgeLine('const x = 1;', 'code'), null);
  assert.equal(judgeLine('const tag = "brak";', 'literal').severity, 'warn'); // i18n-allow: test data, Polish word by design
  assert.equal(blankQuoted('a `b` c'), 'a     c');
});

// B5 round 2: a test name blocks through its title only; an identifier on a fn line is code.
test('B5 r2 judgeLine: a plain word in the title of test() blocks; a fn line identifier only warns', () => {
  assert.equal(judgeLine("\u0074est('brak wpisu', () => {});", 'test-name').severity, 'block'); // i18n-allow: test data, Polish word by design
  assert.equal(judgeLine('fn with_gracze(text: &str, gracze: Value) -> String {', 'test-name').severity, 'warn'); // i18n-allow: test data, Polish word by design
  assert.equal(judgeLine("test('koszt_armii liczy', () => {});", 'test-name').severity, 'warn'); // i18n-allow: test data, Polish name by design
  assert.equal(judgeLine("test('K2 mutacja', () => {}); const brak = 1;", 'test-name').severity, 'warn'); // i18n-allow: test data, Polish word by design
  assert.equal(judgeLine("it('za\u017C\u00F3\u0142\u0107', () => {});", 'test-name').severity, 'block');
});

// B5 r3: the ordinary unaccented word is judged before the quoted case, so a quoted name
// with diacritics does not hide a word outside the backticks.
test('B5 r3 judgeLine: an ordinary word next to a quoted name blocks; a quoted name alone does not', () => {
  const unit = '`W\u0142\u00F3cznik`';
  assert.equal(judgeLine(`// jednostka ${unit} ma dane`, 'comment').severity, 'block'); // i18n-allow: test data, Polish word by design
  assert.equal(judgeLine(`// zob. ${unit}; brak danych`, 'comment').severity, 'block'); // i18n-allow: test data, Polish word by design
  assert.equal(judgeLine(`// web: ${unit} brak danych`, 'comment').severity, 'block'); // i18n-allow: test data, Polish word by design
  assert.equal(judgeLine(`// see ${unit} in the data`, 'comment').severity, 'quoted');
});

test('B5 r3 end to end: the quoted-name comments with an ordinary word exit 1 in error mode', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  const unit = '`W\u0142\u00F3cznik`';
  commit(repo, {
    'tools/a.mjs': CLEAN_JS
      + `// jednostka ${unit} ma dane\n` // i18n-allow: test data, Polish word by design
      + `// zob. ${unit}; brak danych\n` // i18n-allow: test data, Polish word by design
      + `// see ${unit} in the data\n`,
  }, 'quoted name with ordinary words');
  const run = lint(repo, ['--base', base, '--mode', 'error']);
  assert.equal(run.code, 1);
  const json = lintJson(repo, ['--base', base]);
  assert.deepEqual(json.hits.map((hit) => [hit.line, hit.kind, hit.word]), [
    [2, 'comment', 'jednostk'], [3, 'comment', 'brak'],
  ]);
  assert.equal(json.quotedSkipped, 1);
});

test('B5 r3 web: an ordinary word after a quoted web name blocks once the quote is exempt', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + '// web: `W\u0142\u00F3cznik` brak danych\n' }, 'web quote and word'); // i18n-allow: test data, Polish word by design
  const json = lintJson(repo, ['--base', base]);
  assert.deepEqual(json.hits.map((hit) => [hit.line, hit.kind, hit.word]), [[2, 'comment', 'brak']]);
  assert.equal(json.webSkipped, 1);
});

// B2: comments and test names block; a dispensation marker on them is ignored.
test('B2 comments and test names are never dispensed: a marker on them still blocks', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS, 'tools/x.test.mjs': CLEAN_JS }, 'base');
  commit(repo, {
    'tools/a.mjs': CLEAN_JS + '// Obs\u0142uga // i18n-allow: powod\n',
    'tools/x.test.mjs': CLEAN_JS + "test('za\u017C\u00F3\u0142\u0107', () => {}); // i18n-allow: powod\n",
  }, 'comment and test name with markers');
  const json = lintJson(repo, ['--base', base]);
  assert.deepEqual(json.hits.map((hit) => hit.kind).sort(), ['comment', 'test-name']);
  assert.equal(json.allowed.length, 0);
});

test('hit kinds: comment, test name in a test file, message with a message-like call, literal, code', () => {
  assert.equal(hitKind('tools/a.mjs', '// Obs\u0142uga'), 'comment');
  assert.equal(hitKind('tools/x.test.mjs', "test('za\u017C\u00F3\u0142\u0107', () => {"), 'test-name');
  assert.equal(hitKind('tools/a.mjs', 'throw new Error("Zr\u00F3b ruch");'), 'message');
  assert.equal(hitKind('tools/a.mjs', 'const x = "Zr\u00F3b";'), 'literal');
  assert.equal(hitKind('tools/a.mjs', 'const zasieg = 1;'), 'code'); // i18n-allow: test data, Polish word by design
});

// A fn line with a Polish literal is a literal (the data it returns); a test title stays a test name.
test('hit kind: a fn line with a Polish literal in a test file is a literal, not a test name', () => {
  assert.equal(hitKind('rust-port/engine/tests/units.rs', 'fn nazwa() -> &\'static str { "W\u0142\u00F3cznik" }'), 'literal');
  assert.equal(hitKind('rust-port/engine/tests/units.rs', 'fn with_gracze() {}'), 'test-name'); // i18n-allow: test data, Polish name by design
  assert.equal(hitKind('tools/x.test.mjs', "test('za\u017C\u00F3\u0142\u0107', () => {"), 'test-name');
});

test('hit kind: a fn line with a Polish literal reports the literal as a block, dispensable with a reason', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'rust-port/engine/tests/units.rs': 'fn a() {}\n' }, 'base');
  commit(repo, {
    'rust-port/engine/tests/units.rs': 'fn a() {}\n'
      + 'fn nazwa() -> &\'static str { "W\u0142\u00F3cznik" }\n'
      + 'fn nazwa2() -> &\'static str { "W\u0142\u00F3cznik" } // i18n-allow: game data unit name\n',
  }, 'fn literals');
  const json = lintJson(repo, ['--base', base]);
  assert.deepEqual(json.hits.map((hit) => [hit.line, hit.kind, hit.word]), [[2, 'literal', 'W\u0142\u00F3cznik']]);
  assert.equal(json.allowed.length, 1);
});

// A trailing comment after code is judged as a comment: it blocks and no marker dispenses it.
test('trailing comment after code: an ordinary word blocks, a marker does not dispense it, a quoted name is not a hit', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, {
    'tools/a.mjs': CLEAN_JS
      + 'let n = 3; // brak danych\n' // i18n-allow: test data, Polish word by design
      + 'let w = 1; // W\u0142\u00F3cznik jest jednostk\u0105 // i18n-allow: powod\n'
      + 'let v = 2; // see `W\u0142\u00F3cznik` in the data\n',
  }, 'trailing');
  const json = lintJson(repo, ['--base', base]);
  assert.deepEqual(json.hits.map((hit) => [hit.line, hit.kind, hit.word]), [[2, 'comment', 'brak'], [3, 'comment', 'W\u0142\u00F3cznik']]);
  assert.equal(json.allowed.length, 0);
  assert.equal(json.quotedSkipped, 1);
});

test('splitTrailingComment: a marker inside a string, a char literal or a lifetime is not a comment', () => {
  assert.deepEqual(splitTrailingComment('const u = "a // b"; // c', 'tools/a.mjs'), { code: 'const u = "a // b"; ', comment: '// c' });
  assert.deepEqual(splitTrailingComment("const u = 'a // b'; // c", 'tools/a.mjs'), { code: "const u = 'a // b'; ", comment: '// c' });
  assert.deepEqual(splitTrailingComment("let c = '/'; // x", 'rust-port/a.rs'), { code: "let c = '/'; ", comment: '// x' });
  assert.deepEqual(splitTrailingComment("fn f<'a>(x: &'a str) -> u8 { 1 } // x", 'rust-port/a.rs'), { code: "fn f<'a>(x: &'a str) -> u8 { 1 } ", comment: '// x' });
  assert.deepEqual(splitTrailingComment('x(); /* y */', 'tools/a.mjs'), { code: 'x(); ', comment: '/* y */' });
  assert.deepEqual(splitTrailingComment('key: v # note', 'tools/a.yml'), { code: 'key: v ', comment: '# note' });
  assert.deepEqual(splitTrailingComment('echo $# x', 'tools/a.sh'), { code: 'echo $# x', comment: '' });
  assert.deepEqual(splitTrailingComment('#[derive(Debug)] struct A; // x', 'rust-port/a.rs'), { code: '#[derive(Debug)] struct A; ', comment: '// x' });
  assert.deepEqual(splitTrailingComment('#[derive(Debug)] struct A;', 'rust-port/a.rs'), { code: '#[derive(Debug)] struct A;', comment: '' });
});

// English words with a Polish stem (a diplomacy term, a name, a word of the same root) are not hits.
test('B5 English words Armistice, Armin, Armitage and armillary are not hits', () => {
  assert.equal(judgeLine('// Armistice was signed in turn 40.', 'comment'), null);
  assert.equal(judgeLine('// Armin and Armitage met.', 'comment'), null);
  assert.equal(judgeLine('// armillary sphere', 'comment'), null);
  assert.equal(judgeLine('// Armii jest wiele', 'comment').severity, 'block'); // i18n-allow: test data, Polish word by design
  assert.equal(judgeAddedLine('tools/a.mjs', '// Armistice was signed in turn 40.'), null);
});

test('K4 shallow clone: base missing from the clone fails loudly', () => {
  const src = makeRepo();
  const first = commit(src, { 'tools/a.mjs': CLEAN_JS }, 'first');
  commit(src, { 'tools/a.mjs': CLEAN_JS + PL_COMMENT }, 'second');
  const parent = path.join(tempDir('new-code-en-clone-'), 'clone');
  const cloned = spawnSync('git', ['clone', '-q', '--depth', '1', `file://${src}`, parent], { encoding: 'utf8' });
  assert.equal(cloned.status, 0, cloned.stderr);

  const run = lint(parent, ['--base', first]);
  assert.equal(run.code, 3);
  assert.match(run.stderr, /nie jest commitem w tym klonie/);
  assert.equal(run.stdout, '');
});

test('K4 shallow clone: disjoint history yields a no-merge-base error, not success', () => {
  const main = makeRepo();
  commit(main, { 'tools/a.mjs': CLEAN_JS }, 'main root');
  commit(main, { 'tools/a.mjs': CLEAN_JS + PL_COMMENT }, 'main tip');
  const other = makeRepo();
  commit(other, { 'tools/o.mjs': CLEAN_JS }, 'unrelated root');

  const parent = path.join(tempDir('new-code-en-clone-'), 'clone');
  const cloned = spawnSync('git', ['clone', '-q', '--depth', '1', `file://${main}`, parent], { encoding: 'utf8' });
  assert.equal(cloned.status, 0, cloned.stderr);
  const fetched = spawnSync(
    'git', ['-C', parent, 'fetch', '-q', '--depth', '1', `file://${other}`, 'main:refs/remotes/origin/other'],
    { encoding: 'utf8' },
  );
  assert.equal(fetched.status, 0, fetched.stderr);

  const run = lint(parent, ['--base', 'refs/remotes/origin/other']);
  assert.equal(run.code, 3);
  assert.match(run.stderr, /brak wsp\u00F3lnej bazy/);
});

test('usage errors exit 2: bad mode, unknown argument, missing base, not a repository', () => {
  const repo = makeRepo();
  commit(repo, { 'seed.txt': 'x\n' }, 'base');
  const badMode = lint(repo, ['--base', 'HEAD', '--mode', 'loud']);
  assert.equal(badMode.code, 2);
  assert.match(badMode.stderr, /--mode musi by\u0107/);

  const unknown = lint(repo, ['--base', 'HEAD', '--frobnicate']);
  assert.equal(unknown.code, 2);
  assert.match(unknown.stderr, /nieznany argument/);

  const noBase = lint(repo, []);
  assert.equal(noBase.code, 2);
  assert.match(noBase.stderr, /--base jest wymagany/);

  const notRepo = tempDir('new-code-en-plain-');
  const plain = lint(notRepo, ['--base', 'HEAD']);
  assert.equal(plain.code, 2);
  assert.match(plain.stderr, /nie jest katalogiem roboczym git|nie jest commitem/);
});

test('parseUnifiedDiff: header lines are not content, deleted files add nothing', () => {
  const diff = [
    'diff --git a/tools/x.sh b/tools/x.sh',
    '--- a/tools/x.sh',
    '+++ b/tools/x.sh',
    '@@ -3,2 +3,1 @@',
    '--- old comment',
    '+new line',
    'diff --git a/tools/gone.mjs b/tools/gone.mjs',
    '--- a/tools/gone.mjs',
    '+++ /dev/null',
    '@@ -1 +0,0 @@',
    '-removed',
  ].join('\n');
  const parsed = parseUnifiedDiff(diff);
  assert.deepEqual(parsed.added, [{ file: 'tools/x.sh', line: 3, text: 'new line' }]);
  assert.deepEqual(parsed.removed.map((r) => r.text), ['-- old comment', 'removed']);
});

test('parseUnifiedDiff: a path with a space loses the TAB git appends to the +++ line', () => {
  const diff = [
    'diff --git a/tools/sub dir/a.mjs b/tools/sub dir/a.mjs',
    '--- a/tools/sub dir/a.mjs',
    '+++ b/tools/sub dir/a.mjs\t',
    '@@ -0,0 +1 @@',
    '+x',
  ].join('\n');
  assert.deepEqual(parseUnifiedDiff(diff).added, [{ file: 'tools/sub dir/a.mjs', line: 1, text: 'x' }]);
  assert.equal(outOfScopeReason('tools/sub dir/a.mjs'), null);
});

test('exclusion pinned-web-copies is narrowed: other pin-* names are in scope', () => {
  assert.equal(outOfScopeReason('tools/pin-manifest.mjs'), 'excluded: pinned-web-copies');
  assert.equal(outOfScopeReason('tools/pin-helper.mjs'), null);
  assert.equal(outOfScopeReason('rust-port/engine/src/pin-exec.rs'), null);
});

test('parseUnifiedDiff: removed lines carry the old path, added lines the new path', () => {
  const diff = [
    'diff --git a/rust-port/i18n/locales/pl.mjs b/tools/new.mjs',
    'similarity index 60%',
    'rename from rust-port/i18n/locales/pl.mjs',
    'rename to tools/new.mjs',
    '--- a/rust-port/i18n/locales/pl.mjs',
    '+++ b/tools/new.mjs',
    '@@ -1 +1 @@',
    '-old text',
    '+new text',
    'diff --git a/tools/gone.mjs b/tools/gone.mjs',
    '--- a/tools/gone.mjs',
    '+++ /dev/null',
    '@@ -1 +0,0 @@',
    '-removed',
  ].join('\n');
  const parsed = parseUnifiedDiff(diff);
  assert.deepEqual(parsed.removed, [
    { file: 'rust-port/i18n/locales/pl.mjs', text: 'old text' },
    { file: 'tools/gone.mjs', text: 'removed' },
  ]);
  assert.deepEqual(parsed.added, [{ file: 'tools/new.mjs', line: 1, text: 'new text' }]);
});

test('scope: a path with a space is still scanned (git TAB after the name)', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'seed.txt': 'x\n' }, 'base');
  commit(repo, { 'tools/sub dir/a.mjs': CLEAN_JS + PL_COMMENT }, 'spaced path');
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.inScopeAddedLines, 2);
  assert.equal(json.hits.length, 1);
  assert.equal(json.hits[0].file, 'tools/sub dir/a.mjs');
});

// R6-1: the diff is read in chunks, and git limits it to the lint scope.

test('R6-1 streaming: forEachLine yields the same lines for every chunk size, multi-byte letters included', () => {
  const dir = tempDir('new-code-en-chunks-');
  const file = path.join(dir, 'range.diff');
  const text = `+// Obs\u0142uga gracza\n${'y'.repeat(40)}\n\n-old \u00F3\n+last line without newline`;
  writeFileSync(file, text);
  const expected = text.split('\n');
  for (const chunkBytes of [1, 2, 3, 7, 64, 1024]) {
    const lines = [];
    forEachLine(file, (line) => lines.push(line), chunkBytes);
    assert.deepEqual(lines, expected, `chunk size ${chunkBytes}`);
  }
});

test('R6-1 rename partners: a file moved in from outside the scope is still a rename, not new code', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'gra/legacy.ts': PL_COMMENT + CLEAN_JS }, 'base');
  commit(repo, { 'rust-port/legacy.ts': PL_COMMENT + CLEAN_JS }, 'move gra file into the port', ['gra/legacy.ts']);
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.exitCode, 0);
  assert.equal(json.hits.length, 0);
  assert.equal(json.inScopeAddedLines, 0);
});

test('R6-1 rename partners: a file moved out of scope keeps its unchanged lines as removals, so a copy in code is a hit', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/old.mjs': PL_COMMENT + CLEAN_JS }, 'base');
  commit(repo, {
    'docs/old.mjs': PL_COMMENT + CLEAN_JS,
    'tools/new.mjs': CLEAN_JS + PL_COMMENT,
  }, 'move tools file out of scope, copy its Polish line into code', ['tools/old.mjs']);
  const json = lintJson(repo, ['--base', base]);
  assert.equal(json.exitCode, 0);
  assert.deepEqual(json.hits.map((hit) => [hit.file, hit.line]), [['tools/new.mjs', 2]]);
  assert.equal(json.movedSkipped, 0);
});

// R6-2: a new branch is linted against the closest candidate, not always the default branch.

test('R6-2 zero base: the candidate with the fewest commits to head wins over the fallback', () => {
  const repo = makeRepo();
  commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'main root');
  git(repo, ['checkout', '-q', '-b', 'rust-port-wip/civ3-old']);
  const wipTip = commit(repo, { 'tools/wip.mjs': CLEAN_JS }, 'wip tip');
  git(repo, ['checkout', '-q', '-b', 'feature']);
  commit(repo, { 'tools/feature.mjs': CLEAN_JS + PL_COMMENT }, 'feature hit');

  const json = lintJson(repo, [
    '--base', ZERO_SHA, '--fallback-base', 'main',
    '--base-candidate', 'refs/heads/rust-port-wip/civ3-*',
  ]);
  assert.equal(json.exitCode, 0);
  assert.equal(json.mergeBase, wipTip);
  assert.deepEqual(json.hits.map((hit) => [hit.file, hit.line]), [['tools/feature.mjs', 2]]);
  assert.match(json.notes[0], /linting against candidate base refs\/heads\/rust-port-wip\/civ3-old/);
  assert.match(json.notes[1], /main=2, refs\/heads\/rust-port-wip\/civ3-old=1/);
});

test('R6-2 zero base: the fallback wins when it is closer than every candidate', () => {
  const repo = makeRepo();
  const root = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'main root');
  git(repo, ['branch', 'rust-port-wip/civ3-older', root]);
  const mainTip = commit(repo, { 'tools/b.mjs': CLEAN_JS }, 'main tip');
  git(repo, ['checkout', '-q', '-b', 'feature']);
  commit(repo, { 'tools/feature.mjs': CLEAN_JS + PL_COMMENT }, 'feature hit');

  const json = lintJson(repo, [
    '--base', ZERO_SHA, '--fallback-base', 'main',
    '--base-candidate', 'refs/heads/rust-port-wip/civ3-*',
  ]);
  assert.equal(json.exitCode, 0);
  assert.equal(json.mergeBase, mainTip);
  assert.match(json.notes[0], /linting against fallback base main/);
  assert.equal(json.hits.length, 1);
});

test('R6-2 zero base: on a tie in commit count the fallback is chosen', () => {
  const repo = makeRepo();
  const root = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'main root');
  git(repo, ['checkout', '-q', '-b', 'rust-port-wip/civ3-tie']);
  commit(repo, { 'tools/tie.mjs': CLEAN_JS }, 'candidate commit');
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/feature.mjs': CLEAN_JS + PL_COMMENT }, 'feature hit');

  const json = lintJson(repo, [
    '--base', ZERO_SHA, '--fallback-base', 'main',
    '--base-candidate', 'refs/heads/rust-port-wip/civ3-*',
  ]);
  assert.equal(json.exitCode, 0);
  assert.equal(json.mergeBase, root);
  assert.match(json.notes[0], /linting against fallback base main/);
  assert.equal(json.hits.length, 1);
});

test('R6-2 zero base: a candidate named like the own branch is a candidate when its tip is not head', () => {
  // Replaces the earlier rule "the own branch is never a candidate": that rule sent a merge made
  // on the wip branch to the default branch and counted the whole wip history (see the regression
  // test "zero base on the wip branch itself" below). The own-branch flag changes the base only when a
  // candidate named like it sits at head (see the H3 tests).
  const repo = makeRepo();
  commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'main root');
  git(repo, ['checkout', '-q', '-b', 'rust-port-wip/civ3-other']);
  commit(repo, { 'tools/other.mjs': CLEAN_JS }, 'other tip');
  git(repo, ['checkout', '-q', '-b', 'rust-port-wip/civ3-own']);
  const own = commit(repo, { 'tools/own.mjs': CLEAN_JS }, 'own tip, the branch being pushed');
  git(repo, ['checkout', '-q', '-b', 'feature']);
  commit(repo, { 'tools/feature.mjs': CLEAN_JS + PL_COMMENT }, 'feature hit');

  const args = ['--base', ZERO_SHA, '--fallback-base', 'main', '--base-candidate', 'refs/heads/rust-port-wip/civ3-*'];
  const without = lintJson(repo, args);
  assert.equal(without.mergeBase, own, 'without --own-branch the closest candidate is the own branch');

  const withOwn = lintJson(repo, [...args, '--own-branch', 'rust-port-wip/civ3-own']);
  assert.equal(withOwn.exitCode, 0);
  assert.equal(withOwn.mergeBase, own);
  assert.deepEqual(withOwn.hits.map((hit) => hit.file), ['tools/feature.mjs']);
});

test('zero base on the wip branch itself: its remote-tracking tip is the base, so lines already pushed are not counted', () => {
  // The local gate runs with --base 000..., --push and no --own-branch. The
  // remote-tracking ref of that branch is its previous tip. With that ref skipped as a candidate the
  // base fell back to the default branch, and every old line of the branch was counted again.
  // Expected: one hit, from the merged branch (feature). The old Polish line on wip is not counted.
  const wipName = 'rust-port-wip/civ3-own';
  const repo = makeRepo();
  const root = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'root');
  git(repo, ['update-ref', 'refs/remotes/origin/main', root]);
  git(repo, ['checkout', '-q', '-b', wipName]);
  commit(repo, { 'tools/old.mjs': CLEAN_JS + PL_COMMENT }, 'wip: Polish comment, already pushed');
  const tip = commit(repo, { 'tools/w.mjs': CLEAN_JS }, 'wip work, already pushed');
  git(repo, ['update-ref', 'refs/remotes/origin/rust-port-wip/civ3-own', tip]);
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/b.mjs': CLEAN_JS + PL_COMMENT }, 'feature: Polish comment');
  git(repo, ['checkout', '-q', wipName]);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature into wip', 'feature']);

  const flags = [
    '--base', ZERO_SHA, '--fallback-base', 'main',
    '--base-candidate', 'refs/remotes/origin/rust-port-wip/civ3-*', '--push', '--check-merged-side',
  ];
  const json = lintJson(repo, flags);
  assert.equal(json.mergeBase, tip, 'the remote-tracking tip of the own branch is the zero base');
  assert.equal(json.unchecked.length, 0, JSON.stringify(json.unchecked));
  assert.deepEqual(json.hits.map((hit) => hit.file), ['tools/b.mjs'], JSON.stringify(json.hits));
  const run = lint(repo, [...flags, '--mode', 'error']);
  assert.equal(run.code, 1, run.stdout + run.stderr);
  assert.doesNotMatch(run.stdout, /tools\/old\.mjs/);
});

test('zero base is the default branch: lines already on the own pushed tip are not counted again', () => {
  // Regression (Final Control, round 3): the own branch's remote-tracking tip was left out of the
  // excluded candidate tips, so its pushed commits were counted whenever the zero base was not that
  // tip. Here the default branch already holds feature X, so it is the closest base and the range
  // starts before the pushed commit P1 with the Polish comment. P1 is reachable from the pushed tip
  // P2, so it must not be counted. The control at the end shows the range is still linted.
  const wipName = 'rust-port-wip/civ3-own';
  const repo = makeRepo();
  commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'root');
  git(repo, ['checkout', '-q', '-b', wipName]);
  commit(repo, { 'tools/legacy.mjs': CLEAN_JS + PL_COMMENT }, 'own P1: Polish comment, already pushed');
  const pushed = commit(repo, { 'tools/p2.mjs': CLEAN_JS }, 'own P2, already pushed');
  git(repo, ['update-ref', 'refs/remotes/origin/rust-port-wip/civ3-own', pushed]);
  git(repo, ['checkout', '-q', '-b', 'feature', 'main']);
  for (let i = 1; i <= 5; i += 1) {
    commit(repo, { [`tools/x${i}.mjs`]: CLEAN_JS }, `feature X${i}`);
  }
  git(repo, ['checkout', '-q', 'main']);
  git(repo, ['merge', '--ff-only', '-q', 'feature']);
  const mainTip = git(repo, ['rev-parse', 'main']);
  git(repo, ['checkout', '-q', wipName]);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature into own', 'feature']);
  commit(repo, { 'tools/n.mjs': CLEAN_JS }, 'own new commit, not pushed');

  const flags = [
    '--base', ZERO_SHA, '--fallback-base', 'main',
    '--base-candidate', 'refs/remotes/origin/rust-port-wip/civ3-*', '--push', '--own-branch', wipName,
  ];
  const json = lintJson(repo, flags);
  assert.equal(json.mergeBase, mainTip, 'the default branch is the zero base in this layout');
  assert.deepEqual(json.hits.map((hit) => hit.file), [], JSON.stringify(json.hits));
  assert.equal(json.exitCode, 0);
  const run = lint(repo, [...flags, '--mode', 'error']);
  assert.equal(run.code, 0, run.stdout + run.stderr);
  assert.doesNotMatch(run.stdout, /tools\/legacy\.mjs/);

  // Control: a new Polish line on the own branch is still a hit, so the range is linted.
  commit(repo, { 'tools/n2.mjs': CLEAN_JS + PL_COMMENT }, 'own new commit with a Polish comment');
  const control = lintJson(repo, flags);
  assert.deepEqual(control.hits.map((hit) => hit.file), ['tools/n2.mjs'], JSON.stringify(control.hits));
});

test('N1 zero base on a plain commit: the own pushed tip is the base, so its Polish line is not counted again', () => {
  // Scenario N1 of round 4. A new plain commit (HEAD is not a merge) on a branch whose name matches
  // the candidate pattern. Its remote-tracking tip is the previous push, which holds a Polish line.
  // The base 0e5c01ce7 skipped the own-named candidate, fell back to the default branch and counted
  // that pushed line again (exit 1). Now the own tip is the closest base and its commits are
  // excluded. This is a deliberate difference from base 0e5c01ce7 on a plain commit (exception to
  // criterion L4, recorded in the map entry for code-language.yml). Control: a new line is a hit.
  const wipName = 'rust-port-wip/civ3-own';
  const repo = makeRepo();
  commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'root');
  git(repo, ['checkout', '-q', '-b', wipName]);
  const pushed = commit(repo, { 'tools/w.mjs': CLEAN_JS + PL_COMMENT }, 'wip: Polish comment, already pushed');
  git(repo, ['update-ref', 'refs/remotes/origin/rust-port-wip/civ3-own', pushed]);
  commit(repo, { 'tools/n.mjs': CLEAN_JS }, 'plain new commit, not pushed');

  const flags = [
    '--base', ZERO_SHA, '--fallback-base', 'main',
    '--base-candidate', 'refs/remotes/origin/rust-port-wip/civ3-*', '--push',
  ];
  const json = lintJson(repo, flags);
  assert.equal(json.mergeBase, pushed, 'the own pushed tip is the zero base');
  assert.deepEqual(json.hits, [], JSON.stringify(json.hits));
  assert.equal(json.code, 0);
  assert.equal(json.ownCommits, 1, 'only the new commit is counted');

  commit(repo, { 'tools/n2.mjs': CLEAN_JS + PL_COMMENT }, 'plain commit with a Polish comment');
  const control = lintJson(repo, flags);
  assert.deepEqual(control.hits.map((hit) => hit.file), ['tools/n2.mjs'], JSON.stringify(control.hits));
  assert.equal(control.code, 0, 'warn mode: the hit is a warning, the exit code stays 0');
});

test('M3 merge head already inside a candidate tip: no merge is left unlinted (0, not -1), and not-checked is never green', () => {
  // HEAD is a merge that the pushed tip of the wip branch already contains. The range from that tip
  // is empty, so the merge is not in the list of merges on the path. It was subtracted anyway and
  // the summary said "merges not linted -1" (scenario M3 of round 4).
  const wipName = 'rust-port-wip/civ3-own';
  const repo = makeRepo();
  const root = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'root');
  git(repo, ['checkout', '-q', '-b', wipName]);
  commit(repo, { 'tools/w1.mjs': CLEAN_JS }, 'wip 1');
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/f.mjs': CLEAN_JS + PL_COMMENT }, 'feature: Polish comment');
  git(repo, ['checkout', '-q', wipName]);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature into wip', 'feature']);
  const merge = git(repo, ['rev-parse', 'HEAD']);
  commit(repo, { 'tools/t.mjs': CLEAN_JS }, 'wip tip, already pushed');
  git(repo, ['update-ref', 'refs/remotes/origin/rust-port-wip/civ3-own', 'HEAD']);
  git(repo, ['checkout', '-q', '--detach', merge]);

  const flags = [
    '--base', ZERO_SHA, '--fallback-base', 'main',
    '--base-candidate', 'refs/remotes/origin/rust-port-wip/civ3-*', '--push', '--check-merged-side',
  ];
  const json = lintJson(repo, flags);
  assert.equal(json.mergesSkipped, 0, JSON.stringify(json.notes));
  assert.deepEqual(json.notes.filter((note) => /merge commit\(s\) on the first-parent path/.test(note)), []);
  assert.ok(json.unchecked.length > 0, 'the wip side of this head cannot be told apart: not checked');
  assert.equal(json.code, 3, 'warn mode: a side that is not checked gives exit 3, never 0');
  assert.equal(lint(repo, [...flags, '--mode', 'error']).code, 3);
  const run = lint(repo, [...flags, '--mode', 'warn']);
  assert.equal(run.code, 3);
  assert.match(run.stdout, /merges not linted 0;/);
});

// B7: a local run without --own-branch does not take the current branch as the own branch.
test('B7 local run: the checked-out branch is not taken as the own branch; its remote-tracking tip is the zero base', () => {
  // The local gate (map entry, no --own-branch) passes only the remote-tracking candidates. The
  // remote-tracking tip of the checked-out branch is its previous tip: it is the zero base for the
  // local run (as for the explicit --own-branch run), so only the new commit is counted.
  const repo = makeRepo();
  commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'main root');
  git(repo, ['checkout', '-q', '-b', 'rust-port-wip/civ3-other']);
  commit(repo, { 'tools/other.mjs': CLEAN_JS }, 'other tip');
  git(repo, ['checkout', '-q', '-b', 'rust-port-wip/civ3-own']);
  const oldTip = commit(repo, { 'tools/own.mjs': CLEAN_JS }, 'old own tip, the branch being pushed');
  git(repo, ['update-ref', 'refs/remotes/origin/rust-port-wip/civ3-own', 'HEAD']);
  commit(repo, { 'tools/own2.mjs': CLEAN_JS }, 'new own commit, checked out');
  const args = ['--base', ZERO_SHA, '--fallback-base', 'main',
    '--base-candidate', 'refs/remotes/origin/rust-port-wip/civ3-*'];
  const local = lintJson(repo, args);
  assert.equal(local.mergeBase, oldTip, 'the remote-tracking tip of the checked-out branch is the zero base');
  assert.equal(local.ownCommits, 1, 'only the new commit is counted');
  const explicit = lintJson(repo, [...args, '--own-branch', 'rust-port-wip/civ3-own']);
  assert.equal(explicit.mergeBase, oldTip);
});

// R6-3: any other failure ends as one readable line with exit 2, never a stack trace.

test('R6-3 errors: a string-length failure becomes a LintError with a readable message', () => {
  const tooLong = Object.assign(
    new RangeError('Cannot create a string longer than 0x1fffffe8 characters'),
    { code: 'ERR_STRING_TOO_LONG' },
  );
  const mapped = toLintError(tooLong);
  assert.ok(mapped instanceof LintError);
  assert.match(mapped.message, /za du\u017Cy/);

  const lintError = new LintError('kept as it is');
  assert.equal(toLintError(lintError), lintError);
  const other = toLintError(new TypeError('boom'));
  assert.ok(other instanceof LintError);
  assert.equal(other.message, 'nieoczekiwana awaria: boom');
  // A bug of the script is red (exit 2), never "not checked" (exit 3).
  assert.equal(exitCodeOfFailure(other), 2);
  assert.match(describeFailure(other), /^error: b\u0142\u0105d samego skryptu kontroli, to nie wynik sprawdzania kodu: nieoczekiwana awaria: boom$/);
  // The known environment failures keep exit 3.
  assert.equal(exitCodeOfFailure(new LintError('brak commita')), 3);
  assert.equal(exitCodeOfFailure(new UsageError('zla flaga')), 2);
});

test('R6-3 errors: a failure while preparing the diff exits 3 with one line and no stack trace', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + PL_COMMENT }, 'hit');
  const run = spawnSync(process.execPath, [SCRIPT, '--repo', repo, '--base', base], {
    encoding: 'utf8',
    env: { ...process.env, TMPDIR: path.join(repo, 'no-such-dir') },
  });
  assert.equal(run.status, 3);
  assert.equal(run.stdout, '');
  assert.match(run.stderr, /^error: awaria kontroli, to nie wina kodu: nie mo\u017Cna utworzy\u0107 katalogu tymczasowego/);
  assert.equal(run.stderr.trim().split('\n').length, 1, 'one line only, no stack');
});

// R6 defence: the diff arguments carry the pathspec, the rename limit and the file output.

test('R6-1 pathspec: the lint diff is limited to the scope and its rename partners, written to a file', () => {
  const partner = ':(literal)gra/moved.ts';
  const args = rangeDiffArgs({
    from: 'aaa', headSha: 'bbb', diffFile: '/x/range.diff', partnerPathspecs: [partner],
  });
  const sep = args.indexOf('--');
  assert.ok(sep > 0, 'the pathspec follows --');
  assert.deepEqual(args.slice(sep + 1), [...SCOPE_PATHSPECS, partner]);
  assert.equal(SCOPE_PATHSPECS.length, 28);
  assert.deepEqual(args.slice(sep - 2, sep), ['aaa', 'bbb']);
  assert.ok(args.includes('-M'));
  assert.ok(args.includes(`-l${RENAME_LIMIT}`));
  assert.ok(args.includes('--output=/x/range.diff'));
});

// Body of a file long enough that a moved copy with one changed line is still a rename.
const bodyOf = (tag) => Array.from({ length: 24 }, (_, i) => `export const ${tag}${i} = ${i};\n`).join('');

test('R6-1 rename limit: a move across the scope boundary is a partner pair; a limit that is too low is reported', () => {
  // Five removals and five additions: enough for git to skip the exhaustive search at a low limit.
  const removedFiles = { 'gra/moved.ts': bodyOf('m') };
  // A different basename: git still matches same-basename pairs over the limit, so this one is the real test.
  const addedFiles = { 'src-tauri/relocated.ts': bodyOf('m') + PL_COMMENT };
  for (let i = 1; i <= 4; i += 1) {
    removedFiles[`gra/other${i}.ts`] = bodyOf(`o${i}`);
    addedFiles[`src-tauri/extra${i}.ts`] = bodyOf(`x${i}`);
  }
  const repo = makeRepo();
  const base = commit(repo, removedFiles, 'base');
  const head = commit(repo, addedFiles, 'move gra file into the port, drop four others', Object.keys(removedFiles));
  const full = renamePartnerPathspecs(repo, base, head, RENAME_LIMIT);
  assert.equal(full.incomplete, false);
  assert.deepEqual(full.pathspecs.sort(), [':(literal)gra/moved.ts', ':(literal)src-tauri/relocated.ts']);

  const low = renamePartnerPathspecs(repo, base, head, 2);
  assert.equal(low.incomplete, true, 'git skipped exhaustive rename detection and the result says so');
  assert.deepEqual(low.pathspecs, []);
});

test('R6-3 buffer: git output over its buffer limit is one readable LintError, never a spawn error', () => {
  const repo = makeRepo();
  commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  assert.equal(runGit(repo, ['rev-parse', 'HEAD']).status, 0, 'output within the limit passes');
  assert.throws(
    () => runGit(repo, ['log', '--format=%H %B'], { maxBuffer: 8 }),
    (err) => err instanceof LintError
      && /^wyj\u015Bcie git przekroczy\u0142o limit bufora/.test(err.message)
      && !/spawnSync|ENOBUFS/.test(err.message),
  );
});

// Round 4. Rebase onto a newer default branch: the commits that came in with it are
// reachable from the fallback base, so they are not counted for the rebased author.
test('B1 rebase onto a newer default branch: a default branch commit is not counted for the rebased author', () => {
  const repo = makeRepo();
  commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'main root');
  git(repo, ['checkout', '-q', '-b', 'dev']);
  const devBefore = commit(repo, { 'tools/dev.mjs': CLEAN_JS }, 'dev clean commit');
  git(repo, ['checkout', '-q', 'main']);
  commit(repo, { 'tools/m.mjs': CLEAN_JS + PL_COMMENT }, 'main adds a Polish comment');
  git(repo, ['checkout', '-q', 'dev']);
  git(repo, ['rebase', '-q', 'main']);

  // Without the fallback base the default branch commit is an own commit of the rebased head.
  const unguarded = lintJson(repo, ['--base', devBefore, '--mode', 'error']);
  assert.equal(unguarded.exitCode, 1);
  assert.deepEqual(unguarded.hits.map((hit) => hit.file), ['tools/m.mjs']);
  assert.equal(unguarded.ownCommits, 2);

  // With the fallback base (CI passes the default branch), the same lines are not counted,
  // in a pull request range and in a push range alike.
  for (const extra of [[], ['--push']]) {
    const guarded = lintJson(repo, ['--base', devBefore, '--fallback-base', 'main', '--mode', 'error', ...extra]);
    assert.equal(guarded.exitCode, 0, `exit code with ${extra.join(' ') || 'the pull request range'}`);
    assert.equal(guarded.hits.length, 0);
    assert.equal(guarded.ownCommits, 1);
    assert.equal(guarded.mergedInSkipped, 1);
  }
});

// The fallback base is head itself on a push to the default branch: it is not excluded,
// so the pushed commits are still linted.
test('B1 push to the default branch: the fallback base equal to head does not hide its own commits', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'main root');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + PL_COMMENT }, 'push to main with a Polish comment');
  const json = lintJson(repo, ['--base', base, '--fallback-base', 'main', '--mode', 'error', '--push']);
  assert.equal(json.exitCode, 1);
  assert.deepEqual(json.hits.map((hit) => hit.file), ['tools/a.mjs']);
  assert.equal(json.ownCommits, 1);
});

test('fallback base that is not a commit is a check failure, not a silent skip', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'base');
  commit(repo, { 'tools/a.mjs': CLEAN_JS + 'export const x = 2;\n' }, 'clean');
  const run = lint(repo, ['--base', base, '--fallback-base', 'no-such-branch']);
  assert.equal(run.code, 3);
  assert.match(run.stderr, /--fallback-base "no-such-branch" nie jest commitem/);
});

// Push range: the net change from the previous tip. After a rebase the previous tip
// already had the Polish line, so the push does not report it again; the pull request
// range (merge base to head) does.
test('push after a rebase: a line the previous tip already had is not counted, the pull request range counts it', () => {
  const repo = makeRepo();
  commit(repo, { 'tools/z.mjs': CLEAN_JS }, 'main root');
  git(repo, ['checkout', '-q', '-b', 'dev']);
  const previous = commit(repo, { 'tools/a.mjs': CLEAN_JS + PL_COMMENT }, 'dev Polish comment, linted at its push');
  git(repo, ['checkout', '-q', 'main']);
  commit(repo, { 'tools/m.mjs': CLEAN_JS }, 'main moves on');
  git(repo, ['checkout', '-q', 'dev']);
  git(repo, ['rebase', '-q', 'main']);
  const rebased = git(repo, ['rev-parse', 'HEAD']);

  const push = lintJson(repo, ['--base', previous, '--head', rebased, '--push', '--mode', 'error']);
  assert.equal(push.exitCode, 0);
  assert.equal(push.hits.length, 0);

  const pullRequest = lintJson(repo, ['--base', previous, '--head', rebased, '--mode', 'error']);
  assert.equal(pullRequest.exitCode, 1);
  assert.deepEqual(pullRequest.hits.map((hit) => hit.file), ['tools/a.mjs']);
});

// B5: a star at the start of a line is a comment only before a space, a slash or the end
// of the line (a block comment line or its closer); a double dash only before a space.
test('comment lines: a star or a double dash followed by a word is code; a block comment line or its closer is a comment', () => {
  const ts = 'src-tauri/src/a.ts';
  const code = judgeAddedLine(ts, '  *brak = 3;');
  assert.equal(code.kind, 'code');
  assert.equal(code.severity, 'warn');
  assert.equal(hitKind(ts, '  *brak = 3;'), 'code');

  const star = judgeAddedLine(ts, '  * brak danych');
  assert.equal(star.kind, 'comment');
  assert.equal(star.severity, 'block');

  const closer = judgeAddedLine(ts, ' */ brak danych');
  assert.equal(closer.kind, 'comment');
  assert.equal(closer.severity, 'block');

  assert.equal(judgeAddedLine('tools/a.sql', '-- brak danych').kind, 'comment');
  assert.equal(judgeAddedLine('tools/a.sql', '--brak danych').kind, 'code');
});

// B2: in a JavaScript or TypeScript line a slash after an operator starts a regular
// expression literal, so a quote inside it does not open a string that hides the comment.
test('trailing comment: a quote inside a regular expression literal does not hide the comment; a division is not a literal', () => {
  assert.deepEqual(splitTrailingComment("const re = /'/; // brak danych", 'tools/a.mjs'), {
    code: "const re = /'/; ", comment: '// brak danych',
  });
  const verdict = judgeAddedLine('tools/a.mjs', "const re = /'/; // brak danych");
  assert.equal(verdict.kind, 'comment');
  assert.equal(verdict.severity, 'block');

  assert.equal(splitTrailingComment('const x = a / b; // see', 'tools/a.mjs').comment, '// see');
  assert.equal(splitTrailingComment('const r = /[/]\\//; // brak', 'tools/a.mjs').comment, '// brak');
  assert.equal(splitTrailingComment('const r = /\\//; // brak', 'tools/a.mjs').code, 'const r = /\\//; ');
});

// B2: a Polish name in the body of a test is data the test uses, so it is a literal (a
// reason can dispense it); a Polish title is the test name, which never is.
test('test lines: a Polish literal in the body is a dispensable literal; a Polish title is a test name that blocks', () => {
  const file = 'tools/i18n/x.test.mjs';
  const body = "it('ok', () => f('W\u0142\u00F3cznik'));";
  assert.equal(hitKind(file, body), 'literal');
  const verdict = judgeAddedLine(file, body);
  assert.equal(verdict.kind, 'literal');
  assert.equal(verdict.severity, 'block');

  const titled = "it('W\u0142\u00F3cznik', () => f(1));";
  assert.equal(hitKind(file, titled), 'test-name');
  assert.equal(judgeAddedLine(file, titled).severity, 'block');

  const repo = makeRepo();
  const base = commit(repo, { [file]: CLEAN_JS }, 'base');
  commit(repo, { [file]: CLEAN_JS + body + '\n' }, 'unit name in a test body');
  const hit = lint(repo, ['--base', base, '--mode', 'error']);
  assert.equal(hit.code, 1);
  assert.match(hit.stdout, /litera\u0142 w kodzie/);

  const reasoned = makeRepo();
  const reasonedBase = commit(reasoned, { [file]: CLEAN_JS }, 'base');
  commit(reasoned, { [file]: CLEAN_JS + body + ' // i18n-allow: nazwa z danych gry\n' }, 'unit name with a reason');
  const allowed = lint(reasoned, ['--base', reasonedBase, '--mode', 'error']);
  assert.equal(allowed.code, 0, allowed.stdout + allowed.stderr);
});

// Merge heads: the lines that a merge brings in from its other side are checked against the
// wip side. A fixture has wip (candidate ref WIP_REF, fallback origin/main at the root) and a
// feature branch cut from the root.
const WIP_REF = 'refs/remotes/origin/rust-port-wip/civ3-claude-20261220';
const MERGE_BASE_FLAGS = [
  '--base', ZERO_SHA, '--fallback-base', 'origin/main', '--base-candidate', 'refs/remotes/origin/rust-port-wip/civ3-*', '--push',
];
// The local gate passes --check-merged-side (the other side is checked); CI does not (base behaviour).
const MERGE_FLAGS = [...MERGE_BASE_FLAGS, '--check-merged-side'];

function wipRepo() {
  const repo = makeRepo();
  const root = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'root');
  git(repo, ['update-ref', 'refs/remotes/origin/main', root]);
  git(repo, ['checkout', '-q', '-b', 'wip']);
  const wipTip = commit(repo, { 'tools/w.mjs': CLEAN_JS }, 'wip work');
  git(repo, ['update-ref', WIP_REF, wipTip]);
  return { repo, root };
}

test('merge head: a Polish line the other side adds is a hit when the merge is made on wip', () => {
  const { repo, root } = wipRepo();
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/b.mjs': CLEAN_JS + PL_COMMENT }, 'feature: Polish comment');
  git(repo, ['checkout', '-q', 'wip']);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature into wip', 'feature']);
  const run = lint(repo, MERGE_FLAGS);
  assert.equal(run.code, 1, run.stdout + run.stderr);
  assert.match(run.stdout, /tools\/b\.mjs:\d+: /);
  assert.match(run.stdout, /merge head [0-9a-f]{12}: the other side [0-9a-f]{12} is checked against the wip side/);
});

test('merge head: a Polish line that is already on wip is not reported', () => {
  const { repo, root } = wipRepo();
  git(repo, ['checkout', '-q', 'wip']);
  const wipLine = commit(repo, { 'tools/b.mjs': CLEAN_JS + PL_COMMENT }, 'wip: Polish comment');
  git(repo, ['update-ref', WIP_REF, wipLine]);
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/b.mjs': CLEAN_JS + PL_COMMENT }, 'feature: the same line');
  git(repo, ['checkout', '-q', 'wip']);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature into wip', 'feature']);
  const json = lintJson(repo, MERGE_FLAGS);
  assert.equal(json.hits.length, 0, JSON.stringify(json.hits));
  assert.equal(json.unchecked.length, 0);
  const run = lint(repo, MERGE_FLAGS);
  assert.equal(run.code, 0, run.stdout + run.stderr);
});

test('merge head: a merge made on the branch reports its own line once, not twice', () => {
  const { repo, root } = wipRepo();
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/b.mjs': CLEAN_JS + PL_COMMENT }, 'feature: Polish comment');
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge wip into feature', 'wip']);
  const json = lintJson(repo, MERGE_FLAGS);
  assert.equal(json.hits.length, 1, JSON.stringify(json.hits));
  assert.equal(json.hits[0].file, 'tools/b.mjs');
});

test('merge head: a clean merge has no hit and no side that is not checked', () => {
  const { repo, root } = wipRepo();
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/b.mjs': CLEAN_JS }, 'feature: clean');
  git(repo, ['checkout', '-q', 'wip']);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature into wip', 'feature']);
  const run = lint(repo, MERGE_FLAGS);
  assert.equal(run.code, 0, run.stdout + run.stderr);
  assert.doesNotMatch(run.stdout, /nie sprawdzono:/);
});

test('merge head: a wip side that cannot be determined is NOT CHECKED (exit 3), never green', () => {
  const { repo, root } = wipRepo();
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/b.mjs': CLEAN_JS + PL_COMMENT }, 'feature: Polish comment');
  git(repo, ['checkout', '-q', 'wip']);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature into wip', 'feature']);
  // No candidate and no fallback: neither parent of the merge can be placed on wip.
  const run = lint(repo, ['--base', root, '--check-merged-side']);
  assert.equal(run.code, 3, run.stdout + run.stderr);
  assert.match(run.stdout, /^nie sprawdzono: nie ustalono strony wip scalenia/m);
  assert.equal(run.stderr, '');
});

test('merge head without --check-merged-side: the other side is not checked and the head counts as a merge not linted (base)', () => {
  // The other side's Polish line is brought in by the merge. Without the flag it is not reported,
  // and the output is the one of base 0e5c01ce7: no side note, the head merge counted once.
  const { repo, root } = wipRepo();
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/b.mjs': CLEAN_JS + PL_COMMENT }, 'feature: Polish comment');
  git(repo, ['checkout', '-q', 'wip']);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature into wip', 'feature']);
  const json = lintJson(repo, MERGE_BASE_FLAGS);
  assert.equal(json.hits.length, 0, JSON.stringify(json.hits));
  assert.equal(json.unchecked.length, 0, JSON.stringify(json.unchecked));
  assert.equal(json.mergesSkipped, 1);
  const run = lint(repo, MERGE_BASE_FLAGS);
  assert.equal(run.code, 0, run.stdout + run.stderr);
  assert.doesNotMatch(run.stdout, /merge head [0-9a-f]{12}: the other side/);
  assert.match(run.stdout, /merges not linted 1;/);
});

test('merge head without --check-merged-side: an undetermined wip side is not NOT CHECKED, as on base (exit 0)', () => {
  const { repo, root } = wipRepo();
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/b.mjs': CLEAN_JS + PL_COMMENT }, 'feature: Polish comment');
  git(repo, ['checkout', '-q', 'wip']);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature into wip', 'feature']);
  const run = lint(repo, ['--base', root]);
  assert.equal(run.code, 0, run.stdout + run.stderr);
  assert.doesNotMatch(run.stdout, /nie sprawdzono:/);
});

test('merge head made on the wip branch itself: the remote wip ref still gives the wip side (own branch is not dropped)', () => {
  // The merge is made on the local wip branch, which is the own branch. Its remote-tracking ref is
  // the wip tip the merge started from: it must still identify the wip side, or the feature line
  // is reported as NOT CHECKED (exit 3) instead of a hit.
  const wipName = 'rust-port-wip/civ3-claude-20261220';
  const repo = makeRepo();
  const root = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'root');
  git(repo, ['update-ref', 'refs/remotes/origin/main', root]);
  git(repo, ['checkout', '-q', '-b', wipName]);
  const wipTip = commit(repo, { 'tools/w.mjs': CLEAN_JS }, 'wip work');
  git(repo, ['update-ref', WIP_REF, wipTip]);
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/b.mjs': CLEAN_JS + PL_COMMENT }, 'feature: Polish comment');
  git(repo, ['checkout', '-q', wipName]);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature into wip', 'feature']);
  const run = lint(repo, [...MERGE_FLAGS, '--own-branch', wipName]);
  assert.equal(run.code, 1, run.stdout + run.stderr);
  assert.match(run.stdout, /tools\/b\.mjs:\d+: /);
  assert.doesNotMatch(run.stdout, /nie sprawdzono:/);
});

test('parseArgs: --check-merged-side is off by default and on when given', () => {
  assert.equal(parseArgs(['--base', ZERO_SHA]).checkMergedSide, false);
  assert.equal(parseArgs(['--base', ZERO_SHA, '--check-merged-side']).checkMergedSide, true);
});

test('merge head: a candidate behind wip still gives the wip side; the side cut from main is checked, not NOT CHECKED', () => {
  // The candidate ref keeps the older wip tip (WIP_REF); wip has one commit more. The other side
  // forks from the fallback (origin/main), which is an ancestor of both sides: it must not count
  // as a line of wip, or both sides look like wip and the other side is never checked.
  const { repo, root } = wipRepo();
  commit(repo, { 'tools/w2.mjs': CLEAN_JS }, 'wip: one commit past the candidate');
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/b.mjs': CLEAN_JS + PL_COMMENT }, 'feature: Polish comment');
  git(repo, ['checkout', '-q', 'wip']);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature into wip', 'feature']);
  const json = lintJson(repo, MERGE_FLAGS);
  assert.equal(json.unchecked.length, 0, JSON.stringify(json.unchecked));
  assert.equal(json.hits.length, 1, JSON.stringify(json.hits));
  assert.equal(json.hits[0].file, 'tools/b.mjs');
  const run = lint(repo, MERGE_FLAGS);
  assert.equal(run.code, 1, run.stdout + run.stderr);
});

test('merge head: merges deeper than the head on the other side are not linted, and the result says so', () => {
  const { repo, root } = wipRepo();
  git(repo, ['checkout', '-q', '-b', 'side', root]);
  commit(repo, { 'tools/c.mjs': CLEAN_JS + PL_COMMENT }, 'side: Polish comment');
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/b.mjs': CLEAN_JS }, 'feature: clean');
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge side into feature', 'side']);
  git(repo, ['checkout', '-q', 'wip']);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature into wip', 'feature']);
  const run = lint(repo, MERGE_FLAGS);
  assert.equal(run.code, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /merge commit\(s\) deeper than the head on the other side: lines a merge brings in/);
});

test('merge head: the wip parent is behind the candidate tip and no own commit is left: the other side is checked, no crash', () => {
  // The candidate ref moves on to W2 while the merge keeps W1. The head has no own commit (its
  // first-parent line is cut by the candidate), and neither parent is the candidate tip itself.
  const { repo, root } = wipRepo();
  const wipBehind = git(repo, ['rev-parse', 'HEAD']);
  git(repo, ['checkout', '-q', '-b', 'old', wipBehind]);
  git(repo, ['checkout', '-q', 'wip']);
  const wipAhead = commit(repo, { 'tools/w2.mjs': CLEAN_JS }, 'wip: one commit past the old merge base');
  git(repo, ['update-ref', WIP_REF, wipAhead]);
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/b.mjs': CLEAN_JS + PL_COMMENT }, 'feature: Polish comment');
  git(repo, ['checkout', '-q', 'old']);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature into old wip', 'feature']);
  const run = lint(repo, MERGE_FLAGS);
  assert.equal(run.code, 1, run.stdout + run.stderr);
  assert.doesNotMatch(run.stderr, /Cannot read properties|nieoczekiwana awaria/);
  const json = lintJson(repo, MERGE_FLAGS);
  assert.equal(json.unchecked.length, 0, JSON.stringify(json.unchecked));
  assert.equal(json.hits.length, 1, JSON.stringify(json.hits));
  assert.equal(json.hits[0].file, 'tools/b.mjs');
});

test('merge head: two merges in a row, the wip parent is not on the candidate line: NOT CHECKED (exit 3), no crash', () => {
  // HEAD = merge(merge(W1, feature1), feature2). Neither parent of HEAD lies on the candidate
  // line (the candidate is W2, one commit past W1), so the wip side cannot be determined.
  const { repo, root } = wipRepo();
  const wipBehind = git(repo, ['rev-parse', 'HEAD']);
  git(repo, ['checkout', '-q', '-b', 'old', wipBehind]);
  git(repo, ['checkout', '-q', 'wip']);
  const wipAhead = commit(repo, { 'tools/w2.mjs': CLEAN_JS }, 'wip: one commit past the old merge base');
  git(repo, ['update-ref', WIP_REF, wipAhead]);
  git(repo, ['checkout', '-q', '-b', 'feature1', root]);
  commit(repo, { 'tools/b.mjs': CLEAN_JS + PL_COMMENT }, 'feature1: Polish comment');
  git(repo, ['checkout', '-q', '-b', 'feature2', root]);
  commit(repo, { 'tools/c.mjs': CLEAN_JS }, 'feature2: clean');
  git(repo, ['checkout', '-q', 'old']);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature1', 'feature1']);
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature2', 'feature2']);
  const run = lint(repo, MERGE_FLAGS);
  assert.equal(run.code, 3, run.stdout + run.stderr);
  assert.doesNotMatch(run.stderr, /Cannot read properties|nieoczekiwana awaria/);
  assert.match(run.stdout, /^nie sprawdzono: nie ustalono strony wip scalenia/m);
});

test('fallback base missing from the clone: NOT CHECKED (exit 3) with the fetch that creates origin/main', () => {
  const repo = makeRepo();
  commit(repo, { 'tools/a.mjs': CLEAN_JS + PL_COMMENT }, 'hit');
  const run = lint(repo, ['--base', ZERO_SHA, '--fallback-base', 'origin/main', '--push']);
  assert.equal(run.code, 3, run.stdout + run.stderr);
  assert.match(run.stderr, /gotowe polecenie: git fetch --no-tags origin main:refs\/remotes\/origin\/main/);
});

// H3 (wip tip, R1 of the wip gate): a branch at the wip tip that has no commits of its own. The wip
// tip is a candidate at head, so it is the zero base and nothing is counted; the note says so.
const WIP_GATE_FLAGS = [
  '--base', ZERO_SHA, '--fallback-base', 'origin/main',
  '--base-candidate', 'refs/remotes/origin/rust-port-wip/civ3-*', '--push', '--check-merged-side',
];

test('H3 fresh branch at the wip tip: no own lines, the note names the wip SHA, wip lines are not counted', () => {
  const { repo } = wipRepo();
  const wipTip = commit(repo, { 'tools/old.mjs': CLEAN_JS + PL_COMMENT }, 'wip: Polish comment, already on wip');
  git(repo, ['update-ref', WIP_REF, wipTip]);
  git(repo, ['checkout', '-q', '-b', 'fresh', wipTip]);

  const json = lintJson(repo, WIP_GATE_FLAGS);
  assert.equal(json.exitCode, 0, JSON.stringify(json.hits));
  assert.equal(json.base, wipTip, 'the wip tip is the zero base');
  assert.equal(json.ownCommits, 0);
  assert.equal(json.hits.length, 0, JSON.stringify(json.hits));
  assert.ok(
    json.notes.some((note) => note.includes(`HEAD ${wipTip.slice(0, 12)} has no commits beyond`) && note.includes('no own lines')),
    JSON.stringify(json.notes),
  );

  // Control: a Polish line in a commit of the fresh branch itself is still a hit.
  commit(repo, { 'tools/n.mjs': CLEAN_JS + PL_COMMENT }, 'fresh: Polish comment');
  const control = lintJson(repo, WIP_GATE_FLAGS);
  assert.deepEqual(control.hits.map((hit) => hit.file), ['tools/n.mjs'], JSON.stringify(control.hits));
});

test('H3 local branch named like the wip branch at the wip tip, no --own-branch: no own lines, wip is the base', () => {
  // The map gate runs without --own-branch. Checking out a branch with the wip name at the wip tip
  // used to take that name as the own branch, drop the candidate at head and lint the whole history
  // from the default branch (17981 hits). Without the flag the candidate at head is the zero base.
  const { repo } = wipRepo();
  const wipTip = commit(repo, { 'tools/old.mjs': CLEAN_JS + PL_COMMENT }, 'wip: Polish comment, already on wip');
  git(repo, ['update-ref', WIP_REF, wipTip]);
  git(repo, ['checkout', '-q', '-b', 'rust-port-wip/civ3-claude-20261220', wipTip]);

  const json = lintJson(repo, WIP_GATE_FLAGS);
  assert.equal(json.exitCode, 0, JSON.stringify(json.hits));
  assert.equal(json.base, wipTip, 'the wip tip is the zero base, not the default branch');
  assert.equal(json.ownCommits, 0);
  assert.equal(json.hits.length, 0, JSON.stringify(json.hits));
  assert.ok(
    json.notes.some((note) => note.includes(`HEAD ${wipTip.slice(0, 12)} has no commits beyond`) && note.includes('no own lines')),
    JSON.stringify(json.notes),
  );

  // Control: a Polish line in a new commit of this branch is still a hit, and the base stays the wip tip.
  commit(repo, { 'tools/n.mjs': CLEAN_JS + PL_COMMENT }, 'new commit on the wip-named branch: Polish comment');
  const control = lintJson(repo, WIP_GATE_FLAGS);
  assert.equal(control.base, wipTip, JSON.stringify(control.notes));
  assert.deepEqual(control.hits.map((hit) => hit.file), ['tools/n.mjs'], JSON.stringify(control.hits));
});

test('H3 push of the wip branch itself: its own tip at head is still linted from the default branch', () => {
  // CI sets --own-branch to the pushed branch. Its remote-tracking ref already points at head, so
  // the pushed commits must be counted (a new wip branch has no previous tip).
  const { repo, root } = wipRepo();
  const wipTip = commit(repo, { 'tools/old.mjs': CLEAN_JS + PL_COMMENT }, 'wip: Polish comment, pushed now');
  git(repo, ['update-ref', WIP_REF, wipTip]);

  const json = lintJson(repo, [...WIP_GATE_FLAGS, '--own-branch', 'rust-port-wip/civ3-claude-20261220']);
  assert.equal(json.base, root, 'the default branch is the base for the pushed wip branch');
  assert.deepEqual(json.hits.map((hit) => hit.file), ['tools/old.mjs'], JSON.stringify(json.hits));
});

test('H5 push at the wip tip with a non-zero base: base..head is counted as before, a Polish line is still a hit', () => {
  // CI (--push --base <previous tip>) on a branch named otherwise whose head is the wip tip. The
  // candidate at head is not excluded here, so the commits above the base are linted, as in the
  // script before the H3 change (the count and the red verdict are unchanged).
  const { repo, root } = wipRepo();
  const wipTip = commit(repo, { 'tools/old.mjs': CLEAN_JS + PL_COMMENT }, 'wip: Polish comment, already on wip');
  git(repo, ['update-ref', WIP_REF, wipTip]);
  git(repo, ['checkout', '-q', '-b', 'dzial-x', wipTip]);

  const json = lintJson(repo, [
    '--base', root, '--fallback-base', 'origin/main', '--base-candidate', 'refs/remotes/origin/rust-port-wip/civ3-*',
    '--own-branch', 'dzial-x', '--push', '--mode', 'error',
  ]);
  assert.equal(json.base, root);
  assert.equal(json.ownCommits, 2, JSON.stringify(json.notes));
  assert.equal(json.exitCode, 1, JSON.stringify(json.hits));
  assert.deepEqual(json.hits.map((hit) => hit.file), ['tools/old.mjs'], JSON.stringify(json.hits));
});

test('H4 merge head without any wip ref: NOT CHECKED (exit 3) and the default branch history is not linted', () => {
  const repo = makeRepo();
  const root = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'root');
  git(repo, ['update-ref', 'refs/remotes/origin/main', root]);
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/b.mjs': CLEAN_JS }, 'feature');
  git(repo, ['checkout', '-q', '-b', 'own', root]);
  commit(repo, { 'tools/c.mjs': CLEAN_JS + PL_COMMENT }, 'own: Polish comment');
  git(repo, ['merge', '--no-ff', '-q', '-m', 'merge feature', 'feature']);

  const flags = [...WIP_GATE_FLAGS, '--mode', 'error'];
  const run = lint(repo, flags);
  assert.equal(run.code, 3, run.stdout + run.stderr);
  assert.doesNotMatch(run.stdout, /::error/);
  assert.match(run.stdout, /^nie sprawdzono: nie ustalono strony wip scalenia/m);
  assert.match(run.stdout, /git fetch --no-tags origin/);
});

// A merge that stops on a conflict. The caller writes the resolution and commits it with commit(),
// which concludes the merge. git merge exits non-zero here, so the status is not checked.
function mergeLeavingConflict(repo, branch) {
  spawnSync('git', ['-C', repo, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
    '-c', 'commit.gpgsign=false', 'merge', '--no-ff', '-q', '-m', `merge ${branch}`, branch], { encoding: 'utf8' });
}

test('conflict resolution: a Polish line written by hand in the merge is a hit (plain range, CI shape)', () => {
  // The merge resolves a conflict with a Polish comment that neither parent has: the merge is the
  // only commit that added the line, so it is the merger's own line and must block.
  const repo = makeRepo();
  const root = commit(repo, { 'tools/c.mjs': 'export const a = 1;\n' }, 'root');
  git(repo, ['update-ref', 'refs/remotes/origin/main', root]);
  git(repo, ['checkout', '-q', '-b', 'left', root]);
  commit(repo, { 'tools/c.mjs': 'export const a = 2;\n' }, 'left');
  git(repo, ['checkout', '-q', '-b', 'right', root]);
  commit(repo, { 'tools/c.mjs': 'export const a = 3;\n' }, 'right');
  git(repo, ['checkout', '-q', 'left']);
  mergeLeavingConflict(repo, 'right');
  commit(repo, { 'tools/c.mjs': PL_COMMENT + 'export const a = 3;\n' }, 'merge: resolve conflict');
  const json = lintJson(repo, ['--base', root, '--fallback-base', 'origin/main', '--mode', 'error']);
  assert.equal(json.exitCode, 1, JSON.stringify(json));
  assert.deepEqual(json.hits.map((hit) => `${hit.file}:${hit.kind}`), ['tools/c.mjs:comment'], JSON.stringify(json.hits));
});

test('conflict resolution: a Polish line the resolution keeps from a parent is not counted again', () => {
  // The Polish comment is in the other side (right), which is not on the first-parent path of the
  // merge and is not an own commit. The resolution keeps that line, so no parent-free line is added.
  const repo = makeRepo();
  const root = commit(repo, { 'tools/c.mjs': 'export const a = 1;\n' }, 'root');
  git(repo, ['update-ref', 'refs/remotes/origin/main', root]);
  git(repo, ['checkout', '-q', '-b', 'right', root]);
  commit(repo, { 'tools/c.mjs': PL_COMMENT + 'export const a = 3;\n' }, 'right: Polish comment');
  git(repo, ['checkout', '-q', '-b', 'left', root]);
  commit(repo, { 'tools/c.mjs': 'export const a = 2;\n' }, 'left');
  mergeLeavingConflict(repo, 'right');
  commit(repo, { 'tools/c.mjs': PL_COMMENT + 'export const a = 3;\n' }, 'merge: keep the other side');
  const json = lintJson(repo, ['--base', root, '--fallback-base', 'origin/main', '--mode', 'error']);
  assert.equal(json.exitCode, 0, JSON.stringify(json));
  assert.equal(json.hits.length, 0, JSON.stringify(json.hits));
  assert.equal(json.mergedInSkipped, 1, JSON.stringify(json));
});

test('conflict resolution on wip with --check-merged-side: a Polish line written by hand is a hit', () => {
  // The head merge has one side at the wip tip (exact match, so the wip side is known). The line the
  // resolution writes by hand is in no parent: the head pass counts it.
  const repo = makeRepo();
  const root = commit(repo, { 'tools/c.mjs': 'export const a = 1;\n' }, 'root');
  git(repo, ['update-ref', 'refs/remotes/origin/main', root]);
  git(repo, ['checkout', '-q', '-b', 'wip']);
  const wipTip = commit(repo, { 'tools/c.mjs': 'export const a = 4;\n' }, 'wip work');
  git(repo, ['update-ref', WIP_REF, wipTip]);
  git(repo, ['checkout', '-q', '-b', 'feature', root]);
  commit(repo, { 'tools/c.mjs': 'export const a = 5;\n' }, 'feature: own');
  mergeLeavingConflict(repo, 'wip');
  commit(repo, { 'tools/c.mjs': PL_COMMENT + 'export const a = 5;\n' }, 'merge wip: resolve conflict');
  const json = lintJson(repo, [...WIP_GATE_FLAGS, '--mode', 'error']);
  assert.equal(json.exitCode, 1, JSON.stringify(json));
  assert.deepEqual(json.hits.map((hit) => hit.file), ['tools/c.mjs'], JSON.stringify(json.hits));
});

test('zero base with a configured wip pattern and no wip ref in the clone: NOT CHECKED (exit 3) with the fetch', () => {
  // Without the wip ref the base would be the default branch and its whole history would be linted.
  // The check must say NOT CHECKED, never red on history and never green.
  const repo = makeRepo();
  const root = commit(repo, { 'tools/a.mjs': CLEAN_JS }, 'root');
  git(repo, ['update-ref', 'refs/remotes/origin/main', root]);
  git(repo, ['checkout', '-q', '-b', 'own', root]);
  commit(repo, { 'tools/c.mjs': CLEAN_JS + PL_COMMENT }, 'own: Polish comment');
  const flags = [
    '--base', ZERO_SHA, '--fallback-base', 'origin/main', '--push', '--mode', 'error',
    '--base-candidate', 'refs/remotes/origin/rust-port-wip/civ3-*',
  ];
  const run = lint(repo, flags);
  assert.equal(run.code, 3, run.stdout + run.stderr);
  assert.doesNotMatch(run.stdout, /::error/);
  assert.match(run.stdout, /^nie sprawdzono: brak refu wip/m);
  assert.match(run.stdout, /git fetch --no-tags origin/);
  // Without any configured wip pattern the same range is linted as before (the guard is opt-in by pattern).
  const plain = lint(repo, ['--base', ZERO_SHA, '--fallback-base', 'origin/main', '--push', '--mode', 'error']);
  assert.equal(plain.code, 1, plain.stdout + plain.stderr);
  assert.doesNotMatch(plain.stdout, /nie sprawdzono:/);
});

test('conflict resolution: a line the merge repeats from a parent (text in a parent) is not counted as the merger\'s own', () => {
  // The right side has the Polish comment once. The resolution keeps it and repeats it at the end: blame
  // gives the second copy to the merge, but a parent has that text, so the rule for lines brought in by
  // the merge applies and nothing blocks.
  const repo = makeRepo();
  const root = commit(repo, { 'tools/c.mjs': 'export const a = 1;\n' }, 'root');
  git(repo, ['update-ref', 'refs/remotes/origin/main', root]);
  git(repo, ['checkout', '-q', '-b', 'right', root]);
  commit(repo, { 'tools/c.mjs': PL_COMMENT + 'export const a = 3;\n' }, 'right: Polish comment');
  git(repo, ['checkout', '-q', '-b', 'left', root]);
  commit(repo, { 'tools/c.mjs': 'export const a = 2;\n' }, 'left');
  mergeLeavingConflict(repo, 'right');
  commit(repo, { 'tools/c.mjs': PL_COMMENT + 'export const a = 3;\n' + PL_COMMENT }, 'merge: repeat the line');
  const json = lintJson(repo, ['--base', root, '--fallback-base', 'origin/main', '--mode', 'error']);
  assert.equal(json.exitCode, 0, JSON.stringify(json));
  assert.equal(json.hits.length, 0, JSON.stringify(json.hits));
});

// D5-194 (KOD-EN-ZAKRES-PUSHU): a push to a wip branch takes in lines a merge brings from a
// rust-port-wip/claude-* branch. Those branches are not linted on push, so the merged line was
// never checked; with --unlinted-ref the commit counts as own and a Polish comment blocks.
const CIVIL_WIP = 'refs/heads/rust-port-wip/civ3-*';
const UNLINTED = 'refs/heads/rust-port-wip/claude-*';

function mergeFromClaude(repo) {
  const root = commit(repo, { 'tools/z.mjs': CLEAN_JS }, 'main root');
  git(repo, ['checkout', '-q', '-b', 'rust-port-wip/civ3-x']);
  const wipTip = commit(repo, { 'tools/w.mjs': CLEAN_JS }, 'wip: clean line');
  git(repo, ['checkout', '-q', '-b', 'rust-port-wip/claude-y', root]);
  commit(repo, { 'tools/c.mjs': CLEAN_JS + PL_COMMENT }, 'claude-y: Polish comment, not linted on push');
  git(repo, ['checkout', '-q', 'rust-port-wip/civ3-x']);
  git(repo, ['merge', '-q', '--no-ff', '-m', 'merge claude-y', 'rust-port-wip/claude-y']);
  return { root, wipTip, merge: git(repo, ['rev-parse', 'HEAD']) };
}

test('D5-194 unlinted merge: a Polish comment from a claude branch merged into wip is a hit when the unlinted ref is given', () => {
  const repo = makeRepo();
  const { wipTip, merge } = mergeFromClaude(repo);
  const args = ['--base', wipTip, '--head', merge, '--fallback-base', 'main', '--base-candidate', CIVIL_WIP, '--push'];

  const withFlag = lintJson(repo, [...args, '--unlinted-ref', UNLINTED, '--mode', 'error']);
  assert.equal(withFlag.exitCode, 1, JSON.stringify(withFlag.notes));
  assert.deepEqual(withFlag.hits.map((hit) => hit.file), ['tools/c.mjs'], JSON.stringify(withFlag.hits));

  // Without the option the range is as before: the merged line is not counted (documents the gap).
  const withoutFlag = lintJson(repo, [...args, '--mode', 'error']);
  assert.equal(withoutFlag.exitCode, 0, JSON.stringify(withoutFlag.hits));
});

test('D5-194 unlinted merge: a line already on the base (an earlier merge) is not counted again', () => {
  const repo = makeRepo();
  const { merge } = mergeFromClaude(repo);
  const head = commit(repo, { 'tools/next.mjs': CLEAN_JS }, 'wip: clean line after the merge');

  const json = lintJson(repo, [
    '--base', merge, '--head', head, '--fallback-base', 'main', '--base-candidate', CIVIL_WIP,
    '--unlinted-ref', UNLINTED, '--push', '--mode', 'error',
  ]);
  assert.equal(json.exitCode, 0, JSON.stringify(json.hits));
  assert.equal(json.ownCommits, 1);
});

test('D5-194 unlinted merge: a commit that a wip candidate branch already holds is not counted, the flag does not widen it', () => {
  const repo = makeRepo();
  const root = commit(repo, { 'tools/z.mjs': CLEAN_JS }, 'main root');
  git(repo, ['checkout', '-q', '-b', 'rust-port-wip/civ3-x']);
  const wipTip = commit(repo, { 'tools/w.mjs': CLEAN_JS }, 'wip: clean line');
  git(repo, ['checkout', '-q', '-b', 'rust-port-wip/civ3-other', root]);
  commit(repo, { 'tools/o.mjs': CLEAN_JS + PL_COMMENT }, 'civ3-other: Polish comment, linted on its own push');
  git(repo, ['checkout', '-q', 'rust-port-wip/civ3-x']);
  git(repo, ['merge', '-q', '--no-ff', '-m', 'merge civ3-other', 'rust-port-wip/civ3-other']);
  const merge = git(repo, ['rev-parse', 'HEAD']);

  const json = lintJson(repo, [
    '--base', wipTip, '--head', merge, '--fallback-base', 'main', '--base-candidate', CIVIL_WIP,
    '--unlinted-ref', UNLINTED, '--push', '--mode', 'error',
  ]);
  assert.equal(json.exitCode, 0, JSON.stringify(json.hits));
  assert.equal(json.ownCommits, 0, JSON.stringify(json.notes));
});

test('D5-194 manual run on an unlinted branch (zero base): a wip candidate that holds head is not a base, the Polish comment is a hit', () => {
  const repo = makeRepo();
  const { root, merge } = mergeFromClaude(repo);
  git(repo, ['checkout', '-q', 'rust-port-wip/claude-y']);
  const claudeTip = git(repo, ['rev-parse', 'HEAD']);
  assert.notEqual(claudeTip, merge);

  const json = lintJson(repo, [
    '--base', ZERO_SHA, '--fallback-base', 'main', '--base-candidate', CIVIL_WIP, '--unlinted-ref', UNLINTED,
    '--own-branch', 'rust-port-wip/claude-y', '--mode', 'error',
  ]);
  assert.equal(json.base, root, JSON.stringify(json.notes));
  assert.equal(json.exitCode, 1, JSON.stringify(json.notes));
  assert.deepEqual(json.hits.map((hit) => hit.file), ['tools/c.mjs'], JSON.stringify(json.hits));
});

// refsContaining (poz. 227): an unlinted tip that does not contain head leaves the zero base to the
// wip candidates. The unlinted claude-y holds only part of the merge history, not head itself.
test('poz. 227 refsContaining: head that no unlinted tip contains keeps the wip candidate as base', () => {
  const repo = makeRepo();
  const { merge } = mergeFromClaude(repo);
  git(repo, ['checkout', '-q', '-b', 'feature-f']);
  commit(repo, { 'tools/f.mjs': CLEAN_JS + PL_COMMENT }, 'feature: Polish comment');

  const json = lintJson(repo, [
    '--base', ZERO_SHA, '--fallback-base', 'main', '--base-candidate', CIVIL_WIP, '--unlinted-ref', UNLINTED,
    '--mode', 'error',
  ]);
  assert.equal(json.base, merge, JSON.stringify(json.notes));
  assert.equal(json.exitCode, 1, JSON.stringify(json.notes));
  assert.deepEqual(json.hits.map((hit) => hit.file), ['tools/f.mjs'], JSON.stringify(json.hits));
});

// refsContaining lists every ref (local branch, remote-tracking ref, tag) whose tip contains the
// commit, and nothing for a commit that no ref reaches. The fixture repository is removed inside
// the test, so the cleanup is asserted as well.
test('refsContaining: branch, remote-tracking ref and tag holding a commit are listed; an unreferenced commit gives none; the temporary repository is removed', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/base.mjs': CLEAN_JS }, 'base');
  git(repo, ['checkout', '-q', '-b', 'rust-port-wip/claude-r']);
  const held = commit(repo, { 'tools/r.mjs': CLEAN_JS }, 'branch commit');
  git(repo, ['update-ref', 'refs/remotes/origin/claude-r', held]);
  git(repo, ['tag', 'remote-tag', held]);
  git(repo, ['checkout', '-q', '--detach', base]);
  const unreferenced = commit(repo, { 'tools/u.mjs': CLEAN_JS }, 'commit that no ref reaches');
  git(repo, ['checkout', '-q', 'main']);
  // for-each-ref globs do not cross a slash, so each level is named: refs/heads/rust-port-wip/* etc.
  const all = ['refs/heads/rust-port-wip/*', 'refs/remotes/origin/*', 'refs/tags/*'];

  try {
    assert.deepEqual(
      [...refsContaining(repo, held, all)].sort(),
      ['refs/heads/rust-port-wip/claude-r', 'refs/remotes/origin/claude-r', 'refs/tags/remote-tag'],
    );
    assert.deepEqual([...refsContaining(repo, held, ['refs/remotes/origin/*'])], ['refs/remotes/origin/claude-r']);
    assert.deepEqual([...refsContaining(repo, held, ['refs/tags/*'])], ['refs/tags/remote-tag']);
    assert.deepEqual([...refsContaining(repo, unreferenced, all)], []);
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
  assert.equal(existsSync(repo), false);
});

// Abort test (K2): a SIGTERM sent to the real CLI entry while it holds a work directory must not
// leave that directory behind. A directory that existed before the run is a control and must
// survive. TMPDIR points at a throwaway root, so the test never touches the real temporary
// directory. The run is held inside git diff by a textconv driver configured in the test
// repository, so the work directory exists when SIGTERM arrives.
// The run is synchronous (spawnSync), and Node does not dispatch signal handlers while it is busy,
// so the CLI finishes its own run and the exit listener removes the directory. Without the cleanup
// hook in the CLI entry the process dies from the signal at once and the directory survives, so
// the assertions below go red when the hook is removed.
const ABORT_TEXTCONV = 'sh -c \'sleep 2; cat "$0"\'';
const ABORT_SCOPE_FILE = 'rust-port/engine/src/lib.rs';

test('abort: SIGTERM during a real CLI run removes its work directory; a pre-existing control directory survives', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'gate-abort-root-'));
  const control = mkdtempSync(path.join(root, 'gate-abort-control-'));
  const isWorkDir = (name) => name.startsWith('new-code-en-');
  try {
    const repo = makeRepo();
    const base = commit(repo, { [ABORT_SCOPE_FILE]: CLEAN_RS }, 'base');
    commit(repo, { [ABORT_SCOPE_FILE]: CLEAN_RS + PL_COMMENT }, 'add comment');
    writeFileSync(path.join(repo, '.gitattributes'), `${ABORT_SCOPE_FILE} diff=slowconv\n`);
    git(repo, ['config', 'diff.slowconv.textconv', ABORT_TEXTCONV]);
    commit(repo, {}, 'attributes');
    const child = spawn(process.execPath, [SCRIPT, '--repo', repo, '--base', base, '--mode', 'error'], {
      env: { ...process.env, TMPDIR: root }, stdio: ['ignore', 'pipe', 'pipe'],
    });
    const exited = new Promise((resolve) => child.on('exit', (code, signal) => resolve({ code, signal })));
    let workDirs = [];
    for (let waited = 0; waited < 20000 && workDirs.length === 0; waited += 50) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      workDirs = readdirSync(root).filter(isWorkDir);
    }
    assert.equal(workDirs.length, 1, 'exactly one work directory exists while the run is held in git diff');
    const workDir = path.join(root, workDirs[0]);
    child.kill('SIGTERM');
    const { code, signal } = await exited;
    assert.equal(signal, null, 'the process ends through its own exit path, not by the signal');
    assert.notEqual(code, null, 'the process reports an exit code');
    assert.equal(existsSync(workDir), false, 'work directory removed after SIGTERM');
    assert.deepEqual(readdirSync(root).filter(isWorkDir), [], 'no work directory of the run is left');
    assert.equal(existsSync(control), true, 'directory that existed before the run survives');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// Source guard (K2): makeWorkDir must create its directory through runTracker.mkTemp, so an
// interrupted run removes it. The abort test above cannot see a plain fs.mkdtempSync here: the run
// is synchronous, so the exit listener only runs after the directory is already gone. This test
// reads the CLI source and goes red when the registration is replaced by a plain mkdtemp.
test('source guard: makeWorkDir registers its directory in runTracker (a plain mkdtemp goes red)', () => {
  const source = readFileSync(SCRIPT, 'utf8');
  const match = /export function makeWorkDir\(\) \{([\s\S]*?)\n\}/.exec(source);
  assert.ok(match, 'makeWorkDir is defined in the CLI source');
  assert.match(match[1], /runTracker\.mkTemp\('new-code-en-'\)/);
  assert.doesNotMatch(match[1], /mkdtemp/);
});

// Report mode (--report): the whole tracked tree, nothing blocks (D5-210).
function report(repo, args = []) {
  const result = lint(repo, ['--report', ...args, '--json']);
  return { code: result.code, stderr: result.stderr, ...(result.stdout ? JSON.parse(result.stdout) : {}) };
}

const PL_CODE_WARN = 'pub fn zmien() -> u32 { 2 }\n';

test('D5-210 report: control, a clean tree has no findings and exits 0', () => {
  const repo = makeRepo();
  commit(repo, { 'tools/i18n/a.mjs': CLEAN_JS, 'rust-port/engine/src/lib.rs': CLEAN_RS }, 'clean');
  const json = report(repo);
  assert.equal(json.code, 0, json.stderr);
  assert.equal(json.exitCode, 0);
  assert.equal(json.hits.length, 0);
  assert.equal(json.warnings.length, 0);
  assert.equal(json.files, 2);
});

test('D5-210 report: every in-scope file is judged, findings carry their department, exit 0 with hits', () => {
  const repo = makeRepo();
  commit(repo, {
    'rust-port/renderer/src/a.rs': CLEAN_RS + PL_COMMENT,
    'tools/i18n/b.mjs': CLEAN_JS + PL_LITERAL,
    'rust-port/engine/src/domain/c.rs': CLEAN_RS + PL_CODE_WARN,
    'gra/tools/d.mjs': CLEAN_JS + PL_COMMENT,
  }, 'tree with Polish lines and one excluded game file');
  const json = report(repo);
  assert.equal(json.code, 0, json.stderr);
  assert.deepEqual(json.hits.map((hit) => [hit.file, hit.line, hit.department]), [
    ['rust-port/renderer/src/a.rs', 2, 'D1 RENDERER'],
    ['tools/i18n/b.mjs', 2, 'D5 CI-NARZEDZIA-I18N'],
  ], JSON.stringify(json.hits));
  assert.deepEqual(json.warnings.map((hit) => [hit.file, hit.severity, hit.department]), [
    ['rust-port/engine/src/domain/c.rs', 'warn', 'D6 ROZGRYWKA'],
  ], JSON.stringify(json.warnings));
  assert.equal(json.files, 3, 'gra/ is outside the scope and is not counted as a file');
});

test('D5-210 report: a dispensed literal (list or inline marker) is allowed, a marker on a comment is not', () => {
  const repo = makeRepo();
  commit(repo, {
    'tools/i18n/b.mjs': CLEAN_JS + PL_LITERAL,
    'tools/i18n/e.mjs': CLEAN_JS + 'const label2 = "Zr\u00F3b ruch"; // i18n-allow: dane gry\n',
    'tools/i18n/f.mjs': CLEAN_JS + '// Obs\u0142uga i18n-allow: dane gry\n',
    [EXCEPTION_LIST_FILE]: 'tools/i18n/b.mjs\tconst label = "Zr\u00F3b ruch";\tdane gry, wektor testowy\n',
  }, 'dispensations');
  const json = report(repo);
  assert.equal(json.code, 0, json.stderr);
  assert.deepEqual(json.allowed.map((entry) => [entry.file, entry.source]), [
    ['tools/i18n/b.mjs', 'list'],
    ['tools/i18n/e.mjs', 'inline'],
  ], JSON.stringify(json.allowed));
  assert.deepEqual(json.hits.map((hit) => [hit.file, hit.kind]), [['tools/i18n/f.mjs', 'comment']], JSON.stringify(json.hits));
});

test('D5-210 report: the same lines get the same verdicts as the blocking check on a fully own range', () => {
  const repo = makeRepo();
  const base = commit(repo, { 'tools/i18n/a.mjs': CLEAN_JS }, 'base');
  const content = CLEAN_JS + PL_COMMENT + PL_LITERAL + PL_CODE_WARN + 'const x = "brak"; // zmien\n';
  commit(repo, { 'tools/i18n/a.mjs': content }, 'own lines');
  const key = (entry) => `${entry.file}:${entry.line}:${entry.kind}:${entry.severity}:${entry.word}`;
  const blocking = lintJson(repo, ['--base', base, '--mode', 'warn']);
  const listed = report(repo);
  const fromBlocking = [...blocking.hits, ...blocking.warnings].map(key).sort();
  const fromReport = [...listed.hits, ...listed.warnings].map(key).sort();
  assert.ok(fromBlocking.length > 0, 'the control range has findings');
  assert.deepEqual(fromReport, fromBlocking);
});

test('D5-210 report: departments follow DZIALY.md, the heuristic D3 rule is named, the default is D5', () => {
  const cases = [
    ['rust-port/renderer/src/x.rs', 'D1 RENDERER'],
    ['tools/web_compare/y.mjs', 'D1 RENDERER'],
    ['src-tauri/src/gpu3d/z.rs', 'D2 OKNO'],
    ['rust-port/engine/src/mapgen/m.rs', 'D4 MAPGEN'],
    ['rust-port/engine/src/dto_bridge.rs', 'D3 SILNIK-DTO'],
    ['rust-port/engine/src/render/r.rs', 'D3 SILNIK-DTO'],
    ['src-tauri/src/render_payload.rs', 'D3 SILNIK-DTO'],
    ['rust-port/engine/src/domain/tura.rs', 'D6 ROZGRYWKA'],
    ['rust-port/engine/tests/p6.rs', 'D5 CI-NARZEDZIA-I18N'],
    ['rust-port/engine/tests/mapgen_gen_opts.rs', 'D4 MAPGEN'],
    ['rust-port/engine/tests/playable_mapgen_d1b.rs', 'D4 MAPGEN'],
    ['.github/workflows/ci.yml', 'D5 CI-NARZEDZIA-I18N'],
    ['tools/i18n/a.mjs', 'D5 CI-NARZEDZIA-I18N'],
  ];
  for (const [file, dept] of cases) {
    assert.equal(departmentOf(file).dept, dept, file);
  }
  assert.ok(departmentOf('rust-port/engine/src/dto_bridge.rs').basis.startsWith('heurystyka'));
  assert.equal(DEPARTMENT_RULES.filter((rule) => rule.basis.startsWith('heurystyka')).length, 2);
});

test('D5-210 report: reads the head revision, not the working tree', () => {
  const repo = makeRepo();
  commit(repo, { 'tools/i18n/a.mjs': CLEAN_JS }, 'clean');
  writeFileSync(path.join(repo, 'tools/i18n/a.mjs'), CLEAN_JS + PL_COMMENT);
  const json = report(repo);
  assert.equal(json.code, 0, json.stderr);
  assert.equal(json.hits.length, 0, 'an uncommitted Polish line is not in the tree at head');
});

test('D5-210 report: a dispensation without a reason is still a configuration error, exit 2', () => {
  const repo = makeRepo();
  commit(repo, {
    'tools/i18n/a.mjs': CLEAN_JS + PL_LITERAL,
    [EXCEPTION_LIST_FILE]: 'tools/i18n/a.mjs\tconst label = "Zr\u00F3b ruch";\n',
  }, 'list without reason');
  const run = lint(repo, ['--report']);
  assert.equal(run.code, 2, run.stdout);
});

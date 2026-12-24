// Tests for the frontend-v2.yml paths guard (tools/check-frontend-ci-paths.mjs). Run: node --test tools/check-frontend-ci-paths.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  checkCiPaths, checkDynamicReads, gitCallSpans, globToRegExp, isPinAt, loadRepoInputs, parseArgs, parseTriggerPaths, runCheck,
  scanCi, splitConcat, stringLiterals,
} from './check-frontend-ci-paths.mjs';

const WORKFLOW_PATH = '.github/workflows/frontend-v2.yml';
const TESTDATA = 'src-tauri/src/gpu3d/testdata/**';

/** Writes a synthetic repo (relative path -> text) and returns the inputs of the guard for it. */
function fixtureRepo(files, { workflowText = '', exceptions = { unresolved: [] } } = {}) {
  const repoRoot = mkdtempSync(path.join(tmpdir(), 'ci-paths-'));
  for (const [rel, text] of Object.entries(files)) {
    const abs = path.join(repoRoot, rel);
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, text);
  }
  const feDir = path.join(repoRoot, 'src-tauri', 'frontend-v2');
  const testFiles = Object.keys(files)
    .filter((f) => f.startsWith('src-tauri/frontend-v2/') && f.endsWith('.test.mjs'))
    .map((f) => f.slice('src-tauri/frontend-v2/'.length));
  return {
    cleanup: () => rmSync(repoRoot, { recursive: true, force: true }),
    inputs: { feDir, repoRoot, workflowText, scripts: {}, testFiles, exceptions },
  };
}

/** A workflow text with the given paths for both triggers. */
function workflowWith(paths, pathsPr = paths) {
  const list = (items) => items.map((p) => `      - "${p}"`).join('\n');
  return `name: x\n"on":\n  pull_request:\n    paths:\n${list(pathsPr)}\n  push:\n    paths:\n${list(paths)}\n  workflow_dispatch:\n`;
}

test('glob: ** crosses directories, * stays in one segment', () => {
  assert.ok(globToRegExp('src-tauri/src/gpu3d/testdata/**').test('src-tauri/src/gpu3d/testdata/a/b.json'));
  assert.ok(!globToRegExp('src-tauri/src/gpu3d/testdata/*').test('src-tauri/src/gpu3d/testdata/a/b.json'));
  assert.ok(globToRegExp('rust-port/*.json').test('rust-port/x.json'));
  assert.ok(!globToRegExp('rust-port/x.json').test('rust-port/x.json.bak'));
});

test('workflow paths: push and pull_request lists are read separately and comments are skipped', () => {
  const text = 'name: x\n"on":\n  pull_request:\n    paths:\n      # comment\n      - "a/**"\n  push:\n    paths:\n      - "a/**"\n      - "b.json"\n  workflow_dispatch:\n';
  const parsed = parseTriggerPaths(text);
  assert.deepEqual(parsed.pull_request, ['a/**']);
  assert.deepEqual(parsed.push, ['a/**', 'b.json']);
});

test('string literals: plain, escaped and template prefixes', () => {
  const lits = stringLiterals("a('x/y.json'); b(`../p/${n}.ftl`); c(\"q\\\"r\");");
  assert.deepEqual(lits.map((l) => [l.value, l.dynamic]), [['x/y.json', false], ['../p/', true], ['q"r', false]]);
});

test('argument splitting respects nested calls and strings', () => {
  const src = "join(a, f(b, ','), `c${d}`)";
  const parsed = parseArgs(src, src.indexOf('('));
  assert.deepEqual(parsed.args, ['a', "f(b, ',')", '`c${d}`']);
});

test('real repo: push and pull_request paths are identical and include the whole testdata directory', () => {
  const inputs = loadRepoInputs();
  const triggers = parseTriggerPaths(readFileSync(path.join(inputs.repoRoot, WORKFLOW_PATH), 'utf8'));
  assert.deepEqual(triggers.pull_request, triggers.push);
  assert.ok(triggers.push.includes(TESTDATA));
});

test('real repo: every file read by the CI steps outside frontend-v2 is covered by the paths', (t) => {
  const result = runCheck(loadRepoInputs());
  t.diagnostic(`reads outside frontend-v2: ${result.readCount}; files scanned: ${result.scannedCount}; unresolved calls (with exceptions): ${result.unresolvedCount}`);
  assert.ok(result.readCount > 0, 'zero reads found: the scanner is broken');
  assert.deepEqual(result.errors, []);
});

test('mutation: removing the testdata directory from the paths makes the guard red', (t) => {
  const inputs = loadRepoInputs();
  const real = readFileSync(path.join(inputs.repoRoot, WORKFLOW_PATH), 'utf8');
  const mutated = real.split('\n').filter((l) => !l.includes(TESTDATA)).join('\n');
  const result = runCheck(inputs, { workflowText: mutated });
  t.diagnostic(`errors: ${result.errors.length}`);
  assert.ok(result.errors.some((e) => e.includes('src-tauri/src/gpu3d/testdata/')));
});

test('mutation: a pull_request list that differs from push makes the guard red', () => {
  const inputs = loadRepoInputs();
  const real = readFileSync(path.join(inputs.repoRoot, WORKFLOW_PATH), 'utf8');
  const mutated = real.replace('      - "locales/**"\n      - "rust-port/engine/data/**"', '      - "rust-port/engine/data/**"');
  assert.notEqual(mutated, real);
  const result = runCheck(inputs, { workflowText: mutated });
  assert.ok(result.errors.some((e) => e.includes('differ')));
});

test('fixture: a test that reads a repo file outside the paths is red; the same read inside the paths is green', () => {
  const files = {
    'src-tauri/frontend-v2/src/a.test.mjs': "import { readFileSync } from 'node:fs';\nreadFileSync(new URL('../../../docs/x.md', import.meta.url));\n",
    'docs/x.md': 'doc',
  };
  const red = fixtureRepo(files, { workflowText: workflowWith(['src-tauri/frontend-v2/**']) });
  try {
    const r = runCheck(red.inputs);
    assert.ok(r.errors.some((e) => e.includes('docs/x.md')), r.errors.join('\n'));
  } finally { red.cleanup(); }
  const green = fixtureRepo(files, { workflowText: workflowWith(['src-tauri/frontend-v2/**', 'docs/x.md']) });
  try {
    assert.deepEqual(runCheck(green.inputs).errors, []);
  } finally { green.cleanup(); }
});

test('fixture: join with ROOT constant and new URL with a relative literal are both resolved', () => {
  const files = {
    'src-tauri/frontend-v2/tools/b.test.mjs': [
      "import { join, resolve } from 'node:path';",
      "import { fileURLToPath } from 'node:url';",
      "const ROOT = resolve(fileURLToPath(new URL('../', import.meta.url)));",
      "const REPO = join(ROOT, '..', '..');",
      "const a = join(REPO, 'rust-port/data.json');",
      "const b = new URL('../../../docs/y.md', import.meta.url);",
    ].join('\n'),
    'docs/y.md': 'doc',
    'rust-port/data.json': '{}',
  };
  const { inputs, cleanup } = fixtureRepo(files, { workflowText: workflowWith(['src-tauri/frontend-v2/**']) });
  try {
    const r = runCheck(inputs);
    assert.ok(r.scan.reads.has('rust-port/data.json'));
    assert.ok(r.scan.reads.has('docs/y.md'));
    assert.equal(r.scan.unresolved.length, 0);
  } finally { cleanup(); }
});

test('fixture: the frontend root itself and its ancestors are bases, not reads', () => {
  const files = {
    'src-tauri/frontend-v2/tools/c.test.mjs': "import { join } from 'node:path';\nimport { fileURLToPath } from 'node:url';\nconst REPO = join(fileURLToPath(new URL('../', import.meta.url)), '..', '..', '..');\nconst x = REPO;\n",
    'src-tauri/frontend-v2/tools/inside.json': '{}',
    'src-tauri/frontend-v2/tools/q.mjs': "import { readFileSync } from 'node:fs';\nreadFileSync(new URL('./inside.json', import.meta.url));\n",
  };
  const { inputs, cleanup } = fixtureRepo(files, { workflowText: workflowWith(['src-tauri/frontend-v2/**']) });
  try {
    const r = runCheck(inputs);
    assert.equal(r.scan.reads.size, 0, 'an ancestor directory must not count as a read of every file');
    assert.ok(r.errors.some((e) => e.includes('no external reads found')));
  } finally { cleanup(); }
});

test('fixture: an unresolved path call fails unless it is listed with a reason; a stale entry fails too', () => {
  const files = {
    'src-tauri/frontend-v2/src/u.test.mjs': "import { join } from 'node:path';\nfunction f(dir, n) { return join(dir, n); }\nf('x', 'y');\n",
    'docs/z.md': 'doc',
    'src-tauri/frontend-v2/src/v.test.mjs': "import { readFileSync } from 'node:fs';\nreadFileSync(new URL('../../../docs/z.md', import.meta.url));\n",
  };
  const none = fixtureRepo(files, { workflowText: workflowWith(['src-tauri/frontend-v2/**', 'docs/z.md']) });
  try {
    const r = runCheck(none.inputs);
    assert.ok(r.errors.some((e) => e.includes('not resolved by the scanner') && e.includes('join(dir, n)')), r.errors.join('\n'));
    const listed = fixtureRepo(files, {
      workflowText: workflowWith(['src-tauri/frontend-v2/**', 'docs/z.md']),
      exceptions: {
        unresolved: [{
          file: 'src-tauri/frontend-v2/src/u.test.mjs',
          wywolania: [{
            wywolanie: 'join(dir, n)',
            cel: 'src-tauri/frontend-v2/src',
            powod: 'Fixture: dir and name are function parameters, so the scanner cannot know them.',
          }],
        }],
      },
    });
    try {
      assert.deepEqual(runCheck(listed.inputs).errors, []);
      const stale = fixtureRepo(files, {
        workflowText: workflowWith(['src-tauri/frontend-v2/**', 'docs/z.md']),
        exceptions: { unresolved: [{ file: 'src-tauri/frontend-v2/src/u.test.mjs', wywolania: [{ wywolanie: 'join(gone, n)', cel: 'src-tauri/frontend-v2/src', powod: 'Fixture: a call that no longer exists in the file.' }] }] },
      });
      try {
        const sr = runCheck(stale.inputs);
        assert.ok(sr.errors.some((e) => e.includes('stale exception')), sr.errors.join('\n'));
      } finally { stale.cleanup(); }
    } finally { listed.cleanup(); }
  } finally { none.cleanup(); }
});

test('fixture: a template prefix read marks the whole directory as read (every file below it)', () => {
  const files = {
    'src-tauri/frontend-v2/src/t.test.mjs': "import { readFileSync } from 'node:fs';\nconst n = 'a';\nreadFileSync(new URL(`../../../data/${n}.json`, import.meta.url));\n",
    'data/a.json': '{}',
    'data/b.json': '{}',
  };
  const { inputs, cleanup } = fixtureRepo(files, { workflowText: workflowWith(['src-tauri/frontend-v2/**']) });
  try {
    const r = runCheck(inputs);
    assert.ok(r.scan.reads.has('data/a.json'));
    assert.ok(r.scan.reads.has('data/b.json'));
  } finally { cleanup(); }
});

test('fixture: a temporary directory built with mkdtemp is not a repo read', () => {
  const files = {
    'src-tauri/frontend-v2/src/m.test.mjs': "import { mkdtempSync } from 'node:fs';\nimport { join } from 'node:path';\nimport { tmpdir } from 'node:os';\nconst out = mkdtempSync(join(tmpdir(), 'x-'));\nconst p = join(out, 'a.txt');\n",
  };
  const { inputs, cleanup } = fixtureRepo(files, { workflowText: workflowWith(['src-tauri/frontend-v2/**']) });
  try {
    const r = runCheck(inputs);
    assert.deepEqual(r.scan.unresolved, []);
    assert.ok(r.errors.some((e) => e.includes('no external reads found')));
  } finally { cleanup(); }
});

test('fixture: Array#join and Promise resolve are not path builders', () => {
  const files = {
    'src-tauri/frontend-v2/src/p.test.mjs': "const s = ['a', 'b'].join(',');\nconst q = new Promise((resolve) => resolve(s));\nexport { q };\n",
  };
  const { inputs, cleanup } = fixtureRepo(files, { workflowText: workflowWith(['src-tauri/frontend-v2/**']) });
  try {
    const r = runCheck(inputs);
    assert.deepEqual(r.scan.unresolved, []);
  } finally { cleanup(); }
});

test('fixture: push and pull_request differing in the fixture workflow is red', () => {
  const { inputs, cleanup } = fixtureRepo({ 'src-tauri/frontend-v2/src/k.test.mjs': 'export {};\n' }, {
    workflowText: workflowWith(['a/**'], ['b/**']),
  });
  try {
    assert.ok(runCheck(inputs).errors.some((e) => e.includes('differ')));
  } finally { cleanup(); }
});

/** A one-call fixture: the unresolved call `join(dir, n)` in a test file, with the given exception entry. */
function unresolvedFixture(entry, extraFiles = {}) {
  const files = {
    'src-tauri/frontend-v2/src/u.test.mjs': "import { join } from 'node:path';\nfunction f(dir, n) { return join(dir, n); }\nf('x', 'y');\n",
    'docs/z.md': 'doc',
    ...extraFiles,
  };
  return fixtureRepo(files, {
    workflowText: workflowWith(['src-tauri/frontend-v2/**']),
    exceptions: { unresolved: entry ? [{ file: 'src-tauri/frontend-v2/src/u.test.mjs', wywolania: [entry] }] : [] },
  });
}

const REASON = 'Fixture: dir and n are parameters, the read target is named in cel.';

test('exception: a read target outside the paths is red even when the call is listed', () => {
  const { inputs, cleanup } = unresolvedFixture({ wywolanie: 'join(dir, n)', cel: 'docs', powod: REASON });
  try {
    const r = runCheck(inputs);
    assert.ok(r.errors.some((e) => e.includes('join(dir, n) -> docs') && e.includes('docs/z.md is outside paths')), r.errors.join('\n'));
  } finally { cleanup(); }
});

test('exception: a read target that is a directory in paths is green; a missing target is stale-red', () => {
  const ok = unresolvedFixture({ wywolanie: 'join(dir, n)', cel: 'src-tauri/frontend-v2/src', powod: REASON });
  try {
    assert.ok(!runCheck(ok.inputs).errors.some((e) => e.includes('outside paths')), 'a target inside paths must not be red');
  } finally { ok.cleanup(); }
  const missing = unresolvedFixture({ wywolanie: 'join(dir, n)', cel: 'src-tauri/frontend-v2/no-such-dir', powod: REASON });
  try {
    assert.ok(runCheck(missing.inputs).errors.some((e) => e.includes('does not exist')));
  } finally { missing.cleanup(); }
});

test('exception: every read target of a call is checked (a list with one target outside the paths is red)', () => {
  const { inputs, cleanup } = unresolvedFixture({ wywolanie: 'join(dir, n)', cel: ['src-tauri/frontend-v2/src', 'docs'], powod: REASON });
  try {
    assert.ok(runCheck(inputs).errors.some((e) => e.includes('docs/z.md is outside paths')));
  } finally { cleanup(); }
});

test('exception: a target under gra/ is never accepted, and a marker is accepted without a path', () => {
  const gra = unresolvedFixture({ wywolanie: 'join(dir, n)', cel: 'gra/src', powod: REASON }, { 'gra/src/a.ts': 'x' });
  try {
    assert.ok(runCheck(gra.inputs).errors.some((e) => e.includes('gra/ is read through git show/archive only')));
  } finally { gra.cleanup(); }
  const tmp = unresolvedFixture({ wywolanie: 'join(dir, n)', cel: 'tmp', powod: REASON });
  try {
    assert.ok(!runCheck(tmp.inputs).errors.some((e) => e.includes('join(dir, n)')), runCheck(tmp.inputs).errors.join('\n'));
  } finally { tmp.cleanup(); }
});

test('exception: an entry without a reason or without a read target is red', () => {
  const noReason = unresolvedFixture({ wywolanie: 'join(dir, n)', cel: 'tmp', powod: 'short' });
  try {
    assert.ok(runCheck(noReason.inputs).errors.some((e) => e.includes('exception without a reason')));
  } finally { noReason.cleanup(); }
  const noCel = unresolvedFixture({ wywolanie: 'join(dir, n)', powod: REASON });
  try {
    assert.ok(runCheck(noCel.inputs).errors.some((e) => e.includes('exception without a read target')));
  } finally { noCel.cleanup(); }
});

test('objection 2: a function parameter with a default is resolved; a read of a directory outside the paths is red', () => {
  const files = {
    'src-tauri/frontend-v2/tools/d.test.mjs': [
      "import { readdirSync } from 'node:fs';",
      "import { join } from 'node:path';",
      "import { fileURLToPath } from 'node:url';",
      "export function listDocs(dir = fileURLToPath(new URL('../../../docs', import.meta.url))) {",
      "  return readdirSync(join(dir, 'sub'));",
      '}',
    ].join('\n'),
    'docs/sub/a.md': 'doc',
  };
  const red = fixtureRepo(files, { workflowText: workflowWith(['src-tauri/frontend-v2/**']) });
  try {
    const r = runCheck(red.inputs);
    assert.equal(r.scan.unresolved.length, 0, 'the default value must bind the parameter');
    assert.ok(r.errors.some((e) => e.includes('docs/sub/a.md')), r.errors.join('\n'));
  } finally { red.cleanup(); }
  const green = fixtureRepo(files, { workflowText: workflowWith(['src-tauri/frontend-v2/**', 'docs/**']) });
  try {
    assert.deepEqual(runCheck(green.inputs).errors, []);
  } finally { green.cleanup(); }
});

test('objection 2: a parameter without a default is unknown, even when a constant of the same name exists', () => {
  const { inputs, cleanup } = fixtureRepo({
    'src-tauri/frontend-v2/tools/e.test.mjs': [
      "import { join } from 'node:path';",
      "import { fileURLToPath } from 'node:url';",
      "const dir = fileURLToPath(new URL('../', import.meta.url));",
      'export function f(dir) { return join(dir, \'x\'); }',
      'export const g = join(dir, \'y\');',
    ].join('\n'),
  }, { workflowText: workflowWith(['src-tauri/frontend-v2/**']) });
  try {
    const r = runCheck(inputs);
    assert.ok(r.scan.unresolved.some((u) => u.call === "join(dir, 'x')"), 'the parameter must not take the constant value');
  } finally { cleanup(); }
});

test('objection 5: a gra/ path read from disk is a read (red); the same path named in a git show/archive call is a pin', () => {
  const disk = fixtureRepo({
    'src-tauri/frontend-v2/tools/g.test.mjs': "import { readFileSync } from 'node:fs';\nimport { join } from 'node:path';\nimport { fileURLToPath } from 'node:url';\nconst REPO = fileURLToPath(new URL('../../..', import.meta.url));\nreadFileSync(join(REPO, 'gra/src/a.ts'));\n",
    'gra/src/a.ts': 'x',
  }, { workflowText: workflowWith(['src-tauri/frontend-v2/**']) });
  try {
    assert.ok(runCheck(disk.inputs).errors.some((e) => e.includes('read outside the paths') && e.includes('gra/src/a.ts')));
  } finally { disk.cleanup(); }
  const git = fixtureRepo({
    'src-tauri/frontend-v2/tools/h.test.mjs': "import { execFileSync } from 'node:child_process';\nimport { readFileSync } from 'node:fs';\nimport { fileURLToPath } from 'node:url';\nexecFileSync('git', ['show', 'abc:gra/src/a.ts']);\nreadFileSync(new URL('../../../docs/y.md', import.meta.url));\n",
    'gra/src/a.ts': 'x',
    'docs/y.md': 'doc',
  }, { workflowText: workflowWith(['src-tauri/frontend-v2/**', 'docs/y.md']) });
  try {
    const r = runCheck(git.inputs);
    assert.deepEqual(r.errors, []);
    assert.equal(r.scan.reads.has('gra/src/a.ts'), false, 'the git show argument names the pin, it is not a disk read');
  } finally { git.cleanup(); }
});

/** Pin test: is the first `gra/` reference of `src` inside a git object read? */
function pinAt(src, needle) {
  return isPinAt(gitCallSpans(src), src.indexOf(needle));
}

test('gitCallSpans: a gra/ reference is a pin only inside the argument list of a git object read', () => {
  assert.equal(pinAt("execFileSync('git', ['show', 'HEAD:gra/a.ts']);", 'gra/a.ts'), true);
  assert.equal(pinAt("execSync('git cat-file -p HEAD:gra/a.ts');", 'gra/a.ts'), true, 'a command string');
  assert.equal(pinAt("execFileSync('git', ['archive', 'HEAD', '--', 'gra']);", "'gra'"), true);
  assert.equal(pinAt("execFileSync('git', ['grep', 'x', 'gra/a.ts']);", 'gra/a.ts'), false, 'git grep reads the working tree');
  assert.equal(pinAt("readFileSync(join(root, 'gra/a.ts'));", 'gra/a.ts'), false, 'a plain disk read is not a pin');
  assert.equal(pinAt("execFileSync('git', ['show', 'HEAD:x']);\nreadFileSync(join(root, 'gra/a.ts'));", 'gra/a.ts'), false, 'a neighbouring git line does not excuse it');
  assert.equal(pinAt("execFileSync('git',['show','HEAD:gra/src/x.ts']);readFileSync(join(ROOT,'gra/src/x.ts'));", "join(ROOT,'gra"), false, 'the same line: the disk read after the git call stays a read');
  assert.equal(pinAt("execFileSync(cmd, ['show', 'HEAD:gra/a.ts']);", 'gra/a.ts'), false, 'the program must be git');
});

test('splitConcat: splits on top-level + only (brackets, strings and templates are not split)', () => {
  assert.deepEqual(splitConcat("ROOT + '/docs/x.md'"), ['ROOT', "'/docs/x.md'"]);
  assert.deepEqual(splitConcat("f(a + b) + `${c + d}/x`"), ['f(a + b)', '`${c + d}/x`']);
  assert.deepEqual(splitConcat("join(a, b)"), ['join(a, b)']);
});

/** One repo with a test file that reads a path the caller spells in `read`; the docs file is in or out of paths. */
function readFixture(prelude, read, { inPaths = false, exceptions } = {}) {
  const files = {
    'src-tauri/frontend-v2/src/r.test.mjs': [
      "import { readFileSync, readdirSync } from 'node:fs';",
      "import { fileURLToPath } from 'node:url';",
      "import { resolve, dirname, join } from 'node:path';",
      "const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');",
      prelude,
      read,
    ].filter(Boolean).join('\n') + '\n',
    'docs/x.md': 'doc',
    'gra/src/x.ts': 'x',
  };
  const workflowText = workflowWith(inPaths ? ['src-tauri/frontend-v2/**', 'docs/**'] : ['src-tauri/frontend-v2/**']);
  return fixtureRepo(files, { workflowText, exceptions: exceptions ?? { unresolved: [] } });
}

test('objection 3: a template literal read through a file API is evaluated; a read outside the paths is red', () => {
  const red = readFixture('', 'readFileSync(`${ROOT}/docs/x.md`);');
  try {
    const r = runCheck(red.inputs);
    assert.ok(r.errors.some((e) => e.includes('read outside the paths') && e.includes('docs/x.md')), r.errors.join('\n'));
  } finally { red.cleanup(); }
  const green = readFixture('', 'readFileSync(`${ROOT}/docs/x.md`);', { inPaths: true });
  try {
    assert.deepEqual(runCheck(green.inputs).errors, []);
  } finally { green.cleanup(); }
});

test('objection 3: a concatenation read through a file API is evaluated; a read outside the paths is red', () => {
  const red = readFixture('', "readFileSync(ROOT + '/docs/x.md');");
  try {
    assert.ok(runCheck(red.inputs).errors.some((e) => e.includes('docs/x.md')));
  } finally { red.cleanup(); }
  const green = readFixture('', "readFileSync(ROOT + '/docs/x.md');", { inPaths: true });
  try {
    assert.deepEqual(runCheck(green.inputs).errors, []);
  } finally { green.cleanup(); }
});

test('objection 3: a template or concatenation with a part the scanner cannot know is unresolved (red without an entry)', () => {
  const tpl = readFixture("function f(dir) { return readFileSync(`${dir}/docs/x.md`); }", '');
  try {
    const r = runCheck(tpl.inputs);
    assert.ok(r.errors.some((e) => e.includes('not resolved by the scanner') && e.includes('`${dir}/docs/x.md`')), r.errors.join('\n'));
  } finally { tpl.cleanup(); }
  const cat = readFixture("function f(dir) { return readFileSync(dir + '/docs/x.md'); }", '');
  try {
    assert.ok(runCheck(cat.inputs).errors.some((e) => e.includes('not resolved by the scanner') && e.includes("dir + '/docs/x.md'")));
  } finally { cat.cleanup(); }
});

test('objection 3: a declared read target of an unknown template is checked like any other (outside paths is red, a directory in paths is green)', () => {
  const entry = (cel) => ({ unresolved: [{ file: 'src-tauri/frontend-v2/src/r.test.mjs', wywolania: [{ wywolanie: '`${dir}/docs/x.md`', cel, powod: 'Fixture: dir is a parameter; the read target is named in cel.' }] }] });
  const known = "readFileSync(join(ROOT, 'docs/x.md'));";
  const fn = "function f(dir) { return readFileSync(`${dir}/docs/x.md`); }";
  const red = readFixture(fn, known, { exceptions: entry('docs') });
  try {
    assert.ok(runCheck(red.inputs).errors.some((e) => e.includes('unresolved call reads outside paths') && e.includes('docs/x.md is outside paths')));
  } finally { red.cleanup(); }
  const green = readFixture(fn, known, { exceptions: entry('src-tauri/frontend-v2/src'), inPaths: true });
  try {
    assert.deepEqual(runCheck(green.inputs).errors, []);
  } finally { green.cleanup(); }
});

test('objection 3: a template that is not a file read (HTML or SVG markup) is not a path and is not unresolved', () => {
  const { inputs, cleanup } = readFixture('', 'const html = `<span class="x">${name}</span>/${other}`;\nconst svg = `icons/${id}.svg`;\nexport { html, svg };');
  try {
    assert.equal(runCheck(inputs).scan.unresolved.length, 0);
  } finally { cleanup(); }
});

test('objection 5 (gra): a gra/ template read from disk is red; the same template as a git argument is a pin', () => {
  const disk = readFixture("const n = 'x';", 'readFileSync(`${ROOT}/gra/src/${n}.ts`);');
  try {
    assert.ok(runCheck(disk.inputs).errors.some((e) => e.includes('read outside the paths') && e.includes('gra/src/x.ts')));
  } finally { disk.cleanup(); }
  const g3 = readFixture('', "execFileSync('git',['show','HEAD:gra/src/x.ts']);readFileSync(join(ROOT,'gra/src/x.ts'));");
  try {
    assert.ok(runCheck(g3.inputs).errors.some((e) => e.includes('read outside the paths') && e.includes('gra/src/x.ts')), 'the disk read on the git line must be red');
  } finally { g3.cleanup(); }
});

test('the trailing slash of a directory URL does not make the whole repo a read (ancestor check)', () => {
  const { inputs, cleanup } = readFixture('const base = new URL(\'../../../\', import.meta.url);', 'export { base };');
  try {
    const r = runCheck(inputs);
    assert.equal(r.scan.reads.has('docs/x.md'), false, 'an ancestor of the frontend is a base, not a read of every file');
    assert.equal(r.scan.reads.has('gra/src/x.ts'), false);
  } finally { cleanup(); }
});

test('mutation (objection 1): removing msrv.yml from the paths of the workflow makes the guard red', () => {
  const inputs = loadRepoInputs();
  const real = readFileSync(path.join(inputs.repoRoot, WORKFLOW_PATH), 'utf8');
  const mutated = real.split('\n').filter((l) => !l.includes('.github/workflows/msrv.yml')).join('\n');
  assert.notEqual(mutated, real);
  const result = runCheck(inputs, { workflowText: mutated });
  assert.ok(result.errors.some((e) => e.includes('.github/workflows/msrv.yml')), result.errors.join('\n'));
});

test('real repo: the paths of the workflow include every workflow file the guard reads (objection 1)', () => {
  const inputs = loadRepoInputs();
  const triggers = parseTriggerPaths(readFileSync(path.join(inputs.repoRoot, WORKFLOW_PATH), 'utf8'));
  const files = readdirSync(path.join(inputs.repoRoot, '.github', 'workflows')).filter((n) => n.endsWith('.yml'));
  for (const f of files) assert.ok(triggers.push.includes(`.github/workflows/${f}`), `${f} is not in paths`);
});

const NAME_READ_REF = 'Fixture: the value is built at run time (Array#join, a template with an unknown part or a parameter); the read target is named in cel.';
const listedRead = (call, cel) => ({ unresolved: [{ file: 'src-tauri/frontend-v2/src/r.test.mjs', wywolania: [{ wywolanie: call, cel, powod: NAME_READ_REF }] }] });

test('objection 1 (r2): a file API argument that is a name, a call or a template with no known value is unresolved (red without an entry)', () => {
  const cases = [
    ["const target = ['..', '..', 'tools', 'cargo-locked-check.mjs'].join('/'); readFileSync(target, 'utf8');", 'target'],
    ["const file = `${base}/tools/cargo-locked-check.mjs`; readFileSync(file);", 'file'],
    ['function f(p) { return readFileSync(p); }', 'p'],
  ];
  for (const [read, call] of cases) {
    const fx = readFixture('', read);
    try {
      const r = runCheck(fx.inputs);
      assert.ok(r.errors.some((e) => e.includes('not resolved by the scanner') && e.endsWith(` ${call}`)), `${read}\n${r.errors.join('\n')}`);
      assert.equal(r.unresolvedCount, 1, read);
    } finally { fx.cleanup(); }
  }
});

test('objection 1 (r2): an unresolved name is green when it is listed with a read target in paths, and red when the target is outside paths', () => {
  // A real external read (docs/x.md) keeps the zero-reads rule satisfied; it is in paths only for the green case.
  const read = "const target = ['..', '..', 'tools', 'cargo-locked-check.mjs'].join('/'); readFileSync(target, 'utf8'); readFileSync(join(ROOT, 'docs/x.md'));";
  const inPaths = readFixture('', read, { inPaths: true, exceptions: listedRead('target', 'src-tauri/frontend-v2/src') });
  try {
    assert.deepEqual(runCheck(inPaths.inputs).errors, []);
  } finally { inPaths.cleanup(); }
  const outside = readFixture('', read, { exceptions: listedRead('target', 'docs') });
  try {
    assert.ok(runCheck(outside.inputs).errors.some((e) => e.includes('unresolved call reads outside paths') && e.includes('docs/x.md is outside paths')));
  } finally { outside.cleanup(); }
});

test('objection 1 (r2): a name with a known value is still resolved: a read of a file outside paths through it is red', () => {
  const fx = readFixture('', "const p = join(ROOT, 'docs/x.md'); readFileSync(p);");
  try {
    assert.ok(runCheck(fx.inputs).errors.some((e) => e.includes('read outside the paths') && e.includes('docs/x.md')));
  } finally { fx.cleanup(); }
});

test('objection 2 (r3): a gra/ name in a JSON manifest that the frontend reads is a disk read: red unless gra/** is in paths', () => {
  const files = {
    'src-tauri/frontend-v2/src/r.test.mjs': [
      "import { readFileSync } from 'node:fs';",
      "import { fileURLToPath } from 'node:url';",
      "import { resolve, dirname, join } from 'node:path';",
      "const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');",
      "readFileSync(join(ROOT, 'src-tauri/frontend-v2/tools/m.json'), 'utf8');",
    ].join('\n') + '\n',
    'src-tauri/frontend-v2/tools/m.json': '{ "f": "gra/src/x.ts" }',
    'gra/src/x.ts': 'x',
  };
  const red = fixtureRepo(files, { workflowText: workflowWith(['src-tauri/frontend-v2/**']) });
  try {
    assert.ok(runCheck(red.inputs).errors.some((e) => e.includes('read outside the paths') && e.includes('gra/src/x.ts')));
  } finally { red.cleanup(); }
  const green = fixtureRepo(files, { workflowText: workflowWith(['src-tauri/frontend-v2/**', 'gra/**']) });
  try {
    assert.deepEqual(runCheck(green.inputs).errors, []);
  } finally { green.cleanup(); }
});

test('mutation (objection 2 r3): removing gra/** from the paths of the workflow makes the guard red (the verifiers probe gra/ files)', () => {
  const inputs = loadRepoInputs();
  const real = readFileSync(path.join(inputs.repoRoot, WORKFLOW_PATH), 'utf8');
  const mutated = real.split('\n').filter((l) => l.trim() !== '- "gra/**"').join('\n');
  assert.notEqual(mutated, real);
  const result = runCheck(inputs, { workflowText: mutated });
  assert.ok(result.errors.some((e) => e.includes('read outside the paths') && e.includes('gra/')), result.errors.slice(0, 3).join('\n'));
});

// ── Objection F1 (r3): dynamic reads of the test step ─────────────────────────────────────────────────────────────────
// Names are built without path.join (a path builder the scanner cannot evaluate here): `under` and `readText` are plain
// helpers, and the cargo tool name is joined from parts so the literal path is not a read of this file.
const PROBE_FILE = 'tools/check-frontend-ci-paths.probe.mjs';
const CARGO = ['tools', 'cargo-locked-check.mjs'].join('/');
const under = (base, rel) => `${base}/${rel}`;
const readText = (file) => readFileSync(file, 'utf8');

test('objection F1 (r3): the real workflow runs the probe in the test step and checks its log in a later step', () => {
  const text = readText(under(loadRepoInputs().repoRoot, WORKFLOW_PATH));
  assert.ok(text.includes(`--import=./${PROBE_FILE}`), 'the test step must load the probe');
  assert.ok(text.includes('CI_PATHS_PROBE_LOG'), 'the test step must write the probe log');
  assert.ok(text.includes('check-frontend-ci-paths.mjs --dynamic'), 'a later step must check the probe log');
  assert.ok(parseTriggerPaths(text).push.includes(CARGO));
  assert.ok(parseTriggerPaths(text).pull_request.includes(CARGO));
});

test('objection F1 (r3): a probe log with a repo file outside paths is red; covered files, frontend-v2 files and paths outside the repo are not reads', () => {
  const fx = fixtureRepo({
    'src-tauri/frontend-v2/src/a.test.mjs': 'x\n',
    'docs/x.md': 'doc',
    [CARGO]: '// guard\n',
  }, { workflowText: workflowWith(['src-tauri/frontend-v2/**', 'docs/**']) });
  try {
    const { feDir, repoRoot } = fx.inputs;
    const log = [
      under(repoRoot, 'docs/x.md'),
      under(repoRoot, CARGO),
      under(feDir, 'src/a.test.mjs'),
      '/nonexistent-outside-repo/x.txt',
      under(repoRoot, 'docs/missing.md'),
    ].join('\n');
    const red = checkDynamicReads(log, { feDir, repoRoot, paths: ['src-tauri/frontend-v2/**', 'docs/**'] });
    assert.deepEqual(red.uncovered, [CARGO]);
    assert.ok(red.errors.some((e) => e.includes(CARGO)), red.errors.join('\n'));
    assert.deepEqual(red.absent, ['docs/missing.md'], 'a missing path is not a read');
    const green = checkDynamicReads(log, { feDir, repoRoot, paths: ['src-tauri/frontend-v2/**', 'docs/**', CARGO] });
    assert.deepEqual(green.errors, []);
  } finally { fx.cleanup(); }
});

test('objection F1 (r3): a probed directory counts every file below it, and an empty probe log is red', () => {
  const fx = fixtureRepo({
    'src-tauri/frontend-v2/src/a.test.mjs': 'x\n',
    'locales/en/a.ftl': 'a',
    'locales/en/b.ftl': 'b',
  }, { workflowText: workflowWith(['src-tauri/frontend-v2/**', 'locales/en/a.ftl']) });
  try {
    const { feDir, repoRoot } = fx.inputs;
    const r = checkDynamicReads(under(repoRoot, 'locales/en'), { feDir, repoRoot, paths: ['src-tauri/frontend-v2/**', 'locales/en/a.ftl'] });
    assert.deepEqual(r.uncovered, ['locales/en/b.ftl']);
    const empty = checkDynamicReads('', { feDir, repoRoot, paths: ['src-tauri/frontend-v2/**'] });
    assert.ok(empty.errors.some((e) => e.includes('no dynamic reads')), 'zero reads must be red');
  } finally { fx.cleanup(); }
});

test('objection F1 (r3): the probe records fs probes and module loads of a child node process; a file outside paths it probes is red', () => {
  const fx = fixtureRepo({
    'src-tauri/frontend-v2/src/probe-target.mjs': [
      "import { existsSync, readFileSync } from 'node:fs';",
      "import { helper } from '../../../tools/helper.mjs';",
      "existsSync(new URL('../../../tools/cargo-locked-check.mjs', import.meta.url));",
      "readFileSync(new URL('../../../docs/x.md', import.meta.url), 'utf8');",
      'console.log(helper);',
    ].join('\n') + '\n',
    'tools/helper.mjs': "export const helper = 'h';\n",
    [CARGO]: '// guard\n',
    'docs/x.md': 'doc',
  }, { workflowText: workflowWith(['src-tauri/frontend-v2/**', 'docs/**', 'tools/helper.mjs']) });
  try {
    const { feDir, repoRoot } = fx.inputs;
    const log = under(feDir, 'probe-log.txt');
    const probe = under(loadRepoInputs().feDir, PROBE_FILE);
    const target = under(feDir, 'src/probe-target.mjs');
    const run = spawnSync(process.execPath, ['--import', probe, target], {
      cwd: feDir, encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '', CI_PATHS_PROBE_LOG: log },
    });
    assert.equal(run.status, 0, run.stderr);
    const recorded = readText(log).split('\n').filter(Boolean);
    assert.ok(recorded.includes(under(repoRoot, CARGO)), 'existsSync probe not recorded');
    assert.ok(recorded.includes(under(repoRoot, 'docs/x.md')), 'readFileSync not recorded');
    assert.ok(recorded.includes(under(repoRoot, 'tools/helper.mjs')), 'module load not recorded');
    const red = checkDynamicReads(readText(log), { feDir, repoRoot, paths: ['src-tauri/frontend-v2/**', 'docs/**', 'tools/helper.mjs'] });
    assert.deepEqual(red.uncovered, [CARGO]);
    const green = checkDynamicReads(readText(log), { feDir, repoRoot, paths: ['src-tauri/frontend-v2/**', 'docs/**', 'tools/helper.mjs', CARGO] });
    assert.deepEqual(green.errors, []);
  } finally { fx.cleanup(); }
});

test('objection F1 (r3): a child process that reads nothing outside frontend-v2 leaves an empty probe log, which is red', () => {
  const fx = fixtureRepo({
    'src-tauri/frontend-v2/src/quiet.mjs': 'console.log(1);\n',
    'docs/x.md': 'doc',
  }, { workflowText: workflowWith(['src-tauri/frontend-v2/**']) });
  try {
    const { feDir, repoRoot } = fx.inputs;
    const log = under(feDir, 'quiet-log.txt');
    const probe = under(loadRepoInputs().feDir, PROBE_FILE);
    const quiet = under(feDir, 'src/quiet.mjs');
    const run = spawnSync(process.execPath, ['--import', probe, quiet], {
      cwd: feDir, encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '', CI_PATHS_PROBE_LOG: log },
    });
    assert.equal(run.status, 0, run.stderr);
    const r = checkDynamicReads(readText(log), { feDir, repoRoot, paths: ['src-tauri/frontend-v2/**'] });
    assert.ok(r.errors.some((e) => e.includes('no dynamic reads')));
  } finally { fx.cleanup(); }
});

// ── Objection F2 (r3): unresolved process arguments and reassigned let/var ───────────────────────────────────────────
const PROCESS_HEADER = [
  "import { execFileSync, spawnSync } from 'node:child_process';",
  "import { readFileSync } from 'node:fs';",
  "import { join, resolve, dirname } from 'node:path';",
  "import { fileURLToPath } from 'node:url';",
  "const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');",
].join('\n');
const OUTSIDE_PATHS = ['src-tauri/frontend-v2/**', 'docs/**'];

/** A fixture whose test file is PROCESS_HEADER plus `read`; `exceptions` lists the unresolved call texts. */
function scanFixture(read, { paths = OUTSIDE_PATHS, exceptions } = {}) {
  return fixtureRepo({
    'src-tauri/frontend-v2/src/r.test.mjs': `${PROCESS_HEADER}\n${read}\n`,
    'docs/x.md': 'doc',
    [CARGO]: '// guard\n',
  }, { workflowText: workflowWith(paths), exceptions: exceptions ?? { unresolved: [] } });
}
const listed = (call, cel) => ({
  unresolved: [{ file: 'src-tauri/frontend-v2/src/r.test.mjs', wywolania: [{ wywolanie: call, cel, powod: 'Fixture: the value is built at run time; its read target is named in cel, as the entry requires.' }] }],
});

const SPAWN_READ = `const script = ['..', '..', 'tools', 'cargo-locked-check.mjs'].join('/'); execFileSync('node', [script]); readFileSync(join(ROOT, 'docs/x.md'));`;
const LET_READ = `let target = 'src-tauri/frontend-v2/tools/ok.mjs'; target = ['..', '..', 'tools', 'cargo-locked-check.mjs'].join('/'); readFileSync(target, 'utf8'); readFileSync(join(ROOT, 'docs/x.md'));`;

test('objection F2 (r3, case a): a name passed to a process API that the scanner cannot know is red without an entry; green with the target in paths; red when the target is outside paths', () => {
  const none = scanFixture(SPAWN_READ);
  try {
    const r = runCheck(none.inputs);
    assert.ok(r.errors.some((e) => e.includes('not resolved by the scanner') && e.endsWith(' script')), r.errors.join('\n'));
    assert.equal(r.unresolvedCount, 1);
  } finally { none.cleanup(); }
  const inPaths = scanFixture(SPAWN_READ, { paths: [...OUTSIDE_PATHS, CARGO], exceptions: listed('script', CARGO) });
  try {
    assert.deepEqual(runCheck(inPaths.inputs).errors, []);
  } finally { inPaths.cleanup(); }
  const outside = scanFixture(SPAWN_READ, { exceptions: listed('script', CARGO) });
  try {
    const r = runCheck(outside.inputs);
    assert.ok(r.errors.some((e) => e.includes('unresolved call reads outside paths') && e.includes(`${CARGO} is outside paths`)), r.errors.join('\n'));
  } finally { outside.cleanup(); }
});

test('objection F2 (r3, case a): literals, process.execPath and a name with a known value are not unresolved', () => {
  const read = "execFileSync(process.execPath, ['--version']); spawnSync('git', ['show', 'HEAD:docs/x.md']); const tool = join(ROOT, 'docs/x.md'); spawnSync(process.execPath, [tool], { cwd: ROOT }); readFileSync(join(ROOT, 'docs/x.md'));";
  const fx = scanFixture(read);
  try {
    const r = runCheck(fx.inputs);
    assert.equal(r.unresolvedCount, 0, JSON.stringify(r.scan.unresolved));
    assert.deepEqual(r.errors, []);
    assert.ok(r.scan.reads.has('docs/x.md'));
  } finally { fx.cleanup(); }
});

test('objection F2 (r3, case b): a let that is assigned again has no single value: a read through it is red without an entry; green with the target in paths; red outside', () => {
  const none = scanFixture(LET_READ);
  try {
    const r = runCheck(none.inputs);
    assert.ok(r.errors.some((e) => e.includes('not resolved by the scanner') && e.endsWith(' target')), r.errors.join('\n'));
  } finally { none.cleanup(); }
  const inPaths = scanFixture(LET_READ, { paths: [...OUTSIDE_PATHS, CARGO], exceptions: listed('target', CARGO) });
  try {
    assert.deepEqual(runCheck(inPaths.inputs).errors, []);
  } finally { inPaths.cleanup(); }
  const outside = scanFixture(LET_READ, { exceptions: listed('target', CARGO) });
  try {
    const r = runCheck(outside.inputs);
    assert.ok(r.errors.some((e) => e.includes('unresolved call reads outside paths') && e.includes(`${CARGO} is outside paths`)), r.errors.join('\n'));
  } finally { outside.cleanup(); }
});

test('objection F2 (r3, case b): a let that is never assigned again keeps its value and is still resolved', () => {
  const fx = scanFixture("let target = 'docs/x.md'; readFileSync(target, 'utf8');");
  try {
    const r = runCheck(fx.inputs);
    assert.equal(r.unresolvedCount, 0);
    assert.ok(r.scan.reads.has('docs/x.md'));
    assert.deepEqual(r.errors, []);
  } finally { fx.cleanup(); }
});

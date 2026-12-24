// Tests for the frontend-v2.yml paths guard (tools/check-frontend-ci-paths.mjs). Run: node --test tools/check-frontend-ci-paths.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  checkCiPaths, globToRegExp, loadRepoInputs, parseArgs, parseTriggerPaths, runCheck, stringLiterals,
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
          powod: 'Fixture: dir and name are function parameters, so the scanner cannot know them.',
          wywolania: ['join(dir, n)'],
        }],
      },
    });
    try {
      assert.deepEqual(runCheck(listed.inputs).errors, []);
      const stale = fixtureRepo(files, {
        workflowText: workflowWith(['src-tauri/frontend-v2/**', 'docs/z.md']),
        exceptions: { unresolved: [{ file: 'src-tauri/frontend-v2/src/u.test.mjs', powod: 'Fixture: a call that no longer exists in the file.', wywolania: ['join(gone, n)'] }] },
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

// Guard: every *.test.sh file tracked by git must be run by a workflow step or by a
// local gate (tools/bramki-przed-push.map.json). A shell test that no gate runs is
// never checked, so an unrun file is a red result of this test.
// Run: node --test tools/test-sh-uruchomione.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Shell tests that must exist; if the search finds fewer, it is broken and the test is red.
const KNOWN_TEST_SH = [
  '.github/scripts/apt-install.test.sh',
  '.github/scripts/web-pins.test.sh',
  'tools/clean-test-binaries.test.sh',
];

export function findTestShFiles(gitFiles) {
  return gitFiles.filter((f) => /(^|\/)[^/]+\.test\.sh$/.test(f)).sort();
}

// A run line is not a comment and not a bare list item such as a paths filter entry
// ("- .github/scripts/web-pins.test.sh"), which only triggers the workflow.
function isRunLine(line) {
  const t = line.trim();
  if (t === '' || t.startsWith('#')) return false;
  if (/^-\s*["']?[^"'\s]+["']?\s*$/.test(t)) return false;
  return true;
}

function mentionsAsToken(text, file) {
  const escaped = file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[\\s"'\\[,=])${escaped}($|[\\s"'\\],])`).test(text);
}

// sources: [{ name, lines }]. Returns the test files that no run line in any source mentions.
export function findUnrun(testFiles, sources) {
  return testFiles.filter(
    (file) => !sources.some((s) => s.lines.some((line) => isRunLine(line) && mentionsAsToken(line, file))),
  );
}

function realSources() {
  const sources = [];
  const wfDir = path.join(REPO_ROOT, '.github', 'workflows');
  for (const name of readdirSync(wfDir).filter((n) => n.endsWith('.yml')).sort()) {
    sources.push({ name, lines: readFileSync(path.join(wfDir, name), 'utf8').split('\n') });
  }
  const map = JSON.parse(readFileSync(path.join(REPO_ROOT, 'tools', 'bramki-przed-push.map.json'), 'utf8'));
  for (const [name, gate] of Object.entries(map.bramki)) {
    // Only the commands count, not the file patterns of the rules.
    sources.push({ name: `bramka ${name}`, lines: (gate.polecenia ?? []).map((p) => JSON.stringify(p)) });
  }
  return sources;
}

function gitFiles() {
  const out = execFileSync('git', ['ls-files'], { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  return out.split('\n').filter(Boolean);
}

test('every tracked *.test.sh is run by a workflow step or a local gate', () => {
  const files = findTestShFiles(gitFiles());
  for (const known of KNOWN_TEST_SH) {
    assert.ok(files.includes(known), `search did not find ${known}`);
  }
  const unrun = findUnrun(files, realSources());
  assert.deepEqual(unrun, [], `shell tests that no gate runs: ${unrun.join(', ')}`);
});

test('mutation: a new unrun *.test.sh file makes the guard red', () => {
  const fake = 'tools/zz-new-unrun.test.sh';
  const files = findTestShFiles(gitFiles());
  const sources = realSources();
  const base = findUnrun(files, sources);
  assert.deepEqual(findUnrun([...files, fake], sources), [...base, fake]);
});

test('a comment or a paths-filter entry does not count as a run', () => {
  const sources = [
    { name: 'fixture', lines: ['  # bash x/a.test.sh', '      - "x/a.test.sh"', "    - 'x/a.test.sh'"] },
  ];
  assert.deepEqual(findUnrun(['x/a.test.sh'], sources), ['x/a.test.sh']);
});

test('a run line with the file name counts as a run', () => {
  const sources = [
    { name: 'fixture', lines: ['          bash x/a.test.sh'] },
    { name: 'map', lines: ['["bash",".github/b.test.sh"]'] },
  ];
  assert.deepEqual(findUnrun(['x/a.test.sh', '.github/b.test.sh'], sources), []);
});

test('a longer file name does not count for a shorter one', () => {
  const sources = [{ name: 'fixture', lines: ['bash tools/xx-a.test.sh'] }];
  assert.deepEqual(findUnrun(['a.test.sh'], sources), ['a.test.sh']);
});

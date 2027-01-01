// Tests of the web compare high coverage guard (R-CLAUDE-D5-WEB-COMPARE-LISTA-HIGH-20261225). Run: node --test tools/check-web-compare-high.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkCoverage, parseExceptions, parseHighList, parseSourceScenes } from './check-web-compare-high.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const GUARD = path.join(HERE, 'check-web-compare-high.mjs');
const REAL = {
  workflow: path.join(ROOT, '.github', 'workflows', 'rust-renderer.yml'),
  source: path.join(ROOT, 'rust-port', 'renderer', 'tests', 'gpu_web_compare.rs'),
  exceptions: path.join(ROOT, 'rust-port', 'renderer', 'tools', 'web_compare', 'high-exceptions.txt'),
};
const SOURCE_TEXT = 'const SCENES: &[&str] = &["", "rivers", "fog"];\n';
const WORKFLOW_TEXT = [
  '      - name: Web compare (run.sh, thresholds of compare.mjs)',
  '        env:',
  '          WEB_COMPARE_SCENES: all',
  '      - name: Web compare at quality high (MSAA, llvmpipe reference, 3 scenes)',
  '        if: success() || failure()',
  '        env:',
  '          WEB_COMPARE_SCENES: terrain rivers fog',
  '          WEB_COMPARE_QUALITY: high',
  '        run: |',
  '          tools/web_compare/run.sh',
  '      - name: Next step',
  '        run: echo fog',
  '',
].join('\n');

function withFiles(files, body) {
  const dir = mkdtempSync(path.join(tmpdir(), 'wc-high-'));
  try {
    const paths = {};
    for (const [key, text] of Object.entries(files)) {
      paths[key] = path.join(dir, `${key}.txt`);
      writeFileSync(paths[key], text);
    }
    return body(paths);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function runGuard(args) {
  return spawnSync(process.execPath, [GUARD, ...args], { encoding: 'utf8' });
}

test('source: the empty name is the terrain scene and every other name of the one-line constant is read', () => {
  assert.deepEqual(parseSourceScenes(SOURCE_TEXT), ['terrain', 'rivers', 'fog']);
});

test('source: a missing, multi-line or empty SCENES constant is a harness error', () => {
  assert.throws(() => parseSourceScenes('fn main() {}\n'), /found 0/);
  assert.throws(() => parseSourceScenes('const SCENES: &[&str] = &[];\n'), /no scene|found 0/);
  assert.throws(() => parseSourceScenes(`${SOURCE_TEXT}${SOURCE_TEXT}`), /found 2/);
});

test('source: a token outside the class [a-z_-] of run.sh is a harness error naming it, never skipped', () => {
  // run.sh drops such a token silently, so the guard must not accept it (R-CLAUDE-D5-WEB-COMPARE-LISTA-HIGH-20261225, ustalenia 1 and 2)
  assert.throws(() => parseSourceScenes('const SCENES: &[&str] = &["", "rivers", "Mutant"];\n'), /token "Mutant"/);
  assert.throws(() => parseSourceScenes('const SCENES: &[&str] = &["", "mutant2", "fog"];\n'), /token "mutant2"/);
  assert.throws(() => parseSourceScenes('const SCENES: &[&str] = &["", "fog", "a b"];\n'), /token "a b"/);
  assert.throws(() => parseSourceScenes('const SCENES: &[&str] = &["", "fog", bare];\n'), /token bare/);
  assert.throws(() => parseSourceScenes('const SCENES: &[&str] = &["", , "fog"];\n'), /token \(empty\)/);
});

test('source: a trailing comma is legal Rust and does not add a scene', () => {
  assert.deepEqual(parseSourceScenes('const SCENES: &[&str] = &["", "rivers",];\n'), ['terrain', 'rivers']);
});

test('high step: only the WEB_COMPARE_SCENES line of the high step is read, not the one of the medium step', () => {
  assert.deepEqual(parseHighList(WORKFLOW_TEXT), ['terrain', 'rivers', 'fog']);
});

test('high steps: a missing step, a step with two lists and an empty list are harness errors', () => {
  assert.throws(() => parseHighList('        run: echo\n'), /no step named/);
  assert.throws(() => parseHighList(WORKFLOW_TEXT.replace('terrain rivers fog', '')), /no scene/);
  const twoLists = WORKFLOW_TEXT.replace('          WEB_COMPARE_QUALITY: high', '          WEB_COMPARE_SCENES: fog\n          WEB_COMPARE_QUALITY: high');
  assert.throws(() => parseHighList(twoLists), /expected one WEB_COMPARE_SCENES line/);
});

// Shards (R-CLAUDE-D5-CI-WEB-COMPARE-PODZIAL-20270101): one step per shard, lists joined in file order.
const shard = (n, scenes) => [
  `      - name: Web compare at quality high, shard ${n} of 2 (MSAA, llvmpipe reference)`,
  '        if: success() || failure()',
  '        env:',
  `          WEB_COMPARE_SCENES: ${scenes}`,
  '        run: |',
  '          tools/web_compare/run.sh',
  '      - name: Next step',
  '        run: echo shard',
  '',
].join('\n');

test('shards: two high steps that are disjoint and together name every scene are covered', () => {
  const text = `${shard(1, 'terrain rivers')}${shard(2, 'fog')}`;
  const high = parseHighList(text);
  assert.deepEqual(high, ['terrain', 'rivers', 'fog']);
  assert.deepEqual(checkCoverage({ source: ['terrain', 'rivers', 'fog'], high, exceptions: [] }), []);
});

test('shards: a scene left out of both shards is a violation (negative control)', () => {
  const high = parseHighList(`${shard(1, 'terrain rivers')}${shard(2, 'rivers')}`);
  const violations = checkCoverage({ source: ['terrain', 'rivers', 'fog'], high, exceptions: [] });
  assert.ok(violations.some((v) => /scene fog has no high entry/.test(v)), violations.join('\n'));
  assert.ok(violations.some((v) => /scene rivers is listed twice/.test(v)), violations.join('\n'));
});

test('shards: a scene in two shards is a violation even when every scene is named', () => {
  const high = parseHighList(`${shard(1, 'terrain rivers')}${shard(2, 'fog terrain')}`);
  const violations = checkCoverage({ source: ['terrain', 'rivers', 'fog'], high, exceptions: [] });
  assert.ok(violations.some((v) => /scene terrain is listed twice in the high steps/.test(v)), violations.join('\n'));
  assert.equal(violations.length, 1, violations.join('\n'));
});

test('exceptions: comments and blank lines are skipped, the reason is the rest of the line', () => {
  assert.deepEqual(parseExceptions('# comment\n\nfog  slow on llvmpipe  \n'), [
    { scene: 'fog', reason: 'slow on llvmpipe', line: 3 },
  ]);
  assert.deepEqual(parseExceptions('# only comments\n'), []);
});

test('coverage: a scene in SCENES that is neither listed nor excepted is a violation', () => {
  const violations = checkCoverage({ source: ['terrain', 'rivers', 'fog'], high: ['terrain', 'rivers'], exceptions: [] });
  assert.equal(violations.length, 1);
  assert.match(violations[0], /scene fog has no high entry/);
});

test('coverage: a scene added to SCENES without an entry is a violation (mutation of the scene list)', () => {
  const violations = checkCoverage({
    source: ['terrain', 'rivers', 'fog', 'mutant_scene'],
    high: ['terrain', 'rivers', 'fog'],
    exceptions: [],
  });
  assert.deepEqual(violations.map((v) => v.match(/scene (\S+)/)[1]), ['mutant_scene']);
});

test('coverage: a scene removed from the high list is a violation (mutation of the high list)', () => {
  const violations = checkCoverage({ source: ['terrain', 'rivers', 'fog'], high: ['terrain', 'fog'], exceptions: [] });
  assert.deepEqual(violations.map((v) => v.match(/scene (\S+)/)[1]), ['rivers']);
});

test('coverage: an exception with a reason covers a scene missing from the high list', () => {
  const violations = checkCoverage({
    source: ['terrain', 'rivers', 'fog'],
    high: ['terrain', 'rivers'],
    exceptions: parseExceptions('fog measured below the threshold on llvmpipe\n'),
  });
  assert.deepEqual(violations, []);
});

test('coverage: an exception without a reason is a violation (mutation of the exception file)', () => {
  const violations = checkCoverage({
    source: ['terrain', 'rivers', 'fog'],
    high: ['terrain', 'rivers'],
    exceptions: parseExceptions('fog\n'),
  });
  assert.deepEqual(violations, ['high-exceptions.txt line 1: scene fog has no reason']);
});

test('coverage: an exception or a high entry that names an unknown scene is a violation', () => {
  const violations = checkCoverage({
    source: ['terrain', 'rivers'],
    high: ['terrain', 'rivers', 'ghost'],
    exceptions: parseExceptions('phantom some reason\n'),
  });
  assert.ok(violations.some((v) => /high steps list scene ghost/.test(v)), violations.join('\n'));
  assert.ok(violations.some((v) => /names scene phantom/.test(v)), violations.join('\n'));
});

test('coverage: a scene both listed and excepted is a violation; a scene listed twice is a violation', () => {
  const both = checkCoverage({
    source: ['terrain', 'rivers'],
    high: ['terrain', 'rivers'],
    exceptions: parseExceptions('rivers measured elsewhere\n'),
  });
  assert.ok(both.some((v) => /in the high step and in high-exceptions.txt/.test(v)), both.join('\n'));
  const twice = checkCoverage({ source: ['terrain', 'rivers'], high: ['terrain', 'rivers', 'rivers'], exceptions: [] });
  assert.ok(twice.some((v) => /scene rivers is listed twice in the high step/.test(v)), twice.join('\n'));
});

test('cli: the repository as it is passes the guard (exit 0)', () => {
  const result = runGuard([]);
  assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stdout, /every scene of SCENES is in the high step or excepted/);
});

test('cli: a scene added to SCENES without an entry fails the run (exit 1, the scene named)', () => {
  const source = readFileSync(REAL.source, 'utf8');
  assert.equal(source.split('const SCENES: &[&str] = &["", ').length, 2, 'SCENES opening must be unique');
  const mutated = source.replace('const SCENES: &[&str] = &["", ', 'const SCENES: &[&str] = &["", "mutant_scene", ');
  withFiles({ source: mutated }, (paths) => {
    const result = runGuard(['--source', paths.source]);
    assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
    assert.match(result.stderr, /scene mutant_scene has no high entry/);
  });
});

test('cli: a SCENES token outside the class [a-z_-] fails the run with exit 2, the token named (never green)', () => {
  const source = readFileSync(REAL.source, 'utf8');
  const mutated = source.replace('const SCENES: &[&str] = &["", ', 'const SCENES: &[&str] = &["", "Mutant", ');
  assert.notEqual(mutated, source, 'SCENES opening must be found');
  withFiles({ source: mutated }, (paths) => {
    const result = runGuard(['--source', paths.source]);
    assert.equal(result.status, 2, `${result.stdout}\n${result.stderr}`);
    assert.match(result.stderr, /token "Mutant"/);
  });
});

test('cli: a scene removed from the high step fails the run (exit 1, the scene named)', () => {
  const workflow = readFileSync(REAL.workflow, 'utf8');
  const listed = /^(\s*WEB_COMPARE_SCENES: .*) owner_colors(?= |$)/gm;
  assert.equal([...workflow.matchAll(listed)].length, 1, 'owner_colors must be in exactly one list line');
  const mutated = workflow.replace(listed, '$1');
  withFiles({ workflow: mutated }, (paths) => {
    const result = runGuard(['--workflow', paths.workflow]);
    assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
    assert.match(result.stderr, /scene owner_colors has no high entry/);
  });
});

test('cli: an exception without a reason fails the run (exit 1)', () => {
  withFiles({ exceptions: 'fog\n' }, (paths) => {
    const result = runGuard(['--exceptions', paths.exceptions]);
    assert.equal(result.status, 1, `${result.stdout}\n${result.stderr}`);
    assert.match(result.stderr, /scene fog has no reason/);
  });
});

test('cli: a missing or unreadable file is a harness error (exit 2), never green', () => {
  const result = runGuard(['--source', path.join(HERE, 'no-such-file.rs')]);
  assert.equal(result.status, 2, `${result.stdout}\n${result.stderr}`);
  assert.match(result.stderr, /no-such-file\.rs/);
});

test('cli: an unknown option is a harness error (exit 2)', () => {
  const result = runGuard(['--bogus', 'x']);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /unknown option --bogus/);
});

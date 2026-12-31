// Tests for tools/ignorowane-testy.mjs (topic R-CLAUDE-D5-TESTY-IGNOROWANE-3D-20261225).
// Run: node --test tools/ignorowane-testy.test.mjs

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  binaryArgs,
  cargoArgs,
  groupBudget,
  readAttributes,
  readTime,
  readJob,
  filterGroup,
  formatSummary,
  buildGroupKey,
  JOB_IGNOROWANE,
  BUILD_LIMIT_SECONDS,
  MEASUREMENT_LINE_LIMIT,
  LIST_FILE,
  planGroups,
  ENTRY_FIELDS,
  measurementLine,
  proofLines,
  main,
  summaryHeader,
  judgeResult,
  finalSummary,
  compareWithList,
  SETUP_RESERVE_SECONDS,
  testSection,
  checkMatrix,
  checkTimeBudgets,
  checkList,
  testStartLine,
  guard,
  runAll,
  WORKFLOW_FILE,
  pickTestBinary,
  selectTests,
  buildResult,
  findIgnored,
} from './ignorowane-testy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const OK_STDOUT = 'running 1 test\ntest gpu3d::x::tests::perf_a ... ok\n\ntest result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 10 filtered out; finished in 1.00s\n';

// Output of `cargo test --no-run --message-format=json` with one test binary.
function jsonBinaries(...paths) {
  const lines = paths.map((executable) => JSON.stringify({ reason: 'compiler-artifact', profile: { test: true }, executable }));
  lines.push(JSON.stringify({ reason: 'compiler-artifact', profile: { test: false }, executable: null }));
  lines.push(JSON.stringify({ reason: 'build-finished', success: true }));
  return lines.join('\n') + '\n';
}

function entry(over = {}) {
  return {
    id: 'T01',
    crate: 'src-tauri',
    plik: 'src-tauri/src/gpu3d/a.rs',
    funkcja: 'perf_a',
    pelnaNazwa: 'gpu3d::a::tests::perf_a',
    cel: 'lib',
    feature: 'gpu3d',
    profil: 'dev',
    powod: 'measurement',
    dzial: 'D2 OKNO (src-tauri/src/gpu3d)',
    gpu: true,
    zapisuje: 'nie',
    srodowisko: [],
    limitSekund: 900,
    ...over,
  };
}

test('findIgnored: bare and reasoned attributes, fn after tests and comments', () => {
  const src = [
    '//! doc mentions #[ignore] only as text',
    '#[test]',
    '#[ignore = "measurement, run on demand"]',
    'fn perf_a() {',
    '}',
    '',
    '#[test]',
    '#[ignore]',
    '// note',
    '#[allow(dead_code)]',
    'pub fn no_reason() {',
    '}',
    'let s = "#[ignore]";',
  ].join('\n');
  const got = findIgnored(src, 'f.rs');
  assert.deepEqual(got, [
    { file: 'f.rs', line: 3, name: 'perf_a', reason: 'measurement, run on demand', form: 'ignore' },
    { file: 'f.rs', line: 8, name: 'no_reason', reason: null, form: 'ignore' },
  ]);
});

test('findIgnored: an ignore with no fn after it gives name null', () => {
  const got = findIgnored('#[ignore = "x"]\nconst A: u32 = 1;\n', 'f.rs');
  assert.equal(got.length, 1);
  assert.equal(got[0].name, null);
});

test('findIgnored: an attribute sharing a line with other attributes is found (objection 5)', () => {
  const src = ['#[test] #[ignore = "same line"]', 'fn perf_same() {', '}', '#[ignore = "fn on the same line"] fn perf_inline() {}'].join('\n');
  assert.deepEqual(findIgnored(src, 'f.rs'), [
    { file: 'f.rs', line: 1, name: 'perf_same', reason: 'same line', form: 'ignore' },
    { file: 'f.rs', line: 4, name: 'perf_inline', reason: 'fn on the same line', form: 'ignore' },
  ]);
});

test('findIgnored: #[cfg_attr(..., ignore)] is found and marked as an unsupported form (objection 5)', () => {
  const got = findIgnored('#[cfg_attr(feature = "gpu3d", ignore = "x")]\nfn perf_cfg() {}\n', 'f.rs');
  assert.equal(got.length, 1);
  assert.equal(got[0].form, 'cfg_attr');
  assert.equal(got[0].name, 'perf_cfg');
  assert.match(compareWithList(got, [entry({ funkcja: 'perf_cfg', plik: 'f.rs' })]).join('\n'), /cfg_attr.*is not supported/);
});

test('readAttributes: splits leading attributes and keeps the rest of the line', () => {
  assert.deepEqual(readAttributes('#[test] #[ignore = "a]b"] fn f() {}'), { attributes: ['test', 'ignore = "a]b"'], rest: 'fn f() {}' });
  assert.deepEqual(readAttributes('let s = "#[ignore]";'), { attributes: [], rest: 'let s = "#[ignore]";' });
  assert.deepEqual(readAttributes('#[allow(a, b)]'), { attributes: ['allow(a, b)'], rest: '' });
});

test('checkList: valid entry passes; broken fields are named', () => {
  assert.deepEqual(checkList([entry()]), []);
  const errors = checkList([entry({ id: '', powod: '', cel: 'bin', limitSekund: 0, gpu: 'tak', feature: 'x' })]);
  assert.ok(errors.some((p) => p.includes('missing id')));
  assert.ok(errors.some((p) => p.includes('missing field powod')));
  assert.ok(errors.some((p) => p.includes('cel must be')));
  assert.ok(errors.some((p) => p.includes('limitSekund')));
  assert.ok(errors.some((p) => p.includes('field gpu')));
  assert.ok(errors.some((p) => p.includes('feature not in')));
  assert.ok(checkList([]).length > 0);
  assert.ok(checkList([entry(), entry()]).some((p) => p.includes('duplicate id')));
});

test('checkList: the list has no line field (JSON key linia), so its absence is valid (round-5 R2)', () => {
  const withoutLine = { ...entry() };
  delete withoutLine.linia;
  assert.deepEqual(checkList([withoutLine]), []);
});

test('compareWithList: a new #[ignore] outside the list is red (G7 mutation 1)', () => {
  const source = [
    { file: 'src-tauri/src/gpu3d/a.rs', line: 3, name: 'perf_a', reason: 'measurement', form: 'ignore' },
    { file: 'src-tauri/src/gpu3d/a.rs', line: 9, name: 'perf_nowy', reason: 'measurement', form: 'ignore' },
  ];
  const problems = compareWithList(source, [entry()]);
  assert.match(problems.join('\n'), /perf_nowy: #\[ignore\] not in/);
  // The message tells the author where to add the entry and which fields it needs.
  assert.match(problems.join('\n'), /tools\/ignorowane-testy-lista\.json\. Add an entry .*fields: id, crate, plik, funkcja,.*limitSekund, opis/);
  assert.match(problems.join('\n'), /number of #\[ignore\] with a name in the source \(2\) differs from the number of list entries \(1\)/);
});

test('compareWithList: a list entry whose test or attribute is gone is red (G7 mutation 2)', () => {
  const problems = compareWithList([], [entry()]);
  assert.match(problems.join('\n'), /list entry without #\[ignore\]/);
  assert.match(problems.join('\n'), /number of #\[ignore\] with a name in the source \(0\) differs from the number of list entries \(1\)/);
});

test('compareWithList: two #[ignore] fns with one name in one file are red, even when the list line matches the second (round-3 objection 1)', () => {
  // The first is the original at line 3, the second one a copy added above it at line 9
  // (the list has the line of the second). The name alone cannot tell them apart.
  const source = [
    { file: 'src-tauri/src/gpu3d/a.rs', line: 3, name: 'perf_a', reason: 'measurement', form: 'ignore' },
    { file: 'src-tauri/src/gpu3d/a.rs', line: 9, name: 'perf_a', reason: 'measurement', form: 'ignore' },
  ];
  const problems = compareWithList(source, [entry()]);
  assert.match(problems.join('\n'), /perf_a: test name ambiguous in file \(second #\[ignore\] with the same name, first at line 3\)/);
  assert.ok(problems.length >= 1);
});

test('compareWithList: a duplicate name in another file is not a duplicate (keys are file::name)', () => {
  const source = [
    { file: 'src-tauri/src/gpu3d/a.rs', line: 3, name: 'perf_a', reason: 'measurement', form: 'ignore' },
    { file: 'src-tauri/src/gpu3d/b.rs', line: 9, name: 'perf_a', reason: 'measurement', form: 'ignore' },
  ];
  assert.deepEqual(compareWithList(source, [entry(), entry({ id: 'T02', plik: 'src-tauri/src/gpu3d/b.rs' })]), []);
});

test('compareWithList: an ignore without a reason is red', () => {
  const source = [{ file: 'src-tauri/src/gpu3d/a.rs', line: 3, name: 'perf_a', reason: null, form: 'ignore' }];
  const problems = compareWithList(source, [entry()]);
  assert.deepEqual(problems, ['src-tauri/src/gpu3d/a.rs:3: perf_a: missing reason in #[ignore = "..."]']);
});

test('compareWithList: matching source and list gives no problems', () => {
  const source = [{ file: 'src-tauri/src/gpu3d/a.rs', line: 3, name: 'perf_a', reason: 'measurement', form: 'ignore' }];
  assert.deepEqual(compareWithList(source, [entry()]), []);
});

test('compareWithList: a test moved to another line of its file stays green (round-5 R1, R3)', () => {
  // Another team adds lines above the test. The guard must not depend on line numbers.
  const before = 'fn helper() {}\n\n#[ignore = "measurement"]\n#[test]\nfn perf_a() {}\n';
  const after = '// nowe wstawki\nuse std::io;\n\nfn helper() {}\nfn inny() {}\n\n#[ignore = "measurement"]\n#[test]\nfn perf_a() {}\n';
  const foundBefore = findIgnored(before, 'src-tauri/src/gpu3d/a.rs');
  const foundAfter = findIgnored(after, 'src-tauri/src/gpu3d/a.rs');
  assert.notEqual(foundBefore[0].line, foundAfter[0].line);
  assert.deepEqual(compareWithList(foundBefore, [entry()]), []);
  assert.deepEqual(compareWithList(foundAfter, [entry()]), []);
});

test('compareWithList: a new #[ignore] added above a listed test is still red (round-5 R3)', () => {
  const after = '#[ignore = "measurement"]\n#[test]\nfn perf_nowy() {}\n\n#[ignore = "measurement"]\n#[test]\nfn perf_a() {}\n';
  const problems = compareWithList(findIgnored(after, 'src-tauri/src/gpu3d/a.rs'), [entry()]);
  assert.match(problems.join('\n'), /perf_nowy: #\[ignore\] not in/);
});

test('judgeResult: one test ok with the adapter line in stderr is green', () => {
  assert.deepEqual(judgeResult({ code: 0, stdout: OK_STDOUT, stderr: 'e2e: name=llvmpipe\n', limitSekund: 900 }), {
    result: 'OK',
    reason: '',
  });
});

test('judgeResult: an empty filter (running 0 tests) is red (G7 mutation 3)', () => {
  const r = judgeResult({ code: 0, stdout: 'running 0 tests\n\ntest result: ok. 0 passed; 0 failed; 0 ignored\n', limitSekund: 900 });
  assert.equal(r.result, 'FAIL');
  assert.match(r.reason, /zero tests/);
});

test('judgeResult: SKIPPED without an adapter is red, even with exit 0', () => {
  const stderr = 'SKIPPED [gpu3d perf]: request_adapter: no adapter\n';
  const r = judgeResult({ code: 0, stdout: OK_STDOUT, stderr, limitSekund: 900 });
  assert.equal(r.result, 'FAIL');
  assert.match(r.reason, /SKIPPED/);
});

test('judgeResult: exit code 101, timeout and missing result line', () => {
  assert.equal(judgeResult({ code: 101, stdout: OK_STDOUT, limitSekund: 900 }).result, 'FAIL');
  assert.equal(judgeResult({ code: 124, stdout: '', limitSekund: 900 }).result, 'TIMEOUT');
  assert.equal(judgeResult({ code: null, timedOut: true, stdout: '', limitSekund: 60 }).result, 'TIMEOUT');
  const noResult = judgeResult({ code: 0, stdout: 'running 1 test\n', limitSekund: 900 });
  assert.equal(noResult.result, 'FAIL');
});

test('judgeResult: exit 137 after SIGTERM was ignored is a TIMEOUT only when the whole limit ran', () => {
  // timeout --kill-after: SIGKILL after the limit, exit 137, real time >= limit
  const afterLimit = judgeResult({ code: 137, stdout: OK_STDOUT, limitSekund: 900, real: 930.4 });
  assert.equal(afterLimit.result, 'TIMEOUT');
  assert.equal(afterLimit.reason, 'limit 900 s');
  // exit 137 earlier than the limit (e.g. OOM kill): a plain FAIL with the real exit code
  const beforeLimit = judgeResult({ code: 137, stdout: OK_STDOUT, limitSekund: 900, real: 42.1 });
  assert.equal(beforeLimit.result, 'FAIL');
  assert.equal(beforeLimit.reason, 'exit code 137');
  // without a measured time, 137 stays a FAIL (no proof of a timeout)
  assert.equal(judgeResult({ code: 137, stdout: OK_STDOUT, limitSekund: 900 }).result, 'FAIL');
});

test('pickTestBinary: exactly one test artifact gives its path; zero or two is a failed group', () => {
  assert.deepEqual(pickTestBinary(jsonBinaries('/t/civ_fake-1')), { binary: '/t/civ_fake-1' });
  assert.match(pickTestBinary('Compiling x\n').error, /found 0/);
  assert.match(pickTestBinary(jsonBinaries('/t/a', '/t/b')).error, /found 2/);
});

test('runAll: one failing test does not stop the others; each gets a verdict', () => {
  const list = [entry({ id: 'T01', funkcja: 'a', pelnaNazwa: 'a' }), entry({ id: 'T02', funkcja: 'b', pelnaNazwa: 'b' }), entry({ id: 'T03', funkcja: 'c', pelnaNazwa: 'c' })];
  const ran = [];
  const results = runAll(list, {
    build: () => ({ code: 0, stdout: jsonBinaries('/t/bin'), stderr: '' }),
    runTest: (e, binary) => {
      ran.push(`${e.id}@${binary}`);
      if (e.id === 'T01') return { code: 101, stdout: '', stderr: 'panic', real: 1, user: 1 };
      if (e.id === 'T02') throw new Error('spawn broke');
      return { code: 0, stdout: OK_STDOUT, stderr: '', real: 2, user: 2 };
    },
  });
  assert.deepEqual(ran, ['T01@/t/bin', 'T02@/t/bin', 'T03@/t/bin']);
  assert.deepEqual(results.map((r) => r.result), ['FAIL', 'FAIL', 'OK']);
});

test('runAll: a failed build marks every test of its group red, without running them', () => {
  const list = [entry({ id: 'T01', funkcja: 'a', pelnaNazwa: 'a' }), entry({ id: 'T02', funkcja: 'b', pelnaNazwa: 'b' })];
  let ran = 0;
  const results = runAll(list, {
    build: () => ({ code: 1, stdout: '', stderr: 'error[E0432]: unresolved import' }),
    runTest: () => {
      ran += 1;
      return { code: 0, stdout: OK_STDOUT, stderr: '' };
    },
  });
  assert.equal(ran, 0);
  assert.deepEqual(results.map((r) => r.result), ['FAIL', 'FAIL']);
  assert.match(results[0].reason, /build failed/);
});

test('runAll: a build with no test binary is red for its group (no run, no binary guessed)', () => {
  const list = [entry({ id: 'T01', funkcja: 'a', pelnaNazwa: 'a' })];
  let ran = 0;
  const results = runAll(list, {
    build: () => ({ code: 0, stdout: '', stderr: '' }),
    runTest: () => {
      ran += 1;
      return { code: 0, stdout: OK_STDOUT, stderr: '' };
    },
  });
  assert.equal(ran, 0);
  assert.equal(results[0].result, 'FAIL');
});

test('runAll: the hooks run before each test and after each result, in order (objection 2)', () => {
  const list = [entry({ id: 'T01', funkcja: 'a', pelnaNazwa: 'a' }), entry({ id: 'T02', funkcja: 'b', pelnaNazwa: 'b' })];
  const events = [];
  runAll(list, {
    before: (e) => events.push(`before ${e.id}`),
    onResult: (r) => events.push(`result ${r.e.id} ${r.result}`),
    build: () => ({ code: 0, stdout: jsonBinaries('/t/bin'), stderr: '' }),
    runTest: (e) => {
      events.push(`run ${e.id}`);
      return e.id === 'T01' ? { code: 101, stdout: '', stderr: '' } : { code: 0, stdout: OK_STDOUT, stderr: '' };
    },
  });
  assert.deepEqual(events, ['before T01', 'run T01', 'result T01 FAIL', 'before T02', 'run T02', 'result T02 OK']);
});

test('arguments: build with json output, the test binary with one exact test name', () => {
  const lib = entry();
  assert.deepEqual(cargoArgs(lib, { mode: 'build' }), ['cargo', 'test', '--locked', '--features', 'gpu3d', '--lib', '--no-run', '--message-format=json']);
  const pick = entry({ crate: 'rust-port/renderer', cel: 'test:pick_terrain_accel', feature: '', profil: 'release' });
  assert.deepEqual(cargoArgs(pick, { mode: 'build' }), ['cargo', 'test', '--locked', '--release', '--test', 'pick_terrain_accel', '--no-run', '--message-format=json']);
  assert.deepEqual(binaryArgs(lib, '/t/bin'), ['/t/bin', '--ignored', '--exact', 'gpu3d::a::tests::perf_a', '--nocapture', '--test-threads=1']);
  assert.notEqual(buildGroupKey(lib), buildGroupKey(pick));
});

test('selectTests: an unknown or missing --tylko id is an error, never an empty run (objection 1)', () => {
  const list = [entry({ id: 'T01' }), entry({ id: 'T02' })];
  assert.deepEqual(selectTests(list, ['--uruchom']).selected, list);
  assert.deepEqual(selectTests(list, ['--uruchom', '--tylko', 'T02']).selected.map((e) => e.id), ['T02']);
  assert.match(selectTests(list, ['--uruchom', '--tylko', 'T99']).error, /T99: no such id/);
  assert.match(selectTests(list, ['--uruchom', '--tylko']).error, /needs a test id/);
  assert.match(selectTests(list, ['--uruchom', '--tylko', '--root']).error, /needs a test id/);
});

test('main: --uruchom --tylko with an unknown id exits 2 before any build (objection 1)', () => {
  assert.equal(main(['--uruchom', '--tylko', 'T99'], { root: REPO }), 2);
  assert.equal(main(['--uruchom', '--tylko'], { root: REPO }), 2);
});

test('readTime: reads the bash time line', () => {
  assert.deepEqual(readTime('x\nTIME real 12.5 user 30.25 sys 1.0\n'), { real: 12.5, user: 30.25 });
  assert.deepEqual(readTime(''), { real: null, user: null });
});

test('formatSummary: names every red test and keeps measurement lines without thresholds', () => {
  const results = [
    { e: entry({ id: 'T01', funkcja: 'a', pelnaNazwa: 'gpu3d::a::tests::perf_a' }), result: 'OK', reason: '', stdout: 'running 1 test\nmedian 1.5 ms\n', stderr: '', real: 3, user: 9 },
    { e: entry({ id: 'T02', funkcja: 'b', pelnaNazwa: 'gpu3d::b::tests::perf_b' }), result: 'FAIL', reason: 'SKIPPED', stdout: '', stderr: '', real: 1, user: 1 },
  ];
  const md = formatSummary(results);
  assert.match(md, /Result: 1 of 2 green/);
  assert.match(md, /Failing tests \(1\):/);
  assert.match(md, /T02 `gpu3d::b::tests::perf_b`: FAIL, SKIPPED/);
  assert.match(md, /median 1\.5 ms/);
  // The proof lines are shown per test: the green T01 has its own `running 1 test`,
  // the red T02 (no output at all) says that no proof line was found.
  assert.match(md, /^running 1 test$/m);
  assert.match(md, /\(no "running" or "test result" lines in the test output\)/);
});

test('per-test sections: a finished test has its row and measurements before the next test starts (objection 2)', () => {
  const e = entry({ id: 'T05', funkcja: 'window_decor', pelnaNazwa: 'gpu3d::scene::tests::window_decor' });
  const section = testSection({ e, result: 'FAIL', reason: 'exit code 101', stdout: 'pomiar koszt 4 ms\n', stderr: '', real: 12.3, user: 40.5 });
  assert.match(section, /### T05 `gpu3d::scene::tests::window_decor`: FAIL/);
  assert.match(section, /\| FAIL \| 12\.3 \| 40\.5 \| exit code 101 \|/);
  assert.match(section, /pomiar koszt 4 ms/);
  assert.match(testStartLine(e), /^Running now: T05 `gpu3d::scene::tests::window_decor` \(limit 900 s\)/);
  assert.match(summaryHeader(), /^## #\[ignore\] tests/);
  assert.match(finalSummary([{ e, result: 'FAIL', reason: 'x' }]), /Failing tests \(1\):\n- T05/);
});

test('the fields named for a new entry are the fields of every real entry', () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const list = JSON.parse(readFileSync(path.join(root, LIST_FILE), 'utf8')).testy;
  for (const e of list) assert.deepEqual(Object.keys(e).sort(), [...ENTRY_FIELDS].sort(), e.id);
});

test('the real list matches the sources (guard green on the repository)', () => {
  const list = JSON.parse(readFileSync(path.join(REPO, LIST_FILE), 'utf8')).testy;
  assert.deepEqual(checkList(list), []);
  const result = guard(REPO);
  assert.equal(result.code, 0, result.lines.join('\n'));
});

test('buildResult: a build cut off by its time limit is exit 124 with a named reason', () => {
  const timedOut = buildResult({ status: null, signal: 'SIGTERM', error: Object.assign(new Error('spawnSync cargo ETIMEDOUT'), { code: 'ETIMEDOUT' }), stdout: '', stderr: '' }, 3600);
  assert.equal(timedOut.code, 124);
  assert.match(timedOut.stderr, /build time limit of 3600 s exceeded/);
  assert.deepEqual(buildResult({ status: 0, stdout: 'a', stderr: 'b' }), { code: 0, stdout: 'a', stderr: 'b' });
  assert.equal(buildResult({ status: null, signal: 'SIGKILL' }).code, 1);
});

test('formatSummary: lines over the per-test limit are counted in a marker, not dropped silently', () => {
  const long = Array.from({ length: MEASUREMENT_LINE_LIMIT + 5 }, (_, i) => `pomiar ${i}`).join('\n');
  const md = formatSummary([{ e: entry({ id: 'T01', funkcja: 'a', pelnaNazwa: 'gpu3d::a::tests::perf_a' }), result: 'OK', reason: '', stdout: long, stderr: '', real: 1, user: 1 }]);
  assert.match(md, new RegExp(`pomiar ${MEASUREMENT_LINE_LIMIT - 1}\\b`));
  assert.doesNotMatch(md, new RegExp(`pomiar ${MEASUREMENT_LINE_LIMIT}\\b`));
  assert.match(md, /\(cut 5 measurement lines, limit 80 per test\)/);
});

test('measurementLine: keeps a measurement that shares the libtest name prefix, drops status lines (round-2 finding)', () => {
  assert.equal(measurementLine('test tests::perf_fake ... median 1.5 ms'), 'median 1.5 ms');
  assert.equal(measurementLine('ok'), null);
  assert.equal(measurementLine('test gpu3d::x::tests::perf_a ... ok'), null);
  assert.equal(measurementLine('test gpu3d::x::tests::perf_a ... FAILED'), null);
  assert.equal(measurementLine('running 1 test'), null);
  assert.equal(measurementLine('test result: ok. 1 passed; 0 failed; finished in 0.00s'), null);
  assert.equal(measurementLine('   '), null);
  assert.equal(measurementLine('TIME real 1.0 user 2.0 sys 0.1'), null);
  assert.equal(measurementLine('  p95 4.2 ms  '), 'p95 4.2 ms');
});

test('testSection: a measurement printed on the test-name line is in the section (round-2 finding)', () => {
  const e = entry({ id: 'T01', funkcja: 'perf_a', pelnaNazwa: 'gpu3d::a::tests::perf_a' });
  const section = testSection({ e, result: 'OK', reason: '', stdout: 'running 1 test\ntest gpu3d::a::tests::perf_a ... median 1.5 ms\nok\n', stderr: '', real: 1, user: 1 });
  assert.match(section, /median 1\.5 ms/);
  assert.doesNotMatch(section, /^ok$/m);
});

test('checkList: a missing or malformed srodowisko is named (round-3 finding 2)', () => {
  const withoutEnvironment = { ...entry() };
  delete withoutEnvironment.srodowisko;
  assert.ok(checkList([withoutEnvironment]).some((p) => p.includes('field srodowisko')));
  assert.ok(checkList([entry({ srodowisko: 'CIV_GPU3D_E2E_DIR' })]).some((p) => p.includes('field srodowisko')));
  assert.ok(checkList([entry({ srodowisko: [''] })]).some((p) => p.includes('field srodowisko')));
  assert.deepEqual(checkList([entry({ srodowisko: ['REQUIRE_GPU'] })]), []);
});

test('testSection: the two libtest proof lines of a green run are in the section (round-3 finding 3)', () => {
  const e = entry({ id: 'T04', funkcja: 'map_ui_cost_168x120', pelnaNazwa: 'gpu3d::map_ui_tests::map_ui_cost_168x120' });
  const section = testSection({ e, result: 'OK', reason: '', stdout: OK_STDOUT, stderr: '', real: 1, user: 1 });
  assert.match(section, /^running 1 test$/m);
  assert.match(section, /^test result: ok\. 1 passed; 0 failed;/m);
  assert.deepEqual(proofLines(OK_STDOUT), ['running 1 test', 'test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 10 filtered out; finished in 1.00s']);
});

test('testSection: a run with no test (running 0 tests) or no proof lines shows that, not a green proof (round-3 finding 3)', () => {
  const e = entry({ id: 'T01', funkcja: 'a', pelnaNazwa: 'a' });
  const zero = testSection({ e, result: 'FAIL', reason: 'zero tests ran (bad filter)', stdout: 'running 0 tests\n\ntest result: ok. 0 passed; 0 failed;\n', stderr: '', real: 1, user: 1 });
  assert.match(zero, /^running 0 tests$/m);
  assert.doesNotMatch(zero, /^running 1 test$/m);
  const empty = testSection({ e, result: 'FAIL', reason: 'SKIPPED', stdout: 'SKIPPED [x]: no adapter\n', stderr: '', real: 1, user: 1 });
  assert.match(empty, /\(no "running" or "test result" lines in the test output\)/);
});

test('runAll: the "running now" hook runs after the build and only before a test that runs (round-3 finding 4)', () => {
  const list = [entry({ id: 'T01', funkcja: 'a', pelnaNazwa: 'a' }), entry({ id: 'T02', funkcja: 'b', pelnaNazwa: 'b', crate: 'rust-port/renderer', cel: 'test:x', feature: '', profil: 'release' })];
  const events = [];
  runAll(list, {
    before: (e) => events.push(`before ${e.id}`),
    onResult: (r) => events.push(`result ${r.e.id} ${r.result}`),
    build: (e) => {
      events.push(`build ${e.id}`);
      return e.id === 'T01' ? { code: 0, stdout: jsonBinaries('/t/bin'), stderr: '' } : { code: 1, stdout: '', stderr: 'error' };
    },
    runTest: (e) => {
      events.push(`run ${e.id}`);
      return { code: 0, stdout: OK_STDOUT, stderr: '' };
    },
  });
  assert.deepEqual(events, ['build T01', 'before T01', 'run T01', 'result T01 OK', 'build T02', 'result T02 FAIL']);
});

function realList() {
  return JSON.parse(readFileSync(path.join(REPO, LIST_FILE), 'utf8')).testy;
}

test('planGroups: every entry of the real list is in exactly one build group', () => {
  const list = realList();
  const groups = planGroups(list);
  assert.equal(new Set(groups).size, groups.length, 'group keys are unique');
  const sizes = groups.map((k) => list.filter((e) => buildGroupKey(e) === k).length);
  assert.equal(sizes.reduce((a, b) => a + b, 0), list.length);
  assert.equal(groups.length, 5);
});

test('groupBudget: the largest group is 9 tests x 900 s and 13 tests x 300 s plus one 3600 s build', () => {
  const list = realList();
  assert.equal(groupBudget(list, 'src-tauri|gpu3d|lib|dev'), 9 * 900 + 13 * 300 + BUILD_LIMIT_SECONDS);
  assert.equal(groupBudget(list, 'rust-port/renderer|-|test:pick_terrain_accel|release'), 900 + BUILD_LIMIT_SECONDS);
});

test('readJob: reads timeout-minutes of the manual job; a missing job or timeout is named', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_FILE), 'utf8');
  const job = readJob(yml, JOB_IGNOROWANE);
  assert.equal(job.limitMinutes, 360);
  assert.ok(job.block.includes('--uruchom --grupa'));
  assert.ok(readJob('jobs:\n  inny:\n    timeout-minutes: 5\n', JOB_IGNOROWANE).error);
  assert.ok(readJob('jobs:\n  ignorowane:\n    runs-on: x\n', JOB_IGNOROWANE).error);
});

test('checkTimeBudgets: the real workflow fits every group in its timeout', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_FILE), 'utf8');
  assert.deepEqual(checkTimeBudgets(realList(), yml), []);
});

test('checkTimeBudgets: a timeout too short for the largest group is red and names it (mutation)', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_FILE), 'utf8').replace('    timeout-minutes: 360\n', '    timeout-minutes: 240\n');
  const problems = checkTimeBudgets(realList(), yml);
  assert.equal(problems.length, 1, problems.join('\n'));
  assert.match(problems[0], /src-tauri\|gpu3d\|lib\|dev/);
  assert.match(problems[0], new RegExp(`${9 * 900 + 13 * 300 + BUILD_LIMIT_SECONDS + SETUP_RESERVE_SECONDS}`));
});

test('checkTimeBudgets: a run step that does not select one group is red (mutation)', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_FILE), 'utf8').replace('--uruchom --grupa "$GRUPA"', '--uruchom');
  const problems = checkTimeBudgets(realList(), yml);
  assert.ok(problems.some((p) => p.includes('--uruchom --grupa')), problems.join('\n'));
});

test('filterGroup: a known key selects its entries; an unknown or missing key is an error', () => {
  const list = realList();
  const choice = filterGroup(list, ['--uruchom', '--grupa', 'rust-port/renderer|gpu|test:view_frame_objects|dev']);
  assert.deepEqual(choice.selected.map((e) => e.id), ['T14']);
  assert.ok(filterGroup(list, ['--uruchom', '--grupa', 'nie-ma']).error);
  assert.ok(filterGroup(list, ['--uruchom', '--grupa']).error);
  assert.ok(filterGroup(list, ['--uruchom', '--grupa', '--tylko']).error);
  assert.equal(filterGroup(list, ['--uruchom']).selected.length, list.length);
});

test('checkMatrix: the real workflow names each build group exactly once', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_FILE), 'utf8');
  assert.deepEqual(checkMatrix(realList(), yml), []);
});

test('checkMatrix: a group missing from the matrix is red and named (mutation)', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_FILE), 'utf8').replace(', "rust-port/renderer|gpu|test:view_frame_objects|dev"', '');
  const problems = checkMatrix(realList(), yml);
  assert.equal(problems.length, 1, problems.join('\n'));
  assert.match(problems[0], /group rust-port\/renderer\|gpu\|test:view_frame_objects\|dev/);
});

test('checkMatrix: a group named twice in the matrix is red (mutation)', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_FILE), 'utf8').replace('"src-tauri|gpu3d|lib|release"', '"src-tauri|gpu3d|lib|release", "src-tauri|gpu3d|lib|release"');
  const problems = checkMatrix(realList(), yml);
  assert.ok(problems.some((p) => /src-tauri\|gpu3d\|lib\|release.*2 times/.test(p) || /named 2 times/.test(p)), problems.join('\n'));
});

test('checkMatrix: a matrix that is not a static list is red', () => {
  const yml = readFileSync(path.join(REPO, WORKFLOW_FILE), 'utf8').replace(/grupa:\s*\[[^\]]*\]/, 'grupa: ${{ fromJSON(needs.x.outputs.grupy) }}');
  assert.ok(checkMatrix(realList(), yml).length === 1);
});

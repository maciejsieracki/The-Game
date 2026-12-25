// Tests for tools/gpu3d-czasy.mjs. Run: node --test tools/gpu3d-czasy.test.mjs
// No network and no cargo. The samples in tools/gpu3d-czasy-probki/ are excerpts of
// real CI logs of the job "gpu3d tests on lavapipe" (tauri-gpu3d.yml), with the GitHub
// time stamps kept. Excerpts are contiguous, so every interval has its real predecessor.
//   ok-adapter-ignored.txt  job 159706850953 (run 51666097318), lines 2466-2630: running line,
//                           e2e test with adapter output, one ignored test, cut mid-run.
//   wolny-wycinek.txt       same job, lines 2820-2834 with a "running" line copied from the
//                           time of line 2819 (the header was cut out): the 157 s test.
//   failed.txt              job 159778316444 (run 51687730447), lines 2466-2600: three FAILED tests.
//   urwany.txt              job 159878486791 (run 51718245872), cancelled: no "test result:" line.
//   no-tests.txt         job 159706850953, lines 2440-2466: build only, no test run.
// The samples have the .txt extension because .gitignore ignores *.log.
// Messages in this file are ASCII on purpose (code-language lint).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analizuj, czytajCzasy, czytajLogGitHub, raport, DEFAULT_PROG_S } from './gpu3d-czasy.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.join(HERE, 'gpu3d-czasy.mjs');
const PROBKI = path.join(HERE, 'gpu3d-czasy-probki');
const WORKFLOW = path.join(HERE, '..', '.github', 'workflows', 'tauri-gpu3d.yml');

const readSample = (name) => fs.readFileSync(path.join(PROBKI, `${name}.txt`), 'utf8');
const loadSample = (name) => analizuj(czytajLogGitHub(readSample(name)));
const withoutStamps = (text) => text.replace(/^\S+ /gm, '');
const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gpu3d-czasy-'));
const rec = (ms, text) => ({ ms, text });
const byShortName = (tests) => Object.fromEntries(tests.map((t) => [t.name.split('::').pop(), t]));

test('intervals: a test lasts from the previous end line to its own end line', () => {
  const an = analizuj([
    rec(0, 'running 3 tests'),
    rec(1000, 'test a::one ... ok'),
    rec(4000, 'test a::two ... ok'),
    rec(4500, 'test a::three ... ignored, slow'),
  ]);
  assert.deepEqual(
    an.sections[0].tests.map((t) => [t.name, t.status, t.durMs]),
    [
      ['a::one', 'ok', 1000],
      ['a::two', 'ok', 3000],
      ['a::three', 'ignored', 500],
    ],
  );
});

test('a name line with output is closed by the bare result line', () => {
  const an = analizuj([
    rec(0, 'running 2 tests'),
    rec(2000, 'test b::slow ... e2e: name="adapter"'),
    rec(9000, 'ok'),
    rec(9100, 'test b::next ... ok'),
  ]);
  assert.deepEqual(
    an.sections[0].tests.map((t) => [t.name, t.status, t.durMs]),
    [
      ['b::slow', 'ok', 9000],
      ['b::next', 'ok', 100],
    ],
  );
});

test('the e2e test with adapter output in the real log lasts about 33.7 s', () => {
  const an = loadSample('ok-adapter-ignored');
  const e2e = an.sections[0].tests.find((t) => t.name.endsWith('e2e_tests::new_game_move_end_turn_frames'));
  assert.ok(e2e, 'e2e test found');
  assert.equal(e2e.status, 'ok');
  assert.ok(Math.abs(e2e.durMs / 1000 - 33.67) < 0.05, `got ${e2e.durMs}`);
});

test('ignored tests are counted and are not in the timed list', () => {
  const an = loadSample('ok-adapter-ignored');
  const tests = an.sections[0].tests;
  assert.equal(tests.filter((t) => t.status === 'ignored').length, 1);
  assert.equal(tests.filter((t) => t.status === 'FAILED').length, 0);
});

test('regression: the 157 s interval belongs to window_frames_reach_the_screen (not to the test before it)', () => {
  // A time stamp is the end of its test. Reading it as the start of the test it names moves
  // every duration one test forward; this assertion fails for that mutation.
  const an = loadSample('wolny-wycinek');
  const t = byShortName(an.sections[0].tests);
  assert.ok(Math.abs(t.window_frames_reach_the_screen_without_leaving_the_gpu.durMs / 1000 - 156.92) < 0.05);
  assert.ok(Math.abs(t.window_frames_do_not_accumulate_gpu_resources.durMs / 1000 - 6.83) < 0.05);
});

test('FAILED tests in the real log are marked FAILED and timed', () => {
  const an = loadSample('failed');
  const failed = an.sections[0].tests.filter((t) => t.status === 'FAILED');
  assert.equal(failed.length, 3);
  for (const t of failed) assert.ok(t.durMs >= 0 && t.durMs < 5000, t.name);
});

test('an interrupted run (cancelled job) is marked, with a lower bound for the running test', () => {
  const an = loadSample('urwany');
  const sec = an.sections[0];
  assert.equal(sec.interrupted, true);
  assert.equal(sec.result, null);
  assert.equal(sec.pending, null);
  const md = raport(an, { progS: DEFAULT_PROG_S }).md;
  assert.ok(md.includes('(unnamed: no result after the last finished test)'), md);
  assert.ok(md.includes('| interrupted |'), md);
  assert.ok(md.includes('Interrupted: 1 run(s)'), md);
  assert.ok(md.includes('no "test result:" line in the log'), md);
});

test('an excerpt cut inside a test keeps that test name as interrupted', () => {
  const an = loadSample('ok-adapter-ignored');
  assert.equal(an.sections[0].interrupted, true);
  assert.equal(an.sections[0].pending.name, 'gpu3d::resize_leak_tests::battle_window_changes_free_gpu_resources');
});

test('build time comes from the cargo Finished line; no test run gives no test table', () => {
  const an = loadSample('no-tests');
  assert.equal(an.hasTests, false);
  assert.equal(an.compileS, 373);
  const md = raport(an, {}).md;
  assert.ok(md.includes('No test output'), md);
  assert.ok(md.includes('Build (cargo "Finished"): 373 s.'), md);
});

test('missing or empty data is reported in words', () => {
  const r = raport(analizuj([]), {});
  assert.ok(r.md.includes('No timing data'), r.md);
  assert.deepEqual(r.warnings, []);
});

test('libtest reconciliation: sum of test times equals "finished in" (synthetic, exact)', () => {
  const an = analizuj([
    rec(0, 'running 2 tests'),
    rec(1000, 'test a::one ... ok'),
    rec(2500, 'test a::two ... ok'),
    rec(2500, 'test result: ok. 2 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 2.5s'),
  ]);
  assert.ok(raport(an, {}).md.includes('difference 0.0 s'));
});

test('libtest reconciliation: a disagreement is printed with its sign', () => {
  const an = analizuj([
    rec(0, 'running 1 tests'),
    rec(1000, 'test a::one ... ok'),
    rec(1000, 'test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 1.5s'),
  ]);
  assert.ok(raport(an, {}).md.includes('difference -0.5 s'));
});

test('threshold: one warning per test over the threshold, none for the others', () => {
  const an = analizuj([
    rec(0, 'running 3 tests'),
    rec(31000, 'test gpu3d::x::slow ... ok'),
    rec(40000, 'test gpu3d::x::mid ... ok'),
    rec(41000, 'test gpu3d::x::fast ... ok'),
  ]);
  const { warnings } = raport(an, { progS: 30 });
  assert.equal(warnings.length, 1, warnings.join('\n'));
  assert.ok(warnings[0].startsWith('::warning title=gpu3d test over threshold::gpu3d::x::slow took 31.0 s'));
});

test('threshold: an interrupted test over the threshold is warned with a lower bound ">="', () => {
  const an = analizuj([
    rec(0, 'running 2 tests'),
    rec(1000, 'test gpu3d::x::fast ... ok'),
    rec(2000, 'test gpu3d::x::cut ... '),
    rec(40000, 'stderr: adapter line'),
  ]);
  const { warnings } = raport(an, { progS: 30 });
  assert.equal(warnings.length, 1, warnings.join('\n'));
  assert.ok(warnings[0].includes('gpu3d::x::cut took >= '), warnings[0]);
});

test('job time budget: warning only below 10 minutes left', () => {
  const an = analizuj([rec(0, 'running 1 tests'), rec(1000, 'test t ... ok')]);
  const budget = (w) => w.startsWith('::warning title=gpu3d job time budget::');
  assert.ok(raport(an, { startS: 1000, nowS: 2500, limitMin: 30 }).warnings.some(budget), 'under 10 min');
  assert.ok(!raport(an, { startS: 1000, nowS: 1600, limitMin: 30 }).warnings.some(budget), '20 min left');
  const unknown = raport(an, {});
  assert.ok(unknown.md.includes('job start unknown'), unknown.md);
  assert.ok(!unknown.warnings.some(budget));
  // The workflow passes "" when the job-clock step did not run: Number("") is 0, not a start.
  const empty = raport(an, { startS: Number(''), nowS: 2500, limitMin: 30 });
  assert.ok(empty.md.includes('job start unknown'), empty.md);
  assert.ok(!empty.warnings.some(budget));
});

test('stream mode copies every line unchanged and stamps one record per line', () => {
  const dir = tmpDir();
  const out = path.join(dir, 'czasy.tsv');
  const input = withoutStamps(readSample('ok-adapter-ignored'));
  const r = spawnSync(process.execPath, [SCRIPT, 'zmierz', '--czasy', out], { input, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, input);
  const recs = czytajCzasy(fs.readFileSync(out, 'utf8'));
  assert.equal(recs.length, input.split('\n').length - 1);
  assert.ok(recs.every((x) => Number.isFinite(x.ms)));
  // The stamped text is the line without colour codes; stdout keeps the raw line.
  assert.equal(recs[0].text, input.split('\n')[0].replace(/\x1b\[[0-9;]*m/g, ''));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('stream mode never breaks the pipeline: unwritable timing file, exit 0, text still copied', () => {
  const dir = tmpDir();
  const bad = path.join(dir, 'missing', 'czasy.tsv');
  const r = spawnSync(process.execPath, [SCRIPT, 'zmierz', '--czasy', bad], { input: 'a\nb\n', encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, 'a\nb\n');
  assert.ok(r.stderr.includes('timing disabled'), r.stderr);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('stream mode adds the newline that a final unterminated line lacks', () => {
  const r = spawnSync(process.execPath, [SCRIPT, 'zmierz'], { input: 'x\ny', encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.equal(r.stdout, 'x\ny\n');
});

test('replay: stream then summary finds the failed tests of a real log', () => {
  const dir = tmpDir();
  const czasy = path.join(dir, 'czasy.tsv');
  const md = path.join(dir, 'summary.md');
  const input = withoutStamps(readSample('failed'));
  const s1 = spawnSync(process.execPath, [SCRIPT, 'zmierz', '--czasy', czasy], { input, encoding: 'utf8' });
  assert.equal(s1.status, 0);
  const s2 = spawnSync(process.execPath, [SCRIPT, 'podsumuj', '--czasy', czasy, '--md', md], { encoding: 'utf8' });
  assert.equal(s2.status, 0, s2.stderr);
  assert.equal((s2.stdout.match(/\| FAILED \|/g) || []).length, 3, s2.stdout);
  assert.ok(fs.readFileSync(md, 'utf8').includes('### gpu3d tests: timing'));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('summary on a missing file exits 0 and says there is no data', () => {
  const dir = tmpDir();
  const r = spawnSync(process.execPath, [SCRIPT, 'podsumuj', '--czasy', path.join(dir, 'missing.tsv')], { encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.ok(r.stdout.includes('No timing data'), r.stdout);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('unknown arguments: summary exits 2 with a message', () => {
  const r = spawnSync(process.execPath, [SCRIPT, 'podsumuj', '--zle'], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.ok(r.stderr.includes('unknown arguments'), r.stderr);
});

test('workflow: the test step pipes through the stream mode with pipefail; the guard is kept; the summary runs always', () => {
  const yml = fs.readFileSync(WORKFLOW, 'utf8');
  assert.ok(yml.includes('set -eo pipefail'));
  assert.ok(yml.includes('tools/gpu3d-czasy.mjs" zmierz --czasy'), 'stream step');
  assert.ok(yml.includes('node "$SCRIPT" podsumuj --czasy "$TIMES"'), 'summary step');
  assert.ok(yml.includes('SCRIPT="$GITHUB_WORKSPACE/tools/gpu3d-czasy.mjs"'), 'summary script path');
  assert.equal(yml.split('working-directory: ${{ github.workspace }}').length - 1, 2, 'clock and summary steps');
  assert.ok(yml.includes("grep -qE 'SKIPPED.*no GPU adapter'"), 'SKIPPED guard kept');
  assert.ok(yml.includes('gpu3d-tests.log'), 'log path kept');
  assert.ok(yml.includes('timeout-minutes: 30'), 'limit used by the time budget');
});

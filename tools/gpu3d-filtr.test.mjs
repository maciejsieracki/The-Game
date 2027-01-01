// Tests of the local gpu3d gate (tools/gpu3d-filtr.mjs): selection rule, cargo arguments, cargo
// target and time limit, result classification (green, red, not checked) and the link to the gate map.
// Run: node --test tools/gpu3d-filtr.test.mjs
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadMap, MAP_PATH } from './bramki-przed-push.mjs';
import {
  aggregateRuns,
  CARGO_TIMEOUT_MS,
  cargoArgs,
  cargoEnv,
  cargoFilters,
  chooseCargoTarget,
  classifyRun,
  closure,
  describeRunError,
  parseArgs,
  readModuleTexts,
  readOtherTexts,
  reasonForFile,
  selectTests,
  SHARED_MODULES,
  UsageError,
} from './gpu3d-filtr.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const G = 'src-tauri/src/gpu3d';

// Three gpu3d modules: "a" is named by "b", "b" by "c"; "d" is named by nobody.
const TEXTS = new Map([
  ['a', 'pub fn a() {}'],
  ['b', 'use super::a::a; fn b() { a(); }'],
  ['c', 'use super::b; fn c() { b::b(); }'],
  ['d', 'fn d() {}'],
]);

test('file rule: a change of a gpu3d module, of test data or outside gpu3d is classified', () => {
  assert.equal(reasonForFile(`${G}/map_click.rs`), 'module:map_click');
  assert.equal(reasonForFile(`${G}/testdata/map-keys.json`), 'all');
  assert.equal(reasonForFile(`${G}/testdata/gen-map-drag.cjs`), 'all');
  assert.equal(reasonForFile(`${G}/README.md`), 'all');
  assert.equal(reasonForFile(`${G}/sub/x.rs`), 'all');
  assert.equal(reasonForFile('src-tauri/Cargo.toml'), 'all');
  assert.equal(reasonForFile('src-tauri/src/lib.rs'), 'all');
  assert.equal(reasonForFile('src-tauri/frontend-v2/public/map3d/input.js'), 'all');
  assert.equal(reasonForFile('rust-port/client/src/bridge.rs'), 'all');
  assert.equal(reasonForFile('locales/pl.json'), 'all');
  assert.equal(reasonForFile('.github/workflows/tauri-gpu3d.yml'), 'all');
  assert.equal(reasonForFile('tools/gpu3d-czasy.mjs'), 'all');
  assert.equal(reasonForFile('gra/src/x.ts'), 'none');
  assert.equal(reasonForFile('tools/gpu3d-filtr.mjs'), 'none');
  assert.equal(reasonForFile('docs/x.md'), 'none');
});

test('selection: a module that another gpu3d module names selects the whole set', () => {
  for (const m of ['a', 'b']) {
    const selection = selectTests([`${G}/${m}.rs`], TEXTS);
    assert.equal(selection.mode, 'all', m);
    assert.deepEqual(cargoFilters(selection), [], m);
  }
});

test('selection: a module nothing names selects only its own filter', () => {
  const selection = selectTests([`${G}/d.rs`], TEXTS);
  assert.equal(selection.mode, 'selected');
  assert.deepEqual(selection.modules, ['d']);
  assert.deepEqual(cargoFilters(selection), ['gpu3d::d::']);
});

test('selection: a module named by another src-tauri source (outside gpu3d) selects the whole set', () => {
  const other = new Map([['save_slots_tests.rs', 'use crate::gpu3d::d::Call;']]);
  assert.equal(selectTests([`${G}/d.rs`], TEXTS, other).mode, 'all');
  assert.equal(selectTests([`${G}/d.rs`], TEXTS, new Map([['x.rs', 'fn x() {}']])).mode, 'selected');
});

test('selection: a shared module (mod, scene, runtime, ...) selects the whole set', () => {
  for (const m of SHARED_MODULES) {
    const selection = selectTests([`${G}/${m}.rs`], TEXTS);
    assert.equal(selection.mode, 'all', m);
    assert.deepEqual(cargoFilters(selection), [], m);
  }
});

test('selection: any file outside the gpu3d modules that the test binary uses selects the whole set', () => {
  assert.equal(selectTests(['src-tauri/src/lib.rs'], TEXTS).mode, 'all');
  assert.equal(selectTests([`${G}/testdata/arrival.json`], TEXTS).mode, 'all');
});

test('selection: a change of files the gate does not depend on selects nothing', () => {
  const selection = selectTests(['docs/x.md', 'gra/src/x.ts', 'tools/gpu3d-filtr.mjs'], TEXTS);
  assert.equal(selection.mode, 'none');
  assert.deepEqual(cargoFilters(selection), []);
});

test('selection: the whole set wins over single modules and the reasons list every file', () => {
  const selection = selectTests([`${G}/d.rs`, 'src-tauri/Cargo.toml'], TEXTS);
  assert.equal(selection.mode, 'all');
  assert.equal(selection.reasons.length, 2);
});

test('closure: the module itself and its transitive dependents, sorted, no duplicates', () => {
  assert.deepEqual(closure('a', TEXTS), ['a', 'b', 'c']);
  assert.deepEqual(closure('b', TEXTS), ['b', 'c']);
  assert.deepEqual(closure('c', TEXTS), ['c']);
});

test('cargo arguments: one filter per module before the separator, serial test threads', () => {
  assert.deepEqual(cargoArgs(['gpu3d::a::', 'gpu3d::b::']), [
    'test', '--locked', '--features', 'gpu3d', 'gpu3d::a::', 'gpu3d::b::', '--', '--test-threads=1',
  ]);
  assert.deepEqual(cargoArgs([]), ['test', '--locked', '--features', 'gpu3d', '--', '--test-threads=1']);
});

test('environment: REQUIRE_GPU=1 and the CI build settings, the target dir is the given one', () => {
  const env = cargoEnv('/x/target', { PATH: '/bin' });
  assert.equal(env.REQUIRE_GPU, '1');
  assert.equal(env.CARGO_TARGET_DIR, '/x/target');
  assert.equal(env.CARGO_INCREMENTAL, '0');
  assert.equal(env.CARGO_PROFILE_TEST_DEBUG, '0');
  assert.equal(env.CARGO_PROFILE_TEST_OPT_LEVEL, '1');
  assert.equal(env.CARGO_BUILD_JOBS, '2');
  assert.equal(env.PATH, '/bin');
  assert.equal(env.WGPU_BACKEND, 'vulkan');
  assert.equal(cargoEnv('/x', { WGPU_BACKEND: 'gl' }).WGPU_BACKEND, 'gl');
});

test('cargo target: --cel-cargo wins, then the caller CARGO_TARGET_DIR (not owned), then a temporary dir (owned)', () => {
  const noTemp = () => {
    throw new Error('no temporary directory when a target is given');
  };
  assert.deepEqual(chooseCargoTarget({ option: '/opt/t', env: '/w/.target', makeTemp: noTemp }), { dir: '/opt/t', own: false });
  assert.deepEqual(chooseCargoTarget({ option: null, env: '/w/.target', makeTemp: noTemp }), { dir: '/w/.target', own: false });
  assert.deepEqual(chooseCargoTarget({ option: null, env: '', makeTemp: () => '/tmp/x' }), { dir: '/tmp/x', own: true });
  assert.deepEqual(chooseCargoTarget({ option: null, env: undefined, makeTemp: () => '/tmp/y' }), { dir: '/tmp/y', own: true });
});

test('time limit: a run cut by the limit is described as such, with the CI limit of 30 minutes', () => {
  assert.equal(CARGO_TIMEOUT_MS, 30 * 60 * 1000);
  assert.match(describeRunError({ code: 'ETIMEDOUT' }), /30 min limit/);
  assert.match(describeRunError({ code: 'ENOENT' }), /could not be started \(ENOENT\)/);
});

test('time limit: spawnSync reports a run cut by its timeout as ETIMEDOUT (the gate maps it to not checked)', () => {
  const run = spawnSync(process.execPath, ['-e', 'setTimeout(() => {}, 10000)'], { timeout: 200 });
  assert.equal(run.error?.code, 'ETIMEDOUT');
});

test('classification: green needs passed tests, no SKIPPED, and the adapter name for the e2e test', () => {
  const selection = { mode: 'selected', modules: ['camera'], reasons: [] };
  const out = 'running 3 tests\ntest result: ok. 3 passed; 0 failed; 0 ignored\n';
  assert.equal(classifyRun({ code: 0, output: out, selection }).status, 'green');
  const all = { mode: 'all', modules: [], reasons: [] };
  assert.equal(classifyRun({ code: 0, output: out, selection: all }).status, 'not-checked');
  assert.equal(classifyRun({ code: 0, output: `${out}e2e: name=llvmpipe\n`, selection: all }).status, 'green');
});

test('classification: a SKIPPED line or a missing adapter is not checked (3), never green', () => {
  const selection = { mode: 'selected', modules: ['camera'], reasons: [] };
  const skip = 'SKIPPED [gpu3d scene render]: no GPU adapter (none)\ntest result: ok. 2 passed; 0 failed\n';
  const r1 = classifyRun({ code: 0, output: skip, selection });
  assert.equal(r1.code, 3);
  assert.equal(r1.status, 'not-checked');
  const r2 = classifyRun({ code: 101, output: 'panicked: GPU adapter required: no adapter', selection });
  assert.equal(r2.code, 3);
});

test('classification: zero tests run, or no test result line, is not checked (3)', () => {
  const selection = { mode: 'selected', modules: ['camera'], reasons: [] };
  assert.equal(classifyRun({ code: 0, output: 'running 0 tests\ntest result: ok. 0 passed; 0 failed\n', selection }).code, 3);
  assert.equal(classifyRun({ code: 0, output: 'running 0 tests\n', selection }).code, 3);
  assert.equal(classifyRun({ code: 0, output: 'Doc-tests\ntest result: ok. 0 passed; 0 failed\n', selection }).code, 3);
});

test('classification: a failing test or a failed build is red (1)', () => {
  const selection = { mode: 'selected', modules: ['camera'], reasons: [] };
  assert.equal(classifyRun({ code: 101, output: 'test result: FAILED. 0 passed; 1 failed\n', selection }).code, 1);
  assert.equal(classifyRun({ code: 101, output: 'error[E0432]: unresolved import\n', selection }).status, 'red');
});

test('classification: a filter run that includes the e2e test needs its adapter line too', () => {
  const selection = { mode: 'selected', modules: ['e2e_tests'], reasons: [] };
  const out = 'test result: ok. 1 passed; 0 failed\n';
  assert.equal(classifyRun({ code: 0, output: out, selection }).code, 3);
  assert.equal(classifyRun({ code: 0, output: `${out}e2e: name=x\n`, selection }).code, 0);
});

test('aggregation: a red run makes the gate red, else a not-checked run, else green with all runs', () => {
  const green = { status: 'green', code: 0, reason: 'tests run: 3' };
  const red = { status: 'red', code: 1, reason: 'cargo test exited with code 101' };
  const notChecked = { status: 'not-checked', code: 3, reason: 'no adapter' };
  assert.equal(aggregateRuns([green, red, notChecked]).code, 1);
  assert.equal(aggregateRuns([green, notChecked]).code, 3);
  assert.equal(aggregateRuns([green, green]).code, 0);
  assert.equal(aggregateRuns([green, green]).status, 'green');
  assert.equal(aggregateRuns([]).code, 3);
});

test('arguments: --baza is required, unknown options and missing values are usage errors', () => {
  assert.throws(() => parseArgs([]), UsageError);
  assert.throws(() => parseArgs(['--baza']), UsageError);
  assert.throws(() => parseArgs(['--baza', 'abc', '--nope']), UsageError);
  assert.equal(parseArgs(['--baza', 'abc', '--plan']).plan, true);
});

test('real repository: the test-only modules get their own filter, a module with users selects the whole set', () => {
  const texts = readModuleTexts(REPO_ROOT);
  const other = readOtherTexts(REPO_ROOT);
  assert.ok(texts.has('scene'));
  assert.ok(!texts.has('testdata'));
  assert.ok(other.has('save_slots_tests.rs'));
  const e2e = selectTests([`${G}/e2e_tests.rs`], texts, other);
  assert.equal(e2e.mode, 'selected');
  assert.deepEqual(cargoFilters(e2e), ['gpu3d::e2e_tests::']);
  assert.equal(selectTests([`${G}/map_click.rs`], texts, other).mode, 'all');
  assert.equal(selectTests([`${G}/panel_window.rs`], texts, other).mode, 'all');
});

test('gate map: the local gpu3d gate runs only with --pelne and classifies not checked as 3', () => {
  const map = loadMap(MAP_PATH);
  const gate = map.bramki['gpu3d-lokalnie'];
  assert.ok(gate, 'gate gpu3d-lokalnie is in the map');
  assert.equal(gate.szybka, false);
  assert.equal(gate.kodNieSprawdzono, 3);
  assert.deepEqual(gate.polecenia, [['node', 'tools/gpu3d-filtr.mjs', '--baza', '{BAZA}']]);
  const quick = map.bramki['gpu3d-filtr-testy'];
  assert.equal(quick.szybka, true);
  assert.deepEqual(quick.polecenia, [['node', '--test', 'tools/gpu3d-filtr.test.mjs']]);
});

// Control for the cleanup in main(): the run makes its own temporary cargo target (no --cel-cargo,
// no CARGO_TARGET_DIR) and must remove it on the way out, while a foreign directory in the same
// temporary root survives. A fake cargo on PATH answers at once, so no build runs.
const GPU3D_TOOL = path.join(REPO_ROOT, 'tools', 'gpu3d-filtr.mjs');

// The last commit that changed a gpu3d Rust file, and its parent: the diff base.
function baseBeforeLastGpu3dChange() {
  const last = spawnSync('git', ['log', '-n1', '--format=%H', '--', `${G}/*.rs`], { cwd: REPO_ROOT, encoding: 'utf8' });
  const sha = last.stdout.trim();
  if (last.status !== 0 || sha === '') return null;
  const parent = spawnSync('git', ['rev-parse', '--verify', '--quiet', `${sha}^`], { cwd: REPO_ROOT, encoding: 'utf8' });
  return parent.status === 0 ? parent.stdout.trim() : null;
}

test('main: the temporary cargo target of the run is removed at the end, a foreign directory survives', (t) => {
  if (process.platform === 'win32') {
    return t.skip('the fake cargo is a sh script');
  }
  const base = baseBeforeLastGpu3dChange();
  if (base === null) {
    return t.skip('no commit before the last gpu3d Rust change in this checkout');
  }
  const sandbox = mkdtempSync(path.join(os.tmpdir(), 'gpu3d-filtr-sandbox-'));
  try {
    const tmp = path.join(sandbox, 'tmp');
    const bin = path.join(sandbox, 'bin');
    const foreign = path.join(tmp, 'foreign-keep');
    mkdirSync(foreign, { recursive: true });
    writeFileSync(path.join(foreign, 'keep.txt'), 'not ours');
    mkdirSync(bin);
    writeFileSync(path.join(bin, 'cargo'), '#!/bin/sh\nexit 0\n');
    chmodSync(path.join(bin, 'cargo'), 0o755);
    const env = { ...process.env, TMPDIR: tmp, PATH: `${bin}${path.delimiter}${process.env.PATH ?? ''}` };
    delete env.CARGO_TARGET_DIR;
    const run = spawnSync(process.execPath, [GPU3D_TOOL, '--baza', base], { cwd: REPO_ROOT, env, encoding: 'utf8', timeout: 120000 });
    assert.equal(run.error, undefined, 'the gate ran');
    const printed = /gpu3d-filtr: CARGO_TARGET_DIR: (.+)/.exec(run.stdout ?? '');
    assert.ok(printed, `the run reached cargo with a temporary target; output: ${run.stdout} ${run.stderr}`);
    const own = path.resolve(printed[1].trim());
    assert.equal(path.dirname(own), path.resolve(tmp), 'the target is a directory of this run, in the sandbox temporary root');
    assert.ok(path.basename(own).startsWith('gpu3d-filtr-cargo-'));
    assert.equal(existsSync(own), false, 'the run removes the temporary target it created');
    assert.equal(existsSync(path.join(foreign, 'keep.txt')), true, 'a foreign directory in the same temporary root survives');
  } finally {
    rmSync(sandbox, { recursive: true, force: true });
  }
});

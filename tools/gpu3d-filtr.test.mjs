// Tests of the local gpu3d gate (tools/gpu3d-filtr.mjs): selection rule, cargo arguments,
// result classification (green, red, not checked) and the link to the gate map.
// Run: node --test tools/gpu3d-filtr.test.mjs
import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadMap, MAP_PATH } from './bramki-przed-push.mjs';
import {
  argumentyCargo,
  closure,
  agregujWyniki,
  filtryCargo,
  klasyfikujWynik,
  MODULY_WSPOLNE,
  parseArgs,
  powodPliku,
  srodowiskoCargo,
  UsageError,
  wczytajPoza,
  wczytajTeksty,
  wybierzTesty,
} from './gpu3d-filtr.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const G = 'src-tauri/src/gpu3d';

// Three gpu3d modules: "a" is named by "b", "b" by "c"; "d" is named by nobody.
const TEKSTY = new Map([
  ['a', 'pub fn a() {}'],
  ['b', 'use super::a::a; fn b() { a(); }'],
  ['c', 'use super::b; fn c() { b::b(); }'],
  ['d', 'fn d() {}'],
]);

test('file rule: a change of a gpu3d module, of test data or outside gpu3d is classified', () => {
  assert.equal(powodPliku(`${G}/map_click.rs`), 'module:map_click');
  assert.equal(powodPliku(`${G}/testdata/map-keys.json`), 'all');
  assert.equal(powodPliku(`${G}/testdata/gen-map-drag.cjs`), 'all');
  assert.equal(powodPliku(`${G}/README.md`), 'all');
  assert.equal(powodPliku(`${G}/sub/x.rs`), 'all');
  assert.equal(powodPliku('src-tauri/Cargo.toml'), 'all');
  assert.equal(powodPliku('src-tauri/src/lib.rs'), 'all');
  assert.equal(powodPliku('src-tauri/frontend-v2/public/map3d/input.js'), 'all');
  assert.equal(powodPliku('rust-port/client/src/bridge.rs'), 'all');
  assert.equal(powodPliku('locales/pl.json'), 'all');
  assert.equal(powodPliku('.github/workflows/tauri-gpu3d.yml'), 'all');
  assert.equal(powodPliku('tools/gpu3d-czasy.mjs'), 'all');
  assert.equal(powodPliku('gra/src/x.ts'), 'none');
  assert.equal(powodPliku('tools/gpu3d-filtr.mjs'), 'none');
  assert.equal(powodPliku('docs/x.md'), 'none');
});

test('selection: a module that another gpu3d module names selects the whole set', () => {
  for (const m of ['a', 'b']) {
    const wybor = wybierzTesty([`${G}/${m}.rs`], TEKSTY);
    assert.equal(wybor.tryb, 'all', m);
    assert.deepEqual(filtryCargo(wybor), [], m);
  }
});

test('selection: a module nothing names selects only its own filter', () => {
  const wybor = wybierzTesty([`${G}/d.rs`], TEKSTY);
  assert.equal(wybor.tryb, 'selected');
  assert.deepEqual(wybor.moduly, ['d']);
  assert.deepEqual(filtryCargo(wybor), ['gpu3d::d::']);
});

test('selection: a module named by another src-tauri source (outside gpu3d) selects the whole set', () => {
  const poza = new Map([['save_slots_tests.rs', 'use crate::gpu3d::d::Call;']]);
  assert.equal(wybierzTesty([`${G}/d.rs`], TEKSTY, poza).tryb, 'all');
  assert.equal(wybierzTesty([`${G}/d.rs`], TEKSTY, new Map([['x.rs', 'fn x() {}']])).tryb, 'selected');
});

test('selection: a shared module (mod, scene, runtime, ...) selects the whole set', () => {
  for (const m of MODULY_WSPOLNE) {
    const wybor = wybierzTesty([`${G}/${m}.rs`], TEKSTY);
    assert.equal(wybor.tryb, 'all', m);
    assert.deepEqual(filtryCargo(wybor), [], m);
  }
});

test('selection: any file outside the gpu3d modules that the test binary uses selects the whole set', () => {
  assert.equal(wybierzTesty(['src-tauri/src/lib.rs'], TEKSTY).tryb, 'all');
  assert.equal(wybierzTesty([`${G}/testdata/arrival.json`], TEKSTY).tryb, 'all');
});

test('selection: a change of files the gate does not depend on selects nothing', () => {
  const wybor = wybierzTesty(['docs/x.md', 'gra/src/x.ts', 'tools/gpu3d-filtr.mjs'], TEKSTY);
  assert.equal(wybor.tryb, 'none');
  assert.deepEqual(filtryCargo(wybor), []);
});

test('selection: the whole set wins over single modules and the reasons list every file', () => {
  const wybor = wybierzTesty([`${G}/d.rs`, 'src-tauri/Cargo.toml'], TEKSTY);
  assert.equal(wybor.tryb, 'all');
  assert.equal(wybor.powody.length, 2);
});

test('closure: the module itself and its transitive dependents, sorted, no duplicates', () => {
  assert.deepEqual(closure('a', TEKSTY), ['a', 'b', 'c']);
  assert.deepEqual(closure('b', TEKSTY), ['b', 'c']);
  assert.deepEqual(closure('c', TEKSTY), ['c']);
});

test('cargo arguments: one filter per module before the separator, serial test threads', () => {
  assert.deepEqual(argumentyCargo(['gpu3d::a::', 'gpu3d::b::']), [
    'test', '--locked', '--features', 'gpu3d', 'gpu3d::a::', 'gpu3d::b::', '--', '--test-threads=1',
  ]);
  assert.deepEqual(argumentyCargo([]), ['test', '--locked', '--features', 'gpu3d', '--', '--test-threads=1']);
});

test('environment: REQUIRE_GPU=1 and the CI build settings, the target dir is the given one', () => {
  const env = srodowiskoCargo('/x/target', { PATH: '/bin' });
  assert.equal(env.REQUIRE_GPU, '1');
  assert.equal(env.CARGO_TARGET_DIR, '/x/target');
  assert.equal(env.CARGO_INCREMENTAL, '0');
  assert.equal(env.CARGO_PROFILE_TEST_DEBUG, '0');
  assert.equal(env.CARGO_PROFILE_TEST_OPT_LEVEL, '1');
  assert.equal(env.CARGO_BUILD_JOBS, '2');
  assert.equal(env.PATH, '/bin');
  assert.equal(env.WGPU_BACKEND, 'vulkan');
  assert.equal(srodowiskoCargo('/x', { WGPU_BACKEND: 'gl' }).WGPU_BACKEND, 'gl');
});

test('classification: green needs passed tests, no SKIPPED, and the adapter name for the e2e test', () => {
  const wybor = { tryb: 'selected', moduly: ['camera'], powody: [] };
  const out = 'running 3 tests\ntest result: ok. 3 passed; 0 failed; 0 ignored\n';
  assert.equal(klasyfikujWynik({ kod: 0, wyjscie: out, wybor }).wynik, 'zielona');
  const caly = { tryb: 'all', moduly: [], powody: [] };
  assert.equal(klasyfikujWynik({ kod: 0, wyjscie: out, wybor: caly }).wynik, 'NIE SPRAWDZONO');
  assert.equal(klasyfikujWynik({ kod: 0, wyjscie: `${out}e2e: name=llvmpipe\n`, wybor: caly }).wynik, 'zielona');
});

test('classification: a SKIPPED line or a missing adapter is not checked (3), never green', () => {
  const wybor = { tryb: 'selected', moduly: ['camera'], powody: [] };
  const skip = 'SKIPPED [gpu3d scene render]: no GPU adapter (none)\ntest result: ok. 2 passed; 0 failed\n';
  const r1 = klasyfikujWynik({ kod: 0, wyjscie: skip, wybor });
  assert.equal(r1.kod, 3);
  assert.equal(r1.wynik, 'NIE SPRAWDZONO');
  const r2 = klasyfikujWynik({ kod: 101, wyjscie: 'panicked: GPU adapter required: no adapter', wybor });
  assert.equal(r2.kod, 3);
});

test('classification: zero tests run, or no test result line, is not checked (3)', () => {
  const wybor = { tryb: 'selected', moduly: ['camera'], powody: [] };
  assert.equal(klasyfikujWynik({ kod: 0, wyjscie: 'running 0 tests\ntest result: ok. 0 passed; 0 failed\n', wybor }).kod, 3);
  assert.equal(klasyfikujWynik({ kod: 0, wyjscie: 'running 0 tests\n', wybor }).kod, 3);
  assert.equal(klasyfikujWynik({ kod: 0, wyjscie: 'Doc-tests\ntest result: ok. 0 passed; 0 failed\n', wybor }).kod, 3);
});

test('classification: a failing test or a failed build is red (1)', () => {
  const wybor = { tryb: 'selected', moduly: ['camera'], powody: [] };
  const failed = 'test result: FAILED. 0 passed; 1 failed\n';
  assert.deepEqual(
    klasyfikujWynik({ kod: 101, wyjscie: failed, wybor }).kod,
    1,
  );
  assert.equal(klasyfikujWynik({ kod: 101, wyjscie: 'error[E0432]: unresolved import\n', wybor }).wynik, 'czerwona');
});

test('classification: a filter run that includes the e2e test needs its adapter line too', () => {
  const wybor = { tryb: 'selected', moduly: ['e2e_tests'], powody: [] };
  const out = 'test result: ok. 1 passed; 0 failed\n';
  assert.equal(klasyfikujWynik({ kod: 0, wyjscie: out, wybor }).kod, 3);
  assert.equal(klasyfikujWynik({ kod: 0, wyjscie: `${out}e2e: name=x\n`, wybor }).kod, 0);
});

test('aggregation: a red run makes the gate red, else a not-checked run, else green with all runs', () => {
  const zielona = { wynik: 'zielona', kod: 0, powod: 'uruchomionych testow: 3' };
  const czerwona = { wynik: 'czerwona', kod: 1, powod: 'cargo test zakonczyl sie kodem 101' };
  const nie = { wynik: 'NIE SPRAWDZONO', kod: 3, powod: 'brak adaptera' };
  assert.equal(agregujWyniki([zielona, czerwona, nie]).kod, 1);
  assert.equal(agregujWyniki([zielona, nie]).kod, 3);
  assert.equal(agregujWyniki([zielona, zielona]).kod, 0);
  assert.equal(agregujWyniki([zielona, zielona]).wynik, 'zielona');
  assert.equal(agregujWyniki([]).kod, 3);
});

test('arguments: --baza is required, unknown options and missing values are usage errors', () => {
  assert.throws(() => parseArgs([]), UsageError);
  assert.throws(() => parseArgs(['--baza']), UsageError);
  assert.throws(() => parseArgs(['--baza', 'abc', '--nope']), UsageError);
  assert.equal(parseArgs(['--baza', 'abc', '--plan']).plan, true);
});

test('real repository: the test-only modules get their own filter, a module with users selects the whole set', () => {
  const teksty = wczytajTeksty(REPO_ROOT);
  const poza = wczytajPoza(REPO_ROOT);
  assert.ok(teksty.has('scene'));
  assert.ok(!teksty.has('testdata'));
  assert.ok(poza.has('save_slots_tests.rs'));
  const e2e = wybierzTesty([`${G}/e2e_tests.rs`], teksty, poza);
  assert.equal(e2e.tryb, 'selected');
  assert.deepEqual(filtryCargo(e2e), ['gpu3d::e2e_tests::']);
  assert.equal(wybierzTesty([`${G}/map_click.rs`], teksty, poza).tryb, 'all');
  assert.equal(wybierzTesty([`${G}/panel_window.rs`], teksty, poza).tryb, 'all');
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

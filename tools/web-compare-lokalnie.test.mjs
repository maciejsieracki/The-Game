// Tests of tools/web-compare-lokalnie.mjs (R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225).
// Samples are short excerpts of real output: the green and red runs of terrain and cities at medium
// and high, the run without a GPU adapter (Vulkan ICD missing, wgpu falls back to GL and the test
// fails on the mesh pipeline), and the browser and reference-frame cases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BUILD_WEB_HINT,
  BUILD_WEB_SH,
  DEFAULT_QUALITIES,
  DEFAULT_SCENES,
  chromiumNote,
  classifyPrep,
  classifyRun,
  hasVulkanLavapipe,
  isNetworkFailure,
  isReferenceAdapter,
  PIN_DEFAULT,
  SCENES_HINT,
  overallVerdict,
  parseAdapters,
  parseList,
  preflight,
  verdictLine,
} from './web-compare-lokalnie.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.join(HERE, 'web-compare-lokalnie.mjs');
const RUN_SH = path.join(HERE, '..', 'rust-port', 'renderer', 'tools', 'web_compare', 'run.sh');
const GATE_MAP = path.join(HERE, 'bramki-przed-push.map.json');

// A temporary directory for the test; the script must never write into the repo from a test.
function tempDir(fn) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'wc-lokalnie-test-'));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const ADAPTER_REF = 'WEB COMPARE: adapter name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Vulkan device_type=Cpu driver="llvmpipe" driver_info="Mesa 25.2.8"';
const ADAPTER_GL = 'WEB COMPARE: adapter name="llvmpipe (LLVM 20.1.2, 256 bits)" backend=Gl device_type=Cpu driver="" driver_info="4.5 (Core Profile) Mesa 25.2.8"';
const GREEN_MEDIUM = [
  '=== scene terrain',
  ADAPTER_REF,
  'WEB COMPARE quality=Medium msaa samples=1',
  'web reference quality=medium drawn=medium samples=0 renderer=ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)',
  'FULL   MAE=0.21 RMSE=2.27 BAD%(>48)=0.08 SSIM=0.9954 (px=256000, windows=4000, partial=0)',
  'RESULT frame=PASS roi=PASS reference=PASS \u2192 PASS',
  'all scenes within the thresholds: terrain cities (quality medium)',
].join('\n');
const RED_CITIES = [
  '=== scene cities',
  ADAPTER_REF,
  'ROI city@10,8 [173,156 107x82] MAE=22.59 RMSE=46.22 BAD%(>48)=29.68 SSIM=0.4767 \u2192 FAIL',
  'RESULT frame=PASS roi=FAIL reference=PASS \u2192 FAIL',
  'scenes over the thresholds or with a wrong reference: cities',
].join('\n');
const SKIPPED_OUTPUT = [
  'running 1 test',
  'SKIPPED [web_compare]: no GPU adapter (no adapter found)',
  'scene terrain: /tmp/x/rust.png not written (GPU test skipped?)',
].join('\n');
const NO_ADAPTER_GL = [
  'running 1 test',
  ADAPTER_GL,
  'WEB COMPARE quality=Medium msaa samples=1',
  "thread 'web_compare_scene_exports_rust_frame_and_map' panicked: wgpu error: Validation Error",
  'test result: FAILED. 0 passed; 1 failed',
  'error: test failed, to rerun pass `--test gpu_web_compare`',
].join('\n');
const COMPILE_ERROR = [
  'error[E0432]: unresolved import `civ_renderer::nothing`',
  'error: could not compile `civ-renderer` (test "gpu_web_compare") due to 1 previous error',
].join('\n');
const BROWSER_MISSING = [
  '=== scene terrain',
  ADAPTER_REF,
  'web render failed: browserType.launch: Executable doesn\'t exist at /opt/x/chrome',
  'scenes over the thresholds or with a wrong reference: terrain',
].join('\n');
const REFERENCE_FAIL_HIGH = [
  '=== scene terrain',
  ADAPTER_REF,
  'web reference quality=high drawn=high samples=4 renderer=ANGLE (Google, SwiftShader)',
  'REFERENCE ANGLE (Google, SwiftShader), samples=0 (expected llvmpipe, samples=4) \u2192 FAIL',
  'RESULT frame=PASS roi=PASS reference=FAIL \u2192 FAIL',
].join('\n');

test('lists: an empty variable gives the default, separators are spaces and commas', () => {
  assert.deepEqual(parseList(undefined, DEFAULT_SCENES), ['terrain', 'cities']);
  assert.deepEqual(parseList('  ', DEFAULT_QUALITIES), ['medium', 'high']);
  assert.deepEqual(parseList('terrain, rivers  fog', DEFAULT_SCENES), ['terrain', 'rivers', 'fog']);
});

test('adapter: only Mesa llvmpipe over Vulkan is the reference of CI; GL and other GPUs are not', () => {
  assert.deepEqual(parseAdapters(`${ADAPTER_REF}\n${ADAPTER_GL}`).map((a) => a.backend), ['Vulkan', 'Gl']);
  assert.equal(isReferenceAdapter(parseAdapters(ADAPTER_REF)[0]), true);
  assert.equal(isReferenceAdapter(parseAdapters(ADAPTER_GL)[0]), false);
  assert.equal(isReferenceAdapter({ name: 'NVIDIA GeForce RTX', backend: 'Vulkan' }), false);
});

test('run: green needs exit 0 and the reference adapter; the sample is green', () => {
  assert.equal(classifyRun({ code: 0, output: GREEN_MEDIUM }).status, 'ZIELONA');
});

test('run: exit 0 without any adapter line is not checked, never green', () => {
  assert.equal(classifyRun({ code: 0, output: 'all scenes within the thresholds: terrain' }).status, 'NIE SPRAWDZONO');
});

test('run: a scene over the thresholds is red, with the reason', () => {
  const verdict = classifyRun({ code: 1, output: RED_CITIES });
  assert.equal(verdict.status, 'CZERWONA');
  assert.match(verdict.powod, /progami/);
});

test('run: the run.sh summary line alone (a scene that never rendered) is red, but not called a threshold miss', () => {
  const verdict = classifyRun({
    code: 1,
    output: 'scene cities: web render failed\nscenes over the thresholds or with a wrong reference: cities',
  });
  assert.equal(verdict.status, 'CZERWONA');
  assert.doesNotMatch(verdict.powod, /progami/);
  assert.match(verdict.powod, /bez pomiaru/);
});

test('run: a skipped GPU test (no adapter) is not checked, never red and never green', () => {
  const verdict = classifyRun({ code: 1, output: SKIPPED_OUTPUT });
  assert.equal(verdict.status, 'NIE SPRAWDZONO');
  assert.match(verdict.powod, /pominiety/);
});

test('run: a GL fallback without Vulkan (exit 101, the mesh pipeline fails) is not checked: the adapter is not the reference', () => {
  const verdict = classifyRun({ code: 101, output: NO_ADAPTER_GL });
  assert.equal(verdict.status, 'NIE SPRAWDZONO');
  assert.match(verdict.powod, /backend Gl/);
});

test('run: a compile error is red even before any adapter line', () => {
  assert.equal(classifyRun({ code: 101, output: COMPILE_ERROR }).status, 'CZERWONA');
});

test('run: a browser that does not start is not checked, not red', () => {
  assert.equal(classifyRun({ code: 1, output: BROWSER_MISSING }).status, 'NIE SPRAWDZONO');
});

test('run: a web frame not drawn by the reference rasteriser is not checked (high on SwiftShader)', () => {
  assert.equal(classifyRun({ code: 1, output: REFERENCE_FAIL_HIGH }).status, 'NIE SPRAWDZONO');
});

test('run: an unexplained failure is red, not green', () => {
  assert.equal(classifyRun({ code: 2, output: 'something else' }).status, 'CZERWONA');
});

test('prep: a network failure of npm is not checked; another failure of the build is red', () => {
  assert.equal(classifyPrep({ code: 1, output: 'npm ERR! code ENOTFOUND registry.npmjs.org' }).status, 'NIE SPRAWDZONO');
  assert.equal(classifyPrep({ code: 1, output: 'Error: Could not resolve "./entry.ts"' }).status, 'CZERWONA');
  assert.equal(classifyPrep({ code: 0, output: '/x/bundle.js' }).status, 'ZIELONA');
});

test('prep: an esbuild error about a file name with "network" in it is red, not not-checked', () => {
  // Real shape of the esbuild output of the pin (R1 reproduction): the module name holds "network".
  const esbuild = [
    '\u2718 [ERROR] Could not resolve "./map/road-network"',
    '',
    '    src/__web_compare_entry.ts:3:30:',
    "      3 \u2502 import { roads } from './map/road-network';",
    '',
    '1 error',
  ].join('\n');
  assert.equal(isNetworkFailure(esbuild), false);
  assert.equal(classifyPrep({ code: 1, output: esbuild }).status, 'CZERWONA');
  // The same failure with a real npm network line stays not checked.
  assert.equal(classifyPrep({ code: 1, output: `${esbuild}\nnpm ERR! code EAI_AGAIN` }).status, 'NIE SPRAWDZONO');
});

test('prep: network tokens count only on npm or Node network lines; a bare word "network" never does', () => {
  assert.equal(isNetworkFailure('npm ERR! network request failed, reason: getaddrinfo EAI_AGAIN registry.npmjs.org'), true);
  assert.equal(isNetworkFailure('Error: getaddrinfo ENOTFOUND cdn.example.org'), true);
  assert.equal(isNetworkFailure('npm ERR! code ECONNRESET'), true);
  assert.equal(isNetworkFailure('network is down, see docs'), false);
  assert.equal(isNetworkFailure('src/map/road-network.ts: ERROR: Could not resolve'), false);
  assert.equal(isNetworkFailure(''), false);
});

test('prep: the hint names build-web.sh by its real path, relative to the repo root', () => {
  const match = BUILD_WEB_HINT.match(/^bash (\S+)\/build-web\.sh /);
  assert.ok(match, `hint without a bash command: ${BUILD_WEB_HINT}`);
  assert.equal(path.join(HERE, '..', match[1], 'build-web.sh'), BUILD_WEB_SH);
  assert.ok(existsSync(BUILD_WEB_SH), `${BUILD_WEB_SH} does not exist`);
});

test('lavapipe: the ICD is found in the default directories or by VK_ICD_FILENAMES; a missing one is not', () => {
  const listDir = (dir) => (dir === '/usr/share/vulkan/icd.d' ? ['intel_icd.json', 'lvp_icd.json'] : []);
  assert.equal(hasVulkanLavapipe({}, () => true, listDir), true);
  assert.equal(hasVulkanLavapipe({}, () => true, () => ['intel_icd.json']), false);
  assert.equal(hasVulkanLavapipe({ VK_ICD_FILENAMES: '/nonexistent' }, () => false, listDir), false);
  assert.equal(hasVulkanLavapipe({ VK_ICD_FILENAMES: '/x/lvp_icd.json' }, (f) => f === '/x/lvp_icd.json', () => []), true);
});

test('preflight: a missing browser, lavapipe or EGL (high only) is listed with the command that fixes it', () => {
  const none = () => false;
  const hasCommit = () => true;
  const all = preflight({ qualities: ['medium', 'high'], env: {}, exists: none, listDir: () => [], hasCommit });
  assert.deepEqual(all.map((m) => m.powod.split(' ')[1]), ['przegladarki', 'Mesa', 'libEGL']);
  for (const item of all) {
    assert.ok(item.podpowiedz.length > 0);
  }
  const mediumOnly = preflight({ qualities: ['medium'], env: {}, exists: (f) => f === '/usr/bin/google-chrome', listDir: () => ['lvp_icd.json'], hasCommit });
  assert.deepEqual(mediumOnly, []);
});

test('preflight: a pin whose commit is absent from the repo is not checked, with the fetch that brings it', () => {
  const ok = { qualities: ['medium'], env: {}, exists: () => true, listDir: () => ['lvp_icd.json'] };
  const missing = preflight({ ...ok, hasCommit: () => false });
  assert.equal(missing.length, 1);
  assert.match(missing[0].powod, /brak obiektu commitu pinu weba 07d2fbd72/);
  assert.equal(missing[0].podpowiedz, `git fetch --no-tags --depth=1 origin ${PIN_DEFAULT}`);
  // The pin is asked for by the same name build-web.sh reads (PIN), so a bad PIN is named as it is.
  const asked = [];
  preflight({ ...ok, env: { PIN: '0000000000000000000000000000000000000000' }, hasCommit: (sha) => (asked.push(sha), true) });
  assert.deepEqual(asked, ['0000000000000000000000000000000000000000']);
});

test('run: a browser that does not start in one scene, with a measured failure in another, is red (the measured difference stands)', () => {
  const verdict = classifyRun({ code: 1, output: `${BROWSER_MISSING}\n${RED_CITIES}` });
  assert.equal(verdict.status, 'CZERWONA');
  assert.match(verdict.powod, /progami/);
});

test('run: a reference frame of another rasteriser stays not checked, and names a measured failure in the same run', () => {
  const verdict = classifyRun({ code: 1, output: `${REFERENCE_FAIL_HIGH}\n${RED_CITIES}` });
  assert.equal(verdict.status, 'NIE SPRAWDZONO');
  assert.match(verdict.powod, /RESULT FAIL/);
});

test('verdict line: a red verdict names the reason of every red run, and points to no missing text', () => {
  const line = verdictLine([{ quality: 'medium', status: 'ZIELONA', powod: '' }, { quality: 'high', status: 'CZERWONA', powod: 'sceny poza progami compare.mjs' }], []);
  assert.match(line, /^WYNIK: CZERWONA .*powody: jakosc high: sceny poza progami compare\.mjs$/);
  assert.doesNotMatch(line, /blad testu wyzej/);
  const prep = verdictLine([{ status: 'CZERWONA', powod: 'przygotowanie bundla web (build-web.sh) nie przeszlo, kod 2' }], []);
  assert.match(prep, /powody: przygotowanie bundla web/);
});

test('verdict line: a not checked verdict carries the hints, including how to choose the scenes', () => {
  const line = verdictLine([{ status: 'NIE SPRAWDZONO', powod: 'brak Mesa lavapipe' }], ['sudo apt-get install -y mesa-vulkan-drivers', SCENES_HINT]);
  assert.match(line, /^nie sprawdzono: brak Mesa lavapipe; co uruchomic: sudo apt-get install -y mesa-vulkan-drivers \| WEB_COMPARE_SCENES=/);
  assert.match(SCENES_HINT, /WEB_COMPARE_SCENES/);
  assert.match(SCENES_HINT, /WEB_COMPARE_JAKOSCI/);
});

test('chromium: the same version as the pin is named as such; another one is named as a difference from CI', () => {
  const pin = JSON.stringify({ browsers: [{ name: 'chromium', browserVersion: '149.0.7827.55' }] });
  assert.match(chromiumNote('Google Chrome for Testing 149.0.7827.55', pin), /zgodna z pinem/);
  const note = chromiumNote('Google Chrome for Testing 159.0.8154.112', pin);
  assert.match(note, /inna wersja niz w CI, wynik orientacyjny/);
  assert.match(chromiumNote('', '{'), /nieznana/);
});

test('verdict: a red run wins over a not checked one, and only all-green is green', () => {
  assert.equal(overallVerdict([{ status: 'ZIELONA' }, { status: 'CZERWONA' }, { status: 'NIE SPRAWDZONO' }]).exitCode, 1);
  assert.equal(overallVerdict([{ status: 'ZIELONA' }, { status: 'NIE SPRAWDZONO' }]).exitCode, 3);
  assert.equal(overallVerdict([{ status: 'ZIELONA' }, { status: 'ZIELONA' }]).exitCode, 0);
});

test('scenes: the defaults are scenes that run.sh knows, and an unknown scene is not checked', () => {
  const list = spawnSync('bash', [RUN_SH, '--list-scenes'], { encoding: 'utf8' }).stdout.trim().split(/\s+/);
  for (const scene of DEFAULT_SCENES) {
    assert.ok(list.includes(scene), `${scene} missing in run.sh --list-scenes`);
  }
  tempDir((dir) => {
    const work = path.join(dir, 'work');
    const run = spawnSync(process.execPath, [SCRIPT], {
      encoding: 'utf8',
      env: { ...process.env, WEB_COMPARE_SCENES: 'nie-ma-takiej', WEB_COMPARE_WORK: work },
    });
    assert.equal(run.status, 3);
    assert.match(run.stdout, /^nie sprawdzono: nieznana scena nie-ma-takiej/m);
    assert.equal(existsSync(work), false, 'an unknown scene must not create the work directory');
  });
});

test('usage: an unknown option is a usage error, and --plan runs nothing', () => {
  const bad = spawnSync(process.execPath, [SCRIPT, '--cos'], { encoding: 'utf8' });
  assert.equal(bad.status, 2);
  tempDir((dir) => {
    // Every input of the check is present (the pin is HEAD, the browser is node itself, the ICD is a
    // file named lvp_icd*), so preflight passes and --plan is the only thing that decides the output.
    const icd = path.join(dir, 'lvp_icd.test.json');
    writeFileSync(icd, '{}');
    const work = path.join(dir, 'work');
    const plan = spawnSync(process.execPath, [SCRIPT, '--plan'], {
      encoding: 'utf8',
      env: {
        ...process.env,
        PIN: 'HEAD',
        CHROMIUM_PATH: process.execPath,
        VK_ICD_FILENAMES: icd,
        WEB_COMPARE_JAKOSCI: 'medium',
        WEB_COMPARE_WORK: work,
      },
    });
    assert.equal(plan.status, 0, plan.stdout + plan.stderr);
    assert.match(plan.stdout, /^\(--plan: nic nie uruchomiono\)$/m);
    assert.doesNotMatch(plan.stdout, /przygotowanie bundla web|nie sprawdzono:/);
    assert.equal(existsSync(work), false, '--plan must not create the work directory');
  });
});

test('gate map: the web-compare-lokalnie gate names how to get cargo and npm, per tool, and has no gate-level hint', () => {
  const gate = JSON.parse(readFileSync(GATE_MAP, 'utf8')).bramki['web-compare-lokalnie'];
  assert.ok(gate, 'gate web-compare-lokalnie missing from the map');
  assert.deepEqual(gate.narzedzia, ['cargo', 'npm']);
  assert.match(gate.podpowiedziNarzedzi.cargo, /rustup/);
  assert.match(gate.podpowiedziNarzedzi.npm, /apt-get install -y npm/);
  // The script prints its own hints (browser, lavapipe, libEGL, pin). A gate-level hint would repeat
  // them, and it would be printed even when cargo and npm are present (see the runner test in bramki-przed-push.test.mjs).
  assert.equal(gate.podpowiedz, undefined);
});

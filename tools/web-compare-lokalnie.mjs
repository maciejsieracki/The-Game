#!/usr/bin/env node
// Local web_compare run for the pre-push gate (R-CLAUDE-D5-BRAMKI-WEB-COMPARE-LOKALNIE-20261225).
//
// Runs a small set of scenes of the web-vs-Rust screenshot comparison on this machine, through
// rust-port/renderer/tools/web_compare/run.sh (the script CI calls too), once per quality. Every run
// is classified from its exit code and its output, never from the wish to be green:
//   ZIELONA          exit 0 and the Rust frame came from the reference adapter (Mesa llvmpipe over
//                    Vulkan, as in CI); the thresholds of compare.mjs held for every scene;
//   CZERWONA         a scene broke the thresholds, the test did not compile, or the test failed on
//                    the reference adapter;
//   NOT CHECKED      (printed with the Polish label) a tool, the browser, the Vulkan adapter or the
//                    EGL driver is missing, the GPU test was skipped, or the adapter is not the
//                    reference one. The last line of the output starts with the marker that the gate
//                    runner looks for, and the runner shows it with a hint.
// The local Chromium may differ from the pinned one of CI; the output names both versions.
// A green local result is not a promise of a green CI run.
//
// Environment (all optional):
//   WEB_COMPARE_SCENES   space separated scenes, default "terrain cities"; "all" = every scene of run.sh
//   WEB_COMPARE_JAKOSCI  qualities, space separated, default "medium high"
//   WEB_COMPARE_WORK     work directory outside the repo, default ~/.cache/civ-web-compare-lokalnie
//                        (the web bundle and node_modules of the pin live there and are reused)
//   CHROMIUM_PATH        browser executable, default /usr/bin/google-chrome
//   CARGO_TARGET_DIR     cargo target, default <work>/target (the pre-push gate gives a temporary one)
//   PIN                  web pin read by build-web.sh, default 07d2fbd72 (its commit must be in the repo)
// Usage: node tools/web-compare-lokalnie.mjs [--plan]
// Exit codes: 0 green; 1 red; 3 not checked (also for a bad scene or quality name); 2 usage error.
// Tests: node --test tools/web-compare-lokalnie.test.mjs

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.join(HERE, '..');
const WEB_COMPARE_REL = 'rust-port/renderer/tools/web_compare';
const WEB_COMPARE_DIR = path.join(REPO_ROOT, ...WEB_COMPARE_REL.split('/'));
export const RUN_SH = path.join(WEB_COMPARE_DIR, 'run.sh');
export const BUILD_WEB_SH = path.join(WEB_COMPARE_DIR, 'build-web.sh');
// The command shown when the bundle preparation fails: the path is relative to the repo root.
export const BUILD_WEB_HINT = `bash ${WEB_COMPARE_REL}/build-web.sh <katalog roboczy> (sprawdz siec i npm)`;
export const DEFAULT_SCENES = ['terrain', 'cities'];
export const DEFAULT_QUALITIES = ['medium', 'high'];
export const KNOWN_QUALITIES = ['medium', 'high'];
export const NOT_CHECKED_EXIT = 3;
// The web pin of build-web.sh (full commit id; the short form 07d2fbd72 names the same commit).
export const PIN_DEFAULT = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
// How to choose the scenes and qualities; printed with the plan, the verdict and the not-checked hints.
export const SCENES_HINT = 'WEB_COMPARE_SCENES="<sceny>" (domyslnie "terrain cities"; "all" = wszystkie sceny run.sh) i WEB_COMPARE_JAKOSCI="<medium high>" (domyslnie "medium high")';
const EGL_CANDIDATES = [
  '/usr/lib/x86_64-linux-gnu/libEGL.so.1',
  '/usr/lib64/libEGL.so.1',
  '/usr/lib/libEGL.so.1',
  '/usr/lib/aarch64-linux-gnu/libEGL.so.1',
];
const ICD_DIRS = ['/usr/share/vulkan/icd.d', '/etc/vulkan/icd.d'];
const DEFAULT_CHROMIUM = '/usr/bin/google-chrome';

// Patterns of the output of run.sh and of the test (tests/gpu_web_compare.rs, compare.mjs).
const SKIPPED = /SKIPPED \[web_compare\]|GPU test skipped\?/;
const BROWSER_LAUNCH = /browserType\.launch|Failed to launch|Executable doesn't exist/;
const COMPILE = /could not compile|error\[E\d+\]/;
const NOT_REFERENCE_FRAME = /REFERENCE ANGLE .*\u2192 FAIL|no WebGL read-back|WebGL renderer is|WebGL samples =|web frame rendered at quality/;
const THRESHOLDS = /scenes over the thresholds|RESULT frame=FAIL|roi=FAIL/;
// A measured failure: compare.mjs ran and a threshold broke. Not the summary line of run.sh
// ("scenes over the thresholds or with a wrong reference"): that line also names a scene whose
// browser did not start, so it is no evidence of a measured difference.
const MEASURED_FAIL = /RESULT frame=FAIL|roi=FAIL/;
// Network failures of npm or Node. A bare word such as "network" is NOT a token: esbuild prints file
// names like "./map/road-network" in ordinary compile errors, and those must stay red.
const NETWORK_TOKEN = /\b(ENOTFOUND|EAI_AGAIN|ECONNREFUSED|ECONNRESET|ETIMEDOUT|E403)\b|403 Forbidden/;
// A token counts only on a line that is npm's own output or a Node network error (getaddrinfo, registry).
const NETWORK_CONTEXT = /\bnpm\b|getaddrinfo|fetch failed|registry\./;
const KEEP_LINE = /^(=== scene|RESULT |FULL |all scenes|scenes over|SKIPPED|WEB COMPARE: adapter|web reference quality)/;

export function parseList(text, fallback) {
  const items = (text ?? '').split(/[\s,]+/).filter(Boolean);
  return items.length > 0 ? items : [...fallback];
}

export function parseAdapters(output) {
  return [...output.matchAll(/WEB COMPARE: adapter name="([^"]*)" backend=(\S+)/g)]
    .map((m) => ({ name: m[1], backend: m[2] }));
}

// The adapter of CI: Mesa llvmpipe over Vulkan (mesa-vulkan-drivers, lavapipe).
export function isReferenceAdapter(adapter) {
  return adapter.backend === 'Vulkan' && /^llvmpipe/.test(adapter.name);
}

const red = (powod) => ({ status: 'CZERWONA', powod });
const notChecked = (powod) => ({ status: 'NIE SPRAWDZONO', powod });

// Classifies one run of run.sh (one quality). Green needs exit 0 and a reference adapter; every
// other outcome is red or not checked, with the reason. Pure: no process is started here.
export function classifyRun({ code, output }) {
  if (COMPILE.test(output)) {
    return red('kompilacja testu web_compare nie przeszla');
  }
  const adapters = parseAdapters(output);
  const foreign = adapters.find((a) => !isReferenceAdapter(a));
  if (foreign) {
    return notChecked(`adapter GPU "${foreign.name}" (backend ${foreign.backend}) to nie referencyjny llvmpipe Vulkan z CI`);
  }
  if (SKIPPED.test(output)) {
    return notChecked('test GPU pominiety (brak adaptera wgpu)');
  }
  // A browser that does not start is per scene: a measured failure of another scene in the same run
  // is still red. A reference frame from another rasteriser is per run (the web quality is the same
  // for every scene), so there the measured failure is not decisive: the run stays not checked.
  if (BROWSER_LAUNCH.test(output)) {
    return MEASURED_FAIL.test(output)
      ? red('sceny poza progami compare.mjs (w tym przebiegu inna scena nie uruchomila przegladarki)')
      : notChecked('przegladarka Chromium nie uruchomila sie');
  }
  if (NOT_REFERENCE_FRAME.test(output)) {
    const measured = MEASURED_FAIL.test(output)
      ? '; inna scena ma RESULT FAIL, ale klatka referencyjna dotyczy calego przebiegu i wynik nie jest porownywalny'
      : '';
    return notChecked(`przegladarka nie narysowala klatki referencyjnej (rasteryzator inny niz z pinu)${measured}`);
  }
  if (code === 0) {
    return adapters.length > 0 ? { status: 'ZIELONA', powod: '' } : notChecked('brak linii adaptera w logu run.sh');
  }
  if (THRESHOLDS.test(output)) {
    // Only a measured failure says "poza progami". The summary line of run.sh also names a scene
    // that was never measured (a failed render), and the reason must not call that a threshold miss.
    return MEASURED_FAIL.test(output)
      ? red('sceny poza progami compare.mjs')
      : red('run.sh: sceny bez pomiaru (blad renderu) albo z bledna referencja; szczegoly w logu');
  }
  return red(`run.sh zakonczyl sie kodem ${code}`);
}

export function isNetworkFailure(output) {
  return (output ?? '').split(/\r?\n/).some((line) => NETWORK_TOKEN.test(line) && NETWORK_CONTEXT.test(line));
}

// The preparation of the web bundle (build-web.sh). A network failure is not checked; any other
// failure of the build is red, because the bundle is part of the check.
export function classifyPrep({ code, output }) {
  if (code === 0) {
    return { status: 'ZIELONA', powod: '' };
  }
  if (isNetworkFailure(output)) {
    return notChecked('brak sieci przy przygotowaniu bundla web (npm w katalogu roboczym)');
  }
  return red(`przygotowanie bundla web (build-web.sh) nie przeszlo, kod ${code}`);
}

export function hasVulkanLavapipe(env, exists, listDir) {
  if (env.VK_ICD_FILENAMES) {
    return env.VK_ICD_FILENAMES.split(':').some((file) => /lvp_icd/.test(file) && exists(file));
  }
  return ICD_DIRS.some((dir) => listDir(dir).some((file) => /^lvp_icd.*\.json$/.test(file)));
}

// Missing inputs of the check, each with a reason and the command that fixes it. Empty = all present.
// hasCommit(sha) tells whether the pin's commit is in the repo: build-web.sh archives it with git.
export function preflight({ qualities, env, exists, listDir, hasCommit }) {
  const missing = [];
  const pin = env.PIN || PIN_DEFAULT;
  if (!hasCommit(pin)) {
    missing.push({
      powod: `brak obiektu commitu pinu weba ${pin.slice(0, 9)} (build-web.sh archiwizuje go z repo)`,
      podpowiedz: `git fetch --no-tags --depth=1 origin ${pin}`,
    });
  }
  const chromium = env.CHROMIUM_PATH ?? DEFAULT_CHROMIUM;
  if (!exists(chromium)) {
    missing.push({
      powod: `brak przegladarki ${chromium}`,
      podpowiedz: 'ustaw CHROMIUM_PATH na Chromium (CI uzywa Chromium z pinu playwright-core)',
    });
  }
  if (!hasVulkanLavapipe(env, exists, listDir)) {
    missing.push({
      powod: 'brak Mesa lavapipe (Vulkan ICD lvp_icd*.json)',
      podpowiedz: 'sudo apt-get install -y mesa-vulkan-drivers libvulkan1 (jak rust-renderer.yml)',
    });
  }
  if (qualities.includes('high') && !EGL_CANDIDATES.some((file) => exists(file))) {
    missing.push({
      powod: 'brak libEGL (llvmpipe przez ANGLE gl-egl dla --high)',
      podpowiedz: 'sudo apt-get install -y libegl1',
    });
  }
  return missing;
}

// Short line about the browser: the version found here and the version of the pinned
// playwright-core. The output says so when they differ (CI uses the pinned one).
export function chromiumNote(versionText, browsersJsonText) {
  const local = (versionText ?? '').match(/(\d+\.\d+\.\d+\.\d+)/)?.[1] ?? 'nieznana';
  let pin = 'nieznana';
  try {
    const entry = JSON.parse(browsersJsonText).browsers.find((b) => b.name === 'chromium');
    pin = entry?.browserVersion ?? pin;
  } catch {
    // Unreadable manifest: the pin stays unknown and the note says so.
  }
  if (local === 'nieznana' || pin === 'nieznana') {
    return `wersja przegladarki nieznana (lokalna ${local}, pin ${pin}): wynik orientacyjny`;
  }
  return local === pin
    ? `przegladarka Chromium ${local} (zgodna z pinem playwright-core)`
    : `przegladarka Chromium lokalnie ${local}, pin playwright-core ${pin}: inna wersja niz w CI, wynik orientacyjny`;
}

// One verdict for all runs: any red wins, then any not checked, then green.
export function overallVerdict(runs) {
  if (runs.some((r) => r.status === 'CZERWONA')) {
    return { status: 'CZERWONA', exitCode: 1 };
  }
  if (runs.some((r) => r.status === 'NIE SPRAWDZONO')) {
    return { status: 'NIE SPRAWDZONO', exitCode: NOT_CHECKED_EXIT };
  }
  return { status: 'ZIELONA', exitCode: 0 };
}

function safeList(dir) {
  try {
    return readdirSync(dir);
  } catch {
    return [];
  }
}

function runTool(args, env) {
  return spawnSync('bash', ['-c', 'exec "$0" "$@" 2>&1', ...args], { env, encoding: 'utf8', maxBuffer: 1 << 28 });
}

function defaultWork(env) {
  if (env.WEB_COMPARE_WORK) {
    return env.WEB_COMPARE_WORK;
  }
  return path.join(env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'civ-web-compare-lokalnie');
}

function listScenes(env) {
  const result = runTool([RUN_SH, '--list-scenes'], env);
  return result.status === 0 ? result.stdout.trim().split(/\s+/) : [];
}

// The verdict line, last in the output. A red verdict names the reason of every red run (or of the
// failed preparation of the bundle), so the reader does not have to search the output for it.
export function verdictLine(runs, hints) {
  const verdict = overallVerdict(runs);
  if (verdict.status === 'ZIELONA') {
    return 'WYNIK: ZIELONA lokalnie - wybrane sceny w progach compare.mjs na referencyjnym adapterze llvmpipe (Vulkan).';
  }
  if (verdict.status === 'CZERWONA') {
    const reasons = runs
      .filter((r) => r.status === 'CZERWONA')
      .map((r) => (r.quality ? `jakosc ${r.quality}: ${r.powod}` : r.powod));
    return `WYNIK: CZERWONA - nie pushowac, popraw i uruchom ponownie; powody: ${reasons.join('; ')}`;
  }
  const reasons = runs.filter((r) => r.status === 'NIE SPRAWDZONO').map((r) => r.powod);
  const hintText = hints.length > 0 ? `; co uruchomic: ${hints.join(' | ')}` : '';
  return `nie sprawdzono: ${[...new Set(reasons)].join('; ')}${hintText}`;
}

function finish(runs, out, hints) {
  const verdict = overallVerdict(runs);
  out.push(verdictLine(runs, hints));
  process.stdout.write(`${out.join('\n')}\n`);
  return verdict.exitCode;
}

// The check is run in this repo only through git objects: the pin commit must be present.
function commitExists(sha) {
  return spawnSync('git', ['cat-file', '-e', `${sha}^{commit}`], { cwd: REPO_ROOT, stdio: 'ignore' }).status === 0;
}

export function main(argv, env = process.env) {
  const unknown = argv.filter((arg) => arg !== '--plan');
  if (unknown.length > 0) {
    process.stderr.write(`nieznana opcja: ${unknown.join(' ')} (dozwolona: --plan)\n`);
    return 2;
  }
  const planOnly = argv.includes('--plan');
  const work = defaultWork(env);
  const chromium = env.CHROMIUM_PATH ?? DEFAULT_CHROMIUM;
  const scenes = parseList(env.WEB_COMPARE_SCENES, DEFAULT_SCENES);
  const qualities = parseList(env.WEB_COMPARE_JAKOSCI, DEFAULT_QUALITIES);
  const out = [];

  const badQualities = qualities.filter((q) => !KNOWN_QUALITIES.includes(q));
  if (badQualities.length > 0) {
    return finish([notChecked(`nieznana jakosc ${badQualities.join(', ')} (dozwolone: medium, high)`)], out, []);
  }
  const known = listScenes(env);
  const unknownScenes = scenes.filter((s) => s !== 'all' && !known.includes(s));
  if (unknownScenes.length > 0 || known.length === 0) {
    const detail = known.length === 0 ? 'nie udalo sie odczytac listy scen run.sh' : `nieznana scena ${unknownScenes.join(', ')}`;
    return finish([notChecked(detail)], out, [SCENES_HINT]);
  }
  const selected = scenes.includes('all') ? known : scenes;

  const missing = preflight({ qualities, env, exists: existsSync, listDir: safeList, hasCommit: commitExists });
  out.push(`web_compare lokalnie: sceny ${selected.join(' ')}; jakosci ${qualities.join(' ')}; katalog roboczy ${work}`);
  out.push(`zestaw zmieniasz tak: ${SCENES_HINT}`);
  if (missing.length > 0) {
    return finish(
      missing.map((m) => notChecked(m.powod)),
      out,
      missing.map((m) => m.podpowiedz),
    );
  }
  if (planOnly) {
    out.push('(--plan: nic nie uruchomiono)');
    process.stdout.write(`${out.join('\n')}\n`);
    return 0;
  }

  mkdirSync(work, { recursive: true });
  const logDir = path.join(work, 'logs');
  mkdirSync(logDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');

  const prepStart = Date.now();
  const prep = runTool([BUILD_WEB_SH, work], env);
  const prepVerdict = classifyPrep({ code: prep.status ?? 1, output: prep.stdout });
  writeFileSync(path.join(logDir, `${stamp}-prep.log`), prep.stdout ?? '');
  out.push(`przygotowanie bundla web: ${((Date.now() - prepStart) / 1000).toFixed(1)} s`);
  if (prepVerdict.status !== 'ZIELONA') {
    out.push(`log przygotowania: ${path.join(logDir, `${stamp}-prep.log`)}`);
    return finish([prepVerdict], out, [BUILD_WEB_HINT]);
  }
  const versionText = spawnSync(chromium, ['--version'], { encoding: 'utf8' }).stdout ?? '';
  const browsersJson = path.join(work, 'gra', 'node_modules', 'playwright-core', 'browsers.json');
  const browserNote = chromiumNote(versionText, existsSync(browsersJson) ? readFileSync(browsersJson, 'utf8') : '');
  // A browser other than the pinned one is passed on with the gate prefix (see GATE_NOTE in
  // tools/bramki-przed-push.mjs), so a green gate result names the difference from CI.
  out.push(/orientacyjny/.test(browserNote) ? `UWAGA-BRAMKI: ${browserNote}` : browserNote);

  const runs = [];
  for (const quality of qualities) {
    const runEnv = {
      ...env,
      WEB_COMPARE_SCENES: selected.join(' '),
      WEB_COMPARE_QUALITY: quality,
      WEB_COMPARE_OUT: quality,
      CHROMIUM_PATH: chromium,
      CARGO_BUILD_JOBS: env.CARGO_BUILD_JOBS ?? '2',
      CARGO_TARGET_DIR: env.CARGO_TARGET_DIR ?? path.join(work, 'target'),
    };
    const start = Date.now();
    const result = runTool([RUN_SH, work], runEnv);
    const output = result.stdout ?? '';
    const seconds = ((Date.now() - start) / 1000).toFixed(1);
    writeFileSync(path.join(logDir, `${stamp}-${quality}.log`), output);
    const verdict = classifyRun({ code: result.status ?? 1, output });
    runs.push({ quality, ...verdict });
    out.push(`--- jakosc ${quality}: ${verdict.status}${verdict.powod ? ` (${verdict.powod})` : ''}; czas ${seconds} s; log ${path.join(logDir, `${stamp}-${quality}.log`)}`);
    for (const line of output.split(/\r?\n/).filter((l) => KEEP_LINE.test(l))) {
      out.push(`    ${line}`);
    }
  }
  return finish(runs, out, ['node tools/web-compare-lokalnie.mjs (szczegoly w logu przebiegu)', SCENES_HINT]);
}

const isMain = process.argv[1] !== undefined && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  process.exitCode = main(process.argv.slice(2));
}

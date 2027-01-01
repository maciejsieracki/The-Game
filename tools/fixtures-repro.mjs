// Reproduction of the LOCAL and REPIN renderer fixture generators (topic
// R-CLAUDE-D5-FIXTURES-GENERATORY-RENDERER-20261230, round 3, variant b of K3), and of the five BROWSER
// generators with a recipe (topic R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231, round 4): labels, raster, text,
// textmix, image. A BROWSER recipe runs its generator in the fixture layout (scratch copy of the fixture
// directory, assets linked to the repository, outputs written there). Its node and chromium version fields are
// masked and checked against the pin range (node 22.x, Chromium 141.x); see VERSION_FIELDS and textMasks.
// A BROWSER recipe needs the pinned browser build. This module does not check for it: the guard
// (tools/fixtures-generatory.mjs) leaves these recipes out (`only`) when it is missing, as NOT CHECKED.
//
// Each recipe reproduces the steps written in the fixture directory README (the scratch layout
// $S/{ref,websrc,refscript,out}), runs the generator in a fresh directory outside the repository,
// and compares every output byte for byte with the committed file. Nothing in the repository is
// written: the fixture files are only read, and the web sources come from `git archive` of a
// shallow fetch of the pin (scripts of .github/scripts/web-pins.sh, names from web-pins.tsv).
//
// Red (exit code 1) when: a pin or a dependency cannot be fetched or does not match its pin
// (reported as NOT CHECKED, exit code 2 in the top-level guard); a step fails; the set of
// generated files differs from the recipe list; a generated file differs from the committed one.
// Patches are applied only to scratch copies (battle3d/dynamics_a5_gen.patch).

import { execFile } from 'node:child_process';
import { appendFile, copyFile, cp, mkdir, readFile, readdir, rename, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { createRunTracker } from './sprzatanie-biegu.mjs';

const execFileP = promisify(execFile);

// Work directories of a reproduction run are registered here, so an interrupted run (SIGINT,
// SIGTERM) removes them when the CLI entry installs the abort cleanup. The shared ref cache
// (FIXTURES_REPRO_CACHE, REF_CACHE_DEFAULT) is never created through the tracker and is kept.
export const runTracker = createRunTracker();

// Creates the work directory of one reproduction run (registered with runTracker).
export function makeReproWorkDir() {
  return runTracker.mkTemp('fixtures-repro-');
}

export const REPO_ROOT = fileURLToPath(new URL('../', import.meta.url));
export const THREE_VERSION = '0.169.0';
export const ESBUILD_VERSION = '0.24.0';
// Integrity prefixes recorded in the fixture READMEs (sha512 of the npm tarballs).
const INTEGRITY_PREFIX = { three: 'sha512-Ed906MA3', esbuild: 'sha512-FuLPevCh' };

// Pins by name in .github/scripts/web-pins.tsv. The pin SHA is resolved with web-pins.sh.
export const PIN_NAMES = {
  manifest: 'pin-manifest', // edb8fb56115e9dec0a58614dfb23ca6173d60c9a
  ui3: 'repin-ui3-9b019a7d', // 9b019a7d89090c7491a4c2ad75278a7a60d42a90
  r4: 'repin-r4-07d2fbd7', // 07d2fbd72f758705f8e1d59cc4968027ffbafe75
  newgame: 'newgame-86d510c', // 86d510c667268880414d693532ca012c9310589e
};

// The SHA each name must resolve to (prefix), so that a changed list cannot silently change a recipe.
const PIN_PREFIX = {
  'pin-manifest': 'edb8fb56',
  'repin-ui3-9b019a7d': '9b019a7d',
  'repin-r4-07d2fbd7': '07d2fbd7',
  'newgame-86d510c': '86d510c6',
};

// Browser recipes (round 4) run the generator with the NODE_PATH of the CI job: one directory holding
// playwright (textmix builds its require() path from NODE_PATH, so it must be one path). The browser
// generators import no other package by its bare name: labels takes three from THREE_DIR of the ref.
export const BROWSER_NODE_PATH = process.env.FIXTURES_BROWSER_NODE_PATH ?? '/opt/node22/lib/node_modules';

// versions.txt is written by the browser generators. The node and chromium values are masked and must be
// inside the pin range: node 22.x and Chromium 141.x (chromium-1194). In the userAgent line only the Chrome
// version token is masked and checked against the same range; the rest of the string is compared.
// playwright, font-render-hinting and the other lines are compared byte for byte.
const VERSION_FIELDS = {
  'versions.txt': {
    keys: ['node', 'chromium'],
    range: { node: /^v22\./, chromium: /^141\./ },
    ua: { key: 'userAgent', token: /Chrome\/(\S+)/, range: /^141\./ },
  },
};

// upper.tsv (text recipe): 28 code points that the JS toUpperCase of the pinned Node 22.x (ICU 78.3,
// Unicode 17.0) maps to upper case but the committed table does not list. Measured with node v22.24.0; the
// round 4 operator measured the same 28 with v22.22.0 (ICU 78.3 in both), so the difference is the Unicode
// data of the committed table, not the node patch version. They are excluded by number; exclusionProblems()
// requires the excluded set to equal exactly the set of lines that differ, so any other difference, or a
// stale entry, is red.
const UPPER_EXCLUDED = [
  'a7cf', 'a7d3', 'a7d5',
  '16ebb', '16ebc', '16ebd', '16ebe', '16ebf', '16ec0', '16ec1', '16ec2', '16ec3', '16ec4', '16ec5',
  '16ec6', '16ec7', '16ec8', '16ec9', '16eca', '16ecb', '16ecc', '16ecd', '16ece', '16ecf', '16ed0',
  '16ed1', '16ed2', '16ed3',
];

const ESB = '{ref}/node_modules/.bin/esbuild';
const BUNDLE = ['--bundle', '--platform=node', '--format=esm', '--log-level=warning'];

// Recipes. `files`: inventory entries (relative to the fixtures dir) this recipe covers.
// `copies`: [fixtures-relative source, refscript-relative destination].
// `steps`: run in order; `run` has cwd refscript; `{out}` is the output directory of this recipe,
// `{ref}` the scratch ref directory (three, esbuild). `append`: [fixtures-relative, websrc-relative].
// `patch`: fixtures-relative patch applied to the scratch copy in refscript.
// `outputs`: exact set of generated file names, each compared with the committed file in `dir`.
// `extra`: [refscript-relative, fixtures-relative] bundles compared as well.
export const RECIPES = [
  {
    id: 'camera', dir: 'camera', pin: PIN_NAMES.manifest, klass: 'LOCAL', files: ['camera/gen.ts'],
    copies: [['camera/gen.ts', 'camera_gen.ts']],
    steps: [
      { run: [ESB, 'camera_gen.ts', '--bundle', '--platform=node', '--format=esm', '--outfile=camera_gen.mjs', '--log-level=warning'] },
      { run: ['node', 'camera_gen.mjs', '{out}'] },
    ],
    outputs: ['camera.json'],
  },
  {
    id: 'cities', dir: 'cities', pin: PIN_NAMES.manifest, klass: 'LOCAL', files: ['cities/gen.ts'],
    copies: [['cities/gen.ts', 'cities_gen.ts']],
    steps: [
      { run: [ESB, 'cities_gen.ts', '--bundle', '--platform=node', '--format=esm', '--outfile=cities_gen.mjs', '--log-level=warning', '--alias:three=../ref/node_modules/three'] },
      { run: ['node', 'cities_gen.mjs', '{out}'] },
    ],
    outputs: ['models.json', 'renderer.json'],
  },
  {
    id: 'decor', dir: 'decor', pin: PIN_NAMES.manifest, klass: 'LOCAL', files: ['decor/gen.ts', 'decor/box_sign.mjs'],
    copies: [['decor/gen.ts', 'decor_gen.ts'], ['decor/box_sign.mjs', 'box_sign.mjs']],
    steps: [
      { run: [ESB, 'decor_gen.ts', '--bundle', '--platform=node', '--format=esm', '--outfile=decor_gen.mjs', '--log-level=warning'] },
      { run: ['node', 'decor_gen.mjs', '{out}'] },
      // decor/README.md: `node box_sign.mjs > box_sign.json`
      { run: ['node', 'box_sign.mjs'], stdoutTo: '{out}/box_sign.json' },
    ],
    outputs: ['box_sign.json', 'builders.json', 'geometries.json', 'hashes.json', 'relief.json', 'relief_builders.json', 'riverlod.json'],
  },
  {
    id: 'pick', dir: 'pick', pin: PIN_NAMES.manifest, klass: 'LOCAL', files: ['pick/gen.ts'],
    copies: [['pick/gen.ts', 'gen.ts']],
    steps: [
      { run: [ESB, 'gen.ts', '--bundle', '--platform=node', '--format=esm', '--outfile=gen.mjs'] },
      { run: ['node', 'gen.mjs', '{out}'] },
    ],
    outputs: ['geometry.json', 'golden_pick.json', 'math.json', 'scenes.json'],
  },
  {
    id: 'terrain', dir: 'terrain', pin: PIN_NAMES.manifest, klass: 'LOCAL', files: ['terrain/gen.ts'],
    copies: [['terrain/gen.ts', 'terrain_gen.ts']],
    steps: [
      { run: [ESB, 'terrain_gen.ts', '--bundle', '--platform=node', '--format=esm', '--outfile=terrain_gen.mjs', '--log-level=warning'] },
      { run: ['node', 'terrain_gen.mjs', '{out}'] },
    ],
    outputs: ['color.json', 'map_A-lite.json', 'map_A.json', 'map_B.json', 'map_C.json', 'map_D.json', 'map_E.json', 'map_F.json'],
  },
  {
    id: 'unit_core', dir: 'unit_core', pin: PIN_NAMES.manifest, klass: 'LOCAL', files: ['unit_core/gen.ts'],
    copies: [['unit_core/gen.ts', 'gen.ts'], ['unit_core/build.mjs', 'build.mjs']],
    steps: [
      { run: ['node', 'build.mjs'] },
      { run: ['node', 'gen.mjs', '{out}'] },
    ],
    outputs: ['unit_core.json'],
  },
  {
    id: 'units_braz', dir: 'units_braz', pin: PIN_NAMES.manifest, klass: 'LOCAL', files: ['units_braz/gen.ts'],
    copies: [['units_braz/gen.ts', 'gen.ts'], ['units_braz/build.mjs', 'build.mjs']],
    steps: [{ run: ['node', 'build.mjs'] }, { run: ['node', 'gen.mjs', '{out}'] }],
    outputs: ['units_braz.json'],
  },
  {
    id: 'units_kamien', dir: 'units_kamien', pin: PIN_NAMES.manifest, klass: 'LOCAL', files: ['units_kamien/gen.ts'],
    copies: [['units_kamien/gen.ts', 'gen.ts'], ['units_kamien/build.mjs', 'build.mjs']],
    steps: [{ run: ['node', 'build.mjs'] }, { run: ['node', 'gen.mjs', '{out}'] }],
    outputs: ['units_kamien.json'],
  },
  {
    id: 'units_zelazo', dir: 'units_zelazo', pin: PIN_NAMES.manifest, klass: 'LOCAL', files: ['units_zelazo/gen.ts'],
    copies: [['units_zelazo/gen.ts', 'gen.ts'], ['units_zelazo/build.mjs', 'build.mjs']],
    steps: [{ run: ['node', 'build.mjs'] }, { run: ['node', 'gen.mjs', '{out}'] }],
    outputs: ['units_zelazo.json'],
  },
  {
    id: 'wonders', dir: 'wonders', pin: PIN_NAMES.manifest, klass: 'LOCAL', files: ['wonders/gen.ts'],
    copies: [['wonders/gen.ts', 'wonders_gen.ts']],
    steps: [
      { run: [ESB, 'wonders_gen.ts', '--bundle', '--platform=node', '--format=esm', '--outfile=wonders_gen.mjs', '--log-level=warning'] },
      { run: ['node', 'wonders_gen.mjs', '{out}'] },
    ],
    outputs: ['models.json', 'renderer.json', 'trig.json'],
  },
  {
    id: 'battle3d-siege', dir: 'battle3d', pin: PIN_NAMES.manifest, klass: 'LOCAL',
    files: ['battle3d/gen.ts', 'battle3d/gen.mjs'],
    copies: [['battle3d/gen.ts', 'gen.ts'], ['battle3d/build.mjs', 'build.mjs']],
    steps: [{ run: ['node', 'build.mjs'] }, { run: ['node', 'gen.mjs', '{out}'] }],
    outputs: ['siege_wall.json'],
    maskNode: ['siege_wall.json'],
    extra: [['refscript/gen.mjs', 'battle3d/gen.mjs']],
  },
  {
    id: 'core', dir: 'core', pin: PIN_NAMES.ui3, klass: 'LOCAL', files: ['core/gen.ts'],
    copies: [['core/gen.ts', 'core_gen.ts']],
    steps: [
      { run: [ESB, 'core_gen.ts', '--bundle', '--platform=node', '--format=esm', '--outfile=core_gen.mjs', '--log-level=warning'] },
      { run: ['node', 'core_gen.mjs', '{out}'] },
    ],
    outputs: ['bronze.json', 'fogdim.json', 'hexshape.json', 'hexutil.json', 'mapstyle.json', 'mergedecor.json', 'vitals.json', 'zoomlod.json'],
  },
  {
    id: 'rivers', dir: 'rivers', pin: PIN_NAMES.r4, klass: 'LOCAL', files: ['rivers/gen.ts'],
    copies: [['rivers/gen.ts', 'rivers_gen.ts'], ['rivers/build.mjs', 'build.mjs']],
    steps: [{ run: ['node', 'build.mjs', '{ref}/node_modules/esbuild'] }, { run: ['node', 'rivers_gen.mjs', '{out}'] }],
    outputs: ['rivers.json'],
  },
  {
    id: 'improvements', dir: 'improvements', pin: PIN_NAMES.newgame, klass: 'REPIN', files: ['improvements/gen.ts'],
    copies: [['improvements/gen.ts', 'improvements_gen.ts']],
    append: [['improvements/legacy-export.txt', 'gra/src/render/robloxImprovements.ts']],
    steps: [
      { run: [ESB, 'improvements_gen.ts', '--bundle', '--platform=node', '--format=esm', '--outfile=improvements_gen.mjs', '--log-level=warning'] },
      { run: ['node', 'improvements_gen.mjs', '{out}'] },
    ],
    outputs: ['data.json', 'legacy.json', 'models.json', 'protokeys.json', 'sigs.json'],
  },
  {
    id: 'battle3d-field', dir: 'battle3d', pin: PIN_NAMES.newgame, klass: 'REPIN', files: ['battle3d/gen_field.ts'],
    copies: [['battle3d/gen_field.ts', 'gen_field.ts'], ['battle3d/build_field.mjs', 'build_field.mjs'], ['battle3d/dom_stub.ts', 'dom_stub.ts'], ['battle3d/three_shim.ts', 'three_shim.ts']],
    steps: [{ run: ['node', 'build_field.mjs'] }, { run: ['node', 'gen_field.mjs', '{out}'] }],
    outputs: ['field.json'],
    maskNode: ['field.json'],
  },
  {
    id: 'battle3d-picking', dir: 'battle3d', pin: PIN_NAMES.newgame, klass: 'REPIN', files: ['battle3d/gen_picking.ts'],
    copies: [['battle3d/gen_picking.ts', 'gen_picking.ts'], ['battle3d/build_picking.mjs', 'build_picking.mjs'], ['battle3d/dom_stub.ts', 'dom_stub.ts'], ['battle3d/three_shim.ts', 'three_shim.ts']],
    steps: [{ run: ['node', 'build_picking.mjs'] }, { run: ['node', 'gen_picking.mjs', '{out}'] }],
    outputs: ['picking.json'],
    maskNode: ['picking.json'],
  },
  {
    id: 'battle3d-units', dir: 'battle3d', pin: PIN_NAMES.newgame, klass: 'REPIN', files: ['battle3d/gen_units.ts'],
    copies: [['battle3d/gen_units.ts', 'gen_units.ts'], ['battle3d/build_units.mjs', 'build_units.mjs'], ['battle3d/dom_stub.ts', 'dom_stub.ts'], ['battle3d/three_shim.ts', 'three_shim.ts']],
    steps: [{ run: ['node', 'build_units.mjs'] }, { run: ['node', 'gen_units.mjs', '{out}'] }],
    outputs: ['units.json'],
    maskNode: ['units.json'],
  },
  {
    // The generator without the patch fails with a TypeError (the patch is documented in the README);
    // the patch is applied to the scratch copy only.
    id: 'battle3d-dynamics', dir: 'battle3d', pin: PIN_NAMES.newgame, klass: 'REPIN', files: ['battle3d/gen_dynamics.ts'],
    copies: [['battle3d/gen_dynamics.ts', 'gen_dynamics.ts'], ['battle3d/build_dynamics.mjs', 'build_dynamics.mjs'], ['battle3d/dom_stub.ts', 'dom_stub.ts'], ['battle3d/three_shim.ts', 'three_shim.ts']],
    patch: 'battle3d/dynamics_a5_gen.patch',
    steps: [{ run: ['node', 'build_dynamics.mjs'] }, { run: ['node', 'gen_dynamics.mjs', '{out}'] }],
    outputs: ['dynamics.json'],
    maskNode: ['dynamics.json'],
  },
  {
    id: 'misc-relief', dir: 'misc', pin: PIN_NAMES.newgame, klass: 'REPIN', files: ['misc/gen_relief.ts'],
    copies: [['misc/gen_relief.ts', 'gen_relief.ts'], ['misc/build_relief.mjs', 'build_relief.mjs']],
    steps: [{ run: ['node', 'build_relief.mjs'] }, { run: ['node', 'gen_relief.mjs', '{out}'] }],
    outputs: ['relief_real.json'],
  },
  {
    id: 'misc', dir: 'misc', pin: PIN_NAMES.newgame, klass: 'REPIN', files: ['misc/gen.ts'],
    copies: [['misc/gen.ts', 'gen.ts'], ['misc/build.mjs', 'build.mjs'], ['misc/relief_shim.ts', 'relief_shim.ts']],
    steps: [{ run: ['node', 'build.mjs'] }, { run: ['node', 'gen.mjs', '{out}'] }],
    outputs: ['models.json', 'overlays.json', 'siege.json'],
  },
  {
    // Layout as in city_walls/README.md: the bundle imports ../websrc/gra/src (refscript sibling).
    id: 'city_walls', dir: 'city_walls', pin: PIN_NAMES.r4, klass: 'LOCAL', files: ['city_walls/gen.ts'],
    copies: [['city_walls/gen.ts', 'walls_gen.ts']],
    steps: [
      { run: [ESB, 'walls_gen.ts', '--bundle', '--platform=node', '--format=esm', '--outfile=walls_gen.mjs', '--log-level=warning', '--loader:.png=dataurl', '--loader:.jpg=dataurl', '--loader:.svg=text', '--define:import.meta.env.DEV=false'] },
      { run: ['node', 'walls_gen.mjs', '{out}'] },
    ],
    outputs: ['walls.json'],
  },
  {
    // build.mjs takes the work dir of the web sources (gra/src, gra/data) and the output file.
    id: 'unit_catalog', dir: 'unit_catalog', pin: PIN_NAMES.r4, klass: 'LOCAL', files: ['unit_catalog/gen.ts'],
    copies: [['unit_catalog/gen.ts', 'gen.ts'], ['unit_catalog/build.mjs', 'build.mjs']],
    steps: [{ run: ['node', 'build.mjs', '../websrc', '{out}/unit_catalog.json'] }],
    outputs: ['unit_catalog.json'],
  },
  {
    id: 'wonder_ruins', dir: 'wonder_ruins', pin: PIN_NAMES.r4, klass: 'LOCAL', files: ['wonder_ruins/gen.ts'],
    copies: [['wonder_ruins/gen.ts', 'gen.ts'], ['wonder_ruins/build.mjs', 'build.mjs']],
    steps: [{ run: ['node', 'build.mjs', '../websrc', '{out}/ruins.json'] }],
    outputs: ['ruins.json'],
  },
  // Browser recipes (round 4). `layout: 'fixtures'`: the generator runs in its fixture directory layout
  // (S/layout/rust-port/renderer/tests/fixtures/<dir>, assets linked to the repository) and writes its
  // outputs there. `runIn: 'pin'`: the steps run inside the pin repository (git show of the pin).
  // `outputs` entries ending in '/' mean every file below that directory (ref/, input/).
  {
    id: 'labels', dir: 'labels', pin: PIN_NAMES.manifest, klass: 'BROWSER', layout: 'fixtures', runIn: 'pin',
    files: ['labels/gen.mjs'],
    copies: [['labels/gen.mjs', 'gen.mjs'], ['labels/golden.tsv', 'golden.tsv']],
    env: { THREE_DIR: '{ref}/node_modules/three' },
    steps: [{ run: ['node', '{refscript}/gen.mjs'] }],
    outputs: ['scenes.tsv', 'sweep.tsv', 'layout.tsv', 'anchors.tsv', 'float.tsv', 'consts.tsv', 'versions.txt', 'MANIFEST.sha256', 'ref/'],
    versionFields: VERSION_FIELDS,
  },
  {
    id: 'raster', dir: 'raster', pin: null, klass: 'BROWSER', layout: 'fixtures',
    files: ['raster/gen.mjs'],
    copies: [['raster/gen.mjs', 'gen.mjs']],
    steps: [{ run: ['node', '{refscript}/gen.mjs'] }],
    outputs: ['scenes.tsv', 'colors.tsv', 'versions.txt', 'MANIFEST.sha256', 'ref/'],
    versionFields: VERSION_FIELDS,
  },
  {
    id: 'text', dir: 'text', pin: PIN_NAMES.manifest, klass: 'BROWSER', layout: 'fixtures', runIn: 'pin',
    files: ['text/gen.mjs'],
    copies: [['text/gen.mjs', 'gen.mjs']],
    steps: [{ run: ['node', '{refscript}/gen.mjs'] }],
    outputs: ['scenes.tsv', 'widths.tsv', 'truncate.tsv', 'baselines.tsv', 'fontparse.tsv', 'upper.tsv', 'city_names.txt', 'versions.txt', 'MANIFEST.sha256', 'ref/'],
    versionFields: VERSION_FIELDS,
    // upper.tsv header: "...; node v22.22.0" (the generator writes process.version into the text).
    textMasks: { 'upper.tsv': { pattern: /; node (v\S+)/, range: /^v22\./ } },
    textExclusions: { 'upper.tsv': { keys: UPPER_EXCLUDED } },
  },
  {
    id: 'textmix', dir: 'textmix', pin: null, klass: 'BROWSER', layout: 'fixtures',
    files: ['textmix/gen.mjs'],
    copies: [['textmix/gen.mjs', 'gen.mjs']],
    steps: [{ run: ['node', '{refscript}/gen.mjs'] }],
    outputs: ['scenes.tsv', 'widths.tsv', 'baselines.tsv', 'probes.tsv', 'versions.txt', 'MANIFEST.sha256', 'ref/'],
    versionFields: VERSION_FIELDS,
  },
  {
    id: 'image', dir: 'image', pin: PIN_NAMES.manifest, klass: 'BROWSER', layout: 'fixtures', runIn: 'pin',
    files: ['image/gen.mjs'],
    copies: [['image/gen.mjs', 'gen.mjs']],
    steps: [{ run: ['node', '{refscript}/gen.mjs'] }],
    outputs: ['input/', 'prepare.tsv', 'edge-svgs.tsv', 'scenes.tsv', 'widths.tsv', 'baselines.tsv', 'versions.txt', 'MANIFEST.sha256', 'ref/'],
    versionFields: VERSION_FIELDS,
  },
];

// git without the pin token by default. The pin fetch passes its own env (pinFetchEnv) in opts, which overrides this.
async function git(args, opts = {}) {
  return execFileP('git', args, { maxBuffer: 64 * 1024 * 1024, timeout: 600000, env: withoutPinToken(process.env), ...opts });
}

// Unpacks a pin tarball (from fetchPins) into dir. Runs without the pin token.
export async function extractPin(tarPath, dir) {
  await execFileP('tar', ['-xf', tarPath, '-C', dir], { timeout: 600000, env: withoutPinToken(process.env) });
}

// Resolves a pin name to its full SHA with web-pins.sh and checks the expected prefix. Runs without the pin token.
export async function resolvePin(name, repoRoot = REPO_ROOT) {
  const { stdout } = await execFileP('bash', ['.github/scripts/web-pins.sh', 'sha', name], { cwd: repoRoot, timeout: 60000, env: withoutPinToken(process.env) });
  const sha = stdout.trim();
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error(`pin ${name}: not a full SHA: '${sha}'`);
  if (!sha.startsWith(PIN_PREFIX[name])) throw new Error(`pin ${name}: ${sha} does not start with ${PIN_PREFIX[name]}`);
  return sha;
}

// Name of the environment variable that carries the token for fetching the pins from origin.
// In CI it is set from secrets.GITHUB_TOKEN (tools-testy.yml, job fixtures-generatory); without it the
// fetch runs anonymously, which works only while the repository is public.
export const PIN_TOKEN_ENV = 'FIXTURES_PIN_TOKEN';

// Copy of an environment without the pin token. Used for every child process except the pin fetch
// (generators, npm, tar, git archive), so none of them inherits the token from process.env.
export function withoutPinToken(base = process.env) {
  const env = { ...base };
  delete env[PIN_TOKEN_ENV];
  return env;
}

// Environment for the git commands that fetch a pin. The token travels only in the environment of the
// git process (GIT_CONFIG_* sets http.extraheader): it is not in argv, not in the URL and not written to
// any git config file. GIT_TERMINAL_PROMPT=0 makes git fail at once instead of waiting for a username.
// The entry is appended after any GIT_CONFIG_* entries already in the environment (the runner or a
// wrapper may set some), so they keep their meaning.
export function pinFetchEnv(token = process.env[PIN_TOKEN_ENV], baseEnv = process.env) {
  const env = { ...baseEnv, GIT_TERMINAL_PROMPT: '0' };
  if (token) {
    const basic = Buffer.from(`x-access-token:${token}`).toString('base64');
    const n = Number.parseInt(baseEnv.GIT_CONFIG_COUNT ?? '0', 10) || 0;
    env.GIT_CONFIG_COUNT = String(n + 1);
    env[`GIT_CONFIG_KEY_${n}`] = 'http.extraheader';
    env[`GIT_CONFIG_VALUE_${n}`] = `AUTHORIZATION: Basic ${basic}`;
  }
  return env;
}

// Error for a failed pin fetch. The token value never reaches the message. Without a token the message
// says how to provide one, because the repository may be private.
export function pinFetchError(sha, err, token = process.env[PIN_TOKEN_ENV]) {
  let detail = String(err.stderr || err.message || err).split('\n').find((l) => l.trim()) ?? '';
  if (token) detail = detail.split(token).join('<redacted>');
  const hint = token
    ? `the token in ${PIN_TOKEN_ENV} was refused, or the commit is not reachable with it`
    : `${PIN_TOKEN_ENV} is not set; the repository may be private, so set it to a token that can read it`;
  return new Error(`cannot fetch pin ${sha} from origin (${hint}). git: ${detail.trim()}`);
}

// Shallow-fetches the pins (one fetch of depth 1 per SHA) into a throwaway repository and writes
// `git archive` tarballs of gra/src and gra/data. Returns Map<sha, tarPath>.
// pinCacheDir (optional, CI cache FIXTURES_PIN_CACHE): the tarball of a SHA is kept there under its full
// SHA, so a later run reuses it without the network fetch. A SHA is immutable and the file name is the
// SHA, so a cached tarball is the archive of that commit; an empty or missing file is fetched again.
// Nothing of the pin token goes into the cache (the archive runs without it).
// A hit is a non-empty file that `tar -tf` can list; any other file (empty, or one `tar -tf` rejects) is fetched again. A hit skips the
// `git cat-file -e <sha>^{commit}` check: that check ran before the archive was written into the cache, and
// a cache file is written only after `git archive` of that SHA succeeded. The cache file is written to a
// `.partial` name first and renamed, so an interrupted copy never leaves a file under the final name.
export async function fetchPins(shas, work, repoRoot = REPO_ROOT, pinCacheDir = undefined) {
  const pinRepo = join(work, 'pins');
  await mkdir(pinRepo, { recursive: true });
  await git(['init', '--quiet', pinRepo]);
  const { stdout: url } = await git(['-C', repoRoot, 'remote', 'get-url', 'origin']);
  const tars = new Map();
  const env = pinFetchEnv();
  for (const sha of shas) {
    const tar = join(work, `pin-${sha}.tar`);
    const cached = pinCacheDir ? join(pinCacheDir, `pin-${sha}.tar`) : undefined;
    if (cached && (await isNonEmptyFile(cached)) && (await isReadableTar(cached))) {
      await copyFile(cached, tar);
      tars.set(sha, tar);
      continue;
    }
    try {
      await git(['-C', pinRepo, 'fetch', '--no-tags', '--depth=1', url.trim(), sha], { env });
    } catch (err) {
      throw pinFetchError(sha, err);
    }
    await git(['-C', pinRepo, 'cat-file', '-e', `${sha}^{commit}`]);
    await execFileP('bash', ['-c', `git -C "$1" archive --format=tar "$2" gra/src gra/data > "$3"`, 'bash', pinRepo, sha, tar], { timeout: 600000, env: withoutPinToken(process.env) });
    if (cached) {
      await mkdir(pinCacheDir, { recursive: true });
      const partial = `${cached}.partial`;
      await copyFile(tar, partial);
      await rename(partial, cached);
    }
    tars.set(sha, tar);
  }
  return tars;
}

async function isReadableTar(path) {
  try {
    await execFileP('tar', ['-tf', path], { timeout: 60000, env: withoutPinToken(process.env) });
    return true;
  } catch {
    return false;
  }
}

async function isNonEmptyFile(path) {
  try {
    return (await stat(path)).size > 0;
  } catch {
    return false;
  }
}

// Makes sure the scratch ref directory holds three@0.169.0 and esbuild@0.24.0 with the pinned
// integrity prefixes. `cacheDir` is reused across runs (CI caches it).
export async function prepareRef(cacheDir) {
  const ok = async () => {
    try {
      const lock = JSON.parse(await readFile(join(cacheDir, 'package-lock.json'), 'utf8'));
      const three = JSON.parse(await readFile(join(cacheDir, 'node_modules/three/package.json'), 'utf8'));
      const esb = JSON.parse(await readFile(join(cacheDir, 'node_modules/esbuild/package.json'), 'utf8'));
      return three.version === THREE_VERSION && esb.version === ESBUILD_VERSION
        && lock.packages['node_modules/three'].integrity.startsWith(INTEGRITY_PREFIX.three)
        && lock.packages['node_modules/esbuild'].integrity.startsWith(INTEGRITY_PREFIX.esbuild);
    } catch {
      return false;
    }
  };
  if (!(await ok())) {
    await mkdir(cacheDir, { recursive: true });
    await writeFile(join(cacheDir, 'package.json'), JSON.stringify({ name: 'ref', private: true }));
    await execFileP('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', `three@${THREE_VERSION}`, `esbuild@${ESBUILD_VERSION}`], { cwd: cacheDir, timeout: 300000, env: withoutPinToken(process.env) });
  }
  if (!(await ok())) throw new Error(`ref: three@${THREE_VERSION} / esbuild@${ESBUILD_VERSION} do not match the pinned integrity`);
}

function firstDiff(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i;
  return a.length === b.length ? -1 : n;
}

function expand(s, ctx) {
  return s.replaceAll('{ref}', ctx.ref).replaceAll('{out}', ctx.out).replaceAll('{refscript}', ctx.refscript);
}

// Environment for the generator child processes (recipe steps, including the browser ones). The pin token
// is removed: it is needed only by the git fetch of the pins (pinFetchEnv), never by a generator.
export function generatorEnv(base, nodePath, extraEnv = {}) {
  return { ...withoutPinToken(base), NODE_PATH: nodePath, ...extraEnv };
}

async function runStep(argv, cwd, ctx, stdoutTo, extraEnv = {}) {
  const [cmd0, ...args0] = argv.map((a) => expand(a, ctx));
  const cmd = cmd0 === 'node' ? process.execPath : cmd0;
  try {
    const { stdout } = await execFileP(cmd, args0, {
      cwd,
      timeout: 900000,
      maxBuffer: 512 * 1024 * 1024,
      encoding: 'buffer',
      env: generatorEnv(process.env, ctx.nodePath, extraEnv),
    });
    if (stdoutTo) await writeFile(expand(stdoutTo, ctx), stdout);
  } catch (err) {
    const why = err.stderr ? String(err.stderr).slice(0, 600) : err.message;
    throw new Error(`step failed (${argv.slice(0, 2).join(' ')}): ${why}`);
  }
}

function expandEnv(env, ctx) {
  return Object.fromEntries(Object.entries(env ?? {}).map(([k, v]) => [k, expand(v, ctx)]));
}

// Lists the regular files below dir (recursively), as '/'-separated paths relative to dir, sorted.
// Symbolic links are not listed.
async function listFiles(dir, prefix = '') {
  const found = [];
  for (const entry of await readdir(join(dir, prefix), { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) found.push(...(await listFiles(dir, rel)));
    else if (entry.isFile()) found.push(rel);
  }
  return found.sort();
}

// Expands the recipe outputs: a name ending in '/' is every file below that directory of the committed tree.
async function expandOutputs(outputs, committedDir) {
  const names = [];
  for (const o of outputs) {
    if (o.endsWith('/')) names.push(...(await listFiles(committedDir, o.slice(0, -1))));
    else names.push(o);
  }
  return names.sort();
}

// The browser generators read the bundled fonts from ../../../assets (renderer/assets). The scratch
// layout links that directory to the repository (read only).
async function linkAssets(S, root) {
  const dir = join(S, 'layout', 'rust-port', 'renderer');
  await mkdir(dir, { recursive: true });
  await symlink(join(root, '..', '..', 'assets'), join(dir, 'assets')).catch((err) => {
    if (err.code !== 'EEXIST') throw err;
  });
}

// Masks the value of each listed key ("key value" lines of versions.txt); in the ua line only the Chrome
// version token is replaced.
export function maskVersionLines(text, spec) {
  return text
    .split('\n')
    .map((line) => {
      const sp = line.indexOf(' ');
      if (sp <= 0) return line;
      const key = line.slice(0, sp);
      if (spec.keys.includes(key)) return `${key} <VERSION>`;
      if (spec.ua && key === spec.ua.key) return line.replace(spec.ua.token, (m, v) => m.replace(v, '<VERSION>'));
      return line;
    })
    .join('\n');
}

// Table lines of a text output keyed by their first column (the code point); '#' header lines are not keys.
function keyedLines(text) {
  const map = new Map();
  for (const line of text.split('\n')) {
    if (line && !line.startsWith('#')) map.set(line.split('\t')[0], line);
  }
  return map;
}

// The excluded keys must be exactly the keys whose lines differ (generated against committed, both ways).
export function exclusionProblems(id, name, generated, committed, excluded) {
  const ga = keyedLines(generated);
  const cb = keyedLines(committed);
  const differing = [...new Set([...ga.keys(), ...cb.keys()])].filter((k) => ga.get(k) !== cb.get(k));
  const set = new Set(excluded);
  const unexpected = differing.filter((k) => !set.has(k));
  const stale = excluded.filter((k) => !differing.includes(k));
  // A listed code point must be an addition: present in the generated table, absent from the committed one.
  const notAddition = excluded.filter((k) => differing.includes(k) && !(ga.has(k) && !cb.has(k)));
  const problems = [];
  if (unexpected.length) {
    problems.push(`${id}: ${name} differs at ${unexpected.length} code point(s) not on the exclusion list (first: ${unexpected.slice(0, 5).join(', ')})`);
  }
  if (stale.length) {
    problems.push(`${id}: ${name} exclusion list holds ${stale.length} code point(s) that no longer differ (first: ${stale.slice(0, 5).join(', ')}); remove them`);
  }
  if (notAddition.length) {
    problems.push(`${id}: ${name} exclusion list holds ${notAddition.length} code point(s) that are not an addition of the generator (first: ${notAddition.slice(0, 5).join(', ')})`);
  }
  return problems;
}

// The text without the lines of the excluded keys (header lines are kept).
export function withoutKeys(text, excluded) {
  const set = new Set(excluded);
  return text
    .split('\n')
    .filter((line) => !(line && !line.startsWith('#') && set.has(line.split('\t')[0])))
    .join('\n');
}

// Masks the sha256 of the listed files in a MANIFEST.sha256 ("<sha>  <name>" lines).
function maskManifest(text, files) {
  return text
    .split('\n')
    .map((line) => {
      const hit = files.find((f) => line.endsWith(`  ${f}`));
      return hit ? `<SHA256-MASKED>  ${hit}` : line;
    })
    .join('\n');
}

// Values of the masked fields must be inside the pin range (for example node 22.x, chromium 141.x).
export function versionProblems(id, name, text, spec = {}) {
  const problems = [];
  const range = spec.range ?? {};
  for (const line of text.split('\n')) {
    const sp = line.indexOf(' ');
    if (sp <= 0) continue;
    const key = line.slice(0, sp);
    const value = line.slice(sp + 1);
    if (spec.ua && key === spec.ua.key) {
      const m = value.match(spec.ua.token);
      if (!m) problems.push(`${id}: ${name} ${key} has no Chrome version token`);
      else if (!spec.ua.range.test(m[1])) problems.push(`${id}: ${name} ${key} Chrome version '${m[1]}' is outside the pin (${spec.ua.range})`);
      continue;
    }
    if (range[key] && !range[key].test(value)) {
      problems.push(`${id}: ${name} ${key} '${value}' is outside the pin (${range[key]})`);
    }
  }
  return problems;
}

// Runs one recipe in the scratch tree S (S/ref must exist). Returns { id, ok, problems, compared, ms }.
// `pinRepo`: the repository holding the pin commits (git show of the browser generators; runIn 'pin').
export async function runRecipe(recipe, { S, root, tars, pinRepo }) {
  const t0 = Date.now();
  const problems = [];
  const layout = recipe.layout === 'fixtures';
  const refscript = layout ? join(S, 'layout', 'rust-port', 'renderer', 'tests', 'fixtures', recipe.dir) : join(S, 'refscript');
  const websrc = join(S, 'websrc');
  const out = layout ? refscript : join(S, 'out', recipe.id);
  await rm(refscript, { recursive: true, force: true });
  await rm(websrc, { recursive: true, force: true });
  await rm(out, { recursive: true, force: true });
  await mkdir(refscript, { recursive: true });
  await mkdir(out, { recursive: true });
  await mkdir(websrc, { recursive: true });
  const ctx = {
    ref: join(S, 'ref'),
    out,
    refscript,
    nodePath: layout ? BROWSER_NODE_PATH : join(S, 'ref', 'node_modules'),
    pinRepo,
  };
  let compared = [];
  try {
    if (recipe.pin) await extractPin(tars.get(recipe.pinSha), websrc);
    if (layout) await linkAssets(S, root);
    else await runStepsLinks(S, refscript);
    for (const [from, to] of recipe.copies) await cp(join(root, from), join(refscript, to));
    for (const [from, to] of recipe.append ?? []) {
      await appendFile(join(websrc, to), await readFile(join(root, from)));
    }
    if (recipe.patch) {
      await runStep(['patch', '-p1', '--forward', '-i', join(root, recipe.patch)], refscript, ctx);
    }
    const stepCwd = recipe.runIn === 'pin' ? ctx.pinRepo : refscript;
    const stepEnv = expandEnv(recipe.env, ctx);
    for (const step of recipe.steps) {
      await runStep(step.run, stepCwd, ctx, step.stdoutTo, stepEnv);
    }
    // Copies of inputs (generator, pinned golden file) are not outputs: they are excluded from the set.
    const copied = new Set((recipe.copies ?? []).map(([, to]) => to));
    const generated = (await listFiles(out)).filter((f) => !copied.has(f));
    const expected = await expandOutputs(recipe.outputs, join(root, recipe.dir));
    if (generated.join('\n') !== expected.join('\n')) {
      problems.push(`${recipe.id}: output set differs (generated ${generated.join(', ') || 'none'}; expected ${expected.join(', ')})`);
    }
    const vf = recipe.versionFields ?? {};
    const maskedNames = [...Object.keys(vf), ...Object.keys(recipe.textMasks ?? {}), ...Object.keys(recipe.textExclusions ?? {})];
    for (const name of expected) {
      if (!generated.includes(name)) continue;
      let a = await readFile(join(out, name));
      let b = await readFile(join(root, recipe.dir, name));
      if (vf[name]) {
        // Masked version fields; the masked values are checked against the pin range first.
        problems.push(...versionProblems(recipe.id, name, a.toString('latin1'), vf[name]));
        a = Buffer.from(maskVersionLines(a.toString('latin1'), vf[name]), 'latin1');
        b = Buffer.from(maskVersionLines(b.toString('latin1'), vf[name]), 'latin1');
      } else if (name === 'MANIFEST.sha256' && maskedNames.length > 0) {
        // The manifest holds the sha256 of the masked files: their lines are masked as well.
        a = Buffer.from(maskManifest(a.toString('latin1'), maskedNames), 'latin1');
        b = Buffer.from(maskManifest(b.toString('latin1'), maskedNames), 'latin1');
      } else if (recipe.textMasks?.[name]) {
        // One version value inside a text file (a header line): masked, and checked against the pin range.
        const { pattern, range } = recipe.textMasks[name];
        const ma = a.toString('latin1').match(pattern);
        const mb = b.toString('latin1').match(pattern);
        if (!ma) problems.push(`${recipe.id}: ${name} has no version field matching ${pattern}`);
        else if (range && !range.test(ma[1])) problems.push(`${recipe.id}: ${name} version '${ma[1]}' is outside the pin (${range})`);
        a = Buffer.from(a.toString('latin1').replace(pattern, (m, v) => m.replace(v, '<VERSION>')), 'latin1');
        b = Buffer.from(b.toString('latin1').replace(pattern, (m, v) => m.replace(v, '<VERSION>')), 'latin1');
        if (!mb) problems.push(`${recipe.dir}/${name}: committed file has no version field matching ${pattern}`);
      } else if ((recipe.maskNode ?? []).includes(name)) {
        // Only the node version string is masked (the same rule as the CI generators' JSON_VERSIONS).
        a = Buffer.from(a.toString('latin1').replace(/"node":"[^"]*"/g, '"node":"<VERSION>"'), 'latin1');
        b = Buffer.from(b.toString('latin1').replace(/"node":"[^"]*"/g, '"node":"<VERSION>"'), 'latin1');
      }
      if (recipe.textExclusions?.[name]) {
        // Listed code points (ICU data, see UPPER_EXCLUDED) are left out of both sides; any other difference is red.
        const keys = recipe.textExclusions[name].keys;
        const sa = a.toString('latin1');
        const sb = b.toString('latin1');
        problems.push(...exclusionProblems(recipe.id, name, sa, sb, keys));
        a = Buffer.from(withoutKeys(sa, keys), 'latin1');
        b = Buffer.from(withoutKeys(sb, keys), 'latin1');
      }
      if (!a.equals(b)) problems.push(`${recipe.dir}/${name}: differs from the generator output at byte ${firstDiff(a, b)}`);
      else compared.push(name);
    }
    for (const [from, to] of recipe.extra ?? []) {
      const a = await readFile(join(S, from));
      const b = await readFile(join(root, to));
      if (!a.equals(b)) problems.push(`${to}: bundle differs from the one built here at byte ${firstDiff(a, b)}`);
      else compared.push(`${to} (bundle)`);
    }
  } catch (err) {
    problems.push(`${recipe.id}: ${err.message}`);
  } finally {
    await rm(refscript, { recursive: true, force: true });
    await rm(websrc, { recursive: true, force: true });
    await rm(out, { recursive: true, force: true });
  }
  return { id: recipe.id, ok: problems.length === 0, problems, compared, ms: Date.now() - t0 };
}

// node_modules links, as in the README layouts: refscript/node_modules and S/node_modules.
async function runStepsLinks(S, refscript) {
  await symlink(join(S, 'ref', 'node_modules'), join(refscript, 'node_modules'));
  await symlink(join(S, 'ref', 'node_modules'), join(S, 'node_modules')).catch(() => {});
}

// Runs the recipes. Throws Error with `.unavailable = true` when a pin or the dependencies cannot be
// prepared (the caller reports NOT CHECKED). Returns { ok, problems, results }.
export async function runReproduction({ root, only, work, cacheDir, pinCacheDir, repoRoot = REPO_ROOT } = {}) {
  const ownWork = work === undefined;
  const W = ownWork ? makeReproWorkDir() : work;
  const S = join(W, 'S');
  const results = [];
  try {
    const recipes = RECIPES.filter((r) => !only || only.includes(r.id));
    if (only && recipes.length !== only.length) {
      throw new Error(`unknown recipe in --only: ${only.filter((id) => !RECIPES.some((r) => r.id === id)).join(', ')}`);
    }
    let shas;
    try {
      const names = [...new Set(recipes.map((r) => r.pin).filter(Boolean))];
      const resolved = new Map();
      for (const name of names) resolved.set(name, await resolvePin(name, repoRoot));
      shas = resolved;
    } catch (err) {
      err.unavailable = true;
      err.message = `pin not available: ${err.message}`;
      throw err;
    }
    let tars;
    try {
      tars = shas.size > 0 ? await fetchPins([...new Set(shas.values())], W, repoRoot, pinCacheDir) : new Map();
    } catch (err) {
      err.unavailable = true;
      err.message = `pin fetch failed: ${err.message.split('\n')[0]}`;
      throw err;
    }
    try {
      await mkdir(S, { recursive: true });
      await prepareRef(cacheDir ?? join(W, 'ref-cache'));
      await cp(cacheDir ?? join(W, 'ref-cache'), join(S, 'ref'), { recursive: true });
    } catch (err) {
      err.unavailable = true;
      err.message = `dependencies not available: ${err.message.split('\n')[0]}`;
      throw err;
    }
    for (const recipe of recipes) {
      const pinSha = recipe.pin ? shas.get(recipe.pin) : undefined;
      const r = await runRecipe({ ...recipe, pinSha }, { S, root, tars, pinRepo: join(W, 'pins') });
      results.push(r);
    }
    const problems = results.flatMap((r) => r.problems);
    return { ok: problems.length === 0, problems, results };
  } finally {
    await rm(join(S, 'ref'), { recursive: true, force: true });
    if (ownWork) await rm(W, { recursive: true, force: true });
  }
}

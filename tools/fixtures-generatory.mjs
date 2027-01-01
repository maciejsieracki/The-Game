// Guard for the generators of the renderer test fixtures
// (topic R-CLAUDE-D5-FIXTURES-GENERATORY-RENDERER-20261230, Rejestr D5 poz. 83).
//
// Two checks:
//  1. Inventory: every script file (.mjs .cjs .js .ts .mts .sh .py) under
//     rust-port/renderer/tests/fixtures must be listed either in INVENTORY (a generator, whatever
//     its name: box_sign.mjs is one) or in HELPERS (bundler, shim or mutation runner, which writes
//     no committed fixture). A script in neither list is red, so a new generator is red even when
//     its name does not match gen*. Every listed file must exist. Each generator states its class
//     (see CLASSES) and why a generator of a class other than CI is not run here.
//  2. Reproduction: every generator of class CI is run into a fresh directory outside the
//     repository, and each output file is compared byte for byte with the committed fixture.
//     The only bytes masked before the comparison are the node and V8 version strings listed
//     in CI_GENERATORS (versionPatterns). A generator that fails, or writes a different set of
//     files, is red. The fixtures tree is hashed before and after the run; any change is red.
//
// Round 3 (variant b): the LOCAL and REPIN generators are reproduced by tools/fixtures-repro.mjs
// (shallow fetch of the web pins, scratch layout of the fixture READMEs, byte-for-byte comparison).
// Round 4: five BROWSER generators (labels, raster, text, textmix, image) are reproduced by recipes of
// tools/fixtures-repro.mjs with the pinned Chromium (chromium-1194, playwright 1.56.1). Their node and
// chromium version fields are masked and checked against the pin range. The other eleven BROWSER
// generators have no recipe yet: they are OPEN, listed with their reason, and do not change the exit code.
//
// Exit codes: 0 green (every recipe reproduced byte for byte; OPEN generators are listed, not errors);
// 1 red (a problem was found); 2 not checked (NOT CHECKED: a pin or a dependency of a recipe is
// missing, or the network is down; this is never reported as green, and CI fails on it).
// Without the pinned browser build (PLAYWRIGHT_BROWSERS_PATH/chromium-1194) the BROWSER recipes are not
// started: they are reported as NOT CHECKED with the reason, the other recipes still run, and the exit
// code is 2, or 1 when another problem was found.
//
// Usage (from the repository root): node tools/fixtures-generatory.mjs
// Optional: FIXTURES_REPRO_CACHE=<dir> keeps the three/esbuild install between runs (CI cache).
// Optional: FIXTURES_PIN_CACHE=<dir> keeps the pinned web sources (one tarball per full SHA) between runs (CI cache).

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { installAbortCleanup } from './sprzatanie-biegu.mjs';
import { RECIPES, runReproduction, runTracker, withoutPinToken } from './fixtures-repro.mjs';

const execFileP = promisify(execFile);

export const REF_CACHE_DEFAULT = join(tmpdir(), 'fixtures-repro-ref-cache');

export const FIXTURES_DIR = fileURLToPath(new URL('../rust-port/renderer/tests/fixtures/', import.meta.url));

// npm package three@0.169.0 (the version used by the geom generator). The tarball sha256 is
// the one recorded in geom/PROVENANCE.md.
export const THREE_TGZ_SHA256 = 'c86d0937570fb425d981e156ddf919c43dbc45d4e91fd7c8dd0de56723b3ec71';

export const CLASSES = {
  CI: 'reproduced byte for byte by this guard in CI',
  LOCAL: 'reproduced byte for byte by tools/fixtures-repro.mjs in CI (git archive of the web pin named in the README)',
  REPIN: 'reproduced byte for byte by tools/fixtures-repro.mjs in CI at the re-pin (origin/main 86d510c66, and for dynamics also the documented patch, applied to a scratch copy); does not reproduce at the pin named in the gen.ts header',
  BROWSER: 'needs headless Chromium at a pinned version (chromium-1194 / playwright 1.56.1); reproduced by tools/fixtures-repro.mjs in CI when it has a recipe (round 4: labels, raster, text, textmix, image), otherwise OPEN (not run, listed at the end of the run)',
};

// Full inventory of generators: the 37 gen*.* files plus decor/box_sign.mjs (38 files).
export const INVENTORY = [
  { file: 'atlas/gen.sh', klass: 'BROWSER', reason: 'bash runner; needs git archive edb8fb56, esbuild, three and headless Chromium 141' },
  { file: 'atlas/gen.ts', klass: 'BROWSER', reason: 'bundled by gen.sh; needs Chromium 141 and the web pin' },
  { file: 'atlas/gen_gl.mjs', klass: 'BROWSER', reason: 'WebGL2 reference in headless Chromium 141 (Playwright 1.56.1)' },
  { file: 'battle3d/gen.mjs', klass: 'LOCAL', reason: 'bundle of battle3d/gen.ts (build.mjs); byte-identical at edb8fb56 with the README layout' },
  { file: 'battle3d/gen.ts', klass: 'LOCAL', reason: 'battle3d part 1; siege_wall.json identical at edb8fb56' },
  { file: 'battle3d/gen_dynamics.ts', klass: 'REPIN', reason: 'dynamics.json identical at origin/main 86d510c66 with dynamics_a5_gen.patch applied; differs at edb8fb56 (directory README)' },
  { file: 'battle3d/gen_field.ts', klass: 'REPIN', reason: 'field.json identical at origin/main 86d510c66; differs at edb8fb56 (directory README)' },
  { file: 'battle3d/gen_picking.ts', klass: 'REPIN', reason: 'picking.json identical at origin/main 86d510c66; differs at edb8fb56 (directory README)' },
  { file: 'battle3d/gen_units.ts', klass: 'REPIN', reason: 'units.json identical at origin/main 86d510c66; differs at edb8fb56 (directory README)' },
  { file: 'camera/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; 1/1 output identical' },
  { file: 'cities/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; 2/2 outputs identical' },
  { file: 'cities_revolt/gen_sprite.mjs', klass: 'BROWSER', reason: 'node driver of gen_sprite.ts: launches headless Chromium (playwright-core, CHROMIUM_PATH) and writes sprite_vectors.json; not installed here' },
  { file: 'cities_revolt/gen_sprite.ts', klass: 'BROWSER', reason: 'browser half, bundled by gen_sprite.mjs and run in headless Chromium (real 2D canvas) on the pin 07d2fbd72' },
  { file: 'city_walls/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin 07d2fbd72 (render/cities.ts, three@0.169.0); walls.json; 1/1 output identical' },
  { file: 'cityoverlay/gen.mjs', klass: 'BROWSER', reason: 'node half of the browser pair; Chromium 141 canvases' },
  { file: 'cityoverlay/gen.ts', klass: 'BROWSER', reason: 'browser half, executed in headless Chromium 141' },
  { file: 'core/gen.ts', klass: 'LOCAL', reason: 'web pin 9b019a7d8; 8/8 outputs identical' },
  { file: 'decor/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; 6/6 outputs identical (the 7th recipe output, box_sign.json, is written by box_sign.mjs)' },
  { file: 'decor/box_sign.mjs', klass: 'LOCAL', reason: 'node only, three@0.169.0 from the recipe scratch dir; writes decor/box_sign.json (README: node box_sign.mjs > box_sign.json); 1/1 output identical' },
  { file: 'geom/gen_fixtures.mjs', klass: 'CI', reason: 'node only; three@0.169.0 tarball from npm, sha256 pinned' },
  { file: 'image/gen.mjs', klass: 'BROWSER', reason: 'Chromium Canvas 2D with bundled fonts; reads gra/src assets; reproduced by recipe image (round 4, CI)' },
  { file: 'improvements/gen.ts', klass: 'REPIN', reason: 'at edb8fb56 without legacy-export.txt 2 of 4 outputs differ; 5/5 identical at origin/main 86d510c66 with the legacy-export line appended (directory README)' },
  { file: 'jsmath/gen.mjs', klass: 'CI', reason: 'node only; version fields node and v8 masked; 12/12 .bin identical' },
  { file: 'jsnum/gen_to_fixed.mjs', klass: 'CI', reason: 'node only; header line (version) masked; case lines identical' },
  { file: 'labels/gen.mjs', klass: 'BROWSER', reason: 'DOM/CSS laid out in headless Chromium 141; reproduced by recipe labels (round 4, CI)' },
  { file: 'large_maps/gen.mjs', klass: 'BROWSER', reason: 'node driver of gen_entry.ts: esbuild bundle, then the web buildScene of pin 07d2fbd72 runs in headless Chromium (playwright-core, SwiftShader, CHROMIUM_PATH); writes vectors.json (sha256 in large_maps/README.md); not installed here' },
  { file: 'large_maps/gen_entry.ts', klass: 'BROWSER', reason: 'browser half, bundled by large_maps/gen.mjs next to the pin sources (gra/src) and run in headless Chromium; calls buildScene unchanged' },
  { file: 'misc/gen.ts', klass: 'REPIN', reason: 'at origin/main 86d510c66 models.json, overlays.json and siege.json identical (measured in round 3); at edb8fb56 overlays.json differs (tint opacity)' },
  { file: 'misc/gen_relief.ts', klass: 'REPIN', reason: 'relief_real.json identical at origin/main 86d510c66 (directory README: re-pinned)' },
  { file: 'overlay/gen.mjs', klass: 'BROWSER', reason: 'node half of the browser pair; Chromium 141' },
  { file: 'overlay/gen.ts', klass: 'BROWSER', reason: 'browser half, executed in headless Chromium 141' },
  { file: 'pick/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; 4/4 outputs identical' },
  { file: 'raster/gen.mjs', klass: 'BROWSER', reason: 'Canvas 2D in headless Chromium (--disable-gpu); reproduced by recipe raster (round 4, CI)' },
  { file: 'rivers/gen.ts', klass: 'LOCAL', reason: 'web pin 07d2fbd72 (build.mjs, gen.ts copied as rivers_gen.ts); rivers.json identical' },
  { file: 'terrain/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; 8/8 outputs identical' },
  { file: 'text/gen.mjs', klass: 'BROWSER', reason: 'Canvas 2D with bundled fonts in headless Chromium 141; reproduced by recipe text (round 4, CI)' },
  { file: 'textmix/gen.mjs', klass: 'BROWSER', reason: 'Canvas 2D with bundled fonts and emoji in headless Chromium 141; reproduced by recipe textmix (round 4, CI)' },
  { file: 'unit_core/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; unit_core.json identical' },
  { file: 'unit_catalog/gen.ts', klass: 'LOCAL', reason: 'bundled by unit_catalog/build.mjs against the web pin 07d2fbd72 (render/units.ts UnitRenderer.sync); unit_catalog.json' },
  { file: 'unit_core/gen_trig.mjs', klass: 'CI', reason: 'node only; version fields node and v8 masked; trig.json otherwise identical' },
  { file: 'units_braz/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; units_braz.json identical (matches its .sha256)' },
  { file: 'units_kamien/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; 1/1 output identical' },
  { file: 'units_zelazo/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; 1/1 output identical' },
  { file: 'wonder_ruins/gen.ts', klass: 'LOCAL', reason: 'bundled by wonder_ruins/build.mjs against the web pin 07d2fbd72 (render/wonderRenderer.ts WonderRenderer.sync); ruins.json' },
  { file: 'wonders/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; 3/3 outputs identical' },
];

// Pin of the browser generators (overlay/README.md, labels, image, text, raster: Chromium 141.0.7390.37
// from playwright 1.56.1, installed as chromium-1194). Not installed by this guard.
export const BROWSER_PIN = {
  playwright: '1.56.1',
  chromium: '141.0.7390.37',
  build: 'chromium-1194',
};

// The BROWSER entries of the inventory (16 generators; 5 of them have a recipe in tools/fixtures-repro.mjs).
export function browserEntries(inventory = INVENTORY) {
  return inventory.filter((e) => e.klass === 'BROWSER');
}

// BROWSER generators with no recipe yet (OPEN): listed at the end of the run with their reason, not an error.
export function openBrowserEntries(recipes = RECIPES, inventory = INVENTORY) {
  const covered = new Set(recipes.flatMap((r) => r.files));
  return browserEntries(inventory).filter((e) => !covered.has(e.file));
}

// Recipe ids to run: all of them (undefined), or only the non-BROWSER ones when the browser pin is missing.
export function recipeSelection(browserProblems, recipes = RECIPES) {
  return browserProblems.length === 0 ? undefined : recipes.filter((r) => r.klass !== 'BROWSER').map((r) => r.id);
}

// Counts the BROWSER generators that have a recipe by the result of that recipe: reproduced (ok result),
// failed (a result that is not ok), not checked (no result: the recipe did not run).
export function browserCounts(results, recipes = RECIPES) {
  const counts = { reproduced: 0, failed: 0, notChecked: 0 };
  for (const recipe of recipes.filter((r) => r.klass === 'BROWSER')) {
    const result = results.find((r) => r.id === recipe.id);
    const key = !result ? 'notChecked' : result.ok ? 'reproduced' : 'failed';
    counts[key] += recipe.files.length;
  }
  return counts;
}

// Preflight of the browser pin: returns the list of problems (empty = the pinned build directory exists).
// It checks only the presence of the build directory; the generators are not run here.
export async function checkBrowserPrereqs(browsersPath = process.env.PLAYWRIGHT_BROWSERS_PATH) {
  if (!browsersPath) {
    return [`PLAYWRIGHT_BROWSERS_PATH is not set (need ${BROWSER_PIN.build} of playwright ${BROWSER_PIN.playwright})`];
  }
  const dir = join(browsersPath, BROWSER_PIN.build);
  const isDir = await stat(dir).then((s) => s.isDirectory(), () => false);
  return isDir ? [] : [`${BROWSER_PIN.build} not found in ${browsersPath} (playwright ${BROWSER_PIN.playwright})`];
}

// Script files under the fixtures directory that are NOT generators: esbuild bundlers, stubs
// that the documented bundles import, and mutation runners (they edit a Rust source under src/
// and restore it; they write no committed fixture). Every entry states its role.
export const HELPERS = [
  { file: 'battle3d/build.mjs', role: 'BUNDLER', reason: 'esbuild entry of battle3d/gen.ts; writes gen.mjs (bundle)' },
  { file: 'battle3d/build_dynamics.mjs', role: 'BUNDLER', reason: 'esbuild entry of battle3d/gen_dynamics.ts; writes a bundle' },
  { file: 'battle3d/build_field.mjs', role: 'BUNDLER', reason: 'esbuild entry of battle3d/gen_field.ts; writes a bundle' },
  { file: 'battle3d/build_picking.mjs', role: 'BUNDLER', reason: 'esbuild entry of battle3d/gen_picking.ts; writes a bundle' },
  { file: 'battle3d/build_units.mjs', role: 'BUNDLER', reason: 'esbuild entry of battle3d/gen_units.ts; writes a bundle' },
  { file: 'battle3d/dom_stub.ts', role: 'SHIM', reason: 'DOM stub imported by the battle3d bundles' },
  { file: 'battle3d/three_shim.ts', role: 'SHIM', reason: 'three with WebGLRenderer replaced by an inert recorder; imported by the battle3d bundles' },
  { file: 'battle3d/mutate.py', role: 'MUTATION', reason: 'mutation run on src/battle/siege_wall.rs; restores the source' },
  { file: 'battle3d/mutate_dynamics.py', role: 'MUTATION', reason: 'mutation run on the dynamics Rust source; restores the source' },
  { file: 'battle3d/mutate_field.py', role: 'MUTATION', reason: 'mutation run on src/battle/field.rs; restores the source' },
  { file: 'battle3d/mutate_picking.py', role: 'MUTATION', reason: 'mutation run on the picking Rust source; restores the source' },
  { file: 'battle3d/mutate_units.py', role: 'MUTATION', reason: 'mutation run on src/battle/units.rs; restores the source' },
  { file: 'misc/build.mjs', role: 'BUNDLER', reason: 'esbuild entry of misc/gen.ts; writes a bundle' },
  { file: 'misc/build_relief.mjs', role: 'BUNDLER', reason: 'esbuild entry of misc/gen_relief.ts; writes a bundle' },
  { file: 'misc/relief_shim.ts', role: 'SHIM', reason: 'shim used by the bundlers misc/build.mjs and misc/build_relief.mjs' },
  { file: 'rivers/build.mjs', role: 'BUNDLER', reason: 'esbuild entry of rivers/gen.ts (copied as rivers_gen.ts); writes a bundle' },
  { file: 'units_braz/build.mjs', role: 'BUNDLER', reason: 'esbuild entry of units_braz/gen.ts; writes a bundle' },
  { file: 'units_kamien/build.mjs', role: 'BUNDLER', reason: 'esbuild entry of units_kamien/gen.ts; writes a bundle' },
  { file: 'units_zelazo/build.mjs', role: 'BUNDLER', reason: 'esbuild entry of units_zelazo/gen.ts; writes a bundle' },
  { file: 'unit_core/build.mjs', role: 'BUNDLER', reason: 'esbuild entry of unit_core/gen.ts; writes a bundle' },
  { file: 'unit_catalog/build.mjs', role: 'BUNDLER', reason: 'esbuild entry of unit_catalog/gen.ts (web sources of the pin in the work dir); bundles it and runs the bundle with the output path' },
  { file: 'wonder_ruins/build.mjs', role: 'BUNDLER', reason: 'esbuild entry of wonder_ruins/gen.ts (web sources of the pin in the work dir); bundles it and runs the bundle with the output path' },
];

// Version strings are the only bytes masked before a comparison. Each entry is [regex, replacement].
const JSON_VERSIONS = [
  [/"node"\s*:\s*"[^"]*"/g, '"node":"<VERSION>"'],
  [/"v8"\s*:\s*"[^"]*"/g, '"v8":"<VERSION>"'],
];

// Generators run by this guard. `outputs` selects the committed files the generator must write;
// the set must match exactly. `stdoutTo`: the generator writes its output to stdout.
export const CI_GENERATORS = [
  {
    id: 'jsmath/gen',
    dir: 'jsmath',
    script: 'gen.mjs',
    args: (out) => [out],
    outputs: (name) => name.endsWith('.bin') || name === 'manifest.json',
    versionPatterns: { 'manifest.json': JSON_VERSIONS },
  },
  {
    id: 'unit_core/gen_trig',
    dir: 'unit_core',
    script: 'gen_trig.mjs',
    args: (out) => [out],
    outputs: (name) => name === 'trig.json',
    versionPatterns: { 'trig.json': JSON_VERSIONS },
  },
  {
    id: 'jsnum/gen_to_fixed',
    dir: 'jsnum',
    script: 'gen_to_fixed.mjs',
    stdoutTo: 'to_fixed.txt',
    args: () => [],
    outputs: (name) => name === 'to_fixed.txt',
    versionPatterns: { 'to_fixed.txt': [[/^# node [^\n]*$/m, '# <VERSION>']] },
  },
  {
    id: 'geom/gen_fixtures',
    dir: 'geom',
    script: 'gen_fixtures.mjs',
    args: (out, ctx) => [ctx.threeRoot, out],
    needsThree: true,
    outputs: (name) => name.endsWith('.json'),
    versionPatterns: {},
  },
];

// Script files, whatever their name: a generator outside the gen*.* pattern (decor/box_sign.mjs)
// must be found as well.
const SCRIPT_EXT = /\.(mjs|cjs|js|mts|ts|sh|py)$/;

// Lists every script file under the root, as '/'-separated paths relative to it.
export async function scanScripts(root) {
  const found = [];
  async function walk(dirAbs) {
    for (const entry of await readdir(dirAbs, { withFileTypes: true })) {
      const abs = join(dirAbs, entry.name);
      if (entry.isDirectory()) await walk(abs);
      else if (entry.isFile() && SCRIPT_EXT.test(entry.name)) {
        found.push(relative(root, abs).split(sep).join('/'));
      }
    }
  }
  await walk(root);
  return found.sort();
}

// Inventory check. Returns the list of problems (empty when every script is classified and every
// classified file exists). `count` = script files found; `listed` = INVENTORY + HELPERS entries.
export async function checkInventory(root = FIXTURES_DIR) {
  const problems = [];
  const listed = [...INVENTORY.map((e) => e.file), ...HELPERS.map((e) => e.file)];
  for (const f of new Set(listed.filter((f, i) => listed.indexOf(f) !== i))) {
    problems.push(`inventory lists ${f} twice`);
  }
  for (const e of INVENTORY) {
    if (!CLASSES[e.klass]) problems.push(`${e.file}: unknown class ${e.klass}`);
  }
  const scanned = await scanScripts(root);
  const listedSet = new Set(listed);
  const scannedSet = new Set(scanned);
  for (const f of scanned) {
    if (!listedSet.has(f)) problems.push(`script not in inventory or helpers (add it to tools/fixtures-generatory.mjs): ${f}`);
  }
  for (const f of listed) {
    if (!scannedSet.has(f)) problems.push(`inventory entry has no file: ${f}`);
  }
  return { problems, count: scanned.length, listed: listed.length };
}

// sha256 of every file under the root, keyed by '/'-separated relative path.
export async function snapshotTree(root) {
  const map = new Map();
  async function walk(dirAbs) {
    for (const entry of await readdir(dirAbs, { withFileTypes: true })) {
      const abs = join(dirAbs, entry.name);
      if (entry.isDirectory()) await walk(abs);
      else if (entry.isFile()) {
        const h = createHash('sha256').update(await readFile(abs)).digest('hex');
        map.set(relative(root, abs).split(sep).join('/'), h);
      }
    }
  }
  await walk(root);
  return map;
}

function changedKeys(before, after) {
  const changed = [];
  for (const [k, v] of before) if (after.get(k) !== v) changed.push(k);
  for (const k of after.keys()) if (!before.has(k)) changed.push(k);
  return changed;
}

// Returns the unpacked three@0.169.0 package root (tarball sha256 checked against the pin). The
// tarball is kept in cacheDir (the same cache as tools/fixtures-repro.mjs, FIXTURES_REPRO_CACHE);
// it is downloaded with npm pack only when it is not there yet.
export async function fetchThree(workDir, cacheDir) {
  const packDir = join(workDir, 'three-pack');
  await mkdir(packDir, { recursive: true });
  const dest = cacheDir ?? packDir;
  const tgz = join(dest, 'three-0.169.0.tgz');
  const cached = await stat(tgz).then(() => true, () => false);
  if (!cached) {
    await mkdir(dest, { recursive: true });
    await execFileP('npm', ['pack', 'three@0.169.0', '--pack-destination', dest, '--silent'], {
      cwd: dest,
      timeout: 180000,
      env: withoutPinToken(process.env),
    });
  }
  const sha = createHash('sha256').update(await readFile(tgz)).digest('hex');
  if (sha !== THREE_TGZ_SHA256) throw new Error(`three tarball sha256 ${sha} differs from the pin`);
  await execFileP('tar', ['-xzf', tgz, '-C', packDir], { timeout: 60000, env: withoutPinToken(process.env) });
  return join(packDir, 'package');
}

function maskVersions(text, patterns) {
  return patterns.reduce((s, [re, to]) => s.replace(re, to), text);
}

function firstDiff(a, b) {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a[i] !== b[i]) return i;
  return a.length === b.length ? -1 : n;
}

// Runs one CI generator into a fresh directory under workDir and compares its outputs with the
// committed fixtures.
async function runGenerator(gen, root, workDir, ctx) {
  const problems = [];
  const dirAbs = join(root, gen.dir);
  const outDir = await mkdtemp(join(workDir, `${gen.id.replace(/\W/g, '_')}-`));
  let stdout;
  try {
    const res = await execFileP(process.execPath, [join(dirAbs, gen.script), ...gen.args(outDir, ctx)], {
      cwd: outDir,
      timeout: 300000,
      maxBuffer: 512 * 1024 * 1024,
      encoding: 'buffer',
      env: withoutPinToken(process.env),
    });
    stdout = res.stdout;
  } catch (err) {
    const why = err.stderr ? String(err.stderr).slice(0, 400) : err.message;
    return { id: gen.id, ok: false, problems: [`${gen.id}: generator failed: ${why}`], compared: [] };
  }
  if (gen.stdoutTo) await writeFile(join(outDir, gen.stdoutTo), stdout);

  const committed = (await readdir(dirAbs)).filter(gen.outputs).sort();
  const generated = (await readdir(outDir)).filter(gen.outputs).sort();
  if (generated.length === 0) problems.push(`${gen.id}: wrote no output (a generator that writes nothing is not green)`);
  if (committed.join('\n') !== generated.join('\n')) {
    problems.push(`${gen.id}: output set differs (committed ${committed.length}, generated ${generated.length})`);
  }
  for (const name of committed) {
    if (!generated.includes(name)) continue;
    const a = await readFile(join(outDir, name));
    const b = await readFile(join(dirAbs, name));
    const patterns = gen.versionPatterns[name];
    if (patterns) {
      const sa = maskVersions(a.toString('latin1'), patterns);
      const sb = maskVersions(b.toString('latin1'), patterns);
      if (sa !== sb) problems.push(`${gen.dir}/${name}: differs from the generator output (outside the masked version fields)`);
    } else if (!a.equals(b)) {
      problems.push(`${gen.dir}/${name}: differs from the generator output at byte ${firstDiff(a, b)}`);
    }
  }
  await rm(outDir, { recursive: true, force: true });
  return { id: gen.id, ok: problems.length === 0, problems, compared: committed };
}

// Runs every CI generator and checks that the fixtures tree did not change during the run.
export async function checkCiGenerators({ root = FIXTURES_DIR, workDir, cacheDir } = {}) {
  const ownWork = workDir === undefined;
  const work = ownWork ? runTracker.mkTemp('fixtures-generatory-') : workDir;
  const problems = [];
  const results = [];
  try {
    const before = await snapshotTree(root);
    const ctx = { threeRoot: undefined };
    if (CI_GENERATORS.some((g) => g.needsThree)) ctx.threeRoot = await fetchThree(work, cacheDir);
    for (const gen of CI_GENERATORS) {
      const r = await runGenerator(gen, root, work, ctx);
      results.push(r);
      problems.push(...r.problems);
    }
    for (const f of changedKeys(before, await snapshotTree(root))) {
      problems.push(`fixtures tree changed during the run: ${f}`);
    }
  } finally {
    if (ownWork) await rm(work, { recursive: true, force: true });
  }
  return { ok: problems.length === 0, problems, results };
}

// Copies the fixtures tree into dest (used by the mutation tests).
export async function copyFixtures(dest) {
  await cp(FIXTURES_DIR, dest, { recursive: true });
  return dest;
}

// Every LOCAL / REPIN inventory entry is covered by a recipe of the same class, and every recipe
// names only inventory entries of its class. BROWSER entries have no recipe.
export function checkRecipeCoverage(recipes, inventory = INVENTORY) {
  const problems = [];
  const byFile = new Map(inventory.map((e) => [e.file, e]));
  const covered = new Map();
  for (const r of recipes) {
    for (const f of r.files) {
      const e = byFile.get(f);
      if (!e) problems.push(`recipe ${r.id} names ${f}, which is not in the inventory`);
      else if (e.klass !== r.klass) problems.push(`recipe ${r.id} runs ${f} as ${r.klass}, inventory says ${e.klass}`);
      covered.set(f, r.id);
    }
  }
  for (const e of inventory) {
    if ((e.klass === 'LOCAL' || e.klass === 'REPIN') && !covered.has(e.file)) {
      problems.push(`${e.klass} generator has no reproduction recipe: ${e.file}`);
    }
    // A BROWSER generator with a recipe is reproduced; one without is OPEN (openBrowserEntries), not a problem.
  }
  for (const [file, id] of covered) {
    const e = byFile.get(file);
    if (e && e.klass === 'BROWSER' && !recipes.some((r) => r.id === id && r.layout === 'fixtures')) {
      problems.push(`BROWSER generator ${file} is in recipe ${id}, which does not run it in the fixture layout`);
    }
  }
  return problems;
}

// The whole guard run; returns the exit code. The parameters are replaced only by the tests.
export async function runGuard({
  inventory = checkInventory,
  ciGenerators = checkCiGenerators,
  reproduction = runReproduction,
  browserPrereqs = checkBrowserPrereqs,
  log = console.log,
  logError = console.error,
} = {}) {
  const t0 = Date.now();
  const cacheDir = process.env.FIXTURES_REPRO_CACHE || REF_CACHE_DEFAULT;
  const inv = await inventory(FIXTURES_DIR);
  const ci = await ciGenerators({ root: FIXTURES_DIR, cacheDir });
  const counts = {};
  for (const e of INVENTORY) counts[e.klass] = (counts[e.klass] ?? 0) + 1;
  log(
    `scripts: ${inv.count} found, ${inv.listed} listed (${INVENTORY.length} generators, ${HELPERS.length} helpers); classes ${JSON.stringify(counts)}`,
  );
  for (const r of ci.results) log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.id}: ${r.compared.length} committed output(s) checked`);
  const problems = [...inv.problems, ...ci.problems, ...checkRecipeCoverage(RECIPES)];

  // Without the pinned browser build the BROWSER recipes are not started (not checked, not a failure).
  const browserProblems = await browserPrereqs();
  const only = recipeSelection(browserProblems);
  if (browserProblems.length > 0) {
    const skipped = RECIPES.filter((r) => r.klass === 'BROWSER').map((r) => r.id);
    logError(`NOT CHECKED (BROWSER not checked: ${skipped.join(', ')}): ${browserProblems.join('; ')}`);
    logError(`::error::browser fixtures not checked: ${browserProblems.join('; ')}`);
  }

  let repro;
  const before = await snapshotTree(FIXTURES_DIR);
  try {
    repro = await reproduction({ root: FIXTURES_DIR, cacheDir, only, pinCacheDir: process.env.FIXTURES_PIN_CACHE || undefined });
  } catch (err) {
    if (!err.unavailable) throw err;
    logError(`NOT CHECKED (LOCAL/REPIN not checked): ${err.message}`);
    // The findings collected so far are printed too: a red inventory or CI result is not hidden
    // behind the not-checked exit code.
    for (const p of problems) logError(`::error::${p}`);
    logError(`::error::fixture reproduction not checked: ${err.message}`);
    return 2;
  }
  for (const r of repro.results) {
    log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.id}: ${r.compared.length} output(s) compared; ${(r.ms / 1000).toFixed(1)} s`);
  }
  for (const f of changedKeys(before, await snapshotTree(FIXTURES_DIR))) {
    problems.push(`fixtures tree changed during the reproduction: ${f}`);
  }
  problems.push(...repro.problems);
  log(`reproduction: ${repro.results.length} recipes; wall ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  // The BROWSER generators with no recipe are OPEN: they are listed with their reason and do not change
  // the exit code (round 4, decision (d)).
  for (const p of problems) logError(`::error::${p}`);
  const open = openBrowserEntries(RECIPES);
  for (const e of open) log(`OPEN ${e.file}: ${e.reason}`);
  const browser = browserCounts(repro.results);
  log(`BROWSER: ${browser.reproduced} reproduced, ${browser.failed} failed, ${browser.notChecked} not checked, ${open.length} open (no recipe)`);
  if (problems.length > 0) return 1;
  return browserProblems.length > 0 ? 2 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  // SIGINT / SIGTERM removes the work directories of this run (registered with runTracker).
  const uninstallAbort = installAbortCleanup(runTracker);
  try {
    process.exitCode = await runGuard();
  } finally {
    uninstallAbort();
  }
}

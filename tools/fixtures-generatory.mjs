// Guard for the generators of the renderer test fixtures
// (topic R-CLAUDE-D5-FIXTURES-GENERATORY-RENDERER-20261230, Rejestr D5 poz. 83).
//
// Two checks:
//  1. Inventory: every gen*.{ts,mjs,sh,js,py} file under rust-port/renderer/tests/fixtures
//     must be listed in INVENTORY, and every listed file must exist. A generator that is
//     not in the inventory is red. Each entry states its class (see CLASSES) and why a
//     generator of a class other than CI is not run here.
//  2. Reproduction: every generator of class CI is run into a fresh directory outside the
//     repository, and each output file is compared byte for byte with the committed fixture.
//     The only bytes masked before the comparison are the node and V8 version strings listed
//     in CI_GENERATORS (versionPatterns). A generator that fails, or writes a different set of
//     files, is red. The fixtures tree is hashed before and after the run; any change is red.
//
// Round 3 (variant b): the LOCAL and REPIN generators are reproduced by tools/fixtures-repro.mjs
// (shallow fetch of the web pins, scratch layout of the fixture READMEs, byte-for-byte comparison).
// The BROWSER generators need a headless Chromium of a pinned version; they are listed here with
// the reason, and are not run.
//
// Exit codes: 0 green; 1 red (a problem was found); 2 not checked (NOT CHECKED: a pin, a
// dependency or the network is missing; this is never reported as green).
//
// Usage (from the repository root): node tools/fixtures-generatory.mjs
// Optional: FIXTURES_REPRO_CACHE=<dir> keeps the three/esbuild install between runs (CI cache).

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { RECIPES, runReproduction } from './fixtures-repro.mjs';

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
  BROWSER: 'needs headless Chromium at a pinned version (chromium-1194 / playwright 1.56.1), not installed; not run here',
};

// Full inventory: every gen*.{ts,mjs,sh,js,py} file under the fixtures directory (37 files).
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
  { file: 'cityoverlay/gen.mjs', klass: 'BROWSER', reason: 'node half of the browser pair; Chromium 141 canvases' },
  { file: 'cityoverlay/gen.ts', klass: 'BROWSER', reason: 'browser half, executed in headless Chromium 141' },
  { file: 'core/gen.ts', klass: 'LOCAL', reason: 'web pin 9b019a7d8; 8/8 outputs identical' },
  { file: 'decor/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; 6/6 outputs identical' },
  { file: 'geom/gen_fixtures.mjs', klass: 'CI', reason: 'node only; three@0.169.0 tarball from npm, sha256 pinned' },
  { file: 'image/gen.mjs', klass: 'BROWSER', reason: 'Chromium Canvas 2D with bundled fonts; reads gra/src assets' },
  { file: 'improvements/gen.ts', klass: 'REPIN', reason: 'at edb8fb56 without legacy-export.txt 2 of 4 outputs differ; 5/5 identical at origin/main 86d510c66 with the legacy-export line appended (directory README)' },
  { file: 'jsmath/gen.mjs', klass: 'CI', reason: 'node only; version fields node and v8 masked; 12/12 .bin identical' },
  { file: 'jsnum/gen_to_fixed.mjs', klass: 'CI', reason: 'node only; header line (version) masked; case lines identical' },
  { file: 'labels/gen.mjs', klass: 'BROWSER', reason: 'DOM/CSS laid out in headless Chromium 141' },
  { file: 'misc/gen.ts', klass: 'REPIN', reason: 'at origin/main 86d510c66 models.json, overlays.json and siege.json identical (measured in round 3); at edb8fb56 overlays.json differs (tint opacity)' },
  { file: 'misc/gen_relief.ts', klass: 'REPIN', reason: 'relief_real.json identical at origin/main 86d510c66 (directory README: re-pinned)' },
  { file: 'overlay/gen.mjs', klass: 'BROWSER', reason: 'node half of the browser pair; Chromium 141' },
  { file: 'overlay/gen.ts', klass: 'BROWSER', reason: 'browser half, executed in headless Chromium 141' },
  { file: 'pick/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; 4/4 outputs identical' },
  { file: 'raster/gen.mjs', klass: 'BROWSER', reason: 'Canvas 2D in headless Chromium (--disable-gpu)' },
  { file: 'rivers/gen.ts', klass: 'LOCAL', reason: 'web pin 07d2fbd72 (build.mjs, gen.ts copied as rivers_gen.ts); rivers.json identical' },
  { file: 'terrain/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; 8/8 outputs identical' },
  { file: 'text/gen.mjs', klass: 'BROWSER', reason: 'Canvas 2D with bundled fonts in headless Chromium 141' },
  { file: 'textmix/gen.mjs', klass: 'BROWSER', reason: 'Canvas 2D with bundled fonts and emoji in headless Chromium 141' },
  { file: 'unit_core/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; unit_core.json identical' },
  { file: 'unit_core/gen_trig.mjs', klass: 'CI', reason: 'node only; version fields node and v8 masked; trig.json otherwise identical' },
  { file: 'units_braz/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; units_braz.json identical (matches its .sha256)' },
  { file: 'units_kamien/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; 1/1 output identical' },
  { file: 'units_zelazo/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; 1/1 output identical' },
  { file: 'wonders/gen.ts', klass: 'LOCAL', reason: 'esbuild bundle of web pin edb8fb56; 3/3 outputs identical' },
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

const GEN_NAME = /^gen(_[A-Za-z0-9_]+)?\.(ts|mjs|sh|js|py)$/;

// Lists every gen*.* file under the root, as '/'-separated paths relative to it.
export async function scanGenerators(root) {
  const found = [];
  async function walk(dirAbs) {
    for (const entry of await readdir(dirAbs, { withFileTypes: true })) {
      const abs = join(dirAbs, entry.name);
      if (entry.isDirectory()) await walk(abs);
      else if (entry.isFile() && GEN_NAME.test(entry.name)) {
        found.push(relative(root, abs).split(sep).join('/'));
      }
    }
  }
  await walk(root);
  return found.sort();
}

// Inventory check. Returns the list of problems (empty when the inventory is complete and exact).
export async function checkInventory(root = FIXTURES_DIR) {
  const problems = [];
  const listed = INVENTORY.map((e) => e.file);
  for (const f of new Set(listed.filter((f, i) => listed.indexOf(f) !== i))) {
    problems.push(`inventory lists ${f} twice`);
  }
  for (const e of INVENTORY) {
    if (!CLASSES[e.klass]) problems.push(`${e.file}: unknown class ${e.klass}`);
  }
  const scanned = await scanGenerators(root);
  const listedSet = new Set(listed);
  const scannedSet = new Set(scanned);
  for (const f of scanned) {
    if (!listedSet.has(f)) problems.push(`generator not in inventory (add it to tools/fixtures-generatory.mjs): ${f}`);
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

// Downloads three@0.169.0 into workDir and returns the unpacked package root.
export async function fetchThree(workDir) {
  const packDir = join(workDir, 'three-pack');
  await mkdir(packDir, { recursive: true });
  await execFileP('npm', ['pack', 'three@0.169.0', '--pack-destination', packDir, '--silent'], {
    cwd: packDir,
    timeout: 180000,
  });
  const tgz = join(packDir, 'three-0.169.0.tgz');
  const sha = createHash('sha256').update(await readFile(tgz)).digest('hex');
  if (sha !== THREE_TGZ_SHA256) throw new Error(`three tarball sha256 ${sha} differs from the pin`);
  await execFileP('tar', ['-xzf', tgz, '-C', packDir], { timeout: 60000 });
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
export async function checkCiGenerators({ root = FIXTURES_DIR, workDir } = {}) {
  const ownWork = workDir === undefined;
  const work = ownWork ? await mkdtemp(join(tmpdir(), 'fixtures-generatory-')) : workDir;
  const problems = [];
  const results = [];
  try {
    const before = await snapshotTree(root);
    const ctx = { threeRoot: undefined };
    if (CI_GENERATORS.some((g) => g.needsThree)) ctx.threeRoot = await fetchThree(work);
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
    if (e.klass === 'BROWSER' && covered.has(e.file)) problems.push(`BROWSER generator has a recipe: ${e.file}`);
  }
  return problems;
}

async function main() {
  const t0 = Date.now();
  const inv = await checkInventory(FIXTURES_DIR);
  const ci = await checkCiGenerators({ root: FIXTURES_DIR });
  const counts = {};
  for (const e of INVENTORY) counts[e.klass] = (counts[e.klass] ?? 0) + 1;
  console.log(`generators: ${inv.count} found, ${inv.listed} listed; classes ${JSON.stringify(counts)}`);
  for (const r of ci.results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.id}: ${r.compared.length} committed output(s) checked`);
  const problems = [...inv.problems, ...ci.problems, ...checkRecipeCoverage(RECIPES)];

  let repro;
  const before = await snapshotTree(FIXTURES_DIR);
  try {
    repro = await runReproduction({
      root: FIXTURES_DIR,
      cacheDir: process.env.FIXTURES_REPRO_CACHE || REF_CACHE_DEFAULT,
    });
  } catch (err) {
    if (!err.unavailable) throw err;
    console.error(`NOT CHECKED (LOCAL/REPIN not checked): ${err.message}`);
    console.error(`::error::fixture reproduction not checked: ${err.message}`);
    process.exitCode = 2;
    return;
  }
  for (const r of repro.results) {
    console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.id}: ${r.compared.length} output(s) compared; ${(r.ms / 1000).toFixed(1)} s`);
  }
  for (const f of changedKeys(before, await snapshotTree(FIXTURES_DIR))) {
    problems.push(`fixtures tree changed during the reproduction: ${f}`);
  }
  problems.push(...repro.problems);
  console.log(`reproduction: ${repro.results.length} recipes; wall ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  for (const p of problems) console.error(`::error::${p}`);
  process.exitCode = problems.length === 0 ? 0 : 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}

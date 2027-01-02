// Tests for tools/fixtures-generatory.mjs (guard of the renderer fixture generators).
// Run: node --test tools/fixtures-generatory.test.mjs
// The mutation tests run on copies of the fixtures tree in a temporary directory; the
// repository is not changed.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile, rm, mkdir, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import {
  CI_GENERATORS,
  FIXTURES_DIR,
  INVENTORY,
  HELPERS,
  checkCiGenerators,
  checkInventory,
  checkRecipeCoverage,
  copyFixtures,
  BROWSER_PIN,
  browserEntries,
  checkBrowserPrereqs,
  runGuard,
} from './fixtures-generatory.mjs';
import { RECIPES, runReproduction } from './fixtures-repro.mjs';

// The generator children (node) write Node's compile cache to NODE_COMPILE_CACHE; it is a directory of
// this file's own, removed when the file's tests end, never the shared tmpdir/node-compile-cache.
const COMPILE_CACHE = await mkdtemp(join(tmpdir(), 'fixtures-generatory-cc-'));
process.env.NODE_COMPILE_CACHE = COMPILE_CACHE;
after(() => rm(COMPILE_CACHE, { recursive: true, force: true }));

async function withCopy(fn) {
  const base = await mkdtemp(join(tmpdir(), 'fixtures-copy-'));
  try {
    const root = await copyFixtures(join(base, 'fixtures'));
    return await fn(root, base);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
}

test('inventory lists all 45 generators and 22 helpers: every script of the fixtures tree and nothing else', async () => {
  const inv = await checkInventory(FIXTURES_DIR);
  assert.deepEqual(inv.problems, []);
  assert.equal(INVENTORY.length, 45);
  assert.equal(HELPERS.length, 22);
  assert.equal(inv.count, 67);
  assert.equal(inv.listed, 67);
});

test('K1: the 16 BROWSER generators are listed by file, each with a reason and a file on disk', async () => {
  const browser = browserEntries().map((e) => e.file).sort();
  assert.deepEqual(browser, [
    'atlas/gen.sh',
    'atlas/gen.ts',
    'atlas/gen_gl.mjs',
    'cities_revolt/gen_sprite.mjs',
    'cities_revolt/gen_sprite.ts',
    'cityoverlay/gen.mjs',
    'cityoverlay/gen.ts',
    'image/gen.mjs',
    'labels/gen.mjs',
    'large_maps/gen.mjs',
    'large_maps/gen_entry.ts',
    'overlay/gen.mjs',
    'overlay/gen.ts',
    'raster/gen.mjs',
    'text/gen.mjs',
    'textmix/gen.mjs',
  ]);
  for (const e of browserEntries()) assert.ok(e.reason.length > 0, e.file);
  const inv = await checkInventory(FIXTURES_DIR);
  assert.deepEqual(inv.problems, []);
});

test('K1: the browser pin is Playwright 1.56.1 with chromium-1194 (Chromium 141)', () => {
  assert.equal(BROWSER_PIN.playwright, '1.56.1');
  assert.equal(BROWSER_PIN.build, 'chromium-1194');
  assert.match(BROWSER_PIN.chromium, /^141\./);
});

test('K2 preflight: no PLAYWRIGHT_BROWSERS_PATH, or no pinned build in it, is a problem (never green)', async () => {
  // '' stands for "not set": undefined would fall back to the environment default.
  const none = await checkBrowserPrereqs('');
  assert.equal(none.length, 1);
  assert.match(none[0], /PLAYWRIGHT_BROWSERS_PATH is not set/);
  const base = await mkdtemp(join(tmpdir(), 'fixtures-browsers-'));
  try {
    const missing = await checkBrowserPrereqs(base);
    assert.equal(missing.length, 1);
    assert.match(missing[0], /chromium-1194 not found/);
    await mkdir(join(base, 'chromium-1194'));
    assert.deepEqual(await checkBrowserPrereqs(base), []);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});

test('decor/box_sign.mjs (outside the gen* pattern) is a LOCAL generator in the decor recipe', () => {
  const e = INVENTORY.find((x) => x.file === 'decor/box_sign.mjs');
  assert.equal(e?.klass, 'LOCAL');
  const decor = RECIPES.find((r) => r.id === 'decor');
  assert.ok(decor.files.includes('decor/box_sign.mjs'), decor.files.join(', '));
  assert.deepEqual(checkRecipeCoverage(RECIPES), []);
});

test('CI generators reproduce the committed fixtures byte for byte, tree unchanged', async () => {
  const ci = await checkCiGenerators({ root: FIXTURES_DIR });
  assert.deepEqual(ci.problems, []);
  assert.equal(ci.results.length, CI_GENERATORS.length);
  for (const r of ci.results) assert.ok(r.compared.length > 0, `${r.id} compared no output`);
});

test('CI generator child process gets no pin token, even when the parent process has one', async () => {
  const before = process.env.FIXTURES_PIN_TOKEN;
  process.env.FIXTURES_PIN_TOKEN = 'tok-ci-7c2';
  try {
    await withCopy(async (root, base) => {
      // The first CI generator is replaced by a script that reports the token it sees and fails.
      const gen = CI_GENERATORS[0];
      await writeFile(join(root, gen.dir, gen.script), "process.stderr.write('token=' + String(process.env.FIXTURES_PIN_TOKEN));\nprocess.exit(1);\n");
      await mkdir(join(base, 'work'), { recursive: true });
      const ci = await checkCiGenerators({ root, workDir: join(base, 'work') });
      const r = ci.results.find((x) => x.id === gen.id);
      assert.ok(r.problems.some((p) => p.includes('token=undefined')), r.problems.join('\n'));
      assert.ok(!ci.problems.join('\n').includes('tok-ci-7c2'));
    });
  } finally {
    if (before === undefined) delete process.env.FIXTURES_PIN_TOKEN;
    else process.env.FIXTURES_PIN_TOKEN = before;
  }
});

test('a changed version string in a fixture is masked (green)', async () => {
  await withCopy(async (root, base) => {
    const path = join(root, 'jsmath', 'manifest.json');
    const text = await readFile(path, 'utf8');
    await writeFile(path, text.replace(/"node"\s*:\s*"[^"]*"/, '"node": "v0.0.0"'));
    await mkdir(join(base, 'work'), { recursive: true });
    const ci = await checkCiGenerators({ root, workDir: join(base, 'work') });
    assert.deepEqual(ci.problems, []);
  });
});

test('one flipped byte in a committed .bin fixture is red and names the file', async () => {
  await withCopy(async (root, base) => {
    const path = join(root, 'jsmath', 'sin.bin');
    const bytes = await readFile(path);
    bytes[1000] ^= 0x01;
    await writeFile(path, bytes);
    await mkdir(join(base, 'work'), { recursive: true });
    const ci = await checkCiGenerators({ root, workDir: join(base, 'work') });
    assert.equal(ci.ok, false);
    assert.ok(ci.problems.some((p) => p.startsWith('jsmath/sin.bin')), ci.problems.join('\n'));
    assert.equal(ci.problems.length, 1, ci.problems.join('\n'));
  });
});

test('a generator that is not in the inventory is red', async () => {
  await withCopy(async (root) => {
    await writeFile(join(root, 'jsnum', 'gen_extra.mjs'), 'process.stdout.write("");\n');
    const inv = await checkInventory(root);
    assert.deepEqual(inv.problems, [
      'script not in inventory or helpers (add it to tools/fixtures-generatory.mjs): jsnum/gen_extra.mjs',
    ]);
  });
});

test('a new script outside the gen* pattern (like box_sign.mjs) is red and named', async () => {
  await withCopy(async (root) => {
    await writeFile(join(root, 'decor', 'render_extra.mjs'), 'process.stdout.write("");\n');
    const inv = await checkInventory(root);
    assert.deepEqual(inv.problems, [
      'script not in inventory or helpers (add it to tools/fixtures-generatory.mjs): decor/render_extra.mjs',
    ]);
  });
});

test('a listed generator whose file is gone is red (inventory and run)', async () => {
  await withCopy(async (root, base) => {
    await rm(join(root, 'jsnum', 'gen_to_fixed.mjs'));
    const inv = await checkInventory(root);
    assert.ok(inv.problems.includes('inventory entry has no file: jsnum/gen_to_fixed.mjs'));
    await mkdir(join(base, 'work'), { recursive: true });
    const ci = await checkCiGenerators({ root, workDir: join(base, 'work') });
    assert.equal(ci.ok, false);
    assert.ok(ci.problems.some((p) => p.startsWith('jsnum/gen_to_fixed: generator failed')), ci.problems.join('\n'));
  });
});

test('a generator that writes nothing is red', async () => {
  await withCopy(async (root, base) => {
    await writeFile(join(root, 'unit_core', 'gen_trig.mjs'), 'export {};\n');
    await mkdir(join(base, 'work'), { recursive: true });
    const ci = await checkCiGenerators({ root, workDir: join(base, 'work') });
    assert.equal(ci.ok, false);
    assert.ok(ci.problems.some((p) => p.includes('wrote no output') || p.includes('output set differs')), ci.problems.join('\n'));
  });
});

// Round 3 (K3 variant b): LOCAL and REPIN reproduction recipes.

test('recipes cover every LOCAL and REPIN generator of the inventory, and only those', () => {
  assert.deepEqual(checkRecipeCoverage(RECIPES), []);
  const withoutCamera = RECIPES.filter((r) => r.id !== 'camera');
  const problems = checkRecipeCoverage(withoutCamera);
  assert.ok(problems.some((p) => p.includes('camera/gen.ts')), problems.join('\n'));
  const extra = [...RECIPES, { ...RECIPES[0], id: 'extra', files: ['jsmath/gen.mjs'], klass: 'LOCAL' }];
  assert.ok(checkRecipeCoverage(extra).some((p) => p.includes('jsmath/gen.mjs')));
});

test('reproduction without the pin or the network is not checked (unavailable), never green', async () => {
  const work = await mkdtemp(join(tmpdir(), 'fixtures-repro-noroot-'));
  try {
    await assert.rejects(
      runReproduction({ root: FIXTURES_DIR, only: ['camera'], work, repoRoot: join(work, 'no-such-repository') }),
      (err) => err.unavailable === true,
    );
  } finally {
    await rm(work, { recursive: true, force: true });
  }
});

test('mutation: one byte of a committed LOCAL output changed in a copy turns the reproduction red', async () => {
  await withCopy(async (root, base) => {
    const path = join(root, 'camera', 'camera.json');
    const bytes = await readFile(path);
    bytes[Math.floor(bytes.length / 2)] ^= 0x01;
    await writeFile(path, bytes);
    // The reference cache lives inside this test's own directory (removed by withCopy), never in the shared tmpdir.
    const r = await runReproduction({ root, only: ['camera'], work: join(base, 'work'), cacheDir: join(base, 'ref-cache') });
    assert.equal(r.ok, false);
    assert.ok(r.problems.some((p) => p.startsWith('camera/camera.json')), r.problems.join('\n'));
  });
});

// Round 7: the guard without the pinned browser, and the BROWSER summary line. The inventory, the CI
// generators and the reproduction are substituted (no network); the browser preflight is the real one.
const BROWSER_IDS = ['labels', 'raster', 'text', 'textmix', 'image'];

async function guardRun({ withBuild = false, fail = [], otherProblems = [] } = {}) {
  const base = await mkdtemp(join(tmpdir(), 'fixtures-guard-'));
  const lines = [];
  const seen = {};
  try {
    if (withBuild) await mkdir(join(base, 'chromium-1194'));
    const code = await runGuard({
      inventory: async () => ({ problems: otherProblems, count: 0, listed: 0 }),
      ciGenerators: async () => ({ ok: true, problems: [], results: [] }),
      reproduction: async ({ only }) => {
        seen.ran = RECIPES.map((r) => r.id).filter((id) => !only || only.includes(id));
        const results = seen.ran.map((id) => ({ id, ok: !fail.includes(id), problems: fail.includes(id) ? [`${id}: step failed`] : [], compared: [], ms: 0 }));
        return { ok: fail.length === 0, problems: results.flatMap((r) => r.problems), results };
      },
      browserPrereqs: () => checkBrowserPrereqs(base),
      log: (line) => lines.push(line),
      logError: (line) => lines.push(line),
    });
    return { code, lines, ran: seen.ran, summary: lines.find((l) => l.startsWith('BROWSER: ')) };
  } finally {
    await rm(base, { recursive: true, force: true });
  }
}

test('K2: without the pinned browser the BROWSER recipes are not started, NOT CHECKED with the reason, exit 2', async () => {
  const r = await guardRun();
  assert.equal(r.code, 2);
  assert.deepEqual(r.ran, RECIPES.filter((x) => x.klass !== 'BROWSER').map((x) => x.id));
  assert.ok(r.ran.length > 0);
  assert.ok(r.lines.some((l) => l.startsWith('NOT CHECKED (BROWSER') && l.includes('chromium-1194 not found') && l.includes(BROWSER_IDS.join(', '))), r.lines.join('\n'));
  assert.equal(r.summary, 'BROWSER: 0 reproduced, 0 failed, 5 not checked, 11 open (no recipe)');
});

test('K2: without the pinned browser another problem still makes the run red (exit 1, not 2)', async () => {
  const other = await guardRun({ otherProblems: ['inventory entry has no file: x'] });
  assert.equal(other.code, 1);
  const recipe = await guardRun({ fail: ['camera'] });
  assert.equal(recipe.code, 1);
});

test('the BROWSER summary counts only ok results as reproduced', async () => {
  const green = await guardRun({ withBuild: true });
  assert.equal(green.code, 0);
  assert.equal(green.summary, 'BROWSER: 5 reproduced, 0 failed, 0 not checked, 11 open (no recipe)');
  const all = await guardRun({ withBuild: true, fail: BROWSER_IDS });
  assert.equal(all.code, 1);
  assert.equal(all.summary, 'BROWSER: 0 reproduced, 5 failed, 0 not checked, 11 open (no recipe)');
  const one = await guardRun({ withBuild: true, fail: ['text'] });
  assert.equal(one.summary, 'BROWSER: 4 reproduced, 1 failed, 0 not checked, 11 open (no recipe)');
});

// Source guard (K2, D5-228): the work directory of checkCiGenerators is created through runTracker, and the
// CLI entry installs the abort cleanup, so an interrupted run (SIGINT, SIGTERM) removes it. A plain mkdtemp
// in that function, or a CLI entry without installAbortCleanup(runTracker), goes red.
test('source guard: checkCiGenerators registers its work directory in runTracker; the CLI entry installs the abort cleanup', () => {
  const source = readFileSync(new URL('./fixtures-generatory.mjs', import.meta.url), 'utf8');
  const match = /export async function checkCiGenerators\(([\s\S]*?)\n\}/.exec(source);
  assert.ok(match, 'checkCiGenerators is defined in the source');
  assert.match(match[1], /runTracker\.mkTemp\('fixtures-generatory-'\)/);
  assert.doesNotMatch(match[1], /mkdtemp\(join\(tmpdir\(\), 'fixtures-generatory-'\)/);
  assert.match(source, /installAbortCleanup\(runTracker\)/);
});

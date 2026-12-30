// Tests for tools/fixtures-generatory.mjs (guard of the renderer fixture generators).
// Run: node --test tools/fixtures-generatory.test.mjs
// The mutation tests run on copies of the fixtures tree in a temporary directory; the
// repository is not changed.

import assert from 'node:assert/strict';
import { readFile, rm, mkdir, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  CI_GENERATORS,
  FIXTURES_DIR,
  INVENTORY,
  checkCiGenerators,
  checkInventory,
  copyFixtures,
} from './fixtures-generatory.mjs';

async function withCopy(fn) {
  const base = await mkdtemp(join(tmpdir(), 'fixtures-copy-'));
  try {
    const root = await copyFixtures(join(base, 'fixtures'));
    return await fn(root, base);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
}

test('inventory lists all 37 generators of the fixtures tree and nothing else', async () => {
  const inv = await checkInventory(FIXTURES_DIR);
  assert.deepEqual(inv.problems, []);
  assert.equal(inv.count, 37);
  assert.equal(inv.listed, 37);
  assert.equal(INVENTORY.length, 37);
});

test('CI generators reproduce the committed fixtures byte for byte, tree unchanged', async () => {
  const ci = await checkCiGenerators({ root: FIXTURES_DIR });
  assert.deepEqual(ci.problems, []);
  assert.equal(ci.results.length, CI_GENERATORS.length);
  for (const r of ci.results) assert.ok(r.compared.length > 0, `${r.id} compared no output`);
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
    assert.deepEqual(inv.problems, ['generator not in inventory (add it to tools/fixtures-generatory.mjs): jsnum/gen_extra.mjs']);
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

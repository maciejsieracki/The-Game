// Tests for the browser recipes of tools/fixtures-repro.mjs (round 4 of R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231).
// Run: node --test tools/fixtures-repro.test.mjs
// No Chromium is started here: a substituted generator (FAKE_GEN, written below) stands in for the browser
// generator. It runs through the same runner (fixture layout, copies, version masking, manifest masking,
// output set, byte comparison). The five real recipes are reproduced only in CI (the pinned Chromium 141).
// Every test works on a temporary tree; the repository is not changed.

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkRecipeCoverage, openBrowserEntries } from './fixtures-generatory.mjs';
import { RECIPES, exclusionProblems, runRecipe, withoutKeys } from './fixtures-repro.mjs';

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

// The substituted generator: same output conventions as the browser generators (OUT = its own directory,
// ref/ subdirectory, versions.txt with node, playwright, chromium and userAgent, MANIFEST.sha256).
// FAKE_MODE selects a fault: ok, chromium140 (out of pin), ua140 (Chrome token of the userAgent out of pin),
// uaOther (a userAgent part outside the version token changes), extra (one more output), fail (exit 1).
const FAKE_GEN = `import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const OUT = new URL('./', import.meta.url).pathname;
const mode = process.env.FAKE_MODE ?? 'ok';
if (mode === 'fail') { console.error('fake browser crashed'); process.exit(1); }
const chromium = mode === 'chromium140' ? '140.0.1.0' : '141.0.7390.37';
const sha = (b) => createHash('sha256').update(b).digest('hex');
mkdirSync(OUT + 'ref', { recursive: true });
const ref = Buffer.from([1, 2, 3, 4]);
writeFileSync(OUT + 'ref/a.rgba', ref);
if (mode === 'extra') writeFileSync(OUT + 'ref/extra.rgba', Buffer.from([9]));
const scenes = 'scene\\tA\\n';
writeFileSync(OUT + 'scenes.tsv', scenes);
const uaChrome = mode === 'ua140' ? '140.0.1.0' : chromium;
const uaOs = mode === 'uaOther' ? 'Linux aarch64' : 'Linux x86_64';
const versions = 'node ' + process.version + '\\nplaywright 1.56.1\\nchromium ' + chromium + '\\nuserAgent Mozilla/5.0 (X11; ' + uaOs + ') AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/' + uaChrome + ' Safari/537.36\\n';
writeFileSync(OUT + 'versions.txt', versions);
const upper = '# code point<TAB>result; node ' + (mode === 'node20' ? 'v20.1.0' : process.version) + '\\n61\\t41\\n';
writeFileSync(OUT + 'upper.tsv', upper);
writeFileSync(OUT + 'MANIFEST.sha256', sha(ref) + '  ref/a.rgba\\n' + sha(scenes) + '  scenes.tsv\\n' + sha(versions) + '  versions.txt\\n' + sha(upper) + '  upper.tsv\\n');
`;

const FAKE_RECIPE = {
  id: 'fake', dir: 'fake', pin: null, klass: 'BROWSER', layout: 'fixtures', files: [],
  copies: [['fake/gen.mjs', 'gen.mjs']],
  steps: [{ run: ['node', '{refscript}/gen.mjs'] }],
  outputs: ['scenes.tsv', 'upper.tsv', 'versions.txt', 'MANIFEST.sha256', 'ref/'],
  versionFields: {
    'versions.txt': {
      keys: ['node', 'chromium'],
      range: { node: /^v22\./, chromium: /^141\./ },
      ua: { key: 'userAgent', token: /Chrome\/(\S+)/, range: /^141\./ },
    },
  },
  textMasks: { 'upper.tsv': { pattern: /; node (v\S+)/, range: /^v22\./ } },
};

// Committed fixture of the substituted generator. Its node version differs from the one that runs here,
// so the masked field has to be ignored; playwright is not masked.
async function writeCommitted(dir, { pw = '1.56.1', ref = Buffer.from([1, 2, 3, 4]), refSha } = {}) {
  await mkdir(join(dir, 'ref'), { recursive: true });
  const scenes = 'scene\tA\n';
  const versions = `node v22.0.0\nplaywright ${pw}\nchromium 141.0.1.1\nuserAgent Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/141.0.1.1 Safari/537.36\n`;
  await writeFile(join(dir, 'gen.mjs'), FAKE_GEN);
  await writeFile(join(dir, 'ref', 'a.rgba'), ref);
  await writeFile(join(dir, 'scenes.tsv'), scenes);
  await writeFile(join(dir, 'versions.txt'), versions);
  const upper = '# code point<TAB>result; node v22.0.0\n61\t41\n';
  await writeFile(join(dir, 'upper.tsv'), upper);
  const manifest = `${refSha ?? sha(ref)}  ref/a.rgba\n${sha(scenes)}  scenes.tsv\n${sha(versions)}  versions.txt\n${sha(upper)}  upper.tsv\n`;
  await writeFile(join(dir, 'MANIFEST.sha256'), manifest);
}

// Runs the substituted recipe against a temporary fixtures tree (committed options and a FAKE_MODE).
async function runFake(committed = {}, mode = 'ok') {
  const T = await mkdtemp(join(tmpdir(), 'fixtures-layout-'));
  const prev = process.env.FAKE_MODE;
  try {
    const root = join(T, 'rust-port', 'renderer', 'tests', 'fixtures');
    await mkdir(join(T, 'rust-port', 'renderer', 'assets'), { recursive: true });
    await writeCommitted(join(root, 'fake'), committed);
    process.env.FAKE_MODE = mode;
    return await runRecipe(FAKE_RECIPE, { S: join(T, 'S'), root, tars: new Map() });
  } finally {
    if (prev === undefined) delete process.env.FAKE_MODE;
    else process.env.FAKE_MODE = prev;
    await rm(T, { recursive: true, force: true });
  }
}

test('the five browser recipes run in the fixture layout; the other BROWSER generators are OPEN', () => {
  const browser = RECIPES.filter((r) => r.klass === 'BROWSER').map((r) => r.id);
  assert.deepEqual(browser, ['labels', 'raster', 'text', 'textmix', 'image']);
  for (const r of RECIPES.filter((x) => x.klass === 'BROWSER')) {
    assert.equal(r.layout, 'fixtures', r.id);
    assert.ok(r.versionFields['versions.txt'].range.chromium.test('141.0.7390.37'), r.id);
  }
  assert.deepEqual(checkRecipeCoverage(RECIPES), []);
  assert.deepEqual(
    openBrowserEntries(RECIPES).map((e) => e.file).sort(),
    [
      'atlas/gen.sh', 'atlas/gen.ts', 'atlas/gen_gl.mjs',
      'cities_revolt/gen_sprite.mjs', 'cities_revolt/gen_sprite.ts',
      'cityoverlay/gen.mjs', 'cityoverlay/gen.ts',
      'large_maps/gen.mjs', 'large_maps/gen_entry.ts',
      'overlay/gen.mjs', 'overlay/gen.ts',
    ],
  );
});

test('a BROWSER recipe that does not run its generator in the fixture layout is red', () => {
  const labels = RECIPES.find((r) => r.id === 'labels');
  const broken = RECIPES.filter((r) => r.id !== 'labels').concat([{ ...labels, layout: undefined }]);
  assert.ok(checkRecipeCoverage(broken).some((p) => p.includes('does not run it in the fixture layout')));
});

test('substituted generator: reproduced byte for byte, node and chromium masked, committed tree unchanged', async () => {
  const r = await runFake();
  assert.deepEqual(r.problems, []);
  assert.equal(r.ok, true);
  assert.ok(r.compared.includes('ref/a.rgba') && r.compared.includes('versions.txt'), r.compared.join(', '));
});

test('mutation: one byte of a committed ref output is red and names the file', async () => {
  const r = await runFake({ ref: Buffer.from([1, 2, 3, 5]) });
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => p.startsWith('fake/ref/a.rgba: differs')), r.problems.join('\n'));
});

test('mutation: a changed playwright line (not masked) is red', async () => {
  const r = await runFake({ pw: '1.99.0' });
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => p.startsWith('fake/versions.txt: differs')), r.problems.join('\n'));
});

test('a masked version outside the pin (chromium 140 instead of 141) is red', async () => {
  const r = await runFake({}, 'chromium140');
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => p.includes('chromium') && p.includes('outside the pin')), r.problems.join('\n'));
});

test('a version field inside a text output (upper.tsv header) is masked; outside the pin it is red', async () => {
  const green = await runFake();
  assert.deepEqual(green.problems, []);
  assert.equal(green.ok, true);
  assert.ok(green.compared.includes('upper.tsv'), green.compared.join(', '));
  const red = await runFake({}, 'node20');
  assert.equal(red.ok, false);
  assert.ok(red.problems.some((p) => p.includes("upper.tsv version 'v20.1.0' is outside the pin")), red.problems.join('\n'));
});

test('an extra output file is red (the output set must be exact)', async () => {
  const r = await runFake({}, 'extra');
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => p.startsWith('fake: output set differs')), r.problems.join('\n'));
});

test('a generator that exits non-zero is red and its error is named', async () => {
  const r = await runFake({}, 'fail');
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => p.includes('step failed') && p.includes('fake browser crashed')), r.problems.join('\n'));
});

test('mutation: a wrong sha of a ref file in the committed MANIFEST is red (only versions lines are masked)', async () => {
  const r = await runFake({ refSha: '0'.repeat(64) });
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => p.startsWith('fake/MANIFEST.sha256: differs')), r.problems.join('\n'));
});

test('userAgent: the Chrome version token outside the pin is red (the rest of the line is not masked)', async () => {
  const r = await runFake({}, 'ua140');
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => p.includes("userAgent Chrome version '140.0.1.0' is outside the pin")), r.problems.join('\n'));
});

test('userAgent: a change outside the Chrome version token is compared and red', async () => {
  const r = await runFake({}, 'uaOther');
  assert.equal(r.ok, false);
  assert.ok(r.problems.some((p) => p.startsWith('fake/versions.txt: differs')), r.problems.join('\n'));
});

test('text exclusion: a listed code point that the generator adds is not a difference', () => {
  const gen = '# h\n61\t41\na7cf\ta7ce\n';
  const committed = '# h\n61\t41\n';
  assert.deepEqual(exclusionProblems('text', 'upper.tsv', gen, committed, ['a7cf']), []);
  assert.equal(withoutKeys(gen, ['a7cf']), withoutKeys(committed, ['a7cf']));
});

test('text exclusion: a difference that is not on the list is red and named', () => {
  const gen = '# h\n61\t41\na7cf\ta7ce\n';
  const committed = '# h\n61\t41\n';
  const p = exclusionProblems('text', 'upper.tsv', gen, committed, []);
  assert.ok(p.some((x) => x.includes('not on the exclusion list') && x.includes('a7cf')), p.join('\n'));
});

test('text exclusion: a listed code point that no longer differs is red (stale list)', () => {
  const same = '# h\n61\t41\n';
  const p = exclusionProblems('text', 'upper.tsv', same, same, ['a7cf']);
  assert.ok(p.some((x) => x.includes('no longer differ') && x.includes('a7cf')), p.join('\n'));
});

test('text exclusion: a listed code point whose committed line differs (not an addition) is red', () => {
  const gen = '# h\n16ebb\t16ebb\n';
  const committed = '# h\n16ebb\t16eb0\n';
  const p = exclusionProblems('text', 'upper.tsv', gen, committed, ['16ebb']);
  assert.ok(p.some((x) => x.includes('not an addition') && x.includes('16ebb')), p.join('\n'));
});

test('text exclusion: the recipe lists the 28 code points measured with the pinned Node 22.x ICU', () => {
  const text = RECIPES.find((r) => r.id === 'text');
  const keys = text.textExclusions['upper.tsv'].keys;
  assert.equal(keys.length, 28);
  assert.equal(new Set(keys).size, 28);
  assert.ok(keys.includes('a7cf') && keys.includes('16ebb') && keys.includes('16ed3'));
});

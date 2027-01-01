// Tests for the browser recipes of tools/fixtures-repro.mjs (round 4 of R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231).
// Run: node --test tools/fixtures-repro.test.mjs
// No Chromium is started here: a substituted generator (FAKE_GEN, written below) stands in for the browser
// generator. It runs through the same runner (fixture layout, copies, version masking, manifest masking,
// output set, byte comparison). The five real recipes are reproduced only in CI (the pinned Chromium 141).
// Every test works on a temporary tree; the repository is not changed.

import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { access, chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkRecipeCoverage, openBrowserEntries } from './fixtures-generatory.mjs';
import {
  PIN_NAMES,
  PIN_TOKEN_ENV,
  RECIPES,
  exclusionProblems,
  extractPin,
  fetchPins,
  generatorEnv,
  resolvePin,
  withoutPinToken,
  pinFetchEnv,
  pinFetchError,
  runRecipe,
  withoutKeys,
} from './fixtures-repro.mjs';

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

// ---- Pin fetch with an optional token (topic R-CLAUDE-D5-PINY-TOKEN-20261231, poz. 162) ----
// A fake origin is `git http-backend` behind a local HTTP server. When expectedAuth is set, a request
// without exactly that Authorization header gets 401, so a test shows whether the token was sent.

const basicFor = (token) => `Basic ${Buffer.from(`x-access-token:${token}`).toString('base64')}`;

function gitIn(cwd, args) {
  return execFileSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-C', cwd, ...args], {
    encoding: 'utf8',
  }).trim();
}

// A bare repository with one pinned commit (gra/src and gra/data) served over smart HTTP.
async function makeOrigin(root) {
  const src = join(root, 'src');
  await mkdir(join(src, 'gra', 'src'), { recursive: true });
  await mkdir(join(src, 'gra', 'data'), { recursive: true });
  await writeFile(join(src, 'gra', 'src', 'a.txt'), 'pin source\n');
  await writeFile(join(src, 'gra', 'data', 'b.txt'), 'pin data\n');
  gitIn(src, ['init', '--quiet']);
  gitIn(src, ['add', '-A']);
  gitIn(src, ['commit', '--quiet', '-m', 'pin']);
  const served = join(root, 'served');
  await mkdir(served, { recursive: true });
  execFileSync('git', ['clone', '--quiet', '--bare', src, join(served, 'pin.git')]);
  gitIn(join(served, 'pin.git'), ['config', 'uploadpack.allowAnySHA1InWant', 'true']);
  return { served, pinSha: gitIn(src, ['rev-parse', 'HEAD']) };
}

// Serves `served` at http://127.0.0.1:<port>/pin.git. Returns the server, its URL and the Authorization
// header of every request (empty when the request had none).
async function startOrigin(served, expectedAuth) {
  const seen = [];
  const server = createServer((req, res) => {
    seen.push(req.headers.authorization ?? '');
    if (expectedAuth !== null && req.headers.authorization !== expectedAuth) {
      res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="fake origin"' });
      res.end();
      return;
    }
    const url = new URL(req.url, 'http://127.0.0.1');
    const cgi = spawn('git', ['http-backend'], {
      env: {
        ...process.env,
        GIT_PROJECT_ROOT: served,
        GIT_HTTP_EXPORT_ALL: '1',
        PATH_INFO: url.pathname,
        QUERY_STRING: url.search.slice(1),
        REQUEST_METHOD: req.method,
        CONTENT_TYPE: req.headers['content-type'] ?? '',
        HTTP_GIT_PROTOCOL: req.headers['git-protocol'] ?? '',
        REMOTE_USER: 'fake',
      },
    });
    req.pipe(cgi.stdin);
    const chunks = [];
    cgi.stdout.on('data', (c) => chunks.push(c));
    cgi.on('close', () => {
      const out = Buffer.concat(chunks);
      const crlf = out.indexOf('\r\n\r\n');
      const lf = out.indexOf('\n\n');
      const cut = crlf >= 0 ? crlf : lf;
      if (cut < 0) {
        res.writeHead(500);
        res.end();
        return;
      }
      let status = 200;
      const headers = {};
      for (const line of out.subarray(0, cut).toString().split(/\r?\n/)) {
        const i = line.indexOf(':');
        if (i < 0) continue;
        const key = line.slice(0, i).trim();
        const value = line.slice(i + 1).trim();
        if (key.toLowerCase() === 'status') status = parseInt(value, 10);
        else headers[key] = value;
      }
      res.writeHead(status, headers);
      res.end(out.subarray(cut + (crlf >= 0 ? 4 : 2)));
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, url: `http://127.0.0.1:${port}/pin.git`, seen };
}

// Runs fn with the token variable set to `value` (or unset), then restores the previous value.
async function withToken(value, fn) {
  const before = process.env[PIN_TOKEN_ENV];
  if (value === undefined) delete process.env[PIN_TOKEN_ENV];
  else process.env[PIN_TOKEN_ENV] = value;
  try {
    return await fn();
  } finally {
    if (before === undefined) delete process.env[PIN_TOKEN_ENV];
    else process.env[PIN_TOKEN_ENV] = before;
  }
}

// A consumer repository whose origin is the fake origin (fetchPins reads the URL of origin).
async function consumerFor(root, url) {
  const consumer = join(root, 'consumer');
  await mkdir(consumer, { recursive: true });
  gitIn(consumer, ['init', '--quiet']);
  gitIn(consumer, ['remote', 'add', 'origin', url]);
  return consumer;
}

test('pin fetch env: without a token only the terminal prompt is off; the git config is untouched', () => {
  const env = pinFetchEnv(undefined, { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'a.b', GIT_CONFIG_VALUE_0: 'c' });
  assert.equal(env.GIT_TERMINAL_PROMPT, '0');
  assert.equal(env.GIT_CONFIG_COUNT, '1');
  assert.equal(env.GIT_CONFIG_KEY_1, undefined);
  assert.equal(env.GIT_CONFIG_VALUE_1, undefined);
});

test('pin fetch env: with a token the header is appended as basic auth, after entries already set', () => {
  const env = pinFetchEnv('tok-test-123', { GIT_CONFIG_COUNT: '3', GIT_CONFIG_KEY_2: 'x.y', GIT_CONFIG_VALUE_2: 'z' });
  assert.equal(env.GIT_CONFIG_COUNT, '4');
  assert.equal(env.GIT_CONFIG_KEY_2, 'x.y');
  assert.equal(env.GIT_CONFIG_KEY_3, 'http.extraheader');
  assert.equal(env.GIT_CONFIG_VALUE_3, `AUTHORIZATION: ${basicFor('tok-test-123')}`);
  const fresh = pinFetchEnv('tok-test-123', {});
  assert.equal(fresh.GIT_CONFIG_COUNT, '1');
  assert.equal(fresh.GIT_CONFIG_KEY_0, 'http.extraheader');
});

test('without pin token: the copy has no token and the parent environment is not changed', () => {
  const base = { PATH: process.env.PATH, FIXTURES_PIN_TOKEN: 'tok-wpt-3d8' };
  const env = withoutPinToken(base);
  assert.equal(env.FIXTURES_PIN_TOKEN, undefined);
  assert.equal(env.PATH, process.env.PATH);
  assert.equal(base.FIXTURES_PIN_TOKEN, 'tok-wpt-3d8');
  assert.ok(!('FIXTURES_PIN_TOKEN' in env));
});

test('generator env: the pin token is not passed to a generator child process; other variables are', () => {
  const env = generatorEnv({ PATH: process.env.PATH, FIXTURES_PIN_TOKEN: 'tok-gen-9b1' }, '/np', { X_EXTRA: '1' });
  assert.equal(env.FIXTURES_PIN_TOKEN, undefined);
  assert.ok(!Object.values(env).includes('tok-gen-9b1'));
  assert.equal(env.NODE_PATH, '/np');
  assert.equal(env.X_EXTRA, '1');
  assert.equal(env.PATH, process.env.PATH);
  // A real child process sees no token in its environment.
  const seenByChild = execFileSync(
    process.execPath,
    ['-e', 'process.stdout.write(String(process.env.FIXTURES_PIN_TOKEN))'],
    { env: generatorEnv({ ...process.env, FIXTURES_PIN_TOKEN: 'tok-gen-9b1' }, '/np') },
  ).toString();
  assert.equal(seenByChild, 'undefined');
});

// Every child process of the pin path is observed with PATH shims (git, bash, tar): each shim logs whether
// FIXTURES_PIN_TOKEN is in its environment, then runs the real binary. Only the git fetch of the pins may see it.
test('pin path children: only the git fetch of the pins has the token; git init/remote, web-pins, git archive and tar do not', async () => {
  const root = await mkdtemp(join(tmpdir(), 'pin-children-'));
  const token = 'tok-children-5e8';
  const logFile = join(root, 'children.log');
  const shimDir = join(root, 'shim');
  const savedPath = process.env.PATH;
  const realOf = (name) => execFileSync('sh', ['-c', `command -v ${name}`]).toString().trim();
  try {
    const { served, pinSha } = await makeOrigin(root);
    const { server, url } = await startOrigin(served, basicFor(token));
    try {
      await mkdir(shimDir, { recursive: true });
      for (const name of ['git', 'bash', 'tar']) {
        const body = [
          '#!/bin/sh',
          'if [ -n "${FIXTURES_PIN_TOKEN+x}" ]; then t=1; else t=0; fi',
          `printf '%s %s %s\\n' '${name}' "$t" "$*" >> '${logFile}'`,
          `exec '${realOf(name)}' "$@"`,
        ].join('\n') + '\n';
        await writeFile(join(shimDir, name), body);
        await chmod(join(shimDir, name), 0o755);
      }
      process.env.PATH = `${shimDir}:${savedPath}`;
      const consumer = await consumerFor(root, url);
      const work = join(root, 'work');
      await mkdir(work, { recursive: true });
      const tars = await withToken(token, () => fetchPins([pinSha], work, consumer));
      const unpacked = join(root, 'unpacked');
      await mkdir(unpacked, { recursive: true });
      await withToken(token, () => extractPin(tars.get(pinSha), unpacked));
      // The SHA check of web-pins.sh may fail on the name's prefix; only the child process matters here.
      await withToken(token, () => resolvePin(PIN_NAMES.manifest)).catch(() => {});

      const lines = (await readFile(logFile, 'utf8')).trim().split('\n');
      for (const line of lines) {
        const [name, flag, ...args] = line.split(' ');
        // `git http-backend` is the fixture origin server of this test (startOrigin), not a pin-path child.
        const fixtureServer = name === 'git' && args[0] === 'http-backend';
        if (flag === '1' && !fixtureServer) assert.ok(name === 'git' && args.includes('fetch'), `token reached a child: ${line}`);
      }
      assert.ok(lines.some((l) => l.startsWith('git 1 ') && l.includes(' fetch ')), `the fetch did not see the token:\n${lines.join('\n')}`);
      for (const want of ['git 0 init', 'git 0 -C', 'bash 0 -c', 'tar 0 -xf', 'bash 0 .github/scripts/web-pins.sh sha']) {
        assert.ok(lines.some((l) => l.startsWith(want)), `no child line starting with '${want}':\n${lines.join('\n')}`);
      }
      assert.ok(lines.some((l) => l.startsWith('git 0 ') && l.includes(' remote get-url origin')), lines.join('\n'));
    } finally {
      server.close();
    }
  } finally {
    process.env.PATH = savedPath;
    await rm(root, { recursive: true, force: true });
  }
});

test('pin fetch error: the token value never appears in the message, and a missing token is named', () => {
  const withTok = pinFetchError('abc', { stderr: 'fatal: refused tok-secret-42\nmore' }, 'tok-secret-42');
  assert.ok(!withTok.message.includes('tok-secret-42'), withTok.message);
  assert.match(withTok.message, /<redacted>/);
  const noTok = pinFetchError('abc', { stderr: 'fatal: could not read Username' }, undefined);
  assert.match(noTok.message, /FIXTURES_PIN_TOKEN is not set/);
  assert.match(noTok.message, /may be private/);
  assert.ok(!noTok.message.includes('\n'));
});

// Runs fn and returns its result with everything it wrote to this process's stdout and stderr.
async function captureOutput(fn) {
  const chunks = [];
  const origOut = process.stdout.write;
  const origErr = process.stderr.write;
  process.stdout.write = (c, ...a) => {
    chunks.push(String(c));
    return origOut.call(process.stdout, c, ...a);
  };
  process.stderr.write = (c, ...a) => {
    chunks.push(String(c));
    return origErr.call(process.stderr, c, ...a);
  };
  try {
    const result = await fn();
    return { result, text: chunks.join('') };
  } finally {
    process.stdout.write = origOut;
    process.stderr.write = origErr;
  }
}

test('public origin, no token: the pin is fetched as before and no authorization header is sent', async () => {
  const root = await mkdtemp(join(tmpdir(), 'pin-public-'));
  try {
    const { served, pinSha } = await makeOrigin(root);
    const { server, url, seen } = await startOrigin(served, null);
    try {
      const consumer = await consumerFor(root, url);
      const work = join(root, 'work');
      await mkdir(work, { recursive: true });
      const { result: tars, text } = await captureOutput(() =>
        withToken(undefined, () => fetchPins([pinSha], work, consumer)),
      );
      await access(tars.get(pinSha));
      assert.ok(seen.length > 0);
      assert.ok(seen.every((h) => h === ''), JSON.stringify(seen));
      assert.ok(!text.includes('x-access-token') && !text.includes('AUTHORIZATION'), text);
    } finally {
      server.close();
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('pin cache: a cached tarball of the SHA is reused without a fetch; an empty cache file is fetched again', async () => {
  const root = await mkdtemp(join(tmpdir(), 'pin-cache-'));
  try {
    const { served, pinSha } = await makeOrigin(root);
    const cacheDir = join(root, 'pin-cache');
    const cachedFile = join(cacheDir, `pin-${pinSha}.tar`);
    const first = await startOrigin(served, null);
    const consumer = await consumerFor(root, first.url);
    let firstBytes;
    try {
      const work = join(root, 'work-1');
      await mkdir(work, { recursive: true });
      const { result: tars } = await captureOutput(() => withToken(undefined, () => fetchPins([pinSha], work, consumer, cacheDir)));
      assert.ok(first.seen.length > 0, 'the first run must fetch the pin');
      firstBytes = await readFile(tars.get(pinSha));
      assert.deepEqual(await readFile(cachedFile), firstBytes, 'the cache holds the archive of the SHA');
    } finally {
      first.server.close();
    }

    // The origin is closed now: a run that reuses the cache must not need it.
    const work2 = join(root, 'work-2');
    await mkdir(work2, { recursive: true });
    const { result: tars2 } = await captureOutput(() => withToken(undefined, () => fetchPins([pinSha], work2, consumer, cacheDir)));
    assert.deepEqual(await readFile(tars2.get(pinSha)), firstBytes, 'a cache hit gives the same bytes as the fetch');

    // Negative control: an empty cache file is not a hit; the pin is fetched again and the file is repaired.
    await writeFile(cachedFile, '');
    const second = await startOrigin(served, null);
    try {
      gitIn(consumer, ['remote', 'set-url', 'origin', second.url]);
      const work3 = join(root, 'work-3');
      await mkdir(work3, { recursive: true });
      await captureOutput(() => withToken(undefined, () => fetchPins([pinSha], work3, consumer, cacheDir)));
      assert.ok(second.seen.length > 0, 'an empty cache file must not be used');
      assert.deepEqual(await readFile(cachedFile), firstBytes, 'the cache file is written again');
    } finally {
      second.server.close();
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('pin cache: a non-empty cache file that is not a tar is fetched again and repaired', async () => {
  const root = await mkdtemp(join(tmpdir(), 'pin-cache-bad-'));
  try {
    const { served, pinSha } = await makeOrigin(root);
    const cacheDir = join(root, 'pin-cache');
    const cachedFile = join(cacheDir, `pin-${pinSha}.tar`);
    await mkdir(cacheDir, { recursive: true });
    await writeFile(cachedFile, 'truncated, not a tar archive');
    const origin = await startOrigin(served, null);
    try {
      const consumer = await consumerFor(root, origin.url);
      const work = join(root, 'work-bad');
      await mkdir(work, { recursive: true });
      const { result: tars } = await captureOutput(() => withToken(undefined, () => fetchPins([pinSha], work, consumer, cacheDir)));
      assert.ok(origin.seen.length > 0, 'a cache file that tar cannot list must not be used');
      assert.deepEqual(await readFile(cachedFile), await readFile(tars.get(pinSha)), 'the cache file is replaced by the archive');
    } finally {
      origin.server.close();
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('private origin with a token: the token is sent and the pin is fetched', async () => {
  const root = await mkdtemp(join(tmpdir(), 'pin-token-'));
  const token = 'tok-good-7f3a';
  try {
    const { served, pinSha } = await makeOrigin(root);
    const { server, url, seen } = await startOrigin(served, basicFor(token));
    try {
      const consumer = await consumerFor(root, url);
      const work = join(root, 'work');
      await mkdir(work, { recursive: true });
      const { result: tars, text } = await captureOutput(() =>
        withToken(token, () => fetchPins([pinSha], work, consumer)),
      );
      await access(tars.get(pinSha));
      assert.ok(seen.includes(basicFor(token)), 'the token header was not sent');
      // The success path does not print the token: not to stdout or stderr, not in the returned paths,
      // and not in the produced tarball.
      assert.ok(!text.includes(token), text);
      for (const p of tars.values()) assert.ok(!p.includes(token), p);
      assert.ok(!(await readFile(tars.get(pinSha))).includes(token), 'token in the tarball');
      // The token is not written to any git config file (the pin repository or the consumer).
      for (const cfg of [join(work, 'pins', '.git', 'config'), join(consumer, '.git', 'config')]) {
        assert.ok(!(await readFile(cfg, 'utf8')).includes(token), cfg);
      }
    } finally {
      server.close();
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('private origin, no token: a clear error that names the variable; the fetch fails (no prompt)', async () => {
  const root = await mkdtemp(join(tmpdir(), 'pin-notoken-'));
  try {
    const { served, pinSha } = await makeOrigin(root);
    const { server, url } = await startOrigin(served, basicFor('tok-required'));
    try {
      const consumer = await consumerFor(root, url);
      const work = join(root, 'work');
      await mkdir(work, { recursive: true });
      await assert.rejects(
        withToken(undefined, () => fetchPins([pinSha], work, consumer)),
        (err) => {
          assert.match(err.message, /cannot fetch pin /);
          assert.match(err.message, /FIXTURES_PIN_TOKEN is not set/);
          assert.match(err.message, /may be private/);
          return true;
        },
      );
    } finally {
      server.close();
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('a wrong token is refused, the error does not contain the token, and no config holds it', async () => {
  const root = await mkdtemp(join(tmpdir(), 'pin-wrong-'));
  const wrong = 'tok-wrong-9c1e';
  try {
    const { served, pinSha } = await makeOrigin(root);
    const { server, url } = await startOrigin(served, basicFor('tok-right-0b2d'));
    try {
      const consumer = await consumerFor(root, url);
      const work = join(root, 'work');
      await mkdir(work, { recursive: true });
      await assert.rejects(
        withToken(wrong, () => fetchPins([pinSha], work, consumer)),
        (err) => {
          assert.match(err.message, /token in FIXTURES_PIN_TOKEN was refused/);
          assert.ok(!err.message.includes(wrong), err.message);
          assert.ok(!String(err.stack ?? '').includes(wrong));
          return true;
        },
      );
      for (const cfg of [join(work, 'pins', '.git', 'config'), join(consumer, '.git', 'config')]) {
        assert.ok(!(await readFile(cfg, 'utf8')).includes(wrong), cfg);
      }
    } finally {
      server.close();
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// Abort (K2, D5-228): a SIGTERM while a reproduction work directory exists removes that directory.
// A directory that existed before the run and the shared ref cache (same name pattern, never created
// through the tracker) survive. TMPDIR is a throwaway root, so the real temporary directory is not touched.
// The child holds the directory, installs the cleanup and signals itself; the handler runs before exit.
test('abort: SIGTERM removes the reproduction work directory; a pre-existing control and the shared ref cache survive', async () => {
  const root = await mkdtemp(join(tmpdir(), 'repro-abort-root-'));
  const control = join(root, 'fixtures-repro-control');
  const sharedCache = join(root, 'fixtures-repro-ref-cache');
  await mkdir(control);
  await mkdir(sharedCache);
  await writeFile(join(sharedCache, 'keep.txt'), 'shared cache');
  try {
    const script = [
      'const [repro, sprz] = process.argv.slice(1);',
      'const { makeReproWorkDir, runTracker } = await import(repro);',
      'const { installAbortCleanup } = await import(sprz);',
      'const fs = await import("node:fs/promises");',
      'const dir = makeReproWorkDir();',
      'await fs.writeFile(dir + "/artifact.bin", "x");',
      'installAbortCleanup(runTracker);',
      'process.stdout.write(dir + "\\n");',
      'process.kill(process.pid, "SIGTERM");',
      'setInterval(() => {}, 1000);',
    ].join('\n');
    const run = spawnSync(process.execPath, [
      '--input-type=module', '-e', script,
      new URL('./fixtures-repro.mjs', import.meta.url).href,
      new URL('./sprzatanie-biegu.mjs', import.meta.url).href,
    ], { encoding: 'utf8', timeout: 20000, env: { ...process.env, TMPDIR: root } });
    const dir = run.stdout.trim();
    assert.equal(run.status, 128 + 15, `exit code of SIGTERM (stderr: ${run.stderr})`);
    assert.ok(dir.startsWith(root), 'work directory was created under the throwaway root');
    assert.equal(existsSync(dir), false, 'work directory removed after SIGTERM');
    assert.equal(existsSync(control), true, 'pre-existing directory survives');
    assert.equal(existsSync(join(sharedCache, 'keep.txt')), true, 'shared ref cache survives');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

// Source guard (K2, D5-228): runReproduction takes its work directory from makeReproWorkDir (a plain
// mkdtemp goes red). The abort test above runs the helper in a child process; this test reads the source.
test('source guard: runReproduction creates its work directory through makeReproWorkDir (a plain mkdtemp goes red)', () => {
  const source = readFileSync(new URL('./fixtures-repro.mjs', import.meta.url), 'utf8');
  const match = /export async function runReproduction\(([\s\S]*?)\n\}/.exec(source);
  assert.ok(match, 'runReproduction is defined in the source');
  assert.match(match[1], /makeReproWorkDir\(\)/);
  assert.doesNotMatch(match[1], /mkdtemp/);
});

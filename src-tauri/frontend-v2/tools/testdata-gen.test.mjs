// Guard of the gpu3d test data (src-tauri/src/gpu3d/testdata): every generator gen-*.cjs is run, and its output must be the
// committed JSON byte for byte. Nothing is written into the repository: the output stays in memory, and the inputs taken
// from git go to a temporary directory that is removed at the end.
// The registry next to this file (testdata-gen.registry.json) lists the generators, their inputs and the JSON files that
// have no generator. A generator that is not listed, or a JSON that is neither generated nor a manual entry with a reason,
// makes the registry test red.
// Generators with mode "node" need only node and the frontend-v2 node_modules, so they run in every node test run of the
// frontend-v2 job. Modes "three" (needs three.js 0.169.0) and "browser" (needs Playwright and Chromium) run only with
// CIV_TESTDATA_EXTERNAL=1, which the CI step after the Playwright install sets; elsewhere they are reported as skipped.
// Mode "excluded" is a generator whose input comes from a cargo test; it is not run here, and its registry entry gives why.
// An excluded entry may carry "partial": a generator input that needs no cargo (given in the entry), and the keys of the
// output that such a run must reproduce. Those keys are compared with the committed JSON in node.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const FRONT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO_ROOT = path.resolve(FRONT, '../..');
const registry = JSON.parse(readFileSync(path.join(FRONT, 'tools/testdata-gen.registry.json'), 'utf8'));
const DIR = path.join(REPO_ROOT, registry.dir);
const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const EXTERNAL = process.env.CIV_TESTDATA_EXTERNAL === '1';
const MODES = new Set(['node', 'three', 'browser', 'excluded']);
const PROBE_VARS = ['NODE_OPTIONS', 'READ_PROBE', 'WEB_PINS_PROBE', 'CI_PATHS_PROBE_LOG', 'CI_WEB_PINS_PROBE_LOG'];

/** Environment of a generator process: the read probes of the CI node steps are not inherited. */
function cleanEnv(extra = {}) {
  const env = { ...process.env, ...extra };
  for (const name of PROBE_VARS) delete env[name];
  return env;
}

/** Lines of .github/scripts/web-pins.tsv: name, full SHA, jobs (comma-separated), purpose, control path. */
function webPinRows() {
  return readFileSync(path.join(REPO_ROOT, '.github/scripts/web-pins.tsv'), 'utf8')
    .split('\n')
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => {
      const [name, sha, jobs] = line.split('\t');
      return { name, sha, jobs: (jobs ?? '').split(',') };
    });
}

/** The first byte where the committed and the generated output differ, with line, column and a short excerpt of each. */
function firstDifference(want, got) {
  const n = Math.min(want.length, got.length);
  let at = 0;
  while (at < n && want[at] === got[at]) at++;
  const before = want.subarray(0, at).toString('utf8');
  const line = before.split('\n').length;
  const column = before.length - before.lastIndexOf('\n');
  const excerpt = (buf) => (at >= buf.length ? '(end of file)' : JSON.stringify(buf.subarray(at, at + 40).toString('utf8')));
  return { byte: at, line, column, committed: excerpt(want), generated: excerpt(got) };
}

function mismatchMessage(entry, want, got) {
  const diff = firstDifference(want, got);
  return [
    `${entry.out}: not the output of ${entry.gen}.`,
    `First difference at byte ${diff.byte} (line ${diff.line}, column ${diff.column}):`,
    `committed ${diff.committed}, generated ${diff.generated}.`,
    `Reproduce with: ${entry.command}`,
  ].join(' ');
}

/** Runs a generator and returns its stdout. The temporary directory is given back to the caller to remove. */
function generate(entry, tmp) {
  const script = path.join(DIR, entry.gen);
  const options = { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] };
  if (entry.mode === 'node') {
    return execFileSync(process.execPath, [script], { ...options, cwd: path.join(REPO_ROOT, 'src-tauri'), env: cleanEnv() });
  }
  if (entry.mode === 'three') {
    const three = process.env.CIV_THREE_DIR;
    assert.ok(three && existsSync(path.join(three, 'build/three.cjs')), 'CIV_THREE_DIR must point at the three@0.169.0 package');
    const source = path.join(tmp, 'battleScene.ts');
    writeFileSync(source, execFileSync('git', ['show', `${PIN}:gra/src/battle/battleScene.ts`], { cwd: REPO_ROOT, maxBuffer: 1 << 28 }));
    const typescript = path.join(FRONT, 'node_modules/typescript');
    return execFileSync(process.execPath, [script, source, three, typescript], { ...options, env: cleanEnv() });
  }
  if (entry.mode === 'browser') {
    const playwright = process.env.PLAYWRIGHT_DIR;
    assert.ok(playwright && existsSync(playwright), 'PLAYWRIGHT_DIR must point at the installed playwright package');
    // The script requires 'playwright' by name, so the directory above the package goes to NODE_PATH.
    return execFileSync(process.execPath, [script], { ...options, cwd: path.join(REPO_ROOT, 'src-tauri'), env: cleanEnv({ NODE_PATH: path.dirname(playwright) }) });
  }
  throw new Error(`${entry.gen}: mode "${entry.mode}" is not run by this test`);
}

/** Runs an excluded generator with the input of its entry `partial`, given as a file, and returns the parsed output. */
function generatePartial(entry, tmp) {
  const input = path.join(tmp, 'partial-input.json');
  writeFileSync(input, entry.partial.input);
  const stdout = execFileSync(process.execPath, [path.join(DIR, entry.gen), input], {
    maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'], cwd: path.join(REPO_ROOT, 'src-tauri'), env: cleanEnv(),
  });
  return JSON.parse(stdout.toString('utf8'));
}

// ---- registry: every file of the directory is accounted for ----

test('registry: every generator of the directory is listed, every listed generator exists, and every mode is known', () => {
  const files = readdirSync(DIR);
  const gens = files.filter((f) => /^gen-.*\.cjs$/.test(f)).sort();
  const listed = registry.generators.map((g) => g.gen);
  for (const gen of gens) {
    assert.ok(listed.includes(gen), [
      `${gen}: not listed in src-tauri/frontend-v2/tools/testdata-gen.registry.json.`,
      'Add an object to its "generators" list (the author of this generator, not the test, makes the entry):',
      `{"gen": "${gen}", "out": "<name>.json" (the JSON it writes, committed next to it), "mode": "node",`,
      '"reads": ["<each input: repo file, git show of a pin, or argument>"], "command": "cd src-tauri && node src/gpu3d/testdata/' +
        `${gen} > src/gpu3d/testdata/<name>.json"}.`,
      'Modes: "node" runs in every node test run; "three" and "browser" run only with CIV_TESTDATA_EXTERNAL=1 (CI);',
      '"excluded" needs "reason" and "writer" (the CIV_..._WRITE variable of its cargo test). A generator that copies',
      'web code needs "webPin" with a row of .github/scripts/web-pins.tsv. Example: the entry of gen-map3d-input.cjs.',
    ].join(' '));
  }
  assert.equal(new Set(listed).size, listed.length, 'a generator is listed twice in the registry');
  for (const entry of registry.generators) {
    assert.ok(files.includes(entry.gen), `${entry.gen}: listed in the registry but not in ${registry.dir}`);
    assert.ok(MODES.has(entry.mode), `${entry.gen}: unknown mode "${entry.mode}"`);
    assert.ok(Array.isArray(entry.reads) && entry.reads.length > 0, `${entry.gen}: reads must name the inputs`);
    assert.ok(typeof entry.command === 'string' && entry.command.length > 0, `${entry.gen}: command must be given`);
    if (entry.mode === 'excluded') {
      assert.ok(entry.reason && entry.reason.length > 0, `${entry.gen}: an excluded generator needs a reason`);
      const variable = /CIV_[A-Z_]+_WRITE/.exec(entry.writer ?? '')?.[0];
      assert.ok(variable, `${entry.gen}: an excluded generator needs "writer" with the variable that makes its cargo test write the input (CIV_..._WRITE)`);
      assert.ok(readFileSync(path.join(REPO_ROOT, 'src-tauri/src/gpu3d/siege_tests.rs'), 'utf8').includes(variable), `${entry.gen}: the writer ${variable} is gone from src-tauri/src/gpu3d/siege_tests.rs`);
    }
    if (entry.partial) {
      assert.equal(entry.mode, 'excluded', `${entry.gen}: "partial" is only for an excluded generator`);
      assert.ok(Array.isArray(entry.partial.keys) && entry.partial.keys.length > 0 && typeof entry.partial.input === 'string', `${entry.gen}: partial needs input and keys`);
    }
  }
});

test('registry: every JSON of the directory is the output of a generator or a manual entry with a reason', () => {
  const files = readdirSync(DIR);
  const jsons = files.filter((f) => f.endsWith('.json')).sort();
  const outs = registry.generators.map((g) => g.out);
  const manual = registry.manual.map((m) => m.file);
  assert.equal(new Set(outs).size, outs.length, 'two generators write the same JSON');
  for (const out of outs) assert.ok(jsons.includes(out), `${out}: output of a generator is missing from ${registry.dir}`);
  for (const file of jsons) {
    const owners = [outs.includes(file), manual.includes(file)].filter(Boolean).length;
    assert.equal(owners, 1, [
      `${file}: must be the output of exactly one generator or a manual entry (${owners} found).`,
      'Add an object to the "manual" list of src-tauri/frontend-v2/tools/testdata-gen.registry.json (the author of this JSON,',
      'not the test, makes the entry), with the reason why no generator writes it:',
      `{"file": "${file}", "reason": "<where the file comes from: a committed input, the Rust test or script that writes it, and which tests read it>"}.`,
    ].join(' '));
  }
  for (const entry of registry.manual) {
    assert.ok(jsons.includes(entry.file), `${entry.file}: manual entry for a file that is not in ${registry.dir}`);
    assert.ok(entry.reason && entry.reason.length > 0, `${entry.file}: manual entry needs a reason`);
  }
  for (const entry of registry.generators) {
    for (const input of entry.reads_json ?? []) {
      assert.ok(manual.includes(input), `${entry.gen}: reads ${input}, which must be a manual entry (a committed input, not a generated output)`);
    }
  }
});

test('registry: a generator that fetches a web pin names a row of web-pins.tsv for frontend-v2, and its code carries that SHA', () => {
  const rows = webPinRows();
  for (const entry of registry.generators.filter((g) => g.webPin)) {
    const row = rows.find((r) => r.name === entry.webPin);
    assert.ok(row, `${entry.gen}: web pin ${entry.webPin} is not in .github/scripts/web-pins.tsv`);
    assert.ok(row.jobs.includes('frontend-v2'), `${entry.gen}: web pin ${entry.webPin} is not fetched by the frontend-v2 job`);
    const source = readFileSync(path.join(DIR, entry.gen), 'utf8');
    assert.ok(source.includes(row.sha.slice(0, 9)), `${entry.gen}: does not use the pin ${row.sha.slice(0, 9)} of ${entry.webPin}`);
  }
  assert.ok(rows.some((r) => r.sha === PIN), 'the pin of the generators is not in web-pins.tsv');
});

// ---- the outputs: each generator, byte for byte ----

/** Why a generator's byte test is not run here, or false when it runs. A skip is reported by node, never a pass. */
function skipReason(entry) {
  if (entry.mode === 'excluded') return `not run here, its input comes from a cargo test: ${entry.reason}`;
  if ((entry.mode === 'three' || entry.mode === 'browser') && !EXTERNAL) {
    return 'needs CIV_TESTDATA_EXTERNAL=1 and the CI step after the Playwright install (three, Chromium)';
  }
  return false;
}

for (const entry of registry.generators) {
  test(`${entry.gen} -> ${entry.out}: the output is the committed file, byte for byte`, { skip: skipReason(entry), timeout: 240000 }, () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'testdata-gen-'));
    try {
      const want = readFileSync(path.join(DIR, entry.out));
      const got = generate(entry, tmp);
      assert.ok(want.equals(got), mismatchMessage(entry, want, got));
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
}

// The keys of an excluded generator's output that need no cargo input (its entry `partial`), byte for byte as JSON values.
for (const entry of registry.generators.filter((g) => g.partial)) {
  test(`${entry.gen} -> ${entry.out}: without its cargo input, the keys ${entry.partial.keys.join(', ')} are the committed ones`, { timeout: 240000 }, () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'testdata-gen-'));
    try {
      const got = generatePartial(entry, tmp);
      const want = JSON.parse(readFileSync(path.join(DIR, entry.out), 'utf8'));
      for (const key of entry.partial.keys) {
        assert.ok(key in want, `${entry.out}: has no key "${key}" to compare`);
        assert.deepEqual(got[key], want[key], `${entry.out}: key "${key}" is not the output of ${entry.gen} on its partial input. Reproduce with: ${entry.command}`);
      }
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
}

test('helpers: the first difference names the byte, the line and the column', () => {
  const diff = firstDifference(Buffer.from('a\nbc\nd'), Buffer.from('a\nbX\nd'));
  assert.deepEqual([diff.byte, diff.line, diff.column], [3, 2, 2]);
  assert.equal(firstDifference(Buffer.from('ab'), Buffer.from('ab')).byte, 2);
});

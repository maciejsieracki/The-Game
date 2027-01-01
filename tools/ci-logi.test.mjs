// Tests of the test-log guard (tools/ci-logi-guard.mjs) and the wrapper it checks
// (.github/scripts/run-logged.sh). R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findViolations, readWorkflows, scriptViolations } from './ci-logi-guard.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WRAPPER = path.join(ROOT, '.github', 'scripts', 'run-logged.sh');

const UPLOAD = `      - name: Test logs (only on failure)
        if: failure()
        uses: actions/upload-artifact@b7c566a772e6b6bfb58ed0dc250532a479d7789f # v6
        with:
          name: test-logs-\${{ github.job }}-\${{ github.run_id }}-\${{ github.run_attempt }}
          path: \${{ runner.temp }}/test-logs/
          retention-days: 7
          if-no-files-found: ignore
`;
const WRAPPED = '        run: ${{ github.workspace }}/.github/scripts/run-logged.sh tests cargo test --locked\n';
const head = (run) => `name: fixture
on: push
jobs:
  t:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09 # v5
      - name: Tests
${run}`;
const fixture = (body) => new Map([['fixture.yml', body]]);

function runWrapper(args, env = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'run-logged-test-'));
  try {
    const result = spawnSync('bash', [WRAPPER, ...args], {
      encoding: 'utf8',
      env: { PATH: process.env.PATH, RUNNER_TEMP: dir, ...env },
    });
    const logPath = path.join(dir, 'test-logs', `${args[0]}.log`);
    let log = null;
    try {
      log = readFileSync(logPath, 'utf8');
    } catch {
      log = null;
    }
    return { status: result.status, stderr: result.stderr, log };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('the repository workflows pass the test-log guard', () => {
  assert.deepEqual(findViolations(readWorkflows(ROOT)), []);
  assert.deepEqual(scriptViolations(ROOT), []);
});

test('the wrapper keeps the exit status and the output of the command', () => {
  const failed = runWrapper(['fail-case', 'bash', '-c', 'echo first; echo oops >&2; exit 3']);
  assert.equal(failed.status, 3);
  assert.match(failed.log, /first/);
  assert.match(failed.log, /oops/);
  const passed = runWrapper(['pass-case', 'bash', '-c', 'echo fine']);
  assert.equal(passed.status, 0);
  assert.equal(passed.log, 'fine\n');
});

test('the wrapper rejects a missing command and an unsafe log name', () => {
  assert.equal(runWrapper(['only-name']).status, 2);
  const unsafe = runWrapper(['a/b', 'true']);
  assert.equal(unsafe.status, 2);
  assert.match(unsafe.stderr, /NAME must be non-empty/);
});

test('an unwrapped test command is a violation', () => {
  const body = head('        run: cargo test --locked\n') + UPLOAD;
  const v = findViolations(fixture(body));
  assert.equal(v.length, 1);
  assert.match(v[0], /not wrapped by run-logged\.sh/);
});

test('a test command in a block run is checked too', () => {
  const body = head('        run: |\n          node --test tools/x.test.mjs\n') + UPLOAD;
  assert.equal(findViolations(fixture(body)).length, 1);
});

test('a wrapped test command without the failure-only upload is a violation', () => {
  const v = findViolations(fixture(head(WRAPPED)));
  assert.equal(v.length, 1);
  assert.match(v[0], /no failure\(\)-only test-logs upload/);
});

test('an upload that is not the last step is a violation', () => {
  const body = head(WRAPPED) + UPLOAD + '      - name: Later\n        run: echo late\n';
  const v = findViolations(fixture(body));
  assert.equal(v.length, 1);
  assert.match(v[0], /not its last step/);
});

test('a wrapped job with the upload as its last step passes', () => {
  assert.deepEqual(findViolations(fixture(head(WRAPPED) + UPLOAD)), []);
});

const winHead = (run) => head(run).replace('runs-on: ubuntu-latest', 'runs-on: windows-latest');
const WRAPPED_BASH = '        shell: bash\n        run: bash ../../.github/scripts/run-logged.sh tests cargo test --locked\n';

test('a windows job wrapped step without shell: bash is a violation', () => {
  const v = findViolations(fixture(winHead(WRAPPED) + UPLOAD));
  assert.equal(v.length, 1);
  assert.match(v[0], /runs on windows .* no shell: bash/);
});

test('a windows job wrapped step with shell: bash and the upload last passes', () => {
  assert.deepEqual(findViolations(fixture(winHead(WRAPPED_BASH) + UPLOAD)), []);
});

test('the shell rule does not apply to a linux job', () => {
  assert.deepEqual(findViolations(fixture(head(WRAPPED) + UPLOAD)), []);
});

test('--no-run compile steps and comments are not test commands', () => {
  const body = head('        run: cargo test --locked --no-run\n          # cargo test is described here\n');
  assert.deepEqual(findViolations(fixture(body)), []);
});

// The manual ignored-tests job (tauri-gpu3d.yml, job ignorowane): its quoted workspace path is a test command.
const IGNOROWANE_UNWRAPPED = '        run: node "$GITHUB_WORKSPACE/tools/ignorowane-testy.mjs" --uruchom --grupa "$GRUPA"\n';
const IGNOROWANE_WRAPPED = '        run: ${{ github.workspace }}/.github/scripts/run-logged.sh ignorowane-tests node "$GITHUB_WORKSPACE/tools/ignorowane-testy.mjs" --uruchom --grupa "$GRUPA"\n';
const GPU3D_LINE = '          cargo test --locked --features gpu3d -- --test-threads=1 2>&1 \\\n';
const asJob = (text, job) => text.replace('\n  t:\n', `\n  ${job}:\n`);

test('an unwrapped ignored-tests run with the quoted workspace path is a violation', () => {
  const v = findViolations(fixture(head(IGNOROWANE_UNWRAPPED) + UPLOAD));
  assert.equal(v.length, 1);
  assert.match(v[0], /not wrapped by run-logged\.sh/);
  assert.match(v[0], /ignorowane-testy\.mjs/);
});

test('a wrapped ignored-tests run with the failure-only upload as last step passes', () => {
  assert.deepEqual(findViolations(fixture(head(IGNOROWANE_WRAPPED) + UPLOAD)), []);
});

test('the ignored-tests list guard (--straznik) is not a test command', () => {
  const straznik = '        run: node "$GITHUB_WORKSPACE/tools/ignorowane-testy.mjs" --straznik\n';
  assert.deepEqual(findViolations(fixture(head(straznik))), []);
});

test('the gpu3d test line is exempt only in job gpu3d of tauri-gpu3d.yml', () => {
  const body = head(`        run: |\n${GPU3D_LINE}`);
  assert.deepEqual(findViolations(new Map([['tauri-gpu3d.yml', asJob(body, 'gpu3d')]])), []);
  assert.equal(findViolations(new Map([['tauri-gpu3d.yml', body]])).length, 1);
  assert.equal(findViolations(new Map([['other.yml', asJob(body, 'gpu3d')]])).length, 1);
});

// Rule 5 (R-CLAUDE-D5-CI-LOGI-NAZWY-20261231): a NAME used twice in one job is a violation; names
// built from a "for VAR in WORDS" loop are expanded over WORDS.
const reuse = (v) => v.filter((m) => /reuses run-logged\.sh NAME/.test(m));
const wrappedAs = (name) =>
  `        run: ${'${{ github.workspace }}'}/.github/scripts/run-logged.sh ${name} cargo test --locked\n`;

test('two static NAMEs that are equal in one job are a violation', () => {
  const body = head(wrappedAs('same') + wrappedAs('same')) + UPLOAD;
  const v = reuse(findViolations(fixture(body)));
  assert.equal(v.length, 1);
  assert.match(v[0], /NAME same \(first at line \d+\)/);
});

test('the same NAME in two different jobs is not a collision', () => {
  const one = head(wrappedAs('same')) + UPLOAD;
  const two = asJob(head(wrappedAs('same')) + UPLOAD, 'u');
  assert.deepEqual(reuse(findViolations(new Map([['a.yml', one + '\n' + two.slice(two.indexOf('\n  u:'))]]))), []);
});

test('a loop NAME whose expansion collides with a static NAME is a violation', () => {
  const loop = '        run: |\n          for h in one two; do\n';
  const call = `            ${'${{ github.workspace }}'}/.github/scripts/run-logged.sh dom-$h node x.mjs\n          done\n`;
  const body = head(loop + call + wrappedAs('dom-one')) + UPLOAD;
  assert.equal(reuse(findViolations(fixture(body))).length, 1);
});

test('a loop with a repeated word is a violation', () => {
  const loop = '        run: |\n          for h in one one; do\n';
  const call = `            ${'${{ github.workspace }}'}/.github/scripts/run-logged.sh dom-$h node x.mjs\n          done\n`;
  assert.equal(reuse(findViolations(fixture(head(loop + call) + UPLOAD))).length, 1);
});

test('a loop with distinct words and a NAME from a file path is not a violation', () => {
  const loop = '        run: |\n          for h in one two; do\n';
  const call = `            ${'${{ github.workspace }}'}/.github/scripts/run-logged.sh dom-$h node x.mjs\n          done\n`;
  const pathName = `            "$rl" "$name" node --test "$file"\n`;
  const body = head(loop + call + wrappedAs('other') + pathName) + UPLOAD;
  assert.deepEqual(reuse(findViolations(fixture(body))), []);
});

test('two loops over one variable: a call of the first loop still collides with a static NAME', () => {
  const loopA = '        run: |\n          for h in one two; do\n';
  const callA = `            ${'${{ github.workspace }}'}/.github/scripts/run-logged.sh dom-$h node x.mjs\n          done\n`;
  const loopB = '          for h in three; do\n            echo\n          done\n';
  const body = head(loopA + callA + loopB + wrappedAs('dom-one')) + UPLOAD;
  const v = reuse(findViolations(fixture(body)));
  assert.equal(v.length, 1);
  assert.match(v[0], /NAME dom-one \(first at line \d+\)/);
});

test('two loops over one variable: a call of the second loop expands over its own words', () => {
  const loopA = '        run: |\n          for h in one two; do\n';
  const callA = `            ${'${{ github.workspace }}'}/.github/scripts/run-logged.sh dom-$h node x.mjs\n          done\n`;
  const loopB = '          for h in three; do\n';
  const callB = `            ${'${{ github.workspace }}'}/.github/scripts/run-logged.sh dom-$h node y.mjs\n          done\n`;
  const body = head(loopA + callA + loopB + callB) + UPLOAD;
  assert.deepEqual(reuse(findViolations(fixture(body))), []);
  const clash = head(loopA + callA + loopB + callB + wrappedAs('dom-three')) + UPLOAD;
  assert.equal(reuse(findViolations(fixture(clash))).length, 1);
});

test('the wrapper appends to a reused NAME and does not overwrite the log', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'run-logged-reuse-'));
  try {
    const env = { PATH: process.env.PATH, RUNNER_TEMP: dir };
    assert.equal(spawnSync('bash', [WRAPPER, 'reuse', 'bash', '-c', 'echo first'], { encoding: 'utf8', env }).status, 0);
    assert.equal(spawnSync('bash', [WRAPPER, 'reuse', 'bash', '-c', 'echo second'], { encoding: 'utf8', env }).status, 0);
    assert.equal(readFileSync(path.join(dir, 'test-logs', 'reuse.log'), 'utf8'), 'first\nsecond\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a NAME with two loop variables collides with a static NAME of the cartesian expansion', () => {
  const loops = '        run: |\n          for h in a b; do\n            for k in x; do\n';
  const call = `              ${'${{ github.workspace }}'}/.github/scripts/run-logged.sh dom-$h-$k node x.mjs\n            done\n          done\n`;
  const body = head(loops + call + wrappedAs('dom-b-x')) + UPLOAD;
  const v = reuse(findViolations(fixture(body)));
  assert.equal(v.length, 1);
  assert.match(v[0], /NAME dom-b-x \(first at line \d+\)/);
});

test('a NAME with two loop variables and distinct expansions is not a violation', () => {
  const loops = '        run: |\n          for h in a b; do\n            for k in x y; do\n';
  const call = `              ${'${{ github.workspace }}'}/.github/scripts/run-logged.sh dom-$h-$k node x.mjs\n            done\n          done\n`;
  const body = head(loops + call + wrappedAs('dom-c-x')) + UPLOAD;
  assert.deepEqual(reuse(findViolations(fixture(body))), []);
});

test('a NAME with a loop variable and a runtime variable is not checked statically', () => {
  const loop = '        run: |\n          for h in one two; do\n';
  const call = `            ${'${{ github.workspace }}'}/.github/scripts/run-logged.sh dom-$h-$suffix node x.mjs\n          done\n`;
  const body = head(loop + call + wrappedAs('dom-one-x')) + UPLOAD;
  assert.deepEqual(reuse(findViolations(fixture(body))), []);
});

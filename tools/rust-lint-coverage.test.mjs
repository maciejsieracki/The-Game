// Testy strazника pokrycia fmt + clippy (tools/rust-lint-coverage.mjs).
// Uruchomienie: node --test tools/rust-lint-coverage.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  bypassFindings,
  checkCoverage,
  checkTestCoverage,
  parseJobs,
  testCrates,
  testedDirs,
  trackedCargoManifests,
  normalizeDir,
} from './rust-lint-coverage.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

// Zadanie z fmt i clippy -D warnings w katalogu rust-port/foo (domyslne working-directory).
const WORKFLOW_FOO = `name: fixture
"on": push
jobs:
  lint:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - uses: actions/checkout@v4
      - name: Format
        run: cargo fmt --all -- --check
      - name: Clippy
        run: cargo clippy --locked --all-targets -- -D warnings
`;

const MANIFESTS = ['rust-port/foo/Cargo.toml'];
const NO_EXC = [];

function covered(workflowTexts, manifests = MANIFESTS, exceptions = NO_EXC) {
  return checkCoverage({ manifests, workflowTexts, exceptions });
}

test('crate z fmt i clippy -D warnings w tym samym zadaniu jest pokryty', () => {
  const r = covered([WORKFLOW_FOO]);
  assert.deepEqual(r.covered, ['rust-port/foo/Cargo.toml']);
  assert.deepEqual(r.uncovered, []);
});

test('sam fmt bez clippy -D warnings daje brak pokrycia', () => {
  const r = covered([WORKFLOW_FOO.replace(/ {6}- name: Clippy[\s\S]*$/, '')]);
  assert.deepEqual(r.uncovered, ['rust-port/foo/Cargo.toml']);
});

test('clippy bez -D warnings nie liczy sie jako pokrycie', () => {
  const r = covered([WORKFLOW_FOO.replace('-- -D warnings', '')]);
  assert.deepEqual(r.uncovered, ['rust-port/foo/Cargo.toml']);
});

test('fmt i clippy w roznych zadaniach nie tworza pokrycia', () => {
  const wf = `name: split
"on": push
jobs:
  fmt:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - run: cargo fmt --all -- --check
  clippy:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - run: cargo clippy --all-targets -- -D warnings
`;
  assert.deepEqual(covered([wf]).uncovered, ['rust-port/foo/Cargo.toml']);
});

test('--manifest-path wskazuje katalog crate a', () => {
  const wf = `name: mp
"on": push
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - run: cargo fmt --manifest-path rust-port/bar/Cargo.toml -- --check
      - run: cargo clippy --locked --manifest-path rust-port/bar/Cargo.toml -- -D warnings
`;
  const r = covered([wf], ['rust-port/bar/Cargo.toml']);
  assert.deepEqual(r.covered, ['rust-port/bar/Cargo.toml']);
});

test('working-directory kroku nadpisuje domyslne zadania', () => {
  const wf = `name: step-override
"on": push
jobs:
  lint:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - name: Lint other
        working-directory: rust-port/other
        run: |
          cargo fmt --all -- --check
          cargo clippy --all-targets -- -D warnings
`;
  const r = covered([wf], ['rust-port/foo/Cargo.toml', 'rust-port/other/Cargo.toml']);
  assert.deepEqual(r.covered, ['rust-port/other/Cargo.toml']);
  assert.deepEqual(r.uncovered, ['rust-port/foo/Cargo.toml']);
});

test('sztuczny nowy crate bez zadania CI jest czerwony', () => {
  const r = covered([WORKFLOW_FOO], [...MANIFESTS, 'rust-port/sztuczny/Cargo.toml']);
  assert.deepEqual(r.uncovered, ['rust-port/sztuczny/Cargo.toml']);
});

test('wyjatek z powodem zwalnia crate, ale bez powodu jest blad konfiguracji', () => {
  const r = covered([], MANIFESTS, [{ manifest: 'rust-port/foo/Cargo.toml', reason: 'test' }]);
  assert.deepEqual(r.excepted.map((e) => e.manifest), ['rust-port/foo/Cargo.toml']);
  assert.throws(
    () => covered([], MANIFESTS, [{ manifest: 'rust-port/foo/Cargo.toml', reason: '  ' }]),
    /wyjatek bez powodu/,
  );
});

test('wyjatek bez sledzonego Cargo.toml jest nieaktualny', () => {
  const r = covered([], [], [{ manifest: 'rust-port/gone/Cargo.toml', reason: 'x' }]);
  assert.deepEqual(r.stale, ['rust-port/gone/Cargo.toml']);
});

test('gra* jest poza zakresem, pozostale Cargo.toml sa sledzone', () => {
  const files = [
    'gra/Cargo.toml',
    'gra-robocza/x/Cargo.toml',
    'gra-kanon/Cargo.toml',
    'rust-port/foo/Cargo.toml',
    'rust-port/foo/src/lib.rs',
    'src-tauri/Cargo.toml',
  ];
  assert.deepEqual(trackedCargoManifests(files), ['rust-port/foo/Cargo.toml', 'src-tauri/Cargo.toml']);
});

test('parser zadan zatrzymuje sie na kluczu najwyzszego poziomu', () => {
  const wf = `name: p
jobs:
  a:
    runs-on: x
  b:
    runs-on: y
concurrency:
  group: z
`;
  assert.deepEqual(parseJobs(wf).map((j) => j.name), ['a', 'b']);
  assert.ok(!parseJobs(wf)[1].lines.some((l) => l.includes('group: z')));
});

test('normalizacja katalogow', () => {
  assert.equal(normalizeDir('"./rust-port/foo/"'), 'rust-port/foo');
  assert.equal(normalizeDir(''), '.');
  assert.equal(normalizeDir('.'), '.');
});

// ---- test rule: cargo test per crate directory ----

const WORKFLOW_FOO_TEST = `name: foo-tests
"on": push
jobs:
  tests:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - uses: actions/checkout@v4
      - name: Tests
        run: cargo test --locked --all-targets --no-fail-fast
`;

const FOO_WITH_TESTS = [{ manifest: 'rust-port/foo/Cargo.toml', hasTests: true }];
const NO_TEST_EXC = [];

function tested(workflowTexts, crates = FOO_WITH_TESTS, exceptions = NO_TEST_EXC) {
  return checkTestCoverage({ crates, workflowTexts, exceptions });
}

test('test rule: crate with tests and a cargo test step in its directory is covered', () => {
  const r = tested([WORKFLOW_FOO_TEST]);
  assert.deepEqual(r.covered, ['rust-port/foo/Cargo.toml']);
  assert.deepEqual(r.uncovered, []);
});

test('test rule: fmt and clippy steps alone do not cover the tests of a crate', () => {
  const r = tested([WORKFLOW_FOO]);
  assert.deepEqual(r.uncovered, ['rust-port/foo/Cargo.toml']);
});

test('test rule: a cargo test mentioned only in a YAML comment does not count', () => {
  const wf = WORKFLOW_FOO_TEST.replace('        run: cargo test --locked --all-targets --no-fail-fast', '        # cargo test --locked');
  assert.deepEqual(tested([wf]).uncovered, ['rust-port/foo/Cargo.toml']);
});

test('test rule: cargo test with --manifest-path covers only that crate', () => {
  const wf = `name: mp-test
"on": push
jobs:
  tests:
    runs-on: ubuntu-latest
    steps:
      - run: cargo test --locked --manifest-path rust-port/bar/Cargo.toml
`;
  const r = checkTestCoverage({
    crates: [
      { manifest: 'rust-port/bar/Cargo.toml', hasTests: true },
      { manifest: 'rust-port/foo/Cargo.toml', hasTests: true },
    ],
    workflowTexts: [wf],
    exceptions: [],
  });
  assert.deepEqual(r.covered, ['rust-port/bar/Cargo.toml']);
  assert.deepEqual(r.uncovered, ['rust-port/foo/Cargo.toml']);
});

test('test rule: a crate without tests needs no test step', () => {
  const r = tested([WORKFLOW_FOO], [{ manifest: 'rust-port/foo/Cargo.toml', hasTests: false }]);
  assert.deepEqual(r.covered, []);
  assert.deepEqual(r.uncovered, []);
  assert.deepEqual(r.stale, []);
});

test('test rule: an exception with a reason covers an untested crate that has tests', () => {
  const r = tested([WORKFLOW_FOO], FOO_WITH_TESTS, [{ manifest: 'rust-port/foo/Cargo.toml', reason: 'test' }]);
  assert.deepEqual(r.excepted.map((e) => e.manifest), ['rust-port/foo/Cargo.toml']);
  assert.deepEqual(r.uncovered, []);
});

test('test rule: an exception for a crate that is already covered is stale', () => {
  const r = tested([WORKFLOW_FOO_TEST], FOO_WITH_TESTS, [{ manifest: 'rust-port/foo/Cargo.toml', reason: 'test' }]);
  assert.deepEqual(r.stale, ['rust-port/foo/Cargo.toml']);
});

test('test rule: an exception for a crate without tests is stale', () => {
  const r = tested([WORKFLOW_FOO], [{ manifest: 'rust-port/foo/Cargo.toml', hasTests: false }], [
    { manifest: 'rust-port/foo/Cargo.toml', reason: 'test' },
  ]);
  assert.deepEqual(r.stale, ['rust-port/foo/Cargo.toml']);
});

test('test rule: a test exception without a reason is a configuration error', () => {
  assert.throws(
    () => tested([WORKFLOW_FOO], FOO_WITH_TESTS, [{ manifest: 'rust-port/foo/Cargo.toml', reason: ' ' }]),
    /wyjatek bez powodu/,
  );
});

test('test rule: a crate has tests only when its own sources contain a test attribute', () => {
  const manifests = ['rust-port/renderer/Cargo.toml', 'rust-port/renderer/tools/x/Cargo.toml', 'rust-port/bare/Cargo.toml'];
  const files = {
    'rust-port/renderer/src/lib.rs': 'pub fn f() {}',
    'rust-port/renderer/tools/x/src/lib.rs': '#[test]\nfn nested() {}',
    'rust-port/bare/src/lib.rs': '#[tokio::test]\nasync fn a() {}',
  };
  const crates = testCrates(manifests, Object.keys(files), (f) => files[f]);
  assert.deepEqual(crates, [
    { manifest: 'rust-port/renderer/Cargo.toml', hasTests: false },
    { manifest: 'rust-port/renderer/tools/x/Cargo.toml', hasTests: true },
    { manifest: 'rust-port/bare/Cargo.toml', hasTests: true },
  ]);
});

test('test rule: testedDirs collects every directory with a cargo test step', () => {
  assert.deepEqual([...testedDirs([WORKFLOW_FOO_TEST, WORKFLOW_FOO])], ['rust-port/foo']);
  assert.deepEqual([...testedDirs([WORKFLOW_FOO])], []);
});

test('CLI na prawdziwym repo: kazdy sledzony crate pokryty albo jawny wyjatek', () => {
  const root = path.resolve(here, '..');
  const res = spawnSync(process.execPath, [path.join(here, 'rust-lint-coverage.mjs'), '--root', root], {
    encoding: 'utf8',
  });
  assert.equal(res.status, 0, res.stdout + res.stderr);
});

// ---- test rule: steps that compile only, or cannot fail the workflow, do not cover ----

function testWorkflow(jobExtra, stepHead, runLine) {
  return `name: test-variants
"on": push
jobs:
  tests:
    runs-on: ubuntu-latest${jobExtra}
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - uses: actions/checkout@v4
      - name: Tests
${stepHead}        run: ${runLine}
`;
}

test('test rule: cargo test --no-run only compiles and does not cover the crate', () => {
  const r = tested([testWorkflow('', '', 'cargo test --locked --all-targets --no-run')]);
  assert.deepEqual(r.covered, []);
  assert.deepEqual(r.uncovered, ['rust-port/foo/Cargo.toml']);
});

test('test rule: continue-on-error: true on the step does not cover the crate', () => {
  const r = tested([testWorkflow('', '        continue-on-error: true\n', 'cargo test --locked --all-targets')]);
  assert.deepEqual(r.uncovered, ['rust-port/foo/Cargo.toml']);
});

test('test rule: continue-on-error written on the step dash line does not cover the crate', () => {
  const wf = testWorkflow('', '', 'cargo test --locked --all-targets').replace(
    '      - name: Tests\n',
    '      - continue-on-error: true\n        name: Tests\n',
  );
  assert.deepEqual(tested([wf]).uncovered, ['rust-port/foo/Cargo.toml']);
});

test('test rule: continue-on-error: false on the step still covers the crate', () => {
  const r = tested([testWorkflow('', '        continue-on-error: false\n', 'cargo test --locked --all-targets')]);
  assert.deepEqual(r.covered, ['rust-port/foo/Cargo.toml']);
});

test('test rule: if: false on the step does not cover the crate', () => {
  const r = tested([testWorkflow('', '        if: false\n', 'cargo test --locked --all-targets')]);
  assert.deepEqual(r.uncovered, ['rust-port/foo/Cargo.toml']);
});

test('test rule: if: ${{ false }} on the step does not cover the crate', () => {
  const r = tested([testWorkflow('', '        if: ${{ false }}\n', 'cargo test --locked --all-targets')]);
  assert.deepEqual(r.uncovered, ['rust-port/foo/Cargo.toml']);
});

test('test rule: continue-on-error: true on the job does not cover the crate', () => {
  const r = tested([testWorkflow('\n    continue-on-error: true', '', 'cargo test --locked --all-targets')]);
  assert.deepEqual(r.uncovered, ['rust-port/foo/Cargo.toml']);
});

test('test rule: if: false on the job does not cover the crate', () => {
  const r = tested([testWorkflow('\n    if: false', '', 'cargo test --locked --all-targets')]);
  assert.deepEqual(r.uncovered, ['rust-port/foo/Cargo.toml']);
});

test('test rule: a --no-run step does not hide a real cargo test step in the same crate', () => {
  const wf = `name: mixed
"on": push
jobs:
  tests:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - name: Compile
        run: cargo test --locked --all-targets --no-run
      - name: Run
        run: cargo test --locked --all-targets --no-fail-fast
`;
  assert.deepEqual(tested([wf]).covered, ['rust-port/foo/Cargo.toml']);
});

test('test rule: path-qualified and parameterised test attributes count as tests', () => {
  const manifests = ['rust-port/a/Cargo.toml', 'rust-port/b/Cargo.toml', 'rust-port/c/Cargo.toml'];
  const files = {
    'rust-port/a/src/lib.rs': '#[tokio::test(flavor = "multi_thread")]\nasync fn a() {}',
    'rust-port/b/tests/t.rs': '#[rstest]\nfn b(#[values(1)] x: u8) {}',
    'rust-port/c/src/lib.rs': '#[test_case(1)]\nfn c(x: u8) {}',
  };
  const crates = testCrates(manifests, Object.keys(files), (f) => files[f]);
  assert.deepEqual(crates.map((c) => c.hasTests), [true, true, true]);
});

test('test rule: cfg(test) and similarly named attributes are not test functions', () => {
  const manifests = ['rust-port/d/Cargo.toml'];
  const files = {
    'rust-port/d/src/lib.rs': '#[cfg(test)]\nmod tests {}\n#[testing_helper]\nfn h() {}\n#[rstest_helper]\nfn g() {}',
  };
  const crates = testCrates(manifests, Object.keys(files), (f) => files[f]);
  assert.deepEqual(crates, [{ manifest: 'rust-port/d/Cargo.toml', hasTests: false }]);
});

// ---- bypass: a command that cannot fail a run is not coverage, and is reported ----

const CMDS = {
  fmt: 'cargo fmt --all -- --check',
  clippy: 'cargo clippy --locked --all-targets -- -D warnings',
  test: 'cargo test --locked --all-targets --no-fail-fast',
};
const KINDS = ['fmt', 'clippy', 'test'];

// One step in one job runs the command of `kind`, changed by `form` (job / step / run keys).
// form.jobAfter is job-level YAML placed after the steps block (valid, and easy to miss).
function bypassWorkflow(kind, form) {
  const cmd = form.cmd ? form.cmd(CMDS[kind]) : CMDS[kind];
  const block = [form.pre, cmd, form.post].filter((x) => x !== undefined);
  const run = block.length > 1 ? `|\n          ${block.join('\n          ')}` : cmd;
  const stepHead = form.dashKey
    ? '      - continue-on-error: true\n        name: Step\n'
    : '      - name: Step\n';
  return `name: bypass
"on": push
jobs:
  lint:
    runs-on: ubuntu-latest${form.job ?? ''}
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - uses: actions/checkout@v4
${stepHead}${form.step ?? ''}        run: ${run}
${form.jobAfter ?? ''}`;
}

// fmt and clippy need both commands in one job: a clean step of the other command is appended
// (before any job-level key placed after the steps).
function bypassWithClean(kind, form) {
  const other = kind === 'fmt' ? 'clippy' : 'fmt';
  const body = bypassWorkflow(kind, { ...form, jobAfter: '' });
  return body + `      - name: Clean\n        run: ${CMDS[other]}\n` + (form.jobAfter ?? '');
}

const BYPASS_FORMS = {
  'step continue-on-error: true': { step: '        continue-on-error: true\n' },
  'step dash-line continue-on-error: true': { dashKey: true },
  'job continue-on-error: true': { job: '\n    continue-on-error: true' },
  'step if: false': { step: '        if: false\n' },
  'step if: ${{ false }}': { step: '        if: ${{ false }}\n' },
  'job if: false': { job: '\n    if: false' },
  'step if: failure()': { step: '        if: failure()\n' },
  'step if: 0': { step: '        if: 0\n' },
  "step if: ''": { step: "        if: ''\n" },
  'step if: ${{ 0 }}': { step: '        if: ${{ 0 }}\n' },
  'step if: null': { step: '        if: null\n' },
  'job continue-on-error: true after the steps': { jobAfter: '    continue-on-error: true\n' },
  'job if: false after the steps': { jobAfter: '    if: false\n' },
  'run ends with || true': { cmd: (c) => `${c} || true` },
  'run ends with || :': { cmd: (c) => `${c} || :` },
  'run ends with || exit 0': { cmd: (c) => `${c} || exit 0` },
  'run ends with || echo': { cmd: (c) => `${c} || echo "lint failed"` },
  'run ends with || cat log.txt': { cmd: (c) => `${c} || cat log.txt` },
  'run ends with || /bin/true': { cmd: (c) => `${c} || /bin/true` },
  'run ends with || (exit 0)': { cmd: (c) => `${c} || (exit 0)` },
  'run ends with ; true': { cmd: (c) => `${c}; true` },
  'run negated with ! ': { cmd: (c) => `! ${c}` },
  'run negated after ; ': { cmd: (c) => `echo start; ! ${c}` },
  'set +e before the command': { pre: 'set +e' },
  'piped to tee without pipefail': { cmd: (c) => `${c} 2>&1 | tee out.log` },
  'piped to tee in a step with shell: bash -e {0}': {
    step: '        shell: bash -e {0}\n',
    cmd: (c) => `${c} 2>&1 | tee out.log`,
  },
  // Round 2 (Final Control findings 1-4): errexit, background, chains, if conditions, negated groups.
  'shell: bash {0} (no errexit) then echo done': { step: '        shell: bash {0}\n', post: 'echo done' },
  'shell: sh {0} (no errexit) then ; echo done': {
    step: '        shell: sh {0}\n',
    cmd: (c) => `${c}; echo done`,
  },
  'shell: pwsh then echo done': { step: '        shell: pwsh\n', post: 'echo done' },
  'shell: bash -e {0} with set +e before': { step: '        shell: bash -e {0}\n', pre: 'set +e', post: 'echo done' },
  'run in background with &': { cmd: (c) => `${c} &` },
  'run in background with & and wait': { cmd: (c) => `${c} & wait` },
  'run chained after || on the same line': { cmd: (c) => `true || ${c}` },
  'run chained after && on the same line': { cmd: (c) => `true && ${c}` },
  'run in an if condition on one line': { cmd: (c) => `if ${c}; then echo ok; fi` },
  'run in an if condition on its own line': { pre: 'if', cmd: (c) => c, post: 'then echo ok; fi' },
  'run negated as ! ( cargo ... ) group': { cmd: (c) => `! ( ${c} )` },
  // Round 2 review (Evaluator findings 1-2): && after the command with a later command in the step.
  'run followed by && echo ok, then a later command': { cmd: (c) => `${c} && echo ok`, post: 'echo done' },
};

// Forms that must keep counting as coverage (no false alarms).
const CONTROL_FORMS = {
  'piped with set -eo pipefail': { pre: 'set -eo pipefail', cmd: (c) => `${c} 2>&1 | tee out.log` },
  'piped in a step with shell: bash': {
    step: '        shell: bash\n',
    cmd: (c) => `${c} 2>&1 | tee out.log`,
  },
  'piped in a step with shell: "bash"': {
    step: '        shell: "bash"\n',
    cmd: (c) => `${c} 2>&1 | tee out.log`,
  },
  'piped in a step with shell: bash -eo pipefail {0}': {
    step: '        shell: bash -eo pipefail {0}\n',
    cmd: (c) => `${c} 2>&1 | tee out.log`,
  },
  'step continue-on-error: false': { step: '        continue-on-error: false\n' },
  'step if: true': { step: '        if: true\n' },
  'job continue-on-error: false after the steps': { jobAfter: '    continue-on-error: false\n' },
  'step if: (success() || failure()) && ...': {
    step: "        if: (success() || failure()) && steps.rust.outcome == 'success'\n",
  },
  // Round 2 controls: redirections that are not background, chains after the command, errexit forms.
  'run with 2>&1 redirect': { cmd: (c) => `${c} 2>&1` },
  'run with &> log redirect': { cmd: (c) => `${c} &> out.log` },
  'run with >& log redirect': { cmd: (c) => `${c} >& out.log` },
  'run followed by && echo ok': { cmd: (c) => `${c} && echo ok` },
  'shell: bash {0} with the command as the last command': { step: '        shell: bash {0}\n' },
  'shell: bash {0} with set -e then echo done': {
    step: '        shell: bash {0}\n',
    pre: 'set -e',
    post: 'echo done',
  },
  'shell: bash plain (-eo pipefail) then echo done': { step: '        shell: bash\n', post: 'echo done' },
  'shell: bash -e {0} then echo done': { step: '        shell: bash -e {0}\n', post: 'echo done' },
  'shell: sh (sh -e {0}) then echo done': { step: '        shell: sh\n', post: 'echo done' },
  'run in the body of an if (errexit on)': {
    pre: 'if [ -n "$RUN_LINT" ]; then',
    post: 'fi',
  },
  // Round 2 review (Evaluator finding 3): a pipe inside quotes is data, not a pipe.
  'pipe character inside double quotes is not a pipe': { cmd: (c) => `${c} --skip "a|b"` },
  'pipe character inside single quotes is not a pipe': { cmd: (c) => `${c} --skip 'a|b'` },
};

for (const [name, form] of Object.entries(BYPASS_FORMS)) {
  for (const kind of KINDS) {
    test(`bypass: ${name} does not cover ${kind} and is reported`, () => {
      const text = kind === 'test' ? bypassWorkflow(kind, form) : bypassWithClean(kind, form);
      const crateResult =
        kind === 'test'
          ? checkTestCoverage({ crates: FOO_WITH_TESTS, workflowTexts: [text], exceptions: NO_TEST_EXC })
          : checkCoverage({ manifests: MANIFESTS, workflowTexts: [text], exceptions: NO_EXC });
      assert.deepEqual(crateResult.covered, []);
      assert.deepEqual(crateResult.uncovered, MANIFESTS);
      const kinds = bypassFindings([{ file: 'ci.yml', text }]).map((f) => f.kind);
      assert.ok(kinds.includes(kind), `no ${kind} bypass finding in: ${kinds}`);
    });
  }
}

for (const [name, form] of Object.entries(CONTROL_FORMS)) {
  for (const kind of KINDS) {
    test(`bypass control: ${name} still covers ${kind}`, () => {
      const text = kind === 'test' ? bypassWorkflow(kind, form) : bypassWithClean(kind, form);
      const crateResult =
        kind === 'test'
          ? checkTestCoverage({ crates: FOO_WITH_TESTS, workflowTexts: [text], exceptions: NO_TEST_EXC })
          : checkCoverage({ manifests: MANIFESTS, workflowTexts: [text], exceptions: NO_EXC });
      assert.deepEqual(crateResult.covered, MANIFESTS);
      assert.deepEqual(bypassFindings([{ file: 'ci.yml', text }]), []);
    });
  }
}

test('bypass: a finding names file, line, job, step and reason', () => {
  const text = bypassWorkflow('clippy', { step: '        continue-on-error: true\n' });
  const found = bypassFindings([{ file: '.github/workflows/x.yml', text }]);
  const lineNo = text.split('\n').findIndex((l) => l.includes('cargo clippy')) + 1;
  assert.equal(found.length, 1);
  assert.equal(found[0].file, '.github/workflows/x.yml');
  assert.equal(found[0].line, lineNo);
  assert.equal(found[0].job, 'lint');
  assert.equal(found[0].step, 'Step');
  assert.equal(found[0].kind, 'clippy');
  assert.match(found[0].reason, /step-level continue-on-error/);
});

const REAL_WORKFLOWS_DIR = path.resolve(here, '..', '.github', 'workflows');
const realWorkflows = readdirSync(REAL_WORKFLOWS_DIR)
  .filter((f) => /\.ya?ml$/.test(f))
  .sort()
  .map((f) => ({ file: f, text: readFileSync(path.join(REAL_WORKFLOWS_DIR, f), 'utf8') }));
const RUST_LINT = realWorkflows.find((w) => w.file === 'rust-lint.yml').text;

test('bypass: the committed workflows have no bypass finding', () => {
  assert.deepEqual(bypassFindings(realWorkflows), []);
});

test('mutation: || true added to the real clippy commands of rust-lint.yml is reported', () => {
  const mutated = RUST_LINT.replace(/(cargo clippy --locked --all-targets -- -D warnings)/g, '$1 || true');
  const n = (RUST_LINT.match(/cargo clippy --locked --all-targets -- -D warnings/g) || []).length;
  assert.ok(n >= 1);
  const found = bypassFindings([{ file: 'rust-lint.yml', text: mutated }]);
  assert.equal(found.length, n);
  assert.ok(found.every((f) => f.kind === 'clippy' && /fallback/.test(f.reason)));
});

test('mutation: continue-on-error added to the real cargo test steps of rust-lint.yml is reported', () => {
  const mutated = RUST_LINT.replace(
    /^( {8})(run: \$\{\{ github\.workspace \}\}\/\.github\/scripts\/run-logged\.sh \S+ cargo test --locked --all-targets --no-fail-fast)$/gm,
    '$1continue-on-error: true\n$1$2',
  );
  const n = (RUST_LINT.match(/^ {8}run: \$\{\{ github\.workspace \}\}\/\.github\/scripts\/run-logged\.sh \S+ cargo test --locked --all-targets --no-fail-fast$/gm) || []).length;
  assert.ok(n >= 1);
  const found = bypassFindings([{ file: 'rust-lint.yml', text: mutated }]);
  assert.equal(found.length, n);
  assert.ok(found.every((f) => f.kind === 'test' && /step-level continue-on-error/.test(f.reason)));
});

// ---- after-steps placement: job-level keys below the steps block are job-level keys ----

test('after-steps defaults: working-directory placed after the steps still sets the crate directory', () => {
  const wf = `name: after-steps-defaults
"on": push
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Format
        run: cargo fmt --all -- --check
      - name: Clippy
        run: cargo clippy --locked --all-targets -- -D warnings
    defaults:
      run:
        working-directory: rust-port/foo
`;
  assert.deepEqual(covered([wf]).covered, MANIFESTS);
  assert.deepEqual(bypassFindings([{ file: 'ci.yml', text: wf }]), []);
});

test('after-steps defaults: a shell placed after the steps decides pipefail for the piped step', () => {
  const steps = `    steps:
      - uses: actions/checkout@v4
      - name: Format
        run: cargo fmt --all -- --check
      - name: Clippy
        run: cargo clippy --locked --all-targets -- -D warnings 2>&1 | tee out.log
`;
  const head = `name: after-steps-shell
"on": push
jobs:
  lint:
    runs-on: ubuntu-latest
`;
  const plain = head + steps + '    defaults:\n      run:\n        shell: bash\n        working-directory: rust-port/foo\n';
  const noPipefail = head + steps + '    defaults:\n      run:\n        shell: bash -e {0}\n        working-directory: rust-port/foo\n';
  assert.deepEqual(covered([plain]).covered, MANIFESTS);
  assert.deepEqual(bypassFindings([{ file: 'ci.yml', text: plain }]), []);
  const found = bypassFindings([{ file: 'ci.yml', text: noPipefail }]);
  assert.equal(found.length, 1);
  assert.equal(found[0].kind, 'clippy');
  assert.match(found[0].reason, /no pipefail/);
});

// Appends job-level lines at the end of one job (below its steps block), keeping the rest of the file.
function appendToJob(text, jobName, extraLines) {
  const lines = text.split('\n');
  const job = parseJobs(text).find((j) => j.name === jobName);
  if (!job) throw new Error(`no job ${jobName}`);
  const headerIdx = job.headerLine - 1;
  let end = headerIdx + 1 + job.lines.length;
  while (end > headerIdx + 1 && lines[end - 1].trim() === '') end--;
  lines.splice(end, 0, ...extraLines);
  return lines.join('\n');
}

function withRealWorkflow(mutated) {
  return realWorkflows.map((w) => (w.file === 'rust-lint.yml' ? { ...w, text: mutated } : w));
}

test('mutation: job-level continue-on-error placed after the steps of view-model is reported for fmt and clippy', () => {
  const mutated = appendToJob(RUST_LINT, 'view-model', ['    continue-on-error: true']);
  const found = bypassFindings([{ file: 'rust-lint.yml', text: mutated }]).filter((f) => f.job === 'view-model');
  assert.deepEqual(found.map((f) => f.kind), ['fmt', 'clippy']);
  assert.ok(found.every((f) => /job-level/.test(f.reason)));
  const cov = checkCoverage({
    manifests: ['rust-port/view-model/Cargo.toml'],
    workflowTexts: withRealWorkflow(mutated).map((w) => w.text),
  });
  assert.deepEqual(cov.uncovered, ['rust-port/view-model/Cargo.toml']);
});

test('mutation: job-level if: false placed after the steps of view-model-tests is reported for test', () => {
  const mutated = appendToJob(RUST_LINT, 'view-model-tests', ['    if: false']);
  const found = bypassFindings([{ file: 'rust-lint.yml', text: mutated }]).filter(
    (f) => f.job === 'view-model-tests',
  );
  assert.ok(found.length >= 1);
  assert.ok(found.every((f) => f.kind === 'test' && /job-level/.test(f.reason)));
  const cov = checkTestCoverage({
    crates: [{ manifest: 'rust-port/view-model/Cargo.toml', hasTests: true }],
    workflowTexts: withRealWorkflow(mutated).map((w) => w.text),
    exceptions: NO_TEST_EXC,
  });
  assert.deepEqual(cov.uncovered, ['rust-port/view-model/Cargo.toml']);
});

// ---- round 2: errexit, background, if conditions, step names, Windows default shell ----

// The view-model test step, as wrapped by run-logged.sh (R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231).
const TEST_RUN_LINE = '        run: ${{ github.workspace }}/.github/scripts/run-logged.sh view-model-tests cargo test --locked --all-targets --no-fail-fast';

test('mutation: shell: bash {0} with echo done after the view-model cargo test is reported', () => {
  const mutated = RUST_LINT.replace(
    TEST_RUN_LINE,
    '        shell: bash {0}\n        run: |\n          cargo test --locked --all-targets --no-fail-fast\n          echo done',
  );
  assert.notEqual(mutated, RUST_LINT);
  const found = bypassFindings([{ file: 'rust-lint.yml', text: mutated }]);
  assert.equal(found.length, 1);
  assert.equal(found[0].job, 'view-model-tests');
  assert.equal(found[0].kind, 'test');
  assert.match(found[0].reason, /no errexit/);
  const cov = checkTestCoverage({
    crates: [{ manifest: 'rust-port/view-model/Cargo.toml', hasTests: true }],
    workflowTexts: withRealWorkflow(mutated).map((w) => w.text),
    exceptions: NO_TEST_EXC,
  });
  assert.deepEqual(cov.uncovered, ['rust-port/view-model/Cargo.toml']);
});

test('mutation: shell: bash {0} with echo done after each real cargo fmt step is reported', () => {
  const FMT_RUN = /^( {8})run: (cargo fmt --all -- --check)$/gm;
  const n = (RUST_LINT.match(FMT_RUN) || []).length;
  assert.ok(n >= 1);
  const mutated = RUST_LINT.replace(FMT_RUN, '$1shell: bash {0}\n$1run: |\n          $2\n          echo done');
  const found = bypassFindings([{ file: 'rust-lint.yml', text: mutated }]);
  assert.equal(found.length, n);
  assert.ok(found.every((f) => f.kind === 'fmt' && /no errexit/.test(f.reason)));
});

test('mutation: a & after the view-model cargo test is reported as background', () => {
  const mutated = RUST_LINT.replace(TEST_RUN_LINE, `${TEST_RUN_LINE} &`);
  const found = bypassFindings([{ file: 'rust-lint.yml', text: mutated }]);
  assert.equal(found.length, 1);
  assert.equal(found[0].job, 'view-model-tests');
  assert.match(found[0].reason, /background/);
});

test('names: cargo in a step name, a with: or env: value is not a command and does not cover', () => {
  const text = `name: names
"on": push
jobs:
  lint:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - name: cargo fmt --all -- --check; cargo clippy --locked -- -D warnings; cargo test --locked
        run: echo nothing
      - name: Tests
        run: echo nothing
        env:
          NOTE: cargo test --locked
`;
  const cov = checkCoverage({ manifests: MANIFESTS, workflowTexts: [text], exceptions: NO_EXC });
  assert.deepEqual(cov.covered, []);
  assert.deepEqual([...testedDirs([text])], []);
  assert.deepEqual(bypassFindings([{ file: 'ci.yml', text }]), []);
});

function windowsWorkflow(runSteps) {
  return `name: win
"on": push
jobs:
  tests:
    runs-on: windows-latest
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - uses: actions/checkout@v4
${runSteps}`;
}

test('no errexit: cargo test before echo done on a Windows runner (pwsh default) does not cover', () => {
  // One step with two commands: each step is its own shell, so a second step would not matter.
  const text = windowsWorkflow(
    '      - name: Tests\n        run: |\n          cargo test --locked --all-targets\n          echo done\n',
  );
  assert.deepEqual([...testedDirs([text])], []);
  const found = bypassFindings([{ file: 'win.yml', text }]);
  assert.equal(found.length, 1);
  assert.equal(found[0].kind, 'test');
  assert.match(found[0].reason, /no errexit/);
});

test('no errexit: cargo test as the last command on a Windows runner still covers', () => {
  const text = windowsWorkflow('      - name: Tests\n        run: cargo test --locked --all-targets\n');
  assert.deepEqual([...testedDirs([text])], ['rust-port/foo']);
  assert.deepEqual(bypassFindings([{ file: 'win.yml', text }]), []);
});

// ---- round 2 review: runs-on expression (matrix.os) may be Windows; && after cargo ----

function matrixWorkflow(runSteps, shellLine = '') {
  return `name: matrix
"on": push
jobs:
  tests:
    runs-on: \${{ matrix.os }}
    defaults:
      run:
        working-directory: rust-port/foo
    steps:
      - uses: actions/checkout@v4
      - name: Tests
${shellLine}${runSteps}`;
}

test('no errexit: cargo test before echo done on a runs-on matrix expression does not cover', () => {
  // The matrix may select windows-latest, whose default shell (pwsh) has no errexit.
  const text = matrixWorkflow('        run: |\n          cargo test --locked --all-targets\n          echo done\n');
  assert.deepEqual([...testedDirs([text])], []);
  const found = bypassFindings([{ file: 'matrix.yml', text }]);
  assert.equal(found.length, 1);
  assert.equal(found[0].kind, 'test');
  assert.match(found[0].reason, /no errexit/);
});

test('no errexit: a runs-on matrix expression with explicit shell: bash -e {0} still covers', () => {
  const text = matrixWorkflow(
    '        run: |\n          cargo test --locked --all-targets\n          echo done\n',
    '        shell: bash -e {0}\n',
  );
  assert.deepEqual([...testedDirs([text])], ['rust-port/foo']);
  assert.deepEqual(bypassFindings([{ file: 'matrix.yml', text }]), []);
});

test('no errexit: cargo test as the last command on a runs-on matrix expression still covers', () => {
  const text = matrixWorkflow('        run: cargo test --locked --all-targets\n');
  assert.deepEqual([...testedDirs([text])], ['rust-port/foo']);
  assert.deepEqual(bypassFindings([{ file: 'matrix.yml', text }]), []);
});

test('&& after cargo: a cargo test && echo ok is covered only when it is the last command', () => {
  const last = matrixWorkflow('        run: cargo test --locked --all-targets && echo ok\n', '        shell: bash -e {0}\n');
  assert.deepEqual([...testedDirs([last])], ['rust-port/foo']);
  assert.deepEqual(bypassFindings([{ file: 'matrix.yml', text: last }]), []);
  const later = matrixWorkflow(
    '        run: |\n          cargo test --locked --all-targets && echo ok\n          echo done\n',
    '        shell: bash -e {0}\n',
  );
  assert.deepEqual([...testedDirs([later])], []);
  const found = bypassFindings([{ file: 'matrix.yml', text: later }]);
  assert.equal(found.length, 1);
  assert.match(found[0].reason, /chained with &&/);
});

test('mutation: runs-on ${{ matrix.os }} plus echo done after the view-model-tests cargo test is reported', () => {
  const runsOnMatrix = (text) =>
    text.replace(/(  view-model-tests:\n(?:    .*\n)*?    runs-on: )ubuntu-latest/, '$1${{ matrix.os }}');
  // Matrix runner alone: the cargo test step is the last command, so it still counts.
  assert.deepEqual(bypassFindings([{ file: 'rust-lint.yml', text: runsOnMatrix(RUST_LINT) }]), []);
  const mutated = runsOnMatrix(RUST_LINT).replace(
    TEST_RUN_LINE,
    '        run: |\n          cargo test --locked --all-targets --no-fail-fast\n          echo done',
  );
  assert.notEqual(mutated, runsOnMatrix(RUST_LINT));
  const found = bypassFindings([{ file: 'rust-lint.yml', text: mutated }]);
  assert.equal(found.length, 1);
  assert.equal(found[0].job, 'view-model-tests');
  assert.equal(found[0].kind, 'test');
  assert.match(found[0].reason, /no errexit/);
});

test('mutation: && echo ok plus echo done after the view-model cargo test is reported', () => {
  const mutated = RUST_LINT.replace(
    TEST_RUN_LINE,
    '        shell: bash -e {0}\n        run: |\n          cargo test --locked --all-targets --no-fail-fast && echo ok\n          echo done',
  );
  assert.notEqual(mutated, RUST_LINT);
  const found = bypassFindings([{ file: 'rust-lint.yml', text: mutated }]);
  assert.equal(found.length, 1);
  assert.equal(found[0].job, 'view-model-tests');
  assert.match(found[0].reason, /chained with &&/);
});

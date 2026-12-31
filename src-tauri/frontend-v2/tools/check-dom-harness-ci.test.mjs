// Tests for the dom-harness CI guard (tools/check-dom-harness-ci.mjs). Run: node --test tools/check-dom-harness-ci.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkDomHarnessCi, loadRepoInputs, stripComments } from './check-dom-harness-ci.mjs';

const REASON = 'Synthetic test entry: not wired into CI by this fixture.';

/** Builds a synthetic input; `files` maps harness file names to their source text. */
function fixture({ files, scripts = {}, workflows = [], exceptions = {} }) {
  return {
    harnessFiles: Object.keys(files),
    readHarness: (name) => files[name] ?? '',
    scripts,
    workflowTexts: workflows,
    exceptions,
  };
}

test('real repo: every run-*.mjs is run by CI or has a reasoned entry', () => {
  const result = checkDomHarnessCi(loadRepoInputs());
  assert.deepEqual(result.errors, []);
});

test('real repo: the Start Rust path harness is wired into CI through an npm script', () => {
  const result = checkDomHarnessCi(loadRepoInputs());
  assert.ok(result.covered.includes('run-newgame-rust-path.mjs'));
  assert.ok(!result.uncovered.includes('run-newgame-rust-path.mjs'));
});

test('unlisted runner that CI does not run is an error', () => {
  const result = checkDomHarnessCi(fixture({
    files: { 'run-a.mjs': '', 'run-b.mjs': '' },
    scripts: { a: 'node tools/dom-harness/run-a.mjs' },
    workflows: ['run: npm run a'],
  }));
  assert.deepEqual(result.uncovered, ['run-b.mjs']);
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0], /run-b\.mjs/);
});

test('uncovered runner with a reasoned entry passes', () => {
  const result = checkDomHarnessCi(fixture({
    files: { 'run-a.mjs': '', 'run-b.mjs': '' },
    scripts: { a: 'node tools/dom-harness/run-a.mjs' },
    workflows: ['run: npm run a'],
    exceptions: { 'run-b.mjs': REASON },
  }));
  assert.deepEqual(result.errors, []);
});

test('entry for a runner that CI already runs is stale and an error', () => {
  const result = checkDomHarnessCi(fixture({
    files: { 'run-a.mjs': '' },
    scripts: { a: 'node tools/dom-harness/run-a.mjs' },
    workflows: ['run: npm run a'],
    exceptions: { 'run-a.mjs': REASON },
  }));
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0], /stale exception/);
});

test('entry for a file that does not exist is an error', () => {
  const result = checkDomHarnessCi(fixture({
    files: {},
    exceptions: { 'run-gone.mjs': REASON },
  }));
  assert.equal(result.errors.length, 1);
  assert.match(result.errors[0], /missing harness file/);
});

test('entry without a real reason is an error', () => {
  for (const reason of ['', '   ', 'too short']) {
    const result = checkDomHarnessCi(fixture({
      files: { 'run-b.mjs': '' },
      exceptions: { 'run-b.mjs': reason },
    }));
    assert.ok(result.errors.some((e) => /without a reason/.test(e)), `reason ${JSON.stringify(reason)} must be rejected`);
  }
});

test('npm script not invoked by a workflow does not count as CI coverage', () => {
  const result = checkDomHarnessCi(fixture({
    files: { 'run-a.mjs': '' },
    scripts: { a: 'node tools/dom-harness/run-a.mjs' },
    workflows: ['run: npm run other'],
    exceptions: {},
  }));
  assert.deepEqual(result.uncovered, ['run-a.mjs']);
  assert.equal(result.errors.length, 1);
});

test('a runner spawned by a covered runner (quoted file name) is covered', () => {
  const result = checkDomHarnessCi(fixture({
    files: {
      'run-top.mjs': "spawn(process.execPath, [join(dir, 'run-child.mjs')]);",
      'run-child.mjs': '',
    },
    scripts: { top: 'node tools/dom-harness/run-top.mjs' },
    workflows: ['run: npm run top'],
  }));
  assert.deepEqual(result.uncovered, []);
  assert.deepEqual(result.errors, []);
});

test('an unquoted mention in a comment does not count as coverage', () => {
  const result = checkDomHarnessCi(fixture({
    files: {
      'run-top.mjs': '// compare with run-doc.mjs (see the header)\n',
      'run-doc.mjs': '',
    },
    scripts: { top: 'node tools/dom-harness/run-top.mjs' },
    workflows: ['run: npm run top'],
  }));
  assert.deepEqual(result.uncovered, ['run-doc.mjs']);
});

test('a quoted file name in a line comment does not count as coverage', () => {
  const result = checkDomHarnessCi(fixture({
    files: {
      'run-top.mjs': "// the child is documented as 'run-doc.mjs' (not spawned here)\n",
      'run-doc.mjs': '',
    },
    scripts: { top: 'node tools/dom-harness/run-top.mjs' },
    workflows: ['run: npm run top'],
  }));
  assert.deepEqual(result.uncovered, ['run-doc.mjs']);
});

test('a quoted file name in a block comment does not count as coverage', () => {
  const result = checkDomHarnessCi(fixture({
    files: {
      'run-top.mjs': "/* legacy: spawn(process.execPath, [join(dir, 'run-doc.mjs')]); */\n",
      'run-doc.mjs': '',
    },
    scripts: { top: 'node tools/dom-harness/run-top.mjs' },
    workflows: ['run: npm run top'],
  }));
  assert.deepEqual(result.uncovered, ['run-doc.mjs']);
});

test('code after a string that contains // or /* is still scanned', () => {
  const result = checkDomHarnessCi(fixture({
    files: {
      'run-top.mjs': "const url = 'http://example.test/*'; spawn(process.execPath, [join(dir, 'run-child.mjs')]);\n",
      'run-child.mjs': '',
    },
    scripts: { top: 'node tools/dom-harness/run-top.mjs' },
    workflows: ['run: npm run top'],
  }));
  assert.deepEqual(result.uncovered, []);
});

test('stripComments removes line and block comments and keeps string literals', () => {
  assert.equal(stripComments("a(); // 'x.mjs'\nb();"), "a(); \nb();");
  // A block comment becomes one space, so the surrounding spaces stay: "a(); " + " " + " b();".
  assert.equal(stripComments("a(); /* 'x.mjs' */ b();"), "a();   b();");
  assert.equal(stripComments("s = 'http://h/*';"), "s = 'http://h/*';");
});

test('an imported helper is followed; a runner that only the helper mentions in a comment is not', () => {
  const result = checkDomHarnessCi(fixture({
    files: {
      'run-top.mjs': "import { x } from './helper.mjs';",
      'helper.mjs': '// doc: run-doc.mjs is described elsewhere\n',
      'run-doc.mjs': '',
    },
    scripts: { top: 'node tools/dom-harness/run-top.mjs' },
    workflows: ['run: npm run top'],
  }));
  assert.deepEqual(result.uncovered, ['run-doc.mjs']);
});

const LOOP_WORKFLOW = [
  'run: |',
  '  for h in run-a run-b; do',
  '    node "tools/dom-harness/$h.mjs" --flag || { echo "::error::$h"; rc=1; }',
  '  done',
].join('\n');

test('a workflow loop that runs the harness by its loop variable is CI coverage', () => {
  const result = checkDomHarnessCi(fixture({
    files: { 'run-a.mjs': '', 'run-b.mjs': '' },
    workflows: [LOOP_WORKFLOW],
  }));
  assert.deepEqual(result.uncovered, []);
  assert.deepEqual(result.errors, []);
});

test('a workflow loop whose body does not run the harness by the loop variable is not coverage', () => {
  const result = checkDomHarnessCi(fixture({
    files: { 'run-a.mjs': '', 'run-b.mjs': '' },
    workflows: ['run: |\n  for h in run-a run-b; do echo "$h"; done'],
  }));
  assert.deepEqual(result.uncovered, ['run-a.mjs', 'run-b.mjs']);
});

test('a loop quoted in a YAML comment line is not coverage', () => {
  const commented = LOOP_WORKFLOW.split('\n').map((line) => `# ${line}`).join('\n');
  const result = checkDomHarnessCi(fixture({
    files: { 'run-a.mjs': '', 'run-b.mjs': '' },
    workflows: [commented],
  }));
  assert.deepEqual(result.uncovered, ['run-a.mjs', 'run-b.mjs']);
});

test('real repo: the repin harnesses of the four-harness CI loop are run by CI and have no exception', () => {
  const inputs = loadRepoInputs();
  const result = checkDomHarnessCi(inputs);
  for (const f of ['run-repin-ui2c.mjs', 'run-repin-ui3b.mjs', 'run-repin-ui3c.mjs', 'run-repin-ui3d.mjs']) {
    assert.ok(result.covered.includes(f), `${f} must be covered by CI`);
    assert.ok(!Object.prototype.hasOwnProperty.call(inputs.exceptions, f), `${f} must not keep an exception`);
  }
});

test('a loop that only echoes the harness path through the loop variable is not coverage', () => {
  const result = checkDomHarnessCi(fixture({
    files: { 'run-a.mjs': '', 'run-b.mjs': '' },
    workflows: ['run: |\n  for h in run-a run-b; do echo "tools/dom-harness/$h.mjs"; done'],
  }));
  assert.deepEqual(result.uncovered, ['run-a.mjs', 'run-b.mjs']);
});

test('a loop-variable path after a trailing YAML comment on the node line is still coverage', () => {
  const result = checkDomHarnessCi(fixture({
    files: { 'run-a.mjs': '' },
    workflows: ['run: |\n  for h in run-a; do\n    node "tools/dom-harness/$h.mjs" --x # runs the harness\n  done'],
  }));
  assert.deepEqual(result.uncovered, []);
});

test('a file name only in a trailing YAML comment is not coverage', () => {
  const result = checkDomHarnessCi(fixture({
    files: { 'run-a.mjs': '' },
    workflows: ['run: npm run other # tools/dom-harness/run-a.mjs'],
    scripts: { other: 'echo nothing' },
  }));
  assert.deepEqual(result.uncovered, ['run-a.mjs']);
});

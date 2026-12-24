// Tests for tools/bramki-przed-push.mjs. Run: node --test tools/bramki-przed-push.test.mjs
// Fixture tests are pure. The repository tests check the real map against the real
// workflows and Cargo manifests, so a new workflow, crate or gate without a map entry fails here.
// Messages in this file are ASCII on purpose (code-language lint).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_BASE_REF,
  buildGraph,
  cargoTargetProvider,
  dependentClosure,
  globToRegExp,
  loadCrateTexts,
  loadMap,
  matchesAny,
  missingTools,
  nearestCrate,
  parseArgs,
  parseCargoPathDeps,
  parseWorkflowPaths,
  planGates,
  runGate,
  sampleFromGlob,
  summarize,
  UsageError,
} from './bramki-przed-push.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, '..');
const TOOL = path.join(HERE, 'bramki-przed-push.mjs');
const map = loadMap(path.join(HERE, 'bramki-przed-push.map.json'));
const realGraph = buildGraph(loadCrateTexts(REPO_ROOT));
const realWorkflowFiles = readdirSync(path.join(REPO_ROOT, '.github', 'workflows'))
  .filter((f) => /\.ya?ml$/.test(f))
  .sort();

const fixtureCargo = new Map([
  ['a', '[dependencies]\nb = { path = "../b" }\n'],
  ['b', '[dependencies]\nc = { path = "../c" }\n'],
  ['c', '[package]\nname = "c"\n'],
  ['d', '[dependencies.a]\npath = "../a"\n'],
]);
const fixtureGraph = buildGraph(fixtureCargo);

test('glob: "**/" matches zero or more directories and "*" stays in one segment', () => {
  assert.ok(globToRegExp('**/Cargo.toml').test('Cargo.toml'));
  assert.ok(globToRegExp('**/Cargo.toml').test('a/b/Cargo.toml'));
  assert.ok(!globToRegExp('**/Cargo.toml').test('xCargo.toml'));
  assert.ok(globToRegExp('rust-port/**').test('rust-port/engine/src/x.rs'));
  assert.ok(!globToRegExp('rust-port/**').test('rust-port-x/a'));
  assert.ok(globToRegExp('tools/cargo-locked-check*.mjs').test('tools/cargo-locked-check.mjs'));
  assert.ok(!globToRegExp('tools/cargo-locked-check*.mjs').test('tools/cargo-locked-check/x.mjs'));
  assert.ok(matchesAny('anything/at/all', ['**']));
});

test('Cargo: inline tables, table form and dev-dependencies give path deps; features and package are ignored', () => {
  const text = [
    '[package]',
    'name = "x"',
    '[dependencies]',
    'civ-engine = { path = "../engine" }',
    'serde = "1"',
    '[dependencies.civ-view-model]',
    'path = "../view-model"',
    '[dev-dependencies]',
    'foo = { path = "../foo", optional = true }',
    '[features]',
    'gpu = ["civ-renderer/gpu"]',
  ].join('\n');
  assert.deepEqual(parseCargoPathDeps(text), ['../engine', '../view-model', '../foo']);
});

test('graph: dependents are transitive and direction is correct', () => {
  assert.deepEqual(dependentClosure('c', fixtureGraph.dependents), ['a', 'b', 'd']);
  assert.deepEqual(dependentClosure('a', fixtureGraph.dependents), ['d']);
  assert.deepEqual(dependentClosure('d', fixtureGraph.dependents), []);
});

test('nearest crate: the deepest Cargo.toml directory owns the file', () => {
  const dirs = ['.', 'rust-port/renderer', 'rust-port/renderer/tools/web_compare/engine_inputs'];
  assert.equal(nearestCrate('rust-port/renderer/src/lib.rs', dirs), 'rust-port/renderer');
  assert.equal(nearestCrate('rust-port/renderer/tools/web_compare/engine_inputs/src/main.rs', dirs),
    'rust-port/renderer/tools/web_compare/engine_inputs');
  assert.equal(nearestCrate('rust-port/rendererx/a.rs', ['rust-port/renderer']), null);
});

test('workflow paths: only paths: lists count, negations are dropped, branches are not paths', () => {
  const yml = [
    'name: t',
    '"on":',
    '  push:',
    '    branches:',
    '      - autobot/real24-staging',
    '    paths:',
    '      - "src-tauri/**"',
    '      - ".github/workflows/x.yml"',
    '      - "!gra/**"',
    '  pull_request:',
    '    paths:',
    '      - tools/cargo-lock-wersje*.mjs',
    'permissions:',
    '  contents: read',
  ].join('\n');
  assert.deepEqual(parseWorkflowPaths(yml), ['src-tauri/**', '.github/workflows/x.yml', 'tools/cargo-lock-wersje*.mjs']);
  assert.equal(sampleFromGlob('**/Cargo.toml'), 'd/Cargo.toml');
  assert.equal(sampleFromGlob('tools/cargo-lock-wersje*.mjs'), 'tools/cargo-lock-wersjex.mjs');
});

const fixtureMap = {
  bramki: {
    fast: { szybka: true, polecenia: [['true']] },
    slow: { szybka: false, polecenia: [['true']] },
    engineTest: { szybka: true, polecenia: [['true']] },
  },
  reguly: [
    { opis: 'lib.rs test', wzorce: ['src-tauri/src/lib.rs'], bramki: ['engineTest'] },
    { opis: 'all', ogolna: true, wzorce: ['**'], bramki: ['fast'] },
  ],
  pozaCrate: ['a/front/**'],
  crate: {
    a: { bramki: ['slow'] },
    b: { bramki: ['slow', 'engineTest'] },
    c: { bramki: [] },
    d: { bramki: [] },
  },
};

test('plan: quick gates come first, reasons name the file and the rule or crate', () => {
  const plan = planGates(['src-tauri/src/lib.rs', 'c/readme.md'], fixtureMap, fixtureGraph);
  // fast (rule "**"), engineTest (rule lib.rs and crate b), then slow (crate a, long) last.
  assert.deepEqual(plan.gates.map((g) => g.nazwa), ['fast', 'engineTest', 'slow']);
  assert.deepEqual(plan.gates.map((g) => g.szybka), [true, true, false]);
  const engine = plan.gates.find((g) => g.nazwa === 'engineTest');
  assert.ok(engine.powody.includes('src-tauri/src/lib.rs: lib.rs test'));
});

test('plan: a changed crate selects the gates of crates that depend on it (K4)', () => {
  // graph: a -> b -> c, d -> a. Changing c selects c's gates plus b, a and d gates.
  const plan = planGates(['c/src/lib.rs'], fixtureMap, fixtureGraph);
  const slow = plan.gates.find((g) => g.nazwa === 'slow');
  assert.ok(slow, 'slow gate of crate a (dependent of c) is selected');
  assert.ok(slow.powody.some((p) => p.includes('crate a zalezy od c')), slow.powody.join(' | '));
  const engine = plan.gates.find((g) => g.nazwa === 'engineTest');
  assert.ok(engine, 'gate of crate b (dependent of c) is selected');
});

test('plan: a file under an excluded path does not select crate gates', () => {
  const plan = planGates(['a/front/x.js'], fixtureMap, fixtureGraph);
  assert.ok(!plan.gates.some((g) => g.nazwa === 'slow'));
  // Only the general rule applies to it, so it has no code gate and is listed for a manual check.
  assert.deepEqual(plan.bezBramki, ['a/front/x.js']);
});

test('plan: a file that selects no gate is reported as without gate', () => {
  const emptyMap = { bramki: {}, reguly: [], crate: {} };
  const plan = planGates(['docs/x.md'], emptyMap, fixtureGraph);
  assert.deepEqual(plan.bezBramki, ['docs/x.md']);
});

test('plan: a general rule adds its gate but does not make the file covered', () => {
  const plan = planGates(['docs/readme.md'], fixtureMap, fixtureGraph);
  assert.deepEqual(plan.gates.map((g) => g.nazwa), ['fast']);
  assert.deepEqual(plan.bezBramki, ['docs/readme.md']);
});

test('plan: a file in a crate with a code gate is not reported as without gate', () => {
  const plan = planGates(['c/src/lib.rs'], fixtureMap, fixtureGraph);
  assert.deepEqual(plan.bezBramki, []);
});

test('plan: a crate with an empty gate list is reported with its reason', () => {
  const crateMap = { bramki: { fast: { szybka: true, polecenia: [['true']] } }, reguly: [{ opis: 'all', ogolna: true, wzorce: ['**'], bramki: ['fast'] }], crate: { c: { bramki: [], powod: 'testowane tylko w CI' } } };
  const plan = planGates(['c/src/lib.rs'], crateMap, fixtureGraph);
  assert.deepEqual(plan.bezBramki, ['c/src/lib.rs']);
  assert.ok(plan.notes.includes('crate c bez bramki kodowej: testowane tylko w CI'), plan.notes.join(' | '));
});

test('summary: never claims a full green while long gates were not run or a gate is unchecked', () => {
  const longNotRun = summarize([
    { nazwa: 'fast', status: 'ZIELONA' },
    { nazwa: 'slow', status: 'NIE URUCHOMIONO' },
  ]);
  assert.equal(longNotRun.exitCode, 0);
  assert.ok(!longNotRun.lines.join('\n').includes('wszystkie wybrane bramki zielone'));
  assert.ok(longNotRun.lines.join('\n').includes('NIE URUCHOMIONO'));

  const unchecked = summarize([{ nazwa: 'fp', status: 'NIE SPRAWDZONO', powod: 'brak narzedzia actionlint' }]);
  assert.equal(unchecked.exitCode, 2);
  assert.ok(unchecked.lines.join('\n').includes('brak narzedzia actionlint'));

  const red = summarize([{ nazwa: 'x', status: 'CZERWONA' }, { nazwa: 'y', status: 'NIE SPRAWDZONO' }]);
  assert.equal(red.exitCode, 1);

  const allGreen = summarize([{ nazwa: 'x', status: 'ZIELONA' }]);
  assert.equal(allGreen.exitCode, 0);
  assert.ok(allGreen.lines.join('\n').includes('wszystkie wybrane bramki zielone'));
});

test('arguments: unknown options and missing values are usage errors', () => {
  assert.throws(() => parseArgs(['--nope']), UsageError);
  assert.throws(() => parseArgs(['--base']), UsageError);
  assert.throws(() => parseArgs(['--base', '--plan']), UsageError);
  const opts = parseArgs(['--plan', '--pelne', '--base', 'origin/x']);
  assert.equal(opts.plan, true);
  assert.equal(opts.pelne, true);
  assert.equal(opts.ref, 'origin/x');
  assert.equal(DEFAULT_BASE_REF, 'origin/rust-port-wip/civ3-claude-20261220');
});

test('runner: missing tool and missing input are not checked, never green', () => {
  assert.deepEqual(missingTools(['node']), []);
  assert.deepEqual(missingTools(['bramki-no-such-tool-xyz']), ['bramki-no-such-tool-xyz']);
  const ctx = { root: REPO_ROOT, baseSha: 'HEAD', cargoTarget: () => '/unused' };
  const noTool = runGate({ narzedzia: ['bramki-no-such-tool-xyz'], polecenia: [['true']] }, ctx);
  assert.equal(noTool.status, 'NIE SPRAWDZONO');
  assert.ok(noTool.powod.includes('bramki-no-such-tool-xyz'));
  const noInput = runGate({ wymagaSciezek: ['no/such/dir'], polecenia: [['true']] }, ctx);
  assert.equal(noInput.status, 'NIE SPRAWDZONO');
});

test('runner: a program that does not exist (exit 127) is not checked, never red (K6)', () => {
  const ctx = { root: REPO_ROOT, baseSha: 'HEAD', cargoTarget: () => '/unused' };
  const noProgram = runGate({ polecenia: [['bramki-no-such-tool-xyz', '--version']] }, ctx);
  assert.equal(noProgram.status, 'NIE SPRAWDZONO', JSON.stringify(noProgram));
  assert.ok(noProgram.powod.includes('bramki-no-such-tool-xyz'));
  assert.equal(noProgram.polecenie, undefined);
});

test('runner: exit 127 from a program that exists is not checked, with a reason that says so', () => {
  const ctx = { root: REPO_ROOT, baseSha: 'HEAD', cargoTarget: () => '/unused' };
  const inner = runGate({ polecenia: [[process.execPath, '-e', 'process.exit(127)']] }, ctx);
  assert.equal(inner.status, 'NIE SPRAWDZONO', JSON.stringify(inner));
  assert.ok(inner.powod.includes('kod 127'), inner.powod);
  assert.ok(!inner.powod.includes('brak polecenia'), inner.powod);
});

test('runner: exit status decides red and green; base placeholder is replaced', () => {
  const ctx = { root: REPO_ROOT, baseSha: 'abc123', cargoTarget: () => '/unused' };
  const green = runGate({ polecenia: [[process.execPath, '-e', 'process.exit(0)']] }, ctx);
  assert.equal(green.status, 'ZIELONA');
  const red = runGate({ polecenia: [[process.execPath, '-e', 'process.exit(3)']] }, ctx);
  assert.equal(red.status, 'CZERWONA');
  assert.equal(red.kod, 3);
  const base = runGate({ polecenia: [[process.execPath, '-e', 'process.exit(process.argv[1]==="abc123"?0:4)', '{BAZA}']] }, ctx);
  assert.equal(base.status, 'ZIELONA');
});

test('runner: cargo gates get the private target and the incremental and debug settings', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'bramki-test-'));
  try {
    const script = 'process.exit(process.env.CARGO_INCREMENTAL === "0" && process.env.CARGO_PROFILE_TEST_DEBUG === "0" && process.env.CARGO_TARGET_DIR === process.argv[1] ? 0 : 5)';
    const ctx = { root: REPO_ROOT, baseSha: 'abc', cargoTarget: () => dir };
    const result = runGate({ cargo: true, polecenia: [[process.execPath, '-e', script, dir]] }, ctx);
    assert.equal(result.status, 'ZIELONA', JSON.stringify(result));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('cargo target: a temporary directory is removed by cleanup, a --cel-cargo directory is kept', () => {
  const made = mkdtempSync(path.join(tmpdir(), 'bramki-provider-'));
  const temp = cargoTargetProvider(null, () => made);
  assert.equal(temp.get(), made);
  temp.cleanup();
  assert.equal(existsSync(made), false, 'temporary target removed');

  const kept = mkdtempSync(path.join(tmpdir(), 'bramki-kept-'));
  try {
    const fixed = cargoTargetProvider(kept, () => {
      throw new Error('must not create a temporary directory');
    });
    assert.equal(fixed.get(), kept);
    fixed.cleanup();
    assert.equal(existsSync(kept), true, '--cel-cargo directory kept');
  } finally {
    rmSync(kept, { recursive: true, force: true });
  }
});

// ---- repository tests: the real map against the real workflows and manifests ----

test('map: every workflow in .github/workflows has a map entry and vice versa', () => {
  assert.deepEqual(Object.keys(map.workflowy).sort(), realWorkflowFiles);
});

test('map: each workflow has local gates that exist, or a reason for CI-only work', () => {
  for (const [file, entry] of Object.entries(map.workflowy)) {
    for (const gate of entry.lokalne ?? []) {
      assert.ok(map.bramki[gate], `${file}: unknown gate ${gate}`);
    }
    if ((entry.lokalne ?? []).length === 0) {
      assert.ok(typeof entry.tylkoCI === 'string' && entry.tylkoCI.trim() !== '', `${file}: no local gate and no CI-only reason`);
    }
  }
});

// Every path of a workflow with local gates must select one of THAT workflow's local gates. A gate
// of another workflow, or the general "git diff --check", does not count. A path that cannot be
// covered locally is allowed only as an explicit exception ("wyjatki" with a reason), and an
// exception that is no longer needed (the path is covered now) fails the test as stale.
test('map: every path of every workflow selects one of its local gates, or is an explicit exception (K2)', () => {
  for (const file of realWorkflowFiles) {
    const entry = map.workflowy[file];
    const local = new Set(entry.lokalne ?? []);
    if (local.size === 0) {
      continue; // CI-only workflow: its tylkoCI reason is checked by the test above.
    }
    const text = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', file), 'utf8');
    const globs = parseWorkflowPaths(text);
    const exceptions = entry.wyjatki ?? { powod: '', sciezki: [] };
    if (exceptions.sciezki.length > 0) {
      assert.ok(String(exceptions.powod ?? '').trim() !== '', `${file}: exceptions have no reason`);
    }
    for (const excepted of exceptions.sciezki) {
      assert.ok(globs.includes(excepted), `${file}: exception ${excepted} is not a path of this workflow`);
    }
    for (const glob of globs) {
      const sample = sampleFromGlob(glob);
      const plan = planGates([sample], map, realGraph);
      const covered = plan.gates.some((gate) => local.has(gate.nazwa));
      if (exceptions.sciezki.includes(glob)) {
        assert.ok(!covered, `${file}: path ${glob} is covered locally now, remove the stale exception`);
      } else {
        assert.ok(covered, `${file}: path ${glob} (sample ${sample}) selects no local gate of this workflow`);
      }
    }
  }
});

test('K2: a change of src-tauri/tauri.conf.json plans bridge-contract-cjs as a long gate (real map)', () => {
  const plan = planGates(['src-tauri/tauri.conf.json'], map, realGraph);
  const gate = plan.gates.find((g) => g.nazwa === 'bridge-contract-cjs');
  assert.ok(gate, `bridge-contract-cjs missing in ${plan.gates.map((g) => g.nazwa).join(',')}`);
  assert.equal(gate.szybka, false, 'bridge-contract-cjs is long: listed as NOT RUN, not run by default');
});

test('map: every Cargo.toml crate of the repo has a crate entry and existing gates', () => {
  for (const dir of realGraph.dirs) {
    assert.ok(map.crate[dir], `crate ${dir} has no entry in map.crate`);
    if ((map.crate[dir].bramki ?? []).length === 0) {
      assert.ok(map.crate[dir].powod, `crate ${dir} has no gates and no reason`);
    }
  }
  for (const [dir, entry] of Object.entries(map.crate)) {
    assert.ok(realGraph.dirs.includes(dir), `map.crate entry ${dir} is not a crate of the repo`);
    for (const gate of entry.bramki ?? []) {
      assert.ok(map.bramki[gate], `crate ${dir}: unknown gate ${gate}`);
    }
  }
});

test('map: every gate is used, every reference exists, nothing runs in gra/', () => {
  const used = new Set();
  for (const rule of map.reguly) {
    for (const gate of rule.bramki) {
      assert.ok(map.bramki[gate], `rule "${rule.opis}": unknown gate ${gate}`);
      used.add(gate);
    }
  }
  for (const entry of Object.values(map.crate)) {
    for (const gate of entry.bramki ?? []) {
      used.add(gate);
    }
  }
  for (const entry of Object.values(map.workflowy)) {
    for (const gate of entry.lokalne ?? []) {
      used.add(gate);
    }
  }
  for (const [name, gate] of Object.entries(map.bramki)) {
    assert.ok(used.has(name), `gate ${name} is not used by any rule, crate or workflow`);
    assert.ok(!String(gate.katalog ?? '.').startsWith('gra'), `gate ${name} runs in gra/`);
    assert.ok(gate.polecenia.length > 0, `gate ${name} has no commands`);
    for (const argv of gate.polecenia) {
      assert.ok(!argv.join(' ').includes('gra/'), `gate ${name} touches gra/`);
      assert.ok(!argv.join(' ').match(/npm run (build|dev)\b/), `gate ${name} runs npm build or dev`);
    }
  }
});

test('K3: a change of src-tauri/src/lib.rs selects the engine bridge_contract gate', () => {
  const plan = planGates(['src-tauri/src/lib.rs'], map, realGraph);
  const gate = plan.gates.find((g) => g.nazwa === 'bridge-contract-engine');
  assert.ok(gate, 'bridge-contract-engine selected');
  assert.equal(gate.szybka, true);
  assert.deepEqual(gate.polecenia, [['cargo', 'test', '--locked', '--test', 'bridge_contract']]);
  assert.equal(gate.katalog, 'rust-port/engine');
});

test('K4: a change in rust-port/engine/src selects the gates of its real dependents from Cargo.toml', () => {
  const plan = planGates(['rust-port/engine/src/bridge.rs'], map, realGraph);
  const names = plan.gates.map((g) => g.nazwa);
  for (const expected of ['bridge-contract-engine', 'engine-testy', 'client-clippy', 'src-tauri-clippy']) {
    assert.ok(names.includes(expected), `${expected} missing in ${names.join(',')}`);
  }
  const client = plan.gates.find((g) => g.nazwa === 'client-clippy');
  assert.ok(client.powody.some((p) => p.includes('zalezy od rust-port/engine')));
});

test('K5: a Rust file of a crate with an empty gate list gets no crate gate and a note (real map)', () => {
  // engine_inputs has no crate gate of its own. Its only code gate is the path gate of
  // bridge-contract.yml: rust-port/renderer/** triggers that workflow in CI for every file below it.
  // The unit test "crate with an empty gate list" covers the bezBramki report itself.
  const file = 'rust-port/renderer/tools/web_compare/engine_inputs/src/main.rs';
  const plan = planGates([file], map, realGraph);
  assert.ok(plan.notes.some((n) => n.startsWith('crate rust-port/renderer/tools/web_compare/engine_inputs bez bramki kodowej: ')), plan.notes.join(' | '));
  const crateGates = ['engine-clippy', 'engine-testy', 'renderer-clippy', 'renderer-testy', 'bridge-contract-engine'];
  assert.ok(!plan.gates.some((g) => crateGates.includes(g.nazwa)), plan.gates.map((g) => g.nazwa).join(','));
  assert.deepEqual(plan.gates.filter((g) => !g.szybka).map((g) => g.nazwa), ['bridge-contract-cjs']);
});

test('K2: every single-file node --test step of a workflow is a local gate of that workflow', () => {
  for (const file of realWorkflowFiles) {
    const text = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', file), 'utf8');
    for (const m of text.matchAll(/run:\s*node --test\s+(\S+)/g)) {
      const testFile = m[1];
      const local = (map.workflowy[file]?.lokalne ?? []).map((name) => map.bramki[name]);
      const covered = local.some((gate) => (gate?.polecenia ?? []).some((argv) => argv.join(' ') === `node --test ${testFile}`));
      assert.ok(covered, `${file}: node --test ${testFile} is not a local gate of this workflow`);
    }
  }
});

test('K6: the frontend typecheck gate declares npm, so a missing npm is not checked, never red', () => {
  assert.deepEqual(map.bramki['frontend-v2-typecheck'].narzedzia, ['npm']);
});

test('repository: real Cargo graph contains the path dependencies seen in the manifests', () => {
  assert.ok(realGraph.deps.get('src-tauri').has('rust-port/engine'));
  assert.ok(realGraph.deps.get('rust-port/client').has('rust-port/engine'));
  assert.ok(realGraph.deps.get('rust-port/engine').has('rust-port/view-model'));
});

test('usage: the tool prints a plan without running gates (--plan) and exits 0', () => {
  const run = spawnSync(process.execPath, [TOOL, '--plan', '--base', 'HEAD'], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.ok(run.stdout.includes('PLAN bramek przed pushem'));
  assert.ok(run.stdout.includes('(--plan: nic nie uruchomiono)'));
});

test('usage: an unknown option exits 2 with a message', () => {
  const run = spawnSync(process.execPath, [TOOL, '--bogus'], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(run.status, 2);
  assert.ok(run.stderr.includes('nieznana opcja'));
});

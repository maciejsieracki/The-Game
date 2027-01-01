// Tests for tools/bramki-przed-push.mjs. Run: node --test tools/bramki-przed-push.test.mjs
// Fixture tests are pure. The repository tests check the real map against the real
// workflows and Cargo manifests, so a new workflow, crate or gate without a map entry fails here.
// Messages in this file are ASCII on purpose (code-language lint).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_BASE_REF,
  buildGraph,
  cargoTargetProvider,
  changedFiles,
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
  planCiOnly,
  planGates,
  lastLineMatching,
  lastNonEmptyLine,
  loadWorkflowPaths,
  runGate,
  sampleFromGlob,
  runSets,
  selectAllGates,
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

test('changedFiles: a moved file keeps its old path, so the crate it left is planned (K4, review r3)', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'bramki-rename-'));
  const gitIn = (args) => {
    const run = spawnSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, encoding: 'utf8' });
    assert.equal(run.status, 0, `git ${args.join(' ')}: ${run.stderr}`);
    return run.stdout.trim();
  };
  try {
    gitIn(['init', '-q']);
    mkdirSync(path.join(dir, 'a', 'src'), { recursive: true });
    mkdirSync(path.join(dir, 'c', 'src'), { recursive: true });
    writeFileSync(path.join(dir, 'a', 'src', 'mv.rs'), 'pub fn moved() {}\n');
    gitIn(['add', '-A']);
    gitIn(['commit', '-q', '-m', 'base']);
    const base = gitIn(['rev-parse', 'HEAD']);
    gitIn(['mv', 'a/src/mv.rs', 'c/src/mv.rs']);
    const { files } = changedFiles(dir, base);
    assert.deepEqual(files, ['a/src/mv.rs', 'c/src/mv.rs']);
    // Crate a owns the old path: its gate must be planned with that file as the reason.
    const plan = planGates(files, fixtureMap, fixtureGraph);
    const slow = plan.gates.find((g) => g.nazwa === 'slow');
    assert.ok(slow && slow.powody.some((p) => p.startsWith('a/src/mv.rs:')), slow ? slow.powody.join(' | ') : 'slow gate missing');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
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

test('plan: a dependent crate without a code gate is reported too, with the crate it depends on (K4)', () => {
  // graph: a -> b -> c, d -> a. A change in b reaches a and d; d has an empty gate list.
  const plan = planGates(['b/src/lib.rs'], fixtureMap, fixtureGraph);
  assert.ok(plan.notes.includes('crate d (zalezy od b) bez bramki kodowej: brak powodu w mapie'), plan.notes.join(' | '));
  assert.ok(!plan.notes.some((n) => n.startsWith('crate a ')), plan.notes.join(' | '));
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

test('K1 --wszystkie: every gate of the map is selected, quick gates first, none left out', () => {
  const all = selectAllGates(map);
  const known = Object.keys(map.bramki);
  assert.equal(all.length, known.length);
  assert.deepEqual(all.map((g) => g.nazwa).sort(), [...known].sort());
  const lastQuick = Math.max(...all.map((g, i) => (g.szybka ? i : -1)));
  const firstLong = all.findIndex((g) => !g.szybka);
  assert.ok(firstLong === -1 || firstLong > lastQuick, 'a quick gate comes after a long one');
});

test('K1 --bez-dlugich: the skip is an explicit option of --wszystkie; it never combines with --pelne', () => {
  assert.equal(parseArgs(['--wszystkie']).wszystkie, true);
  assert.equal(parseArgs(['--wszystkie', '--bez-dlugich']).bezDlugich, true);
  assert.throws(() => parseArgs(['--bez-dlugich']), UsageError);
  assert.throws(() => parseArgs(['--wszystkie', '--bez-dlugich', '--pelne']), UsageError);
});

test('K2 summary: an empty run is exit 2 only in --wszystkie (nothing ran), exit 0 for a change with no gates', () => {
  const wszystkie = summarize([], { wszystkie: true });
  assert.equal(wszystkie.exitCode, 2);
  assert.ok(!wszystkie.lines.join('\n').includes('wszystkie wybrane bramki zielone'));
  assert.ok(wszystkie.lines.join('\n').includes('nie uruchomilo zadnej bramki'));

  const noGates = summarize([]);
  assert.equal(noGates.exitCode, 0);
  assert.ok(noGates.lines.join('\n').includes('brak bramek dla tych zmian'));
});

test('K2 summary: an explicit skip (POMINIETE) is never green, even when every other gate passed', () => {
  const skipped = summarize([
    { nazwa: 'szybka', status: 'ZIELONA', real: 1.5 },
    { nazwa: 'dluga', status: 'POMINIETE', powod: 'flaga --bez-dlugich' },
  ]);
  assert.equal(skipped.exitCode, 2);
  const text = skipped.lines.join('\n');
  assert.ok(text.includes('Pominiete jawnie (--bez-dlugich): dluga (flaga --bez-dlugich)'), text);
  assert.ok(text.includes('NIEPELNY'));
  assert.ok(!text.includes('wszystkie wybrane bramki zielone'));

  const redAndSkipped = summarize([
    { nazwa: 'czerwona', status: 'CZERWONA' },
    { nazwa: 'dluga', status: 'POMINIETE' },
  ]);
  assert.equal(redAndSkipped.exitCode, 1);
});

test('K2 summary: every gate line carries its status and wall time (real), "-" when it did not run', () => {
  const { lines } = summarize([
    { nazwa: 'szybka', status: 'ZIELONA', real: 1.5 },
    { nazwa: 'dluga', status: 'POMINIETE' },
  ]);
  const text = lines.join('\n');
  assert.ok(text.includes('[ZIELONA] szybka  real 1.5 s'), text);
  assert.ok(text.includes('[POMINIETE] dluga  real -'), text);
});

test('K1 CLI: --wszystkie --bez-dlugich --plan lists every long gate as POMINIETE and runs nothing', () => {
  const run = spawnSync(process.execPath, [TOOL, '--plan', '--wszystkie', '--bez-dlugich', '--base', 'HEAD'], { cwd: REPO_ROOT, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.ok(run.stdout.includes('tryb --wszystkie'), run.stdout);
  assert.ok(run.stdout.includes('status: POMINIETE (--bez-dlugich)'), run.stdout);
  assert.ok(!run.stdout.includes('status: uruchomi (--wszystkie)'), run.stdout);
});

test('K1 runSets: --bez-dlugich runs the quick gates and leaves the long ones as POMINIETE; default and --pelne are unchanged', () => {
  const all = selectAllGates(map);
  const fast = all.filter((g) => g.szybka);
  const long = all.filter((g) => !g.szybka);
  const lists = { chosen: all, fast, long };
  const skip = runSets(parseArgs(['--wszystkie', '--bez-dlugich']), lists);
  assert.equal(skip.toRun.length, fast.length);
  assert.equal(skip.toSkip.length, long.length);
  assert.equal(skip.skipStatus, 'POMINIETE');
  const whole = runSets(parseArgs(['--wszystkie']), lists);
  assert.equal(whole.toRun.length, all.length);
  assert.equal(whole.toSkip.length, 0);
  const plain = runSets(parseArgs([]), { chosen: fast, fast, long: [] });
  assert.equal(plain.skipStatus, 'NIE URUCHOMIONO');
  const pelne = runSets(parseArgs(['--pelne']), { chosen: all, fast, long });
  assert.equal(pelne.toRun.length, all.length);
  assert.equal(pelne.toSkip.length, 0);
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

test('runner: a note line of a green gate is passed on as the note of its result (B5: local browser differs from CI)', () => {
  const ctx = { root: REPO_ROOT, baseSha: 'abc123', cargoTarget: () => '/unused' };
  const note = runGate({ polecenia: [[process.execPath, '-e', "console.log('UWAGA-BRAMKI: inna przegladarka niz w CI')"]] }, ctx);
  assert.equal(note.status, 'ZIELONA');
  assert.equal(note.powod, 'uwaga: inna przegladarka niz w CI');
  const plain = runGate({ polecenia: [[process.execPath, '-e', "console.log('zwykly wynik')"]] }, ctx);
  assert.equal(plain.status, 'ZIELONA');
  assert.equal(plain.powod, undefined);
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
  try {
    const temp = cargoTargetProvider(null, () => made);
    assert.equal(temp.get(), made);
    temp.cleanup();
    assert.equal(existsSync(made), false, 'temporary target removed');
  } finally {
    rmSync(made, { recursive: true, force: true });
  }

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

test('map: every gate is used, every reference exists, no gate runs in gra/ or builds it (npm run build/dev)', () => {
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
      // Reading gra/ through git archive (read-only, as frontend-v2.yml does) is allowed; build and dev are not (R-PROC-AUTOBOT §9 pkt 1).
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

test('K3b: changes of the three command-list files select the quick handler-list gate (real map)', () => {
  for (const file of ['src-tauri/src/lib.rs', 'tests/bridge_contract.cjs', 'rust-port/engine/tests/bridge_contract.rs']) {
    const plan = planGates([file], map, realGraph);
    const gate = plan.gates.find((g) => g.nazwa === 'bridge-contract-listy-komend');
    assert.ok(gate, `bridge-contract-listy-komend selected for ${file}`);
    assert.equal(gate.szybka, true, `${file}: handler-list gate must be quick`);
    assert.deepEqual(gate.polecenia, [['node', 'tests/bridge_contract.cjs', '--handlers-only']]);
  }
});

test('K4: a change in rust-port/engine/src selects the gates of its real dependents from Cargo.toml', () => {
  const plan = planGates(['rust-port/engine/src/bridge.rs'], map, realGraph);
  const names = plan.gates.map((g) => g.nazwa);
  for (const expected of ['bridge-contract-engine', 'engine-testy', 'client-clippy', 'src-tauri-clippy', 'engine-inputs-clippy']) {
    assert.ok(names.includes(expected), `${expected} missing in ${names.join(',')}`);
  }
  const client = plan.gates.find((g) => g.nazwa === 'client-clippy');
  assert.ok(client.powody.some((p) => p.includes('zalezy od rust-port/engine')));
  const inputs = plan.gates.find((g) => g.nazwa === 'engine-inputs-clippy');
  assert.ok(inputs.powody.some((p) => p.includes('zalezy od rust-port/engine')), inputs.powody.join(' | '));
});

test('K5: a Rust file of crate web_compare/engine_inputs selects its own clippy gate, no engine or renderer crate gate (real map)', () => {
  // engine_inputs depends on civ-engine, not on the renderer: a change there selects only its own
  // gate, plus the path gate of bridge-contract.yml (rust-port/renderer/** triggers it in CI).
  const file = 'rust-port/renderer/tools/web_compare/engine_inputs/src/main.rs';
  const plan = planGates([file], map, realGraph);
  const names = plan.gates.map((g) => g.nazwa);
  assert.ok(names.includes('engine-inputs-clippy'), names.join(','));
  const crateGates = ['engine-clippy', 'engine-testy', 'renderer-clippy', 'renderer-testy', 'bridge-contract-engine'];
  assert.ok(!plan.gates.some((g) => crateGates.includes(g.nazwa)), names.join(','));
  assert.equal(plan.gates.find((g) => g.nazwa === 'engine-inputs-clippy').szybka, true, 'fmt and clippy of engine_inputs are quick (measured about 44 s cold)');
  assert.deepEqual(plan.gates.filter((g) => !g.szybka).map((g) => g.nazwa), ['bridge-contract-cjs']);
  assert.deepEqual(plan.bezBramki, []);
});

test('K5: a crate with an empty gate list is reported with its reason and its files are listed (real map)', () => {
  const file = 'rust-port/spike-gpu-embed/src/gpu.rs';
  const plan = planGates([file], map, realGraph);
  assert.ok(plan.notes.some((n) => n.startsWith('crate rust-port/spike-gpu-embed bez bramki kodowej: ')), plan.notes.join(' | '));
  assert.deepEqual(plan.bezBramki, [file]);
});

test('Tylko CI: CI-only parts of a changed path are listed as NOT RUN with the reason (K5, real workflows)', () => {
  const workflows = loadWorkflowPaths(REPO_ROOT);
  assert.ok(workflows.has('tauri-gpu3d.yml'), 'workflow paths are read from .github/workflows');
  const gpu = planCiOnly(['src-tauri/src/gpu3d/battle.rs'], map, workflows);
  const gpuEntry = gpu.find((e) => e.workflow === 'tauri-gpu3d.yml');
  assert.ok(gpuEntry, `tauri-gpu3d.yml missing in ${gpu.map((e) => e.workflow).join(',')}`);
  assert.ok(gpuEntry.powod.includes('GPU'), gpuEntry.powod);
  assert.ok(gpu.some((e) => e.workflow === 'tauri-windows-check.yml'), 'excepted Windows check listed for src-tauri/src');
  const renderer = planCiOnly(['rust-port/renderer/src/lib.rs'], map, workflows);
  assert.ok(renderer.some((e) => e.workflow === 'rust-renderer.yml'), 'web-compare of rust-renderer.yml listed');
  assert.deepEqual(planCiOnly(['docs/readme.md'], map, workflows), []);
});

test('Tylko CI: a fixture workflow with a CI-only reason is listed only for its own paths', () => {
  const fixtureWorkflows = new Map([['ci.yml', ['src/**']], ['local.yml', ['lib/**']]]);
  const fixtureMapCi = { workflowy: { 'ci.yml': { lokalne: [], tylkoCI: 'robi to CI' }, 'local.yml': { lokalne: ['fast'] } } };
  const entries = planCiOnly(['src/a.rs', 'lib/b.rs'], fixtureMapCi, fixtureWorkflows);
  assert.deepEqual(entries.map((e) => [e.workflow, e.powod, e.pliki]), [['ci.yml', 'robi to CI', ['src/a.rs']]]);
});

test('K2: every single-file node --test step of a workflow is a local gate of that workflow', () => {
  for (const file of realWorkflowFiles) {
    const text = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', file), 'utf8');
    for (const m of unwrapLogged(text).matchAll(/run:\s*node --test\s+(\S+)/g)) {
      const testFile = m[1];
      const local = (map.workflowy[file]?.lokalne ?? []).map((name) => map.bramki[name]);
      const covered = local.some((gate) => (gate?.polecenia ?? []).some((argv) => argv.join(' ') === `node --test ${testFile}`));
      assert.ok(covered, `${file}: node --test ${testFile} is not a local gate of this workflow`);
    }
  }
});

// ---- workflow jobs against local gates (K2): cargo, node and actionlint checks per job ----

// Working directory written at the given indentation (job default or step level), or null.
function workingDirectory(block) {
  const m = block.match(/^        working-directory:\s*(.+?)\s*$/m);
  return m ? m[1] : null;
}

// Logical command lines of a run block: `\` continuation lines are joined, blank lines dropped.
function logicalLines(body) {
  const out = [];
  let acc = '';
  for (const raw of body) {
    const line = raw.trim();
    if (line.endsWith('\\')) {
      acc += `${line.slice(0, -1).trimEnd()} `;
      continue;
    }
    acc += line;
    if (acc.trim() !== '') {
      out.push(acc.trim());
    }
    acc = '';
  }
  if (acc.trim() !== '') {
    out.push(acc.trim());
  }
  return out;
}

function runCommands(step) {
  const out = [];
  for (let i = 0; i < step.length; i += 1) {
    const m = step[i].match(/^        run:\s*(.*)$/);
    if (!m) {
      continue;
    }
    let body = [m[1]];
    if (/^[|>]-?$/.test(m[1])) {
      body = [];
      for (let j = i + 1; j < step.length && (step[j].trim() === '' || /^          /.test(step[j])); j += 1) {
        body.push(step[j]);
      }
    }
    out.push(...logicalLines(body));
  }
  return out;
}

// A check is a cargo, node or actionlint command that tests or lints. Setup and build steps
// (cargo fetch, cargo install, cargo tauri build, npm ci) and version probes are not checks.
function checkOf(command) {
  const text = command.replace(/\s+/g, ' ').replace(/ 2>&1.*$/, '').replace(/ \|.*$/, '').replace(/ &&.*$/, '').trim();
  const rawArgv = text.split(/\s+/);
  const [tool, sub] = rawArgv;
  // A shell passes "bridge::" to the program without the quotes, so the quotes are dropped here
  // to compare the CI argv with the argv of the map (the map stores the unquoted token).
  const argv = rawArgv.map((token) => token.replace(/^"(.*)"$/, '$1'));
  const probe = /(^|\s)(--version|-version|-V)(\s|$)/.test(text);
  let inScope = false;
  if (tool === 'cargo') {
    inScope = !probe && !['fetch', 'install', 'tauri'].includes(sub);
  } else if (tool === 'node') {
    inScope = sub === '--test' || /^(tools|tests)\//.test(sub ?? '');
  } else if (tool === 'actionlint') {
    inScope = !probe;
  }
  return inScope ? { text, argv } : null;
}

// All checks of a workflow: { job, dir, command: { text, argv } }. dir is the repo-relative working
// directory ('.' by default); steps whose directory is a runner path (${{ ... }}) are skipped.
// The run-logged.sh wrapper (R-CLAUDE-D5-CI-ARTEFAKTY-LOGI-20261231) sits in front of a test command;
// the command itself is what these checks compare, so the prefix is removed first. Three spellings occur in the
// workflows: `${{ github.workspace }}/.github/scripts/run-logged.sh NAME` (linux steps), `bash ../../.github/...`
// (Windows steps, working-directory rust-port/engine) and `"$rl"` (tools-testy.yml, per-file loop).
const LOGGED_PREFIX = /(?:(?:bash )?(?:\$\{\{ github\.workspace \}\}|\.\.\/\.\.)\/\.github\/scripts\/run-logged\.sh|"\$rl") \S+ /g;
function unwrapLogged(text) {
  return text.replace(LOGGED_PREFIX, '');
}

function workflowChecks(text) {
  const lines = unwrapLogged(text).split(/\r?\n/);
  const jobs = [];
  for (const line of lines.slice(lines.indexOf('jobs:') + 1)) {
    const header = line.match(/^  ([A-Za-z0-9_-]+):\s*$/);
    if (header) {
      jobs.push({ name: header[1], lines: [] });
    } else if (jobs.length > 0) {
      jobs[jobs.length - 1].lines.push(line);
    }
  }
  const checks = [];
  for (const job of jobs) {
    const stepsAt = job.lines.indexOf('    steps:');
    const head = stepsAt < 0 ? job.lines : job.lines.slice(0, stepsAt);
    const jobDir = workingDirectory(head.join('\n')) ?? '.';
    const steps = [];
    for (const line of stepsAt < 0 ? [] : job.lines.slice(stepsAt + 1)) {
      if (/^      - /.test(line)) {
        steps.push([]);
      }
      if (steps.length > 0) {
        steps[steps.length - 1].push(line);
      }
    }
    for (const step of steps) {
      const raw = workingDirectory(step.join('\n')) ?? jobDir;
      if (raw.includes('${{')) {
        continue;
      }
      const dir = raw.replace(/^\.\//, '').replace(/\/+$/, '') || '.';
      for (const command of runCommands(step)) {
        const check = checkOf(command);
        if (check) {
          checks.push({ job: job.name, dir, command: check });
        }
      }
    }
  }
  return checks;
}

test('K2 parser: job and step directories, run blocks, continuation lines and non-checks', () => {
  const yml = [
    'name: t',
    'jobs:',
    '  first:',
    '    defaults:',
    '      run:',
    '        working-directory: rust-port/view-model/',
    '    steps:',
    '      - name: Format',
    '        run: cargo fmt --all -- --check',
    '      - name: Clippy',
    '        working-directory: src-tauri',
    '        run: |',
    '          set -e',
    '          cargo clippy --locked --all-targets -- -D warnings',
    '          node tools/x.mjs \\',
    '            --flag',
    '      - name: Build',
    '        run: cargo fetch --locked',
    '  second:',
    '    steps:',
    '      - name: Test',
    '        run: cargo test --locked 2>&1 | tee log.txt',
    '      - name: Version',
    '        run: cargo --version',
    '      - name: Frontend',
    '        working-directory: ${{ runner.temp }}',
    '        run: cargo test --locked',
  ].join('\n');
  assert.deepEqual(workflowChecks(yml).map((c) => [c.job, c.dir, c.command.text]), [
    ['first', 'rust-port/view-model', 'cargo fmt --all -- --check'],
    ['first', 'src-tauri', 'cargo clippy --locked --all-targets -- -D warnings'],
    ['first', 'src-tauri', 'node tools/x.mjs --flag'],
    ['second', '.', 'cargo test --locked'],
  ]);
});

// K2 guard (review R-CLAUDE-D5-BRAMKI-SKRYPT-W-REPO r1, finding 1): the single implementation of the rule
// "every cargo/node/actionlint check of a workflow with local gates is a local gate or a documented difference".
// It returns the list of problems (empty = covered). The real-workflow test and the negative control both call
// this function, so a weakened guard turns the negative control red too.
function k2Problems(file, text, entry, gates) {
  const problems = [];
  if ((entry.lokalne ?? []).length === 0) {
    return problems; // CI-only workflow: its tylkoCI reason is checked elsewhere.
  }
  const differences = entry.rozbieznosci ?? [];
  for (const difference of differences) {
    if (String(difference.powod ?? '').trim() === '') {
      problems.push(`${file}: difference "${difference.wzorzec}" has no reason`);
    }
  }
  const localGates = entry.lokalne.map((name) => gates[name]);
  const used = new Set();
  for (const check of workflowChecks(text)) {
    const local = localGates.some((gate) => (gate.katalog ?? '.') === check.dir
      && (gate.polecenia ?? []).some((argv) => argv.length === check.command.argv.length
        && argv.every((token, i) => token === check.command.argv[i])));
    if (local) {
      continue;
    }
    const difference = differences.find((d) => check.command.text.includes(d.wzorzec));
    if (!difference) {
      problems.push(`${file}: job ${check.job} runs "${check.command.text}" in ${check.dir}: no local gate of this workflow and no documented difference`);
      continue;
    }
    used.add(difference.wzorzec);
  }
  for (const difference of differences) {
    if (!used.has(difference.wzorzec)) {
      problems.push(`${file}: difference "${difference.wzorzec}" matches no check of this workflow (stale)`);
    }
  }
  return problems;
}

test('K2: every cargo, node and actionlint check of a workflow with local gates is one of its local gates or a documented difference', () => {
  for (const file of realWorkflowFiles) {
    const text = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', file), 'utf8');
    assert.deepEqual(k2Problems(file, text, map.workflowy[file], map.bramki), [], `${file}: K2 problems`);
  }
});

test('K2 wrapper (review r2, finding 1): the Windows job of rust-engine.yml keeps its 5 main checks behind bash ../../run-logged.sh (slow targets run only in windows-slow)', () => {
  const text = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'rust-engine.yml'), 'utf8');
  const windows = workflowChecks(text).filter((c) => c.job === 'windows');
  assert.deepEqual(windows.map((c) => [c.dir, c.command.text]), [
    ['rust-port/engine', 'cargo test --locked --test parity_suite'],
    ['rust-port/engine', 'cargo test --locked --all-targets --no-fail-fast'],
    ['rust-port/engine', 'cargo clippy --locked --all-targets -- -D warnings'],
    ['rust-port/engine', 'cargo bench --locked --bench engine_modules --no-run'],
    ['rust-port/engine', 'cargo test --locked --release --bench engine_modules -- --nocapture'],
  ]);
});

test('K2 wrapper (review r2, finding 2): the per-file loop of tools-testy.yml keeps its node --test check behind "$rl"', () => {
  const text = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'tools-testy.yml'), 'utf8');
  const commands = workflowChecks(text).filter((c) => c.job === 'tools-testy').map((c) => c.command.text);
  assert.ok(commands.some((t) => t.startsWith('node --test "$file"')), `tools-testy checks: ${commands.join(' | ')}`);
});

// Review r1, finding 1: a documented difference for a CI step with --pin-dir is accepted by the K2 match
// on its text alone, so the local gate could drop that step and K2 would stay green. This guard requires
// every such step to be a step of a local gate chain of its own workflow (run-k01b, run-k02-styles and
// run-k05a-units are in frontend-v2-harnesy-kb; the same rule covers the part B steps).
// D5-201: guard for the slow engine targets of the linux-slow job (rust-engine.yml).
// Helper: CI checks of the job that have no long local gate of rust-port/engine with the same argv.
function slowCoverageGaps(checks, mapObj) {
  const gates = Object.entries(mapObj.bramki).filter(([name]) => name.startsWith('engine-slow-'));
  const crateGates = mapObj.crate['rust-port/engine']?.bramki ?? [];
  return checks.filter((check) => !gates.some(([name, gate]) => crateGates.includes(name)
    && (gate.katalog ?? '.') === check.dir
    && gate.szybka === false
    && (gate.polecenia ?? []).some((argv) => argv.join(' ') === check.command.argv.join(' '))));
}

test('K2 slow (D5-201): every check of the linux-slow job of rust-engine.yml is a long local gate engine-slow-* of rust-port/engine', () => {
  const text = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'rust-engine.yml'), 'utf8');
  const slow = workflowChecks(text).filter((c) => c.job === 'linux-slow');
  assert.ok(slow.length >= 1, 'linux-slow job has at least one check (the slow clippy step)');
  assert.deepEqual(slowCoverageGaps(slow, map), [], 'no slow CI check without a local engine-slow-* gate');
  for (const name of ['engine-slow-clippy', 'engine-slow-testy']) {
    assert.ok(map.workflowy['rust-engine.yml'].lokalne.includes(name), `${name} is a local gate of rust-engine.yml`);
  }
});

test('K2 slow mutation (D5-201): a map without the slow clippy or slow test gate makes the slow CI check uncovered', () => {
  const text = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'rust-engine.yml'), 'utf8');
  const slow = workflowChecks(text).filter((c) => c.job === 'linux-slow');
  const mutated = structuredClone(map);
  delete mutated.bramki['engine-slow-testy'];
  assert.ok(slowCoverageGaps(slow, mutated).length > 0, 'removing engine-slow-testy leaves a slow CI check uncovered');
  const noCrate = structuredClone(map);
  noCrate.crate['rust-port/engine'].bramki = noCrate.crate['rust-port/engine'].bramki.filter((n) => n !== 'engine-slow-clippy');
  assert.ok(slowCoverageGaps(slow, noCrate).length > 0, 'dropping engine-slow-clippy from the crate leaves a slow CI check uncovered');
});

// K2 negative control (R-CLAUDE-D5-BRAMKI-SKRYPT-W-REPO): a node --test step that appears in tools-testy.yml
// without a local gate or a documented difference must be reported; the real workflow must not be.
test('K2 tools-testy (negative control): a new node --test step in tools-testy.yml without a local gate is reported by the production K2 guard, the real workflow is not', () => {
  const text = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'tools-testy.yml'), 'utf8');
  const entry = map.workflowy['tools-testy.yml'];
  assert.deepEqual(k2Problems('tools-testy.yml', text, entry, map.bramki), [], 'the real tools-testy.yml has no K2 problem');
  const mutated = `${text}\n  nowy-krok-testow:\n    steps:\n      - name: Nowy krok\n        run: node --test tools/nowy-krok.test.mjs\n`;
  const gaps = k2Problems('tools-testy.yml', mutated, entry, map.bramki);
  assert.ok(gaps.some((problem) => problem.includes('tools/nowy-krok.test.mjs')), `K2 problems: ${gaps.join(' | ')}`);
});

test('K2 pin: every CI harness step with --pin-dir is a step of a local gate chain of its workflow', () => {
  for (const file of realWorkflowFiles) {
    const entry = map.workflowy[file];
    const localText = (entry.lokalne ?? [])
      .flatMap((name) => (map.bramki[name]?.polecenia ?? []).map((argv) => argv.join(' ')))
      .join('\n');
    for (const difference of entry.rozbieznosci ?? []) {
      if (!difference.wzorzec.includes('--pin-dir')) {
        continue;
      }
      assert.ok(localText.includes(difference.wzorzec),
        `${file}: CI step "${difference.wzorzec}" has a documented difference but no local gate chain of this workflow runs it`);
    }
  }
});

// Review r1 (D5-BRAMKI-KROK-BEZ-PINU, poz. 188): the pin guard above covers only --pin-dir steps. A harness
// step without a pin (run-k09a-deps.mjs) can leave the local chain while its documented difference still
// matches the CI text, so K2 stayed green. This guard covers every CI step that runs a dom-harness script: the
// script must be run by a local gate chain of its own workflow, or the step is an explicit exception
// ("wyjatkiHarness" of that workflow, with a reason). An exception that matches no missing step is dead.
const harnessScriptOf = (text) => text.match(/tools\/dom-harness\/run-[^\s"]+\.mjs/)?.[0] ?? null;

function harnessStepGaps(entry, bramki = map.bramki) {
  const localText = (entry.lokalne ?? [])
    .flatMap((name) => (bramki[name]?.polecenia ?? []).map((argv) => argv.join(' ')))
    .join('\n');
  const exceptions = entry.wyjatkiHarness ?? [];
  const steps = (entry.rozbieznosci ?? []).filter((d) => harnessScriptOf(d.wzorzec) !== null);
  // Match the whole CI command (script and its arguments), not the script name alone: a local chain that runs
  // the same script with other arguments (e.g. without --pin-dir) must not satisfy the CI step.
  const missing = steps.filter((d) => !localText.includes(d.wzorzec));
  const problems = [];
  for (const step of missing) {
    if (!exceptions.some((x) => x.wzorzec === step.wzorzec)) {
      problems.push(`CI step "${step.wzorzec}" runs a harness that no local gate chain of this workflow runs`);
    }
  }
  for (const x of exceptions) {
    if (String(x.powod ?? '').trim() === '') {
      problems.push(`exception "${x.wzorzec}" has no reason`);
    }
    if (!missing.some((d) => d.wzorzec === x.wzorzec)) {
      problems.push(`exception "${x.wzorzec}" is dead: it matches no CI harness step missing from the local chain`);
    }
  }
  return problems;
}

// Scope note (review r1, finding 2): this guard only inspects CI steps that have a documented difference ("rozbieznosci").
// Completeness over all CI checks is enforced by the K2 test above, which requires every non-local CI check to match
// a documented difference. Together: a dom-harness CI step is either a local gate step, or a difference that this guard checks.
test('K2 harness: every CI dom-harness step with a documented difference is run by a local gate chain of its workflow, or is a justified exception', () => {
  for (const file of realWorkflowFiles) {
    assert.deepEqual(harnessStepGaps(map.workflowy[file]).map((p) => `${file}: ${p}`), []);
  }
});

test('K2 harness guard: a missing harness step is reported, a justified exception is not, a dead or reason-less one is', () => {
  const bramki = { g: { polecenia: [['bash', '-c', 'node tools/dom-harness/run-a.mjs && node tools/dom-harness/run-b.mjs --pin-dir x']] } };
  const rozbieznosci = [
    { wzorzec: 'node tools/dom-harness/run-a.mjs', powod: 'r' },
    { wzorzec: 'node tools/dom-harness/run-c.mjs', powod: 'r' },
    { wzorzec: 'node tools/dom-harness/run-d.mjs --pin-dir', powod: 'r' },
  ];
  const ok = harnessStepGaps({ lokalne: ['g'], rozbieznosci, wyjatkiHarness: [{ wzorzec: 'node tools/dom-harness/run-d.mjs --pin-dir', powod: 'ok' }] }, bramki);
  assert.equal(ok.length, 1, ok.join('\n'));
  assert.ok(ok[0].includes('run-c.mjs'), ok.join('\n'));
  const dead = harnessStepGaps({ lokalne: ['g'], rozbieznosci, wyjatkiHarness: [
    { wzorzec: 'node tools/dom-harness/run-d.mjs --pin-dir', powod: 'ok' },
    { wzorzec: 'node tools/dom-harness/run-a.mjs', powod: 'ok' },
  ] }, bramki);
  assert.ok(dead.some((p) => p.includes('run-a.mjs') && p.includes('dead')), dead.join('\n'));
  const noReason = harnessStepGaps({ lokalne: ['g'], rozbieznosci, wyjatkiHarness: [
    { wzorzec: 'node tools/dom-harness/run-d.mjs --pin-dir', powod: ' ' },
  ] }, bramki);
  assert.ok(noReason.some((p) => p.includes('no reason')), noReason.join('\n'));
  // Same script, different arguments: the local chain runs run-b.mjs --pin-dir x, the CI step runs run-b.mjs --pin-dir y.
  const otherArgs = harnessStepGaps({ lokalne: ['g'], rozbieznosci: [{ wzorzec: 'node tools/dom-harness/run-b.mjs --pin-dir y', powod: 'r' }] }, bramki);
  assert.equal(otherArgs.length, 1, otherArgs.join('\n'));
  assert.ok(otherArgs[0].includes('run-b.mjs --pin-dir y'), otherArgs.join('\n'));
});

test('summary: CI-only and long parts are never reported as green (K5)', () => {
  const onlyCi = summarize([{ nazwa: 'tauri-gpu3d.yml (tylko CI)', status: 'NIE URUCHOMIONO', powod: 'GPU' }]);
  assert.equal(onlyCi.exitCode, 0);
  assert.ok(onlyCi.lines.join('\n').includes('nic nie zostalo uruchomione'), onlyCi.lines.join('\n'));
  assert.ok(!onlyCi.lines.join('\n').includes('wszystkie wybrane bramki zielone'));
});

test('D5-BSKR summary: --wszystkie with all gates green and only CI-only entries never says "szybkie zielone; dlugie NIE URUCHOMIONO"', () => {
  const results = [
    { nazwa: 'szybka', status: 'ZIELONA', real: 1.0 },
    { nazwa: 'dluga', status: 'ZIELONA', real: 9.0 },
    { nazwa: 'tauri-gpu3d.yml (tylko CI)', status: 'NIE URUCHOMIONO', powod: 'GPU' },
  ];
  const wszystkie = summarize(results, { wszystkie: true });
  const text = wszystkie.lines.join('\n');
  assert.equal(wszystkie.exitCode, 0);
  assert.ok(!text.includes('szybkie bramki zielone'), text);
  assert.ok(!text.includes('dlugie i tylko-CI bramki NIE URUCHOMIONO'), text);
  assert.ok(!text.includes('dlugie i tylko CI'), text);
  assert.ok(text.includes('wszystkie bramki z mapy uruchomione zielone'), text);
  assert.ok(text.includes('Nie uruchomiono (tylko CI; zrobi CI): tauri-gpu3d.yml (tylko CI) (GPU)'), text);

  // Without --wszystkie the same results keep the old, honest wording for long gates.
  const plain = summarize(results);
  assert.ok(plain.lines.join('\n').includes('dlugie i tylko-CI bramki NIE URUCHOMIONO'), plain.lines.join('\n'));
});

test('D5-BSKR: --wszystkie z czerwona bramka daje exit 1 (nie 0, nie 2)', () => {
  const red = summarize([{ nazwa: 'x', status: 'CZERWONA' }, { nazwa: 'tauri-gpu3d.yml (tylko CI)', status: 'NIE URUCHOMIONO' }], { wszystkie: true });
  assert.equal(red.exitCode, 1);
  assert.ok(red.lines.join('\n').includes('WYNIK: CZERWONA'), red.lines.join('\n'));
});

test('summary: a code file without gate or a map note is never reported as all green (review r3, finding 1)', () => {
  const green = [{ nazwa: 'fast', status: 'ZIELONA' }];
  const codeGap = summarize(green, { codeWithoutGate: ['rust-port/spike-gpu-embed/src/gpu.rs'], notes: [] });
  assert.equal(codeGap.exitCode, 0);
  assert.ok(codeGap.lines.includes('bez bramki kodowej: 1 (patrz plan)'), codeGap.lines.join('\n'));
  assert.ok(!codeGap.lines.join('\n').includes('wszystkie wybrane bramki zielone'));

  const noteGap = summarize(green, { codeWithoutGate: [], notes: ['crate d (zalezy od b) bez bramki kodowej: brak powodu w mapie'] });
  assert.ok(noteGap.lines.includes('uwagi mapy: 1 (patrz plan)'), noteGap.lines.join('\n'));
  assert.ok(!noteGap.lines.join('\n').includes('wszystkie wybrane bramki zielone'));

  const clean = summarize(green, { codeWithoutGate: [], notes: [] });
  assert.ok(clean.lines.join('\n').includes('wszystkie wybrane bramki zielone'));
  assert.ok(!clean.lines.some((line) => line.startsWith('bez bramki kodowej')));
});

test('plan: only code files without gate are listed for the summary; documentation is not (real map)', () => {
  const code = 'rust-port/spike-gpu-embed/src/gpu.rs';
  const doc = 'dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md';
  const plan = planGates([code, doc], map, realGraph);
  assert.deepEqual(plan.bezBramki, [code, doc]);
  assert.deepEqual(plan.codeWithoutGate, [code]);
});

test('K6: the frontend fast gate declares npm, so a missing npm is not checked, never red', () => {
  assert.deepEqual(map.bramki['frontend-v2-szybkie'].narzedzia, ['npm']);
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

// Frontend CI-paths guard (R-CLAUDE-D5-CI-FRONTEND-SCIEZKI, objection F3): the local gate runs for the workflow file and for
// every path of its paths list, as the CI run would, so a change to any of them starts the guard before the push.
test('frontend-v2.yml: the paths guard gate is selected for the workflow file and for every path of its paths list', () => {
  const text = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'frontend-v2.yml'), 'utf8');
  const selects = (file) => planGates([file], map, realGraph).gates.some((g) => g.nazwa === 'frontend-ci-sciezki-testy');
  assert.ok(selects('.github/workflows/frontend-v2.yml'), 'the workflow file itself must select the guard gate');
  const globs = parseWorkflowPaths(text);
  assert.ok(globs.length > 0, 'no paths found in frontend-v2.yml');
  const missing = globs.filter((glob) => !selects(sampleFromGlob(glob)));
  assert.deepEqual(missing, []);
});

test('frontend-v2.yml: the paths guard gate is a local gate of the workflow entry of the map', () => {
  assert.ok(map.workflowy['frontend-v2.yml'].lokalne.includes('frontend-ci-sciezki-testy'));
});

// D5-236 (R-CLAUDE-D5-BRAMKI-WYBOR-HARNESY-K-20270101): a change of the workflow file itself selects the K-series harness gates.
test('D5-236: a change of frontend-v2.yml selects the K-series harness gates harnesy-k and harnesy-kb (real map)', () => {
  const names = planGates(['.github/workflows/frontend-v2.yml'], map, realGraph).gates.map((g) => g.nazwa);
  for (const name of ['frontend-v2-harnesy-k', 'frontend-v2-harnesy-kb']) {
    assert.ok(names.includes(name), `a change of frontend-v2.yml must select ${name}; selected: ${names.join(', ')}`);
  }
});

// D5-236: the gate frontend-v2-harnesy-kc does not exist on this base. When it is added to the map, the workflow file must select it too.
test('D5-236: when frontend-v2-harnesy-kc exists, a change of frontend-v2.yml selects it (forces the rule once the gate appears)', (t) => {
  if (!map.bramki['frontend-v2-harnesy-kc']) {
    t.skip('frontend-v2-harnesy-kc is not in the map on this base; the rule is enforced once the gate appears');
    return;
  }
  const names = planGates(['.github/workflows/frontend-v2.yml'], map, realGraph).gates.map((g) => g.nazwa);
  assert.ok(names.includes('frontend-v2-harnesy-kc'), 'a change of frontend-v2.yml must select frontend-v2-harnesy-kc');
});

// Frontend local gates (R-CLAUDE-D5-BRAMKI-FRONTEND-I18N-20261224). The fast gate runs the steps of frontend-v2.yml
// that need no browser, in dispatch order (not CI order); the node test gate is long (about 2 minutes) and runs only with --pelne.
const FRONTEND_CI_PINS = [
  '86d510c667268880414d693532ca012c9310589e',
  '9b019a7d89090c7491a4c2ad75278a7a60d42a90',
  'dde5e90348c6d85d5530888bac4f68c939689c6c',
  'edb8fb56115e9dec0a58614dfb23ca6173d60c9a',
  '07d2fbd72f758705f8e1d59cc4968027ffbafe75',
];

test('B1: the fast frontend gate runs typecheck, typecheck:harness, check, harness:i18n and its mutations, in dispatch order', () => {
  const gate = map.bramki['frontend-v2-szybkie'];
  assert.equal(gate.szybka, true);
  assert.deepEqual(gate.polecenia, [
    ['npm', 'run', 'typecheck'],
    ['npm', 'run', 'typecheck:harness'],
    ['npm', 'run', 'check'],
    ['npm', 'run', 'harness:i18n'],
    ['npm', 'run', 'harness:i18n:mutate'],
  ]);
});

test('D5-165: a change of frontend, locales or the frontend i18n overlay runs the fast frontend gate and the node test gate by default', () => {
  for (const file of ['src-tauri/frontend-v2/src/main.ts', 'locales/pl/common.ftl', 'src-tauri/frontend-v2/tools/i18n-overlay.mjs']) {
    const plan = planGates([file], map, realGraph);
    const fast = plan.gates.filter((g) => g.szybka).map((g) => g.nazwa);
    const long = plan.gates.filter((g) => !g.szybka).map((g) => g.nazwa);
    assert.ok(fast.includes('frontend-v2-szybkie'), `${file}: fast gates ${fast.join(', ')}`);
    assert.ok(fast.includes('frontend-v2-testy-node'), `${file}: fast gates ${fast.join(', ')}`);
    assert.ok(!long.includes('frontend-v2-testy-node'), `${file}: long gates ${long.join(', ')}`);
  }
});

test('D5-165: a red node test fails the frontend node test gate (mutation on a fixture; passing fixture is green)', () => {
  const gate = { ...map.bramki['frontend-v2-testy-node'], wymagaObiektowGit: [] };
  const root = mkdtempSync(path.join(tmpdir(), 'bramki-front-'));
  const saved = { NODE_TEST_CONTEXT: process.env.NODE_TEST_CONTEXT, NODE_OPTIONS: process.env.NODE_OPTIONS, CI_PATHS_PROBE_LOG: process.env.CI_PATHS_PROBE_LOG };
  try {
    const fe = path.join(root, 'src-tauri', 'frontend-v2');
    mkdirSync(path.join(fe, 'node_modules'), { recursive: true });
    mkdirSync(path.join(fe, 'src'), { recursive: true });
    mkdirSync(path.join(fe, 'tools'), { recursive: true });
    copyFileSync(path.join(REPO_ROOT, 'src-tauri', 'frontend-v2', 'tools', 'check-frontend-ci-paths.probe.mjs'),
      path.join(fe, 'tools', 'check-frontend-ci-paths.probe.mjs'));
    writeFileSync(path.join(fe, 'tools', 'check-frontend-ci-paths.mjs'), 'process.exit(0);\n');
    writeFileSync(path.join(fe, 'src', 'ok.test.mjs'), "import { test } from 'node:test';\ntest('ok', () => {});\n");
    // The child node --test must not inherit the test runner's context or probe variables.
    delete process.env.NODE_TEST_CONTEXT;
    delete process.env.NODE_OPTIONS;
    delete process.env.CI_PATHS_PROBE_LOG;
    const green = runGate(gate, { root, baseSha: 'HEAD', cargoTarget: () => root });
    assert.equal(green.status, 'ZIELONA', `${green.powod ?? ''}`);
    writeFileSync(path.join(fe, 'src', 'red.test.mjs'), "import { test } from 'node:test';\ntest('red', () => { throw new Error('mutacja czerwieni'); });\n");
    const red = runGate(gate, { root, baseSha: 'HEAD', cargoTarget: () => root });
    assert.equal(red.status, 'CZERWONA', `${red.status} ${red.powod ?? ''}`);
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    rmSync(root, { recursive: true, force: true });
  }
});

test('B1: the node test gate finds the same test files as frontend-v2.yml, without the guard file that has its own gate', () => {
  const script = map.bramki['frontend-v2-testy-node'].polecenia[0][2];
  const yml = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'frontend-v2.yml'), 'utf8');
  assert.ok(yml.includes("find src tools -name '*.test.mjs' | sort"), 'frontend-v2.yml finds the test files with this command');
  assert.ok(script.includes("find src tools -name '*.test.mjs'"), script);
  assert.ok(script.includes("grep -v '^tools/check-frontend-ci-paths[.]test[.]mjs$'"), script);
  assert.ok(script.includes('node --test'), script);
});

test('D5 space path: the node test gate loads its read probe from a repository path with a space (map command as written)', () => {
  // Real command of the map, run from a frontend-v2 directory whose path contains a space.
  // The probe must load and log at least one read; a broken NODE_OPTIONS quoting makes node exit before any test.
  // Found by content, not by position: the gate's command is the one whose script sets NODE_OPTIONS.
  const withProbe = map.bramki['frontend-v2-testy-node'].polecenia.filter((p) => typeof p[2] === 'string' && p[2].includes('NODE_OPTIONS='));
  assert.equal(withProbe.length, 1, 'exactly one command of the gate sets NODE_OPTIONS for the read probe');
  const script = withProbe[0][2];
  const root = mkdtempSync(path.join(tmpdir(), 'bramki space '));
  try {
    const fe = path.join(root, 'repo with space', 'src-tauri', 'frontend-v2');
    mkdirSync(path.join(fe, 'src'), { recursive: true });
    mkdirSync(path.join(fe, 'tools'), { recursive: true });
    copyFileSync(path.join(REPO_ROOT, 'src-tauri', 'frontend-v2', 'tools', 'check-frontend-ci-paths.probe.mjs'),
      path.join(fe, 'tools', 'check-frontend-ci-paths.probe.mjs'));
    writeFileSync(path.join(fe, 'tools', 'check-frontend-ci-paths.mjs'), 'process.exit(0);\n');
    // The test reads its own file with the sync fs call the probe records.
    writeFileSync(path.join(fe, 'src', 'space.test.mjs'),
      "import { test } from 'node:test';\nimport { readFileSync } from 'node:fs';\n"
      + "test('space', () => { readFileSync(new URL(import.meta.url)); });\n");
    // Without NODE_TEST_CONTEXT the child node --test would skip its files as recursive; the probe variables are the caller's.
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    delete env.NODE_OPTIONS;
    delete env.CI_PATHS_PROBE_LOG;
    const run = spawnSync('bash', ['-c', script], { cwd: fe, encoding: 'utf8', env });
    assert.equal(run.status, 0, `${run.stdout}${run.stderr}`);
    const logged = /Sonda odczytow: (\d+) wpisow/.exec(run.stdout);
    assert.ok(logged && Number(logged[1]) > 0, `probe logged no read: ${run.stdout}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('B1: the newgame-rust-path gate reads the pin from the repository root, runs the harness with --pin-dir, and never builds gra/', () => {
  const gate = map.bramki['frontend-v2-newgame-rust-path'];
  assert.equal(gate.szybka, true);
  assert.deepEqual(gate.wymagaObiektowGit, ['edb8fb56115e9dec0a58614dfb23ca6173d60c9a']);
  assert.equal(gate.polecenia.length, 1);
  const script = gate.polecenia[0][2];
  assert.equal(gate.polecenia[0][0], 'bash');
  assert.ok(script.includes('git -C "$root" archive edb8fb56115e9dec0a58614dfb23ca6173d60c9a gra/src gra/data'), script);
  assert.ok(script.includes('mktemp -d'), script);
  assert.ok(script.includes('npm run harness:newgame-rust-path -- --pin-dir "$pin_dir"'), script);
  assert.ok(!/npm run (build|dev)\b/.test(script), script);
});

test('B1: the newgame-rust-path gate is a local gate of frontend-v2.yml and is selected by every rule that selects the fast frontend gate', () => {
  assert.ok(map.workflowy['frontend-v2.yml'].lokalne.includes('frontend-v2-newgame-rust-path'));
  const selecting = map.reguly.filter((r) => r.bramki.includes('frontend-v2-szybkie'));
  assert.ok(selecting.length >= 3, `rules selecting the fast frontend gate: ${selecting.length}`);
  for (const rule of selecting) {
    assert.ok(rule.bramki.includes('frontend-v2-newgame-rust-path'), `rule "${rule.opis}" misses frontend-v2-newgame-rust-path`);
  }
});

test('B4: the web pins of both frontend gates are the pins listed for frontend-v2', () => {
  const pins = readFileSync(path.join(REPO_ROOT, '.github', 'scripts', 'web-pins.tsv'), 'utf8')
    .split(/\r?\n/)
    .filter((line) => line !== '' && !line.startsWith('#'))
    .map((line) => line.split('\t'))
    .filter(([, , jobs]) => jobs.split(',').includes('frontend-v2'))
    .map(([, sha]) => sha);
  assert.deepEqual(pins, FRONTEND_CI_PINS);
  assert.deepEqual(map.bramki['frontend-v2-szybkie'].wymagaObiektowGit, pins);
  assert.deepEqual(map.bramki['frontend-v2-testy-node'].wymagaObiektowGit, pins);
});

test('B3: a missing web pin object is not checked, with the fetch command; never green', () => {
  const ctx = { root: REPO_ROOT, baseSha: 'HEAD', cargoTarget: () => '/unused' };
  const result = runGate({
    wymagaObiektowGit: ['0000000000000000000000000000000000000001'],
    podpowiedz: 'cd src-tauri/frontend-v2 && npm ci',
    polecenia: [[process.execPath, '-e', 'process.exit(0)']],
  }, ctx);
  assert.equal(result.status, 'NIE SPRAWDZONO');
  assert.ok(result.powod.includes('git fetch --no-tags --depth=1 origin'), result.powod);
  assert.ok(result.powod.includes('npm ci'), result.powod);
});

test('B3: missing node_modules is not checked, and the reason says to run npm ci', () => {
  const ctx = { root: REPO_ROOT, baseSha: 'HEAD', cargoTarget: () => '/unused' };
  const result = runGate({
    wymagaSciezek: ['src-tauri/frontend-v2/no-such-node_modules'],
    podpowiedz: 'cd src-tauri/frontend-v2 && npm ci',
    polecenia: [['true']],
  }, ctx);
  assert.equal(result.status, 'NIE SPRAWDZONO');
  assert.ok(result.powod.includes('npm ci'), result.powod);
});

test('B5: a mixed change runs each command once: no command repeats across the selected gates', () => {
  const files = [
    'src-tauri/frontend-v2/src/main.ts',
    'src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs',
    'locales/pl/common.ftl',
  ];
  const plan = planGates(files, map, realGraph);
  const names = plan.gates.map((gate) => gate.nazwa);
  assert.equal(new Set(names).size, names.length, names.join(', '));
  const seen = new Map();
  for (const gate of plan.gates) {
    for (const argv of gate.polecenia) {
      const key = `${gate.katalog ?? '.'} :: ${argv.join(' ')}`;
      assert.ok(!seen.has(key), `${key} is selected by ${seen.get(key)} and ${gate.nazwa}`);
      seen.set(key, gate.nazwa);
    }
  }
});

// B7: the local i18n gate passes the same mode, zero base, fallback and work-branch candidates as the
// CI lint step for a new branch. The difference that remains is listed in the map (see rozbieznosci).
// Flags without a value: the next token is not their value.
const BOOLEAN_FLAGS = new Set(['--push', '--check-merged-side']);
function flagsOf(tokens) {
  const flags = new Map();
  for (let i = 0; i < tokens.length; i += 1) {
    if (!tokens[i].startsWith('--')) {
      continue;
    }
    const boolean = BOOLEAN_FLAGS.has(tokens[i]);
    const value = boolean ? '' : (tokens[i + 1] ?? '');
    flags.set(tokens[i], [...(flags.get(tokens[i]) ?? []), value]);
    if (!boolean) {
      i += 1;
    }
  }
  return flags;
}

test('B7: the local i18n gate has the same mode, fallback and work-branch candidates as the CI lint step', () => {
  const ci = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'code-language.yml'), 'utf8');
  const start = ci.indexOf('node tools/i18n/check-new-code-en.mjs');
  assert.ok(start >= 0, 'code-language.yml runs tools/i18n/check-new-code-en.mjs');
  const lines = ci.slice(start).split('\n');
  const command = [];
  for (const line of lines) {
    const text = line.replace(/\\$/, '').trim();
    command.push(text);
    if (!line.trimEnd().endsWith('\\')) {
      break;
    }
  }
  // Tokens: single-quoted, double-quoted or bare words; "$VAR" values are kept as written.
  const tokens = [...command.join(' ').matchAll(/'([^']*)'|"([^"]*)"|(\S+)/g)]
    .map((m) => m[1] ?? m[2] ?? m[3]);
  const ciFlags = flagsOf(tokens);
  const localFlags = flagsOf(map.bramki['i18n-kod-en'].polecenia[0]);

  assert.deepEqual(localFlags.get('--mode'), ciFlags.get('--mode'));
  assert.deepEqual(localFlags.get('--base-candidate'), ciFlags.get('--base-candidate'));
  // CI: "origin/$DEFAULT_BRANCH" with the repository default branch, which is main.
  assert.deepEqual(ciFlags.get('--fallback-base'), ['origin/$DEFAULT_BRANCH']);
  assert.deepEqual(localFlags.get('--fallback-base'), ['origin/main']);
  // CI passes the pushed branch as --own-branch; a local run without it uses the current branch.
  assert.deepEqual(ciFlags.get('--own-branch'), ['$OWN_BRANCH']);
  assert.equal(localFlags.has('--own-branch'), false);
  // The base is the zero revision, as in the CI step for a new branch; the difference that
  // remains (all own commits are counted locally) is listed with its reason.
  assert.deepEqual(localFlags.get('--base'), ['0'.repeat(40)]);
  assert.ok((map.workflowy['code-language.yml'].rozbieznosci ?? []).some((d) => d.powod.includes('zerow')));
  // The one flag the local gate adds: the other side of a merge head is checked against wip.
  // CI does not pass it (its other side was linted on its own branch); the difference is listed.
  assert.equal(localFlags.has('--check-merged-side'), true);
  assert.equal(ciFlags.has('--check-merged-side'), false);
  assert.ok((map.workflowy['code-language.yml'].rozbieznosci ?? []).some((d) => d.powod.includes('--check-merged-side')));
});

test('B7 merge head: the local gate checks the other side of a merge, the CI step (no flag) does not', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'bramki-b7-merge-'));
  try {
    const git = (args) => {
      const run = spawnSync('git', ['-C', root, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
        '-c', 'commit.gpgsign=false', ...args], { encoding: 'utf8' });
      assert.equal(run.status, 0, run.stderr);
      return run.stdout.trim();
    };
    const commit = (file, text, message) => {
      mkdirSync(path.join(root, path.dirname(file)), { recursive: true });
      writeFileSync(path.join(root, file), text);
      git(['add', '-A']);
      git(['commit', '-q', '-m', message]);
      return git(['rev-parse', 'HEAD']);
    };
    const CLEAN = 'export const tura = 1;\n';
    const POLISH = '// Obs\u0142uga\n';
    const wipName = 'rust-port-wip/civ3-claude-20261220';
    git(['init', '-q', '-b', 'main']);
    const root0 = commit('tools/a.mjs', CLEAN, 'M0 root');
    git(['update-ref', 'refs/remotes/origin/main', root0]);
    git(['checkout', '-q', '-b', wipName]);
    const wipTip = commit('tools/w.mjs', CLEAN, 'W1 wip work');
    git(['update-ref', `refs/remotes/origin/${wipName}`, wipTip]);
    git(['checkout', '-q', '-b', 'feature', root0]);
    commit('tools/b.mjs', CLEAN + POLISH, 'F1 feature: Polish comment');
    git(['checkout', '-q', wipName]);
    git(['merge', '--no-ff', '-q', '-m', 'merge feature into wip', 'feature']);

    const script = path.join(HERE, 'i18n', 'check-new-code-en.mjs');
    const zero = '0'.repeat(40);
    const candidate = 'refs/remotes/origin/rust-port-wip/civ3-*';
    const local = spawnSync(process.execPath, [script, ...map.bramki['i18n-kod-en'].polecenia[0].slice(2)],
      { cwd: root, encoding: 'utf8' });
    const ci = spawnSync(process.execPath, [script, '--mode', 'error', '--base', zero,
      '--fallback-base', 'origin/main', '--base-candidate', candidate, '--own-branch', wipName, '--push'],
    { cwd: root, encoding: 'utf8' });
    assert.equal(local.status, 1, local.stdout + local.stderr);
    assert.match(local.stdout, /tools\/b\.mjs:\d+: /);
    assert.equal(ci.status, 0, ci.stdout + ci.stderr);
    assert.doesNotMatch(ci.stdout, /tools\/b\.mjs/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// B7 behaviour: on a temporary repository the local command of the map and the CI step (new-branch
// case) give the same exit code. dev2 is cut from main, which already has a Polish line that the
// work-branch candidate also has: the fewest-commits base is main, so the line is not counted, as in CI.
// dev3 is cut from the common root and adds its own Polish line: both runs fail.
// B7 push: a push lints the net change from the previous tip, so the CI step and the local
// gate both pass --push, and the step passes it only on a push event (not on a pull request).
test('B7 push: the CI step passes --push on a push event, and the local gate passes it too', () => {
  const ci = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'code-language.yml'), 'utf8');
  assert.match(ci, /EVENT_NAME: \$\{\{ github\.event_name \}\}/);
  assert.match(ci, /if \[ "\$EVENT_NAME" = push \]; then PUSH_FLAG=\(--push\); fi/);
  assert.match(ci, /"\$\{PUSH_FLAG\[@\]\}"/);
  assert.ok(map.bramki['i18n-kod-en'].polecenia[0].includes('--push'));
});

test('B7 behaviour: local map command and CI step give the same exit code for a branch cut from main and a new branch', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'bramki-b7-'));
  try {
    const git = (args) => {
      const run = spawnSync('git', ['-C', root, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
        '-c', 'commit.gpgsign=false', ...args], { encoding: 'utf8' });
      assert.equal(run.status, 0, run.stderr);
      return run.stdout.trim();
    };
    const commit = (file, text, message) => {
      mkdirSync(path.join(root, path.dirname(file)), { recursive: true });
      writeFileSync(path.join(root, file), text);
      git(['add', '-A']);
      git(['commit', '-q', '-m', message]);
      return git(['rev-parse', 'HEAD']);
    };
    const CLEAN = 'export const tura = 1;\n';
    const POLISH = '// Obs\u0142uga\n';
    git(['init', '-q', '-b', 'main']);
    const root0 = commit('tools/a.mjs', CLEAN, 'M0 root');
    git(['checkout', '-q', '-b', 'rust-port-wip/civ3-claude-20261220']);
    commit('tools/w.mjs', CLEAN + POLISH, 'W1 wip Polish line');
    git(['update-ref', 'refs/remotes/origin/rust-port-wip/civ3-claude-20261220', 'HEAD']);
    git(['checkout', '-q', 'main']);
    commit('tools/p.mjs', CLEAN + POLISH, 'P main Polish line');
    git(['update-ref', 'refs/remotes/origin/main', 'HEAD']);
    git(['checkout', '-q', '-b', 'dev2']);
    commit('tools/d2.mjs', CLEAN, 'D2 English line');
    const script = path.join(HERE, 'i18n', 'check-new-code-en.mjs');
    const zero = '0'.repeat(40);
    const candidate = 'refs/remotes/origin/rust-port-wip/civ3-*';

    // Local: the map command, run in the repository root with the script path made absolute.
    const mapArgs = map.bramki['i18n-kod-en'].polecenia[0].slice(2);
    const localRun = (cwd) => spawnSync(process.execPath, [script, ...mapArgs], { cwd, encoding: 'utf8' });
    // CI: the lint step of code-language.yml for a new branch (previous tip all zeros) on a push, own branch = pushed branch.
    const ciRun = (ownBranch) => spawnSync(process.execPath, [script, '--mode', 'error', '--base', zero,
      '--fallback-base', 'origin/main', '--base-candidate', candidate, '--own-branch', ownBranch, '--push'], { cwd: root, encoding: 'utf8' });

    const dev2Local = localRun(root);
    const dev2Ci = ciRun('dev2');
    assert.equal(dev2Local.status, 0, dev2Local.stdout + dev2Local.stderr);
    assert.equal(dev2Ci.status, 0, dev2Ci.stdout + dev2Ci.stderr);

    git(['checkout', '-q', '-b', 'dev3', root0]);
    commit('tools/q.mjs', CLEAN + POLISH, 'own Polish line on a new branch');
    const dev3Local = localRun(root);
    const dev3Ci = ciRun('dev3');
    assert.equal(dev3Local.status, 1, dev3Local.stdout + dev3Local.stderr);
    assert.equal(dev3Ci.status, 1, dev3Ci.stdout + dev3Ci.stderr);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('runner: the reason of a not-checked gate is the last error or not-checked line of its output', () => {
  assert.equal(lastLineMatching('note: x\nerror: first\nerror: last\n', /^error: /), 'error: last');
  assert.equal(lastLineMatching('note: x\n', /^error: /), null);
  assert.equal(lastNonEmptyLine('a\n\nb\n\n'), 'b');
  assert.equal(lastNonEmptyLine(''), 'brak wyjscia');
});

test('runner: a declared not-checked exit code is NOT CHECKED with the reason and the hint, never red', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'bramki-nie-sprawdzono-'));
  try {
    const ctx = { root, baseSha: '0'.repeat(40), cargoTarget: () => root };
    const program = (code) => [process.execPath, '-e',
      `console.error("error: awaria kontroli, to nie wina kodu: test"); process.exit(${code})`];
    const gate = (code) => ({
      katalog: '.', kodNieSprawdzono: 3, podpowiedz: 'git fetch --no-tags origin main', polecenia: [program(code)],
    });
    const notChecked = runGate(gate(3), ctx);
    assert.equal(notChecked.status, 'NIE SPRAWDZONO');
    assert.equal(notChecked.powod, 'error: awaria kontroli, to nie wina kodu: test; co uruchomic: git fetch --no-tags origin main');
    assert.equal(runGate(gate(1), ctx).status, 'CZERWONA');
    assert.equal(runGate(gate(2), ctx).status, 'CZERWONA');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('runner: a web-compare-lokalnie gate with cargo and npm present gets no tool hint; the script hint is printed once', () => {
  const bin = mkdtempSync(path.join(tmpdir(), 'bramki-wc-bin-'));
  const onlyCargo = mkdtempSync(path.join(tmpdir(), 'bramki-wc-cargo-'));
  const root = mkdtempSync(path.join(tmpdir(), 'bramki-wc-root-'));
  const oldPath = process.env.PATH;
  try {
    // Fake cargo and npm on PATH: the tool check depends on PATH only, not on the machine running the test.
    for (const name of ['cargo', 'npm']) {
      writeFileSync(path.join(bin, name), '#!/bin/sh\nexit 0\n');
      chmodSync(path.join(bin, name), 0o755);
    }
    writeFileSync(path.join(onlyCargo, 'cargo'), '#!/bin/sh\nexit 0\n');
    chmodSync(path.join(onlyCargo, 'cargo'), 0o755);
    const ctx = { root, baseSha: '0'.repeat(40), cargoTarget: () => root };
    const entry = map.bramki['web-compare-lokalnie'];
    // The line the script prints when a browser is missing: it already names what to run.
    const scriptLine = 'nie sprawdzono: przegladarka /nonexistent/chrome; co uruchomic: CHROMIUM_PATH=<sciezka Chromium>';
    const program = [process.execPath, '-e', `console.error(${JSON.stringify(scriptLine)}); process.exit(3)`];

    process.env.PATH = `${bin}${path.delimiter}${oldPath}`;
    // Exit 3 with the tools present: the reason is the script's line, and no tool hint is added to it.
    const checkNotDone = runGate({ ...entry, wymagaObiektowGit: [], polecenia: [program] }, ctx);
    assert.equal(checkNotDone.status, 'NIE SPRAWDZONO');
    assert.equal(checkNotDone.powod, scriptLine);
    // A missing pin with the tools present: the reason names the fetch command once, and no tool hint.
    const pinMissing = runGate({ ...entry, wymagaObiektowGit: ['0'.repeat(40)], polecenia: [program] }, ctx);
    assert.equal(pinMissing.status, 'NIE SPRAWDZONO');
    assert.equal(pinMissing.powod.split('git fetch').length - 1, 1, pinMissing.powod);
    assert.doesNotMatch(pinMissing.powod, /rustup|apt-get install -y npm/);

    // npm really missing: only npm's hint is given, not cargo's.
    process.env.PATH = onlyCargo;
    const npmMissing = runGate({ ...entry, wymagaObiektowGit: [], polecenia: [program] }, ctx);
    assert.equal(npmMissing.status, 'NIE SPRAWDZONO');
    assert.match(npmMissing.powod, /narzedzia npm/);
    assert.match(npmMissing.powod, /co uruchomic: npm: sudo apt-get install -y npm$/);
    assert.doesNotMatch(npmMissing.powod, /rustup/);
  } finally {
    process.env.PATH = oldPath;
    for (const dir of [bin, onlyCargo, root]) {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test('L1 map: i18n-kod-en declares exit 3 as not checked; the fetch command has one source, the checker message', () => {
  const gate = map.bramki['i18n-kod-en'];
  assert.equal(gate.kodNieSprawdzono, 3);
  assert.equal(gate.podpowiedz, undefined, 'a second copy of the fetch command would repeat it in the reason');
});

test('L1 real: the i18n gate in a clone without origin/main is NOT CHECKED with the fetch command, never red', () => {
  const src = mkdtempSync(path.join(tmpdir(), 'bramki-l1-src-'));
  const dst = mkdtempSync(path.join(tmpdir(), 'bramki-l1-clone-'));
  try {
    const git = (cwd, args) => {
      const run = spawnSync('git', ['-C', cwd, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
        '-c', 'commit.gpgsign=false', ...args], { encoding: 'utf8' });
      assert.equal(run.status, 0, run.stderr);
    };
    // The clone holds one branch only, so refs/remotes/origin/main does not exist in it.
    git(src, ['init', '-q', '-b', 'feature']);
    writeFileSync(path.join(src, 'a.txt'), 'x\n');
    git(src, ['add', '-A']);
    git(src, ['commit', '-q', '-m', 'root']);
    const clone = path.join(dst, 'clone');
    const cloned = spawnSync('git', ['clone', '-q', '--depth', '1', '--single-branch', '-b', 'feature',
      `file://${src}`, clone], { encoding: 'utf8' });
    assert.equal(cloned.status, 0, cloned.stderr);
    mkdirSync(path.join(clone, 'tools', 'i18n'), { recursive: true });
    copyFileSync(path.join(HERE, 'i18n', 'check-new-code-en.mjs'), path.join(clone, 'tools', 'i18n', 'check-new-code-en.mjs'));
    // The gate imports the run tracker from tools/sprzatanie-biegu.mjs; the clone needs it too.
    copyFileSync(path.join(HERE, 'sprzatanie-biegu.mjs'), path.join(clone, 'tools', 'sprzatanie-biegu.mjs'));

    const result = runGate(map.bramki['i18n-kod-en'], { root: clone, baseSha: '0'.repeat(40), cargoTarget: () => clone });
    assert.equal(result.status, 'NIE SPRAWDZONO', JSON.stringify(result));
    assert.match(result.powod, /nie jest commitem w tym klonie/);
    assert.match(result.powod, /gotowe polecenie: git fetch --no-tags origin main:refs\/remotes\/origin\/main/);
    // The fetch command appears once in the reason, not once per source.
    assert.equal(result.powod.split('git fetch --no-tags origin main:').length - 1, 1, result.powod);
  } finally {
    rmSync(src, { recursive: true, force: true });
    rmSync(dst, { recursive: true, force: true });
  }
});

test('D5-94: client-testy runs the two CI steps of client-tests (bridge tests once), and the six #[path] binaries of bridge.rs exist', () => {
  const gate = map.bramki['client-testy'];
  assert.deepEqual(gate.polecenia, [
    ['cargo', 'test', '--locked', '--all-targets', '--no-fail-fast', '--', '--skip', 'bridge::'],
    ['cargo', 'test', '--locked', '--test', 'engine_bridge_renderer', 'bridge::'],
  ], 'client-testy must mirror the two steps of rust-lint.yml client-tests');
  const yml = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'rust-lint.yml'), 'utf8');
  const ci = unwrapLogged(yml);
  assert.ok(ci.includes('run: cargo test --locked --all-targets --no-fail-fast -- --skip "bridge::"'), 'CI step 1 text');
  assert.ok(ci.includes('run: cargo test --locked --test engine_bridge_renderer "bridge::"'), 'CI step 2 text');
  const testsDir = path.join(REPO_ROOT, 'rust-port', 'client', 'tests');
  const includes = readdirSync(testsDir)
    .filter((name) => name.endsWith('.rs'))
    .filter((name) => readFileSync(path.join(testsDir, name), 'utf8').includes('#[path = "../../engine/src/bridge.rs"]'));
  assert.equal(includes.length, 6, `bridge.rs is included by ${includes.join(', ')}`);
  assert.ok(includes.includes('engine_bridge_renderer.rs'), 'the bridge tests run once in engine_bridge_renderer');
});

test('D5-OPISY: the descriptions name the CI step of the web compare summary as it is named in rust-renderer.yml, and no description names a step that does not exist', () => {
  const stepName = 'Web compare summary (every scene of medium and high)';
  const yml = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'rust-renderer.yml'), 'utf8');
  assert.ok(yml.includes(`- name: ${stepName}\n`), 'CI step name of the web compare summary');
  const mapText = readFileSync(path.join(REPO_ROOT, 'tools', 'bramki-przed-push.map.json'), 'utf8');
  assert.ok(!mapText.includes('Step Summary'), 'no description names the step "Step Summary", which CI does not have');
  const cited = mapText.split('Web compare summary w rust-renderer.yml (linie 486-489)').length - 1;
  assert.equal(cited, 3, 'the three descriptions cite the step by its CI name and the lines of the step');
});

// Control for installAbortCleanup() in main(): SIGTERM during a gate run that makes a temporary cargo
// target must leave no bramki-cargo-* directory, while a foreign directory in the same temporary root
// survives. The run is a real child process with a fake cargo on PATH (sleeps, so SIGTERM lands while
// the gate runs). The child also runs this file through its own gate, so it skips this test (guard).
const SIGTERM_CHILD_ENV = 'BRAMKI_PRZED_PUSH_SIGTERM_CHILD';
const sleepMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The last commit that changed rust-port/engine, and its parent: the diff base that selects its cargo gate.
function baseBeforeLastEngineChange() {
  const last = spawnSync('git', ['log', '-n1', '--format=%H', '--', 'rust-port/engine'], { cwd: REPO_ROOT, encoding: 'utf8' });
  const sha = last.stdout.trim();
  if (last.status !== 0 || sha === '') return null;
  const parent = spawnSync('git', ['rev-parse', '--verify', '--quiet', `${sha}^`], { cwd: REPO_ROOT, encoding: 'utf8' });
  return parent.status === 0 ? parent.stdout.trim() : null;
}

test('main: SIGTERM during a cargo gate leaves no temporary cargo target; a foreign directory survives', async (t) => {
  if (process.platform === 'win32') {
    return t.skip('the fake cargo is a sh script');
  }
  if (process.env[SIGTERM_CHILD_ENV] === '1') {
    return t.skip('nested run started by this test');
  }
  const base = baseBeforeLastEngineChange();
  if (base === null) {
    return t.skip('no commit before the last rust-port/engine change in this checkout');
  }
  const sandbox = mkdtempSync(path.join(tmpdir(), 'bramki-sigterm-'));
  let child = null;
  try {
    const tmp = path.join(sandbox, 'tmp');
    const bin = path.join(sandbox, 'bin');
    const foreign = path.join(tmp, 'foreign-keep');
    mkdirSync(foreign, { recursive: true });
    writeFileSync(path.join(foreign, 'keep.txt'), 'not ours');
    mkdirSync(bin);
    writeFileSync(path.join(bin, 'cargo'), '#!/bin/sh\ncase "$1" in --version) echo "cargo 0.0"; exit 0;; esac\nsleep 3\nexit 0\n');
    chmodSync(path.join(bin, 'cargo'), 0o755);
    const env = { ...process.env, TMPDIR: tmp, PATH: `${bin}${path.delimiter}${process.env.PATH ?? ''}`, [SIGTERM_CHILD_ENV]: '1' };
    delete env.CARGO_TARGET_DIR;
    let output = '';
    child = spawn(process.execPath, [path.join(REPO_ROOT, 'tools', 'bramki-przed-push.mjs'), '--base', base], { cwd: REPO_ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    const exited = new Promise((resolve) => child.on('exit', resolve));
    let own = null;
    // The gates before the cargo gate (i18n-kod-en alone takes about a minute) must fit in the deadline too.
    const deadline = Date.now() + 600000;
    while (own === null && child.exitCode === null && Date.now() < deadline) {
      own = readdirSync(tmp).find((name) => name.startsWith('bramki-cargo-')) ?? null;
      if (own === null) await sleepMs(50);
    }
    assert.ok(own, `the run made its temporary cargo target before the deadline; output tail: ${output.slice(-1500)}`);
    child.kill('SIGTERM');
    await exited;
    assert.equal(existsSync(path.join(tmp, own)), false, 'the run removes its own temporary cargo target after SIGTERM');
    assert.equal(existsSync(path.join(foreign, 'keep.txt')), true, 'a foreign directory in the same temporary root survives');
  } finally {
    if (child !== null && child.exitCode === null) child.kill('SIGKILL');
    rmSync(sandbox, { recursive: true, force: true });
  }
});

// K-SJSC: the pre-push language gate must lint the same merged-in lines as the code-language CI step.
// CI passes --unlinted-ref so lines a merge brings in from an unlinted claude-* branch are counted.
test('K-SJSC: i18n-kod-en gate passes the same --mode, --base-candidate and --unlinted-ref as code-language.yml', () => {
  const ciText = readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'code-language.yml'), 'utf8');
  const start = ciText.indexOf('node tools/i18n/check-new-code-en.mjs');
  assert.ok(start >= 0, 'code-language.yml runs tools/i18n/check-new-code-en.mjs');
  const block = ciText.slice(start, ciText.indexOf('\n\n', start));
  const ciArgv = block.replace(/\\\n/g, ' ').split(/\s+/).map((token) => token.replace(/^'|'$/g, ''));
  const gateArgv = map.bramki['i18n-kod-en'].polecenia[0];
  for (const flag of ['--mode', '--base-candidate', '--unlinted-ref']) {
    const ciValue = ciArgv[ciArgv.indexOf(flag) + 1];
    assert.ok(ciValue && !ciValue.startsWith('--'), `code-language.yml passes ${flag}`);
    assert.equal(gateArgv[gateArgv.indexOf(flag) + 1], ciValue, `gate i18n-kod-en passes ${flag} ${ciValue} as CI does`);
  }
});

// Tests of the web pin guard and its probe (R-CLAUDE-D5-CI-PINY-LISTA). Run: node --test tools/check-web-pins-ci.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { findViolations, gitSubcommand, main, parseList, pinsNamed } from './check-web-pins-ci.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROBE = path.join(HERE, 'check-web-pins-ci.probe.mjs');
const GUARD = path.join(HERE, 'check-web-pins-ci.mjs');
const PIN_A = '86d510c667268880414d693532ca012c9310589e';
const PIN_B = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const PIN_OTHER = '0123456789abcdef0123456789abcdef01234567';
const LIST = [
  `pin-a\t${PIN_A}\tfrontend-v2\tpurpose a\tgra/index.html`,
  `pin-b\t${PIN_B}\tfrontend-v2,rust-engine\tpurpose b\t`,
  '# a comment line with a foreign SHA 0123456789abcdef0123456789abcdef01234567',
  '',
].join('\r\n');
const ENTRIES = parseList(LIST);

// The environment of a child process of these tests: the CI probes of the calling step (NODE_OPTIONS, the logs) are removed,
// so only the probe under test writes, and only to the log that the test gives it.
function cleanEnv(extra = {}) {
  const env = { ...process.env, ...extra };
  delete env.NODE_OPTIONS;
  delete env.CI_PATHS_PROBE_LOG;
  delete env.CI_WEB_PINS_PROBE_LOG;
  return { ...env, ...extra };
}

function tempDir() {
  return mkdtempSync(path.join(tmpdir(), 'web-pins-test-'));
}

test('list: CRLF line ends, comments and blank lines are skipped, jobs and control path are read', () => {
  assert.equal(ENTRIES.length, 2);
  assert.deepEqual(ENTRIES[1].jobs, ['frontend-v2', 'rust-engine']);
  assert.equal(ENTRIES[1].control, '');
  assert.equal(ENTRIES[0].control, 'gra/index.html');
});

test('list: a malformed SHA, a short row and a duplicate name are errors', () => {
  assert.throws(() => parseList(`x\t${PIN_A.slice(0, 9)}\tfrontend-v2\tp\t`), /no full lowercase SHA/);
  assert.throws(() => parseList('x\tonly-two'), /fewer than four/);
  assert.throws(() => parseList(`x\t${PIN_A}\tfrontend-v2\tp\t\nx\t${PIN_B}\tfrontend-v2\tp\t`), /duplicate name/);
});

test('subcommand: global options are skipped and the first other word is the subcommand', () => {
  assert.equal(gitSubcommand(['-C', 'dir', 'show', 'x'])?.name, 'show');
  assert.equal(gitSubcommand(['--no-pager', 'cat-file', '-e', 'x'])?.name, 'cat-file');
  assert.equal(gitSubcommand([]), null);
});

test('pins: show, cat-file, archive, ls-tree and rev-parse name the pin object; other subcommands and refs do not', () => {
  assert.deepEqual(pinsNamed(['show', `${PIN_A}:gra/src/a.ts`]), [PIN_A]);
  assert.deepEqual(pinsNamed(['-C', 'dir', 'cat-file', '-e', `${PIN_A}^{commit}`]), [PIN_A]);
  assert.deepEqual(pinsNamed(['archive', PIN_B.slice(0, 9), 'gra/src']), [PIN_B.slice(0, 9)]);
  assert.deepEqual(pinsNamed(['ls-tree', '-r', PIN_B, '--name-only']), [PIN_B]);
  assert.deepEqual(pinsNamed(['rev-parse', '--verify', PIN_A]), [PIN_A]);
  assert.deepEqual(pinsNamed(['show', 'origin/main:gra/data/x.json']), []);
  assert.deepEqual(pinsNamed(['log', '--oneline', PIN_A]), []);
  assert.deepEqual(pinsNamed(['fetch', '--depth=1', 'origin', PIN_OTHER]), []);
});

test('violations: a pin listed for the job passes, an unlisted or other-job pin is a violation, a prefix of a listed pin passes', () => {
  const records = [
    { kind: 'git', script: 'ok.test.mjs', args: ['show', `${PIN_A}:x`] },
    { kind: 'git', script: 'short.test.mjs', args: ['show', `${PIN_B.slice(0, 7)}:x`] },
    { kind: 'git', script: 'bad.test.mjs', args: ['show', `${PIN_OTHER}:x`] },
  ];
  assert.deepEqual(findViolations(records, ENTRIES, 'frontend-v2').map((v) => v.script), ['bad.test.mjs']);
  // The rust-engine job has pin-b only: a frontend-only pin is a violation there.
  assert.deepEqual(findViolations(records, ENTRIES, 'rust-engine').map((v) => v.script), ['ok.test.mjs', 'bad.test.mjs']);
});

test('violations: a foreign SHA in a comment is not a call and is not a violation', () => {
  const dir = tempDir();
  try {
    const script = path.join(dir, 'comment.mjs');
    writeFileSync(script, `// git show ${PIN_OTHER}:gra/x.ts\nconsole.log('nothing runs git');\n`);
    const run = spawnSync(process.execPath, ['--import', PROBE, script], {
      env: cleanEnv({ CI_WEB_PINS_PROBE_LOG: path.join(dir, 'log.jsonl') }),
      encoding: 'utf8',
    });
    assert.equal(run.status, 0, run.stderr);
    const records = readFileSync(path.join(dir, 'log.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    assert.deepEqual(records.map((r) => r.kind), ['start']);
    assert.deepEqual(findViolations(records, ENTRIES, 'frontend-v2'), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('probe: execFileSync, spawnSync, sh -c, execSync and exec calls to git are logged with their arguments and the calling script', () => {
  const dir = tempDir();
  try {
    const script = path.join(dir, 'calls.mjs');
    mkdirSync(path.join(dir, 'sub'));
    // The pins are not in the temporary directory, so git fails: the calls are logged before they run, and failures are caught.
    writeFileSync(script, [
      "import { execFileSync, spawnSync, execSync, exec } from 'node:child_process';",
      `try { execFileSync('git', ['show', '${PIN_A}:gra/index.html'], { stdio: 'ignore' }); } catch {}`,
      `spawnSync('git', ['-C', '.', 'cat-file', '-e', '${PIN_B}^{commit}']);`,
      `spawnSync('sh', ['-c', 'git -C . show ${PIN_A}:gra/index.html | head -1 && echo done'], { stdio: 'ignore' });`,
      `try { execSync('git show ${PIN_OTHER}:x', { stdio: 'ignore' }); } catch {}`,
      `exec('git ls-tree -r ${PIN_B}', () => {});`,
      "spawnSync('echo', ['not git']);",
      '',
    ].join('\n'));
    const log = path.join(dir, 'log.jsonl');
    const run = spawnSync(process.execPath, ['--import', PROBE, script], {
      cwd: dir,
      env: cleanEnv({ CI_WEB_PINS_PROBE_LOG: log }),
      encoding: 'utf8',
    });
    assert.equal(run.status, 0, run.stderr);
    const records = readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const gits = records.filter((r) => r.kind === 'git');
    assert.deepEqual(gits.map((r) => r.args), [
      ['show', `${PIN_A}:gra/index.html`],
      ['-C', '.', 'cat-file', '-e', `${PIN_B}^{commit}`],
      ['-C', '.', 'show', `${PIN_A}:gra/index.html`],
      ['show', `${PIN_OTHER}:x`],
      ['ls-tree', '-r', PIN_B],
    ]);
    assert.ok(gits.every((r) => r.script === 'calls.mjs'));
    assert.equal(records.filter((r) => r.kind === 'start').length, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('probe: without CI_WEB_PINS_PROBE_LOG nothing is written and the program runs as before', () => {
  const env = cleanEnv();
  const run = spawnSync(process.execPath, ['--import', PROBE, '-e', "console.log(require('node:child_process').execFileSync('git', ['--version'], { encoding: 'utf8' }).trim().split(' ')[0])"], {
    env,
    encoding: 'utf8',
  });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stdout.trim(), 'git');
});

function runGuard(args) {
  return spawnSync(process.execPath, [GUARD, ...args], { encoding: 'utf8', env: cleanEnv() });
}

test('guard CLI: exit 0 when all named pins are listed, 1 for an unlisted pin, 2 when the probe never started or the log is missing', () => {
  const dir = tempDir();
  try {
    const list = path.join(dir, 'web-pins.tsv');
    writeFileSync(list, LIST);
    const good = path.join(dir, 'good.jsonl');
    writeFileSync(good, [
      { kind: 'start', script: 'a.mjs' },
      { kind: 'git', script: 'a.mjs', args: ['show', `${PIN_A}:x`] },
    ].map((r) => JSON.stringify(r)).join('\n'));
    assert.equal(runGuard(['--job', 'frontend-v2', '--log', good, '--list', list]).status, 0);

    const bad = path.join(dir, 'bad.jsonl');
    writeFileSync(bad, [
      { kind: 'start', script: 'a.mjs' },
      { kind: 'git', script: 'b.test.mjs', args: ['cat-file', '-e', `${PIN_OTHER}^{commit}`] },
    ].map((r) => JSON.stringify(r)).join('\n'));
    const red = runGuard(['--job', 'frontend-v2', '--log', bad, '--list', list]);
    assert.equal(red.status, 1);
    assert.match(red.stderr, /b\.test\.mjs.*0123456789abcdef/);

    const noProbe = path.join(dir, 'none.jsonl');
    writeFileSync(noProbe, '');
    assert.equal(runGuard(['--job', 'frontend-v2', '--log', noProbe, '--list', list]).status, 2);
    assert.equal(runGuard(['--job', 'frontend-v2', '--log', path.join(dir, 'missing.jsonl'), '--list', list]).status, 2);
    assert.equal(runGuard(['--job', 'no-such-job', '--log', good, '--list', list]).status, 2);
    assert.equal(main(['--job', 'frontend-v2']), 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

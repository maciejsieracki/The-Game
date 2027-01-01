// Tests for tools/sprzatanie-biegu.mjs. Run: node --test tools/sprzatanie-biegu.test.mjs
// Messages in this file are ASCII on purpose (code-language lint).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRunTracker, measureBytes } from './sprzatanie-biegu.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MODULE_URL = pathToFileURL(path.join(HERE, 'sprzatanie-biegu.mjs')).href;

function withRoot(fn) {
  const root = mkdtempSync(path.join(tmpdir(), 'sprz-test-root-'));
  try {
    return fn(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('cleanup removes only the directories this run created', () => withRoot((root) => {
  const tracker = createRunTracker({ tmpRoot: root });
  const own = tracker.mkTemp('run-');

  // Negative control: a directory of another run, created outside the tracker, and a file that existed before.
  const foreign = mkdtempSync(path.join(root, 'foreign-'));
  writeFileSync(path.join(foreign, 'keep.txt'), 'other topic');
  const preexisting = path.join(root, 'pre.txt');
  writeFileSync(preexisting, 'before run');

  const removed = tracker.cleanup();
  assert.deepEqual(removed, [path.resolve(own)]);
  assert.equal(existsSync(own), false, 'own temporary directory removed');
  assert.equal(existsSync(path.join(foreign, 'keep.txt')), true, 'foreign directory survives');
  assert.equal(existsSync(preexisting), true, 'pre-existing file survives');
}));

test('reserve refuses a path that existed before the run', () => withRoot((root) => {
  const tracker = createRunTracker({ tmpRoot: root });
  const existing = path.join(root, 'existing-dir');
  mkdirSync(existing);
  writeFileSync(path.join(existing, 'data.txt'), 'x');

  assert.equal(tracker.reserve(existing), false, 'pre-existing path is not registered');
  assert.deepEqual(tracker.registered(), []);
  tracker.cleanup();
  assert.equal(existsSync(path.join(existing, 'data.txt')), true, 'pre-existing directory survives cleanup');
}));

test('reserve registers a path that the run creates later', () => withRoot((root) => {
  const tracker = createRunTracker({ tmpRoot: root });
  const later = path.join(root, 'later-dir');
  assert.equal(tracker.reserve(later), true);
  mkdirSync(later);
  writeFileSync(path.join(later, 'artifact.bin'), 'data');
  tracker.cleanup();
  assert.equal(existsSync(later), false, 'registered path created by the run is removed');
}));

test('cleanup is idempotent and tolerates paths removed by someone else', () => withRoot((root) => {
  const tracker = createRunTracker({ tmpRoot: root });
  const own = tracker.mkTemp('gone-');
  rmSync(own, { recursive: true, force: true });
  assert.deepEqual(tracker.cleanup(), []);
  assert.deepEqual(tracker.cleanup(), []);
}));

test('adopt registers a caller-created directory once', () => withRoot((root) => {
  const tracker = createRunTracker({ tmpRoot: root });
  const made = mkdtempSync(path.join(root, 'adopted-'));
  tracker.adopt(made);
  tracker.adopt(made);
  assert.equal(tracker.registered().length, 1);
  tracker.cleanup();
  assert.equal(existsSync(made), false);
}));

test('abort: SIGTERM runs the cleanup before the process ends', () => withRoot((root) => {
  const script = [
    'const [moduleUrl, tmp] = process.argv.slice(1);',
    'const { createRunTracker, installAbortCleanup } = await import(moduleUrl);',
    'const tracker = createRunTracker({ tmpRoot: tmp });',
    'const dir = tracker.mkTemp("abort-");',
    'installAbortCleanup(tracker);',
    'process.stdout.write(dir + "\\n");',
    'process.kill(process.pid, "SIGTERM");',
    'setInterval(() => {}, 1000);',
  ].join('\n');
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', script, MODULE_URL, root], { encoding: 'utf8', timeout: 20000 });
  const dir = run.stdout.trim();
  assert.equal(run.status, 128 + 15, 'exit code of SIGTERM');
  assert.ok(dir.startsWith(root), 'temporary directory was created under the root');
  assert.equal(existsSync(dir), false, 'temporary directory removed on SIGTERM');
}));

test('abort: normal exit runs the cleanup', () => withRoot((root) => {
  const script = [
    'const [moduleUrl, tmp] = process.argv.slice(1);',
    'const { createRunTracker, installAbortCleanup } = await import(moduleUrl);',
    'const tracker = createRunTracker({ tmpRoot: tmp });',
    'const dir = tracker.mkTemp("exit-");',
    'installAbortCleanup(tracker);',
    'process.stdout.write(dir + "\\n");',
  ].join('\n');
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', script, MODULE_URL, root], { encoding: 'utf8', timeout: 20000 });
  assert.equal(run.status, 0);
  assert.equal(existsSync(run.stdout.trim()), false, 'temporary directory removed on normal exit');
}));

test('measureBytes sums files and does not follow missing paths', () => withRoot((root) => {
  const dir = path.join(root, 'tree');
  mkdirSync(path.join(dir, 'sub'), { recursive: true });
  writeFileSync(path.join(dir, 'a.txt'), '12345');
  writeFileSync(path.join(dir, 'sub', 'b.txt'), '123');
  assert.equal(measureBytes(dir), 8);
  assert.equal(measureBytes(path.join(root, 'missing')), 0);
}));

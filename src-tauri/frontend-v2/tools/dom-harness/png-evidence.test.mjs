// Tests of png-evidence.mjs (node --test tools/dom-harness/png-evidence.test.mjs).
// Rule under test: a difference gives two files; no difference gives no file and no directory.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MAX_PNG_EVIDENCE_BYTES, MAX_PNG_EVIDENCE_PAIRS, writePngEvidence } from './png-evidence.mjs';

function withDir(fn) {
  const root = mkdtempSync(join(tmpdir(), 'png-evidence-'));
  try {
    return fn(join(root, 'repin-pix', 'harness'));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('identical web and port PNG: no file, no directory', () => {
  withDir((dir) => {
    const same = Buffer.from([1, 2, 3]);
    const r = writePngEvidence(dir, [{ name: 'panel@1280x720', web: same, port: Buffer.from([1, 2, 3]) }]);
    assert.deepEqual(r, { written: [], skipped: 0, bytes: 0 });
    assert.equal(existsSync(dir), false);
  });
});

test('artificial difference: both files are written', () => {
  withDir((dir) => {
    const r = writePngEvidence(dir, [{ name: 'panel@1280x720', web: Buffer.from([1, 2, 3]), port: Buffer.from([1, 2, 4]) }]);
    assert.deepEqual(r.written, ['panel@1280x720']);
    assert.deepEqual(readdirSync(dir).sort(), ['port-panel@1280x720.png', 'web-panel@1280x720.png']);
    assert.equal(r.bytes, 6);
  });
});

test('both PNG undefined: no file, no directory, not counted as written', () => {
  withDir((dir) => {
    const r = writePngEvidence(dir, [{ name: 'ng-k5', web: undefined, port: undefined }]);
    assert.deepEqual(r.written, []);
    assert.equal(r.skipped, 0);
    assert.equal(existsSync(dir), false);
  });
});

test('port PNG missing counts as a difference: web file only', () => {
  withDir((dir) => {
    const r = writePngEvidence(dir, [{ name: 'ng-k4~row@360x640', web: Buffer.from([9]), port: undefined }]);
    assert.deepEqual(r.written, ['ng-k4~row@360x640']);
    assert.deepEqual(readdirSync(dir), ['web-ng-k4_row@360x640.png']);
  });
});

test('mixed run: only differing scenes are written', () => {
  withDir((dir) => {
    const r = writePngEvidence(dir, [
      { name: 'a', web: Buffer.from([1]), port: Buffer.from([1]) },
      { name: 'b', web: Buffer.from([1]), port: Buffer.from([2]) },
      { name: 'c', web: Buffer.from([3]), port: Buffer.from([3]) },
    ]);
    assert.deepEqual(r.written, ['b']);
    assert.deepEqual(readdirSync(dir).sort(), ['port-b.png', 'web-b.png']);
  });
});

test('pair bound: pairs over MAX_PNG_EVIDENCE_PAIRS are skipped and counted', () => {
  withDir((dir) => {
    const pairs = Array.from({ length: MAX_PNG_EVIDENCE_PAIRS + 3 }, (_, i) => ({
      name: `s${i}`,
      web: Buffer.from([0]),
      port: Buffer.from([1]),
    }));
    const r = writePngEvidence(dir, pairs);
    assert.equal(r.written.length, MAX_PNG_EVIDENCE_PAIRS);
    assert.equal(r.skipped, 3);
    assert.equal(readdirSync(dir).length, 2 * MAX_PNG_EVIDENCE_PAIRS);
  });
});

test('byte bound: a pair that would exceed MAX_PNG_EVIDENCE_BYTES is skipped', () => {
  withDir((dir) => {
    const big = Buffer.alloc(MAX_PNG_EVIDENCE_BYTES / 2 + 1, 7);
    const r = writePngEvidence(dir, [
      { name: 'big1', web: big, port: Buffer.from([0]) },
      { name: 'big2', web: big, port: Buffer.from([0]) },
    ]);
    assert.deepEqual(r.written, ['big1']);
    assert.equal(r.skipped, 1);
    assert.ok(r.bytes <= MAX_PNG_EVIDENCE_BYTES);
  });
});

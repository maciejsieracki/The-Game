// Unit tests of pin-relocate.mjs (relocateRange, anchorLine). Cases: shift, no shift, duplicate literal,
// changed range length, missing literal, anchor inside and outside the relocated range.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { anchorLine, relocateRange } from './pin-relocate.mjs';

// Pin: literal 'function f(' at line 3, range 3..6 (end '}' at line 6).
const PIN = [
  '// head',
  '',
  'function f(x) {',
  '  a();',
  '  b();',
  '}',
  'tail',
];

test('shifted pin: literal moved by +2 lines, range moves with it', () => {
  const lines = ['x', 'y', 'z', 'w', ...PIN.slice(2)]; // 'function f(' now at line 5
  const r = relocateRange(lines, 3, 6, 'function f(');
  assert.equal(r.okStart, true);
  assert.equal(r.a, 5);
  assert.equal(r.delta, 2);
  assert.equal(r.b, 8);
  assert.equal(r.okEnd, true);
});

test('unshifted pin: literal on recorded line, delta 0', () => {
  const r = relocateRange(PIN, 3, 6, 'function f(');
  assert.equal(r.okStart, true);
  assert.equal(r.a, 3);
  assert.equal(r.delta, 0);
  assert.equal(r.b, 6);
  assert.equal(r.okEnd, true);
});

test('duplicate literal on the recorded line is rejected (ambiguous, not silently accepted)', () => {
  const dup = ['// head', 'function f(a) {', 'function f(b) {', '  x();', '}', '}'];
  // recorded line 2 holds the literal, but it also occurs on line 3
  const r = relocateRange(dup, 2, 5, 'function f(');
  assert.equal(r.okStart, false);
  assert.equal(r.okEnd, false);
});

test('duplicate literal elsewhere in the pin is rejected', () => {
  const dup = ['function f(a) {', '}', 'function f(b) {', '}'];
  const r = relocateRange(dup, 1, 2, 'function f(');
  assert.equal(r.okStart, false);
});

test('changed range length: end marker no longer at shifted end line', () => {
  const longer = ['x', 'y', 'function f(x) {', '  a();', '  b();', '  c();', '}'];
  const r = relocateRange(longer, 3, 6, 'function f(');
  assert.equal(r.okStart, true);
  assert.equal(r.delta, 0);
  assert.equal(r.okEnd, false); // line 6 is '  c();', not '}'
});

test('missing literal: not found, no range', () => {
  const r = relocateRange(['a', 'b', 'c'], 1, 2, 'function f(');
  assert.equal(r.okStart, false);
  assert.equal(r.okEnd, false);
  assert.equal(r.a, 1);
  assert.equal(r.b, 2);
});

test('anchor inside the relocated range takes the range delta', () => {
  const ranges = [{ origA: 3, origB: 6, delta: 2 }];
  assert.equal(anchorLine(4, ranges), 6);
  assert.equal(anchorLine(3, ranges), 5);
  assert.equal(anchorLine(6, ranges), 8);
});

test('anchor outside every relocated range keeps its line', () => {
  const ranges = [{ origA: 3, origB: 6, delta: 2 }];
  assert.equal(anchorLine(2, ranges), 2);
  assert.equal(anchorLine(7, ranges), 7);
  assert.equal(anchorLine(10, []), 10);
});

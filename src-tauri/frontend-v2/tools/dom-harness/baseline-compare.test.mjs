// Unit tests of the baseline reconciliation (R-CLAUDE-D5-HARNESS-REPIN-CI-20261230, Z3).
// Red cases: an unexpected difference and a stale baseline entry must each be reported. Green case: exact match.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reconcileBaseline, recKey } from './baseline-compare.mjs';

const entry = (scenario, kind = 'DOM', part = 'hud', id = '#0') => ({ scenario, kind, part, id, category: 'X' });

test('exact match: no unexpected, no stale, all matched', () => {
  const baseline = { entries: [entry('s1'), entry('s2', 'PIX', 'png', 'a')] };
  const observed = [entry('s1'), entry('s2', 'PIX', 'png', 'a')];
  const r = reconcileBaseline(observed, baseline, new Set(['s1', 's2']));
  assert.equal(r.unexpected.length, 0);
  assert.equal(r.stale.length, 0);
  assert.equal(r.matched, 2);
});

test('difference outside the baseline is unexpected (red)', () => {
  const baseline = { entries: [entry('s1')] };
  const observed = [entry('s1'), entry('s1', 'DOM', 'hud', '#1')];
  const r = reconcileBaseline(observed, baseline, new Set(['s1']));
  assert.equal(r.unexpected.length, 1);
  assert.equal(r.unexpected[0].id, '#1');
  assert.equal(r.matched, 1);
});

test('baseline entry without an observed difference is stale (red)', () => {
  const baseline = { entries: [entry('s1'), entry('s1', 'DOM', 'hud', '#9')] };
  const observed = [entry('s1')];
  const r = reconcileBaseline(observed, baseline, new Set(['s1']));
  assert.equal(r.stale.length, 1);
  assert.equal(r.stale[0].id, '#9');
  assert.equal(r.unexpected.length, 0);
});

test('baseline entry of a scenario that did not run is not stale', () => {
  const baseline = { entries: [entry('s-not-run')] };
  const r = reconcileBaseline([], baseline, new Set(['s1']));
  assert.equal(r.stale.length, 0);
  assert.equal(r.unexpected.length, 0);
});

test('empty baseline: every observed difference is unexpected', () => {
  const r = reconcileBaseline([entry('s1')], { entries: [] }, new Set(['s1']));
  assert.equal(r.unexpected.length, 1);
  assert.equal(r.matched, 0);
});

test('missing baseline object is treated as an empty baseline', () => {
  const r = reconcileBaseline([entry('s1')], null, new Set(['s1']));
  assert.equal(r.unexpected.length, 1);
});

test('ignored kind (report-only PIX): an unexpected PIX is not reported, the DOM difference is still unexpected (red)', () => {
  const baseline = { entries: [entry('s1')] };
  const observed = [entry('s1'), entry('s1', 'DOM', 'hud', '#1'), entry('s1', 'PIX', 'png', 'x')];
  const r = reconcileBaseline(observed, baseline, new Set(['s1']), { ignoreKinds: ['PIX'] });
  assert.equal(r.unexpected.length, 1);
  assert.equal(r.unexpected[0].kind, 'DOM');
  assert.equal(r.matched, 1);
});

test('ignored kind: a stale PIX baseline entry is not reported, a stale DOM entry still is (red)', () => {
  const baseline = { entries: [entry('s1', 'PIX', 'png', 'p'), entry('s1', 'DOM', 'hud', '#9')] };
  const r = reconcileBaseline([], baseline, new Set(['s1']), { ignoreKinds: ['PIX'] });
  assert.equal(r.stale.length, 1);
  assert.equal(r.stale[0].kind, 'DOM');
  assert.equal(r.stale[0].id, '#9');
  assert.equal(r.unexpected.length, 0);
});

test('without options PIX is gated as before (no ignored kind by default)', () => {
  const r = reconcileBaseline([entry('s1', 'PIX', 'png', 'x')], { entries: [] }, new Set(['s1']));
  assert.equal(r.unexpected.length, 1);
});

test('match is exact on scenario, kind, part and id (a changed hash id is not a match)', () => {
  const baseline = { entries: [entry('s1', 'PIX', 'png', 'aaaa')] };
  const observed = [entry('s1', 'PIX', 'png', 'bbbb')];
  const r = reconcileBaseline(observed, baseline, new Set(['s1']));
  assert.equal(r.unexpected.length, 1);
  assert.equal(r.stale.length, 1);
});

test('recKey joins the four fields; a missing id is an empty field', () => {
  assert.equal(recKey({ scenario: 'a', kind: 'b', part: 'c', id: 'd' }), 'a|b|c|d');
  assert.equal(recKey({ scenario: 'a', kind: 'b', part: 'c' }), 'a|b|c|');
});

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const candidate = require('../G33-TASK01-OP-TURN-CONTINUITY-01/launcher.cjs');
const same = { ok: true, targetId: 't1', frameId: 'f1', loaderId: 'l1' };

test('loader replacement is rejected', () => {
  const out = candidate.continuityVerdict(same, { ...same, loaderId: 'l2' });
  assert.equal(out.status, 'BLOCK');
});
test('main-frame navigation event is rejected even if final identity returns to baseline', () => {
  const out = candidate.continuityVerdict(same, same, [{ frame: { id: 'f1', loaderId: 'l2' } }]);
  assert.equal(out.status, 'BLOCK');
});
test('subframe navigation is not mistaken for main-document loss', () => {
  const out = candidate.continuityVerdict(same, same, [{ frame: { id: 'f2', parentId: 'f1', loaderId: 'l2' } }]);
  assert.equal(out.status, 'PASS_OFFLINE_CONTRACT');
});
test('same-frame/same-loader mocked state passes without proof of a real UI transition', () => {
  const out = candidate.continuityVerdict(same, same, []);
  assert.equal(out.status, 'PASS_OFFLINE_CONTRACT');
  assert.equal(out.sameDocument, true);
});
test('target comparison is value comparison supplied by caller, not a second CDP target read', () => {
  const out = candidate.continuityVerdict(same, { ...same }, []);
  assert.equal(out.status, 'PASS_OFFLINE_CONTRACT');
});


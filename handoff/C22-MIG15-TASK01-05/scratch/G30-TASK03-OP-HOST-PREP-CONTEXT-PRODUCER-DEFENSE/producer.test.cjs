'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { PREP_KEY, EXPECTED_BUILD, parsePrep, validateContext, buildArtifacts, validateBundle } = require('./producer-lib.cjs');
const gate7929 = require('../G30-TASK03-OP-HOST-OFFERS-REJECT-CONTINUITY/continuity-lib.cjs');
const { protectBrowser, disconnectSafely } = require('./safe-disconnect.cjs');
const { patchPlaywright } = require('./safe-preload.cjs');

const report = () => ({
  key: PREP_KEY, verdict: 'PASS', sender: 'CivA', recipient: 'CivB', runTag: 'FRESH_7864',
  offerIds: { pact: 'offer-pact-1', audience: 'offer-aud-2' },
  visibleBeforeHandoff: { handoff: { from: 'CivA', to: 'CivB', continueVisible: true } },
  visibleAfterHandoff: {
    inboxVisible: true, headings: ['Złóż nową propozycję do CivA'],
    rows: [
      { id: 'offer-pact-1', kind: 'zaproponuj_pakt', sender: 'CivA', detail: 'tag FRESH_7864' },
      { id: 'offer-aud-2', kind: 'zaproponuj_audiencje', sender: 'CivA', detail: 'tag FRESH_7864' },
    ],
  },
});
const before = () => ({ buildId: EXPECTED_BUILD, buildMarker: 'build 6d5853d1', pageUrl: 'http://host/gra/?game=1', targetId: 'target-1', capturedAtUtc: '2026-12-28T20:00:00.000Z', rows: [] });
const after = () => ({ ...before(), capturedAtUtc: '2026-12-28T20:01:00.000Z', visibleOfferIds: { pact: 'offer-pact-1', audience: 'offer-aud-2' } });

test('original preparation report binds two distinct visible IDs and tags', () => {
  assert.equal(parsePrep(report()).ok, true);
  assert.equal(gate7929.parsePrepReport(report()).ok, true);
});

test('mojibake heading is rejected by producer and 7929 gate', () => {
  const bad = report();
  bad.visibleAfterHandoff.headings = ['ZĹ‚ĂłĹĽ nowÄ… propozycjÄ™ do CivA'];
  assert.equal(parsePrep(bad).ok, false);
  assert.equal(gate7929.parsePrepReport(bad).ok, false);
});

test('complete same-page context produces offline-acceptable artifacts', () => {
  const built = buildArtifacts(report(), before(), after());
  assert.equal(built.ok, true);
  assert.equal(built.artifacts.context.pageBefore.targetId, 'target-1');
  assert.deepEqual(built.artifacts.context.offerIds, report().offerIds);
  assert.equal(validateBundle(built.artifacts).ok, true);
});

test('missing before/after context blocks', () => {
  assert.match(validateContext(report(), undefined, after()).reason, /both pre and post/);
});

test('page URL change blocks even if IDs are correct', () => {
  assert.match(validateContext(report(), before(), { ...after(), pageUrl: 'http://host/gra/?game=2' }).reason, /URL or CDP target identity changed/);
});

test('CDP target replacement blocks', () => {
  assert.match(validateContext(report(), before(), { ...after(), targetId: 'target-2' }).reason, /URL or CDP target identity changed/);
});

test('offer ID replacement or duplicate blocks', () => {
  assert.match(validateContext(report(), before(), { ...after(), visibleOfferIds: { pact: 'offer-replaced', audience: 'offer-aud-2' } }).reason, /visible IDs differ/);
  assert.match(parsePrep({ ...report(), offerIds: { pact: 'offer-pact-1', audience: 'offer-pact-1' } }).reason, /duplicate/);
});

test('browser close is replaced with local CDP transport close', () => {
  let transportClosed = 0;
  let browserCloseCalled = 0;
  const browser = {
    _connection: { close() { transportClosed += 1; } },
    close() { browserCloseCalled += 1; throw new Error('shared browser close must never run'); },
  };
  protectBrowser(browser).close();
  assert.equal(transportClosed, 1);
  assert.equal(browserCloseCalled, 0);
  disconnectSafely(browser);
  assert.equal(transportClosed, 2);
  assert.equal(browserCloseCalled, 0);
});

test('missing local transport close blocks without public browser close', () => {
  let called = 0;
  const browser = { close() { called += 1; } };
  assert.throws(() => protectBrowser(browser), /refusing browser.close on shared CDP/);
  assert.equal(called, 0);
});

test('preload interposes the pinned prepare CDP connection before its close call', async () => {
  let transportClosed = 0;
  let publicCloseCalled = 0;
  const browser = {
    _connection: { close() { transportClosed += 1; } },
    close() { publicCloseCalled += 1; },
  };
  const fake = { chromium: { async connectOverCDP() { return browser; } } };
  patchPlaywright(fake);
  const returned = await fake.chromium.connectOverCDP('host-endpoint');
  returned.close();
  assert.equal(transportClosed, 1);
  assert.equal(publicCloseCalled, 0);
});

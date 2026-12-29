'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { canOpenInbox, compareServedBuild, runHandoffToInbox, uniqueVisibleHeading, uniqueVisibleLocator, verifyHandoff } = require('./adapter.cjs');

test('public handoff receipt confirms a distinct expected recipient', () => {
  const got = verifyHandoff('Seat 1 zakończył turę', 'Przekazanie kontroli: Seat 2', 'Seat 1', 'Seat 2');
  assert.equal(got.verified, true);
  assert.equal(got.recipientLabel, 'Seat 2');
});

test('no seat change blocks Continue and never opens inbox', async () => {
  let continued = 0;
  let opened = 0;
  const result = await runHandoffToInbox({
    readHandoff: async () => ({ fromText: 'Seat 1 zakończył turę', toText: 'Przekazanie kontroli: Seat 1' }),
    continueHandoff: async () => { continued += 1; },
    handoffOverlayHidden: async () => true,
    inboxButtonVisible: async () => true,
    openInbox: async () => { opened += 1; },
  }, { previousSeat: 'Seat 1', recipientSeat: 'Seat 2' });
  assert.equal(result.status, 'BLOCK');
  assert.equal(result.openedInbox, false);
  assert.equal(continued, 0);
  assert.equal(opened, 0);
});

test('missing handoff overlay blocks all subsequent UI actions', async () => {
  let continued = 0;
  let opened = 0;
  const result = await runHandoffToInbox({
    readHandoff: async () => null,
    continueHandoff: async () => { continued += 1; },
    handoffOverlayHidden: async () => true,
    inboxButtonVisible: async () => true,
    openInbox: async () => { opened += 1; },
  }, { previousSeat: 'Seat 1', recipientSeat: 'Seat 2' });
  assert.equal(result.openedInbox, false);
  assert.equal(continued, 0);
  assert.equal(opened, 0);
});

test('wrong visible recipient blocks all subsequent UI actions', async () => {
  let opened = 0;
  const result = await runHandoffToInbox({
    readHandoff: async () => ({ fromText: 'Seat 1 zakończył turę', toText: 'Przekazanie kontroli: Seat 3' }),
    continueHandoff: async () => assert.fail('must not click Continue on a mismatched handoff'),
    handoffOverlayHidden: async () => true,
    inboxButtonVisible: async () => true,
    openInbox: async () => { opened += 1; },
  }, { previousSeat: 'Seat 1', recipientSeat: 'Seat 2' });
  assert.equal(result.status, 'BLOCK');
  assert.equal(opened, 0);
});

test('inbox gate requires confirmed handoff, hidden veil, and public inbox button', () => {
  assert.equal(canOpenInbox({ handoffVerified: true, handoffOverlayHidden: true, inboxButtonVisible: true }), true);
  assert.equal(canOpenInbox({ handoffVerified: false, handoffOverlayHidden: true, inboxButtonVisible: true }), false);
  assert.equal(canOpenInbox({ handoffVerified: true, handoffOverlayHidden: false, inboxButtonVisible: true }), false);
  assert.equal(canOpenInbox({ handoffVerified: true, handoffOverlayHidden: true, inboxButtonVisible: false }), false);
});

test('missing unique visible inbox button prevents the open callback', async () => {
  let opened = 0;
  const result = await runHandoffToInbox({
    readHandoff: async () => ({ fromText: 'Seat 1 zakończył turę', toText: 'Przekazanie kontroli: Seat 2' }),
    continueHandoff: async () => {},
    handoffOverlayHidden: async () => true,
    inboxButtonVisible: async () => false,
    openInbox: async () => { opened += 1; },
  }, { previousSeat: 'Seat 1', recipientSeat: 'Seat 2' });
  assert.equal(result.openedInbox, false);
  assert.equal(opened, 0);
});

test('duplicate visible or hidden overlays cannot be treated as unique', async () => {
  const duplicate = { count: async () => 2, isVisible: async () => true };
  const visiblePlusHiddenDuplicate = { count: async () => 2, isVisible: async () => false };
  assert.equal((await uniqueVisibleLocator(duplicate, 'overlay')).ok, false);
  assert.equal((await uniqueVisibleLocator(visiblePlusHiddenDuplicate, 'overlay')).ok, false);
});

test('a single hidden public overlay cannot pass the visible locator gate', async () => {
  const got = await uniqueVisibleLocator({ count: async () => 1, isVisible: async () => false }, 'overlay');
  assert.equal(got.ok, false);
  assert.match(got.reason, /hidden/);
});

test('duplicate or hidden matching inbox headings cannot pass', () => {
  const duplicate = uniqueVisibleHeading([
    { text: 'Skrzynka propozycji', visible: true },
    { text: 'Skrzynka propozycji', visible: true },
  ], 'Skrzynka propozycji', 'inbox');
  const visibleAndHiddenDuplicate = uniqueVisibleHeading([
    { text: 'Skrzynka propozycji', visible: true },
    { text: 'Skrzynka propozycji', visible: false },
  ], 'Skrzynka propozycji', 'inbox');
  const hidden = uniqueVisibleHeading([
    { text: 'Skrzynka propozycji', visible: false },
  ], 'Skrzynka propozycji', 'inbox');
  assert.equal(duplicate.ok, false);
  assert.equal(visibleAndHiddenDuplicate.ok, false);
  assert.equal(hidden.ok, false);
});

test('only exact served file byte/hash records satisfy build identity', () => {
  const fixture = [
    { name: 'index.html', bytes: 21656369, sha256: '6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26' },
    { name: 'audio-pack-1.js', bytes: 39803262, sha256: '98304f5a4289967484b478cef405302961eee11f6b97e46b7229e136d508991d' },
    { name: 'audio-pack-2.js', bytes: 39999512, sha256: '9eeddb614f7a4ff47d49c43a9369d1eab551730ad31d530557c6deef959447e0' },
    { name: 'audio-pack-3.js', bytes: 11556324, sha256: '68880c1ddf486519eaad1f06583fd401191bcdee7d3d7b35c4991059ae194adb' },
  ];
  assert.equal(compareServedBuild(fixture).ok, true);
  assert.equal(compareServedBuild(fixture.slice(0, -1)).ok, false);
  assert.equal(compareServedBuild(fixture.map((file, i) => i ? file : { ...file, sha256: 'wrong' })).ok, false);
});

test('CDP adapter never calls browser.close on the attached host browser', () => {
  const source = fs.readFileSync(require.resolve('./adapter.cjs'), 'utf8');
  assert.equal(/browser\.close\s*\(/.test(source), false);
  assert.match(source, /connectOverCDP/);
  assert.match(source, /process\.exit\(report\.exitCode\)/);
});

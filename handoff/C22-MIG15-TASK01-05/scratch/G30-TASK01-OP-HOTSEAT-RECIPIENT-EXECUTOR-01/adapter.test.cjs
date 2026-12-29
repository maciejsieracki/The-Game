'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { canOpenInbox, runHandoffToInbox, verifyHandoff } = require('./adapter.cjs');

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

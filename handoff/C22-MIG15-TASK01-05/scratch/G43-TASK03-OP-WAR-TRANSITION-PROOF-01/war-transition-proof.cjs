'use strict';
// C22/MIG15/TASK03/G43/OP/WAR-TRANSITION-PROOF/01
// Read-only classifier for two public snapshots. Does not connect to a browser.
const guard = require('../G43-TASK03-OP-TURN-SNAPSHOT-GUARD-01/turn-snapshot-guard.cjs');
const KEY = 'C22/MIG15/TASK03/G43/OP/WAR-TRANSITION-PROOF/01';

const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
const block = (reason, missing = []) => ({ status: 'BLOCK', reason, missing });

function parseWarState(warText) {
  const text = clean(warText);
  if (!text) return null;
  const labels = [...text.matchAll(/\b(?:stan\s*:\s*)?(wojna|pok[oó]j|rozejm)\b/gi)];
  const states = [...new Set(labels.map(match => match[1].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()))];
  if (states.length !== 1) return null;
  return states[0] === 'wojna' ? 'war' : 'peace';
}

// Accepts the unmodified reader result, so page reads retain the pinned turn guard.
function normalizePublicSnapshot(raw) {
  if (!raw || raw.status !== 'READY') return block('guarded public snapshot is unavailable', ['READY guarded snapshot']);
  const missing = [];
  if (typeof raw.counterparty !== 'string' || !clean(raw.counterparty)) missing.push('counterparty');
  if (!Number.isSafeInteger(raw.turn)) missing.push('turn');
  if (!Array.isArray(raw.offers)) missing.push('offers');
  if (typeof raw.warText !== 'string' || !clean(raw.warText)) missing.push('public war status text');
  if (missing.length) return block('public snapshot lacks required fields', missing);
  const warState = parseWarState(raw.warText);
  if (!warState) return block('public war status is missing or ambiguous', ['unambiguous public war status']);
  return { status: 'READY', counterparty: clean(raw.counterparty), turn: raw.turn, offers: raw.offers, warText: clean(raw.warText), warState };
}

function proveWarTransition(beforeRaw, afterRaw, offerId) {
  const before = normalizePublicSnapshot(beforeRaw);
  const after = normalizePublicSnapshot(afterRaw);
  if (before.status !== 'READY') return before;
  if (after.status !== 'READY') return after;
  const missing = [];
  if (before.counterparty !== after.counterparty) missing.push('same counterparty in before/after snapshots');
  if (!clean(offerId)) missing.push('exact offer id');
  if (after.turn <= before.turn) missing.push('later after-turn');
  if (missing.length) return block('party, offer, or turn continuity is not established', missing);
  const prior = before.offers.filter(offer => offer && offer.id === offerId);
  if (prior.length !== 1) return block('before snapshot does not contain one unambiguous exact offer', [`one before offer ${offerId}`]);
  const later = after.offers.filter(offer => offer && offer.id === offerId);
  if (later.length > 1) return block('after snapshot contains duplicate exact offer ids', [`unique after offer ${offerId}`]);
  if (later.length === 1) return block('offer remains public; no refusal or expiry cause is proven', ['explicit public refusal or post-deadline disappearance']);
  const expiryTurn = prior[0].expiresAtTurn;
  if (!Number.isSafeInteger(expiryTurn)) return block('before offer has no supported public expiry turn', ['before offer public expiresAtTurn']);
  if (after.turn <= expiryTurn) return block('offer disappeared without a public cause', ['explicit public refusal or after-turn greater than offer expiry turn']);
  if (before.warState === after.warState) return block('expiry is proven but no public war-state transition occurred', ['changed public war state for same parties']);
  return {
    status: 'PROVEN', cause: 'expiry', offerId, counterparty: before.counterparty,
    before: { turn: before.turn, warState: before.warState, warText: before.warText },
    after: { turn: after.turn, warState: after.warState, warText: after.warText },
    publicBasis: `offer ${offerId} expired at turn ${expiryTurn}; it is absent after turn ${after.turn}`
  };
}

function readPublicSnapshot() { return guard.readPublicState(); }

module.exports = { KEY, parseWarState, normalizePublicSnapshot, proveWarTransition, readPublicSnapshot };

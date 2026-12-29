'use strict';
// C22/MIG15/TASK03/G42/DEFENSE/RELATIVE-EXPIRY-BRIDGE/01
const publicInput = require('./public-expiry-input.cjs');
const classifier = require('./adapted-refusal-cause-fix.cjs');
const KEY = 'C22/MIG15/TASK03/G42/DEFENSE/RELATIVE-EXPIRY-BRIDGE/01';

function block(reason, detail) { return { status: 'BLOCK', reason, detail: detail ?? null }; }

function bridgeState(source) {
  if (!source || !source.publicSnapshot || typeof source.publicSnapshot.turnText !== 'string' || !Array.isArray(source.offers)) {
    return block('public expiry state lacks original turn text or offer list');
  }
  const parsed = publicInput.readSnapshot({ turnText: source.publicSnapshot.turnText, offers: source.offers });
  if (parsed.status !== 'READY') return block('public expiry parser rejected source state', parsed);
  if (parsed.turn !== source.turn) return block('public turn field conflicts with exact public turn text', { fieldTurn: source.turn, textTurn: parsed.turn });
  const rawById = new Map(source.offers.map(offer => [offer.id, offer]));
  const offers = parsed.offers.map(offer => {
    const raw = rawById.get(offer.id);
    if (Number.isSafeInteger(raw.expiresAtTurn) && raw.expiresAtTurn !== offer.expiresAtTurn) {
      return block('existing numeric expiry conflicts with parsed public label', { id: offer.id, existing: raw.expiresAtTurn, parsed: offer.expiresAtTurn });
    }
    return { ...raw, ...offer };
  });
  const contradiction = offers.find(offer => offer.status === 'BLOCK');
  if (contradiction) return contradiction;
  return { status: 'READY', value: { ...source, turn: parsed.turn, offers } };
}

function classifyOutcome(beforeSource, afterSource, expected, evidence = {}) {
  const before = bridgeState(beforeSource);
  if (before.status !== 'READY') return before;
  const after = bridgeState(afterSource);
  if (after.status !== 'READY') return after;
  return classifier.classifyOutcome(before.value, after.value, expected, evidence);
}

function compareExpiry(before, after, expected) {
  return classifyOutcome(before, after, expected);
}

function compareRefusal(before, after, expected, evidence = {}) {
  return classifyOutcome(before, after, expected, evidence);
}

module.exports = { KEY, bridgeState, classifyOutcome, compareExpiry, compareRefusal };

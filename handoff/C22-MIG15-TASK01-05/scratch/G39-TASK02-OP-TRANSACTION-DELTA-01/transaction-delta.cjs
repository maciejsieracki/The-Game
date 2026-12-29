'use strict';

// C22/MIG15/TASK02/G39/OP/TRANSACTION-DELTA/01
// Offline-safe Playwright adapter. It never launches a browser. The host supplies
// an already-open Page and a readState callback backed by public, visible UI.
// This adapter fails closed unless the UI exposes structured offer and ledger data.

const DIRECTIONS = new Set(['player-to-recipient', 'recipient-to-player']);
const TYPES = new Set(['gold', 'city', 'trade']);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const block = (reason, detail = null) => ({ status: 'BLOCK', reason, detail });
const isText = (v) => typeof v === 'string' && v.trim().length > 0;
const isAmount = (v) => Number.isSafeInteger(v) && v > 0;
const canonical = (v) => JSON.stringify(v);

function validateExpected(expected) {
  if (!expected || typeof expected !== 'object') return block('missing expected contract');
  if (!isText(expected.offerId)) return block('mandatory offerId missing');
  if (!isText(expected.playerId) || !isText(expected.playerLabel)) return block('player identity missing');
  if (!isText(expected.recipientId) || !isText(expected.recipientLabel)) return block('mandatory unambiguous recipient identity missing');
  if (expected.playerId === expected.recipientId) return block('parties must be distinct');
  if (!Array.isArray(expected.terms) || expected.terms.length === 0) return block('structured trade terms required');
  const seen = new Set();
  for (const [i, t] of expected.terms.entries()) {
    if (!t || !TYPES.has(t.type)) return block('unsupported term type', { index: i });
    if (!DIRECTIONS.has(t.direction)) return block('explicit term direction required', { index: i });
    if (t.type === 'gold' && !isAmount(t.amount)) return block('gold amount must be a positive safe integer', { index: i });
    if (t.type === 'city' && (!isText(t.cityId) || !isText(t.cityName))) return block('city identity requires both cityId and cityName', { index: i });
    if (t.type === 'trade' && (!isText(t.resourceId) || !isText(t.resourceName) || !isAmount(t.quantity) || !['once', 'per-turn'].includes(t.schedule) || (t.schedule === 'per-turn' && !isAmount(t.turns)))) return block('trade term is incomplete or ambiguous', { index: i });
    const signature = canonical(t);
    if (seen.has(signature)) return block('duplicate term rejected', { index: i });
    seen.add(signature);
  }
  const gold = expected.terms.filter(t => t.type === 'gold');
  if (gold.length > 1) return block('multiple gold clauses are ambiguous; combine to one explicit amount');
  return { status: 'READY' };
}

function validateOfferRecord(record, expected) {
  const contract = validateExpected(expected);
  if (contract.status !== 'READY') return contract;
  if (!record || typeof record !== 'object') return block('missing structured offer record');
  if (record.id !== expected.offerId) return block('offer id mismatch');
  if (record.direction !== 'incoming' || record.linkedParty !== 'recipient') return block('offer direction/party binding mismatch');
  if (record.recipientId !== expected.recipientId || record.recipientLabel !== expected.recipientLabel) return block('recipient identity mismatch');
  if (record.playerId !== expected.playerId || record.playerLabel !== expected.playerLabel) return block('player identity mismatch');
  if (!Array.isArray(record.terms) || canonical(record.terms) !== canonical(expected.terms)) return block('visible structured trade terms mismatch or ambiguous');
  return { status: 'READY', record };
}

function validateState(state, expected) {
  if (!state || typeof state !== 'object' || !state.gold || !state.cityOwners || !Array.isArray(state.tradeLedger)) return block('transaction ledger is incomplete');
  for (const id of [expected.playerId, expected.recipientId]) if (!Number.isSafeInteger(state.gold[id])) return block('party gold balance missing', { id });
  for (const t of expected.terms) {
    if (t.type === 'city' && !isText(state.cityOwners[t.cityId])) return block('city owner missing from state', { cityId: t.cityId });
  }
  return { status: 'READY' };
}

function expectedStateDelta(before, after, expected) {
  const validBefore = validateState(before, expected); if (validBefore.status !== 'READY') return validBefore;
  const validAfter = validateState(after, expected); if (validAfter.status !== 'READY') return validAfter;
  const expectedGold = { ...before.gold };
  const expectedCities = { ...before.cityOwners };
  const expectedTrades = before.tradeLedger.slice();
  for (const t of expected.terms) {
    const from = t.direction === 'player-to-recipient' ? expected.playerId : expected.recipientId;
    const to = t.direction === 'player-to-recipient' ? expected.recipientId : expected.playerId;
    if (t.type === 'gold') { expectedGold[from] -= t.amount; expectedGold[to] += t.amount; }
    if (t.type === 'city') {
      if (before.cityOwners[t.cityId] !== from) return block('city pre-owner does not match stated direction', { cityId: t.cityId, expectedOwner: from, actualOwner: before.cityOwners[t.cityId] });
      expectedCities[t.cityId] = to;
    }
    if (t.type === 'trade') expectedTrades.push({ resourceId: t.resourceId, quantity: t.quantity, schedule: t.schedule, turns: t.schedule === 'per-turn' ? t.turns : null, from, to });
  }
  if (canonical(after.gold) !== canonical(expectedGold)) return block('gold balances do not show the exact expected transfer');
  if (canonical(after.cityOwners) !== canonical(expectedCities)) return block('city ownership does not show the exact expected transfer');
  if (canonical(after.tradeLedger) !== canonical(expectedTrades)) return block('trade ledger does not show exactly the expected terms');
  if (canonical(before) === canonical(after)) return block('no genuine before/after state change');
  return { status: 'CHANGED', before, after };
}

// Self-contained callback for page.evaluate. Current product build does not
// expose these data attributes; absent structure returns BLOCK by design.
function inspectVisibleContract(expected) {
  const aud = document.querySelector('.civ-diplo-aud');
  if (!aud || !aud.isConnected || !aud.getClientRects().length) return { status: 'BLOCK', reason: 'diplomacy audience is not visibly open' };
  const rows = Array.from(aud.querySelectorAll('.da-negot.incoming[data-negot-id]')).filter(r => r.getClientRects().length);
  const matches = rows.filter(r => r.getAttribute('data-negot-id') === expected.offerId);
  if (rows.length !== 1 || matches.length !== 1) return { status: 'BLOCK', reason: 'incoming offer is missing, duplicated, or ambiguous' };
  const row = matches[0];
  const readJson = (name) => { const raw = row.getAttribute(name); if (!raw) return null; try { return JSON.parse(raw); } catch { return null; } };
  const record = { id: row.getAttribute('data-negot-id'), direction: row.getAttribute('data-negot-direction'), linkedParty: row.getAttribute('data-negot-linked'), playerId: row.getAttribute('data-player-id'), playerLabel: row.getAttribute('data-player-label'), recipientId: row.getAttribute('data-recipient-id'), recipientLabel: row.getAttribute('data-recipient-label'), terms: readJson('data-deal-terms') };
  const buttons = Array.from(aud.querySelectorAll('[data-negot-act="accept-package"]')).filter(b => b.getClientRects().length);
  if (buttons.length !== 1 || buttons[0].disabled) return { status: 'BLOCK', reason: 'package accept control is missing or ambiguous' };
  return { status: 'READY', record };
}

async function acceptAndObserve(page, expected, options = {}) {
  const contract = validateExpected(expected); if (contract.status !== 'READY') return contract;
  if (!page || typeof page.evaluate !== 'function' || typeof page.locator !== 'function') return block('expected an already-open Playwright Page');
  if (typeof options.readState !== 'function') return block('host must provide a public-UI transaction-state reader');
  const before = await options.readState(page, expected);
  const vb = validateState(before, expected); if (vb.status !== 'READY') return vb;
  const inspected = await page.evaluate(inspectVisibleContract, expected);
  if (inspected.status !== 'READY') return inspected;
  const offerCheck = validateOfferRecord(inspected.record, expected);
  if (offerCheck.status !== 'READY') return offerCheck;
  const accept = page.locator('.civ-diplo-aud .da-negot-actionbar [data-negot-act="accept-package"]');
  if (await accept.count() !== 1 || !(await accept.isEnabled())) return block('accept control changed after inspection');
  await accept.click();
  try { await page.waitForFunction((id) => { const a = document.querySelector('.civ-diplo-aud'); return !!a && !Array.from(a.querySelectorAll('.da-negot.incoming[data-negot-id]')).some(r => r.getAttribute('data-negot-id') === id && r.getClientRects().length); }, expected.offerId, { timeout: options.timeoutMs ?? 10000 }); }
  catch { return block('offer row did not leave pending list; no settlement claim'); }
  const after = await options.readState(page, expected);
  const delta = expectedStateDelta(before, after, expected); if (delta.status !== 'CHANGED') return delta;
  const reread = await options.readState(page, expected);
  if (canonical(reread) !== canonical(after)) return block('transaction state reread is inconsistent');
  return { status: 'OBSERVED_DELTA', offerId: expected.offerId, recipientId: expected.recipientId, before, after, reread, proof: 'structured before/after delta plus identical reread; pending-row disappearance is not used as settlement evidence' };
}

module.exports = { validateExpected, validateOfferRecord, validateState, expectedStateDelta, inspectVisibleContract, acceptAndObserve };

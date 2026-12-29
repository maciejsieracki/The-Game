'use strict';

// Contract/defense copy of TASK02 public DOM probe. No browser launch or game writes.
const assert = require('node:assert/strict');
const vm = require('node:vm');

const TASK_KEY = 'C22/MIG15/TASK02/G30/OP/PUBLIC-BALANCE-OWNER-PROBE/DEFENSE-01';
const PUBLIC_SELECTORS = Object.freeze({
  balance: '.civ-hud-chip[data-act="skarbiec"] .civ-hud-chip-val',
  cityName: '#cs-miasto #cname',
  owner: '#cs-miasto .mbadge:has(> b.gold)',
});

function parseExactBalance(input) {
  if (typeof input === 'number' && Number.isFinite(input)) return input;
  if (typeof input !== 'string' || input.trim() === '') throw new Error('BLOCK: missing visible balance');
  // The HUD's visible number is exact below 1k. For compact values, its accessible label
  // carries the exact amount as "Dokładnie: <number> (...)"; require that public text.
  const exact = input.match(/Dokładnie:\s*([+\-−]?\s*[\d\s\u00a0\u202f.,]+?)(?:\s*\(|$)/i);
  let raw = exact ? exact[1] : input.trim();
  raw = raw.replace(/[\s\u00a0\u202f]/g, '').replace(/−/g, '-').replace(',', '.');
  if (/[kMB]$/i.test(raw)) throw new Error('BLOCK: compact visible balance has no exact public amount');
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new Error(`BLOCK: cannot parse public balance ${JSON.stringify(input)}`);
  return value;
}
function oneOwner(ownerTexts, stage) {
  if (!Array.isArray(ownerTexts) || ownerTexts.length !== 1 || typeof ownerTexts[0] !== 'string' || !ownerTexts[0].trim()) {
    throw new Error(`BLOCK: ${stage} must expose exactly one unambiguous owner label`);
  }
  return ownerTexts[0].trim();
}
function snapshotState(snapshot, expectedCity, stage) {
  if (!snapshot || snapshot.cityName !== expectedCity) throw new Error(`BLOCK: ${stage} city name does not match expected city`);
  return { owner: oneOwner(snapshot.ownerTexts, stage), balance: parseExactBalance(snapshot.balance) };
}
function validateTransaction(input) {
  if (!input || typeof input.expectedOwner !== 'string' || !input.expectedOwner.trim()) throw new Error('BLOCK: expected owner is required');
  if (typeof input.expectedBalanceDelta !== 'number' || !Number.isFinite(input.expectedBalanceDelta) || input.expectedBalanceDelta === 0) {
    throw new Error('BLOCK: nonzero expected balance delta is required for a paid offer');
  }
  const before = snapshotState(input.before, input.expectedCity, 'before acceptance');
  const after = snapshotState(input.afterAccept, input.expectedCity, 'after acceptance');
  const readback = snapshotState(input.afterReadback, input.expectedCity, 'after readback');
  if (after.owner !== input.expectedOwner) throw new Error(`FAIL: owner after acceptance is ${JSON.stringify(after.owner)}, expected ${JSON.stringify(input.expectedOwner)}`);
  if (readback.owner !== input.expectedOwner) throw new Error('FAIL: expected owner was not preserved after readback');
  const observedDelta = after.balance - before.balance;
  if (observedDelta !== input.expectedBalanceDelta) {
    throw new Error(`FAIL: balance delta ${observedDelta} does not equal expected ${input.expectedBalanceDelta}`);
  }
  if (readback.balance !== after.balance) {
    throw new Error(`FAIL: balance changed after readback (${after.balance} -> ${readback.balance}); possible second debit/credit`);
  }
  return { result: 'PASS', city: input.expectedCity, owner: after.owner, balanceBefore: before.balance,
    balanceAfterAccept: after.balance, balanceAfterReadback: readback.balance,
    expectedBalanceDelta: input.expectedBalanceDelta, observedBalanceDelta: observedDelta, secondCharge: false };
}
function fakeSnapshot(ownerTexts, balance, cityName = 'Test City') { return { cityName, ownerTexts, balance }; }
function expectRejected(name, mutate, reason) {
  const base = {
    expectedCity: 'Test City', expectedOwner: 'Gracz', expectedBalanceDelta: -20,
    before: fakeSnapshot(['AI'], 100), afterAccept: fakeSnapshot(['Gracz'], 80), afterReadback: fakeSnapshot(['Gracz'], 80),
  };
  mutate(base);
  let message = '';
  try { validateTransaction(base); } catch (error) { message = String(error.message || error); }
  assert.match(message, reason, `${name}: expected rejection, got ${message || 'PASS'}`);
  return { name, result: 'REJECTED_AS_EXPECTED', reason: message };
}
function selfTest() {
  const positive = validateTransaction({
    expectedCity: 'Test City', expectedOwner: 'Gracz', expectedBalanceDelta: -20,
    before: fakeSnapshot(['AI'], 100), afterAccept: fakeSnapshot(['Gracz'], 80), afterReadback: fakeSnapshot(['Gracz'], 80),
  });
  assert.equal(positive.result, 'PASS');
  const negatives = [
    expectRejected('wrong-owner', x => { x.afterAccept = fakeSnapshot(['AI'], 80); x.afterReadback = fakeSnapshot(['AI'], 80); }, /owner after acceptance/),
    expectRejected('two-owner-readings', x => { x.afterAccept = fakeSnapshot(['Gracz', 'AI'], 80); }, /exactly one unambiguous owner/),
    expectRejected('paid-offer-balance-unchanged', x => { x.afterAccept = fakeSnapshot(['Gracz'], 100); x.afterReadback = fakeSnapshot(['Gracz'], 100); }, /balance delta 0 does not equal expected -20/),
    expectRejected('second-debit-after-readback', x => { x.afterReadback = fakeSnapshot(['Gracz'], 60); }, /possible second debit/),
  ];
  const callback = function publicReadText(element) {
    if (!element || !element.isConnected || element.getClientRects().length === 0) return null;
    return (element.innerText || element.textContent || '').trim();
  };
  const reconstructed = vm.runInNewContext(`(${callback.toString()})`);
  assert.equal(reconstructed({ isConnected: true, getClientRects: () => [1], innerText: 'visible' }), 'visible');
  const outer = 'private closure';
  const closureCallback = function closureCallback() { return outer; };
  assert.throws(() => vm.runInNewContext(`(${closureCallback.toString()})`)(), /outer is not defined/);
  process.stdout.write(JSON.stringify({ taskKey: TASK_KEY, result: 'DEFENSE_SELF_TEST_PASS', productRuntime: 'NOT_RUN',
    positive, negatives, callbackSerialization: { closureFree: 'PASS', closureDependent: 'REJECTED' }, publicSelectors: PUBLIC_SELECTORS }, null, 2) + '\n');
}

if (process.argv.includes('--self-test')) selfTest();
else {
  process.stderr.write('Usage: node probe.cjs --self-test\n');
  process.exitCode = 2;
}

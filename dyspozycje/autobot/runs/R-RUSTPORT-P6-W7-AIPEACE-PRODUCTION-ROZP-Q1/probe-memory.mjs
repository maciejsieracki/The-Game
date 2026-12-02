import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('./') && !/\.[a-z]+$/i.test(specifier)) {
      return nextResolve(specifier + '.ts', context);
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith('.json')) {
      const parsed = JSON.parse(readFileSync(new URL(url), 'utf8'));
      return { format: 'module', source: 'export default ' + JSON.stringify(parsed), shortCircuit: true };
    }
    return nextLoad(url, context);
  },
});

import assert from 'node:assert/strict';
const { runWarWearinessTick } = await import('./pin/gra/src/game/war-weariness.ts');
const active = '2-3';
const stale = '4-5';
const latestState = { warStart: 191, peak: 0.9, stage: 3, rejectedOffers: 2, lastOfferTurn: 195 };
const unreachable = () => { throw Error('wywołanie przed progiem'); };
function testEarly(warStart) {
  const store = new Map([[active, { ...latestState }], [stale, { ...latestState }]]);
  const [out] = runWarWearinessTick({
    store, turn: 200, pairs: [{a: 2, b: 3}], pairKey: (a, b) => [a,b].join('-'),
    warInfo: () => ({ warStart, turnsAtWar: 9, lostA: 1, lostB: 0, turnsSinceCityChange: 9 }),
    shareOf: unreachable, cityCountOf: unreachable, price: unreachable, assets: unreachable,
    cityCessionOk: unreachable, battlePending: false, pay: unreachable, finalize: unreachable,
  });
  assert.equal(out.action, 'none');
  assert.equal(store.has(stale), false);
  return store.get(active);
}
assert.deepEqual(testEarly(191), latestState);
const resumed = testEarly(190);
assert.deepEqual(resumed, { warStart: 190, peak: 0.075, stage: 0, rejectedOffers: 0, lastOfferTurn: -1 });
console.log(JSON.stringify({ belowThresholdPreservesStore: true, newWarResetsStore: resumed, staleStorePurged: true }));
function testExhausted(donorBalance) {
  const store = new Map([[active, { warStart: 1, peak: 1, stage: 3, rejectedOffers: 10, lastOfferTurn: 10 }]]);
  let pays = 0;
  let finishes = 0;
  const [out] = runWarWearinessTick({
    store, turn: 200, pairs: [{a: 2, b: 3}], pairKey: (a, b) => [a,b].join('-'),
    warInfo: () => ({ warStart: 1, turnsAtWar: 199, lostA: 0, lostB: 0, turnsSinceCityChange: 199 }),
    shareOf: () => 0.1, cityCountOf: () => 8,
    price: () => ({ requiredPn: 1, tolerancePn: 0, balanceFor: () => 0, loserBalanceFor: () => donorBalance }),
    assets: () => [], cityCessionOk: unreachable, battlePending: false, pay: () => pays++,
    finalize: () => finishes++,
  });
  return { action: out.action, pays, finishes, state: store.get(active) };
}
const denied = testExhausted(-1);
assert.deepEqual(denied, { action: "offer_rejected", pays: 0, finishes: 0, state: { warStart: 1, peak: 1, stage: 3, rejectedOffers: 11, lastOfferTurn: 200 } });
assert.deepEqual(testExhausted(0), { action: "offer_accepted", pays: 1, finishes: 1, state: undefined });
console.log(JSON.stringify({ exhaustedDenied: denied, exhaustedZero: testExhausted(0) }));

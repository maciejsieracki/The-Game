import assert from 'node:assert/strict';
import { allianceLimitAllows, canCreateAllianceAtTurn, canDeclareWarAtR46, hasOpeningEraWarStarted, openingEraTagForSavedStartEpoch } from '../src/game/r46-war-order.mjs';

// Only an exact start-epoch field opts into R46; unknown legacy saves preserve old behavior.
assert.equal(openingEraTagForSavedStartEpoch('kamien'), 'stone');
assert.equal(openingEraTagForSavedStartEpoch('braz'), null);
assert.equal(openingEraTagForSavedStartEpoch('zelazo'), null);
assert.equal(openingEraTagForSavedStartEpoch(undefined), null);

// Normal Stone campaign: no wars before T40; at T40 only the opening forced Stone war can start.
for (const eraTag of [null, 'stone', 'bronze', 'iron']) {
  assert.equal(canDeclareWarAtR46({ turn: 39, startTurn: 40, requestedEraTag: eraTag, openingEraTag: 'stone', openingEraWarStarted: false }), false);
}
assert.equal(canDeclareWarAtR46({ turn: 40, startTurn: 40, requestedEraTag: 'stone', openingEraTag: 'stone', openingEraWarStarted: false }), true);
assert.equal(canDeclareWarAtR46({ turn: 40, startTurn: 40, requestedEraTag: 'bronze', openingEraTag: 'stone', openingEraWarStarted: false }), false);
assert.equal(canDeclareWarAtR46({ turn: 40, startTurn: 40, requestedEraTag: null, openingEraTag: 'stone', openingEraWarStarted: false }), false);
assert.equal(canDeclareWarAtR46({ turn: 40, startTurn: 40, requestedEraTag: null, openingEraTag: 'stone', openingEraWarStarted: true }), true);
assert.equal(canDeclareWarAtR46({ turn: 41, startTurn: 40, requestedEraTag: 'iron', openingEraTag: 'stone', openingEraWarStarted: true }), true);

// A Bronze-start scenario bypasses only the new R46 opening gate and preserves previous rules.
assert.equal(canDeclareWarAtR46({ turn: 5, startTurn: 40, requestedEraTag: 'bronze', openingEraTag: null, openingEraWarStarted: false }), true);
assert.equal(canDeclareWarAtR46({ turn: 5, startTurn: 40, requestedEraTag: null, openingEraTag: null, openingEraWarStarted: false }), true);
assert.equal(canCreateAllianceAtTurn(5, false, 40, null), true);

// Alliances wait through T40 until the first opening-era declaration succeeds, then become available.
assert.equal(canCreateAllianceAtTurn(5, false), false);
assert.equal(canCreateAllianceAtTurn(40, false), false);
assert.equal(canCreateAllianceAtTurn(40, true), true);
assert.equal(canCreateAllianceAtTurn(39, true), false);

// Saved counts and active forced-pair fallback preserve the opening-war marker on load.
const savedCounts = new Map([['stone', 1]]);
const savedAndLoadedCounts = new Map(JSON.parse(JSON.stringify([...savedCounts])));
assert.equal(hasOpeningEraWarStarted('stone', savedAndLoadedCounts), true);
assert.equal(hasOpeningEraWarStarted('stone', new Map(), { stone: true }), true);
assert.equal(hasOpeningEraWarStarted('stone', new Map(), {}), false);
assert.equal(hasOpeningEraWarStarted('bronze', new Map([['bronze', 1]]), {}), true);

// Only Stone-era participants have the one-ally cap; Bronze/Iron sides are uncapped.
const counts = new Map([[0, 1], [1, 0], [2, 1], [3, 2]]);
assert.equal(allianceLimitAllows(counts, 0, 1, new Set([0, 1])), false);
assert.equal(allianceLimitAllows(counts, 1, 2, new Set([1])), true);
assert.equal(allianceLimitAllows(counts, 2, 3, new Set()), true);
assert.equal(allianceLimitAllows(counts, 1, 1, new Set()), false);
console.log('r46-war-order: 30 assertions passed');

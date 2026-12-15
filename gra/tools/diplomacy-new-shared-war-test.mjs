import assert from 'node:assert/strict';
import { consumeJoinedWarCalls, decideNewSharedWar, executeNewSharedWar, matchingJoinedWarCallIds } from '../src/game/diplomacy-new-shared-war.ts';

const ready = { aiReady: true, bothPeaceful: true, allied: true, bothDeclarationsLegal: true };
assert.deepEqual(decideNewSharedWar(ready), { accepted: true });
for (const override of [
  { aiReady: false }, { bothPeaceful: false }, { allied: false }, { bothDeclarationsLegal: false },
]) assert.equal(decideNewSharedWar({ ...ready, ...override }).accepted, false);

let aiCalls = 0;
let playerCalls = 0;
let aiWar = false;
let playerWar = false;
const execute = (preflight = true, aiSucceeds = true, playerSucceeds = true, autoJoin = false) => executeNewSharedWar({
  preflightBoth: () => preflight,
  declareAi: () => { aiCalls++; aiWar = aiSucceeds; playerWar = autoJoin; },
  aiAtWar: () => aiWar,
  playerAtWar: () => playerWar,
  declarePlayer: () => { playerCalls++; playerWar = playerSucceeds; return playerSucceeds; },
});
assert.equal(execute(false), 'blocked-before-start');
assert.equal(aiCalls, 0); assert.equal(playerCalls, 0);
assert.equal(execute(true, false), 'ai-declaration-failed');
assert.equal(playerCalls, 0);
assert.equal(execute(true, true, true), 'completed');
assert.equal(aiCalls, 2); assert.equal(playerCalls, 1);
assert.equal(execute(true, true, true, true), 'completed');
assert.equal(playerCalls, 1, 'normal alliance obligation may already join player');
assert.equal(execute(true, true, false), 'player-declaration-failed');
assert.equal(aiWar, true); assert.equal(playerWar, false, 'documents reachable partial effect if second normal gate changes');
const inbox = [
  { id: 'alliance-war-8-1-3-call-3', allianceWar: { warId: 'alliance-war-8-1-3', attackerId: 1, victimId: 3, targetId: 3, recipientOwnerId: 0 } },
  { id: 'other-target', allianceWar: { warId: 'alliance-war-8-1-4', attackerId: 1, victimId: 4, targetId: 4, recipientOwnerId: 0 } },
  { id: 'other-attacker', allianceWar: { warId: 'alliance-war-8-2-3', attackerId: 2, victimId: 3, targetId: 3, recipientOwnerId: 0 } },
  { id: 'other-recipient', allianceWar: { warId: 'alliance-war-8-1-3', attackerId: 1, victimId: 3, targetId: 3, recipientOwnerId: 5 } },
  { id: 'non-war', cmdType: 'handel' },
];
assert.deepEqual(matchingJoinedWarCallIds(inbox, 8, 1, 0, 3), ['alliance-war-8-1-3-call-3']);
const outcomes = [];
const consumed = consumeJoinedWarCalls(inbox, 8, 1, 0, 3, (id, call) => outcomes.push([id, call.targetId, 'joined']));
assert.deepEqual(consumed, ['alliance-war-8-1-3-call-3']);
assert.deepEqual(outcomes, [['alliance-war-8-1-3-call-3', 3, 'joined']]);
assert.equal(inbox.some(p => p.id === 'alliance-war-8-1-3-call-3'), false);
assert.equal(inbox.length, 4, 'unrelated invitations remain pending');
console.log('PASS new shared war (20 controlled assertions; refusal, consent, declarations, auto-join, partial-gate reachability, exact call consume/outcome)');

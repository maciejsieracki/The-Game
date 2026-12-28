import assert from 'node:assert/strict';
import { decideNewSharedWar, executeNewSharedWar } from '../src/game/diplomacy-new-shared-war.ts';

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
console.log('PASS new shared war (16 controlled integration assertions; rejection, consent, both declarations, auto-join, partial-gate reachability)');

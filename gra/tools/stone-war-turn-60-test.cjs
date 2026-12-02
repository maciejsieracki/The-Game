'use strict';
/**
 * Focused threshold and legacy-state regression for R-WEB-STONE-ERA-WAR-TURN-60-Q1.
 * Run from gra/: node tools/stone-war-turn-60-test.cjs
 */
const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA_ROOT = path.resolve(__dirname, '..');
const SRC = path.resolve(GRA_ROOT, 'src');
const entry = path.resolve(__dirname, '.stone-war-turn-60-entry.ts');
const bundle = path.resolve(__dirname, '.stone-war-turn-60-bundle.cjs');
const J = (p) => JSON.stringify(path.join(SRC, p));

fs.writeFileSync(entry, `
export { WAR_RULES_PARAMS, isEraWarTargetDelayOk, isPlayerEligibleForEraWarPool } from ${J('game/war-rules-multiwar')};
export { WOJNA_KAMIEN_WYMUSZONA_START_TURY, isEligibleForStoneForcedWar,
  serializeStoneForcedWarState, restoreStoneForcedWarState } from ${J('game/forced-war-stone')};
`, 'utf8');

let passed = 0;
let failed = 0;
function eq(actual, expected, message) {
  if (actual === expected) passed++;
  else { failed++; console.error(`FAIL: ${message} (got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)})`); }
}
function assert(value, message) {
  if (value) passed++;
  else { failed++; console.error(`FAIL: ${message}`); }
}

try {
  esbuild.buildSync({ entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18', outfile: bundle, logLevel: 'silent' });
  const M = require(bundle);
  const params = JSON.parse(fs.readFileSync(path.join(GRA_ROOT, 'data', 'war-rules-params.json'), 'utf8'));

  console.log('--- Stone threshold and unchanged adjacent rules ---');
  eq(M.WOJNA_KAMIEN_WYMUSZONA_START_TURY, 60, 'Stone threshold comes from JSON and is 60');
  eq(M.WAR_RULES_PARAMS.eraForcedWarStartTurnsFromEra.stone, 60, 'AI target-delay threshold is 60');
  eq(M.WAR_RULES_PARAMS.eraForcedWarStartTurnsFromEra.bronze, 0, 'Bronze threshold remains 0');
  eq(M.WAR_RULES_PARAMS.eraForcedWarStartTurnsFromEra.iron, 0, 'Iron threshold remains 0');
  eq(M.WAR_RULES_PARAMS.delayInterCivWarsUntilTurn, 40, 'ordinary declaration R1 remains 40');
  assert(params._opisEraDelay.includes('Stone forced era wars wait 60 turns'), 'parameter description states the 60-turn Stone wait');

  console.log('--- inclusive t59/t60 boundary for AI, candidates, and player pool ---');
  const aiEligible = (currentTurn) => M.isEligibleForStoneForcedWar({
    isMainAiCiv: true, isStoneEra: true, currentTurn, isAlreadyAtWarAnyRole: false,
  });
  eq(aiEligible(59), false, 'AI cannot start in t59');
  eq(aiEligible(60), true, 'AI can start in t60');
  eq(M.isEraWarTargetDelayOk({ turn: 59, ownerId: 3, epoch: 1 }, M.WAR_RULES_PARAMS), false, 'Stone AI is not a valid target in t59');
  eq(M.isEraWarTargetDelayOk({ turn: 60, ownerId: 3, epoch: 1 }, M.WAR_RULES_PARAMS), true, 'Stone AI is a valid target in t60');
  const playerInPool = (currentTurn) => M.isPlayerEligibleForEraWarPool({
    currentTurn, playerEpoch: 1, activeForcedWarsTotal: 0, activeForcedWarsInPlayerEra: 0,
    eraEnterTurn: undefined, poolStartTurn: 60,
  }, M.WAR_RULES_PARAMS);
  eq(playerInPool(59), false, 'player stays out of Stone pool in t59');
  eq(playerInPool(60), true, 'player enters Stone pool in t60');

  console.log('--- legacy save retains active war and pending Stone trigger ---');
  const legacySave = {
    pendingOwners: [3], cycleOwners: [3], restUntilByOwner: [],
    activeByPairKey: [['1_2', { attackerId: 1, targetId: 2, capturedByAttacker: 0, capturedByDefender: 0 }]],
  };
  const restored = M.restoreStoneForcedWarState(legacySave);
  assert(restored.activeByPairKey.has('1_2'), 'active Stone war survives legacy restore');
  assert(restored.pendingOwners.has(3), 'pending owner survives legacy restore');
  assert(!aiEligible(59) && restored.pendingOwners.has(3), 'pending trigger remains queued before t60');
  assert(aiEligible(60) && restored.pendingOwners.has(3), 'pending trigger is eligible at t60 without being discarded');
  const roundTrip = M.restoreStoneForcedWarState(JSON.parse(JSON.stringify(M.serializeStoneForcedWarState(
    restored.pendingOwners, restored.cycleOwners, restored.restUntilByOwner, restored.activeByPairKey,
  ))));
  assert(roundTrip.activeByPairKey.has('1_2') && roundTrip.pendingOwners.has(3), 'active and pending state also survive a legacy save round-trip');

  console.log(`RESULT: ${passed} passed / ${failed} failed`);
  if (failed) process.exitCode = 1;
} finally {
  for (const file of [entry, bundle]) { try { fs.unlinkSync(file); } catch {} }
}

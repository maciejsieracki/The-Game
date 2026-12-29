'use strict';

/*
 * Read-only post-action validator for UI-mediated city founding.
 * It does not click, mutate game objects, access saves, or touch IndexedDB.
 * A host adapter must provide observations from the visible game UI.
 */
const TARGETS = Object.freeze([12, 42]);

function validateFounding({ before, after, target, actionResult }) {
  if (!before || !after || !Number.isInteger(before.cityCount) || !Number.isInteger(after.cityCount)) {
    return { verdict: 'BLOCK', reason: 'Missing integer city-count observation.' };
  }
  if (!TARGETS.includes(target)) return { verdict: 'BLOCK', reason: 'Target must be 12 or 42.' };
  if (actionResult && actionResult.affordanceOk === false) {
    return { verdict: 'BLOCKED_RESOURCE', reason: actionResult.reason || 'Affordance denied.', before: before.cityCount, after: after.cityCount };
  }
  const delta = after.cityCount - before.cityCount;
  if (delta !== 1) {
    return { verdict: 'NO_COUNT_INCREASE', reason: `Expected exactly +1 city; observed ${delta}.`, before: before.cityCount, after: after.cityCount };
  }
  if (after.cityCount < target) {
    return { verdict: 'INCREASE_CONFIRMED', before: before.cityCount, after: after.cityCount, target, complete: false };
  }
  return { verdict: after.cityCount === target ? 'TARGET_REACHED' : 'TARGET_MET_OR_EXCEEDED', before: before.cityCount, after: after.cityCount, target, complete: true };
}

/*
 * UI orchestration contract: host supplies the exact UI steps, while this function
 * brackets them with read-only observations and refuses to call the action when
 * the UI affordability probe reports a shortage. All adapter methods must use the
 * visible UI only. No hidden runtime/state access is part of this contract.
 */
async function runUiFoundingPath(adapter, target) {
  if (!TARGETS.includes(target)) return { verdict: 'BLOCK', reason: 'Target must be 12 or 42.' };
  if (!adapter || typeof adapter.observe !== 'function' || typeof adapter.checkAffordance !== 'function' || typeof adapter.performUiSteps !== 'function') {
    return { verdict: 'BLOCK', reason: 'Adapter must supply observe, checkAffordance, and performUiSteps.' };
  }
  const before = await adapter.observe();
  const affordance = await adapter.checkAffordance();
  if (!affordance || affordance.ok !== true) {
    return validateFounding({ before, after: before, target, actionResult: { affordanceOk: false, reason: affordance && affordance.reason } });
  }
  const actionResult = await adapter.performUiSteps();
  const after = await adapter.observe();
  return validateFounding({ before, after, target, actionResult: { affordanceOk: true, ...(actionResult || {}) } });
}

module.exports = { TARGETS, validateFounding, runUiFoundingPath };


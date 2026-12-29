'use strict';
const assert = require('node:assert/strict');
const { validateFounding, runUiFoundingPath } = require('./city-founding-path.cjs');

(async () => {
  const shortage = await runUiFoundingPath({
    observe: async () => ({ cityCount: 11 }),
    checkAffordance: async () => ({ ok: false, reason: 'Za mało Pracy (potrzeba 20)' }),
    performUiSteps: async () => { throw new Error('must not click after failed affordance'); },
  }, 12);
  assert.equal(shortage.verdict, 'BLOCKED_RESOURCE');
  assert.equal(shortage.before, 11);
  assert.equal(shortage.after, 11);

  const noIncrease = validateFounding({ before: { cityCount: 11 }, after: { cityCount: 11 }, target: 12, actionResult: { affordanceOk: true } });
  assert.equal(noIncrease.verdict, 'NO_COUNT_INCREASE');

  const increment = validateFounding({ before: { cityCount: 11 }, after: { cityCount: 12 }, target: 12, actionResult: { affordanceOk: true } });
  assert.equal(increment.verdict, 'TARGET_REACHED');
  assert.equal(increment.complete, true);

  const secondTarget = validateFounding({ before: { cityCount: 41 }, after: { cityCount: 42 }, target: 42, actionResult: { affordanceOk: true } });
  assert.equal(secondTarget.verdict, 'TARGET_REACHED');
  console.log('PASS: shortage blocked; no-count-increase detected; 12 and 42 targets validated.');
})().catch(err => { console.error(err); process.exitCode = 1; });

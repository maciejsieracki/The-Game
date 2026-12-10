'use strict';
/**
 * R-WEB-BATTLE-ENGAGEMENT-LOCK-RANGED-CORE-Q1: MUTACJE modelu zblokowania. Kazda mutacja jest stosowana na KOPII zrodla w pamieci (plugin vite),
 * plik battleScene.ts nie jest zmieniany. Kazda MUSI zaczerwienic co najmniej jeden scenariusz z battle-engagement-lock-asserts.cjs.
 * Zywe markery: ROMAN_EXEMPT_LINK, ENGAGE_BOTH, NO_SHOOT_ENGAGED, LATCH_RANGED, STAND_AFTER_MELEE, LOCK_STEP, LOCK_ONE_STRIKE,
 * LOCK_ORDER_REFUSE, LOCK_FIRST_ENGAGER, POST_STRIKE_ROUT_FLEE, PRUNE, ENGAGED_RESET, ROUTBUDGET (+ istniejace ONE_STRIKE / FULLMOVE_LATCH / CONT_MOVE w battle-full-move-strike-test.cjs).
 * Uruchom z gra/: node tools/battle-engagement-lock-mutation-test.cjs     BEL_MUT=ENGAGE_BOTH,LOCK_STEP (zawezenie)
 */
const { runProbes } = require('./battle-engagement-lock-run.cjs');
const { sc, checkResults } = require('./battle-engagement-lock-asserts.cjs');

// [nazwa, pary [z, na], scenariusze, ktore maja zaczerwienic]
const MUTATIONS = [
  ['ROMAN_EXEMPT_LINK', [['if (isRomanManipleExempt(x)) return; // /*ROMAN_EXEMPT_LINK*/', '']], ['after-strike-stand-vs-roman']],
  ['ENGAGE_BOTH', [['link(d, a); // /*ENGAGE_BOTH*/', '']], ['lock-to-death', 'after-strike-stand-vs-roman', 'ranged-d1-d2']],
  ['NO_SHOOT_ENGAGED', [['const shoots = canShoot(attacker) && this._liveEngagers(attacker).length === 0; // /*NO_SHOOT_ENGAGED*/', 'const shoots = canShoot(attacker);']], ['ranged-d1-d2', 'mounted-ranged-locked']],
  ['LATCH_RANGED', [['(!u.rangedBase || !canShoot(u) || this._liveEngagers(u).length > 0 /*LATCH_RANGED*/)', '!u.rangedBase']], ['ranged-ammo-exhausted-and-latch', 'latch-ranged-only-engaged']],
  ['STAND_AFTER_MELEE', [['ru.struckMelee && !isRomanManipleExempt(ru) && !isMeleeCavalryExempt(ru) /*STAND_AFTER_MELEE*/', 'false']], ['after-strike-stand-vs-roman']],
  ['LOCK_STEP', [['if (this._engagedLockStep(ru, done)) return; // /*LOCK_STEP*/', '']], ['ranged-d1-d2', 'mounted-ranged-locked', 'manual-order-refused']],
  ['LOCK_ONE_STRIKE', [['ru.lockStruckRound === this.roundNo /*LOCK_ONE_STRIKE*/', 'false']], ['lock-one-strike-no-latch']],
  ['LOCK_ORDER_REFUSE', [['{ lockedRefused++; continue; }', '{ }']], ['manual-order-refused']],
  ['LOCK_FIRST_ENGAGER', [['adjacent[0]!, done); // /*LOCK_FIRST_ENGAGER*/', 'adjacent[adjacent.length - 1]!, done);']], ['third-joins-first-engager']],
  ['POST_STRIKE_ROUT_FLEE', [['this._fleeStep(ru, done); /*POST_STRIKE_ROUT_FLEE*/', 'done();']], ['rout-mid-march-to-flee']],
  ['PRUNE', [['if (adjacent.length < engagers.length) ru.engagedWith = adjacent; // /*PRUNE*/', '']], ['engage-prune-reset']],
  ['ENGAGED_RESET', [['if (adjacent.length === 0) { ru.engagedWith = []; return false; } // /*ENGAGED_RESET*/', 'if (adjacent.length === 0) { return false; }']], ['engage-prune-reset']],
  ['ROUTBUDGET', [['ru.moveLeft = Math.max(0, Math.min(ru.moveLeft, this._fleeMovePointsFor(ru.bu) - spent)); // /*ROUTBUDGET*/', '']], ['rout-mid-march-to-flee']],
];

(async () => {
  const sel = process.env.BEL_MUT ? process.env.BEL_MUT.split(',') : null;
  const bad = []; const table = [];
  for (const [name, pairs, scenarios] of MUTATIONS) {
    if (sel && !sel.includes(name)) continue;
    const results = await runProbes(scenarios.map(sc), { mut: pairs, maxMs: 200000 });
    const fails = checkResults(results, { scenarios });
    table.push(`${name}: ${fails.length ? 'WYKRYTA (' + fails.length + ' porazek) np. ' + fails[0].slice(0, 90) : 'NIEWYKRYTA'}`);
    if (!fails.length) bad.push(name);
  }
  console.log(table.join('\n'));
  if (bad.length) { console.log('FAIL niewykryte mutacje: ' + bad.join(', ')); process.exitCode = 1; return; }
  console.log('OK battle-engagement-lock-mutation-test (' + table.length + ' mutacji wykrytych)');
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });

'use strict';
/**
 * R-WEB-BATTLE-ENGAGEMENT-LOCK-RANGED-CORE-Q1: TEST modelu zblokowania na PRAWDZIWEJ scenie bitwy (Chromium, BattleScene).
 * Czerwony na bazie f3239c6ea (bez modelu zblokowania), zielony na kandydacie. Fixture'y = kopie wierszy units.json pod wlasnymi nazwami
 * (niezalezne od zmian units.json). Zakres asercji: patrz battle-engagement-lock-asserts.cjs (Z1-Z5, D1-D4, Q99, Q100, zatrzask, rout).
 * Uruchom z gra/: node tools/battle-engagement-lock-test.cjs      BEL_ONLY=a,b  (zawezenie scenariuszy)   BEL_BATTLES=0  (bez bitew AUTO)
 * Mutacje (kopia pliku w pamieci, plik nietkniety): node tools/battle-engagement-lock-mutation-test.cjs
 */
const { runProbes } = require('./battle-engagement-lock-run.cjs');
const { SCENARIOS, BATTLES, sc, checkResults } = require('./battle-engagement-lock-asserts.cjs');

(async () => {
  const only = process.env.BEL_ONLY ? process.env.BEL_ONLY.split(',') : SCENARIOS;
  const battles = process.env.BEL_BATTLES === '0' ? [] : BATTLES;
  const results = await runProbes([...only.map(sc), ...battles], { maxMs: 260000 });
  const fails = checkResults(results, { scenarios: only, battles });
  for (const b of battles) { const r = results[b] && results[b].result; if (r) console.log('BITWA ' + b.slice(0, 60) + ' ' + JSON.stringify({ rounds: r.rounds, alive: r.alive, stat: r.stat, violations: r.violations })); }
  if (fails.length) { console.log('FAIL ' + fails.length + '\n' + fails.slice(0, 40).join('\n')); process.exitCode = 1; return; }
  console.log('OK battle-engagement-lock-test (' + only.length + ' scenariuszy, ' + battles.length + ' bitew AUTO)');
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });

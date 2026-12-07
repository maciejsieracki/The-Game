'use strict';
/**
 * R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 (B3): test salwy hybryd na PRAWDZIWEJ scenie bitwy (Chromium, AUTO).
 * Niezmienniki (Q83=A, Q81/Q89, Q92):
 *  - hybryda rzuca co najwyzej JEDNA salwe na jednostke (salwa zuzywa cala amunicje) -> liczba zdarzen rzutu <= liczby hybryd po obu stronach;
 *  - brak naruszen niezmiennikow zwarcia (violations = 0) i bitwa konczy sie (rounds > 0).
 * Uruchom z gra/: node tools/battle-hybrid-salvo-test.cjs
 */
const { runProbes } = require('./battle-engagement-lock-run.cjs');

const HYBRID = new Set(['Hastati', 'Evocati', 'Wojownik germański', 'Thorakites', 'Gaesatae', 'Drużynnik']);
// [query, liczba hybryd po obu stronach]
const CASES = [
  ['mode=battle&seed=5&atk=Hastati:4,Wojownik germański:3&def=Wojownik tyrreński:6&max=240000', 7],
  ['mode=battle&seed=6&atk=Thorakites:3,Gaesatae:3&def=Hastati:4,Drużynnik:3&max=240000', 13],
  ['mode=battle&seed=7&atk=Evocati:3,Hastati:3&def=Wojownik tyrreński:4,Procarz:3&max=240000', 6],
];

(async () => {
  const results = await runProbes(CASES.map(c => c[0]), { maxMs: 260000 });
  const fails = [];
  for (const [q, hybrids] of CASES) {
    const r = results[q] && results[q].result;
    if (!r) { fails.push(q + ': brak wyniku'); continue; }
    if (r.violations && r.violations > 0) fails.push(q + ': violations ' + r.violations);
    if (!(r.rounds > 0)) fails.push(q + ': bitwa bez rund');
    if (r.stat && r.stat.ranged > hybrids + 0) {
      // Zwykle strzelcy (np. Procarz) tez licza sie do ranged: liczymy tylko, gdy w skladzie NIE ma strzelcow dystansowych.
      if (!/Procarz|Łucznik|Oszczepnik/.test(q)) fails.push(q + ': ranged ' + r.stat.ranged + ' > hybryd ' + hybrids);
    }
    console.log('BITWA ' + q.slice(0, 80) + ' ' + JSON.stringify({ rounds: r.rounds, alive: r.alive, ranged: r.stat && r.stat.ranged, violations: r.violations }));
  }
  const pe = Object.values(results).flatMap(x => x.pageErrors || []);
  if (pe.length) fails.push('pageErrors: ' + pe.slice(0, 3).join(' | '));
  if (fails.length) { console.log('FAIL ' + fails.length + '\n' + fails.join('\n')); process.exitCode = 1; return; }
  console.log('OK battle-hybrid-salvo-test (' + CASES.length + ' bitew AUTO)');
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });

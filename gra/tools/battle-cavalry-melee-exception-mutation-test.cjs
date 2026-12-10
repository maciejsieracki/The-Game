'use strict';
/**
 * R-WEB-BATTLE-CAVALRY-MELEE-HIT-AND-RUN-EXCEPTION-Q1 (B2b): MUTACJE wyjatku konnicy zwarciowej. Kazda mutacja jest stosowana na KOPII
 * battleScene.ts w pamieci (plugin vite); plik zrodlowy nie jest zmieniany. Kazda MUSI zaczerwienic test battle-cavalry-melee-exception-test.cjs.
 * Zywe markery: CAV_EXEMPT_LINK, STAND_AFTER_MELEE (wariant z isMeleeCavalryExempt), predykat isMeleeCavalryExempt (return + rydwan).
 * Uruchom z gra/: node tools/battle-cavalry-melee-exception-mutation-test.cjs     BEM_ONLY=a,b (zawezenie)
 */
const { runProbes } = require('./battle-engagement-lock-run.cjs');

const BATTLES = [
  'mode=battle&seed=11&atk=Konnica:4,Wojownik tyrreński:5&def=Wojownik tyrreński:6&max=240000',
  'mode=battle&seed=12&atk=Jeździec chiński:3,Konnica lancowa asyryjska:3,Wojownik tyrreński:4&def=Wojownik tyrreński:6,Konnica:2&max=240000',
  'mode=battle&seed=13&atk=Konnica łucznicza asyryjska:3,Rydwan egipski:2,Jeździec z oszczepami:2,Rydwan konny:2&def=Wojownik tyrreński:5&max=240000',
  'mode=battle&seed=14&atk=Konnica:4,Triari:3&def=Wojownik tyrreński:4,Konnica:3&max=240000',
  'mode=battle&seed=15&atk=Konnica łucznicza asyryjska:5,Jeździec z oszczepami:4&def=Wojownik tyrreński:6&max=240000',
  'mode=battle&seed=16&atk=Rydwan konny:4,Rydwan sumeryjski:2&def=Wojownik tyrreński:6&max=240000',
  'mode=battle&seed=17&atk=Rydwan egipski:3,Rydwan konny:3&def=Wojownik tyrreński:6&max=240000',
];

// Kazda mutacja: [nazwa, pary [z, na] w battleScene.ts]
const MUTATIONS = [
  ['CAV_EXEMPT_LINK', [['if (isMeleeCavalryExempt(x)) return; // /*CAV_EXEMPT_LINK*/', '']]],
  ['CAV_STAND_AFTER_MELEE', [[' && !isMeleeCavalryExempt(ru) /*STAND_AFTER_MELEE*/', ' /*STAND_AFTER_MELEE*/']]],
  ['CAV_PREDICATE_ALL_MOUNTED_RANGED', [['return mounted && attackRange(bu) === 0;', 'return mounted;']]],
  ['CAV_PREDICATE_INFANTRY', [['return mounted && attackRange(bu) === 0;', 'return true;']]],
  ['CAV_PREDICATE_CHARIOT', [["if (cat === 'rydwan' || name.includes('rydwan') || name.includes('chariot')) return true;", "if (cat === 'rydwan' || name.includes('rydwan') || name.includes('chariot')) return false;"]]],
];

(async () => {
  const sel = process.env.BEM_ONLY ? process.env.BEM_ONLY.split(',') : null;
  const bad = []; const table = [];
  for (const [name, pairs] of MUTATIONS) {
    if (sel && !sel.includes(name)) continue;
    const results = await runProbes(BATTLES, { mut: pairs, maxMs: 200000 });
    let detected = [];
    for (const q of BATTLES) {
      const r = results[q] && results[q].result;
      if (!r) { detected.push('brak wyniku'); continue; }
      const s = r.stat || {};
      if (s.cavBound > 0) detected.push('cavBound=' + s.cavBound);
      if (s.postStrikeMoveNonExempt > 0) detected.push('postStrikeMoveNonExempt=' + s.postStrikeMoveNonExempt);
    }
    // odskok konnicy zwarciowej: w sumie po bitwach z konnica zwarciowa musi byc >= 1 (na kandydacie cavHops > 0)
    const agg = BATTLES.reduce((a, q) => a + ((results[q] && results[q].result && results[q].result.stat && results[q].result.stat.cavHops) || 0), 0);
    if (agg === 0) detected.push('cavHops=0 (brak odskoku konnicy)');
    // konnica strzelecka nadal wiaze sie w zwarciu (kontrola): ctrlBound w sumie po bitwach kontrolnych musi byc >= 1
    // rydwany (B2c): wyjatek -- po ciosie rydwany odskakuja (chariotHops > 0 w sumie po bitwach z rydwanami: indeksy 5, 6)
    const chariotHops = [5, 6].reduce((x, i) => x + ((results[BATTLES[i]] && results[BATTLES[i]].result && results[BATTLES[i]].result.stat && results[BATTLES[i]].result.stat.chariotHops) || 0), 0);
    if (chariotHops === 0) detected.push('chariotHops=0 (rydwany nie odskakuja po ciosie)');
    const ctrl = [2, 4].reduce((x, i) => x + ((results[BATTLES[i]] && results[BATTLES[i]].result && results[BATTLES[i]].result.stat && results[BATTLES[i]].result.stat.ctrlBound) || 0), 0);
    if (ctrl === 0) detected.push('ctrlBound=0 (konnica strzelecka nie wiaze sie w zwarciu)');
    const ok = detected.length > 0;
    table.push(`${name}: ${ok ? 'WYKRYTA (' + detected.slice(0, 3).join('; ') + ')' : 'NIEWYKRYTA'}`);
    if (!ok) bad.push(name);
  }
  console.log(table.join('\n'));
  if (bad.length) { console.log('FAIL niewykryte mutacje: ' + bad.join(', ')); process.exitCode = 1; return; }
  console.log('OK battle-cavalry-melee-exception-mutation-test (' + table.length + ' mutacji wykrytych)');
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });

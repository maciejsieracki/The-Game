'use strict';
/**
 * R-WEB-BATTLE-CAVALRY-MELEE-HIT-AND-RUN-EXCEPTION-Q1 (B2b, decyzja Q108=B): TEST konnicy zwarciowej na PRAWDZIWEJ scenie bitwy
 * (Chromium, AUTO, predkosc 9, trudnosc 1,05, ziarna 11-14).
 * Lista konnicy zwarciowej (units.json: Typ "Mount", Atak dystansowy 0/brak, nie rydwan, bez oszczepow):
 *   Konnica, Jeździec chiński, Konnica lancowa asyryjska.
 * Poza zakresem (zachowanie bez zmian): konnica strzelecka (Konnica łucznicza asyryjska, Jeździec z oszczepami).
 * Rydwany (B2c, R-WEB-BATTLE-CHARIOT-HIT-AND-RUN-EXCEPTION-Q1) maja ten sam wyjatek: nie sa wiazane i po ciosie moga odskoczyc (violations 'rydwan zwiazany' = 0).
 * Niezmienniki:
 *  - konnica zwarciowa nie jest wiazana przez wroga (cavBound = 0; zywy wiazacy = naruszenie);
 *  - konnica zwarciowa zadaje cios wrecz (cavStrikes > 0 w bitwach z nia) i po ciosie moze odskoczyc (cavHops >= 1 w sumie);
 *  - kontrola: jednostki spoza wyjatku po ciosie wrecz nie ruszaja sie (postStrikeMoveNonExempt = 0) we wszystkich bitwach;
 *  - piechota nadal sie zwiera (lockedStrikes > 0 w sumie);
 *  - konnica strzelecka nadal wiaze sie w zwarciu (ctrlBound > 0 w sumie, poza wyjatkiem);
 *  - violations konnicy zwarciowej = 0 (brak komunikatow "konnica zwiazana");
 *  - brak bledow stron (pageErrors).
 * Uruchom z gra/: node tools/battle-cavalry-melee-exception-test.cjs
 */
const { runProbes } = require('./battle-engagement-lock-run.cjs');

const BATTLES = [
  // konnica zwarciowa (Konnica) vs piechota
  'mode=battle&seed=11&atk=Konnica:4,Wojownik tyrreński:5&def=Wojownik tyrreński:6&max=240000',
  // trzy typy konnicy zwarciowej (Jeździec chiński, Konnica lancowa asyryjska, Konnica) vs piechota i konnica
  'mode=battle&seed=12&atk=Jeździec chiński:3,Konnica lancowa asyryjska:3,Wojownik tyrreński:4&def=Wojownik tyrreński:6,Konnica:2&max=240000',
  // kontrola: konnica strzelecka (poza wyjatkiem) -- bez zmian; rydwany: patrz nizej
  'mode=battle&seed=13&atk=Konnica łucznicza asyryjska:3,Rydwan egipski:2,Jeździec z oszczepami:2,Rydwan konny:2&def=Wojownik tyrreński:5&max=240000',
  // konnica zwarciowa vs Triari (wyjatek rzymski) i konnica
  'mode=battle&seed=14&atk=Konnica:4,Triari:3&def=Wojownik tyrreński:4,Konnica:3&max=240000',
  // kontrola: konnica strzelecka i rydwany (poza wyjatkiem) -- wiecej ziaren, zeby mutacje wyjatku mialy szanse sie ujawnic
  'mode=battle&seed=15&atk=Konnica łucznicza asyryjska:5,Jeździec z oszczepami:4&def=Wojownik tyrreński:6&max=240000',
  // rydwany (B2c): w wyjatku -- brak ruchu po ciosie spoza wyjatku, brak wiazania rydwanow
  'mode=battle&seed=16&atk=Rydwan konny:4,Rydwan sumeryjski:2&def=Wojownik tyrreński:6&max=240000',
  // rydwany (B2c) -- drugie ziarno z rydwanem z ostrzalem (Rydwan egipski) i konnica zwarciowa
  'mode=battle&seed=17&atk=Rydwan egipski:3,Rydwan konny:3&def=Wojownik tyrreński:6&max=240000',
];
const CAV_BATTLES = [0, 1, 3];
const CHAR_BATTLES = [5, 6];
const CONTROL = [2, 4];

(async () => {
  const fails = [];
  const results = await runProbes(BATTLES, { maxMs: 260000 });
  const agg = { cavStrikes: 0, cavHops: 0, lockedStrikes: 0, ctrlBound: 0, chariotStrikes: 0, chariotHops: 0 };
  let cavHopBattles = 0; // bitwy z konnica zwarciowa, w ktorych byl choc jeden odskok (pokrycie rozkladu, nie tylko suma)
  BATTLES.forEach((q, i) => {
    const r = results[q] && results[q].result;
    if (!r) { fails.push(`bitwa ${i}: brak wyniku`); return; }
    const s = r.stat || {};
    const tag = `bitwa ${i} (seed ${11 + i})`;
    if (!(r.rounds > 0)) fails.push(tag + ': bitwa bez rund');
    if (s.postStrikeMoveNonExempt !== 0) fails.push(`${tag}: ruch po ciosie wrecz jednostki spoza wyjatku = ${s.postStrikeMoveNonExempt} (ma byc 0)`);
    if (s.cavBound !== 0) fails.push(`${tag}: konnica zwarciowa zwiazana przez wroga = ${s.cavBound} (ma byc 0)`);
    if (CAV_BATTLES.includes(i)) {
      agg.cavStrikes += s.cavStrikes || 0; agg.cavHops += s.cavHops || 0;
      if ((s.cavHops || 0) >= 1) cavHopBattles++;
    }
    if (CHAR_BATTLES.includes(i)) { agg.chariotStrikes += s.chariotStrikes || 0; agg.chariotHops += s.chariotHops || 0; }
    agg.lockedStrikes += s.lockedStrikes || 0;
    if (CONTROL.includes(i)) agg.ctrlBound += s.ctrlBound || 0;
    for (const v of r.V || []) if (/konnica zwiazana|rydwan zwiazany/.test(v)) fails.push(`${tag}: ${v}`);
    if (CONTROL.includes(i) && (s.cavStrikes || 0) !== 0) fails.push(`${tag}: kontrola zawiera konnice zwarciowa (cavStrikes=${s.cavStrikes})`);
    console.log('BITWA ' + q.slice(0, 90) + ' ' + JSON.stringify({ rounds: r.rounds, alive: r.alive, cavStrikes: s.cavStrikes, cavBound: s.cavBound, cavHops: s.cavHops, lockedStrikes: s.lockedStrikes, postStrikeMoveNonExempt: s.postStrikeMoveNonExempt, violations: r.violations, ms: r.ms }));
  });
  if (!(agg.cavStrikes >= 3)) fails.push(`pokrycie: ciosy konnicy zwarciowej ${agg.cavStrikes} (ma byc >= 3)`);
  if (!(agg.cavHops >= 1)) fails.push(`konnica zwarciowa nie odskoczyla po ciosie ani razu (cavHops=${agg.cavHops})`);
  if (!(cavHopBattles >= 2)) fails.push(`odskoki konnicy zwarciowej w ${cavHopBattles} z ${CAV_BATTLES.length} bitew z konnica (ma byc >= 2)`);
  if (!(agg.chariotStrikes >= 2)) fails.push(`pokrycie: ciosy rydwanow ${agg.chariotStrikes} (ma byc >= 2)`);
  if (!(agg.chariotHops >= 1)) fails.push(`rydwany nie odskoczyly po ciosie ani razu (chariotHops=${agg.chariotHops})`);
  if (!(agg.ctrlBound >= 1)) fails.push(`kontrola: konnica strzelecka nie wiaze sie w zwarciu (ctrlBound=${agg.ctrlBound}, ma byc >= 1)`);
  if (!(agg.lockedStrikes >= 1)) fails.push(`piechota nie zwiera sie (lockedStrikes=${agg.lockedStrikes})`);
  const pe = Object.values(results).flatMap(x => x.pageErrors || []);
  if (pe.length) fails.push('pageErrors: ' + pe.slice(0, 3).join(' | '));
  if (fails.length) { console.log('FAIL ' + fails.length + '\n' + fails.join('\n')); process.exitCode = 1; return; }
  console.log('OK battle-cavalry-melee-exception-test (' + BATTLES.length + ' bitew AUTO; cavStrikes=' + agg.cavStrikes + ' cavHops=' + agg.cavHops + ' chariotStrikes=' + agg.chariotStrikes + ' chariotHops=' + agg.chariotHops + ')');
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });

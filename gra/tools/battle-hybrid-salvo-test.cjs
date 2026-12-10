'use strict';
/**
 * R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 (B3): test salwy hybryd na PRAWDZIWEJ scenie bitwy (Chromium, AUTO, predkosc 9, trudnosc 1,05).
 * Niezmienniki (Q83=A, H1-H3, Q92, Q81/Q89):
 *  - hybryda z zapasem oszczepow nie zwiera sie wrecz bez salwy (hybEngagedNoSalvo = 0; zwarcie z zywym wiazacym = wyjatek Z1);
 *  - jedna salwa na jednostke, zuzywa CALA amunicje (spend = zapas), z odleglosci 1 (hybNonAdj = 0, brak strzalu pojedynczego);
 *  - liczba oszczepow per jednostka = H3 (Hastati 2, Evocati 2, Wojownik germanski 4, Thorakites 2, Gaesatae 4, Druznik 2); Triari poza salwa;
 *  - dolna granica: kazda hybryda, ktora bila wrecz, najpierw rzucila salwe (hybMeleeUnits <= salwy) i jest >= 1 salwa w bitwie;
 *  - cios wrecz po salwie w tej samej rundzie (salvoUnfollowed = 0, hybMeleeBeforeSalvoRound = 0);
 *  - dane (units.json): zasieg wrecz 1, sila rzutu (Atak dystansowy) wg Q92, liczba oszczepow wg H3;
 *  - violations = 0 i bitwa konczy sie (rounds > 0); liczba rzutow <= liczby hybryd (r1).
 * Uruchom z gra/: node tools/battle-hybrid-salvo-test.cjs
 */
const path = require('node:path');
const { runProbes } = require('./battle-engagement-lock-run.cjs');

const UNITS = require(path.resolve(__dirname, '..', 'data', 'units.json'));
// H3 (ilosc oszczepow) i Q92 (sila rzutu) -- wzorzec dla danych i dla salwy.
const H3 = { 'Hastati': 2, 'Evocati': 2, 'Wojownik germański': 4, 'Thorakites': 2, 'Gaesatae': 4, 'Drużynnik': 2 };
const Q92 = { 'Hastati': 6, 'Evocati': 6, 'Thorakites': 4, 'Drużynnik': 4, 'Wojownik germański': 4, 'Gaesatae': 4 };
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const H3N = new Map(Object.entries(H3).map(([k, v]) => [norm(k), v]));

// [query, liczba hybryd po obu stronach]
const CASES = [
  ['mode=battle&seed=5&atk=Hastati:4,Wojownik germański:3&def=Wojownik tyrreński:6&max=240000', 7],
  ['mode=battle&seed=6&atk=Thorakites:3,Gaesatae:3&def=Hastati:4,Drużynnik:3&max=240000', 13],
  ['mode=battle&seed=7&atk=Evocati:3,Hastati:3&def=Wojownik tyrreński:4,Procarz:3&max=240000', 6],
];

/** Dane: zasieg wrecz 1 i Q92/H3 dla kazdej hybrydy (bez przegladarki). */
function dataFails() {
  const out = [];
  const byName = new Map();
  for (const u of Array.isArray(UNITS) ? UNITS : Object.values(UNITS)) {
    const n = u['Jednostka'] || u.nazwa;
    if (n) byName.set(norm(n), u);
  }
  for (const name of Object.keys(H3)) {
    const u = byName.get(norm(name));
    if (!u) { out.push('dane: brak jednostki ' + name); continue; }
    if (Number(u['Zasięg ataku (hex)']) !== 1) out.push(`dane: ${name} zasieg ${u['Zasięg ataku (hex)']} != 1`);
    if (Number(u['Atak dystansowy']) !== Q92[name]) out.push(`dane: ${name} sila rzutu ${u['Atak dystansowy']} != Q92 ${Q92[name]}`);
    if (Number(u['Ilość pocisków']) !== H3[name]) out.push(`dane: ${name} oszczepy ${u['Ilość pocisków']} != H3 ${H3[name]}`);
  }
  return out;
}

(async () => {
  const fails = dataFails();
  const results = await runProbes(CASES.map(c => c[0]), { maxMs: 260000 });
  for (const [q, hybrids] of CASES) {
    const r = results[q] && results[q].result;
    if (!r) { fails.push(q + ': brak wyniku'); continue; }
    const s = r.stat || {};
    const tag = q.slice(0, 60);
    if (r.violations && r.violations > 0) fails.push(tag + ': violations ' + r.violations + ' ' + JSON.stringify((r.V || []).slice(0, 3)));
    if (!(r.rounds > 0)) fails.push(q + ': bitwa bez rund');
    if (s.ranged > hybrids && !/Procarz|Łucznik|Oszczepnik/.test(q)) fails.push(q + ': ranged ' + s.ranged + ' > hybryd ' + hybrids);
    for (const k of ['hybEngagedNoSalvo', 'hybNonAdj', 'hybShotNoSpend', 'salvoUnfollowed', 'hybMeleeBeforeSalvoRound']) {
      if (s[k] !== 0) fails.push(`${tag}: ${k}=${s[k]}`);
    }
    for (const e of s.salvoLog || []) {
      if (!H3N.has(e.name)) { fails.push(`salwa poza lista hybryd: ${e.name}`); continue; }
      if (e.ammo !== H3N.get(e.name)) fails.push(`salwa ${e.name}: zapas ${e.ammo} != H3 ${H3N.get(e.name)}`);
      if (e.spend !== e.ammo) fails.push(`salwa ${e.name}: zuzyto ${e.spend} z ${e.ammo} (ma byc cala amunicja)`);
      if (e.dist !== 1) fails.push(`salwa ${e.name}: z odleglosci ${e.dist} (ma byc 1)`);
    }
    if (!(s.salvos >= 1)) fails.push(tag + ': brak salw (dolna granica >= 1)');
    if (s.salvos !== s.hybSalvoUnits) fails.push(`${tag}: salw ${s.salvos} != jednostek z salwa ${s.hybSalvoUnits} (wiecej niz jedna salwa)`);
    if (s.hybMeleeUnits > s.hybSalvoUnits) fails.push(`${tag}: hybryd bijacych wrecz ${s.hybMeleeUnits} > z salwa ${s.hybSalvoUnits}`);
    console.log('BITWA ' + q.slice(0, 80) + ' ' + JSON.stringify({ rounds: r.rounds, alive: r.alive, ranged: s.ranged, salvos: s.salvos, hybMelee: s.hybMeleeUnits, hybSalvoUnits: s.hybSalvoUnits, violations: r.violations, ms: r.ms }));
  }
  const pe = Object.values(results).flatMap(x => x.pageErrors || []);
  if (pe.length) fails.push('pageErrors: ' + pe.slice(0, 3).join(' | '));
  if (fails.length) { console.log('FAIL ' + fails.length + '\n' + fails.join('\n')); process.exitCode = 1; return; }
  console.log('OK battle-hybrid-salvo-test (' + CASES.length + ' bitwy AUTO, dane H3/Q92/zasieg 1)');
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });

'use strict';
/**
 * R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1: lucznicy atakujacego za piechota zamrozona pod murem
 * (M2: brama zamknieta, mur stoi) maja wyjsc na pozycje strzalu (zasieg 3) i strzelac, zamiast stac za nieruchoma linia.
 * Sonda: sc=siege-archers-advance-frozen (battle-engagement-lock-entry), jedna piechota pod murem na linii strzelcow.
 * Czerwony na bazie d12fdc95e (BEL_BASE_SRC=<kopia bazowa battleScene.ts>): strzelcy stoja na kol. 36, 0 strzalow.
 * Zielony po poprawce: strzelcy wchodza na kol. 37+ i strzelaja.
 * Uruchom z gra/: node tools/battle-siege-archers-advance-when-infantry-frozen-test.cjs
 */
const { runProbes } = require('./battle-engagement-lock-run.cjs');

const QUERIES = [
  'sc=siege-archers-advance-frozen&fz=36&ac=28',
  'sc=siege-archers-advance-frozen&fz=36&ac=28&seed=3',
];

(async () => {
  const fails = [];
  const results = await runProbes(QUERIES, { maxMs: 120000 });
  for (const q of QUERIES) {
    const r = results[q];
    if (!r || !r.result) { fails.push(`${q}: brak wyniku (${r && r.error ? String(r.error).slice(0, 160) : 'brak'})`); continue; }
    const x = r.result;
    console.log('SONDA ' + q + ' ' + JSON.stringify({ archerCols: x.archerCols, archerShots: x.archerShots, frontCols: x.frontCols }));
    if (!(x.archerShots > 0)) fails.push(`${q}: lucznicy atakujacego nie strzelili ani razu (kolumny ${x.archerCols.join(',')})`);
    if (!x.archerCols.some(c => c >= 37)) fails.push(`${q}: lucznicy nie weszli na pozycje strzalu (kolumny ${x.archerCols.join(',')}, ma byc >= 37)`);
    if (r.pageErrors && r.pageErrors.length) fails.push(`${q}: bledy strony ${r.pageErrors.join(' | ')}`);
  }
  if (fails.length) { console.error('FAIL\n' + fails.join('\n')); process.exitCode = 1; }
  else console.log('PASS battle-siege-archers-advance-when-infantry-frozen (' + QUERIES.length + ' zapytan)');
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });

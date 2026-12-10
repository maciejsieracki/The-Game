'use strict';
/**
 * R-WEB-BATTLE-AUTOBATCH-ENGAGED-TARGET-PRIORITY-FIX-Q1: TEST na PRAWDZIWEJ scenie bitwy AUTO (Chromium, BattleScene).
 * Scenariusz S4b: Rydwan egipski:4 (atak) vs Wojownik tyrreński:14 (obrona), Rownina, AUTO, maksimum.
 * Zasada (USTALENIA Z7 / Q100=A): zwarta jednostka bije PIERWSZEGO wiazacego w zasiegu 1, takze w fali auto-batch.
 * Miara: stat.wrongTarget z battle-engagement-lock-entry (cel != pierwszy zywy wiazacy w zasiegu 1, przy >1 wiazacym).
 * Czerwony na bazie ed46bfefe (ziarna 2,4,8,10,11,14 -> wrongTarget 1), zielony po poprawce (0 na ziarnach 1-16).
 * Ziarna kontrolne (1,3,5,...) musza zostac zielone i bez bledow stron.
 * Uruchom z gra/: node tools/battle-autobatch-engaged-target-priority-test.cjs   (ok. 7 min; dluzsze przebiegi: nohup)
 */
const { runProbes } = require('./battle-engagement-lock-run.cjs');

const SEEDS = Array.from({ length: 16 }, (_, i) => i + 1);
const q = seed => new URLSearchParams({ mode: 'battle', seed: String(seed), atk: 'Rydwan egipski:4', def: 'Wojownik tyrreński:14', max: '240000' }).toString().replace(/\+/g, '%20');

(async () => {
  const seeds = process.env.AB_SEEDS ? process.env.AB_SEEDS.split(',').map(Number) : SEEDS;
  const results = await runProbes(seeds.map(q), { maxMs: 240000 });
  const fails = [];
  for (const s of seeds) {
    const r = results[q(s)];
    if (!r) { fails.push(`seed ${s}: brak wyniku`); continue; }
    if (r.error) fails.push(`seed ${s}: blad strony ${r.error.split('\n')[0]}`);
    if (r.pageErrors && r.pageErrors.length) fails.push(`seed ${s}: bledy JS ${JSON.stringify(r.pageErrors.slice(0, 3))}`);
    const res = r.result;
    if (!res) { fails.push(`seed ${s}: brak result`); continue; }
    const wt = res.stat && res.stat.wrongTarget;
    console.log(`seed ${s}: wrongTarget=${wt} rounds=${res.rounds} alive=${JSON.stringify(res.alive)}`);
    if (wt !== 0) fails.push(`seed ${s}: cios nie w pierwszego wiazacego (wrongTarget=${wt}) ${JSON.stringify((res.V || []).slice(0, 3))}`);
    if (!res.finished) fails.push(`seed ${s}: bitwa nie zakonczona w limicie czasu`);
  }
  if (fails.length) { console.log('FAIL ' + fails.length + '\n' + fails.join('\n')); process.exitCode = 1; return; }
  console.log('OK battle-autobatch-engaged-target-priority-test (' + seeds.length + ' ziaren S4b, wrongTarget 0)');
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });

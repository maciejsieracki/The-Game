'use strict';
/**
 * egypt-growth-audit-compare.cjs -- R-WEB-CITYSTATE-GROWTH-T30-VERIFY-Q1 (runda 1).
 * Czyta run-<civ>-<seed>.json (egypt-growth-audit-run.cjs) i dla kazdej tury wypisuje:
 *  (A) miasta GRACZA (ownerId 0): populacja, racja, wzrost %, nakarmione (kontrola);
 *  (B) miasta-panstwa wg pola `csOwner` z zrzutu silnika (isCityStateOwner), ogolem i w podzbiorze
 *      „tego samego typu” (`civTypeId === menuCivId`, rywale spawnowani z typu gracza);
 *      suma populacji, liczba miast.
 * Werdykt per tura: roznica Egipt vs Grecy = |a-b|; OK gdy <= 1 pop albo <= 5% wiekszej sumy.
 *   node tools/egypt-growth-audit-compare.cjs <katalog-z-runami> [seed...]
 * Wynik: <katalog>/compare-summary.json + tabela na stdout.
 */
const fs = require('fs');
const path = require('path');
const DIR = process.argv[2];
const SEEDS = process.argv.slice(3).length ? process.argv.slice(3) : ['4242', '1337'];
const load = (civ, seed) => {
  const f = path.join(DIR, `run-${civ}-${seed}.json`);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
};
const sumPop = (arr) => arr.reduce((a, c) => a + (Number(c.population) || 0), 0);
const verdict = (a, b) => {
  const d = Math.abs(a - b);
  const mx = Math.max(a, b, 1);
  return `${d}${d <= 1 || d / mx <= 0.05 ? ' OK' : ' ROZNICA'}`;
};
const summary = {};
for (const seed of SEEDS) {
  console.log(`\n######## ziarno ${seed}`);
  summary[seed] = {};
  for (const civ of ['egipt', 'grecy']) {
    const r = load(civ, seed);
    if (!r) { console.log(`${civ}: brak pliku`); continue; }
    console.log(`== gracz ${civ}: done=${r.done} tury=${r.perTurn.length ? r.perTurn.map((x) => x.turn).join(',') : '-'} error=${r.error || '-'}`);
    const rows = [];
    for (const snap of r.perTurn) {
      const cs = snap.dump.cities.filter((c) => c.csOwner === true);
      const same = cs.filter((c) => c.civTypeId === snap.dump.menuCivId);
      const mine = snap.dump.cities.filter((c) => c.ownerId === 0);
      const row = {
        turn: snap.turn,
        menuCivId: snap.dump.menuCivId,
        csCount: cs.length,
        csPop: sumPop(cs),
        sameCount: same.length,
        samePop: sumPop(same),
        mineCount: mine.length,
        minePop: sumPop(mine),
        mineDetail: mine.map((c) => `${c.name} pop=${c.population} racja=${c.poziomRacji} wzr=${c.wzrostProcent} nakarm=${c.nakarmione}`),
      };
      rows.push(row);
      console.log(`T${row.turn}: CS n=${row.csCount} pop=${row.csPop} | ten sam typ n=${row.sameCount} pop=${row.samePop} | gracz n=${row.mineCount} pop=${row.minePop}`);
    }
    summary[seed][civ] = { stalls: (r.stalls || []).length, actions: r.actions || [], error: r.error || null, rows };
  }
  const e = summary[seed].egipt;
  const g = summary[seed].grecy;
  if (e && g) {
    console.log(`-- Egipt vs Grecy (ziarno ${seed}): tura | CS pop E/G (werdykt) | ten sam typ pop E/G (werdykt)`);
    for (const eR of e.rows) {
      const gR = g.rows.find((x) => x.turn === eR.turn);
      if (!gR) continue;
      console.log(`T${eR.turn}: CS ${eR.csPop}/${gR.csPop} (${verdict(eR.csPop, gR.csPop)}) | same ${eR.samePop}/${gR.samePop} (${verdict(eR.samePop, gR.samePop)})`);
    }
  }
}
fs.writeFileSync(path.join(DIR, 'compare-summary.json'), JSON.stringify(summary, null, 1));
console.log('\nwrote', path.join(DIR, 'compare-summary.json'));

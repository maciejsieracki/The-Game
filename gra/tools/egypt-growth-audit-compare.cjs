'use strict';
/**
 * egypt-growth-audit-compare.cjs -- R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1 (obrona r1, poprawiona).
 * Czyta run-<civ>-<seed>.json (egypt-growth-audit-run.cjs) i wypisuje:
 *  (A) tabele TURA PO TURZE (wszystkie tury) dla miasta GRACZA (ownerId 0): populacja, racja, wzrost %, nakarmione;
 *  (B) SYMETRYCZNE porownanie miast-panstw wg ID WLASCICIELA (ownerId 9, 10, 11 -- zakladane w T0 w obu wariantach).
 *      Nazwy miast roznia sie miedzy wariantami (pula nazw zalezy od civ gracza), wiec porownanie idzie po ownerId;
 *  (C) kultura (pole kultura miasta) dla tych samych miast, tura po turze.
 *   node tools/egypt-growth-audit-compare.cjs <katalog-z-runami> [seed...]
 */
const fs = require('fs');
const path = require('path');
const DIR = process.argv[2];
const SEEDS = process.argv.slice(3).length ? process.argv.slice(3) : ['4242', '1337'];
const CS_OWNERS = [9, 10, 11];
const load = (civ, seed) => JSON.parse(fs.readFileSync(path.join(DIR, `run-${civ}-${seed}.json`), 'utf8'));
const out = {};
for (const seed of SEEDS) {
  const runs = { egipt: load('egipt', seed), grecy: load('grecy', seed) };
  console.log(`\n######## seed ${seed}`);
  for (const civ of ['egipt', 'grecy']) {
    const r = runs[civ];
    console.log(`== wariant gracza ${civ}: done=${r.done} error=${r.error || '-'} owners=${JSON.stringify(r.owners)}`);
    for (const snap of r.perTurn) {
      const mine = snap.dump.cities.filter((c) => c.ownerId === 0);
      console.log(`T${snap.turn}: ` + mine.map((c) => `${c.id} pop=${c.population} racja=${c.poziomRacji} wzr=${c.wzrostProcent} nakarm=${c.nakarmione} ulamek=${Number(c.wzrostUlamkowy).toFixed(3)}`).join(' | '));
    }
  }
  console.log(`-- (B,C) miasta-panstwa wg ownerId ${CS_OWNERS.join(',')}, pop/kultura tura po turze`);
  for (const civ of ['egipt', 'grecy']) {
    for (const snap of runs[civ].perTurn) {
      const cs = snap.dump.cities.filter((c) => CS_OWNERS.includes(c.ownerId));
      const sumPop = cs.reduce((a, c) => a + c.population, 0);
      console.log(`${civ} T${snap.turn}: ` + CS_OWNERS.map((o) => {
        const c = cs.find((x) => x.ownerId === o);
        return c ? `own${o}(${c.name}) pop=${c.population} kult=${Math.round(c.kultura)}` : `own${o} -`;
      }).join(' | ') + ` | suma pop=${sumPop}`);
    }
  }
  const last = (civ) => runs[civ].perTurn[runs[civ].perTurn.length - 1];
  const csOf = (civ) => last(civ).dump.cities.filter((c) => CS_OWNERS.includes(c.ownerId));
  out[seed] = {};
  for (const civ of ['egipt', 'grecy']) {
    out[seed][civ] = {
      lastTurn: last(civ).turn,
      csPopSum: csOf(civ).reduce((a, c) => a + c.population, 0),
      csKulturaSum: csOf(civ).reduce((a, c) => a + c.kultura, 0),
    };
  }
}
fs.writeFileSync(path.join(DIR, 'compare-summary.json'), JSON.stringify(out, null, 1));
console.log('\nwrote', path.join(DIR, 'compare-summary.json'));

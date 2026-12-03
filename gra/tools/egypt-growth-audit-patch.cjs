'use strict';
/**
 * egypt-growth-audit-patch.cjs -- R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1 (runda 1).
 * Buduje KOPIE gra/ poza repo z dwoma haczykami pomiarowymi (repo gra/src NIE jest zmieniane):
 *  (a) startNewGame: civId/civName/seed czytane z window.__growthCiv / __growthCivName / __growthSeed
 *      (domyslnie stare wartosci: rzymianie / Rzymianie / 778899);
 *  (c) ustawienia maksymalne: koszt jednostek Wysoki, barbarzyncy Trudny, kultura+religia Trudny (gracz i AI), civTypesCount 14;
 *  (b) window.__growthAudit = { dump(), setOwnerRation(oid, lvl) } -- odczyt miast i ustawienie racji wlasciciela
 *      ta sama sciezka co onOwnerDefaultPoziomRacjiChange (ownerDefaultPoziomRacji + broadcastPoziomRacjiToOwnerCities).
 * Uzycie: node gra/tools/egypt-growth-audit-patch.cjs <katalog-zrodel-gra> <katalog-kopii-poza-repo>
 */
const fs = require('fs');
const path = require('path');
const SRC = process.argv[2];
const DST = process.argv[3];
if (!SRC || !DST) { console.error('usage: patch <gra-src-dir> <dst-dir>'); process.exit(2); }
const copyTree = (from, to) => {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '_backup' || e.name.startsWith('.')) continue;
    const s = path.join(from, e.name);
    const d = path.join(to, e.name);
    if (e.isDirectory()) copyTree(s, d); else fs.copyFileSync(s, d);
  }
};
copyTree(SRC, DST);
const file = path.join(DST, 'src', 'main.ts');
let t = fs.readFileSync(file, 'utf8');
const once = (needle, repl, after) => {
  const from = after ? t.indexOf(after) : 0;
  if (from < 0) throw new Error('anchor missing: ' + after);
  const i = t.indexOf(needle, from);
  if (i < 0) throw new Error('needle missing: ' + needle);
  t = t.slice(0, i) + repl + t.slice(i + needle.length);
};
once("civId: 'rzymianie',", "civId: ((window as any).__growthCiv ?? 'rzymianie'),", 'startNewGame: (');
once("civName: 'Rzymianie',", "civName: ((window as any).__growthCivName ?? 'Rzymianie'),", 'startNewGame: (');
once('seed: 778899,', 'seed: ((window as any).__growthSeed ?? 778899),', 'startNewGame: (');
// Ustawienia MAKSYMALNE (R-WEB-EGYPT-...-Q1 obrona r1, zarzut 3): hak startNewGame (cityStateStart) mial na sztywno
// koszt jednostek 'niski', barbarzyncow 'normalny', kulture 'domyslna', civTypesCount 3. Tu w KOPII podnosimy je do maksimum:
// koszt jednostek Wysoki, barbarzyncy Trudny, kultura i religia Trudny (gracz i AI), civTypesCount 14.
once("kosztJednostekPace: 'niski',", "kosztJednostekPace: 'wysoki',", 'startNewGame: (');
once("barbariansLevel: 'normalny',", "barbariansLevel: 'trudny',", 'startNewGame: (');
once('cityLimitBase: 10,', "cityLimitBase: 10, kulturaReligiaLevel: 'trudny', kulturaReligiaLevelAI: 'trudny',", 'startNewGame: (');
once('civTypesCount: 3,', 'civTypesCount: 14,', 'startNewGame: (');
const hook = `    (window as any).__growthAudit = {
      dump: () => ({ turn, menuCivId: _menuCivId, cities: cities.map((c: any) => { const g = cityGrowthLive(c, map); const o: any = {};
        for (const k of Object.keys(c)) { const v = c[k]; if (v === null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') o[k] = v;
          else if (Array.isArray(v) && v.every((x: any) => typeof x === 'string')) o[k] = v; }
        o.wzrostProcent = g ? g.procentNaTure : null; o.nakarmione = g ? g.nakarmione : null;
        o.poziomRacjiOverride = c.poziomRacjiOverride === true;
        // Klasyfikacja miasta-panstwa (zrodlo prawdy silnika, a nie stale ID wlascicieli): isCityStateOwner + typ cywilizacji.
        o.csOwner = isCityStateOwner(c.ownerId) === true; o.civTypeId = aiOwnerCivMap.get(c.ownerId) ?? null; return o; }) }),
      setOwnerRation: (oid: number, lvl: number) => { const k = clampPoziomRacji(lvl); ownerDefaultPoziomRacji.set(oid, k); broadcastPoziomRacjiToOwnerCities(cities, oid, k); markCityStateDirty(); },
    };
`;
once('    (window as any).__eraTestDebug = {', hook + '    (window as any).__eraTestDebug = {');
fs.writeFileSync(file, t);
console.log('patched', file);

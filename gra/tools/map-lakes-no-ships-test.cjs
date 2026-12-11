'use strict';
/**
 * map-lakes-no-ships-test.cjs — R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1 (decyzja właściciela Q131=C).
 * Run z gra/:  node tools/map-lakes-no-ships-test.cjs
 * Mutacje:     LAKES_NO_SHIPS_SRC_DIR=<kopia gra/src> node tools/map-lakes-no-ships-test.cjs
 *
 * Jezioro (woda zamknięta w lądzie) daje słodką wodę, ale NIE jest morzem:
 *  (A) isOpenSeaHex: jezioro = NIE, ocean przy krawędzi = TAK, ląd = NIE.
 *  (B) isCoastalCity (gate portu i punkt startu rajdów): miasto przy jeziorze = NIE; przy morzu = TAK.
 *  (C) kontrola: miasto przy jeziorze ma nadal dostęp do wody słodkiej (hasFreshwaterAccess).
 *  (D) nie-rzeka: hasRiverWaterAccess dla miasta przy jeziorze = NIE (port nie może przyjść z jeziora).
 *  (E) spawnSeaCamps (obozy Ludów Morza na wodzie): żaden obóz nie leży na jeziorze, a na morzu powstają.
 *  (F) bramka portu cityPortWaterAccess (= używana przez main.ts): jezioro NIE, morze TAK, rzeka TAK (zachowanie, nie tekst).
 *  (G) kwalifikator budowy (buildImprovementQualifier): łodzie rybackie na jeziorze = NIE, na morzu = TAK (kontrola).
 *  (H) galleryTerrainEligible (podpowiedź heksu): łodzie na jeziorze = NIE; na morzu = TAK.
 *  (I) komputer nie buduje portu na jeziorze: cityPortWaterAccess = NIE dla jeziora (kontrola: morze TAK).
 *  (O) statek (galera): nie zaokrętowuje się, ścieżka ruchu domyślnej nie wchodzi na jezioro.
 *  (J) zaokrętowanie: jednostka lądowa nie wchodzi na jezioro (moveCostFnFor z jeziorem = Infinity); morze otwarte = kontrola.
 *  (K) zaokrętowana jednostka stojąca na jeziorze nie jest „na wodzie” (applyEmbarkStateAfterMove); na morzu = kontrola.
 *  (L) powrót rajdów: nearestFreeWaterHex nie wybiera jeziora; przy morzu zwraca heks morski (kontrola).
 *  (M) openSeaEmbarkMoveCost (szlak rajdów/wojny AI): jezioro = Infinity; morze = koszt wodny (kontrola).
 *  (N) szlak handlowy morski: dwa miasta nad jeziorem NIE są połączone morzem; dwa miasta nad oceanem — połączone (kontrola).
 *  (P) bramka budowy/zakupu jednostki Naval (navalUnitWaterGateOk, używana przez main.ts): miasto nad jeziorem = ZABLOKOWANA;
 *      miasto nad morzem = dozwolona (kontrola); jednostka nie-Naval nad jeziorem = dozwolona (kontrola).
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const GRA_ROOT = path.resolve(__dirname, '..');
const SRC = process.env.LAKES_NO_SHIPS_SRC_DIR || path.resolve(GRA_ROOT, 'src');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'lakes-no-ships-'));
const entry = path.join(temp, 'entry.ts');
const bundle = path.join(temp, 'bundle.cjs');
fs.writeFileSync(entry, [
  `export { isCoastalCity, cityPortWaterAccess, navalUnitWaterGateOk, spawnSeaCamps, FALLBACK_BARB_PARAMS, FALLBACK_SEA_BARB_PARAMS } from ${JSON.stringify(SRC + '/game/barbarians')};`,
  `export { terrainMoveCost } from ${JSON.stringify(SRC + '/units/setup')};`,
  `export { isOpenSeaHex, isLakeHex, hasFreshwaterAccess, hasRiverWaterAccess, invalidateFreshwaterCache } from ${JSON.stringify(SRC + '/map/freshwater')};`,
  `export { buildImprovementQualifier, galleryTerrainEligible } from ${JSON.stringify(SRC + '/map/improvement-build')};`,
  `import * as EMB from ${JSON.stringify(SRC + '/game/embarkation')};`,
  `import * as TR from ${JSON.stringify(SRC + '/game/trade-routes')};`,
  `export { EMB, TR };`,
].join('\n') + '\n');
esbuild.buildSync({
  entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  outfile: bundle, loader: { '.ts': 'ts', '.json': 'json' },
  absWorkingDir: GRA_ROOT, logLevel: 'error', nodePaths: [path.resolve(GRA_ROOT, 'node_modules')],
});
const M = require(bundle);

let passed = 0, failed = 0;
function ok(cond, msg) {
  if (cond) { passed++; console.log('  [OK] ' + msg); } else { failed++; console.error('  [FAIL] ' + msg); }
}
const K = (q, r) => `${q},${r}`;

// Mapa: promień 7, cały ląd (Rownina), jezioro w środku (PlytkieMorze, zamknięte lądem),
// kolumna oceanu q=6 dotykająca krawędzi siatki (morze otwarte).
const RADIUS = 7;
const LAKE = [[0, 0], [1, 0], [0, 1]];
const lakeSet = new Set(LAKE.map(([q, r]) => K(q, r)));
function makeMap({ withOcean }) {
  const hexes = {};
  for (let q = -RADIUS; q <= RADIUS; q++) {
    for (let r = -RADIUS; r <= RADIUS; r++) {
      if (Math.abs(q + r) > RADIUS) continue;
      let t = 'rownina';
      if (lakeSet.has(K(q, r))) t = 'plytkie_morze';
      if (withOcean && q === 6) t = 'plytkie_morze';
      hexes[K(q, r)] = { coords: { q, r }, terenBazowy: t, wlasciciel: null, nakladka: 'Brak', rzeka: { obecna: false } };
    }
  }
  return { hexes, riverPaths: [] };
}
const lakeCity = { q: -1, r: 0, id: 'lake' };   // sąsiad (0,0) = jezioro, brak morza
const seaCity = { q: 5, r: 0, id: 'sea' };      // sąsiad (6,0) = morze otwarte
const inlandCity = { q: -3, r: 3, id: 'inland' };

const map = makeMap({ withOcean: true });

console.log('(A) rozróżnienie jezioro / morze otwarte');
ok(M.isLakeHex(map, 0, 0) === true, 'środek jeziora jest jeziorem');
ok(M.isOpenSeaHex(map, 0, 0) === false, 'jezioro NIE jest morzem otwartym');
ok(M.isOpenSeaHex(map, 6, 0) === true, 'ocean przy krawędzi JEST morzem otwartym');
ok(M.isOpenSeaHex(map, 5, 0) === false, 'ląd NIE jest morzem otwartym');

console.log('(B) nadmorskość miasta (gate portu / punkt rajdu)');
ok(M.isCoastalCity(map, lakeCity) === false, 'miasto nad jeziorem NIE jest nadmorskie');
ok(M.isCoastalCity(map, seaCity) === true, 'miasto nad morzem JEST nadmorskie (kontrola pozytywna)');

console.log('(C) słodka woda z jeziora zostaje');
ok(M.hasFreshwaterAccess(lakeCity, map) === true, 'miasto nad jeziorem ma dostęp do wody słodkiej');

console.log('(D) port nie przychodzi z jeziora (tylko rzeka lub morze)');
ok(M.hasRiverWaterAccess(map, lakeCity.q, lakeCity.r) === false, 'bez rzeki: hasRiverWaterAccess = NIE dla miasta nad jeziorem');

console.log('(E) obozy Ludów Morza nie powstają na jeziorze');
let campsOnLake = 0, campsOnSea = 0, totalCamps = 0;
for (let seed = 1; seed <= 25; seed++) {
  const camps = M.spawnSeaCamps(map, [], [], M.FALLBACK_BARB_PARAMS, M.FALLBACK_SEA_BARB_PARAMS, seed);
  for (const c of camps) {
    totalCamps++;
    if (lakeSet.has(K(c.q, c.r))) campsOnLake++;
    if (M.isOpenSeaHex(map, c.q, c.r)) campsOnSea++;
  }
}
ok(campsOnLake === 0, `żaden obóz morski nie leży na jeziorze (ziarna 1–25, obozów ${totalCamps})`);
ok(totalCamps > 0 && campsOnSea === totalCamps, 'obozy morskie powstają wyłącznie na morzu otwartym (kontrola pozytywna)');

console.log('(F) bramka portu (cityPortWaterAccess, używana przez main.ts): zachowanie');
{
  ok(M.cityPortWaterAccess(map, lakeCity) === false, 'miasto nad jeziorem: bramka portu = NIE');
  ok(M.cityPortWaterAccess(map, seaCity) === true, 'miasto nad morzem: bramka portu = TAK (kontrola)');
  const riverMap = makeMap({ withOcean: true }); // ocean potrzebny: bez niego largest-component uznaje jezioro za morze
  riverMap.hexes[K(inlandCity.q, inlandCity.r)].rzeka = { obecna: true };
  ok(M.cityPortWaterAccess(riverMap, inlandCity) === true, 'miasto przy rzece w głębi lądu (bez morza przy mieście): bramka portu = TAK (kontrola)');
  ok(M.cityPortWaterAccess(riverMap, lakeCity) === false, 'miasto nad jeziorem na mapie z rzeką gdzie indziej: bramka = NIE');
}

console.log('(G) kwalifikator budowy: łodzie rybackie tylko na morzu otwartym');
{
  const state = {
    map, cityNodes: [{ q: -1, r: 0, pop: 10, level: 1 }], territoryNodes: [],
    playerOwnerIdNum: 0, playerEra: 1, researchedTechs: new Set(), placedImprovements: new Map(),
    ownUnitHexKeys: new Set(), clearingHexKeys: new Set(), pendingUndoKeys: new Set(),
  };
  const qual = M.buildImprovementQualifier(state);
  ok(qual('lodzie_rybackie', 0, 0) === false, 'łodzie rybackie NIE na jeziorze (0,0)');
  ok(qual('lodzie_rybackie', 6, 0) === true, 'łodzie rybackie NA morzu otwartym (6,0) — kontrola pozytywna');
}

console.log('(H) podpowiedź heksu (galleryTerrainEligible z openSea)');
ok(M.galleryTerrainEligible('lodzie_rybackie', 'plytkie_morze', false) === false, 'jezioro (openSea=false): łodzie NIE podpowiadane');
ok(M.galleryTerrainEligible('lodzie_rybackie', 'plytkie_morze', true) === true, 'morze otwarte (openSea=true): łodzie podpowiadane');

console.log('(I) bramka portu dla miasta nad jeziorem');
ok(M.cityPortWaterAccess(map, lakeCity) === false, 'port na jeziorze: bramka = NIE');
ok(M.cityPortWaterAccess(map, seaCity) === true, 'port nad morzem: bramka = TAK (kontrola)');

const hexAt = (q, r) => map.hexes[K(q, r)];
const landUnit = { category: 'miecznik', typeId: 'miecznik' };

console.log('(J) zaokrętowanie: jezioro nieprzejezdne dla jednostek lądowych');
{
  const costFn = M.EMB.moveCostFnFor(landUnit, true, [], lakeSet);
  ok(typeof costFn === 'function', 'moveCostFnFor(lądowa, Żegluga, jezioro) zwraca funkcję kosztu');
  ok(costFn && costFn(hexAt(0, 0)) === Infinity, 'wejście na heks jeziora = Infinity (zakaz żeglugi po jeziorze)');
  ok(costFn && Number.isFinite(costFn(hexAt(6, 0))), 'wejście na morze otwarte = skończony koszt (kontrola pozytywna)');
  ok(costFn && Number.isFinite(costFn(hexAt(4, 0))), 'ląd = skończony koszt (kontrola)');
}

console.log('(K) zaokrętowanie a jezioro: stan po ruchu');
{
  const onLake = { category: 'miecznik', q: 0, r: 0, id: 'u-lake' };
  const onSea = { category: 'miecznik', q: 6, r: 0, id: 'u-sea' };
  M.EMB.applyEmbarkStateAfterMove([onLake, onSea], map);
  ok(onLake.embarked !== true, 'jednostka na jeziorze NIE jest zaokrętowana');
  ok(onSea.embarked === true, 'jednostka na morzu otwartym JEST zaokrętowana (kontrola pozytywna)');
}

console.log('(L) powrót rajdów: wolna woda z jeziora nie jest celem');
{
  const fromLakeShore = M.EMB.nearestFreeWaterHex(map, -1, 0, new Set());
  ok(fromLakeShore === null, 'przy jeziorze (tylko jezioro w zasięgu 2) nearestFreeWaterHex = null');
  const fromSea = M.EMB.nearestFreeWaterHex(map, 5, 0, new Set());
  ok(fromSea !== null && M.isOpenSeaHex(map, fromSea.q, fromSea.r), 'przy morzu otwartym zwraca heks morza otwartego (kontrola)');
}

console.log('(M) szlak wodny rajdów/wojny AI: openSeaEmbarkMoveCost');
{
  if (typeof M.EMB.openSeaEmbarkMoveCost !== 'function') {
    ok(false, 'openSeaEmbarkMoveCost istnieje w embarkation.ts');
  } else {
    const cost = M.EMB.openSeaEmbarkMoveCost(map);
    ok(cost(hexAt(0, 0)) === Infinity, 'jezioro: koszt szlaku morskiego = Infinity');
    ok(Number.isFinite(cost(hexAt(6, 0))), 'morze otwarte: koszt szlaku skończony (kontrola)');
  }
}

console.log('(N) szlak handlowy morski: jezioro nie łączy miast');
{
  const builtByCity = new Map([['lakeA', ['port']], ['lakeB', ['port']], ['seaA', ['port']], ['seaB', ['port']]]);
  const lakeA = { id: 'lakeA', ownerId: 0, q: -1, r: 0 };
  const lakeB = { id: 'lakeB', ownerId: 0, q: 1, r: -1 };
  const seaA = { id: 'seaA', ownerId: 0, q: 5, r: 0 };
  const seaB = { id: 'seaB', ownerId: 0, q: 5, r: 1 };
  if (typeof M.TR.findCityConnection !== 'function') {
    ok(false, 'findCityConnection istnieje w trade-routes.ts');
  } else {
    const lakeLink = M.TR.findCityConnection(lakeA, lakeB, map, 'morze', M.TR.DEFAULT_TRADE_ROUTE_PARAMS, builtByCity, undefined, undefined, false);
    ok(lakeLink.connected === false, 'dwa miasta nad jeziorem: szlak morski NIE istnieje');
    const seaLink = M.TR.findCityConnection(seaA, seaB, map, 'morze', M.TR.DEFAULT_TRADE_ROUTE_PARAMS, builtByCity, undefined, undefined, false);
    ok(seaLink.connected === true, 'dwa miasta nad oceanem: szlak morski istnieje (kontrola pozytywna)');
  }
}

console.log('(O) statek (galera): nie zaokrętowuje się i ścieżka ruchu domyślnej nie wchodzi na jezioro');
{
  const galera = { category: 'galera', typeId: 'galera' };
  ok(M.EMB.canUnitEmbark(galera, true) === false, 'galera nie może się zaokrętować (także przy Żegludze)');
  ok(M.EMB.moveCostFnFor(galera, true, [], lakeSet) === undefined, 'galera: brak kosztu zaokrętowania (ścieżka domyślna)');
  ok(M.terrainMoveCost(hexAt(0, 0)) === Infinity, 'ścieżka domyślna: heks jeziora = Infinity (nie jest przejezdny)');
  ok(M.terrainMoveCost(hexAt(6, 0)) === Infinity, 'ścieżka domyślna: woda (morze) też Infinity — jezioro nie daje szlaku ponad to (kontrola)');
}

console.log('(P) bramka budowy jednostki Naval w mieście (navalUnitWaterGateOk = ścieżka main.ts 5091/5254)');
{
  ok(M.navalUnitWaterGateOk(map, lakeCity, 'Naval') === false, 'Naval w mieście nad jeziorem: bramka ZABLOKOWANA');
  ok(M.navalUnitWaterGateOk(map, seaCity, 'Naval') === true, 'Naval w mieście nad morzem: bramka OTWARTA (kontrola pozytywna)');
  ok(M.navalUnitWaterGateOk(map, lakeCity, 'Infantry') === true, 'typ nie-Naval nad jeziorem: bramka bez zmian (kontrola)');
  ok(M.navalUnitWaterGateOk(map, lakeCity, undefined) === true, 'brak typu (undefined): bramka bez zmian (kontrola)');
}

console.log(`\nWYNIK: ${passed} pass / ${failed} fail`);
process.exit(failed === 0 ? 0 : 1);

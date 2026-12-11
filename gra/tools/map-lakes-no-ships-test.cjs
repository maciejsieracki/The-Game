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
 *  (F) main.ts: bramka portu cityHasCoastOrRiverAccess używa hasRiverWaterAccess, nie cityHasWaterAccess (pin tekstowy).
 *  (G) kwalifikator budowy (buildImprovementQualifier): łodzie rybackie na jeziorze = NIE, na morzu = TAK (kontrola).
 *  (H) galleryTerrainEligible (podpowiedź heksu): łodzie na jeziorze = NIE; na morzu = TAK.
 *  (I) komputer nie buduje portu na jeziorze: złożenie bramki portu (isCoastalCity || hasRiverWaterAccess) = NIE dla jeziora.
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
  `export { isCoastalCity, spawnSeaCamps, FALLBACK_BARB_PARAMS, FALLBACK_SEA_BARB_PARAMS } from ${JSON.stringify(SRC + '/game/barbarians')};`,
  `export { isOpenSeaHex, isLakeHex, hasFreshwaterAccess, hasRiverWaterAccess, invalidateFreshwaterCache } from ${JSON.stringify(SRC + '/map/freshwater')};`,
  `export { buildImprovementQualifier, galleryTerrainEligible } from ${JSON.stringify(SRC + '/map/improvement-build')};`,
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

console.log('(F) bramka portu w main.ts');
const mainSrc = fs.readFileSync(path.join(SRC, 'main.ts'), 'utf8');
const m = mainSrc.match(/function cityHasCoastOrRiverAccess\([^)]*\)[^{]*\{([\s\S]*?)\n\s{4}\}/);
ok(!!m, 'znaleziono cityHasCoastOrRiverAccess w main.ts');
ok(!!m && /hasRiverWaterAccess\(/.test(m[1]) && !/cityHasWaterAccess\(/.test(m[1]), 'bramka portu używa rzeki (bez jezior), nie cityHasWaterAccess');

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

console.log('(I) bramka portu (isCoastalCity || hasRiverWaterAccess) dla miasta nad jeziorem');
ok((M.isCoastalCity(map, lakeCity) || M.hasRiverWaterAccess(map, lakeCity.q, lakeCity.r)) === false, 'port na jeziorze: bramka = NIE');
ok((M.isCoastalCity(map, seaCity) || M.hasRiverWaterAccess(map, seaCity.q, seaCity.r)) === true, 'port nad morzem: bramka = TAK (kontrola)');

console.log(`\nWYNIK: ${passed} pass / ${failed} fail`);
process.exit(failed === 0 ? 0 : 1);

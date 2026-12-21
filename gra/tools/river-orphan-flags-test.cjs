/**
 * R-WEB-INTEG-RIVERS-LEVEL-RIVFIX1-Q1 (r3): SZYBKI test jednostkowy clearUnreachedRiverFlags (gen-helpers.ts).
 *
 * Syntetyczna mapa 8x6: wiersz r=0 to Morze, reszta Laka. Funkcja ma zdjąć znacznik rzeki (rzeka.obecna=false,
 * krawedzie=[]) z heksów, które NIE leżą na żadnej trasie i NIE są osiągalne od ujścia po krawędziach rzeki,
 * a pozostałych nie ruszać:
 *   (a) sierota: pojedynczy heks i para heksów wskazujących na siebie krawędziami (bez trasy, bez ujścia) -> czyszczone,
 *   (b) heks na trasie głównej kończącej się przy morzu -> bez zmian,
 *   (c) „wąs” krawędziowy: heks poza trasą, do którego prowadzi krawędź z heksa trasy -> bez zmian (osiągalny).
 * Dodatkowo: heks bez znacznika rzeki nie zostaje „ożywiony”.
 * Test NIE generuje map (czas < 2 s). Stary wolny przegląd 18+ konfiguracji map: `--sweep` (domyślnie WYŁĄCZONY, poza bramkami;
 * 10 generowań 168x120, ok. 12 min).
 *
 * Uruchomienie: node tools/river-orphan-flags-test.cjs [--sweep]   (wynik: „WYNIK: N pass / M fail”, exit 0 = OK)
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

const SWEEP = process.argv.includes('--sweep');
const GRA = path.resolve(__dirname, '..');
const BUNDLE = path.join(__dirname, `.river-orphan-flags-bundle-${process.pid}.cjs`);
const ENTRY = path.join(__dirname, `.river-orphan-flags-entry-${process.pid}.ts`);

const CASES = [
  { typ: 'kontynenty', seed: 42, tier: 'medium' },
  { typ: 'kontynenty', seed: 42, tier: 'high' },
  { typ: 'kontynenty', seed: 7, tier: 'medium' },
  { typ: 'kontynenty', seed: 7, tier: 'high' },
  { typ: 'pangea', seed: 42, tier: 'medium' },
  { typ: 'pangea', seed: 42, tier: 'high' },
  { typ: 'pangea', seed: 7, tier: 'medium' },
  { typ: 'pangea', seed: 7, tier: 'high' },
  { typ: 'wyspy', seed: 123, tier: 'medium' },
  { typ: 'wyspy', seed: 123, tier: 'high' },
];
const W = 168;
const H = 120;

let pass = 0;
let fail = 0;
function check(ok, label, detail) {
  if (ok) { pass++; console.log(`PASS ${label}${detail ? ` (${detail})` : ''}`); }
  else { fail++; console.log(`FAIL ${label}${detail ? ` (${detail})` : ''}`); }
}

function buildBundle() {
  fs.writeFileSync(ENTRY, "export { generateMap } from '../src/map/generator';\n"
    + "export { TerenBazowy } from '../src/types/hex';\n"
    + "export { buildOceanReachableRiverHexKeys, clearUnreachedRiverFlags } from '../src/map/gen-helpers';\n", 'utf8');
  esbuild.buildSync({
    entryPoints: [ENTRY], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
    loader: { '.ts': 'ts', '.json': 'json' }, outfile: BUNDLE, absWorkingDir: GRA, logLevel: 'silent',
  });
}

/**
 * Zwraca liczbę sierot po generowaniu: heks z flagą rzeki (rzeka.obecna), który NIE leży na żadnej trasie
 * i NIE jest osiągalny od ujść (zasięg = buildOceanReachableRiverHexKeys z generatora, ten sam, którym
 * clearUnreachedRiverFlags decyduje o zdjęciu flagi). Test sprawdza stan po generowaniu, nie logikę clear.
 */
function countOrphans(map, M) {
  const hexes = map.hexes;
  const keyOf = (q, r) => `${q},${r}`;
  const paths = map.riverPaths ?? [];
  const kinds = map.riverPathKinds ?? [];
  const onPath = new Set();
  for (const p of paths) for (const c of p ?? []) onPath.add(keyOf(c.q, c.r));
  const reached = M.buildOceanReachableRiverHexKeys(hexes, paths, kinds, W, H);
  let orphans = 0;
  for (const k in hexes) {
    if (hexes[k]?.rzeka?.obecna && !onPath.has(k) && !reached.has(k)) orphans++;
  }
  return orphans;
}


function makeFixture(M) {
  const W = 8, H = 6;
  const hexes = {};
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) {
    hexes[`${q},${r}`] = {
      coords: { q, r },
      terenBazowy: r === 0 ? M.TerenBazowy.Morze : M.TerenBazowy.Laka,
      rzeka: { obecna: false, krawedzie: [] },
    };
  }
  const river = (q, r, edges) => { hexes[`${q},${r}`].rzeka = { obecna: true, krawedzie: edges.slice() }; };
  // trasa główna (3,3)->(3,2)->(3,1); ostatni heks sąsiaduje z morzem (3,0) kierunkiem [0,-1]
  const path = [{ q: 3, r: 3 }, { q: 3, r: 2 }, { q: 3, r: 1 }];
  river(3, 3, []); river(3, 2, []); river(3, 1, [0]); // krawędź 0 = [+1,0] -> (4,1)
  river(4, 1, []);                                     // (c) wąs osiągalny z heksa trasy
  river(6, 4, []);                                     // (a) sierota pojedyncza
  river(1, 4, [0]); river(2, 4, [3]);                  // (a) para sierot wskazujących na siebie
  return { W, H, hexes, paths: [path], kinds: ['main'] };
}

function unitTest() {
  buildBundle();
  const M = require(BUNDLE);
  const f = makeFixture(M);
  const st = (k) => f.hexes[k].rzeka;
  const reached = M.buildOceanReachableRiverHexKeys(f.hexes, f.paths, f.kinds, f.W, f.H);
  check(reached.has('3,1') && reached.has('4,1') && !reached.has('6,4') && !reached.has('1,4') && !reached.has('2,4'),
    'fixture: zasięg od ujścia = trasa + wąs; sieroty poza zasięgiem');
  M.clearUnreachedRiverFlags(f.hexes, f.paths, f.kinds, f.W, f.H);
  check(!st('6,4').obecna && st('6,4').krawedzie.length === 0, '(a) pojedyncza sierota zdjęta (obecna=false, krawedzie=[])');
  check(!st('1,4').obecna && st('1,4').krawedzie.length === 0, '(a) sierota 1,4 z krawędzią zdjęta');
  check(!st('2,4').obecna && st('2,4').krawedzie.length === 0, '(a) sierota 2,4 z krawędzią zdjęta');
  for (const k of ['3,3', '3,2']) check(st(k).obecna === true && st(k).krawedzie.length === 0, `(b) heks trasy ${k} bez zmian`);
  check(st('3,1').obecna === true && st('3,1').krawedzie.join() === '0', '(b) ostatni heks trasy 3,1 bez zmian (krawędzie [0])');
  check(st('4,1').obecna === true, '(c) wąs 4,1 osiągalny z trasy zostaje');
  check(f.hexes['0,0'].rzeka.obecna === false && f.hexes['5,5'].rzeka.obecna === false, 'heksy bez rzeki pozostają bez rzeki');
}

function sweepTest() {
  buildBundle();
  const M = require(BUNDLE);
let totalOrphans = 0;
for (const c of CASES) {
  const map = M.generateMap(W, H, c.seed, c.typ, {
    mapSizeMenuLabel: 'Standardowy', landFraction: 0.3,
    worldDensity: { rivers: c.tier, forest: 'medium', desert: 'medium', relief: 'medium' },
  });
  const orphans = countOrphans(map, M);
  totalOrphans += orphans;
  check(orphans === 0, `${c.typ} ${W}x${H} ziarno ${c.seed} rzeki ${c.tier}: zero sierot rzeki`, `sieroty=${orphans}`);
}
check(totalOrphans === 0, 'łącznie zero sierot na wszystkich mapach', `sum=${totalOrphans}`);

}

if (SWEEP) sweepTest(); else unitTest();
for (const f of [BUNDLE, ENTRY]) { try { fs.unlinkSync(f); } catch (_) { /* brak pliku = OK */ } }
console.log(`WYNIK: ${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);

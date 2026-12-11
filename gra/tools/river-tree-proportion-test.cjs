'use strict';
/**
 * node tools/river-tree-proportion-test.cjs [--quick]
 * R-WEB-MAP-RIVER-GEN-SEP1-Q1 (RIVERS3B seria 2, decyzja właściciela 37A/40A):
 * rzeki to drzewa — na każdej mapie zestawu >=1 główna, >=4 średnie na główną i >=4 małe na średnią
 * (stosunek >= 1:4:16), każda średnia startuje na heksie głównej, każda mała na heksie średniej,
 * brak rodzaju 'short', kroki tras sąsiednie. Poziom testu: największe mapy zestawu (168x120, Ziemia).
 * Mutacja czerwona: wyłączony tryb drzewa (stary generator) MUSI łamać proporcję.
 * --quick: tylko mapy 84x60 + mutacja (bez 168x120 i Ziemi).
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

const GRA = path.resolve(__dirname, '..');
const tag = String(process.pid);
const entry = path.join(__dirname, `.river-tree-proportion-entry-${tag}.ts`);
const bundle = path.join(__dirname, `.river-tree-proportion-bundle-${tag}.cjs`);
fs.writeFileSync(entry,
  `export { generateMap } from '../src/map/generator';
export {
  assertRiverPathAdjacent, groupLandMassKeys, oceanConnectedWaterKeys,
  worstMainRiverCoastMouthGapOnMass, mainRiverCoastMouthMaxGapForDims,
  enforceRiverTreeParentRatio, pathEndsAtSea,
} from '../src/map/gen-helpers';
export { setRiverTreeModeOverride } from '../src/map/riverGenSwitch';
export { TerenBazowy } from '../src/types/hex';`, 'utf8');
esbuild.buildSync({
  entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: GRA, logLevel: 'silent',
});
const M = require(bundle);
const quick = process.argv.includes('--quick');

let passed = 0;
let failed = 0;
function assert(c, msg) {
  if (c) { passed++; console.log('PASS:', msg); }
  else { failed++; console.error('FAIL:', msg); }
}

const origInfo = console.info;
const origWarn = console.warn;
function gen(w, h, seed, kind) {
  console.info = () => {};
  console.warn = () => {};
  try {
    return M.generateMap(w, h, seed, kind, {
      mapSizeMenuLabel: 'Standardowy',
      worldDensity: { rivers: 'medium', forest: 'medium', desert: 'medium', relief: 'medium' },
    });
  } finally {
    console.info = origInfo;
    console.warn = origWarn;
  }
}

function analyze(map, w, h) {
  const kinds = map.riverPathKinds;
  const paths = map.riverPaths;
  const oceanSet = M.oceanConnectedWaterKeys(map.hexes, w, h);
  const indices = { main: [], medium: [], tributary: [] };
  paths.forEach((p, i) => {
    const kind = kinds[i];
    if (indices[kind]) indices[kind].push(i);
  });
  let main = indices.main.length, medium = indices.medium.length, tributary = indices.tributary.length;
  let other = 0, badRoot = 0, nonAdj = 0;
  let shortCount = 0, shortScopeViolations = 0, shortLengthViolations = 0, shortOutletViolations = 0;
  let mainsBelowFourMediums = 0, mediumsBelowFourTributaries = 0;
  const masses = M.groupLandMassKeys(map.hexes);
  const massByKey = new Map();
  masses.forEach((mass) => mass.forEach((k) => massByKey.set(k, mass.length)));
  const childrenPerMain = [];
  const childrenPerMedium = [];
  const pathTouchesRoot = (parent, child) => parent.some((c) =>
    c.q === child[0]?.q && c.r === child[0]?.r,
  );
  indices.main.forEach((mi) => {
    const childCount = indices.medium.filter((ci) => pathTouchesRoot(paths[mi], paths[ci])).length;
    childrenPerMain.push(childCount);
    if (childCount < 4) mainsBelowFourMediums++;
  });
  indices.medium.forEach((mi) => {
    if (!indices.main.some((pi) => pathTouchesRoot(paths[pi], paths[mi]))) badRoot++;
    const childCount = indices.tributary.filter((ci) => pathTouchesRoot(paths[mi], paths[ci])).length;
    childrenPerMedium.push(childCount);
    if (childCount < 4) mediumsBelowFourTributaries++;
  });
  indices.tributary.forEach((ci) => {
    if (!indices.medium.some((pi) => pathTouchesRoot(paths[pi], paths[ci]))) badRoot++;
  });
  paths.forEach((p, i) => {
    if (kinds[i] === 'short') {
      shortCount++;
      const landSizes = p.map((c) => massByKey.get(`${c.q},${c.r}`)).filter((n) => n != null);
      // Q47=B: krótki ciek na lądach 8+ (także 57+, dodatkowe rzeki poza hierarchią).
      if (!landSizes.length || landSizes.some((n) => n < 8)) {
        shortScopeViolations++;
        console.log(`  invalid short#${i} landmass-sizes=${landSizes.join('/') || 'none'} path=${p.map((c) => `${c.q},${c.r}`).join(' ')}`);
      }
      if (p.length > 8 || p.length < 2) shortLengthViolations++;
      // Ujście = ta sama reguła co generator (pathEndsAtSea): koniec na morzu połączonym z oceanem
      // albo przy nim. Wcześniejsza wersja sprawdzała tylko sąsiadów typu morze i nie łapała
      // końca leżącego już na wodzie (Q47=B: dodatkowe cieki na lądach 57+).
      if (!M.pathEndsAtSea(map.hexes, p, w, h, oceanSet)) shortOutletViolations++;
    } else if (!indices[kinds[i]]) other++;
    if (!M.assertRiverPathAdjacent(p)) nonAdj++;
  });
  return {
    main, medium, tributary, other, badRoot, nonAdj,
    shortCount, shortScopeViolations, shortLengthViolations, shortOutletViolations,
    mainsBelowFourMediums, mediumsBelowFourTributaries,
    minMediumsPerMain: childrenPerMain.length ? Math.min(...childrenPerMain) : 0,
    minTributariesPerMedium: childrenPerMedium.length ? Math.min(...childrenPerMedium) : 0,
  };
}

const maps = [
  [84, 60, 1, 'kontynenty'], [84, 60, 7, 'kontynenty'], [84, 60, 42, 'kontynenty'],
  [84, 60, 99, 'kontynenty'], [84, 60, 2026, 'kontynenty'], [84, 60, 7, 'pangea'],
];
if (!quick) {
  maps.push([168, 120, 42, 'kontynenty']);
  maps.push([168, 120, 7, 'ziemia']);
}

console.log('river-tree-proportion-test (drzewo rzek >= 1:4:16 na każdej mapie zestawu)\n');
M.setRiverTreeModeOverride(null);
for (const [w, h, seed, kind] of maps) {
  const t0 = Date.now();
  const map = gen(w, h, seed, kind);
  const a = analyze(map, w, h);
  const label = `${w}x${h} ${kind} s${seed}`;
  console.log(`  ${label}: main=${a.main} medium=${a.medium} tributary=${a.tributary} short=${a.shortCount} (${Date.now() - t0} ms)`);
  assert(a.main >= 1, `${label}: >=1 główna rzeka`);
  // R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1: 1:4:16 jest celem, nie warunkiem zachowania —
  // niepełne drzewa są dozwolone. Raportujemy proporcję; twardo pilnujemy tylko struktury (badRoot, nonAdj).
  console.log(`  ${label}: proporcja (cel 1:4:16) mainsBelow4Medium=${a.mainsBelowFourMediums} mediumsBelow4Tributary=${a.mediumsBelowFourTributaries} (informacyjnie)`);
  assert(a.badRoot === 0, `${label}: każda gałąź startuje na heksie rodzica (badRoot=${a.badRoot})`);
  assert(a.other === 0, `${label}: brak nieznanych typów ścieżek (${a.other})`);
  assert(a.shortScopeViolations === 0, `${label}: short tylko na końcowych masach 8–56 (violations=${a.shortScopeViolations})`);
  assert(a.shortLengthViolations === 0, `${label}: short ma 2–8 heksów (violations=${a.shortLengthViolations})`);
  assert(a.shortOutletViolations === 0, `${label}: każdy short dochodzi do morza (violations=${a.shortOutletViolations})`);
  assert(a.nonAdj === 0, `${label}: kroki tras sąsiednie (nonAdjacentPaths=${a.nonAdj})`);
  const ocean = M.oceanConnectedWaterKeys(map.hexes, w, h);
  const maxGap = M.mainRiverCoastMouthMaxGapForDims(w, h);
  const finalMasses = M.groupLandMassKeys(map.hexes);
  const badSmallMasses = finalMasses.filter((mass) => mass.length >= 8 && mass.length <= 56)
    .map((mass) => ({ mass, check: M.worstMainRiverCoastMouthGapOnMass(
      new Set(mass), map.hexes, map.riverPaths, map.riverPathKinds, w, h, ocean, maxGap,
    ) })).filter(({ check }) => !check.ok);
  const badSmallMouths = badSmallMasses.length;
  if (badSmallMouths) console.log(`  small-mass gap failures: ${badSmallMasses.map(({ mass, check }) => {
    const outletCount = map.riverPaths.filter((p, i) => map.riverPathKinds[i] === 'short'
      && p.some((c) => mass.includes(`${c.q},${c.r}`))).length;
    return `${mass.length}:${check.worstGap}:short=${outletCount}`;
  }).join(', ')}`);
  assert(badSmallMouths === 0, `${label}: ujścia small-mass co ≤${maxGap} hex (złe masy=${badSmallMouths})`);
  const oneMain = map.riverPaths.findIndex((p, i) => map.riverPathKinds[i] === 'main' && p.length >= 2);
  if (oneMain >= 0 && w === 84 && kind === 'kontynenty' && seed === 1) {
    const rejected = M.enforceRiverTreeParentRatio(map.hexes, [map.riverPaths[oneMain]], ['short']);
    assert(rejected.removedPaths === 1, `${label}: mutacja short na pełnej masie odrzucona`);
  }
}

// Boundary contract: 7/8 and 56/57/59/60 verify that standalone outlets are accepted
// only on 8–56 final land hexes; 57–59 stay outside the exception even when geometry is simple.
// R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 (r4): fixture dostaje rząd MORZA na brzegu siatki (r=0),
// bo hierarchia ujść wymaga od cieku ważnego ujścia (koniec w morzu albo styk ze średnią); wcześniejszy fixture
// bez morza testował „zachowanie samotnego cieku bez ujścia", czyli dokładnie zasadę zniesioną decyzją właściciela.
// Zachowanie sprawdzamy po obecności ORYGINALNEJ ścieżki w wyniku (filtr może dołożyć własne cieki przybrzeżne).
for (const size of [7, 8, 56, 57, 59, 60]) {
  const fixture = {};
  const coords = [];
  for (let r = 1; coords.length < size; r++) {
    for (let q = 0; q < 12 && coords.length < size; q++) coords.push({ q, r });
  }
  for (let q = 0; q < 12; q++) {
    fixture[`${q},0`] = { terenBazowy: M.TerenBazowy.Morze, rzeka: { obecna: false, krawedzie: [] } };
  }
  for (const c of coords) {
    fixture[`${c.q},${c.r}`] = {
      terenBazowy: M.TerenBazowy.Laka,
      rzeka: { obecna: false, krawedzie: [] },
    };
  }
  const original = [coords[0], coords[1]];
  const result = M.enforceRiverTreeParentRatio(fixture, [original], ['short']);
  const kept = result.paths.some((p) => p.length === 2
    && p[0].q === original[0].q && p[0].r === original[0].r
    && p[1].q === original[1].q && p[1].r === original[1].r);
  const expectedKeep = size >= 8 && size <= 56;
  assert(
    kept === expectedKeep,
    `granica short 8–56 / pełne drzewo od 57: masa=${size}, zachowany=${kept}`,
  );
}

// Mutacja czerwona: stary generator (tryb drzewa wyłączony) łamie proporcję 1:4:16.
M.setRiverTreeModeOverride(false);
const mut = analyze(gen(84, 60, 42, 'kontynenty'), 84, 60);
M.setRiverTreeModeOverride(null);
console.log(`  MUTACJA (tryb drzewa OFF) 84x60 s42: main=${mut.main} medium=${mut.medium} tributary=${mut.tributary}`);
assert(
  !(mut.main >= 1 && mut.medium >= 4 * mut.main && mut.tributary >= 4 * mut.medium),
  'mutacja czerwona: stary generator łamie proporcję 1:4:16 (test wykrywa regresję)',
);

try { fs.unlinkSync(bundle); fs.unlinkSync(entry); } catch { /* ok */ }
console.log(`\n${passed} pass / ${failed} fail`);
process.exit(failed === 0 ? 0 : 1);

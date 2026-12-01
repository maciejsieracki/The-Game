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
export { assertRiverPathAdjacent } from '../src/map/gen-helpers';
export { setRiverTreeModeOverride } from '../src/map/riverGenSwitch';`, 'utf8');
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

function analyze(map) {
  const kinds = map.riverPathKinds;
  const paths = map.riverPaths;
  const indices = { main: [], medium: [], tributary: [] };
  paths.forEach((p, i) => {
    const kind = kinds[i];
    if (indices[kind]) indices[kind].push(i);
  });
  let main = indices.main.length, medium = indices.medium.length, tributary = indices.tributary.length;
  let other = 0, badRoot = 0, nonAdj = 0;
  let mainsBelowFourMediums = 0, mediumsBelowFourTributaries = 0;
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
    if (!indices[kinds[i]]) other++;
    if (!M.assertRiverPathAdjacent(p)) nonAdj++;
  });
  return {
    main, medium, tributary, other, badRoot, nonAdj,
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
  const a = analyze(gen(w, h, seed, kind));
  const label = `${w}x${h} ${kind} s${seed}`;
  console.log(`  ${label}: main=${a.main} medium=${a.medium} tributary=${a.tributary} (${Date.now() - t0} ms)`);
  assert(a.main >= 1, `${label}: >=1 główna rzeka`);
  assert(a.mainsBelowFourMediums === 0, `${label}: każde main ma >=4 medium (min=${a.minMediumsPerMain}, violations=${a.mainsBelowFourMediums})`);
  assert(a.mediumsBelowFourTributaries === 0, `${label}: każde medium ma >=4 tributary (min=${a.minTributariesPerMedium}, violations=${a.mediumsBelowFourTributaries})`);
  assert(a.badRoot === 0, `${label}: każda gałąź startuje na heksie rodzica (badRoot=${a.badRoot})`);
  assert(a.other === 0, `${label}: brak rodzaju 'short' (${a.other})`);
  assert(a.nonAdj === 0, `${label}: kroki tras sąsiednie (nonAdjacentPaths=${a.nonAdj})`);
}

// Mutacja czerwona: stary generator (tryb drzewa wyłączony) łamie proporcję 1:4:16.
M.setRiverTreeModeOverride(false);
const mut = analyze(gen(84, 60, 42, 'kontynenty'));
M.setRiverTreeModeOverride(null);
console.log(`  MUTACJA (tryb drzewa OFF) 84x60 s42: main=${mut.main} medium=${mut.medium} tributary=${mut.tributary}`);
assert(
  !(mut.main >= 1 && mut.medium >= 4 * mut.main && mut.tributary >= 4 * mut.medium),
  'mutacja czerwona: stary generator łamie proporcję 1:4:16 (test wykrywa regresję)',
);

try { fs.unlinkSync(bundle); fs.unlinkSync(entry); } catch { /* ok */ }
console.log(`\n${passed} pass / ${failed} fail`);
process.exit(failed === 0 ? 0 : 1);

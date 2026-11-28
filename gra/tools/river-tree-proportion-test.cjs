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
  const owner = { main: new Set(), medium: new Set() };
  paths.forEach((p, i) => {
    if (kinds[i] === 'main' || kinds[i] === 'medium') for (const c of p) owner[kinds[i]].add(c.q + ',' + c.r);
  });
  let main = 0, medium = 0, tributary = 0, other = 0, badRoot = 0, nonAdj = 0;
  paths.forEach((p, i) => {
    const k = kinds[i];
    if (k === 'main') main++;
    else if (k === 'medium') {
      medium++;
      if (!owner.main.has(p[0].q + ',' + p[0].r)) badRoot++;
    } else if (k === 'tributary') {
      tributary++;
      if (!owner.medium.has(p[0].q + ',' + p[0].r)) badRoot++;
    } else other++;
    if (!M.assertRiverPathAdjacent(p)) nonAdj++;
  });
  return { main, medium, tributary, other, badRoot, nonAdj };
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
  assert(a.medium >= 4 * a.main, `${label}: średnie >= 4 x główne (${a.medium} >= ${4 * a.main})`);
  assert(a.tributary >= 4 * a.medium, `${label}: małe >= 4 x średnie (${a.tributary} >= ${4 * a.medium})`);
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

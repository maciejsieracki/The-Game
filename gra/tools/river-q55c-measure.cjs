'use strict';
/**
 * R-WEB-MAP-RIVER-Q55C-SMALL-LAND-SCALED-MOUTH-GAP-Q1: pomiar generatora rzek.
 * Użycie: node tools/river-q55c-measure.cjs <w> <h> <seed> <typ> <landFraction> <reps> <mode>
 *   mode: "B"        = Q47=B (krótkie rzeki na lądach 8+), próg drzewa 57 (stan kandydata r5)
 *         "C40"      = B wyłączone, próg drzewa 57 (stan Q40=C)
 *         "T<n>"     = B włączone, pełne drzewo od <n> hexów (kandydat Q55C)
 * Wypisuje jedną linię JSON. Limit ujść per ląd = maxMouthGapForLandSize(rozmiar lądu).
 * Czas = mediana z <reps> generowań (ms).
 */

const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ENTRY = path.resolve(__dirname, '.river-q55c-measure-entry.ts');
const BUNDLE = path.resolve(__dirname, '.river-q55c-measure-bundle.cjs');

fs.writeFileSync(
  ENTRY,
  `export { generateMap } from '../src/map/generator';
export {
  worstMainRiverCoastMouthGapOnMass,
  mainRiverCoastMouthMaxGapForDims,
  maxMouthGapForLandSize,
  groupLandMassKeys,
  oceanConnectedWaterKeys,
} from '../src/map/gen-helpers';
export { setRiverCoastStreamsLargeOverride, setRiverTreeMinMassOverride, setRiverTreeModeOverride } from '../src/map/riverGenSwitch';
export { TerenBazowy } from '../src/types/hex';`,
  'utf8',
);
esbuild.buildSync({
  entryPoints: [ENTRY],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  outfile: BUNDLE,
  logLevel: 'silent',
  resolveExtensions: ['.ts', '.js', '.json'],
});

const M = require(BUNDLE);

const [w, h, seed, typ, landFraction, repsArg, mode] = process.argv.slice(2);
const W = Number(w);
const H = Number(h);
const reps = Math.max(1, Number(repsArg || 1));

if (mode === 'LEG') {
  // Ścieżka sprzed trybu „drzewo” (isRiverTreeMode=false) — legacy generator rzek.
  M.setRiverTreeModeOverride(false);
  M.setRiverCoastStreamsLargeOverride(false);
} else if (mode === 'PRE') {
  // Przybliżona „obecna gra” sprzed Q40=C: drzewo na wszystkich lądach 8+, bez wyjątku Q47=B.
  M.setRiverCoastStreamsLargeOverride(false);
  M.setRiverTreeMinMassOverride(8);
} else if (mode === 'C40') {
  M.setRiverCoastStreamsLargeOverride(false);
  M.setRiverTreeMinMassOverride(57);
} else if (mode === 'B') {
  M.setRiverCoastStreamsLargeOverride(true);
  M.setRiverTreeMinMassOverride(57);
} else if (/^T\d+$/.test(mode)) {
  M.setRiverCoastStreamsLargeOverride(true);
  M.setRiverTreeMinMassOverride(Number(mode.slice(1)));
} else {
  throw new Error(`nieznany tryb: ${mode}`);
}

const density = { rivers: 'high', forest: 'medium', desert: 'medium', relief: 'medium' };
const times = [];
let map = null;
for (let r = 0; r < reps; r++) {
  const t0 = Date.now();
  map = M.generateMap(W, H, Number(seed), typ, {
    mapSizeMenuLabel: 'Standardowy',
    landFraction: Number(landFraction),
    worldDensity: density,
  });
  times.push(Date.now() - t0);
}
times.sort((a, b) => a - b);
const medianMs = times[Math.floor(times.length / 2)];

const kinds = map.riverPathKinds ?? [];
const paths = map.riverPaths ?? [];
const ocean = M.oceanConnectedWaterKeys(map.hexes, W, H);
const fixedMax = M.mainRiverCoastMouthMaxGapForDims(W, H);
const masses = M.groupLandMassKeys(map.hexes).filter((m) => m.length >= 8);

const riverKeys = new Set();
for (let i = 0; i < paths.length; i++) {
  for (const c of paths[i] ?? []) riverKeys.add(`${c.q},${c.r}`);
}

let worstAll = 0;
let overScaled = 0;
let overFixed7 = 0;
let worstExcess = 0;
const massRows = [];
let landsNoRiver = 0;
for (const mass of masses) {
  const massSet = new Set(mass);
  const limit = M.maxMouthGapForLandSize(mass.length, W, H);
  const { worstGap } = M.worstMainRiverCoastMouthGapOnMass(
    massSet, map.hexes, paths, kinds, W, H, ocean, limit,
  );
  if (worstGap > worstAll) worstAll = worstGap;
  if (worstGap > limit) {
    overScaled++;
    if (worstGap - limit > worstExcess) worstExcess = worstGap - limit;
  }
  if (worstGap > fixedMax) overFixed7++;
  massRows.push(`${mass.length}:${limit}:${worstGap}`);
  if (!mass.some((k) => riverKeys.has(k))) landsNoRiver++;
}

let mainCount = 0;
let mediumCount = 0;
let tributaryCount = 0;
let shortCount = 0;
for (const k of kinds) {
  if (k === 'main') mainCount++;
  else if (k === 'medium') mediumCount++;
  else if (k === 'tributary') tributaryCount++;
  else if (k === 'short') shortCount++;
}

const isLand = (hex) => hex && hex.terenBazowy !== undefined
  && hex.terenBazowy !== M.TerenBazowy.Morze && hex.terenBazowy !== M.TerenBazowy.PlytkieMorze;
let landBlocks = 0;
let riverBlocks = 0;
for (let by = 0; by < H; by += 6) {
  for (let bx = 0; bx < W; bx += 6) {
    let hasLand = false;
    let hasRiver = false;
    for (let r = by; r < Math.min(H, by + 6); r++) {
      for (let q = bx; q < Math.min(W, bx + 6); q++) {
        const key = `${q},${r}`;
        if (isLand(map.hexes[key])) hasLand = true;
        if (riverKeys.has(key)) hasRiver = true;
      }
    }
    if (hasLand) {
      landBlocks++;
      if (hasRiver) riverBlocks++;
    }
  }
}

console.log(JSON.stringify({
  mode, typ, w: W, h: H, seed: Number(seed), landFraction: Number(landFraction),
  paths: paths.length,
  kinds: { main: mainCount, medium: mediumCount, tributary: tributaryCount, short: shortCount },
  riverHexes: riverKeys.size,
  masses: masses.length,
  landsNoRiver,
  worstGap: worstAll,
  overScaled,
  overFixed7,
  worstExcessOverScaled: worstExcess,
  massGapLimitWorst: massRows.slice(0, 200),
  coverage: landBlocks ? +(riverBlocks / landBlocks).toFixed(3) : null,
  medianMs,
  timesMs: times,
}));

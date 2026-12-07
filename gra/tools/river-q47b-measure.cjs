'use strict';
/**
 * R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1: pomiar wariantu B (krótkie rzeki do morza na lądach 57+).
 * Użycie: node tools/river-q47b-measure.cjs <w> <h> <seed> <typ> <landFraction> <reps> <base|B>
 * Wypisuje jedną linię JSON. Czas = mediana z <reps> generowań (w ms).
 * Pokrycie = udział bloków 6x6 heksów zawierających ląd, w których leży co najmniej jeden hex rzeki.
 */

const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ENTRY = path.resolve(__dirname, '.river-q47b-measure-entry.ts');
const BUNDLE = path.resolve(__dirname, '.river-q47b-measure-bundle.cjs');

fs.writeFileSync(
  ENTRY,
  `export { generateMap } from '../src/map/generator';
export {
  worstMainRiverCoastMouthGapOnMass,
  mainRiverCoastMouthMaxGapForDims,
  groupLandMassKeys,
  oceanConnectedWaterKeys,
} from '../src/map/gen-helpers';
export { setRiverCoastStreamsLargeOverride } from '../src/map/riverGenSwitch';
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
M.setRiverCoastStreamsLargeOverride(mode === 'B' ? true : false);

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
const maxGap = M.mainRiverCoastMouthMaxGapForDims(W, H);
const masses = M.groupLandMassKeys(map.hexes).filter((m) => m.length >= 8);

const riverKeys = new Set();
for (let i = 0; i < paths.length; i++) {
  for (const c of paths[i] ?? []) riverKeys.add(`${c.q},${c.r}`);
}

let worstAll = 0;
const gapOver = [];
let landsNoRiver = 0;
let landsNoRiverLarge = 0;
for (const mass of masses) {
  const massSet = new Set(mass);
  const { worstGap } = M.worstMainRiverCoastMouthGapOnMass(
    massSet, map.hexes, paths, kinds, W, H, ocean, maxGap,
  );
  if (worstGap > worstAll) worstAll = worstGap;
  if (worstGap > maxGap) gapOver.push(`${mass.length}:${worstGap}`);
  const hasRiver = mass.some((k) => riverKeys.has(k));
  if (!hasRiver) {
    landsNoRiver++;
    if (mass.length >= 57) landsNoRiverLarge++;
  }
}

let shortOnLarge = 0;
for (let i = 0; i < paths.length; i++) {
  if (kinds[i] !== 'short') continue;
  const hit = (paths[i] ?? []).some((c) => {
    const key = `${c.q},${c.r}`;
    return masses.some((m) => m.length >= 57 && m.includes(key));
  });
  if (hit) shortOnLarge++;
}
const extraShort = kinds.filter((k) => k === 'short').length;

// Pokrycie: bloki 6x6 z lądem, w których jest rzeka.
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
        const hex = map.hexes[key];
        if (isLand(hex)) hasLand = true;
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
  mode, w: W, h: H, seed: Number(seed), typ, landFraction: Number(landFraction),
  rivers: paths.length,
  shortTotal: extraShort,
  shortOnLandOver56: shortOnLarge,
  worstGap: worstAll,
  maxGap,
  gapOver,
  landsNoRiver,
  landsNoRiverLarge,
  coverage: landBlocks ? +(riverBlocks / landBlocks).toFixed(3) : null,
  medianMs,
  timesMs: times,
}));

'use strict';
/**
 * R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1: pomiar pokrycia wnętrz lądu rzekami.
 *
 * Metryka „pokrycie wnętrza”:
 *   - odległość pola lądu od najbliższego pola rzeki (BFS po siatce heksów, 6 sąsiadów);
 *   - średnia odległość pola lądu od rzeki;
 *   - odsetek lądu dalej niż 5 pól i dalej niż 8 pól od rzeki;
 *   - najdalsze pole lądu od rzeki.
 * Rzeka = każde pole ścieżki dowolnego rodzaju (main/medium/tributary/short).
 * Ląd = wszystko poza morzem i płytkim morzem (jak w river-q55c-measure.cjs).
 *
 * Użycie: node tools/river-interior-coverage-measure.cjs <w> <h> <seed> <typ> <landFraction> <reps> <mode>
 *   mode: "CUR"  = kod z drzewa roboczego (domyślne ustawienia gry: krótkie rzeki na lądach 8+ wł., drzewo od 57)
 *   Wypisuje jedną linię JSON (metryki, limit ujść, czas mediany w ms).
 *   Limit ujść per ląd = maxMouthGapForLandSize(rozmiar lądu) — łamania liczone po masach 8+.
 */

const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ENTRY = path.resolve(__dirname, '.river-interior-coverage-measure-entry.ts');
const BUNDLE = path.resolve(__dirname, '.river-interior-coverage-measure-bundle.cjs');

fs.writeFileSync(
  ENTRY,
  `export { generateMap } from '../src/map/generator';
export {
  worstMainRiverCoastMouthGapOnMass,
  mainRiverCoastMouthMaxGapForDims,
  maxMouthGapForLandSize,
  groupLandMassKeys,
  oceanConnectedWaterKeys,
  HEX_DIRECTIONS,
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

/** Metryki pokrycia wnętrza: wspólna funkcja (także dla testu). */
function interiorCoverageMetrics(hexes, W, H, paths) {
  const isLand = (hex) => hex && hex.terenBazowy !== M.TerenBazowy.Morze
    && hex.terenBazowy !== M.TerenBazowy.PlytkieMorze;
  const dist = new Map();
  const queue = [];
  for (const p of paths) {
    for (const c of p ?? []) {
      const k = `${c.q},${c.r}`;
      if (!dist.has(k)) { dist.set(k, 0); queue.push(k); }
    }
  }
  for (let i = 0; i < queue.length; i++) {
    const k = queue[i];
    const d = dist.get(k);
    const [q, r] = k.split(',').map(Number);
    for (const [dq, dr] of M.HEX_DIRECTIONS) {
      const nq = q + dq;
      const nr = r + dr;
      if (nq < 0 || nr < 0 || nq >= W || nr >= H) continue;
      const nk = `${nq},${nr}`;
      if (dist.has(nk)) continue;
      dist.set(nk, d + 1);
      queue.push(nk);
    }
  }
  let land = 0;
  let sum = 0;
  let over5 = 0;
  let over8 = 0;
  let maxD = 0;
  for (const [k, hex] of Object.entries(hexes)) {
    if (!isLand(hex)) continue;
    land++;
    const d = dist.has(k) ? dist.get(k) : 999;
    if (d < 999) sum += d;
    if (d > 5) over5++;
    if (d > 8) over8++;
    if (d > maxD) maxD = d;
  }
  return {
    land,
    avgDist: land ? +(sum / land).toFixed(3) : null,
    pctOver5: land ? +(over5 / land).toFixed(4) : null,
    pctOver8: land ? +(over8 / land).toFixed(4) : null,
    maxDist: maxD,
  };
}

module.exports = { interiorCoverageMetrics };

if (require.main === module) {
  const [w, h, seed, typ, landFraction, repsArg, mode] = process.argv.slice(2);
  const W = Number(w);
  const H = Number(h);
  const reps = Math.max(1, Number(repsArg || 1));

  if (mode === 'CUR') {
    // Domyślne ustawienia gry (bez nadpisań).
  } else {
    throw new Error(`nieznany tryb: ${mode}`);
  }

  // RIV_DENSITY (Operator r3): gęstość rzek; domyślnie 'high' (jak dotąd), 'medium' do pomiaru wariantu medium.
  const density = { rivers: process.env.RIV_DENSITY || 'high', forest: 'medium', desert: 'medium', relief: 'medium' };
  const times = [];
  const cpuTimes = [];
  let map = null;
  for (let r = 0; r < reps; r++) {
    const t0 = Date.now();
    const c0 = process.cpuUsage();
    map = M.generateMap(W, H, Number(seed), typ, {
      mapSizeMenuLabel: 'Standardowy',
      landFraction: Number(landFraction),
      worldDensity: density,
    });
    times.push(Date.now() - t0);
    const cu = process.cpuUsage(c0);
    cpuTimes.push(Math.round((cu.user + cu.system) / 1000));
  }
  times.sort((a, b) => a - b);
  const medianMs = times[Math.floor(times.length / 2)];

  const kinds = map.riverPathKinds ?? [];
  const paths = map.riverPaths ?? [];
  const ocean = M.oceanConnectedWaterKeys(map.hexes, W, H);
  const masses = M.groupLandMassKeys(map.hexes).filter((m) => m.length >= 8);

  const riverKeys = new Set();
  for (const p of paths) for (const c of p ?? []) riverKeys.add(`${c.q},${c.r}`);

  let limitViolations = 0;
  let worstExcess = 0;
  for (const mass of masses) {
    const massSet = new Set(mass);
    const limit = M.maxMouthGapForLandSize(mass.length, W, H);
    const { worstGap } = M.worstMainRiverCoastMouthGapOnMass(
      massSet, map.hexes, paths, kinds, W, H, ocean, limit,
    );
    if (worstGap > limit) {
      limitViolations++;
      if (worstGap - limit > worstExcess) worstExcess = worstGap - limit;
    }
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

  const cov = interiorCoverageMetrics(map.hexes, W, H, paths);
  let waterFields = 0;
  for (const k of Object.keys(map.hexes)) {
    const hex = map.hexes[k];
    if (hex && !(hex.terenBazowy !== M.TerenBazowy.Morze && hex.terenBazowy !== M.TerenBazowy.PlytkieMorze)) waterFields++;
  }

  console.log(JSON.stringify({
    mode, typ, w: W, h: H, seed: Number(seed), landFraction: Number(landFraction), rivers: density.rivers,
    cpuMsMedian: [...cpuTimes].sort((a, b) => a - b)[Math.floor(cpuTimes.length / 2)],
    paths: paths.length,
    kinds: { main: mainCount, medium: mediumCount, tributary: tributaryCount, short: shortCount },
    riverHexes: riverKeys.size,
    waterFields,
    masses: masses.length,
    limitViolations,
    worstExcess,
    ...cov,
    medianMs,
    timesMs: times,
  }));
}

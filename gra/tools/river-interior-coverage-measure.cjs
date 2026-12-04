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
 *   mode: "CUR"  = kod z drzewa roboczego (domyślne ustawienia gry: faza pokrycia na lądach 57+, krótkie rzeki wł., drzewo od 57)
 *   Wypisuje jedną linię JSON (metryki, limit ujść, czas mediany w ms).
 *   Limit ujść per ląd = maxMouthGapForLandSize(rozmiar lądu) — łamania liczone po masach 8+.
 */

const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ENTRY = path.resolve(__dirname, '.river-interior-coverage-measure-entry.ts');
const BUNDLE = path.resolve(__dirname, '.river-interior-coverage-measure-bundle.cjs');

const reuseBundle = !!process.env.RIV_REUSE_BUNDLE && fs.existsSync(BUNDLE);
if (!reuseBundle) fs.writeFileSync(
  ENTRY,
  `export { generateMap } from '../src/map/generator';
import * as GH from '../src/map/gen-helpers';
export const worstMainRiverCoastMouthGapOnMass = (GH as any).worstMainRiverCoastMouthGapOnMass;
export const mainRiverCoastMouthMaxGapForDims = (GH as any).mainRiverCoastMouthMaxGapForDims;
export const maxMouthGapForLandSize = (GH as any).maxMouthGapForLandSize;
export const groupLandMassKeys = (GH as any).groupLandMassKeys;
export const oceanConnectedWaterKeys = (GH as any).oceanConnectedWaterKeys;
export const HEX_DIRECTIONS = (GH as any).HEX_DIRECTIONS;
export const setRiverInteriorCoverTuning = (GH as any).setRiverInteriorCoverTuning;
export const riverInteriorCoverGoal = (GH as any).riverInteriorCoverGoal;
export { TerenBazowy } from '../src/types/hex';`,
  'utf8',
);
if (!reuseBundle) esbuild.buildSync({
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

module.exports = { interiorCoverageMetrics, riverInteriorCoverGoal: M.riverInteriorCoverGoal };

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
  // Q56A r3: strojenie fazy pokrycia z env (RIV_ALGO=bfs|off, RIV_MAXLEN, RIV_ROUNDS, RIV_GOAL_OVER5, RIV_GOAL_AVG, RIV_GOAL_MAXD);
  // RIV_DIAG=1 → rozkład powodów odrzucenia prób fazy pokrycia (pole "diag" w wyniku).
  const E = process.env;
  const attemptReasons = {};
  const tuning = {};
  if (E.RIV_ALGO) tuning.algo = E.RIV_ALGO;
  if (E.RIV_MAXLEN) tuning.maxLen = Number(E.RIV_MAXLEN);
  if (E.RIV_MINMASS) tuning.minMass = Number(E.RIV_MINMASS);
  if (E.RIV_ROUNDS) tuning.rounds = Number(E.RIV_ROUNDS);
  if (E.RIV_GOAL_OVER5) tuning.goalOver5Share = Number(E.RIV_GOAL_OVER5);
  if (E.RIV_GOAL_AVG) tuning.goalAvgDist = Number(E.RIV_GOAL_AVG);
  if (E.RIV_GOAL_SCALE) tuning.goalAvgScale = Number(E.RIV_GOAL_SCALE);
  if (E.RIV_GOAL_MAXD) tuning.goalMaxDist = Number(E.RIV_GOAL_MAXD);
  if (E.RIV_DIAG) {
    tuning.onAttempt = (i) => {
      const k = `${i.target ? 'cover' : 'gap'}:${i.massSize >= 57 ? 'big' : 'mid'}:${i.reason}`;
      attemptReasons[k] = (attemptReasons[k] || 0) + 1;
    };
  }
  if (M.setRiverInteriorCoverTuning) M.setRiverInteriorCoverTuning(tuning);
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
    const limit = M.maxMouthGapForLandSize ? M.maxMouthGapForLandSize(mass.length, W, H) : M.mainRiverCoastMouthMaxGapForDims(W, H);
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
  // Podział wg wielkości masy lądu: duże (57+, zakres Q56) vs małe (8–56, zakres Q55) vs <8 (bez rzek).
  const byClass = (() => {
    const dist = new Map();
    const queue = [];
    for (const p of paths) for (const c of p ?? []) { const k = `${c.q},${c.r}`; if (!dist.has(k)) { dist.set(k, 0); queue.push(k); } }
    for (let i = 0; i < queue.length; i++) {
      const k = queue[i]; const d = dist.get(k); const [q, r] = k.split(',').map(Number);
      for (const [dq, dr] of M.HEX_DIRECTIONS) {
        const nq = q + dq, nr = r + dr;
        if (nq < 0 || nr < 0 || nq >= W || nr >= H) continue;
        const nk = `${nq},${nr}`;
        if (dist.has(nk)) continue;
        dist.set(nk, d + 1); queue.push(nk);
      }
    }
    const acc = { big: [0, 0, 0], mid: [0, 0, 0], tiny: [0, 0, 0] };
    for (const mass of M.groupLandMassKeys(map.hexes)) {
      const a = acc[mass.length >= 57 ? 'big' : mass.length >= 8 ? 'mid' : 'tiny'];
      for (const k of mass) { const d = dist.has(k) ? dist.get(k) : 99; a[0]++; a[1] += d; if (d > 5) a[2]++; }
    }
    const out = {};
    for (const [n, a] of Object.entries(acc)) out[n] = { land: a[0], avg: a[0] ? +(a[1] / a[0]).toFixed(3) : null, over5: a[2] };
    // Q56A r4: szczegół per masa 57+ (rozmiar, średnia odległość, pola >5, liczba pól rzeki w masie) do dopasowania celu do wielkości lądu.
    const riverCnt = (mass) => { let n = 0; for (const k of mass) if (dist.get(k) === 0) n++; return n; };
    out.massDetail = M.groupLandMassKeys(map.hexes).filter((m) => m.length >= 57).map((mass) => {
      let s = 0, o5 = 0;
      for (const k of mass) { const d = dist.has(k) ? dist.get(k) : 99; s += d; if (d > 5) o5++; }
      return { size: mass.length, avg: +(s / mass.length).toFixed(3), over5: o5, riverHexes: riverCnt(mass) };
    }).sort((a, b) => b.size - a.size);
    return out;
  })();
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
    byClass,
    tuning: { algo: tuning.algo ?? 'default', maxLen: tuning.maxLen ?? null },
    diag: E.RIV_DIAG ? attemptReasons : undefined,
    medianMs,
    timesMs: times,
  }));
}

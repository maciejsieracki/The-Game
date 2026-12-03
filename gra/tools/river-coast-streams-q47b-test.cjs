'use strict';
/**
 * R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1: test dodatkowych krótkich rzeki do morza na lądach 57+.
 * Asercje (mapa 84x60, kontynenty, ziarno 42, rivers=high):
 *  A. są dodatkowe krótkie rzeki (kind 'short') na lądach 57+ (czerwone bez wariantu B),
 *  B. każda ma 2–8 heksów, sąsiednie kroki, kończy się na morzu i startuje na lądzie tej masy,
 *  C. żaden heks nie leży na polu drzewa głównego (main/medium/tributary); sąsiedztwo dozwolone (Q53=A),
 *  D. żaden heks nie należy do innej rzeki (brak nachodzenia na siebie),
 *  E. determinizm: dwa generowania tej samej mapy dają identyczne ścieżki,
 *  G. regresja weryfikatora sieci (r5): 0 sierot na 3 mapach 168x120 z wariantem B (czerwone, gdy
 *     buildOceanReachableRiverHexKeys nie uznaje krótkich rzek lądów 57+ — warunek isRiverCoastStreamsLarge()),
 *  F. mutacja: z wyłączonym wariantem B (baza) liczba dodatkowych krótkich rzek na lądach 57+ = 0.
 */

const fs = require('fs');
const path = require('path');
const esbuild = require(path.resolve(__dirname, '..', 'node_modules', 'esbuild'));

const ENTRY = path.resolve(__dirname, '.river-coast-streams-q47b-test-entry.ts');
const BUNDLE = path.resolve(__dirname, '.river-coast-streams-q47b-test-bundle.cjs');

fs.writeFileSync(
  ENTRY,
  `export { generateMap } from '../src/map/generator';
export { groupLandMassKeys, HEX_DIRECTIONS, oceanConnectedWaterKeys, pathEndsAtSea, RIVER_TREE_SHORT_STREAM_MAX_LEN, verifyRiverNetworkConnectivity } from '../src/map/gen-helpers';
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

const W = 84;
const H = 60;
const SEED = 42;
const TYP = 'kontynenty';
const DENSITY = { rivers: 'high', forest: 'medium', desert: 'medium', relief: 'medium' };
const LARGE_MIN = 57;
const HEX_NEIGH = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
const SHORT_MIN_LEN = 2;
const SHORT_MAX_LEN = 8;

let pass = 0;
let fail = 0;
function ok(cond, msg) {
  if (cond) {
    pass++;
    console.log('PASS:', msg);
  } else {
    fail++;
    console.error('FAIL:', msg);
  }
}

function gen() {
  return M.generateMap(W, H, SEED, TYP, {
    mapSizeMenuLabel: 'Standardowy',
    landFraction: 0.3,
    worldDensity: DENSITY,
  });
}

function analyse(map) {
  const paths = map.riverPaths ?? [];
  const kinds = map.riverPathKinds ?? [];
  const masses = M.groupLandMassKeys(map.hexes);
  const massOf = new Map();
  for (const mass of masses) for (const k of mass) massOf.set(k, mass);
  const key = (c) => `${c.q},${c.r}`;
  const treeHalo = new Set();
  for (let i = 0; i < paths.length; i++) {
    if (kinds[i] !== 'main' && kinds[i] !== 'medium' && kinds[i] !== 'tributary') continue;
    for (const c of paths[i] ?? []) {
      treeHalo.add(key(c));
    }
  }
  const large = [];
  for (let i = 0; i < paths.length; i++) {
    if (kinds[i] !== 'short') continue;
    const p = paths[i] ?? [];
    const first = p[0];
    const mass = first ? massOf.get(key(first)) : null;
    if (!mass || mass.length < LARGE_MIN) continue;
    large.push({ idx: i, path: p, mass });
  }
  return { paths, kinds, large, treeHalo, key, massOf };
}

const map = gen();
const a = analyse(map);
const ocean = M.oceanConnectedWaterKeys(map.hexes, W, H);

ok(a.large.length >= 1, `A: dodatkowe krótkie rzeki na lądach ${LARGE_MIN}+ (liczba ${a.large.length})`);

let lenBad = 0;
let stepBad = 0;
let seaBad = 0;
let haloBad = 0;
for (const { path: p, mass } of a.large) {
  if (p.length < SHORT_MIN_LEN || p.length > SHORT_MAX_LEN) lenBad++;
  for (let j = 1; j < p.length; j++) {
    const dq = Math.abs(p[j].q - p[j - 1].q);
    const dr = Math.abs(p[j].r - p[j - 1].r);
    const ds = Math.abs(p[j].q - p[j - 1].q + p[j].r - p[j - 1].r);
    const dist = Math.max(dq, dr, ds);
    if (dist !== 1) stepBad++;
  }
  // Ujście = koniec ścieżki w morzu połączonym z oceanem albo przy nim (ta sama reguła co generator).
  if (!M.pathEndsAtSea(map.hexes, p, W, H, ocean)) seaBad++;
  if (!mass.includes(a.key(p[0]))) seaBad++;
  if (p.some((c) => a.treeHalo.has(a.key(c)))) haloBad++;
}
ok(lenBad === 0, `B: długość 2–8 heksów dla wszystkich dodatkowych krótkich rzek (złe ${lenBad})`);
// B2: limit długości generatora (przed przycięciem) = 8 — test jednostkowy zabijający mutację limitu (np. 8→14),
// która nie zmienia długości po przycięciu, a zmienia liczbę rzek.
ok(M.RIVER_TREE_SHORT_STREAM_MAX_LEN === 8, `B2: stały limit długości cieku = 8 (wartość ${M.RIVER_TREE_SHORT_STREAM_MAX_LEN})`);
ok(stepBad === 0, `B: sąsiednie kroki co 1 heks (złe kroki ${stepBad})`);
ok(seaBad === 0, `B: koniec na morzu i start na lądzie masy (złe ${seaBad})`);
ok(haloBad === 0, `C: brak wejścia na pola drzew głównych (sąsiedztwo dozwolone) (złe ${haloBad})`);
// C2: sąsiedztwo drzew głównych jest dozwolone — co najmniej jedna dodatkowa krótka rzeka biegnie obok drzewa (dowód, że reguła nie blokuje sąsiadów).
let nearTree = 0;
for (const { path: p } of a.large) {
  if (p.some((c) => HEX_NEIGH.some(([dq, dr]) => a.treeHalo.has(`${c.q + dq},${c.r + dr}`)))) nearTree++;
}
ok(nearTree >= 1, `C2: dodatkowe krótkie rzeki biegną na sąsiedztwie drzew głównych (liczba ${nearTree})`);

// D: heksy dodatkowych krótkich rzek nie należą do żadnej innej ścieżki (drzewa dzielą heksy rodzica celowo).
const largeIdx = new Set(a.large.map((x) => x.idx));
const otherKeys = new Set();
for (let i = 0; i < a.paths.length; i++) {
  if (largeIdx.has(i)) continue;
  for (const c of a.paths[i] ?? []) otherKeys.add(a.key(c));
}
let overlap = 0;
for (const { path: p } of a.large) {
  let shared = 0;
  for (const c of p) if (otherKeys.has(a.key(c))) shared++;
  overlap += shared;
}
ok(overlap === 0, `D: heksy dodatkowych krótkich rzek nie nachodzą na inne rzeki (wspólnych ${overlap})`);

const map2 = gen();
const same = JSON.stringify(map.riverPaths) === JSON.stringify(map2.riverPaths)
  && JSON.stringify(map.riverPathKinds) === JSON.stringify(map2.riverPathKinds);
ok(same, 'E: determinizm — dwa generowania tej samej mapy identyczne');

M.setRiverCoastStreamsLargeOverride(false);
const mapBase = gen();
M.setRiverCoastStreamsLargeOverride(null);
const baseLarge = analyse(mapBase).large.length;
ok(baseLarge === 0, `F: mutacja (wariant B wyłączony) — dodatkowych krótkich rzek na lądach ${LARGE_MIN}+: ${baseLarge}`);

// G: regresja weryfikatora sieci rzek (r5). Bez warunku isRiverCoastStreamsLarge() w
// buildOceanReachableRiverHexKeys krótkie rzeki B na lądach 57+ liczyły się jako sieroty.
const G_CASES = [
  { w: 168, h: 120, seed: 42, typ: 'kontynenty', landFraction: 0.3 },
  { w: 168, h: 120, seed: 7, typ: 'ziemia', landFraction: 0.3 },
  { w: 168, h: 120, seed: 7, typ: 'pangea', landFraction: 0.35 },
];
let orphanTotal = 0;
let shortLargeTotal = 0;
for (const c of G_CASES) {
  const m = M.generateMap(c.w, c.h, c.seed, c.typ, {
    mapSizeMenuLabel: 'Standardowy',
    landFraction: c.landFraction,
    worldDensity: DENSITY,
  });
  const net = M.verifyRiverNetworkConnectivity(m.hexes, m.riverPaths ?? [], m.riverPathKinds ?? [], c.w, c.h);
  const nShort = analyse(m).large.length;
  shortLargeTotal += nShort;
  orphanTotal += net.orphanCount;
  console.log(`  G ${c.w}x${c.h} ${c.typ} s${c.seed}: sieroty ${net.orphanCount}, hexy rzek ${net.riverHexCount}, krótkie 57+ ${nShort}`);
}
ok(shortLargeTotal >= 1, `G0: na mapach 168x120 jest co najmniej jedna krótka rzeka B na lądzie 57+ (${shortLargeTotal})`);
ok(orphanTotal === 0, `G: 0 sierot sieci rzecznej na ${G_CASES.length} mapach 168x120 z wariantem B (sieroty ${orphanTotal})`);

console.log(`\nriver-coast-streams-q47b-test: ${pass} pass, ${fail} fail`);
process.exit(fail > 0 ? 1 : 0);

'use strict';
/**
 * node tools/river-always-created-test.cjs
 * R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 (R5b, właściciel 2026-12-10): „rzeka ma powstawać ZAWSZE,
 * tylko różnej długości”. Duża rzeka (start = ujście w morzu) nie może znikać dlatego, że jej ciało łamie bufor
 * od morza ani dlatego, że pierwsza próba nie znalazła trasy — jest skracana OD ŹRÓDŁA (ujście zostaje).
 * Poziom gęstości = DUŻO (maksimum).
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

const GRA = path.resolve(__dirname, '..');
const tag = String(process.pid);
const entry = path.join(__dirname, `.river-always-entry-${tag}.ts`);
const bundle = path.join(__dirname, `.river-always-bundle-${tag}.cjs`);
fs.writeFileSync(entry,
  `export { generateRivers, fitMainPathToSeaBuffer, getRiverMainOutcomeStats, RIVER_MAX_ATTEMPTS, RIVER_TECH_MIN_LEN, getRiverAttemptStats, buildSeaDistanceField } from '../src/map/gen-helpers';
export { TerenBazowy } from '../src/types/hex';`, 'utf8');
esbuild.buildSync({
  entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: GRA, logLevel: 'silent',
});
const M = require(bundle);
try { fs.unlinkSync(entry); fs.unlinkSync(bundle); } catch { /* ok */ }

let passed = 0;
let failed = 0;
function assert(c, msg) {
  if (c) { passed++; console.log('PASS:', msg); } else { failed++; console.error('FAIL:', msg); }
}
function seededRand(seed0) {
  let seed = seed0;
  return () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
}
// Wyspa o ogólnym prostokącie [q0,q1]×[r0,r1] na planszy W×H (reszta = morze).
function island(W, H, q0, q1, r0, r1) {
  const hexes = {};
  for (let r = 0; r < H; r++) {
    for (let q = 0; q < W; q++) {
      const land = q >= q0 && q <= q1 && r >= r0 && r <= r1;
      hexes[`${q},${r}`] = { terenBazowy: land ? M.TerenBazowy.Laka : M.TerenBazowy.Morze, rzeka: { obecna: false, krawedzie: [] } };
    }
  }
  return hexes;
}

// 1. Jednostkowo: ścieżka źródło→ujście z ciałem łamiącym bufor od morza (źródło przy brzegu) NIE jest odrzucana,
// tylko skracana od źródła; ujście (ostatni heks) zostaje, wynik >= RIVER_TECH_MIN_LEN, ciało spełnia bufor.
{
  const hexes = island(20, 14, 2, 17, 2, 11);
  const sd = M.buildSeaDistanceField(hexes);
  // wzdłuż rzędu r=2 (brzeg) od q=3 do q=14, potem w głąb: ciało blisko morza łamie bufor.
  const p = [];
  for (let q = 3; q <= 14; q++) p.push({ q, r: 2 });
  for (let r = 3; r <= 6; r++) p.push({ q: 14, r });
  const fitted = M.fitMainPathToSeaBuffer(hexes, p, sd);
  assert(fitted !== null, 'fit: ścieżka łamiąca bufor nie jest odrzucana (wynik != null)');
  assert(fitted && fitted.length >= M.RIVER_TECH_MIN_LEN, `fit: wynik >= ${M.RIVER_TECH_MIN_LEN} pól (len=${fitted ? fitted.length : 0})`);
  const last = p[p.length - 1];
  assert(fitted && fitted[fitted.length - 1].q === last.q && fitted[fitted.length - 1].r === last.r, 'fit: ujście (ostatni heks) nietknięte');
  assert(fitted && fitted.length <= p.length && p.slice(p.length - fitted.length).every((c, i) => c.q === fitted[i].q && c.r === fitted[i].r),
    'fit: wynik to sufiks wejścia (skrócenie wyłącznie od źródła)');
  assert(M.fitMainPathToSeaBuffer(hexes, [p[0]], sd) === null, 'fit: ścieżka 1-polowa (poniżej minimum technicznego) → null');
}

// 2. Generator: lądy różnych kształtów i rozmiarów, 3 ziarna każdy (= 3 różne przebiegi losowań) — KAŻDY przebieg
// daje co najmniej jedną rzekę główną (długość może się różnić); licznik „kandydat bez rzeki” = 0.
{
  const shapes = [
    ['wyspa 10×10', () => island(14, 14, 2, 11, 2, 11), 14, 14],
    ['pas 20×4', () => island(26, 8, 3, 22, 2, 5), 26, 8],
    ['wyspa 12×8', () => island(18, 12, 3, 14, 2, 9), 18, 12],
    ['wyspa 20×16', () => island(26, 22, 3, 22, 3, 18), 26, 22],
  ];
  for (const [name, mk, W, H] of shapes) {
    const lens = [];
    let allHaveMain = true;
    let notCreatedOther = 0;
    let noRoom = 0;
    for (const seed of [1, 2, 3]) {
      M.getRiverMainOutcomeStats(true);
      const res = M.generateRivers(mk(), W, H, seededRand(seed), { riversTier: 'high' });
      const mains = res.paths.filter((_, i) => res.kinds[i] === 'main');
      if (mains.length < 1) allHaveMain = false;
      lens.push(mains.length ? Math.max(...mains.map((m) => m.length)) : 0);
      const st = M.getRiverMainOutcomeStats(true);
      notCreatedOther += st.notCreatedOther;
      noRoom += st.notCreatedNoRoom;
    }
    assert(allHaveMain, `${name}: każdy z 3 przebiegów (ziarna 1/2/3, DUŻO) daje rzekę główną; najdłuższe długości: ${lens.join('/')}`);
    assert(notCreatedOther === 0, `${name}: kandydat bez rzeki z INNEGO powodu niż brak miejsca na >= 2 pola = ${notCreatedOther} (oczekiwane 0; kandydaci bez miejsca: ${noRoom})`);
  }
}

// 3. Limit prób: jedna stała, żadna rzeka nie dostaje więcej prób niż stała.
{
  M.getRiverAttemptStats(true);
  M.generateRivers(island(26, 22, 3, 22, 3, 18), 26, 22, seededRand(5), { riversTier: 'high' });
  const a = M.getRiverAttemptStats(true);
  assert(a.mainTraceMax >= 1 && a.mainTraceMax <= M.RIVER_MAX_ATTEMPTS, `limit prób: główna ${a.mainTraceMax} ≤ RIVER_MAX_ATTEMPTS=${M.RIVER_MAX_ATTEMPTS}`);
  assert(a.treeBuildMax <= M.RIVER_MAX_ATTEMPTS, `limit prób: drzewo ${a.treeBuildMax} ≤ RIVER_MAX_ATTEMPTS=${M.RIVER_MAX_ATTEMPTS}`);
}

console.log(`\n${passed} pass / ${failed} fail`);
process.exit(failed ? 1 : 0);

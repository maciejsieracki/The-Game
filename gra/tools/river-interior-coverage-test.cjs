'use strict';
/**
 * R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1 (ECHO 2026-12-04: „Q56 a”): pokrycie wnętrz dużych lądów rzekami.
 *
 * Asercje (na mapach z river-interior-coverage-measure.cjs, rivers=high, udział lądu 0,3):
 *  A. limit odstępu ujść zachowany: 0 łamań na lądach 8+ (maxMouthGapForLandSize);
 *  B. cel pokrycia na „Kontynenty” 84×60 i „Ziemia” 168×120 (ziarna 42, 7, 777):
 *     odsetek lądu dalej niż 5 pól od rzeki ≤ 4% ORAZ średnia odległość pola lądu od rzeki ≤ 1,6;
 *  B3 (r3). DAWNY POZIOM: pokrycie ≥ dawny poziom (układ rzek z gry produkcyjnej dc4149b70, pomiar tym samym narzędziem,
 *     rivers=high, udział lądu 0,3) z tolerancją względną 10% (średnia ≤ dawna×1,1; odsetek >5 pól ≤ dawny×1,1 + 0,5 pp
 *     — 0,5 pp to luz bezwzględny, bo dawny odsetek bywa 0,00–0,07% (1 pole));
 *  C. determinizm: to samo ziarno dwa razy daje identyczny wynik (liczba ścieżek, pola rzek, metryki).
 *
 * Uruchomienie: node tools/river-interior-coverage-test.cjs   (wynik: „WYNIK: N pass / M fail”)
 */

const path = require('path');
const { spawnSync } = require('child_process');

const MEASURE = path.resolve(__dirname, 'river-interior-coverage-measure.cjs');
const GOAL_OVER5 = 0.04;
const GOAL_AVG = 1.6;

let pass = 0;
let fail = 0;
function check(ok, label, detail) {
  if (ok) { pass++; console.log(`PASS ${label}${detail ? ` (${detail})` : ''}`); }
  else { fail++; console.log(`FAIL ${label}${detail ? ` (${detail})` : ''}`); }
}

function measure(w, h, seed, typ) {
  const r = spawnSync(process.execPath, [MEASURE, String(w), String(h), String(seed), typ, '0.3', '1', 'CUR'], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  const line = (r.stdout || '').split('\n').find((l) => l.startsWith('{'));
  if (!line) throw new Error(`pomiar ${typ} ${w}x${h} ziarno ${seed} bez wyniku: ${(r.stderr || '').slice(0, 400)}`);
  return JSON.parse(line);
}

// DAWNY POZIOM (dc4149b70, ROBOCZA przed Q47/Q55; pomiar r2 narzędziem river-interior-coverage-measure.cjs, rivers=high, lądu 0,3).
// Klucz: `${typ}:${seed}` → { over5: ułamek lądu >5 pól od rzeki, avg: średnia odległość lądu od rzeki }.
const OLD_LEVEL = {
  'kontynenty:42': { over5: 0.0, avg: 0.755 },
  'kontynenty:7': { over5: 0.0, avg: 0.826 },
  'kontynenty:777': { over5: 0.0027, avg: 0.792 },
  'wyspy:42': { over5: 0.0119, avg: 0.910 },
  'wyspy:7': { over5: 0.0100, avg: 0.949 },
  'wyspy:777': { over5: 0.0007, avg: 0.906 },
  'ziemia:42': { over5: 0.0162, avg: 1.500 },
  'ziemia:7': { over5: 0.0244, avg: 1.525 },
  'ziemia:777': { over5: 0.0289, avg: 1.592 },
};
const TOL = 1.1;
const OVER5_SLACK = 0.005;

const SEEDS = [42, 7, 777];
const MAPS = [
  { typ: 'kontynenty', w: 84, h: 60 },
  { typ: 'wyspy', w: 84, h: 60 },
  { typ: 'ziemia', w: 168, h: 120 },
];

for (const m of MAPS) {
  for (const seed of SEEDS) {
    const row = measure(m.w, m.h, seed, m.typ);
    const tag = `${m.typ} ${m.w}x${m.h} ziarno ${seed}`;
    check(row.limitViolations === 0, `A ${tag}: łamania limitu ujść = 0`, `łamań ${row.limitViolations}`);
    // B1/B2 (informacyjne progi 4% / 1,6 z r1) — tylko Kontynenty i Ziemia, jak dotąd.
    if (m.typ !== 'wyspy') {
      check(row.pctOver5 <= GOAL_OVER5, `B1 ${tag}: lądu >5 pól od rzeki ≤ 4%`, `${(row.pctOver5 * 100).toFixed(2)}%`);
      check(row.avgDist <= GOAL_AVG, `B2 ${tag}: średnia odległość lądu od rzeki ≤ 1,6`, `${row.avgDist}`);
    }
    const old = OLD_LEVEL[`${m.typ}:${seed}`];
    check(row.avgDist <= old.avg * TOL, `B3a ${tag}: średnia ≤ dawna ${old.avg} ×1,1`, `${row.avgDist}`);
    check(row.pctOver5 <= old.over5 * TOL + OVER5_SLACK, `B3b ${tag}: lądu >5 pól ≤ dawny ${(old.over5 * 100).toFixed(2)}% ×1,1 + 0,5 pp`,
      `${(row.pctOver5 * 100).toFixed(2)}%`);
  }
}

{
  const a = measure(84, 60, 42, 'kontynenty');
  const b = measure(84, 60, 42, 'kontynenty');
  const same = a.paths === b.paths && a.riverHexes === b.riverHexes
    && a.avgDist === b.avgDist && a.pctOver5 === b.pctOver5
    && JSON.stringify(a.kinds) === JSON.stringify(b.kinds);
  check(same, 'C determinizm: kontynenty 84×60 ziarno 42 dwa biegi identyczne',
    `ścieżki ${a.paths}/${b.paths}, śr. ${a.avgDist}/${b.avgDist}`);
}

console.log(`WYNIK: ${pass} pass / ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);

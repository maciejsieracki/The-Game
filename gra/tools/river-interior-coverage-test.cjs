'use strict';
/**
 * R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1 (ECHO 2026-12-04: „Q56 a”): pokrycie wnętrz dużych lądów rzekami.
 *
 * Asercje (na mapach z river-interior-coverage-measure.cjs, rivers=high, udział lądu 0,3):
 *  A. limit odstępu ujść zachowany: 0 łamań na lądach 8+ (maxMouthGapForLandSize);
 *  B. cel pokrycia na „Kontynenty” 84×60 i „Ziemia” 168×120 (ziarna 42, 7, 777):
 *     odsetek lądu dalej niż 5 pól od rzeki ≤ 4% ORAZ średnia odległość pola lądu od rzeki ≤ 1,6;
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

const SEEDS = [42, 7, 777];
const MAPS = [
  { typ: 'kontynenty', w: 84, h: 60 },
  { typ: 'ziemia', w: 168, h: 120 },
];

for (const m of MAPS) {
  for (const seed of SEEDS) {
    const row = measure(m.w, m.h, seed, m.typ);
    const tag = `${m.typ} ${m.w}x${m.h} ziarno ${seed}`;
    check(row.limitViolations === 0, `A ${tag}: łamania limitu ujść = 0`, `łamań ${row.limitViolations}`);
    check(row.pctOver5 <= GOAL_OVER5, `B1 ${tag}: lądu >5 pól od rzeki ≤ 4%`, `${(row.pctOver5 * 100).toFixed(2)}%`);
    check(row.avgDist <= GOAL_AVG, `B2 ${tag}: średnia odległość lądu od rzeki ≤ 1,6`, `${row.avgDist}`);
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

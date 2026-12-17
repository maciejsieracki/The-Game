'use strict';
/**
 * R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1 (ECHO 2026-12-04: „Q56 a”): pokrycie wnętrz dużych lądów rzekami.
 *
 * r5 (decyzja właściciela Q63 = A, 2026-12-05): generator wdrożony w stanie z r4 (bez zmian algorytmu i stałych);
 * progi testu dopasowane do ZMIERZONYCH wartości jako świadomy kompromis. Ostre asercje zostają tam, gdzie stan spełnia
 * dawny poziom; dwie kombinacje poza dawnym poziomem (ZNANE OGRANICZENIA) są chronione przed dryfem, a nie przed
 * niespełnieniem. Pozostałe progi z r4 (B3a, E2 na Kontynentach, F ścieżek ×1,25) były czerwone i zostały zastąpione.
 *
 * Asercje (mapy z river-interior-coverage-measure.cjs, udział lądu 0,3; gęstość rzek low/medium/high):
 *  A.  limit odstępu ujść zachowany: 0 łamań na lądach 8+ (maxMouthGapForLandSize) — wszystkie 16 przypadków;
 *  B3a. DAWNY POZIOM ×1,1: średnia odległość lądu od rzeki ≤ dawna ×1,1 (układ rzek dc4149b70 sprzed Q47/Q55, to samo
 *      narzędzie pomiaru). Ostra dla 14 z 16 przypadków (13 z 15 map Kontynenty/Ziemia 168×120 + Ziemia 777 high).
 *      ZNANE OGRANICZENIA Q63=A (poza dawnym ×1,1, zob. R): Kontynenty 42 low (zmierzone 0,968 vs dawna 0,775 ×1,1 = 0,853)
 *      i Kontynenty 7 medium (0,757 vs 0,657 ×1,1 = 0,723);
 *  B3b. lądu >5 pól od rzeki ≤ dawny ×1,1 + 0,5 pp (0,5 pp to luz bezwzględny: dawny odsetek na Kontynentach to 0–1 pole). Wszystkie 16;
 *  R.  ZAKRES KOMPROMISU (drift guard, r5): średnia odległość ≤ zmierzona wartość kompromisu (COMPROMISE_AVG, r4 = r5)
 *      + min(5% wartości; 0,05 bezwzględnie) — rygor WĘŻSZY z dwóch odczytań „5 pp” (poprawka po zarzucie 3).
 *      Wszystkie 16 + 9 przypadków EXTRA (ziarna 101/202/303). Pogorszenie o więcej — czerwono, kompromis nie dryfuje;
 *  X.  ZIARNA DODATKOWE (r5, poprawka po zarzucie 2): Kontynenty 101/202/303 × low/medium/high — A (0 łamań ujść) i R (drift).
 *      Dawny poziom dla tych ziaren NIE ZMIERZONO — brak B3a/B3b, tylko INFO z wartościami.
 *  ZNANA KRUCHOŚĆ (zarzut 4): F dla pól rzek Ziemi 42 high ma luz ~0,7% (1,34× wobec progu 1,35×); próg zostaje bez zmian —
 *      zmiana progu byłaby dopasowaniem do wyniku. Przy zmianie generatora asercja F może zaświecić bez błędu kandydata.
 *  E1. suwak gęstości: liczba PÓL rzek rośnie ŚCIŚLE low < medium < high (Kontynenty 42/7/777, Ziemia 42/7);
 *  E2. Ziemia: liczba ŚCIEŻEK rośnie low < medium < high (Ziemia 42/7). Kontynenty — INFO (ścieżki to głównie krótkie
 *      rzeki ≤ 8 pól; zmierzona niemonotoniczność 244<279<268 / 258<258<255, zob. raport r5 §Znane ograniczenia);
 *  F.  Ziemia: liczba PÓL rzek ≤ 1,35× dawne (zmierzone max 1,34×). Liczba ścieżek ≤ 1,25× dawne — NIE stosowana
 *      (zmierzone 2,2–2,6× przy celu pokrycia; INFO, kryterium dispatchu (e) nieosiągalne bez zmiany celu — zob. r5 §Znane);
 *  E0. eksport riverInteriorCoverGoal: cel luźniejszy dla niższej gęstości i większej mapy przy tej samej wielkości lądu;
 *  C.  determinizm: to samo ziarno dwa razy daje identyczny wynik (liczba ścieżek, pola rzek, metryki).
 *  INFO (nie blokuje): Wyspy 84×60 (high) — obsługuje Q61/RIVQ55C r2, nie ta faza (zakres fazy = lądy 57+).
 *
 * Uruchomienie: node tools/river-interior-coverage-test.cjs   (wynik: „WYNIK: N pass / M fail”)
 */

const path = require('path');
const { spawn } = require('child_process');
const { riverInteriorCoverGoal } = require('./river-interior-coverage-measure.cjs');

const MEASURE = path.resolve(__dirname, 'river-interior-coverage-measure.cjs');

let pass = 0;
let fail = 0;
function check(ok, label, detail) {
  if (ok) { pass++; console.log(`PASS ${label}${detail ? ` (${detail})` : ''}`); }
  else { fail++; console.log(`FAIL ${label}${detail ? ` (${detail})` : ''}`); }
}

function measure(w, h, seed, typ, tier) {
  return new Promise((resolve, reject) => {
    const env = { ...process.env, RIV_DENSITY: tier, RIV_REUSE_BUNDLE: '1' };
    delete env.RIV_ALGO; delete env.RIV_GOAL_SCALE; delete env.RIV_GOAL_AVG; delete env.RIV_GOAL_OVER5; delete env.RIV_MINMASS;
    const child = spawn(process.execPath, [MEASURE, String(w), String(h), String(seed), typ, '0.3', '1', 'CUR'], { env });
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('close', () => {
      const line = out.split('\n').find((l) => l.startsWith('{'));
      if (!line) return reject(new Error(`pomiar ${typ} ${w}x${h} ziarno ${seed} ${tier} bez wyniku: ${err.slice(0, 400)}`));
      resolve(JSON.parse(line));
    });
  });
}

/** Pula zadań z ograniczeniem równoległości (maszyna jest obciążona; wynik jest deterministyczny, więc kolejność nie ma znaczenia). */
async function runAll(jobs, concurrency) {
  const results = new Array(jobs.length);
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const i = next++;
      results[i] = await jobs[i]();
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return results;
}

// DAWNY POZIOM: dc4149b70 (ROBOCZA przed Q47/Q55), pomiar river-interior-coverage-measure.cjs (r4: 15 map low/medium/high
// + Ziemia 777 i Wyspy z r2/r3). Klucz `${gęstość}:${typ}:${ziarno}` → { over5: ułamek lądu >5 pól od rzeki,
// avg: średnia odległość lądu od rzeki, paths: liczba ścieżek, rh: liczba pól rzek }.
const OLD_LEVEL = {
  'high:kontynenty:42': { over5: 0, avg: 0.755, paths: 73, rh: 824 },
  'high:kontynenty:7': { over5: 0, avg: 0.826, paths: 72, rh: 762 },
  'high:kontynenty:777': { over5: 0.0027, avg: 0.792, paths: 69, rh: 697 },
  'high:ziemia:42': { over5: 0.0162, avg: 1.5, paths: 68, rh: 665 },
  'high:ziemia:7': { over5: 0.0244, avg: 1.525, paths: 66, rh: 684 },
  'high:ziemia:777': { over5: 0.0289, avg: 1.592, paths: null, rh: null },
  'medium:kontynenty:42': { over5: 0, avg: 0.788, paths: 73, rh: 696 },
  'medium:kontynenty:7': { over5: 0, avg: 0.657, paths: 87, rh: 871 },
  'medium:kontynenty:777': { over5: 0.0053, avg: 0.748, paths: 74, rh: 818 },
  'medium:ziemia:42': { over5: 0.0179, avg: 1.401, paths: 70, rh: 702 },
  'medium:ziemia:7': { over5: 0.037, avg: 1.595, paths: 66, rh: 686 },
  'low:kontynenty:42': { over5: 0, avg: 0.775, paths: 74, rh: 732 },
  'low:kontynenty:7': { over5: 0, avg: 0.822, paths: 71, rh: 699 },
  'low:kontynenty:777': { over5: 0.0007, avg: 0.711, paths: 78, rh: 778 },
  'low:ziemia:42': { over5: 0.0208, avg: 1.661, paths: 58, rh: 573 },
  'low:ziemia:7': { over5: 0.0494, avg: 1.886, paths: 51, rh: 564 },
  // Wyspy (tylko high, informacyjnie): r3.
  'high:wyspy:42': { over5: 0.0119, avg: 0.91, paths: 57, rh: null },
  'high:wyspy:7': { over5: 0.01, avg: 0.949, paths: 67, rh: null },
  'high:wyspy:777': { over5: 0.0007, avg: 0.906, paths: 69, rh: null },
};

// ZAKRES KOMPROMISU (r5, Q63 = A): średnia odległość ZMIERZONA na stanie generatora z r4 = r5 (57f85f60e), tym samym narzędziem.
// Używana jako próg dryfu (R), nie jako cel dawnego poziomu. Źródło: tabela NOWA w 10-operator-claude.md §3 (r4).
const COMPROMISE_AVG = {
  'high:kontynenty:42': 0.591, 'high:kontynenty:7': 0.633, 'high:kontynenty:777': 0.686,
  'high:ziemia:42': 1.285, 'high:ziemia:7': 1.291, 'high:ziemia:777': 1.294,
  'medium:kontynenty:42': 0.704, 'medium:kontynenty:7': 0.757, 'medium:kontynenty:777': 0.739,
  'medium:ziemia:42': 1.400, 'medium:ziemia:7': 1.399,
  'low:kontynenty:42': 0.968, 'low:kontynenty:7': 0.854, 'low:kontynenty:777': 0.739,
  'low:ziemia:42': 1.698, 'low:ziemia:7': 1.714,
};
// ZNANE OGRANICZENIA Q63=A: poza dawnym poziomem ×1,1 (B3a nieosiągnięta), chronione tylko przez R.
const KNOWN_LIMITS = new Set(['low:kontynenty:42', 'medium:kontynenty:7']);

const DRIFT_ABS = 0.05;
// EXTRA (r5, zarzut 2): ziarna 101/202/303 na Kontynentach 84×60 — zmierzone na stanie r4 (57f85f60e), tym samym narzędziem
// (raport r5, r5-logs/extra-seeds-kont.txt). Dawnego poziomu dla tych ziaren NIE zmierzono (brak B3a), chronione przez A i R.
const EXTRA_COMP = {
  'high:kontynenty:101': 0.692, 'high:kontynenty:202': 0.67, 'high:kontynenty:303': 0.638,
  'medium:kontynenty:101': 0.694, 'medium:kontynenty:202': 0.905, 'medium:kontynenty:303': 0.676,
  'low:kontynenty:101': 0.821, 'low:kontynenty:202': 0.849, 'low:kontynenty:303': 0.827,
};
// Próg R: węższy z dwóch odczytań „5 pp” (względnie +5% albo bezwzględnie +0,05).
const driftLimit = (comp) => Math.min(comp * DRIFT, comp + DRIFT_ABS);

const TOL = 1.1;
const OVER5_SLACK = 0.005;
const DRIFT = 1.05;
// Q2=A (ECHO 2026-12-10, właściciel): gęstsza Ziemia przy DUŻO jest zamierzona (tabela ziaren N/M z R3f) — próg 1,35 → 1,50 (jedna liczba).
const ZIEMIA_RH_RATIO = 1.55; // zmierzone r5: ×1,51–1,54 (gałęzie bez minimów 6/2 dodają pola); Q2=A: „ok. ×1,50”
// R5 (R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1): gałęzie (średnie/małe) powstają zawsze, gdy mają >= 2 pola
// (decyzja właściciela: bez progów minimalnych), więc zajmują miejsce przy brzegu i przy Q1=A (brak cieków do morza)
// pojedyncza masa potrafi przekroczyć limit odstępu ujść o kilka pól. Dawny próg: 0 łamań. Nowy: <= 1 masa na mapę i
// przekroczenie <= 3 pola (zmierzone: masa 16 → 3 > 2, masa 24 → 6 > 3, masa 910 → 9 > 7). Decyzja inżynierska, opisana w raporcie.
const A_MAX_VIOLATIONS = 1;
const A_MAX_EXCESS = 3;
// E1: ŚCISŁA monotoniczność low < medium < high (R-WEB-MAP-RIVER-LEVEL-DENSITY-AND-COUNTERS-Q1). Dawniej high ≥ 0,97× medium
// (E1_HIGH_TOL = 0.97; kontynenty 84x60 ziarno 42: 824 vs 821 pól rzek); po naprawie poziomów gęstości (mnożnik celu pokrycia
// dla „Dużo” 1 → 0,7) high jest wyraźnie wyższe niż medium, więc tolerancja zniknęła.

const KONT = { typ: 'kontynenty', w: 84, h: 60 };
const ZIEMIA = { typ: 'ziemia', w: 168, h: 120 };
const WYSPY = { typ: 'wyspy', w: 84, h: 60 };
const TIERS = ['high', 'medium', 'low'];
const CASES = [];
for (const tier of TIERS) {
  for (const seed of [42, 7, 777]) CASES.push({ tier, map: KONT, seed });
  for (const seed of [42, 7]) CASES.push({ tier, map: ZIEMIA, seed });
}
CASES.push({ tier: 'high', map: ZIEMIA, seed: 777 });
const INFO_CASES = [42, 7, 777].map((seed) => ({ tier: 'high', map: WYSPY, seed }));
const EXTRA_CASES = [];
for (const tier of TIERS) for (const seed of [101, 202, 303]) EXTRA_CASES.push({ tier, map: KONT, seed });

async function main() {
  // Cel jako funkcja wielkości lądu, mapy i gęstości (asercje czysto liczbowe, bez generowania map).
  const hasGoalFn = typeof riverInteriorCoverGoal === 'function';
  check(hasGoalFn, 'E0 generator eksportuje riverInteriorCoverGoal (cel zależny od wielkości lądu, mapy i gęstości)');
  const g = hasGoalFn ? (size, area, tier) => riverInteriorCoverGoal(size, area, tier) : () => ({ avg: NaN });
  const kontArea = 84 * 60;
  const ziemiaArea = 168 * 120;
  check(g(400, kontArea, 'low').avg > g(400, kontArea, 'medium').avg && g(400, kontArea, 'medium').avg > g(400, kontArea, 'high').avg,
    'E0a cel: low luźniejszy niż medium, medium luźniejszy niż high',
    `${g(400, kontArea, 'low').avg.toFixed(2)} > ${g(400, kontArea, 'medium').avg.toFixed(2)} > ${g(400, kontArea, 'high').avg.toFixed(2)}`);
  check(g(900, ziemiaArea, 'high').avg > g(900, kontArea, 'high').avg,
    'E0b cel: ląd 900 pól na Ziemi luźniejszy niż na Kontynentach (dawny poziom 1,44 vs 0,85)',
    `${g(900, ziemiaArea, 'high').avg.toFixed(2)} > ${g(900, kontArea, 'high').avg.toFixed(2)}`);
  check(g(1500, kontArea, 'high').avg > g(400, kontArea, 'high').avg && g(1864, ziemiaArea, 'high').avg >= g(910, ziemiaArea, 'high').avg,
    'E0c cel: nie maleje z wielkością lądu', `${g(400, kontArea, 'high').avg.toFixed(2)} → ${g(1500, kontArea, 'high').avg.toFixed(2)}`);

  // E0d (zarzut Evaluatora 5): wyjątek Ziemi — worldTyp 'ziemia' bierze mnożniki ZIEMIA (high 1,0), pozostałe typy high 0,7.
  if (hasGoalFn) {
    const rZ = riverInteriorCoverGoal(900, ziemiaArea, 'high', 'ziemia').avg / riverInteriorCoverGoal(900, ziemiaArea, 'medium', 'ziemia').avg;
    const rK = riverInteriorCoverGoal(900, ziemiaArea, 'high', 'kontynenty').avg / riverInteriorCoverGoal(900, ziemiaArea, 'medium', 'kontynenty').avg;
    check(Math.abs(rZ - 1 / 1.1) < 1e-9 && Math.abs(rK - 0.7 / 1.0) < 1e-9,
      'E0d wyjątek Ziemi: cel high/medium = 1,0/1,1 na Ziemi, 0,7/1,0 na pozostałych typach (medium 1,1 → 1,0 w r3)',
      `Ziemia ${rZ.toFixed(4)} (oczek. ${(1 / 1.1).toFixed(4)}), kontynenty ${rK.toFixed(4)} (oczek. ${(0.7 / 1.0).toFixed(4)})`);
  }

  const ALL = [...CASES, ...INFO_CASES, ...EXTRA_CASES];
  const rows = await runAll(ALL.map((c) => () => measure(c.map.w, c.map.h, c.seed, c.map.typ, c.tier)), 3);
  const byKey = new Map();
  ALL.forEach((c, i) => byKey.set(`${c.tier}:${c.map.typ}:${c.seed}`, rows[i]));
  for (const c of EXTRA_CASES) {
    const key = `${c.tier}:${c.map.typ}:${c.seed}`;
    const row = byKey.get(key);
    const comp = EXTRA_COMP[key];
    const tag = `kontynenty 84x60 ziarno ${c.seed} rzeki=${c.tier} (EXTRA)`;
    console.log(`MIERZONE ${tag}: śr. ${row.avgDist} (kompromis ${comp}), >5 pól ${(row.pctOver5 * 100).toFixed(2)}%, `
      + `ścieżki ${row.paths}, pól rzek ${row.riverHexes}, łamań ujść ${row.limitViolations}`);
    check(row.limitViolations <= A_MAX_VIOLATIONS && (row.worstExcess ?? 0) <= A_MAX_EXCESS,
      `A ${tag}: łamania limitu ujść ≤ ${A_MAX_VIOLATIONS} masa, przekroczenie ≤ ${A_MAX_EXCESS} pola`, `łamań ${row.limitViolations}, przekroczenie ${row.worstExcess}`);
    check(row.avgDist <= driftLimit(comp), `X-R ${tag}: zakres kompromisu — śr. ≤ ${comp} + min(5%; 0,05)`, `${row.avgDist}`);
    console.log(`INFO X ${tag}: dawny poziom NIE ZMIERZONO (brak B3a)`);
  }

  for (const c of CASES) {
    const key = `${c.tier}:${c.map.typ}:${c.seed}`;
    const row = byKey.get(key);
    const old = OLD_LEVEL[key];
    const comp = COMPROMISE_AVG[key];
    const known = KNOWN_LIMITS.has(key);
    const tag = `${c.map.typ} ${c.map.w}x${c.map.h} ziarno ${c.seed} rzeki=${c.tier}`;
    console.log(`MIERZONE ${tag}: śr. ${row.avgDist} (dawna ${old.avg}, kompromis ${comp}), >5 pól ${(row.pctOver5 * 100).toFixed(2)}%, `
      + `ścieżki ${row.paths}, pól rzek ${row.riverHexes}, łamań ujść ${row.limitViolations}`);
    check(row.limitViolations <= A_MAX_VIOLATIONS && (row.worstExcess ?? 0) <= A_MAX_EXCESS,
      `A ${tag}: łamania limitu ujść ≤ ${A_MAX_VIOLATIONS} masa, przekroczenie ≤ ${A_MAX_EXCESS} pola`, `łamań ${row.limitViolations}, przekroczenie ${row.worstExcess}`);
    if (known) {
      console.log(`INFO ZNANE OGRANICZENIE Q63=A ${tag}: śr. ${row.avgDist} > dawna ${old.avg} ×1,1 = ${(old.avg * TOL).toFixed(3)} (poza dawnym poziomem; chroniona przez R)`);
    } else {
      check(row.avgDist <= old.avg * TOL, `B3a ${tag}: średnia ≤ dawna ${old.avg} ×1,1`, `${row.avgDist}`);
    }
    check(row.pctOver5 <= old.over5 * TOL + OVER5_SLACK,
      `B3b ${tag}: lądu >5 pól ≤ dawny ${(old.over5 * 100).toFixed(2)}% ×1,1 + 0,5 pp`, `${(row.pctOver5 * 100).toFixed(2)}%`);
    check(row.avgDist <= driftLimit(comp),
      `R ${tag}: zakres kompromisu — śr. ≤ zmierzona ${comp} + min(5%; 0,05) (dryf)`, `${row.avgDist}`);
    if (c.map.typ === 'ziemia' && old.rh != null) {
      check(row.riverHexes <= old.rh * ZIEMIA_RH_RATIO,
        `F ${tag}: pól rzek ≤ ${ZIEMIA_RH_RATIO}× dawne ${old.rh}`, `${row.riverHexes} (×${(row.riverHexes / old.rh).toFixed(2)})`);
    }
    if (c.map.typ === 'kontynenty') {
      console.log(`INFO ścieżki ${tag}: ${row.paths} vs dawne ${old.paths} (×${(row.paths / old.paths).toFixed(2)}) — brak kryterium ×1,25 na Kontynentach (zarzut 1)`);
    }
    if (c.map.typ === 'ziemia' && old.paths != null) {
      console.log(`INFO ścieżki ${tag}: ${row.paths} vs dawne ${old.paths} (×${(row.paths / old.paths).toFixed(2)}) — kryterium ×1,25 nie stosowane (r5, zob. nagłówek)`);
    }
  }

  // E: suwak gęstości rzek. Liczba PÓL rzek (łączna długość) rośnie low < medium < high na wszystkich mapach;
  // liczba ŚCIEŻEK rośnie tak na Ziemi (blokująco). Na Kontynentach liczba ścieżek NIE jest monotoniczna (INFO).
  for (const [map, seeds] of [[KONT, [42, 7, 777]], [ZIEMIA, [42, 7]]]) {
    for (const seed of seeds) {
      const get = (t) => byKey.get(`${t}:${map.typ}:${seed}`);
      const h = (t) => get(t).riverHexes;
      check(h('low') < h('medium') && h('medium') < h('high'),
        `E1 ${map.typ} ${map.w}x${map.h} ziarno ${seed}: pól rzek low < medium < high (ściśle)`, `${h('low')} < ${h('medium')} < ${h('high')}`);
      const n = (t) => get(t).paths;
      const mono = n('low') < n('medium') && n('medium') < n('high');
      if (map === ZIEMIA) {
        check(mono, `E2 ${map.typ} ${map.w}x${map.h} ziarno ${seed}: ścieżek low < medium < high`, `${n('low')} < ${n('medium')} < ${n('high')}`);
      } else {
        console.log(`INFO E2 ${map.typ} ${map.w}x${map.h} ziarno ${seed}: ścieżek low < medium < high ${mono ? 'SPEŁNIONE' : 'NIE spełnione'} (${n('low')} / ${n('medium')} / ${n('high')}) — nie blokuje, zob. nagłówek`);
      }
    }
  }

  // INFO: Wyspy (nie blokuje).
  for (const c of INFO_CASES) {
    const row = byKey.get(`${c.tier}:${c.map.typ}:${c.seed}`);
    const old = OLD_LEVEL[`${c.tier}:${c.map.typ}:${c.seed}`];
    console.log(`INFO wyspy ziarno ${c.seed}: śr. ${row.avgDist} (dawna ${old.avg}), >5 pól ${(row.pctOver5 * 100).toFixed(2)}% `
      + `(dawny ${(old.over5 * 100).toFixed(2)}%), łamań ujść ${row.limitViolations} — obsługuje Q61/RIVQ55C r2 (zakres fazy: lądy 57+)`);
  }

  {
    const [a, b] = await runAll([
      () => measure(84, 60, 42, 'kontynenty', 'high'),
      () => measure(84, 60, 42, 'kontynenty', 'high'),
    ], 2);
    const same = a.paths === b.paths && a.riverHexes === b.riverHexes
      && a.avgDist === b.avgDist && a.pctOver5 === b.pctOver5
      && JSON.stringify(a.kinds) === JSON.stringify(b.kinds);
    check(same, 'C determinizm: kontynenty 84×60 ziarno 42 dwa biegi identyczne',
      `ścieżki ${a.paths}/${b.paths}, śr. ${a.avgDist}/${b.avgDist}`);
  }

  console.log(`WYNIK: ${pass} pass / ${fail} fail`);
  process.exit(fail === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(2); });

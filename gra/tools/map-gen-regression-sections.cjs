'use strict';
/**
 * R-WEB-MAPGEN-REGRESSION-SPLIT-SEEDFIX-Q1: podział map-gen-regression-test.cjs na sekcje.
 * Każda sekcja uruchamiana osobno (cel: <10 min na tej maszynie). Progi i asercje IDENTYCZNE
 * z oryginałem map-gen-regression-test.cjs (oryginał nietknięty). Sekcja `metryki` nie ma
 * asercji — tylko wypisuje rozrzut metryk generatora (JSON) do porównania baza vs kandydat.
 *
 * Sekcje: kontrakt, czasy, determinizm, pangea, chat-skarby,
 *   rzeki-sciezki:<medium|high>:<typ>, siec-doplywy:<medium|high>:<typ>, metryki:<typ>
 *   (typ: kontynenty|pangea|wyspy|ziemia; metryki: kontynenty|pangea).
 * Użycie:
 *   node gra/tools/map-gen-regression-sections.cjs --list
 *   node gra/tools/map-gen-regression-sections.cjs <sekcja> [<sekcja> ...]
 *   SECTION=<sekcja> node gra/tools/map-gen-regression-sections.cjs
 * Exit code: 0 = brak twardych naruszeń w wybranych sekcjach, 1 = są naruszenia.
 * Ostrzeżenia czasu (WARN) nie zmieniają exit code (jak w oryginale).
 */

const fs = require('fs');
const path = require('path');

/** R-MAPGEN-KOLEJNOSC-Q3=A (2026-07-27): jakość reliefu > czas; wieloetapowy floor zostaje. */
const STANDARD_GEN_MS_LIMIT = 7000;
const DUZY_GEN_MS_LIMIT = 15000;

function assessMapgenRun({ standardMs, duzyMs, hardFailures }) {
  const timeChecks = [
    { label: 'standard', elapsedMs: standardMs, limitMs: STANDARD_GEN_MS_LIMIT },
    { label: 'duża', elapsedMs: duzyMs, limitMs: DUZY_GEN_MS_LIMIT },
  ].map((check) => ({
    ...check,
    withinLimit: check.elapsedMs < check.limitMs,
    status: check.elapsedMs < check.limitMs ? 'PASS' : 'WARN',
  }));
  return {
    timeChecks,
    warningCount: timeChecks.filter((check) => !check.withinLimit).length,
    hardFailures,
    exitCode: hardFailures === 0 ? 0 : 1,
  };
}

function runThresholdContractTest() {
  const timingOnly = assessMapgenRun({
    standardMs: STANDARD_GEN_MS_LIMIT + 1,
    duzyMs: DUZY_GEN_MS_LIMIT + 1,
    hardFailures: 0,
  });
  if (timingOnly.exitCode !== 0 || timingOnly.warningCount !== 2
    || timingOnly.timeChecks.some((check) => check.status !== 'WARN')) {
    throw new Error('FAIL: przekroczenie czasu nie może zmieniać exit code na 1');
  }
  console.log('PASS: mutacja czasu ponad próg → WARN, exit 0');

  const correctnessMutation = assessMapgenRun({
    standardMs: 0,
    duzyMs: 0,
    hardFailures: 1,
  });
  if (correctnessMutation.exitCode !== 1) {
    throw new Error('FAIL: mutacja poprawności musi kończyć się exit 1');
  }
  console.log('PASS: mutacja poprawności → FAIL, exit 1');
  return 0;
}

const GRA = path.resolve(__dirname, '..');
const ENTRY = path.join(__dirname, `.map-gen-sections-entry-${process.pid}.ts`);
const BUNDLE = path.join(__dirname, `.map-gen-sections-bundle-${process.pid}.cjs`);

let M = null;
function loadBundle() {
  if (M) return M;
  const esbuild = require('esbuild');
  fs.writeFileSync(
    ENTRY,
    `export { generujSwiat } from '../src/map/generator';
export { pathEndsAtSea, pathReachesRealSea, pathHasValidRiverOutlet, verifyRiverNetworkConnectivity, checkTributaryJunctions, groupLandMassKeys } from '../src/map/gen-helpers';
export { expectedStartCityCount, targetVillageHutCount } from '../src/map/villages';
export { defaultCivTypesFromMapLabel, defaultMiastaPanstwaFromMapLabel } from '../src/map/newGameMapDefaults';
export { TerenBazowy } from '../src/types/hex';
export { isWaterTerrain } from '../src/units/setup';`,
    'utf8',
  );
  esbuild.buildSync({
    entryPoints: [ENTRY],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node18',
    outfile: BUNDLE,
    absWorkingDir: GRA,
    loader: { '.ts': 'ts', '.json': 'json' },
    logLevel: 'silent',
  });
  M = require(BUNDLE);
  return M;
}

function cleanupBundle() {
  for (const f of [ENTRY, BUNDLE]) {
    try { fs.unlinkSync(f); } catch (_) { /* brak pliku = OK */ }
  }
}

const SEEDS = [42, 123, 777, 7, 2026];
const TYPES = ['kontynenty', 'pangea', 'wyspy', 'ziemia'];
const DENSITY = {
  rivers: 'medium',
  forest: 'medium',
  desert: 'medium',
  relief: 'medium',
};
// ZADANIE 2 (2026-07-20): rivers:'high' — druga konfiguracja rzek.
const DENSITY_RIVERS_HIGH = { ...DENSITY, rivers: 'high' };

function hexHash(hexes) {
  const keys = Object.keys(hexes).sort();
  let h = 0;
  for (const k of keys) {
    const hex = hexes[k];
    const s = `${k}:${hex.terenBazowy}:${hex.nakladka ?? ''}`;
    for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(16);
}

function countBadRiverPaths(map) {
  const W = map.szerokoscQ;
  const H = map.wysokoscR;
  let badOutlet = 0;
  let badReal = 0;
  let totalMain = 0;
  for (let i = 0; i < map.riverPaths.length; i++) {
    const p = map.riverPaths[i];
    const subPaths = map.riverPaths.slice(0, i);
    const subKinds = map.riverPathKinds?.slice(0, i) ?? [];
    if (!p?.length) {
      badOutlet++;
      continue;
    }
    if (!M.pathHasValidRiverOutlet(map.hexes, p, subPaths, subKinds, W, H)) badOutlet++;
    if (map.riverPathKinds?.[i] === 'main') {
      totalMain++;
      if (!M.pathReachesRealSea(map.hexes, p, W, H)) badReal++;
    }
  }
  return { badOutlet, badReal, totalMain, totalPaths: map.riverPaths.length };
}

const PANGEA_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
function pangeaShapeMetrics(map) {
  const hexes = map.hexes;
  const masses = M.groupLandMassKeys(hexes);
  const landKeys = masses.flat();
  const landCount = landKeys.length;
  if (landCount === 0) return { massCount: 0, dominantRatio: 0, bboxFill: 0, coastRatio: 0, landCount: 0 };
  let qMin = Infinity, qMax = -Infinity, rMin = Infinity, rMax = -Infinity;
  let coast = 0;
  for (const k of landKeys) {
    const [q, r] = k.split(',').map(Number);
    qMin = Math.min(qMin, q); qMax = Math.max(qMax, q);
    rMin = Math.min(rMin, r); rMax = Math.max(rMax, r);
    for (const [dq, dr] of PANGEA_DIRS) {
      const nh = hexes[`${q + dq},${r + dr}`];
      if (!nh || M.isWaterTerrain(nh.terenBazowy)) { coast++; break; }
    }
  }
  const bboxArea = (qMax - qMin + 1) * (rMax - rMin + 1);
  const massSizes = masses.map((m) => m.length).sort((a, b) => b - a);
  return {
    massCount: masses.length,
    dominantRatio: massSizes[0] / landCount,
    bboxFill: landCount / bboxArea,
    coastRatio: coast / Math.sqrt(landCount),
    landCount,
  };
}

function countVillages(map) {
  let n = 0;
  for (const hex of Object.values(map.hexes)) {
    if (hex.wioska?.istnieje) n++;
  }
  return n;
}

// ---------- sekcje ----------

function sekcjaCzasy(density = DENSITY) {
  const bench = (rozmiar, label) => {
    const t0 = Date.now();
    M.generujSwiat(42, rozmiar, 'kontynenty', { worldDensity: density });
    const ms = Date.now() - t0;
    console.log(`  ${label}: ${(ms / 1000).toFixed(2)}s`);
    return ms;
  };
  console.log(`=== Czasy generacji (seed 42, kontynenty, rivers=${density.rivers}) ===`);
  const tMaly = bench('maly', 'mała (108×74)');
  const tStd = bench('standardowy', 'standardowa (168×120)');
  const tDuzy = bench('duzy', 'duża (240×168)');
  const timing = assessMapgenRun({ standardMs: tStd, duzyMs: tDuzy, hardFailures: 0 });
  const [standardTimeCheck, duzyTimeCheck] = timing.timeChecks;
  console.log(`\n=== AC czasu ===`);
  console.log(`  standard <${STANDARD_GEN_MS_LIMIT / 1000}s: ${standardTimeCheck.status} (${(tStd / 1000).toFixed(2)}s)`);
  console.log(`  duża <${DUZY_GEN_MS_LIMIT / 1000}s: ${duzyTimeCheck.status} (${(tDuzy / 1000).toFixed(2)}s)`);
  console.log(`  (mała ${(tMaly / 1000).toFixed(2)}s — informacyjnie)`);
  console.log(`  ostrzeżenia wydajności: ${timing.warningCount}`);
  return { fails: 0, warnings: timing.warningCount, extra: { tMaly, tStd, tDuzy } };
}

// Sekcja `rzeki-sciezki:<rivers>:<typ>` — 5 seedów, mała mapa (ta sama asercja co w oryginale).
function sekcjaRzekiSciezki(density, typ) {
  let fail = 0;
  let totalBad = 0;
  let totalBadReal = 0;
  let totalMain = 0;
  let totalPaths = 0;
  console.log(`=== Rzeki bez ujścia (5 seedów × typ=${typ} × rivers=${density.rivers}, mała mapa) ===`);
  for (const seed of SEEDS) {
    const map = M.generujSwiat(seed, 'maly', typ, { worldDensity: density });
    const { badOutlet, badReal, totalMain: tm, totalPaths: tp } = countBadRiverPaths(map);
    totalBad += badOutlet;
    totalBadReal += badReal;
    totalMain += tm;
    totalPaths += tp;
    if (badOutlet > 0 || badReal > 0) {
      fail++;
      console.error(
        `FAIL seed=${seed} typ=${typ} rivers=${density.rivers}: ${badOutlet}/${tp} bez ujścia, `
        + `${badReal}/${tm} main bez REALNEGO morza`,
      );
    }
  }
  console.log(`Trasy OK (ujście morze lub rzeka): ${totalPaths - totalBad}/${totalPaths}`);
  console.log(`Główne rzeki OK (REALNE morze): ${totalMain - totalBadReal}/${totalMain} (${fail} przypadków fail)`);
  console.log(`  0 tras bez ujścia: ${totalBad === 0 ? 'PASS' : 'FAIL'} (${totalBad} złych)`);
  console.log(`  0 main bez REALNEGO morza: ${totalBadReal === 0 ? 'PASS' : 'FAIL'} (${totalBadReal} złych)`);
  return { fails: fail, warnings: 0, extra: { totalPaths, totalBad, totalMain, totalBadReal } };
}

// Sekcja `siec-doplywy:<rivers>:<typ>` — 5 seedów, standardowa mapa (ta sama asercja co w oryginale).
function sekcjaSiecDoplywy(density, typ, seeds = SEEDS) {
  let fail = 0;
  let netOrphans = 0;
  let tribJunctionFails = 0;
  console.log(`\n=== Sieć rzek + dopływy (seedy ${seeds.join(',')} × typ=${typ} × rivers=${density.rivers}, standardowy) ===`);
  for (const seed of seeds) {
    const map = M.generujSwiat(seed, 'standardowy', typ, { worldDensity: density });
    const W = map.szerokoscQ;
    const H = map.wysokoscR;
    const paths = map.riverPaths ?? [];
    const kinds = map.riverPathKinds ?? [];
    const net = M.verifyRiverNetworkConnectivity(map.hexes, paths, kinds, W, H);
    const j = M.checkTributaryJunctions(paths, kinds, map.hexes, W, H);
    netOrphans += net.orphanCount;
    tribJunctionFails += j.violations;
    if (net.orphanCount > 0 || !j.ok) {
      fail++;
      console.error(
        `FAIL seed=${seed} typ=${typ} rivers=${density.rivers}: orphans=${net.orphanCount} `
        + `tribJunction=${j.violations} (${j.firstFail ?? 'ok'})`,
      );
    }
  }
  console.log(`  0 sierot w sieci: ${netOrphans === 0 ? 'PASS' : 'FAIL'} (${netOrphans} hex)`);
  console.log(`  dopływy domknięte (junction): ${tribJunctionFails === 0 ? 'PASS' : 'FAIL'} (${tribJunctionFails} naruszeń)`);
  return { fails: fail, warnings: 0, extra: { netOrphans, tribJunctionFails } };
}

function sekcjaDeterminizm(density = DENSITY) {
  console.log(`\n=== Determinizm (seed 42, standardowy, kontynenty ×2, rivers=${density.rivers}) ===`);
  const a = M.generujSwiat(42, 'standardowy', 'kontynenty', { worldDensity: density });
  const b = M.generujSwiat(42, 'standardowy', 'kontynenty', { worldDensity: density });
  const ha = hexHash(a.hexes);
  const hb = hexHash(b.hexes);
  const detOk = ha === hb;
  console.log(`  hash A=${ha} B=${hb} → ${detOk ? 'IDENTYCZNY' : 'RÓŻNY'}`);
  console.log(`  determinizm: ${detOk ? 'PASS' : 'FAIL'}`);
  return { fails: detOk ? 0 : 1, warnings: 0, extra: { hashA: ha, hashB: hb } };
}

function sekcjaPangea(density = DENSITY) {
  let pangeaShapeFail = 0;
  console.log(`\n=== Pangea nieregularna (FALA 187, 5 seedów standardowy, rivers=${density.rivers}) ===`);
  for (const seed of SEEDS) {
    const pmap = M.generujSwiat(seed, 'standardowy', 'pangea', { worldDensity: density });
    const pm = pangeaShapeMetrics(pmap);
    const ok = pm.massCount === 1 && pm.dominantRatio >= 0.97
      && pm.bboxFill < 0.87 && pm.coastRatio > 3.72;
    if (!ok) {
      pangeaShapeFail++;
      console.error(
        `FAIL seed=${seed}: masy=${pm.massCount} dom=${pm.dominantRatio.toFixed(3)} `
        + `bboxFill=${pm.bboxFill.toFixed(3)} coast/√A=${pm.coastRatio.toFixed(3)}`,
      );
    }
  }
  console.log(`  1 masa + nieregularny obrys: ${pangeaShapeFail === 0 ? 'PASS' : 'FAIL'} (${pangeaShapeFail} fail)`);
  return { fails: pangeaShapeFail, warnings: 0, extra: {} };
}

function sekcjaChatSkarby(density = DENSITY) {
  let fail = 0;
  console.log('\n=== Chat ze skarbami (miasta x trudnosc) ===');
  const stdLabel = 'Standardowy';
  const stdTypes = M.defaultCivTypesFromMapLabel(stdLabel);
  const stdStates = M.defaultMiastaPanstwaFromMapLabel(stdLabel);
  const stdCities = M.expectedStartCityCount(stdTypes, stdStates);
  const stdTargetNormal = M.targetVillageHutCount(stdCities, 'normal');
  const mapVillages = M.generujSwiat(42, 'standardowy', 'kontynenty', {
    worldDensity: density,
    mapSizeMenuLabel: stdLabel,
    difficulty: 'normal',
    civTypesCount: stdTypes,
    cityStatesCount: stdStates,
  });
  const placed = countVillages(mapVillages);
  console.log(`  miasta=${stdCities} typow=${stdTypes} panstw=${stdStates} -> target=${stdTargetNormal}, placed=${placed}`);
  const example10 = M.expectedStartCityCount(1, 10);
  const example10Target = M.targetVillageHutCount(example10, 'normal');
  console.log(`  przyklad 1 typ + 10 panstw Normal -> ${example10Target} chat (${example10} miast): ${example10Target === 22 ? 'PASS' : 'FAIL'}`);
  if (example10Target !== 22) fail++;
  const example8 = M.targetVillageHutCount(8, 'normal');
  console.log(`  przyklad 8 miast Normal -> ${example8} chat: ${example8 === 16 ? 'PASS' : 'FAIL'}`);
  if (example8 !== 16) fail++;
  const minPlaced = Math.floor(stdTargetNormal * 0.9);
  const villageOk = placed >= minPlaced && placed <= stdTargetNormal;
  console.log(`  spawn chat (${minPlaced}..${stdTargetNormal}): ${villageOk ? 'PASS' : 'FAIL'}`);
  if (!villageOk) fail++;
  return { fails: fail, warnings: 0, extra: { stdCities, stdTargetNormal, placed } };
}

// Sekcja pomiarowa (bez asercji): rozrzut metryk generatora na 5 ziarnach, standard + pangea.
// Sekcja pomiarowa `metryki:<typ>` (bez asercji): rozrzut metryk na 5 ziarnach, standardowa mapa, rivers medium.
function sekcjaMetryki(typ, density = DENSITY, seeds = SEEDS) {
  console.log(`\n=== Metryki rozrzutu (seedy ${seeds.join(',')}, standardowy, typ=${typ}, rivers=${density.rivers}) ===`);
  const rows = [];
  for (const seed of seeds) {
    const map = M.generujSwiat(seed, 'standardowy', typ, { worldDensity: density });
    const total = Object.keys(map.hexes).length;
    const pm = pangeaShapeMetrics(map);
    const paths = map.riverPaths ?? [];
    const kinds = map.riverPathKinds ?? [];
    const mains = kinds.filter((k) => k === 'main').length;
    const row = {
      typ,
      rivers: density.rivers,
      seed,
      hexy: total,
      ladHexy: pm.landCount,
      pokrycieLadu: +(pm.landCount / total).toFixed(4),
      rzekiSciezki: paths.length,
      rzekiGlowne: mains,
      masy: pm.massCount,
      dominant: +pm.dominantRatio.toFixed(4),
      bboxFill: +pm.bboxFill.toFixed(4),
      coastRatio: +pm.coastRatio.toFixed(4),
    };
    rows.push(row);
    console.log(`METRYKA ${JSON.stringify(row)}`);
  }
  console.log(`METRYKI_JSON ${JSON.stringify(rows)}`);
  return { fails: 0, warnings: 0, extra: { rows: rows.length } };
}

// Nazwy sekcji: bazowe (bez parametrów) i sparametryzowane `rodzaj:parametry`.
const DENSITY_NAMES = { medium: DENSITY, high: DENSITY_RIVERS_HIGH };
const RUNNERS = {
  kontrakt: () => ({ fails: runThresholdContractTest(), warnings: 0, extra: {} }),
};
// Sekcje bez parametru zachowują dotychczasową nazwę (= rivers medium); wariant `:high` (maksimum rzek) dodany 2026-12-04.
for (const rivers of Object.keys(DENSITY_NAMES)) {
  const suffix = rivers === 'medium' ? '' : `:${rivers}`;
  RUNNERS[`czasy${suffix}`] = () => sekcjaCzasy(DENSITY_NAMES[rivers]);
  RUNNERS[`determinizm${suffix}`] = () => sekcjaDeterminizm(DENSITY_NAMES[rivers]);
  RUNNERS[`pangea${suffix}`] = () => sekcjaPangea(DENSITY_NAMES[rivers]);
  RUNNERS[`chat-skarby${suffix}`] = () => sekcjaChatSkarby(DENSITY_NAMES[rivers]);
}
for (const rivers of Object.keys(DENSITY_NAMES)) {
  for (const typ of TYPES) {
    RUNNERS[`rzeki-sciezki:${rivers}:${typ}`] = () => sekcjaRzekiSciezki(DENSITY_NAMES[rivers], typ);
    if (typ !== 'wyspy') {
      RUNNERS[`siec-doplywy:${rivers}:${typ}`] = () => sekcjaSiecDoplywy(DENSITY_NAMES[rivers], typ);
    }
  }
  // wyspy: generacja ~3× wolniejsza (zmierzono 899 s na 5 seedach) → podział na 3 części <10 min.
  const WYSPY_PARTS = { a: [42, 123], b: [777, 7], c: [2026] };
  for (const [part, seeds] of Object.entries(WYSPY_PARTS)) {
    RUNNERS[`siec-doplywy:${rivers}:wyspy:${part}`] = () =>
      sekcjaSiecDoplywy(DENSITY_NAMES[rivers], 'wyspy', seeds);
  }
}
for (const typ of ['kontynenty', 'pangea']) {
  for (const rivers of Object.keys(DENSITY_NAMES)) {
    // Metryki: pełna lista ziaren i podział per ziarno (`@seed`), żeby każda sekcja była <10 min.
    RUNNERS[`metryki:${typ}:${rivers}`] = () => sekcjaMetryki(typ, DENSITY_NAMES[rivers], SEEDS);
  }
  RUNNERS[`metryki:${typ}`] = () => sekcjaMetryki(typ, DENSITY, SEEDS);
}
const SECTIONS = Object.keys(RUNNERS);

// Podsekcja per ziarno: `siec-doplywy:<rivers>:<typ>@<seed>[,<seed>...]` (ta sama asercja, mniejszy czas).
function resolveRunner(name) {
  if (RUNNERS[name]) return RUNNERS[name];
  const mm = /^metryki:(kontynenty|pangea):(medium|high)@([\d,]+)$/.exec(name);
  if (mm) {
    const seeds = mm[3].split(',').map(Number);
    return () => sekcjaMetryki(mm[1], DENSITY_NAMES[mm[2]], seeds);
  }
  const m = /^siec-doplywy:(medium|high):(kontynenty|pangea|wyspy|ziemia)@([\d,]+)$/.exec(name);
  if (!m) return null;
  const seeds = m[3].split(',').map(Number);
  return () => sekcjaSiecDoplywy(DENSITY_NAMES[m[1]], m[2], seeds);
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--list')) {
    console.log(SECTIONS.join('\n'));
    return 0;
  }
  if (args.includes('--contract-test')) {
    runThresholdContractTest();
    return 0;
  }
  const requested = [...args, ...(process.env.SECTION ? [process.env.SECTION] : [])]
    .filter((s) => !s.startsWith('--'));
  if (requested.length === 0) {
    console.error(`Podaj sekcję: ${SECTIONS.join(' | ')} (lub --list)`);
    return 2;
  }
  const unknown = requested.filter((s) => !resolveRunner(s));
  if (unknown.length) {
    console.error(`Nieznana sekcja: ${unknown.join(', ')}`);
    return 2;
  }
  let totalFails = 0;
  for (const name of requested) {
    const t0 = Date.now();
    const needsBundle = name !== 'kontrakt';
    if (needsBundle) loadBundle();
    let result;
    try {
      result = resolveRunner(name)();
    } finally {
      if (needsBundle) cleanupBundle();
    }
    const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
    totalFails += result.fails;
    console.log(
      `SECTION_RESULT name=${name} fails=${result.fails} warnings=${result.warnings} `
      + `elapsed_s=${elapsed} extra=${JSON.stringify(result.extra)}`,
    );
  }
  console.log(`poprawność (wybrane sekcje): ${totalFails === 0 ? 'PASS' : 'FAIL'} (${totalFails} twardych naruszeń)`);
  return totalFails === 0 ? 0 : 1;
}

process.exitCode = main();

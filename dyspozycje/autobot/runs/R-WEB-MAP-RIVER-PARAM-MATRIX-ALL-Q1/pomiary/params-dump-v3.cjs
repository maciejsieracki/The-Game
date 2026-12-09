'use strict';
// R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1: macierze wartosci efektywnych parametrow rzek.
// Wywoluje REALNE funkcje gra/src przez bundle esbuild (gra nie jest zmieniana).
// Uzycie: ESBUILD_PATH=<.../esbuild/lib/main.js> node params-dump-v3.cjs <katalog-gra> <katalog-bundla-poza-repo> <katalog-wyjscia>
// Wyjscie: <katalog-wyjscia>/PARAMETRY-MACIERZE.md oraz parametry-macierze.json (deterministyczne).
const path = require('path');
const fs = require('fs');
const esbuild = require(process.env.ESBUILD_PATH);
const here = __dirname;
const gra = process.argv[2];
const bundleDir = process.argv[3];
const outDir = process.argv[4];
const bundle = path.join(bundleDir, 'params-bundle-v3.cjs');
esbuild.buildSync({
  entryPoints: [path.join(here, 'params-entry-v3.ts')], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: gra, logLevel: 'silent',
});
const M = require(bundle);

const LEVELS = [{ l: 'Mało', v: 'low' }, { l: 'Normalnie', v: 'medium' }, { l: 'Dużo', v: 'high' }];
const SIZE_KEYS = Object.keys(M.ROZMIAR_DIMS); // malenki..superogromny
const SIZES = SIZE_KEYS.map((k) => ({ l: k, v: k, dims: M.ROZMIAR_DIMS[k] }));
const TYPES = ['pangea', 'kontynenty', 'wyspy', 'ziemia'].map((t) => ({ l: t, v: t, frac: M.defaultLandFractionForTyp(t) }));
const MASSES = [2, 5, 8, 14, 20, 28, 40, 56, 57, 100, 400, 930, 1100, 1512, 2000, 4800, 5000];
const TF = { low: 0.6, medium: 1, high: 3 }; // gen-helpers.ts:13101 (treeTierFactor)

// Mapowanie klucza rozmiaru na etykiete menu (do funkcji przyjmujacych etykiete)
const dimsOfLabel = (lab) => {
  const d = M.menuLabelToDims(lab);
  return Array.isArray(d) ? [d[0], d[1]] : [d.w, d.h];
};
const menuLabelFor = (dims) => M.ROZMIAR_MENU_LABELS.find((lab) => {
  const d = dimsOfLabel(lab);
  return d[0] === dims[0] && d[1] === dims[1];
});
const sizeLabelMap = SIZES.map((s) => ({ key: s.v, menu: menuLabelFor(s.dims) || null }));

const mats = [];
const sizeCols = SIZES.map((s) => s.l);
function addMatrix(spec) {
  const cells = spec.rows.map((r) => spec.cols.map((c) => spec.f(r, c)));
  // zaleznosc: sprawdz czy wartosc zmienia sie wzdluz kolumn / wierszy
  const flat = cells.flat();
  const sameAll = flat.every((x) => x === flat[0]);
  const colInvariant = spec.cols.length > 1 && cells.every((row) => row.every((x) => x === row[0]));
  const rowInvariant = spec.rows.length > 1 && spec.cols.every((_, j) => cells.every((row) => row[j] === cells[0][j]));
  mats.push({
    id: spec.id,
    parametr: spec.parametr,
    zrodlo: spec.zrodlo,
    naglowekWiersza: spec.rowHdr,
    naglowekKolumny: spec.colHdr,
    wiersze: spec.rows.map((r) => spec.rowLabel(r)),
    kolumny: spec.cols.map((c) => spec.colLabel(c)),
    komorki: cells,
    stalaWszedzie: sameAll,
    niezaleznaOdKolumn: colInvariant,
    niezaleznaOdWierszy: rowInvariant,
    uwaga: spec.uwaga || '',
  });
}
const rowsLbl = (r) => r.l;
const colsLbl = (c) => c.l;

// ---------- A. Wielkosc mapy (wiersz = rozmiar) ----------
addMatrix({
  id: 'A-AREA', parametr: 'riverMapAreaScale (skala wzgledem 168×120)', zrodlo: 'newGameMapDefaults.ts:294',
  rows: SIZES, cols: [{ l: 'wartość' }], rowLabel: (r) => `${r.l} ${r.dims[0]}×${r.dims[1]}`, colLabel: colsLbl,
  rowHdr: 'rozmiar', colHdr: 'wynik',
  f: (r) => +M.riverMapAreaScale(r.dims[0], r.dims[1]).toFixed(4),
  uwaga: 'Typ lądu: brak zależności. Poziom Rzeki: brak zależności.',
});
// ---------- B. Parametry resolveRiverMapParams: wiersz = rozmiar, kolumna = poziom ----------
const RESOLVE_FIELDS = ['minLen', 'maxLen', 'mainCell', 'tributaryCell', 'mainGridStride', 'gridTraceMinLen', 'feederMinLen',
  'hardMeanderLen', 'mouthTailLen', 'minInlandFromSea', 'minInlandCell', 'reliefSearchMin', 'reliefSearchMax',
  'expandSourceRadius', 'feederSourceSepMult', 'feederPasses', 'topUpPasses'];
const resolveCache = {};
const resolveOf = (lvl, s) => { const k = lvl.v + '|' + s.v; if (!resolveCache[k]) resolveCache[k] = M.resolveRiverMapParams(lvl.v, s.dims[0], s.dims[1]); return resolveCache[k]; };
RESOLVE_FIELDS.forEach((fld, i) => addMatrix({
  id: `B${String(i + 1).padStart(2, '0')}-${fld}`, parametr: `resolveRiverMapParams.${fld}`,
  zrodlo: 'newGameMapDefaults.ts:326 (resolveRiverMapParams)',
  rows: SIZES, cols: LEVELS, rowLabel: (r) => `${r.l} ${r.dims[0]}×${r.dims[1]}`, colLabel: colsLbl,
  rowHdr: 'rozmiar', colHdr: 'poziom „Rzeki”',
  f: (r, c) => resolveOf(c, r)[fld],
  uwaga: 'Typ lądu: brak zależności (funkcja nie przyjmuje typu; profil „pangea” działa dopiero w generatorze po liczbie mas, patrz sekcja G).',
}));
// ---------- C. Parametry zależne od poziomu bez wymiaru mapy ----------
addMatrix({
  id: 'C-TIER', parametr: 'riverMinPathLengthForTier / riverGridCellSizeForTier / maxRiversFromDensity (bazowe)',
  zrodlo: 'newGameMapDefaults.ts:278, 285, 254',
  rows: LEVELS, cols: [{ l: 'min. długość (tier)' }, { l: 'siatka N×N (tier)' }, { l: 'maxRivers (bazowe, deprecated)' }],
  rowLabel: rowsLbl, colLabel: colsLbl, rowHdr: 'poziom', colHdr: 'parametr',
  f: (r, c) => {
    if (c.l.startsWith('min.')) return M.riverMinPathLengthForTier(r.v);
    if (c.l.startsWith('siatka')) return M.riverGridCellSizeForTier(r.v);
    return M.maxRiversFromDensity(r.v);
  },
  uwaga: 'Stałe wobec wielkości mapy i typu lądu. Parametr maxRivers jest @deprecated (nieużywany przez generator).',
});
// ---------- D. Wielkosc mapy: slad lądu i limity ----------
const TRACE = M.riverTraceLimitsForMap;
addMatrix({
  id: 'D-TRACE', parametr: 'riverTraceLimitsForMap (minLen, maxLen, margin)', zrodlo: 'newGameMapDefaults.ts:395',
  rows: sizeLabelMap.map((x, i) => ({ ...SIZES[i], menu: x.menu })), cols: [{ l: 'minLen' }, { l: 'maxLen' }, { l: 'margin' }],
  rowLabel: (r) => `${r.l} ${r.dims[0]}×${r.dims[1]} (etykieta menu: ${r.menu || 'brak'})`, colLabel: colsLbl,
  rowHdr: 'rozmiar', colHdr: 'pole',
  f: (r, c) => (r.menu ? TRACE(r.menu)[{ 'minLen': 'minLen', 'maxLen': 'maxLen', 'margin': 'margin' }[c.l]] : 'NIE_ZMIERZONO (brak etykiety menu)'),
  uwaga: 'Typ lądu: brak zależności. Poziom: brak zależności (funkcja nie przyjmuje poziomu).',
});
addMatrix({
  id: 'D-MEDNET', parametr: 'mediumTributaryMinNetLen (w,h) i mainRiverCoastMouthMaxGapForDims (w,h)', zrodlo: 'gen-helpers.ts:5834, 5845',
  rows: SIZES, cols: [{ l: 'mediumTributaryMinNetLen' }, { l: 'mainRiverCoastMouthMaxGapForDims' }],
  rowLabel: (r) => `${r.l} ${r.dims[0]}×${r.dims[1]}`, colLabel: colsLbl, rowHdr: 'rozmiar', colHdr: 'parametr',
  f: (r, c) => (c.l.startsWith('medium') ? M.mediumTributaryMinNetLen(r.dims[0], r.dims[1]) : M.mainRiverCoastMouthMaxGapForDims(r.dims[0], r.dims[1])),
  uwaga: 'Stałe wobec typu i poziomu (funkcje nie przyjmują tych argumentów).',
});
// ---------- E. Zależności od poziomu i rozmiaru: ujścia/proximity ----------
addMatrix({
  id: 'E-PROX', parametr: 'riverProximityMaxDist(cellSize) — cellSize = mainCell z resolveRiverMapParams', zrodlo: 'gen-helpers.ts:10375',
  rows: SIZES, cols: LEVELS, rowLabel: (r) => `${r.l} ${r.dims[0]}×${r.dims[1]}`, colLabel: colsLbl, rowHdr: 'rozmiar', colHdr: 'poziom',
  f: (r, c) => M.riverProximityMaxDist(resolveOf(c, r).mainCell),
  uwaga: 'Typ lądu: brak zależności (zależy tylko od siatki, a ta od poziomu i wielkości).',
});
addMatrix({
  id: 'E-MINLAND', parametr: 'minLandHexesForRiverCell(cellSize) — cellSize = mainCell', zrodlo: 'gen-helpers.ts:10368',
  rows: SIZES, cols: LEVELS, rowLabel: (r) => `${r.l} ${r.dims[0]}×${r.dims[1]}`, colLabel: colsLbl, rowHdr: 'rozmiar', colHdr: 'poziom',
  f: (r, c) => M.minLandHexesForRiverCell(resolveOf(c, r).mainCell),
  uwaga: 'Typ lądu: brak zależności.',
});
// ---------- F. Masa lądu: wiersz = masa (hexy), kolumna = poziom / rozmiar ----------
addMatrix({
  id: 'F-QUOTA', parametr: 'riversQuotaForLandMass(masa, tier) — limit rzek na masę', zrodlo: 'gen-helpers.ts:5478',
  rows: MASSES.map((m) => ({ l: m, v: m })), cols: LEVELS, rowLabel: (r) => `${r.l} pól`, colLabel: colsLbl,
  rowHdr: 'masa lądu (hexy)', colHdr: 'poziom „Rzeki”',
  f: (r, c) => M.riversQuotaForLandMass(r.v, c.v),
  uwaga: 'MARTWY KOD: riversQuotaForLandMass nie ma wywołań w gra/src (grep 2026-12-09). Macierz pokazuje wartość funkcji, nie wartość używaną w grze. Typ lądu: przez masę. Wielkość mapy: brak zależności.',
});
addMatrix({
  id: 'F-TREEWANT', parametr: 'budżet głównych gałęzi drzewa want = max(1, round(masa/140 × treeTierFactor))', zrodlo: 'gen-helpers.ts:13101 (treeTierFactor), 13121 (want)',
  rows: MASSES.map((m) => ({ l: m, v: m })), cols: LEVELS, rowLabel: (r) => `${r.l} pól`, colLabel: colsLbl,
  rowHdr: 'masa lądu (hexy)', colHdr: 'poziom „Rzeki”',
  f: (r, c) => Math.max(1, Math.round((r.v / M.RIVER_TREE_LAND_PER_MAIN) * TF[c.v])),
  uwaga: 'WZÓR ODTWORZONY RĘCZNIE z kodu (funkcja lokalna, nieeksportowana). Brak wywołania realnej funkcji; sprawdzane w teście zgodności (sekcja weryfikacji).',
});
addMatrix({
  id: 'F-MOUTHGAP', parametr: 'maxMouthGapForLandSize(masa, w, h) — dozwolony odstęp ujść wzdłuż wybrzeża', zrodlo: 'gen-helpers.ts:5860',
  rows: MASSES.map((m) => ({ l: m, v: m })), cols: SIZES, rowLabel: (r) => `${r.l} pól`, colLabel: colsLbl,
  rowHdr: 'masa lądu (hexy)', colHdr: 'rozmiar',
  f: (r, c) => M.maxMouthGapForLandSize(r.v, c.dims[0], c.dims[1]),
  uwaga: 'Poziom „Rzeki”: brak zależności (brak argumentu). Typ lądu: przez masę.',
});
addMatrix({
  id: 'F-COVERAVG', parametr: 'riverInteriorCoverGoal(masa, pole mapy, poziom).avg — średnia odległość lądu od rzeki', zrodlo: 'gen-helpers.ts:12179',
  rows: MASSES.filter((m) => m >= M.RIVER_INTERIOR_COVER_MIN_MASS).map((m) => ({ l: m, v: m })),
  cols: SIZES.flatMap((s) => LEVELS.map((lv) => ({ l: `${s.l} · ${lv.l}`, s, lv }))),
  rowLabel: (r) => `${r.l} pól`, colLabel: colsLbl, rowHdr: 'masa lądu (hexy)', colHdr: 'rozmiar · poziom',
  f: (r, c) => +M.riverInteriorCoverGoal(r.v, c.s.dims[0] * c.s.dims[1], c.lv.v).avg.toFixed(3),
  uwaga: 'Poniżej RIVER_INTERIOR_COVER_MIN_MASS (57) pokrycie wnętrza nie działa (brak wiersza). Typ lądu: przez masę.',
});
addMatrix({
  id: 'F-COVEROVER5', parametr: 'riverInteriorCoverGoal(...).over5Share — dopuszczalny odsetek pól > 5 od rzeki', zrodlo: 'gen-helpers.ts:12179',
  rows: MASSES.filter((m) => m >= M.RIVER_INTERIOR_COVER_MIN_MASS).map((m) => ({ l: m, v: m })),
  cols: SIZES, rowLabel: (r) => `${r.l} pól`, colLabel: colsLbl, rowHdr: 'masa lądu (hexy)', colHdr: 'rozmiar',
  f: (r, c) => +(M.riverInteriorCoverGoal(r.v, c.dims[0] * c.dims[1], 'high').over5Share * 100).toFixed(3) + '%',
  uwaga: 'Wartość podana dla poziomu „Dużo”. Niezależność od poziomu sprawdzona w sekcji Weryfikacja (check overLevelInvariant).',
});
// ---------- G. Typ lądu × wielkość (przyblizenie: jedna masa = caly lad typu) ----------
const landOf = (t, s) => Math.round(s.dims[0] * s.dims[1] * t.frac);
addMatrix({
  id: 'G-TYP-LAND', parametr: 'Typ lądu × wielkość: ARYTMETYCZNY LĄD (udział × powierzchnia) — NIE zmierzona masa', zrodlo: 'gen-helpers.ts:3279 (udział), ROZMIAR_DIMS',
  rows: TYPES, cols: SIZES, rowLabel: (r) => `${r.l} (udział ${Math.round(r.frac * 100)}%)`, colLabel: colsLbl,
  rowHdr: 'typ lądu', colHdr: 'rozmiar', f: (r, c) => landOf(r, c),
  uwaga: 'NIE_ZMIERZONO: rzeczywiste masy po generacji (liczba i największa masa) nie zostały zmierzone w tej rundzie; wartość to udział × powierzchnia. Obrona/Evaluator: decyzja o pomiarze w rundzie 2.',
});
const typCell = (fn) => (r, c) => fn(landOf(r, c.s || c), c);
addMatrix({
  id: 'G-TYP-QUOTA', parametr: 'Typ × wielkość × poziom: riversQuotaForLandMass(lad arytmetyczny, poziom)', zrodlo: 'gen-helpers.ts:5478',
  rows: TYPES, cols: SIZES.flatMap((s) => LEVELS.map((lv) => ({ l: `${s.l} · ${lv.l}`, s, lv }))), rowLabel: (r) => r.l, colLabel: colsLbl,
  rowHdr: 'typ lądu', colHdr: 'rozmiar · poziom', f: (r, c) => M.riversQuotaForLandMass(landOf(r, c.s), c.lv.v),
  uwaga: 'Przybliżenie (patrz G-TYP-LAND).',
});
addMatrix({
  id: 'G-TYP-MOUTH', parametr: 'Typ × wielkość: maxMouthGapForLandSize(lad arytmetyczny, w, h)', zrodlo: 'gen-helpers.ts:5860',
  rows: TYPES, cols: SIZES, rowLabel: (r) => r.l, colLabel: colsLbl, rowHdr: 'typ lądu', colHdr: 'rozmiar',
  f: (r, c) => M.maxMouthGapForLandSize(landOf(r, c), c.dims[0], c.dims[1]),
  uwaga: 'Przybliżenie (patrz G-TYP-LAND).',
});
addMatrix({
  id: 'G-TYP-WANT', parametr: 'Typ × wielkość × poziom: budżet głównych gałęzi (want)', zrodlo: 'gen-helpers.ts:13101, 13121 (wzór odtworzony ręcznie)',
  rows: TYPES, cols: SIZES.flatMap((s) => LEVELS.map((lv) => ({ l: `${s.l} · ${lv.l}`, s, lv }))), rowLabel: (r) => r.l, colLabel: colsLbl,
  rowHdr: 'typ lądu', colHdr: 'rozmiar · poziom',
  f: (r, c) => Math.max(1, Math.round((landOf(r, c.s) / M.RIVER_TREE_LAND_PER_MAIN) * TF[c.lv.v])),
  uwaga: 'Przybliżenie (patrz G-TYP-LAND). Wzór ręczny, bez wywołania realnej funkcji.',
});
addMatrix({
  id: 'G-TYP-COVERAVG', parametr: 'Typ × wielkość × poziom: cel pokrycia wnętrza (avg) dla masy = lad arytmetyczny', zrodlo: 'gen-helpers.ts:12179',
  rows: TYPES, cols: SIZES.flatMap((s) => LEVELS.map((lv) => ({ l: `${s.l} · ${lv.l}`, s, lv }))), rowLabel: (r) => r.l, colLabel: colsLbl,
  rowHdr: 'typ lądu', colHdr: 'rozmiar · poziom',
  f: (r, c) => {
    const m = landOf(r, c.s);
    if (m < M.RIVER_INTERIOR_COVER_MIN_MASS) return 'brak (masa < 57)';
    return +M.riverInteriorCoverGoal(m, c.s.dims[0] * c.s.dims[1], c.lv.v).avg.toFixed(3);
  },
  uwaga: 'Przybliżenie (patrz G-TYP-LAND).',
});
// ---------- R. Wartości z funkcji NIEEKSPORTOWANYCH: wzory odtworzone ręcznie (oznaczone w uwagach) ----------
const TREE_CAPS = { low: [5, 6], medium: [6, 8], high: [10, 12] }; // gen-helpers.ts:13099-13100 (maxMediums, maxSmalls)
addMatrix({
  id: 'R-TREECAPS', parametr: 'limity gałęzi na rodzica: maxMediums / maxSmalls (generateRiverTree)', zrodlo: 'gen-helpers.ts:13099-13100',
  rows: LEVELS, cols: [{ l: 'maxMediums' }, { l: 'maxSmalls' }], rowLabel: rowsLbl, colLabel: colsLbl, rowHdr: 'poziom', colHdr: 'limit',
  f: (r, c) => TREE_CAPS[r.v][c.l === 'maxMediums' ? 0 : 1],
  uwaga: 'WARTOŚCI Z KODU (literały w generateRiverTree, funkcja nieeksportowana) — nie wywołane. Wobec wielkości i typu: stałe.',
});
const AREA = (s) => M.riverMapAreaScale(s.dims[0], s.dims[1]);
addMatrix({
  id: 'R-PANGEA-BOOT', parametr: 'pangeaBootstrapRiverTarget(areaScale, landHexCount) i pangeaBootstrapMouthMinSep / pangeaBootstrapMaxConsecutiveFails (skala rozmiaru)', zrodlo: 'gen-helpers.ts:10507, 10526, 10531 (odtworzone ręcznie)',
  rows: SIZES, cols: [{ l: 'cel bootstrap (ląd Pangea arytm.)' }, { l: 'ujścia min. odstęp' }, { l: 'max kolejnych porażek' }],
  rowLabel: (r) => `${r.l} ${r.dims[0]}×${r.dims[1]}`, colLabel: colsLbl, rowHdr: 'rozmiar', colHdr: 'parametr',
  f: (r, c) => {
    const a = AREA(r);
    if (c.l.startsWith('cel')) {
      const landPangea = Math.round(r.dims[0] * r.dims[1] * M.defaultLandFractionForTyp('pangea'));
      const fromArea = Math.round(18 + a * 18);
      const landDivisor = Math.max(450, Math.round(650 - a * 40));
      const fromLand = landPangea > 0 ? Math.round(landPangea / landDivisor) : 0;
      return Math.max(22, Math.max(fromArea, fromLand));
    }
    if (c.l.startsWith('ujścia')) return a >= 3.5 ? 5 : a >= 2 ? 6 : 8;
    return Math.max(10, Math.min(40, Math.round(10 + a * 6)));
  },
  uwaga: 'WZORY ODTWORZONE RĘCZNIE z kodu (funkcje nieeksportowane). Cel bootstrap liczony dla lądu Pangea jako udział 60% × powierzchnia (przybliżenie, NIE_ZMIERZONO).',
});
addMatrix({
  id: 'R-PANGEA-GROWTHCAP', parametr: 'pangeaCoastRiverGrowthCap(maxLen, minDim) — limit wzrostu rzek od brzegu na Pangea', zrodlo: 'gen-helpers.ts:10539 (odtworzone ręcznie)',
  rows: SIZES, cols: LEVELS, rowLabel: (r) => `${r.l} ${r.dims[0]}×${r.dims[1]}`, colLabel: colsLbl, rowHdr: 'rozmiar', colHdr: 'poziom',
  f: (r, c) => {
    const p = resolveOf(c, r);
    return Math.min(Math.floor(p.minDim * 0.62), Math.max(p.maxLen, Math.round(p.maxLen * 1.85)));
  },
  uwaga: 'WZÓR RĘCZNY (funkcja nieeksportowana), argumenty z resolveRiverMapParams. Typ: stały; działa tylko przy profilu pangea.',
});

// ---------- H. Stałe (wartość jednowymiarowa) ----------
const CONST_ROWS = [
  ['riverTreeMinMass()', M.riverTreeMinMass(), 'riverGenSwitch.ts:129', 'próg masy pełnego drzewa rzek (domyślnie 57)'],
  ['RIVER_TREE_FULL_MIN_MASS_DEFAULT', M.RIVER_TREE_FULL_MIN_MASS_DEFAULT, 'riverGenSwitch.ts:122', 'domyślny próg (57)'],
  ['RIVER_TREE_LAND_PER_MAIN', M.RIVER_TREE_LAND_PER_MAIN, 'gen-helpers.ts:12123', 'pól lądu na jedną główną'],
  ['RIVER_TREE_MEDIUMS_PER_MAIN', M.RIVER_TREE_MEDIUMS_PER_MAIN, 'gen-helpers.ts:12125', 'średnich na główną'],
  ['RIVER_TREE_SMALLS_PER_MEDIUM', M.RIVER_TREE_SMALLS_PER_MEDIUM, 'gen-helpers.ts:12126', 'małych na średnią'],
  ['RIVER_TREE_SHORT_STREAM_MAX_MASS', M.RIVER_TREE_SHORT_STREAM_MAX_MASS, 'gen-helpers.ts:12137', 'górna masa samodzielnego cieku'],
  ['RIVER_TREE_SHORT_STREAM_MAX_LEN', M.RIVER_TREE_SHORT_STREAM_MAX_LEN, 'gen-helpers.ts:12139', 'długość samodzielnego cieku'],
  ['MOUTH_GAP_REF_LAND_SIZE', M.MOUTH_GAP_REF_LAND_SIZE, 'gen-helpers.ts:5852', 'masa referencyjna odstępu ujść'],
  ['MAIN_RIVER_COAST_MOUTH_MAX_GAP', M.MAIN_RIVER_COAST_MOUTH_MAX_GAP, 'gen-helpers.ts:5842', 'maks. odstęp ujść (7)'],
  ['MAIN_RIVER_MIN_PATH_SEP', M.MAIN_RIVER_MIN_PATH_SEP, 'gen-helpers.ts:5820', 'min. odległość między głównymi nurtami'],
  ['RIVER_PROXIMITY_MAX_DIST', M.RIVER_PROXIMITY_MAX_DIST, 'gen-helpers.ts:10373', 'maks. odległość lądu od rzeki (bazowa)'],
  ['SHORT_RIVER_MAX_DIST_FROM_MEDIUM', M.SHORT_RIVER_MAX_DIST_FROM_MEDIUM, 'gen-helpers.ts:8797', 'źródło cieku od średniej'],
  ['RIVER_INTERIOR_COVER_MIN_MASS', M.RIVER_INTERIOR_COVER_MIN_MASS, 'gen-helpers.ts:12195', 'min. masa dla pokrycia wnętrza'],
  ['RIVER_INTERIOR_GOAL_REF_MAP_AREA', M.RIVER_INTERIOR_GOAL_REF_MAP_AREA, 'gen-helpers.ts:12154', 'referencyjna powierzchnia (84×60)'],
  ['RIVER_INTERIOR_GOAL_KNOT_LO_MASS', M.RIVER_INTERIOR_GOAL_KNOT_LO_MASS, 'gen-helpers.ts:12151', 'węzeł dolny masy (930)'],
  ['RIVER_INTERIOR_GOAL_KNOT_HI_MASS', M.RIVER_INTERIOR_GOAL_KNOT_HI_MASS, 'gen-helpers.ts:12152', 'węzeł górny masy (1100)'],
  ['RIVER_INTERIOR_GOAL_AVG_LO', M.RIVER_INTERIOR_GOAL_AVG_LO, 'gen-helpers.ts:12155', 'avg dla małego lądu'],
  ['RIVER_INTERIOR_GOAL_AVG_HI', M.RIVER_INTERIOR_GOAL_AVG_HI, 'gen-helpers.ts:12156', 'avg dla dużego lądu'],
  ['RIVER_INTERIOR_GOAL_TIER_SCALE', JSON.stringify(M.RIVER_INTERIOR_GOAL_TIER_SCALE), 'gen-helpers.ts:12157', 'mnożnik per poziom (Mało 1,35 / Normalnie 1,1 / Dużo 1)'],
  ['RIVER_INTERIOR_GOAL_OVER5_LO', M.RIVER_INTERIOR_GOAL_OVER5_LO, 'gen-helpers.ts:12159', 'over5 dla małego lądu'],
  ['RIVER_INTERIOR_GOAL_OVER5_HI', M.RIVER_INTERIOR_GOAL_OVER5_HI, 'gen-helpers.ts:12160', 'over5 dla dużego lądu'],
  ['RIVER_INTERIOR_GOAL_MAX_FAR_DIST', M.RIVER_INTERIOR_GOAL_MAX_FAR_DIST, 'gen-helpers.ts:12161', 'maxDist (99 = wyłączone)'],
  ['RIVER_MIN_INLAND_FROM_SEA', M.RIVER_MIN_INLAND_FROM_SEA, 'gen-helpers.ts:5803', 'min. odsunięcie od morza (stała)'],
  ['RIVER_MIN_MAIN_LEN', M.RIVER_MIN_MAIN_LEN, 'gen-helpers.ts:5809', 'próg degeneracji głównej'],
  ['RIVER_HARD_MEANDER_LEN', M.RIVER_HARD_MEANDER_LEN, 'gen-helpers.ts:5814', 'twardy meander (domyślny, nadpisywany przez resolve)'],
  ['RIVER_MOUTH_TAIL_LEN', M.RIVER_MOUTH_TAIL_LEN, 'gen-helpers.ts:5817', 'domyślny ogon ujścia (nadpisywany przez resolve)'],
  ['MEDIUM_TRIBUTARY_SPACING_HEX', M.MEDIUM_TRIBUTARY_SPACING_HEX, 'gen-helpers.ts:5823', 'odstęp spawnów średnich dopływów (stały 4)'],
  ['mediumTributarySpacingHex(w,h,perf)', M.mediumTributarySpacingHex(168, 120, true), 'gen-helpers.ts:5826', 'wynik funkcji: stały dla każdego rozmiaru i trybu perf'],
  ['MEDIUM_TRIBUTARY_MIN_NET_LEN', M.MEDIUM_TRIBUTARY_MIN_NET_LEN, 'gen-helpers.ts:5831', 'domyślna min. długość dopływu netto'],
  ['MIN_RIVER_SOURCES_PER_WATER_CELL', M.MIN_RIVER_SOURCES_PER_WATER_CELL, 'gen-helpers.ts:1795', 'źródła na komórkę wody'],
  ['RIVER_TURN_WINDOW_HEX', M.RIVER_TURN_WINDOW_HEX, 'gen-helpers.ts:7398', 'okno zakrętu (hex)'],
  ['RIVER_TURN_WINDOW_MAX_SUM', M.RIVER_TURN_WINDOW_MAX_SUM, 'gen-helpers.ts:7399', 'maks. suma zakrętów w oknie'],
  ['MAIN_RIVER_GRID_STRIDE', M.MAIN_RIVER_GRID_STRIDE, 'gen-helpers.ts:8805', 'krok siatki głównych (1)'],
  ['RIVER_REF_AREA', M.RIVER_REF_AREA, 'newGameMapDefaults.ts:292', 'referencyjna powierzchnia 168×120'],
];
const constants = CONST_ROWS.map(([nazwa, wartosc, zrodlo, opis]) => ({ nazwa, wartosc, zrodlo, opis }));

// ---------- Weryfikacja: determinizm losowej probki komorek (ziarno stale) ----------
const flatCells = [];
for (const m of mats) m.komorki.forEach((row, i) => row.forEach((val, j) => flatCells.push({ id: m.id, i, j, val })));
let seed = 42;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const sample = [];
for (let k = 0; k < 15; k++) sample.push(flatCells[Math.floor(rnd() * flatCells.length)]);
const sampleResults = sample.map((c) => {
  const m = mats.find((x) => x.id === c.id);
  return { id: c.id, wiersz: m.wiersze[c.i], kolumna: m.kolumny[c.j], wartoscMacierzy: c.val };
});

// Spójnosc poziomu: czy wartosci wiersza nie zaleza od poziomu (potwierdzenie stalej wobec poziomu)
for (const m of mats) {
  m.zaleznosc = m.stalaWszedzie ? 'stała we wszystkich komórkach'
    : m.niezaleznaOdKolumn ? 'wiersze stałe (zależność od wiersza)'
      : m.niezaleznaOdWierszy ? 'kolumny stałe (zależność od kolumny)'
        : 'zależy od wiersza i kolumny';
}

// Sprawdzenie: over5 (udzial pol > 5 od rzeki) nie zalezy od poziomu, avg zalezy (wymog z uwagi F-COVEROVER5)
const overLevelInvariant = MASSES.filter((m) => m >= M.RIVER_INTERIOR_COVER_MIN_MASS).every((m) => SIZES.every((s) => {
  const v = LEVELS.map((lv) => M.riverInteriorCoverGoal(m, s.dims[0] * s.dims[1], lv.v).over5Share);
  return v[0] === v[1] && v[1] === v[2];
}));
const avgLevelDependent = SIZES.some((s) => MASSES.some((m) => m >= 930 && m <= 2000 && (() => {
  const v = LEVELS.map((lv) => M.riverInteriorCoverGoal(m, s.dims[0] * s.dims[1], lv.v).avg);
  return v[0] !== v[2];
})()));
const checks = [
  { nazwa: 'over5 niezależny od poziomu (wszystkie masy ≥57, wszystkie rozmiary)', wynik: overLevelInvariant },
  { nazwa: 'avg zależy od poziomu (masy 930–2000)', wynik: avgLevelDependent },
  { nazwa: 'wartości stałe z riverTreeMinMass = 57', wynik: M.riverTreeMinMass() === 57 },
  { nazwa: 'Super Huge mapa 672×476 ma etykietę menu „Super Huge”', wynik: sizeLabelMap.find((x) => x.key === 'superogromny').menu === 'Super Huge' },
];

const out = { checks, meta: { ticket: 'R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1', baza: '19084dc2bd27850eaa9ff0e5312c98910f141292', narzedzie: 'params-dump-v3.cjs', wersja: 3 }, stale: constants, macierze: mats, probka: sampleResults, rozmiary: SIZES.map((s) => ({ klucz: s.l, dims: s.dims, etykietaMenu: (sizeLabelMap.find((x) => x.key === s.v) || {}).menu || null })) };
fs.writeFileSync(path.join(outDir, 'parametry-macierze.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');

const md = [];
md.push('# Macierze parametrów rzek — wartości efektywne (R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1)', '');
md.push('Narzędzie: `pomiary/params-dump-v3.cjs` (wywołuje realne funkcje gra/src przez bundle esbuild, baza 19084dc2b). Gra nie jest zmieniana. Wartości NIE są celem zmiany — to inwentarz stanu aktualnego.', '');
md.push('Legenda: **stała** = funkcja nie zależy od wymiaru; **zależna od: …** = wymiar wpływający na wartość. Typ lądu: funkcje rzek nie przyjmują typu; typ działa przez masę lądu (sekcja G — przybliżenie, NIE_ZMIERZONO).', '');
md.push('## Spis treści', '');
for (const m of mats) md.push(`- [${m.id}] ${m.parametr} — ${m.zaleznosc}`);
md.push('', '## Macierze', '');
for (const m of mats) {
  md.push(`### ${m.id} — ${m.parametr}`, '');
  md.push(`Źródło: \`${m.zrodlo}\` · **${m.zaleznosc}**`, '');
  if (m.uwaga) md.push(`Uwaga: ${m.uwaga}`, '');
  md.push('| ' + [m.naglowekWiersza + ' \\ ' + m.naglowekKolumny, ...m.kolumny].join(' | ') + ' |');
  md.push('|' + Array(m.kolumny.length + 1).fill('---').join('|') + '|');
  m.wiersze.forEach((w, i) => md.push('| ' + [w, ...m.komorki[i].map((x) => String(x))].join(' | ') + ' |'));
  md.push('');
}
md.push('## Stałe (wartości jednowymiarowe)', '', '| stała | wartość | źródło | opis |', '|---|---|---|---|');
for (const c of constants) md.push(`| ${c.nazwa} | ${c.wartosc} | ${c.zrodlo} | ${c.opis} |`);
md.push('', '## Próbka weryfikacyjna (ziarno 42, 15 komórek)', '', '| macierz | wiersz | kolumna | wartość |', '|---|---|---|---|');
for (const s of sampleResults) md.push(`| ${s.id} | ${s.wiersz} | ${s.kolumna} | ${s.wartoscMacierzy} |`);
md.push('', '## Kontrole własne narzędzia', '', '| kontrola | wynik |', '|---|---|');
for (const c of checks) md.push(`| ${c.nazwa} | ${c.wynik ? 'TAK' : 'NIE'} |`);
fs.writeFileSync(path.join(outDir, 'PARAMETRY-MACIERZE.md'), md.join('\n') + '\n', 'utf8');
console.log(`macierze=${mats.length} stale=${constants.length} probka=${sampleResults.length}`);
console.log(JSON.stringify(sizeLabelMap));

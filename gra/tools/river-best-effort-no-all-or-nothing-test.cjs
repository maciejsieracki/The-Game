'use strict';
/**
 * node tools/river-best-effort-no-all-or-nothing-test.cjs
 * R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1: końcowy filtr drzew rzek (enforceRiverTreeParentRatio)
 * nie usuwa już niekompletnych drzew — zostają: główna bez pełnego 1:4:16, częściowe drzewo (główna +
 * średnie + małe poniżej progu) oraz dosiew (główna bez rodzica). Usuwane są wyłącznie sieroty
 * (średnia/mała, której początek nie leży na zachowanym rodzicu).
 * Czerwone na bazie 032cc1cc5 (filtr wyrzucał niepełne drzewa), zielone po zmianie.
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

const GRA = path.resolve(__dirname, '..');
const tag = String(process.pid);
const entry = path.join(__dirname, `.river-best-effort-entry-${tag}.ts`);
const bundle = path.join(__dirname, `.river-best-effort-bundle-${tag}.cjs`);
fs.writeFileSync(entry,
  `export { enforceRiverTreeParentRatio, generateRivers } from '../src/map/gen-helpers';
export { TerenBazowy } from '../src/types/hex';`, 'utf8');
esbuild.buildSync({
  entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
  loader: { '.ts': 'ts', '.json': 'json' }, outfile: bundle, absWorkingDir: GRA, logLevel: 'silent',
});
const M = require(bundle);

let passed = 0;
let failed = 0;
function assert(c, msg) {
  if (c) { passed++; console.log('PASS:', msg); }
  else { failed++; console.error('FAIL:', msg); }
}

// Plansza 14×14: pierścień morza (r/q 0,1,12,13) i ląd w środku — głębokość od morza >= 2 w wnętrzu,
// aby reguła ciała rzeki (bufor 2 hex od morza) była spełniona dla poprawnych ścieżek.
function landFixture() {
  const hexes = {};
  for (let r = 0; r < 14; r++) {
    for (let q = 0; q < 14; q++) {
      const water = r < 2 || r > 11 || q < 2 || q > 11;
      hexes[`${q},${r}`] = water
        ? { terenBazowy: M.TerenBazowy.Morze, rzeka: { obecna: false, krawedzie: [] } }
        : { terenBazowy: M.TerenBazowy.Laka, rzeka: { obecna: false, krawedzie: [] } };
    }
  }
  return hexes;
}
const row = (q0, r, n) => Array.from({ length: n }, (_, i) => ({ q: q0 + i, r }));

// 1. Główna bez pełnego 1:4:16 (0 średnich) — dziś odrzucana, po zmianie zostaje.
{
  const hexes = landFixture();
  const main = row(3, 6, 6);
  const res = M.enforceRiverTreeParentRatio(hexes, [main], ['main']);
  assert(res.removedPaths === 0 && res.kinds[0] === 'main',
    `główna bez średnich zostaje (removedPaths=${res.removedPaths})`);
}

// 2. Częściowe drzewo: główna + 1 średnia (start na głównej) + 2 małe (start na średniej) — zostaje w całości.
{
  const hexes = landFixture();
  const main = row(3, 6, 6);
  // r4 (ECHO R3e): źródła gałęzi >= 2 pola od cudzych rzek (wcześniejsze fixtury kończyły małą przy samej głównej).
  const medium = [{ q: 5, r: 6 }, { q: 5, r: 7 }, { q: 5, r: 8 }, { q: 5, r: 9 }];
  const tributaryA = [{ q: 5, r: 8 }, { q: 6, r: 8 }, { q: 7, r: 8 }, { q: 8, r: 8 }];
  const tributaryB = [{ q: 5, r: 8 }, { q: 4, r: 8 }, { q: 3, r: 8 }];
  const res = M.enforceRiverTreeParentRatio(hexes, [main, medium, tributaryA, tributaryB],
    ['main', 'medium', 'tributary', 'tributary']);
  assert(res.removedPaths === 0, `częściowe drzewo (1 średnia, 2 małe) zostaje (removedPaths=${res.removedPaths})`);
}

// 3. Dosiew bez rodzica (główna poza innymi rzekami) — zostaje.
{
  const hexes = landFixture();
  const main = row(3, 6, 6);
  const topUp = row(3, 4, 6);
  const res = M.enforceRiverTreeParentRatio(hexes, [main, topUp], ['main', 'main']);
  assert(res.removedPaths === 0, `dosiew (główna bez rodzica) nie jest usuwany (removedPaths=${res.removedPaths})`);
}

// 4. Sierota: średnia, której start nie leży na żadnej zachowanej głównej — usuwana.
{
  const hexes = landFixture();
  const main = row(3, 6, 6);
  const orphanMedium = [{ q: 8, r: 8 }, { q: 9, r: 8 }, { q: 9, r: 7 }];
  const res = M.enforceRiverTreeParentRatio(hexes, [main, orphanMedium], ['main', 'medium']);
  // Filtr może dołożyć wypełniacze luk ujść na masach 8–56; od Q1=A (ECHO 2026-12-10) wypełniacz kończący w morzu
  // jest DUŻĄ (main), nie krótkim ciekiem — dlatego sprawdzamy: oryginalna główna zostaje na indeksie 0, sierota
  // (średnia) znika, a żadna 'medium'/'tributary' nie została.
  const treeKinds = res.kinds.filter((k) => k !== 'short' && k !== 'main');
  assert(res.removedPaths === 1 && treeKinds.length === 0 && res.kinds[0] === 'main' && res.paths[0].length === main.length,
    `sierota (średnia bez rodzica) usuwana, główna zostaje (removedPaths=${res.removedPaths})`);
}

// 5. Mała, której start leży na średniej, a średnia zostaje — mała zostaje.
{
  const hexes = landFixture();
  const main = row(3, 6, 6);
  const medium = [{ q: 5, r: 6 }, { q: 5, r: 7 }, { q: 5, r: 8 }, { q: 5, r: 9 }];
  const small = [{ q: 5, r: 8 }, { q: 6, r: 8 }, { q: 7, r: 8 }, { q: 8, r: 8 }];
  const res = M.enforceRiverTreeParentRatio(hexes, [main, medium, small], ['main', 'medium', 'tributary']);
  assert(res.removedPaths === 0, `mała na zachowanej średniej zostaje (removedPaths=${res.removedPaths})`);
}

// 6. ECHO R3e (źródło gałęzi >= 2 pola od cudzej rzeki): średnia, której źródło dotykałoby drugiej głównej,
// jest skracana OD ŹRÓDŁA (złącze z rodzicem zostaje), a nie odrzucana w całości.
{
  const hexes = landFixture();
  const main = row(3, 6, 6);
  const main2 = row(3, 9, 6);
  const medium = [{ q: 5, r: 6 }, { q: 5, r: 7 }, { q: 5, r: 8 }];
  const res = M.enforceRiverTreeParentRatio(hexes, [main, main2, medium], ['main', 'main', 'medium']);
  const mi = res.kinds.indexOf('medium');
  assert(mi >= 0 && res.paths[mi].length === 2 && res.paths[mi][0].q === 5 && res.paths[mi][0].r === 6
    && res.paths[mi][1].q === 5 && res.paths[mi][1].r === 7,
  `R3e: średnia przy cudzej głównej skrócona od źródła do 2 pól, złącze zostaje (len=${mi >= 0 ? res.paths[mi].length : 'brak'})`);
}

// 7. R3e: gałąź, której nie da się skrócić do >= 2 pól (źródło przy cudzej rzece już na pierwszym polu), nie powstaje.
{
  const hexes = landFixture();
  const main = row(3, 6, 6);
  const main2 = row(3, 8, 6);
  const medium = [{ q: 5, r: 6 }, { q: 5, r: 7 }];
  const res = M.enforceRiverTreeParentRatio(hexes, [main, main2, medium], ['main', 'main', 'medium']);
  assert(res.kinds.indexOf('medium') === -1, 'R3e: średnia bez miejsca na >= 2 pola przy cudzej rzece nie powstaje');
}

// Granica short 8–56 (kontrakt sprzed zmiany) — bez zmian.
{
  const fixture = {};
  const coords = [];
  for (let r = 0; coords.length < 7; r++) {
    for (let q = 0; q < 12 && coords.length < 7; q++) coords.push({ q, r });
  }
  for (const c of coords) fixture[`${c.q},${c.r}`] = { terenBazowy: M.TerenBazowy.Laka, rzeka: { obecna: false, krawedzie: [] } };
  const res = M.enforceRiverTreeParentRatio(fixture, [[coords[0], coords[1]]], ['short']);
  assert(res.removedPaths === 1, 'short na masie 7 nadal odrzucany (kontrakt 8–56 bez zmian)');
}

// 8. Generator (generateRivers, poziom DUŻO = maksimum): wyspa 10×10 (masa 100) na planszy 14×14.
// Na bazie 032cc1cc5 — 0 rzek (główna odpada: cel długości, brak pełnego 1:4:16). Po zmianie —
// przebieg skrócony daje główną. Mutacja (przebieg skrócony wyłączony) musi to wykryć.
function generatorFixture(W, H) {
  const hexes = {};
  for (let r = 0; r < H; r++) {
    for (let q = 0; q < W; q++) {
      const water = r < 2 || r > H - 3 || q < 2 || q > W - 3;
      hexes[`${q},${r}`] = { terenBazowy: water ? M.TerenBazowy.Morze : M.TerenBazowy.Laka, rzeka: { obecna: false, krawedzie: [] } };
    }
  }
  return hexes;
}
function seededRand(seed0) {
  let seed = seed0;
  return () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
}
{
  const runOnce = () => M.generateRivers(generatorFixture(14, 14), 14, 14, seededRand(1), { riversTier: 'high' });
  const res = runOnce();
  const mains = res.kinds.filter((k) => k === 'main').length;
  assert(mains >= 1, `generator: wyspa 10×10 na 14×14 (DUŻO) dostaje główną rzekę (main=${mains})`);
  const again = runOnce();
  assert(JSON.stringify(res) === JSON.stringify(again), 'generator: ten sam ziarno → identyczny wynik (determinizm przebiegu skróconego)');
}

// 9. Niezmiennik ujścia (dispatch R2, właściciel 2026-12-09): rzeka nie może zaczynać się i kończyć
// na pustyni ani kończyć w środku lądu. Dla każdej ścieżki co najmniej jeden koniec musi być przy morzu
// albo na innej rzece (wspólne pole). Ścieżka, której oba końce leżą na pustyni, jest błędem.
const HEX_DIRS_T = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
function isSeaAt(hexes, q, r) {
  const h = hexes[`${q},${r}`];
  return !!h && h.terenBazowy === M.TerenBazowy.Morze;
}
function isDesertAt(hexes, q, r) {
  const h = hexes[`${q},${r}`];
  return !!h && h.terenBazowy === M.TerenBazowy.Pustynia;
}
// Konwencja orientacji ścieżek (zmierzona na mapie pustynnej 24x24, ziarno 42, poziom DUŻO):
//  - główna (main): ostatni hex = ujście przy morzu (index 0 = źródło w głębi lądu);
//  - średnia (medium) i dopływ (tributary): index 0 = złącze z rodzicem (współdzielone pole),
//    ostatni hex = źródło w głębi lądu.
// Koniec dolny (ujście) jest więc ustalony per rodzaj — nie „którykolwiek z dwóch końców".
// Krótki ciek (short) nie ma tu zmierzonej orientacji: akceptowany, gdy którykolwiek koniec
// jest przy morzu lub na innej rzece (osobny licznik unknownShort, bez zaliczania jako pass ujścia).
function endingInvariant(hexes, paths, kinds) {
  const owners = new Map();
  paths.forEach((p, i) => p.forEach((c) => {
    const k = `${c.q},${c.r}`;
    if (!owners.has(k)) owners.set(k, new Set());
    owners.get(k).add(i);
  }));
  const endOk = (i, c) => {
    if (c === undefined) return false;
    const k = `${c.q},${c.r}`;
    if (owners.has(k) && [...owners.get(k)].some((j) => j !== i)) return true;
    return HEX_DIRS_T.some(([dq, dr]) => isSeaAt(hexes, c.q + dq, c.r + dr));
  };
  let landEnded = 0;
  let desertOnly = 0;
  let unknownShort = 0;
  paths.forEach((p, i) => {
    const a = p[0];
    const b = p[p.length - 1];
    const kind = kinds[i];
    let lowerOk;
    if (kind === 'main') lowerOk = endOk(i, b);
    else if (kind === 'medium' || kind === 'tributary') lowerOk = endOk(i, a);
    else { lowerOk = endOk(i, a) || endOk(i, b); unknownShort++; }
    if (!lowerOk) landEnded++;
    if (a && b && isDesertAt(hexes, a.q, a.r) && isDesertAt(hexes, b.q, b.r)) desertOnly++;
  });
  return { landEnded, desertOnly, unknownShort, total: paths.length };
}
function continentFixture() {
  const W = 24;
  const H = 24;
  const hexes = {};
  for (let r = 0; r < H; r++) {
    for (let q = 0; q < W; q++) {
      const water = r < 2 || r > H - 3 || q < 2 || q > W - 3;
      const desert = !water && q >= 8 && q <= 15 && r >= 8 && r <= 15;
      let t = M.TerenBazowy.Laka;
      if (water) t = M.TerenBazowy.Morze;
      else if (desert) t = M.TerenBazowy.Pustynia;
      hexes[`${q},${r}`] = { terenBazowy: t, rzeka: { obecna: false, krawedzie: [] } };
    }
  }
  return { hexes, W, H };
}
{
  let violations = 0;
  let desertViolations = 0;
  let unknownShort = 0;
  let total = 0;
  let determinismFails = 0;
  const cases = [];
  for (const seed of [42, 7, 123]) {
    cases.push({ name: `wyspa 14x14 ziarno ${seed}`, make: () => ({ hexes: generatorFixture(14, 14), W: 14, H: 14 }), seed });
    cases.push({ name: `kontynent+pustynia 24x24 ziarno ${seed}`, make: continentFixture, seed });
  }
  const runCase = (c) => {
    const { hexes, W, H } = c.make();
    const res = M.generateRivers(hexes, W, H, seededRand(c.seed), { riversTier: 'high' });
    return { hexes, res };
  };
  for (const c of cases) {
    const { hexes, res } = runCase(c);
    const inv = endingInvariant(hexes, res.paths, res.kinds);
    violations += inv.landEnded;
    desertViolations += inv.desertOnly;
    unknownShort += inv.unknownShort;
    total += inv.total;
    // Determinizm dla tego samego ziarna i tej samej mapy (świeża plansza, ten sam strumień).
    const again = runCase(c).res;
    if (JSON.stringify(again) !== JSON.stringify(res)) determinismFails++;
    console.log(`  ${c.name}: rzek=${inv.total} koniec dolny poza morzem/rzeką=${inv.landEnded} oba końce na pustyni=${inv.desertOnly} krótkie (orientacja nieznana)=${inv.unknownShort}`);
  }
  assert(violations === 0, `ujście: koniec dolny każdej rzeki przy morzu lub na innej rzece (naruszeń=${violations} z ${total})`);
  assert(desertViolations === 0, `ujście: żadna rzeka nie ma obu końców na pustyni (naruszeń=${desertViolations})`);
  assert(determinismFails === 0, `determinizm: ten sam ziarno i mapa → ten sam wynik na 14×14 i 24×24 (różnic=${determinismFails})`);
}

// 10. Hierarchia ujść (dispatch R3 + DODATEK R3, właściciel 2026-12-09): duża kończy w morzu, średnia
// wpada do dużej, mała i krótki ciek wpadają do średniej. Realny generujSwiat, ziarna 42/7/123 ×
// Kontynenty/Wyspy/Pangea, poziom DUŻO (high), rozmiar Standardowy 168×120.
// Stała limitu prób (RIVER_MAX_ATTEMPTS): jedna stała, łatwa do zmiany; po ECHO Q3=B (2026-12-10) wartość 5–6.
{
  const M2 = (() => {
    const e2 = path.join(__dirname, `.river-best-effort-hier-entry-${tag}.ts`);
    const b2 = path.join(__dirname, `.river-best-effort-hier-bundle-${tag}.cjs`);
    fs.writeFileSync(e2,
      `export { generujSwiat } from '../src/map/generator';
export { RIVER_MAX_ATTEMPTS, pathEndsAtSea, getRiverHierarchyRemovedStats, getRiverBranchClearanceStats, getRiverAttemptStats } from '../src/map/gen-helpers';
export { TerenBazowy } from '../src/types/hex';`, 'utf8');
    esbuild.buildSync({
      entryPoints: [e2], bundle: true, platform: 'node', format: 'cjs', target: 'node18',
      loader: { '.ts': 'ts', '.json': 'json' }, outfile: b2, absWorkingDir: GRA, logLevel: 'silent',
    });
    const mod = require(b2);
    try { fs.unlinkSync(e2); fs.unlinkSync(b2); } catch { /* ok */ }
    return mod;
  })();
  assert(M2.RIVER_MAX_ATTEMPTS >= 3 && M2.RIVER_MAX_ATTEMPTS <= 6, `limit prób: RIVER_MAX_ATTEMPTS=${M2.RIVER_MAX_ATTEMPTS} w zakresie 3–6 (Q3=B: właściciel „np. 5–6”)`);
  const density = { rivers: 'high', forest: 'medium', desert: 'medium', relief: 'medium' };
  const viol = { main: 0, medium: 0, tributary: 0, short: 0 };
  const counts = { main: 0, medium: 0, tributary: 0, short: 0 };
  const detFails = { n: 0 };
  M2.getRiverAttemptStats(true);
  const removedTotal = { main: 0, medium: 0, tributary: 0, short: 0 };
  const clearTotal = { trimmedCells: 0, droppedBranches: 0 };
  let clearanceViolations = 0;
  let clearanceChecked = 0;
  const hexDist = (a, b) => Math.max(Math.abs(a.q - b.q), Math.abs(a.r - b.r), Math.abs((a.q + a.r) - (b.q + b.r)));
  for (const typ of ['kontynenty', 'wyspy', 'pangea']) {
    for (const seed of [42, 7, 123]) {
      M2.getRiverHierarchyRemovedStats(true);
      M2.getRiverBranchClearanceStats(true);
      const map = M2.generujSwiat(seed, 'standardowy', typ, { worldDensity: density });
      const removedStats = M2.getRiverHierarchyRemovedStats(true);
      const clearStats = M2.getRiverBranchClearanceStats(true);
      for (const kk of Object.keys(removedStats)) removedTotal[kk] += removedStats[kk];
      clearTotal.trimmedCells += clearStats.trimmedCells;
      clearTotal.droppedBranches += clearStats.droppedBranches;
      const paths = map.riverPaths ?? [];
      const kinds = map.riverPathKinds ?? [];
      const hx = map.hexes;
      const keyOf = (c) => `${c.q},${c.r}`;
      const cellsOf = (kind) => {
        const s = new Set();
        paths.forEach((p, i) => { if (kinds[i] === kind) p.forEach((c) => s.add(keyOf(c))); });
        return s;
      };
      const mainCells = cellsOf('main');
      const medCells = cellsOf('medium');
      const touches = (c, cells) => HEX_DIRS_T.some(([dq, dr]) => cells.has(keyOf({ q: c.q + dq, r: c.r + dr }))) || cells.has(keyOf(c));
      paths.forEach((p, i) => {
        const k = kinds[i];
        const a = p[0];
        const b = p[p.length - 1];
        counts[k] = (counts[k] ?? 0) + 1;
        let ok;
        // Ujście głównej: kanoniczna definicja generatora (ostatni hex w zbiorze oceanu lub przy nim),
        // a nie sam Morze+sąsiedztwo (Wybrzeże też jest wodą oceanu).
        if (k === 'main') ok = p.length > 0 && M2.pathEndsAtSea(hx, p, map.szerokoscQ, map.wysokoscR);
        else if (k === 'medium') ok = !!a && mainCells.has(keyOf(a));
        else if (k === 'tributary') ok = !!a && medCells.has(keyOf(a));
        // r4: krótki ciek ma ważne ujście, gdy kończy bieg w morzu (ciek przybrzeżny małego lądu / wypełniacz luk
        // ujść: „duża w wersji krótkiej”, duża → morze) ALBO styka się ze średnią.
        else ok = M2.pathEndsAtSea(hx, p, map.szerokoscQ, map.wysokoscR)
          || (!!a && medCells.has(keyOf(a))) || (!!b && medCells.has(keyOf(b))) || p.some((c) => touches(c, medCells));
        if (!ok) viol[k] = (viol[k] ?? 0) + 1;
      });
      // ECHO R3e: źródło (ostatni hex) średniej i małej jest >= 2 pola od KAŻDEJ rzeki innej niż rodzic i własne
      // dzieci (jedno puste pole przerwy). Geometria liczona wprost z odległości heksów (niezależnie od generatora).
      {
        const startsOn = (child, parent) => child.length > 0 && parent.some((c) => c.q === child[0].q && c.r === child[0].r);
        paths.forEach((p, i) => {
          const k = kinds[i];
          if ((k !== 'medium' && k !== 'tributary') || p.length === 0) return;
          const parentKind = k === 'medium' ? 'main' : 'medium';
          const allowed = new Set([i]);
          paths.forEach((q, j) => {
            if (j === i) return;
            if (kinds[j] === parentKind && startsOn(p, q)) allowed.add(j);
            if (k === 'medium' && kinds[j] === 'tributary' && startsOn(q, p)) allowed.add(j);
          });
          const src = p[p.length - 1];
          clearanceChecked++;
          // Pole złącza rodzeństwa (start ścieżki rodzeństwa leży NA rodzicu) jest polem RODZICA, więc nie liczy się
          // jako „cudza rzeka” (r5: fałszywy alarm 2 z 4130 — źródło małej obok złącza sąsiedniej małej na tej samej średniej).
          const allowedCells = new Set();
          allowed.forEach((j) => paths[j].forEach((c) => allowedCells.add(`${c.q},${c.r}`)));
          const bad = paths.some((q, j) => !allowed.has(j) && q.some((c) => hexDist(c, src) <= 1 && !allowedCells.has(`${c.q},${c.r}`)));
          if (bad) {
            clearanceViolations++;
            if (process.env.R3E_DEBUG) {
              const nb = paths.map((q, j) => (!allowed.has(j) && q.some((c) => hexDist(c, src) <= 1 && !allowedCells.has(`${c.q},${c.r}`))) ? `${j}:${kinds[j]}:len${q.length}` : null).filter(Boolean);
              console.log(`  R3E-VIOL ${typ} s${seed} i=${i} kind=${k} len=${p.length} src=${src.q},${src.r} start=${p[0].q},${p[0].r} nb=${nb.join(' ')}`);
            }
          }
        });
      }
      // Determinizm tylko na jednej mapie (pełne generowanie Standardowy/DUŻO trwa ~60 s; 9 map × 2 za długo).
      if (typ === 'kontynenty' && seed === 42) {
        const again = M2.generujSwiat(seed, 'standardowy', typ, { worldDensity: density });
        if (JSON.stringify(again.riverPaths) !== JSON.stringify(map.riverPaths)) detFails.n++;
      }
      console.log(`  ${typ} ziarno ${seed}: rzek=${paths.length} (duża=${paths.filter((_, i) => kinds[i] === 'main').length})`);
    }
  }
  const totalViol = Object.values(viol).reduce((x, y) => x + y, 0);
  console.log(`  naruszenia hierarchii: duża→morze=${viol.main} średnia→duża=${viol.medium} mała→średnia=${viol.tributary} ciek→średnia=${viol.short} (z ${JSON.stringify(counts)})`);
  assert(viol.main === 0, `hierarchia: każda duża kończy bieg w morzu (naruszeń=${viol.main})`);
  assert(viol.medium === 0, `hierarchia: każda średnia wpada do dużej (naruszeń=${viol.medium})`);
  assert(viol.tributary === 0 && viol.short === 0, `hierarchia: każda mała/ciek wpada do średniej (naruszeń=${viol.tributary + viol.short})`);
  assert(totalViol === 0, `hierarchia: łącznie zero naruszeń na 9 mapach (${totalViol})`);
  console.log(`  rzeki nieutworzone z braku ważnego ujścia / pustynia–pustynia (suma 9 map): ${JSON.stringify(removedTotal)}; R3e: skrócono pól źródłowych=${clearTotal.trimmedCells}, gałęzi odpadło=${clearTotal.droppedBranches}`);
  assert(clearanceViolations === 0, `ECHO R3e: źródło średniej/małej >= 2 pola od cudzej rzeki (naruszeń=${clearanceViolations} z ${clearanceChecked})`);
  const att = M2.getRiverAttemptStats();
  assert(att.mainTraceMax >= 1 && att.mainTraceMax <= M2.RIVER_MAX_ATTEMPTS,
    `limit prób: największa liczba prób na jedną główną=${att.mainTraceMax} ≤ RIVER_MAX_ATTEMPTS=${M2.RIVER_MAX_ATTEMPTS}`);
  assert(att.treeBuildMax >= 1 && att.treeBuildMax <= M2.RIVER_MAX_ATTEMPTS,
    `limit prób: największa liczba prób budowy drzewa jednej głównej=${att.treeBuildMax} ≤ RIVER_MAX_ATTEMPTS=${M2.RIVER_MAX_ATTEMPTS}`);
  assert(detFails.n === 0, `determinizm realnego generatora: ten sam ziarno → te same rzeki (różnic=${detFails.n})`);
}

console.log(`\n${passed} pass / ${failed} fail`);
try { fs.unlinkSync(bundle); fs.unlinkSync(entry); } catch { /* ok */ }
process.exit(failed === 0 ? 0 : 1);

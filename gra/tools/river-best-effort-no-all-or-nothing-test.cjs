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
  const medium = [{ q: 5, r: 6 }, { q: 5, r: 7 }, { q: 5, r: 8 }];
  const tributaryA = [{ q: 5, r: 7 }, { q: 6, r: 7 }, { q: 7, r: 7 }];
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
  // Filtr może dołożyć krótkie cieki na masach 8–56 (istniejące zachowanie); tu sprawdzamy drzewo.
  const treeKinds = res.kinds.filter((k) => k !== 'short');
  assert(res.removedPaths === 1 && treeKinds.length === 1 && treeKinds[0] === 'main',
    `sierota (średnia bez rodzica) usuwana, główna zostaje (removedPaths=${res.removedPaths})`);
}

// 5. Mała, której start leży na średniej, a średnia zostaje — mała zostaje.
{
  const hexes = landFixture();
  const main = row(3, 6, 6);
  const medium = [{ q: 5, r: 6 }, { q: 5, r: 7 }, { q: 5, r: 8 }];
  const small = [{ q: 5, r: 7 }, { q: 6, r: 7 }, { q: 7, r: 7 }];
  const res = M.enforceRiverTreeParentRatio(hexes, [main, medium, small], ['main', 'medium', 'tributary']);
  assert(res.removedPaths === 0, `mała na zachowanej średniej zostaje (removedPaths=${res.removedPaths})`);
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

console.log(`\n${passed} pass / ${failed} fail`);
try { fs.unlinkSync(bundle); fs.unlinkSync(entry); } catch { /* ok */ }
process.exit(failed === 0 ? 0 : 1);

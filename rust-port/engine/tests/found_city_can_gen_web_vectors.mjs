// R-CLAUDE-D6-ZAKLADANIE-MIAST-20261231 (D6-115, K3, runda 3): wektory `canFoundCity` z URUCHOMIONEGO KODU WEBA
// na pinie `07d2fbd72` (`gra/src/game/cities.ts:1262` `canFoundCity`, stale `MIN_CITY_DISTANCE*`, `countsTowardCityFoundingLimit`).
//
// Zakres: morze (w tym plytkie), gory, poza mapa, teren z lasem, zwykla i miasto-panstwowa odleglosc, foundingCityState,
// clusterStartSlot, limit miast per epoka (era, foundedByOwner, gameConfig brak/pusty), withinTerritory (odmowa, wywolania),
// kolejnosc odmow (poza mapa > morze > gory > za blisko > poza terytorium > limit).
//
// Uruchomienie (katalog z pinu: `git archive --format=tar -o <plik.tar> 07d2fbd72 gra/src gra/data`, rozpakowany POZA repo;
// katalog z node_modules/esbuild, np. src-tauri/frontend-v2):
//   node rust-port/engine/tests/found_city_can_gen_web_vectors.mjs <katalog gra/src+gra/data z pinu> <katalog z node_modules/esbuild> \
//     > rust-port/engine/tests/found_city_can_web_vectors.json
//
// `withinTerritory` w webie to closure z `main.ts` (`foundingTerritoryOpts`); tu podawany jako lista dozwolonych heksow
// "q,r" (`within`), co testuje obsluge tego callbacka w `canFoundCity`. Sklad wezlow terytorium jest osobna luka: patrz lista luk w `found_city.rs` (naglowek, pozycja o foundingTerritoryOpts).

import { createRequire } from 'node:module';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [webRoot, esbuildDir] = process.argv.slice(2);
if (!webRoot || !esbuildDir) throw new Error('podaj katalog z pinu (gra/src, gra/data) i katalog z esbuild');

const require = createRequire(path.join(esbuildDir, 'package.json'));
const { buildSync } = require('esbuild');
const outDir = mkdtempSync(path.join(tmpdir(), 'd6-can-found-'));

// Wejscie: cities.ts (canFoundCity) + TerenBazowy z types/hex.ts. Wszystko z pinu (webRoot).
const entry = path.join(outDir, 'entry.ts');
writeFileSync(entry, [
  `export { canFoundCity } from ${JSON.stringify(path.join(webRoot, 'gra/src/game/cities.ts'))};`,
  `export { TerenBazowy } from ${JSON.stringify(path.join(webRoot, 'gra/src/types/hex.ts'))};`,
].join('\n'));
const outFile = path.join(outDir, 'bundle.mjs');
buildSync({
  entryPoints: [entry],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  write: true,
  outfile: outFile,
  logLevel: 'silent',
});
const W = await import(pathToFileURL(outFile).href);
if (typeof W.canFoundCity !== 'function') throw new Error('brak canFoundCity');
const T = W.TerenBazowy;

const PIN = '07d2fbd72';

// Mapa: lista heksow [q, r, teren, las?]. Heks spoza listy = poza mapa.
function mapFrom(tiles) {
  const hexes = {};
  for (const [q, r, teren, las] of tiles) {
    hexes[`${q},${r}`] = { terenBazowy: teren, ...(las ? { nakladka: 'las' } : {}) };
  }
  return { hexes };
}

// Bazowa plansza: kwadrat 0..12 x 0..12 lake, z wyjatkami dla scenariuszy.
function basePlain(extra = []) {
  const tiles = [];
  for (let q = -2; q <= 14; q++) for (let r = -2; r <= 14; r++) tiles.push([q, r, T.Laka, false]);
  // Nadpisania: ostatni wpis wygrywa (Object literal).
  return mapFrom([...tiles, ...extra]);
}

const SCENARIOS = [
  { name: 'laka-ok-bez-miast', q: 5, r: 5, map: basePlain(), cities: [] },
  { name: 'morze-odmowa', q: 5, r: 5, map: basePlain([[5, 5, T.Morze, false]]), cities: [] },
  { name: 'plytkie-morze-odmowa', q: 5, r: 5, map: basePlain([[5, 5, T.PlytkieMorze, false]]), cities: [] },
  { name: 'gory-odmowa', q: 5, r: 5, map: basePlain([[5, 5, T.Gory, false]]), cities: [] },
  { name: 'wzgorza-ok', q: 5, r: 5, map: basePlain([[5, 5, T.Wzgorza, false]]), cities: [] },
  { name: 'pustynia-ok', q: 5, r: 5, map: basePlain([[5, 5, T.Pustynia, false]]), cities: [] },
  { name: 'polarny-ok', q: 5, r: 5, map: basePlain([[5, 5, T.Polarny, false]]), cities: [] },
  { name: 'rownina-z-lasem-ok', q: 5, r: 5, map: basePlain([[5, 5, T.Rownina, true]]), cities: [] },
  { name: 'poza-mapa-odmowa', q: 99, r: 99, map: basePlain(), cities: [] },
  { name: 'odleglosc-3-za-blisko', q: 8, r: 5, map: basePlain(), cities: [{ id: 'c1', ownerId: 1, q: 5, r: 5 }] },
  { name: 'odleglosc-4-ok-prog-miasto-params', q: 9, r: 5, map: basePlain(), cities: [{ id: 'c1', ownerId: 1, q: 5, r: 5 }] },
  { name: 'panstwo-miasto-istn-dist-2-za-blisko', q: 7, r: 5, map: basePlain(),
    cities: [{ id: 'cs', ownerId: 2, q: 5, r: 5, startCityState: true }] },
  { name: 'panstwo-miasto-istn-dist-3-ok', q: 8, r: 5, map: basePlain(),
    cities: [{ id: 'cs', ownerId: 2, q: 5, r: 5, startCityState: true }] },
  { name: 'zakladane-panstwo-dist-2-za-blisko', q: 7, r: 5, map: basePlain(), foundingCityState: true,
    cities: [{ id: 'c1', ownerId: 1, q: 5, r: 5 }] },
  { name: 'zakladane-panstwo-dist-3-ok', q: 8, r: 5, map: basePlain(), foundingCityState: true,
    cities: [{ id: 'c1', ownerId: 1, q: 5, r: 5 }] },
  { name: 'cluster-slot-pomija-odleglosc', q: 6, r: 5, map: basePlain(), clusterStartSlot: true,
    cities: [{ id: 'c1', ownerId: 1, q: 5, r: 5 }] },
  { name: 'limit-2-z-2-miast-odmowa', q: 12, r: 12, map: basePlain(), ownerId: 1, ownerEra: 1, gameConfig: { cityLimitBase: 2 },
    cities: [{ id: 'a', ownerId: 1, q: 0, r: 0 }, { id: 'b', ownerId: 1, q: 0, r: 12 }] },
  { name: 'limit-era-2-podnosi-o-5', q: 12, r: 12, map: basePlain(), ownerId: 1, ownerEra: 2, gameConfig: { cityLimitBase: 2 },
    cities: [{ id: 'a', ownerId: 1, q: 0, r: 0 }, { id: 'b', ownerId: 1, q: 0, r: 12 }] },
  { name: 'limit-era-0-liczy-jak-1', q: 12, r: 12, map: basePlain(), ownerId: 1, ownerEra: 0, gameConfig: { cityLimitBase: 2 },
    cities: [{ id: 'a', ownerId: 1, q: 0, r: 0 }, { id: 'b', ownerId: 1, q: 0, r: 12 }] },
  { name: 'limit-foundedByOwner-false-nie-liczy', q: 12, r: 12, map: basePlain(), ownerId: 1, ownerEra: 1, gameConfig: { cityLimitBase: 1 },
    cities: [{ id: 'a', ownerId: 1, q: 0, r: 0, foundedByOwner: false }] },
  { name: 'limit-cudze-miasta-nie-licza', q: 12, r: 12, map: basePlain(), ownerId: 1, ownerEra: 1, gameConfig: { cityLimitBase: 1 },
    cities: [{ id: 'x', ownerId: 2, q: 0, r: 0 }] },
  { name: 'limit-domyslny-10-z-9-ok', q: 12, r: 12, map: basePlain(), ownerId: 1, ownerEra: 1, gameConfig: {},
    cities: Array.from({ length: 9 }, (_, i) => ({ id: `m${i}`, ownerId: 1, q: 0, r: i * 2 })) },
  { name: 'limit-domyslny-10-z-10-odmowa', q: 12, r: 12, map: basePlain(), ownerId: 1, ownerEra: 1, gameConfig: {},
    cities: Array.from({ length: 10 }, (_, i) => ({ id: `m${i}`, ownerId: 1, q: 0, r: i * 2 })) },
  { name: 'bez-gameConfig-brak-limitu', q: 12, r: 12, map: basePlain(), ownerId: 1, ownerEra: 1,
    cities: Array.from({ length: 12 }, (_, i) => ({ id: `m${i}`, ownerId: 1, q: 0, r: i })) },
  { name: 'territorium-poza-odmowa', q: 12, r: 12, map: basePlain(), within: [[0, 0], [1, 0]],
    ownerId: 1, ownerEra: 1, gameConfig: { cityLimitBase: 10 }, cities: [{ id: 'a', ownerId: 1, q: 0, r: 0 }] },
  { name: 'territorium-w-ok', q: 6, r: 0, map: basePlain(), within: [[0, 0], [6, 0]],
    ownerId: 1, ownerEra: 1, gameConfig: { cityLimitBase: 10 }, cities: [{ id: 'a', ownerId: 1, q: 0, r: 0 }] },
  { name: 'kolejnosc-morze-przed-odlegloscia', q: 5, r: 5, map: basePlain([[5, 5, T.Morze, false]]),
    cities: [{ id: 'c1', ownerId: 1, q: 4, r: 5 }] },
  { name: 'kolejnosc-gory-przed-odlegloscia', q: 5, r: 5, map: basePlain([[5, 5, T.Gory, false]]),
    cities: [{ id: 'c1', ownerId: 1, q: 4, r: 5 }] },
  { name: 'kolejnosc-odleglosc-przed-terytorium', q: 6, r: 5, map: basePlain(), within: [[0, 0]],
    ownerId: 1, ownerEra: 1, gameConfig: { cityLimitBase: 10 }, cities: [{ id: 'c1', ownerId: 1, q: 5, r: 5 }] },
  { name: 'kolejnosc-terytorium-przed-limitem', q: 12, r: 12, map: basePlain(), within: [[0, 0]],
    ownerId: 1, ownerEra: 1, gameConfig: { cityLimitBase: 1 }, cities: [{ id: 'a', ownerId: 1, q: 0, r: 0 }] },
  { name: 'kolejnosc-odleglosc-przed-limitem', q: 1, r: 0, map: basePlain(),
    ownerId: 1, ownerEra: 1, gameConfig: { cityLimitBase: 1 }, cities: [{ id: 'a', ownerId: 1, q: 0, r: 0 }] },
];

function runWeb(s) {
  const opts = {};
  const calls = [];
  if (s.within) {
    const allowed = new Set(s.within.map(([q, r]) => `${q},${r}`));
    opts.withinTerritory = (q, r) => { calls.push([q, r]); return allowed.has(`${q},${r}`); };
  }
  if (s.foundingCityState !== undefined) opts.foundingCityState = s.foundingCityState;
  if (s.clusterStartSlot !== undefined) opts.clusterStartSlot = s.clusterStartSlot;
  if (s.ownerId !== undefined) opts.ownerId = s.ownerId;
  if (s.ownerEra !== undefined) opts.ownerEra = s.ownerEra;
  if (s.gameConfig !== undefined) opts.gameConfig = s.gameConfig;
  const cities = s.cities.map((c) => ({
    id: c.id, ownerId: c.ownerId, q: c.q, r: c.r, name: c.id, population: 1,
    ...(c.startCityState !== undefined ? { startCityState: c.startCityState } : {}),
    ...(c.foundedByOwner !== undefined ? { foundedByOwner: c.foundedByOwner } : {}),
  }));
  const res = W.canFoundCity(s.q, s.r, cities, s.map, opts);
  return { ok: res.ok, reason: res.reason, withinCalls: calls };
}

const out = {
  pin: PIN,
  scenarios: SCENARIOS.map((s) => {
    const { map, ...rest } = s;
    return {
      ...rest,
      map: Object.entries(map.hexes).map(([k, h]) => {
        const [q, r] = k.split(',').map(Number);
        return { q, r, teren: h.terenBazowy, las: h.nakladka === 'las' };
      }),
      web: runWeb(s),
    };
  }),
};
process.stdout.write(JSON.stringify(out, null, 2) + '\n');

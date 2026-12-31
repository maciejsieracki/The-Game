// R-CLAUDE-R3D-D3-PODSWIETLENIE-BUDOWY-20261223: wektory podswietlenia budowy ulepszen z URUCHOMIONEGO weba
// (pin 07d2fbd72). Konsument: tests/r3d_podswietlenie_budowy.rs.
//
// Uruchomienie (z dowolnego katalogu; nic nie jest budowane ani zapisywane w gra/):
//   ESBUILD=<katalog node_modules/esbuild> node gen_podswietlenie_budowy.mjs <wyjscie.json>
//
// Zrodla czytane WYLACZNIE przez `git show <PIN>:<plik>` (wtyczka esbuild nizej). Wykonywany kod weba:
//   * mapa: `generujSwiat` (map/generator.ts) - zloza (`hex.zloze`), rzeki (`hex.rzeka`, `riverPaths`);
//   * main.ts, tekst funkcji wyciety po kotwicach i skompilowany bez zmian: `playerCityNodes`,
//     `buildAllTerritoryNodes`, `ownUnitHexKeysForOwner`, `collectPlacedImprovementKeys`,
//     `improvementKeyToUlepszenie` + `syncHexUlepszenieFields`, `refreshBuildApi`, `refreshBuildHighlight`;
//   * reguly: map/improvement-build.ts i wszystko, co importuje.
// Atrapy (stan UI i renderer): `unitRenderer`, warstwa kopalni, `three` i inne pakiety npm.
//
// Web liczy na wlasnym, pelnym terenie i nakladce (R-CLAUDE-D4-TERENY-8-20261223); oba trafiaja do wektorow
// (`teren`, `zlozaNakladka`), wiec test sprawdza tez, ze sesja portu ma te sama mape
// (pod miastami bez lasu).
//
// The web generator keeps part of the clay and the horses in the overlay (`Nakladka.ZlozeGliny`, `.ZlozeKonia`);
// the session state keeps them too (D4-21). `wynik` is always the web on its real map. When the web without
// those overlays gives another set, that set is in `bezNakladekZloz`: the test expects it from the port with the
// overlay deposits removed from the state.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PIN = '07d2fbd72f758705f8e1d59cc4968027ffbafe75';
const out = process.argv[2];
if (!out) throw new Error('uzycie: ESBUILD=<...> node gen_podswietlenie_budowy.mjs <wyjscie.json>');
const here = path.dirname(fileURLToPath(import.meta.url));
const git = (...a) => execFileSync('git', a, { cwd: here, maxBuffer: 1 << 28 }).toString();
const top = git('rev-parse', '--show-toplevel').trim();
const files = new Set(
  execFileSync('git', ['ls-tree', '-r', '--name-only', PIN, 'gra/src', 'gra/data'], { cwd: top, maxBuffer: 1 << 28 })
    .toString().split('\n'),
);
const show = (f) => git('show', `${PIN}:${f}`);

const main = show('gra/src/main.ts');
/** Tekst od jedynej kotwicy do pierwszego konca (oba wlacznie). */
function cut(start, end = '\n    }\n') {
  const parts = main.split(start);
  if (parts.length !== 2) throw new Error(`kotwica ${parts.length - 1}x: ${start}`);
  const stop = parts[1].indexOf(end);
  if (stop < 0) throw new Error(`brak konca: ${start}`);
  return start + parts[1].slice(0, stop + end.length);
}
const FN = [
  'function playerCityNodes(): CityNode[] {',
  'function buildAllTerritoryNodes(): TerritoryNode[] {',
  'function ownUnitHexKeysForOwner(ownerId: number): Set<string> {',
  'function collectPlacedImprovementKeys(): Set<string> {',
  'function improvementKeyToUlepszenie(',
  'function syncHexUlepszenieFields(hexKey: string, playerLayers: PlacedLayers): void {',
  'function refreshBuildApi(): void {',
  'function refreshBuildHighlight(): void {',
].map((s) => cut(s)).join('\n');

const harness = `
import { generujSwiat, rozmiarFromMenuLabel } from './map/generator';
import { DEFAULT_WORLD_DENSITY, defaultLandFractionPercentForTyp } from './map/newGameMapDefaults';
import { createImprovementBuildApi, collectRoadKeys, isMineImprovementKey } from './map/improvement-build';
import { filterBuildHighlightHexes, IMPROVEMENT_BUILD_HIGHLIGHT_OPACITY } from './render/buildHighlight';
import { isImprovementAllowedForCiv } from './game/terrain-improvements';
import { hasTradeRouteResourceAccess } from './game/trade-routes';
import { canFoundCity } from './game/cities';
import { clearForestUnderCity } from './game/city-hex-clear';
import { fortTerritoryNodes } from './game/fort-territory';
import { IMPROVEMENTS } from './render/improvements';
import { Ulepszenie } from './types/hex';
type CityNode = any; type TerritoryNode = any; type PlacedLayers = any; type ImprovementKey = any;
export { DEFAULT_WORLD_DENSITY, defaultLandFractionPercentForTyp, canFoundCity, clearForestUnderCity };
export const KEYS = IMPROVEMENTS.map((i: any) => i.key);
export const world = (label: string, seed: number, typ: any, genOpts: any) =>
  generujSwiat(seed, rozmiarFromMenuLabel(label), typ, genOpts);
export function highlight(env: any, keys: string[]) {
  const { map, cities, player, units } = env;
  const fortNodes: any[] = [];
  const hexClearingStates = new Map<string, any>();
  const pendingImprovementsTurn = { getUndoKeySet: () => new Set<string>() };
  const tradeRouteResourceGrants: any = [];
  const citySurowceSumForOwner = (_o: number): any => ({ kon: env.horses });
  const applyBuildRequest = (_r: any) => {};
  const keyOf = (q: number, r: number) => q + ',' + r;
  const placedImprovements = new Map<string, string[]>();
  let activeImprovementKey: any = null;
  let buildApi: any = null;
  const buildModeOpen = true, foundCityMode = false, activeWonderId = null;
  const canFoundPlayerCityAt: any = null, isInStartReveal: any = null, qualifyingWonderHexesForPlayer: any = null;
  let layer: any = null;
  const clearMineEligibleOverlay = () => {};
  const refreshMineEligibleOverlay = (h: any[]) => { layer = { kind: 'mine', hexes: h.map((x) => keyOf(x.q, x.r)) }; };
  const unitRenderer = {
    clearHighlight() { layer = null; },
    setHighlight(s: Set<string>) { layer = { kind: 'improvement', hexes: [...s] }; },
  };
  ${FN}
  for (const [q, r, layers] of env.layers) {
    placedImprovements.set(keyOf(q, r), [...layers]);
    syncHexUlepszenieFields(keyOf(q, r), layers);
  }
  const res: any = {};
  for (const key of keys) {
    activeImprovementKey = key;
    refreshBuildApi();
    refreshBuildHighlight();
    res[key] = layer;
  }
  const single = env.layers.map(([q, r]: any) => map.hexes[keyOf(q, r)].ulepszenie);
  return { res, single };
}
`;

// Atrapa pakietu npm: kazde pole, wywolanie i `new` zwraca te sama atrape. `import * as X` esbuilda buduje
// obiekt z prototypem modulu, wiec atrapa jest tez wlasnym prototypem tego obiektu.
const STUB = `const P = new Proxy(function () {}, {
  get: (t, k) => k === '__esModule' ? false : k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? undefined : P,
  set: () => true, apply: () => P, construct: () => P,
});
module.exports = Object.create(P);`;
const esbuild = await import(pathToFileURL(path.join(process.env.ESBUILD ?? 'esbuild', 'lib', 'main.js')).href);
const bundle = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'podsw-')), 'web.mjs');
await esbuild.build({
  stdin: { contents: harness, resolveDir: '/pin/gra/src', loader: 'ts', sourcefile: '/pin/gra/src/__harness.ts' },
  bundle: true, format: 'esm', platform: 'node', outfile: bundle, logLevel: 'error',
  plugins: [{
    name: 'pin',
    setup(b) {
      b.onResolve({ filter: /.*/ }, (a) => {
        if (!a.path.startsWith('.')) return { path: a.path, namespace: 'stub' };
        const base = path.posix.join(a.resolveDir, a.path.split('?')[0]).replace(/^\/pin\//, '');
        const hit = [base, `${base}.ts`, `${base}/index.ts`, base.replace(/\.js$/, '.ts')].find((f) => files.has(f));
        if (!hit) throw new Error(`brak w pinie: ${a.path} z ${a.importer}`);
        return { path: `/pin/${hit}`, namespace: 'pin' };
      });
      b.onLoad({ filter: /.*/, namespace: 'pin' }, (a) => {
        const f = a.path.replace(/^\/pin\//, '');
        const ext = path.extname(f);
        const loader = { '.ts': 'ts', '.json': 'json' }[ext] ?? 'text';
        return { contents: show(f), loader, resolveDir: path.posix.dirname(a.path) };
      });
      b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: STUB, loader: 'js' }));
    },
  }],
});
const web = await import(pathToFileURL(bundle).href);

// ---- mapa ------------------------------------------------------------------------------------------

const quiet = (fn) => {
  const { info, log } = console;
  console.info = console.log = () => {};
  try { return fn(); } finally { console.info = info; console.log = log; }
};
/** Litera heksu w polu `teren`: kod terenu bazowego, wielka litera = las. */
const LETTER = {
  laka: 'l', rownina: 'r', wzgorza: 'w', gory: 'g', pustynia: 'p', polarny: 'b', plytkie_morze: 's', morze: 'm',
};
function letter(h) {
  const c = LETTER[h.terenBazowy];
  if (!c) throw new Error(`nieznany teren ${h.terenBazowy}`);
  return h.nakladka === 'las' ? c.toUpperCase() : c;
}
const depositOverlay = (h) => h.nakladka.startsWith('zloze_');
const SWAP = { miedz: 'zelazo', zelazo: 'zloto', zloto: 'cyna', cyna: 'miedz', sol: 'glina', glina: 'sol' };
/** Kopia mapy ze zmiana `zmiana` (te same nazwy obsluguje test w Rust). */
function variant(map, zmiana, overlays = true) {
  const m = { ...map, hexes: {}, riverPaths: map.riverPaths };
  if (zmiana === 'bez_rzek' || zmiana === 'rzeki_tylko_heksy') m.riverPaths = [];
  for (const [k, h] of Object.entries(map.hexes)) {
    const c = { ...h, rzeka: { ...h.rzeka }, ulepszenie: 'brak' };
    if (!overlays && depositOverlay(h)) c.nakladka = 'brak';
    if (zmiana === 'bez_zloz') { delete c.zloze; delete c.zlozeMinEra; }
    if (zmiana === 'zloza_przestawione' && c.zloze) c.zloze = SWAP[c.zloze] ?? c.zloze;
    // Stare zapisy webu: `zloze === 'konie'` (`hexHasHorseDeposit`, terrain-improvements.ts:399-402).
    if (zmiana === 'zloza_jako_konie' && c.zloze) c.zloze = 'konie';
    if (zmiana === 'bez_rzek' || zmiana === 'rzeki_tylko_sciezki') c.rzeka = { ...c.rzeka, obecna: false };
    m.hexes[k] = c;
  }
  return m;
}
const dist = (a, b) => (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[0] + a[1] - b[0] - b[1])) / 2;

/** Miasta gracza: zachlannie tam, gdzie w promieniu 5 jest najwiecej roznych skutkow zloz (i rzeka). */
function pickCities(map, n) {
  const hexes = Object.values(map.hexes);
  const land = hexes.map((h) => [h.coords.q, h.coords.r]).filter(([q, r]) => web.canFoundCity(q, r, [], map).ok);
  const marks = hexes.flatMap((h) => {
    const at = [h.coords.q, h.coords.r];
    const o = [];
    if (h.zloze === 'sol' || h.zloze === 'glina') o.push({ at, k: h.zloze });
    else if (h.zloze && h.terenBazowy === 'wzgorza') o.push({ at, k: h.zloze });
    if (h.rzeka.obecna) o.push({ at, k: 'rzeka' });
    return o;
  });
  const have = new Map();
  const cities = [];
  while (cities.length < n) {
    let best = null;
    for (const c of land) {
      if (cities.some((x) => dist(x, c) < 7)) continue;
      const kinds = new Set(marks.filter((x) => dist(x.at, c) <= 5).map((x) => x.k));
      let s = 0;
      for (const k of kinds) s += 1 / (1 + 4 * (have.get(k) ?? 0));
      if (!best || s > best.s) best = { c, s, kinds };
    }
    cities.push(best.c);
    for (const k of best.kinds) have.set(k, (have.get(k) ?? 0) + 1);
  }
  // Miasto AI 6 pol od pierwszego miasta gracza: czesc zloz i rzek lezy na cudzym terytorium.
  const ai = land.find((c) => dist(c, cities[0]) === 6 && cities.every((x) => dist(x, c) >= 4));
  if (!ai) throw new Error('brak pola na miasto AI');
  return [...cities.map(([q, r]) => [q, r, 0]), [...ai, 1]];
}

const EPOKI = { kamien: 1, zelazo: 3 };
const MAPS = [
  { nazwa: 'standard42', mapSize: 'Standardowy', seed: 42, typSwiata: 'kontynenty', miasta: 6 },
  { nazwa: 'malenki1234', mapSize: 'Malenki', seed: 1234, typSwiata: 'kontynenty', miasta: 4 },
];
const G = { civ: 'rzymianie', epoka: 'kamien', konie: 0 };
const CASES = [
  ['brak', G], ['bez_zloz', G], ['bez_rzek', G], ['rzeki_tylko_sciezki', G], ['rzeki_tylko_heksy', G],
  ['zloza_przestawione', G], ['zloza_jako_konie', G],
  ['brak', { civ: 'inkowie', epoka: 'zelazo', konie: 0 }],
  ['brak', { civ: 'rzymianie', epoka: 'zelazo', konie: 50 }],
];

const maps = [];
for (const spec of MAPS) {
  const civTypesCount = 6;
  const cityStatesCount = 4;
  const genOpts = {
    worldDensity: { ...web.DEFAULT_WORLD_DENSITY },
    mapSizeMenuLabel: spec.mapSize,
    landFraction: web.defaultLandFractionPercentForTyp(spec.typSwiata) / 100,
    difficulty: 'normalny',
    civTypesCount,
    cityStatesCount,
    villageRewardsEnabled: true,
  };
  const map = quiet(() => web.world(spec.mapSize, spec.seed, spec.typSwiata, genOpts));
  const cities = pickCities(map, spec.miasta);
  // Regula webu przy zakladaniu miasta: pod miastem nie ma lasu.
  for (const [q, r] of cities) web.clearForestUnderCity(map, q, r);
  const run = (zmiana, g, layers, overlays = true) => web.highlight({
    map: variant(map, zmiana, overlays),
    cities: cities.map(([q, r, ownerId]) => ({ q, r, ownerId, population: 1 })),
    player: { civType: g.civ, era: EPOKI[g.epoka], zbadane: new Set() },
    units: [], horses: g.konie, layers,
  }, web.KEYS);

  // Ulepszenia juz stojace: takze na heksie ze zlozem i przy rzece.
  const base = run('brak', G, []).res;
  const used = new Set(cities.map(([q, r]) => `${q},${r}`));
  const layers = [];
  const put = (key, ...ls) => {
    const k = base[key].hexes.find((h) => !used.has(h));
    if (!k) return;
    used.add(k);
    layers.push([...k.split(',').map(Number), ls]);
  };
  put('kopalnia_miedzi', 'kopalnia_miedzi');
  put('kopalnia_zelaza', 'droga');
  put('glinianka', 'glinianka');
  put('irygacja', 'farma', 'droga');
  put('irygacja', 'irygacja');
  put('irygacja', 'bydlo');
  put('tartak', 'tartak');
  put('farma', 'stadnina');

  const hexes = Object.values(map.hexes);
  const zloza = hexes.filter((h) => h.zloze).map((h) => `${h.coords.q},${h.coords.r}:${h.zloze}:${h.zlozeMinEra ?? ''}`);
  const zlozaNakladka = hexes.filter(depositOverlay).map((h) => `${h.coords.q},${h.coords.r}:${h.nakladka}`);
  const rzeki = hexes.filter((h) => h.rzeka?.obecna).map((h) => `${h.coords.q},${h.coords.r}`);
  const teren = [];
  for (let r = 0; r < map.wysokoscR; r++) {
    let row = '';
    for (let q = 0; q < map.szerokoscQ; q++) row += letter(map.hexes[`${q},${r}`]);
    teren.push(row);
  }
  const przypadki = CASES.map(([zmiana, g]) => {
    const { res } = run(zmiana, g, layers);
    const plain = run(zmiana, g, layers, false).res;
    const gap = web.KEYS.filter((k) => JSON.stringify(plain[k]) !== JSON.stringify(res[k]));
    return {
      zmiana, ...g,
      wynik: Object.fromEntries(web.KEYS.map((k) => [k, res[k]])),
      bezNakladekZloz: Object.fromEntries(gap.map((k) => [k, plain[k]])),
    };
  });
  const single = run('brak', G, layers).single;
  maps.push({
    ...spec, civTypesCount, cityStatesCount, szerokosc: map.szerokoscQ, wysokosc: map.wysokoscR,
    miasta: cities, ulepszenia: layers.map(([q, r, ls], i) => [q, r, single[i], ls]),
    teren, zloza, zlozaNakladka, rzeki, sciezki: map.riverPaths.map((p) => p.map((c) => `${c.q},${c.r}`).join(';')), przypadki,
  });

  // Pomiar pomocniczy (nie trafia do wektorow).
  const n = (c, k) => c.wynik[k]?.hexes.length ?? 0;
  for (const c of przypadki) {
    console.log(`${spec.nazwa} ${c.zmiana} ${c.civ}/${c.epoka}/${c.konie}: ${web.KEYS.map((k) => `${k}=${n(c, k)}`).join(' ')}`);
    for (const [k, v] of Object.entries(c.bezNakladekZloz)) {
      console.log(`  D4-21 ${k}: web=${n(c, k)} bez nakladek zloz=${v?.hexes.length ?? 0}`);
    }
  }
}
fs.writeFileSync(out, `{"pin":"${PIN}","klucze":${JSON.stringify(web.KEYS)},"mapy":[\n${maps.map((m) => JSON.stringify(m)).join(',\n')}\n]}\n`);
console.log(`ok -> ${out} (${fs.statSync(out).size} B)`);

// R-CLAUDE-TURA-AI-D-B-20261222 (B1): generator wektorow D-B WYKONUJE kod z pinu (nie transkrypcja reki).
//
// Zrodlo (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, tylko odczyt, poza repo): `gra/src/game/ai.ts`
// `decideAITurn` z prawdziwymi danymi gry, `createAiMarchGuard` (`ai-march-guard.ts`) i `civAiProfileForTyp`
// (`civ-ai-data.ts`). Bundlowane esbuildem; `three` zastepuje atrapa. Opcje, ktore `main.ts:40941-41054` dodaje do
// `decideAITurn` i ktore wczesniejsze czesci (A..D-A) zostawialy niezdefiniowane:
//  - `civAiProfile` (ekspansywnosc, sklonnoscDoPodboju, priorytety panelu) -> klasa `profile`;
//  - `powerRank` (+ `currentTurn`) -> premie tury celu mocy (zakladanie +25, produkcja +40) -> klasa `profile`;
//  - `powerOfOwner` -> wybor celu marszu 4c wg mocy wlasciciela miasta -> klasa `power`;
//  - `marchGuard` (`createAiMarchGuard`, zgoda na przemarsz z umow) -> klasa `guard`.
// Klasa `profiles` = tabela `civAiProfileForTyp(typ, trudnosc)` dla wszystkich cywilizacji macierzy.
// Scenariusze wojenne nie maja jednostek wroga (galezie obrony domu 4b2 / `applyHomeWarPriorities` sa w B2).
// Mapa: kafle w kolejnosci r-zewnetrzne, q-wewnetrzne (jak `PlayableState.map.tiles` w tescie Rust).
//
// Uzycie (WEB_ROOT = wynik `git archive <pin> gra/src gra/data | tar -x -C <katalog>`, poza repo; Node 22):
//   ESBUILD=<sciezka do esbuild> node rust-port/engine/tests/p6_tura_ai_db_gen.mjs <WEB_ROOT> <PIN_SHA> \
//     > rust-port/engine/tests/p6_tura_ai_db_vectors/vectors.json
import { mkdtempSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [WEB_ROOT, PIN] = process.argv.slice(2);
if (!WEB_ROOT || !PIN) throw new Error('uzycie: gen.mjs <WEB_ROOT> <PIN_SHA>');
const ESBUILD = process.env.ESBUILD;
if (!ESBUILD) throw new Error('ustaw ESBUILD=<sciezka do esbuild>');

const dir = mkdtempSync(path.join(tmpdir(), 'tura-ai-db-'));
const stub = path.join(dir, 'three-stub.mjs');
writeFileSync(
  stub,
  `class S { constructor(){ return new Proxy(this,{get:(t,k)=>k in t?t[k]:(()=>new S())}); } }
export const Color=S,Vector3=S,Vector2=S,Mesh=S,Group=S,BufferGeometry=S,Material=S,MeshStandardMaterial=S,MeshBasicMaterial=S,Object3D=S,Matrix4=S,Quaternion=S,Euler=S,BoxGeometry=S,CylinderGeometry=S,ConeGeometry=S,SphereGeometry=S,PlaneGeometry=S,BufferAttribute=S,Float32BufferAttribute=S,InstancedMesh=S,Shape=S,ExtrudeGeometry=S,MeshLambertMaterial=S,LineBasicMaterial=S,Line=S,LineSegments=S,TorusGeometry=S,CircleGeometry=S,RingGeometry=S,DoubleSide=2,FrontSide=0,BackSide=1,Fog=S,Texture=S,CanvasTexture=S,SpriteMaterial=S,Sprite=S,Path=S,ShapeGeometry=S,Raycaster=S,MathUtils={},LatheGeometry=S,TubeGeometry=S,CatmullRomCurve3=S,IcosahedronGeometry=S,OctahedronGeometry=S,TetrahedronGeometry=S,DodecahedronGeometry=S,CapsuleGeometry=S,MeshPhongMaterial=S,ShaderMaterial=S,AdditiveBlending=2,NormalBlending=1,Points=S,PointsMaterial=S,Box3=S,Sphere=S,Clock=S,AmbientLight=S,DirectionalLight=S,PointLight=S,HemisphereLight=S,Scene=S,PerspectiveCamera=S,OrthographicCamera=S,WebGLRenderer=S,SRGBColorSpace='srgb',LinearFilter=1,NearestFilter=2,RepeatWrapping=3,ClampToEdgeWrapping=4,DataTexture=S,TextureLoader=S;
`,
);
const entry = path.join(dir, 'entry.ts');
const src = path.join(WEB_ROOT, 'gra', 'src');
writeFileSync(
  entry,
  [
    `export { decideAITurn } from '${src}/game/ai';`,
    `export { loadGameData } from '${src}/data/loader';`,
    `export { availableProduction } from '${src}/game/production';`,
    `export { computePath, buildMoveOccupancy, keyOf } from '${src}/units/setup';`,
    `export { foreignCityHexKeys } from '${src}/game/city-hex-movement';`,
    `export { truncatePathWithinBudget } from '${src}/game/ai-move-range';`,
    `export { trimPathToStackRoom } from '${src}/game/army-stack-limit';`,
    `export { buildingStockCost, canAffordBuildingStock, ownerResourceStockAll } from '${src}/game/building-stock-cost';`,
    `export { createAiMarchGuard } from '${src}/game/ai-march-guard';`,
    `export { resetHomeWarMemory } from '${src}/game/ai-war-home-defense';`,
    `export { civAiProfileForTyp } from '${src}/game/civ-ai-data';`,
    `export { loadCivMatrix } from '${src}/game/civ-matrix';`,
    `export { canAffordUnitRecruitFull } from '${src}/game/economy-upkeep';`,
    '',
  ].join('\n'),
);
const out = path.join(dir, 'bundle.mjs');
execFileSync(
  ESBUILD,
  [entry, '--bundle', '--platform=node', '--format=esm', `--outfile=${out}`, `--alias:three=${stub}`, '--log-level=error'],
  { stdio: ['ignore', 'inherit', 'inherit'] },
);
// Web loguje diagnostyke przez console.log; stdout generatora to wylacznie JSON.
console.log = (...a) => console.error(...a);
const B = await import(pathToFileURL(out).href);
const data = B.loadGameData();


const RUCH = { Wojownik: 2, Zwiadowca: 3, 'Łucznik': 2 };
const CATEGORY = { Wojownik: 'miecznik', Zwiadowca: 'zwiadowca', 'Łucznik': 'lucznik' };
const ALL_TECHS = data.tech.map((t) => t.Technologia).filter(Boolean);
const TERRAIN = { P: { base: 'rownina' }, H: { base: 'wzgorza' }, F: { base: 'rownina', nak: 'las' }, W: { base: 'morze' } };
function plainGrid(w, h) {
  return Array.from({ length: h }, () => 'P'.repeat(w));
}
function mkMap(grid) {
  const h = grid.length;
  const w = grid[0].length;
  const hexes = {};
  for (let r = 0; r < h; r++)
    for (let q = 0; q < w; q++) {
      const t = TERRAIN[grid[r][q]];
      hexes[`${q},${r}`] = {
        coords: { q, r }, terenBazowy: t.base, nakladka: t.nak ?? 'brak', ulepszenie: 'brak', wlasciciel: null,
        wioska: { istnieje: false, ludnosc: 0 }, widocznosc: {}, rzeka: { obecna: false },
      };
    }
  return { szerokoscQ: w, wysokoscR: h, hexes, seed: 1, rzeki: [] };
}
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
function seededGrid(w, h, seed, safe) {
  const rnd = rng(seed);
  const rows = [];
  for (let r = 0; r < h; r++) {
    let row = '';
    for (let q = 0; q < w; q++) {
      const x = rnd();
      row += x < 0.08 ? 'W' : x < 0.26 ? 'H' : x < 0.42 ? 'F' : 'P';
    }
    rows.push(row);
  }
  for (const [q, r] of safe) rows[r] = rows[r].slice(0, q) + 'P' + rows[r].slice(q + 1);
  return rows;
}
function mkUnits(list) {
  return list.map(([id, owner, typeId, q, r]) => ({
    id: String(id), ownerId: owner, typeId, category: CATEGORY[typeId], q, r, ruch: RUCH[typeId], ruchLeft: RUCH[typeId],
  }));
}
function mkCities(list) {
  return list.map(([id, owner, q, r, population]) => ({ id: String(id), ownerId: owner, q, r, name: `C${id}`, population }));
}
const ERA = { kamien: 1, braz: 2, zelazo: 3 };
const MARCH_KINDS = new Set(['MilitaryMarch', 'DefensiveAlliance', 'FullAlliance']);

// Wejscie `decideAITurn` jak w `main.ts`: `isProductionAllowed` z `availableProduction`, `canAfford` z puli panstwa.
function decide(sc, units, cities, map, built) {
  const cap = (sc.capitals ?? []).map(String);
  const war = new Set(sc.war ?? []);
  const epoch = ERA[sc.epoch ?? 'kamien'];
  const opts = {
    currentTurn: sc.turn,
    canEngageOwner: (o) => war.has(o),
    atWarWithCiv: war.size > 0,
    capitalCityId: cap.length ? cap[0] : undefined,
    pracaAvailable: sc.praca ?? 0,
    cityBuildings: built,
    civEra: epoch,
    canAfford: (cityId, buildingId) => {
      const c = cities.find((x) => x.id === cityId);
      if (!c) return true;
      const def = data.buildings.find((b) => b.id === buildingId);
      if (def) {
        const cost = B.buildingStockCost(def);
        if (Object.keys(cost).length === 0) return true;
        return B.canAffordBuildingStock(B.ownerResourceStockAll(cities, c.ownerId), cost);
      }
      const unitDef = data.units.find((u) => u.Jednostka === buildingId);
      if (!unitDef) return true;
      return B.canAffordUnitRecruitFull(B.ownerResourceStockAll(cities, c.ownerId), unitDef);
    },
    isProductionAllowed: (cityId, itemId) => {
      const c = cities.find((x) => x.id === cityId);
      if (!c) return false;
      const items = B.availableProduction(c, data, sc.techs ?? [], {
        epoch, builtBuildingIds: built[cityId] ?? [], productionQueue: [], ownerId: sc.ai,
        isCapital: cap.includes(cityId), showStockGatedUnits: true, showResourceGatedBuildings: true,
      });
      return items.some((a) => a.id === itemId || a.nazwa === itemId);
    },
  };
  if (sc.profile) {
    opts.civAiProfile = {
      ekspansywnosc: sc.profile.expansiveness, sklonnoscDoPodboju: sc.profile.conquest,
      priorytetMilitarny: sc.profile.military, priorytetEkonomia: sc.profile.economy, priorytetNauka: sc.profile.science,
    };
  }
  if (sc.powerRank !== undefined) opts.powerRank = sc.powerRank;
  if (sc.power) opts.powerOfOwner = (oid) => sc.power[String(oid)] ?? 0;
  let guard;
  if (sc.guard && war.size > 0) {
    const treaties = sc.treaties ?? [];
    const nodes = cities.map((c) => ({ q: c.q, r: c.r, ownerId: c.ownerId, pop: c.population, level: 1 }));
    guard = B.createAiMarchGuard({
      ownerId: sc.ai,
      nodes,
      isPassageAllowed: (t) => t === sc.ai || war.has(t)
        || treaties.some(([kind, a, b]) => MARCH_KINDS.has(kind) && ((a === sc.ai && b === t) || (a === t && b === sc.ai))),
    });
    opts.marchGuard = guard;
  }
  // The module-level home-war hysteresis must not leak between scenarios.
  B.resetHomeWarMemory();
  const raw = B.decideAITurn(sc.ai, units, cities, map, data, opts);
  return { raw, stats: guard ? { ...guard.stats } : null };
}
function normalize(raw) {
  return raw.map((c) => {
    switch (c.type) {
      case 'build': return { type: 'build', cityId: Number(c.cityId), buildingId: c.buildingId };
      case 'move': return { type: 'move', unitId: Number(c.unitId), toQ: c.toQ, toR: c.toR };
      case 'attack': return { type: 'attack', unitId: Number(c.unitId), targetUnitId: Number(c.targetUnitId) };
      case 'foundCityAt': return { type: 'foundCityAt', q: c.q, r: c.r };
      default: return { type: c.type };
    }
  });
}

const W = 'Wojownik';
const L = 'Łucznik';
const Z = 'Zwiadowca';
const WARFARE = (extra) => ({ ai: 2, turn: 30, capitals: [10], war: [1], ...extra });
const prof = (e, s, m = 5, ec = 5, sc = 5) => ({ expansiveness: e, conquest: s, military: m, economy: ec, science: sc });

const scenarios = [];
// ----- guard: trzecia cywilizacja (3) miedzy AI (2, miasto 10) a wrogiem (1, miasto 11).
const G = (name, extra) => scenarios.push({ class: 'guard', guard: true, name, ...WARFARE({}), w: 24, h: 24, techs: [], ...extra });
G('g01_objazd_trzecia_cywilizacja_bez_umowy', { units: [[1, 2, W, 3, 4]], cities: [[10, 2, 3, 3, 3], [11, 1, 19, 4, 2], [12, 3, 11, 4, 5]] });
G('g02_umowa_przemarszu_prosto', { treaties: [['MilitaryMarch', 2, 3]], units: [[1, 2, W, 3, 4]], cities: [[10, 2, 3, 3, 3], [11, 1, 19, 4, 2], [12, 3, 11, 4, 5]] });
G('g03_sojusz_obronny_prosto', { treaties: [['DefensiveAlliance', 3, 2]], units: [[1, 2, W, 3, 4]], cities: [[10, 2, 3, 3, 3], [11, 1, 19, 4, 2], [12, 3, 11, 4, 5]] });
G('g04_wojna_z_trzecia_prosto', { war: [1, 3], units: [[1, 2, W, 3, 4]], cities: [[10, 2, 3, 3, 3], [11, 1, 19, 4, 2], [12, 3, 11, 4, 5]] });
G('g05_brak_objazdu_waska_mapa', { h: 9, units: [[1, 2, W, 3, 4]], cities: [[10, 2, 3, 3, 3], [11, 1, 19, 4, 2], [12, 3, 11, 4, 6]] });
G('g06_cel_na_cudzym_terenie', { units: [[1, 2, W, 3, 4]], cities: [[10, 2, 3, 3, 3], [11, 1, 13, 4, 2], [12, 3, 11, 4, 5]] });
G('g07_jednostka_na_cudzym_terenie_wyjscie', { units: [[1, 2, W, 9, 4]], cities: [[10, 2, 3, 3, 3], [11, 1, 20, 4, 2], [12, 3, 11, 4, 5]] });
G('g08_umowa_odwrotnego_kierunku_nie_dotyczy_wroga', { treaties: [['OpenBorders', 2, 3]], units: [[1, 2, W, 3, 4]], cities: [[10, 2, 3, 3, 3], [11, 1, 19, 4, 2], [12, 3, 11, 4, 5]] });
G('g09_dwie_jednostki_ten_sam_start', { units: [[1, 2, W, 3, 4], [2, 2, W, 3, 4]], cities: [[10, 2, 3, 3, 3], [11, 1, 19, 4, 2], [12, 3, 11, 4, 5]] });
G('g10_lucznik_i_wojownik', { units: [[1, 2, W, 3, 4], [2, 2, L, 4, 4]], cities: [[10, 2, 3, 3, 3], [11, 1, 19, 4, 2], [12, 3, 11, 4, 5]] });
G('g11_dwa_obce_miasta', { units: [[1, 2, W, 3, 4]], cities: [[10, 2, 3, 3, 3], [11, 1, 19, 4, 2], [12, 3, 11, 4, 5], [13, 3, 11, 12, 3]] });
G('g12_obce_miasto_blisko_wlasnego_terytorium', { units: [[1, 2, W, 5, 5]], cities: [[10, 2, 3, 3, 3], [11, 1, 17, 12, 2], [12, 3, 10, 9, 4]] });
G('g13_zwiadowca_nie_jest_straznikiem', { units: [[1, 2, W, 3, 4], [2, 2, Z, 3, 5]], cities: [[10, 2, 3, 3, 3], [11, 1, 19, 4, 2], [12, 3, 11, 4, 5]] });
G('g14_brak_wojny_brak_straznika', { war: [], units: [[1, 2, W, 3, 4]], cities: [[10, 2, 3, 3, 3], [11, 1, 19, 4, 2], [12, 3, 11, 4, 5]] });
for (let i = 0; i < 28; i++) {
  const rnd = rng(9000 + i);
  const w = pick(rnd, [20, 24]);
  const h = pick(rnd, [10, 16, 24]);
  const own = [10, 2, 3 + Math.floor(rnd() * 3), 3 + Math.floor(rnd() * 3), pick(rnd, [3, 5])];
  const enemy = [11, 1, w - 4 - Math.floor(rnd() * 3), 3 + Math.floor(rnd() * (h - 6)), pick(rnd, [1, 2, 4])];
  const third = [12, 3, 9 + Math.floor(rnd() * 5), 2 + Math.floor(rnd() * (h - 4)), pick(rnd, [2, 4, 6, 8])];
  const cities = [own, enemy, third];
  if (rnd() < 0.3) cities.push([13, 3, 8 + Math.floor(rnd() * 8), 2 + Math.floor(rnd() * (h - 4)), pick(rnd, [2, 5])]);
  const unitStart = [own[2] + pick(rnd, [-1, 0, 1, 2]), own[3] + pick(rnd, [0, 1, 2])];
  const units = [[1, 2, W, unitStart[0], unitStart[1]]];
  if (rnd() < 0.4) units.push([2, 2, L, unitStart[0] + 1, unitStart[1]]);
  const treaties = rnd() < 0.3 ? [[pick(rnd, ['MilitaryMarch', 'DefensiveAlliance', 'OpenBorders']), 2, 3]] : [];
  const safe = [...cities.map((c) => [c[2], c[3]]), ...units.map((u) => [u[3], u[4]])];
  const grid = seededGrid(w, h, 300 + i, safe);
  scenarios.push({
    class: 'guardrand', guard: true, name: `gr${String(i).padStart(2, '0')}_losowy_straznik`, ...WARFARE({}), turn: pick(rnd, [10, 30, 60]),
    w, h, grid, techs: [], treaties, units, cities,
  });
}
// ----- power: wybor celu marszu wg `powerOfOwner` i bonus `sklonnoscDoPodboju >= 4` (+0.3).
const P = (name, extra) => scenarios.push({ class: 'power', name, ...WARFARE({ war: [1, 3] }), w: 24, h: 24, techs: [], ...extra });
P('p01_slabszy_cel_wg_mocy', { power: { 1: 400, 3: 40 }, units: [[1, 2, W, 12, 12]], cities: [[10, 2, 12, 11, 3], [11, 1, 12, 3, 6], [12, 3, 3, 12, 1]] });
P('p02_slabszy_cel_odwrotnie', { power: { 1: 40, 3: 400 }, units: [[1, 2, W, 12, 12]], cities: [[10, 2, 12, 11, 3], [11, 1, 12, 3, 6], [12, 3, 3, 12, 1]] });
P('p03_brak_mocy_uzywa_populacji', { units: [[1, 2, W, 12, 12]], cities: [[10, 2, 12, 11, 3], [11, 1, 12, 3, 6], [12, 3, 3, 12, 1]] });
P('p04_sklonnosc_4_bonus_celu', { profile: prof(0, 4), power: { 1: 90, 3: 80 }, units: [[1, 2, W, 12, 12]], cities: [[10, 2, 12, 11, 3], [11, 1, 12, 3, 6], [12, 3, 3, 12, 1]] });
P('p05_sklonnosc_5_pomija_patrol', { profile: prof(0, 5), units: [[1, 2, W, 12, 16]], cities: [[10, 2, 12, 11, 3]], war: [1] });
P('p06_sklonnosc_2_patrol', { profile: prof(0, 2), units: [[1, 2, W, 12, 16]], cities: [[10, 2, 12, 11, 3]], war: [1] });
for (let i = 0; i < 24; i++) {
  const rnd = rng(7000 + i);
  const w = 24, h = 24;
  const own = [10, 2, 11, 11, pick(rnd, [3, 5])];
  const spots = [[11, 2], [20, 11], [11, 20], [2, 11], [19, 4], [4, 19]];
  const cities = [own];
  const n = pick(rnd, [2, 3, 4]);
  for (let k = 0; k < n; k++) {
    const sp = spots[(k + Math.floor(rnd() * spots.length)) % spots.length];
    if (!cities.some((c) => c[2] === sp[0] && c[3] === sp[1])) cities.push([20 + k, pick(rnd, [1, 3]), sp[0], sp[1], pick(rnd, [1, 2, 4, 7])]);
  }
  const units = [[1, 2, W, 11 + pick(rnd, [-1, 0, 1]), 12 + pick(rnd, [0, 1, 2])]];
  if (rnd() < 0.4) units.push([2, 2, L, 12, 12]);
  const safe = [...cities.map((c) => [c[2], c[3]]), ...units.map((u) => [u[3], u[4]])];
  scenarios.push({
    class: 'powerrand', name: `pr${String(i).padStart(2, '0')}_losowy_cel_mocy`, ...WARFARE({ war: [1, 3] }), turn: pick(rnd, [10, 30, 60]), w, h,
    grid: seededGrid(w, h, 500 + i, safe), techs: [], units, cities,
    power: { 1: pick(rnd, [20, 100, 400, 900]), 3: pick(rnd, [20, 100, 400, 900]) },
    profile: rnd() < 0.5 ? prof(0, pick(rnd, [1, 2, 4, 5])) : undefined,
  });
}
// ----- profile: premie panelu, ekspansywnosc (zakladanie), cel mocy (powerRank + currentTurn), pokoj.
const PEACE = (name, extra) => scenarios.push({ class: 'profile', name, ai: 2, turn: 30, capitals: [10], war: [], w: 16, h: 16, techs: ALL_TECHS, ...extra });
const COMMON = { built: { 10: ['studnia'] }, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1]], cities: [[10, 2, 5, 5, 6], [11, 1, 14, 14, 1]] };
PEACE('pf01_bez_profilu_odniesienie', { ...COMMON, praca: 30 });
PEACE('pf02_priorytet_wojskowy_9', { ...COMMON, praca: 30, profile: prof(0, 2, 9, 5, 5) });
PEACE('pf03_priorytet_ekonomia_9', { ...COMMON, praca: 30, profile: prof(0, 2, 5, 9, 5) });
PEACE('pf04_priorytet_nauka_9', { ...COMMON, praca: 30, profile: prof(0, 2, 5, 5, 9) });
PEACE('pf05_priorytety_niskie', { ...COMMON, praca: 30, profile: prof(0, 2, 1, 1, 1) });
PEACE('pf06_ekspansywnosc_5_rezerwa_zero', { ...COMMON, praca: 14, profile: prof(5, 2) });
PEACE('pf07_ekspansywnosc_0_rezerwa_10', { ...COMMON, praca: 14, profile: prof(0, 2) });
PEACE('pf08_cel_mocy_tura_30_ranga_2', { ...COMMON, praca: 30, profile: prof(0, 2), powerRank: 2 });
PEACE('pf09_cel_mocy_tura_30_ranga_1', { ...COMMON, praca: 30, profile: prof(0, 2), powerRank: 1 });
PEACE('pf10_cel_mocy_zakladanie_tura_28_exp_0', { ...COMMON, praca: 30, turn: 28, profile: prof(0, 2), powerRank: 3 });
PEACE('pf11_cel_mocy_zakladanie_tura_27_exp_3', { ...COMMON, praca: 30, turn: 27, profile: prof(3, 2), powerRank: 2 });
PEACE('pf12_cel_mocy_zakladanie_tura_30_exp_5', { ...COMMON, praca: 30, turn: 30, profile: prof(5, 2), powerRank: 2 });
PEACE('pf13_wczesna_gra_ranga_2_bez_bonusu', { built: {}, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1]], cities: [[10, 2, 5, 5, 2], [11, 1, 14, 14, 1]], turn: 6, techs: [], profile: prof(2, 2), powerRank: 2 });
PEACE('pf14_zagrozenie_priorytet_wojskowy', { ...COMMON, praca: 5, profile: prof(0, 2, 9, 5, 5), units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1], [2, 1, W, 9, 7]] });
for (let i = 0; i < 36; i++) {
  const rnd = rng(3000 + i);
  const turn = pick(rnd, [6, 9, 12, 20, 27, 28, 30, 36, 45, 60]);
  const own = [[10, 2, 5, 5, pick(rnd, [2, 4, 6, 8])]];
  if (rnd() < 0.5) own.push([12, 2, 10, 4, pick(rnd, [3, 6])]);
  const built = {};
  for (const c of own) built[c[0]] = pick(rnd, [[], ['studnia'], ['studnia', 'garncarnia'], ['studnia', 'garncarnia', 'stolarnia', 'spichlerz']]);
  const units = [[1, 2, W, 5, 5]];
  if (rnd() < 0.5) units.push([3, 2, Z, 1, 1]);
  if (rnd() < 0.4) units.push([4, 2, W, 6, 5]);
  if (rnd() < 0.3) units.push([5, 1, W, 9 + Math.floor(rnd() * 3), 7]);
  const safe = [...own.map((c) => [c[2], c[3]]), ...units.map((u) => [u[3], u[4]]), [14, 14]];
  scenarios.push({
    class: 'profilerand', name: `pfr${String(i).padStart(2, '0')}_losowy_profil`, ai: 2, turn, capitals: [10], war: [], w: 16, h: 16,
    grid: seededGrid(16, 16, 900 + i, safe), techs: pick(rnd, [ALL_TECHS, ALL_TECHS, []]), epoch: pick(rnd, ['kamien', 'kamien', 'braz']),
    praca: pick(rnd, [0, 8, 12, 14, 16, 20, 40]), built, units, cities: [...own, [11, 1, 14, 14, 1]],
    profile: prof(pick(rnd, [0, 1, 2, 3, 4, 5, 7, 9]), pick(rnd, [1, 2, 3, 4, 5]), pick(rnd, [1, 3, 5, 7, 9]), pick(rnd, [1, 3, 5, 7, 9]), pick(rnd, [1, 3, 5, 7, 9])),
    powerRank: pick(rnd, [undefined, 1, 2, 3]),
  });
}

const vectors = scenarios.map((sc) => {
  const grid = sc.grid ?? plainGrid(sc.w, sc.h);
  const built = sc.built ?? {};
  const cities = mkCities(sc.cities);
  const { raw, stats } = decide(sc, mkUnits(sc.units), cities, mkMap(grid), built);
  return {
    ...sc, grid, built, techs: sc.techs ?? [], praca: sc.praca ?? 0, capitals: sc.capitals ?? [], stock: {},
    war: sc.war ?? [], epoch: sc.epoch ?? 'kamien', treaties: sc.treaties ?? [], guard: !!sc.guard,
    web: normalize(raw), webGuardStats: stats,
  };
});

// ----- profiles: civAiProfileForTyp dla wszystkich cywilizacji macierzy i trzech trudnosci.
const matrix = B.loadCivMatrix();
const profiles = [];
for (const row of matrix.cywilizacje) {
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const p = B.civAiProfileForTyp(data, row.ikonaId, difficulty);
    if (!p) continue;
    profiles.push({
      typ: row.ikonaId, difficulty,
      expansiveness: p.ekspansywnosc, conquest: p.sklonnoscDoPodboju, military: p.priorytetMilitarny, economy: p.priorytetEkonomia, science: p.priorytetNauka,
    });
  }
}

process.stdout.write(JSON.stringify({
  pin: PIN, source: 'gra/src/game/ai.ts decideAITurn z civAiProfile/powerRank/powerOfOwner/marchGuard jak main.ts:40941-41054', vectors, profiles,
}, null, 2) + '\n');

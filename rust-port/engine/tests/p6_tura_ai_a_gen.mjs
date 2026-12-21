// R-CLAUDE-TURA-AI-A-20261221 (runda 2): generator wektorow WYKONUJE kod z pinu (nie transkrypcja reki).
//
// Zrodlo (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, tylko odczyt, poza repo): `gra/src/game/ai.ts`
// `decideAITurn` (A:3479) z prawdziwymi danymi gry (`loadGameData`, `gra/data/*.json`) oraz `availableProduction`
// (`production.ts`) jako `isProductionAllowed` (jak `main.ts`). Bundlowane esbuildem, bo `ai.ts` importuje setki
// modulow TS i JSON; `three` (tylko render, nieuzywany w decyzjach AI) zastepuje atrapa.
//
// Dwa rodzaje wektorow:
//  - `vectors`: jedna decyzja AI na stanie poczatkowym (komendy weba);
//  - `sims`: N tur: decyzja -> wykonanie (replika `main.ts:42434` `executeAiCityMove` z funkcjami weba: trasa
//    `computePath`, `truncatePathWithinBudget`, `trimPathToStackRoom`, ruch = 0) -> odnowienie ruchu; po kazdej
//    turze zapisane: komendy, pozycje jednostek, miasta, kolejki budowy.
// Pokoj: `canEngageOwner: () => false` (wojna/atak = czesc B). Mapa: kafle w kolejnosci r-zewnetrzne, q-wewnetrzne
// (jak `PlayableState.map.tiles` w tescie Rust) - kolejnosc kluczy `map.hexes` rozstrzyga remisy.
//
// Uzycie (WEB_ROOT = wynik `git archive <pin> gra/src gra/data | tar -x -C <katalog>`, poza repo; Node 22):
//   ESBUILD=<sciezka do esbuild> node rust-port/engine/tests/p6_tura_ai_a_gen.mjs <WEB_ROOT> <PIN_SHA> \
//     > rust-port/engine/tests/p6_tura_ai_a_vectors/vectors.json
import { mkdtempSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [WEB_ROOT, PIN] = process.argv.slice(2);
if (!WEB_ROOT || !PIN) throw new Error('uzycie: gen.mjs <WEB_ROOT> <PIN_SHA>');
const ESBUILD = process.env.ESBUILD;
if (!ESBUILD) throw new Error('ustaw ESBUILD=<sciezka do esbuild>');

const dir = mkdtempSync(path.join(tmpdir(), 'tura-ai-a-'));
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
    '',
  ].join('\n'),
);
const out = path.join(dir, 'bundle.mjs');
execFileSync(
  ESBUILD,
  [entry, '--bundle', '--platform=node', '--format=esm', `--outfile=${out}`, `--alias:three=${stub}`, '--log-level=error'],
  { stdio: ['ignore', 'inherit', 'inherit'] },
);
const B = await import(pathToFileURL(out).href);
const data = B.loadGameData();

const RUCH = { Wojownik: 2, Zwiadowca: 3, 'Łucznik': 2 };
const CATEGORY = { Wojownik: 'piechota', Zwiadowca: 'zwiadowca', 'Łucznik': 'dystansowa' };
const STACK_LIMIT = 500;
const ALL_TECHS = data.tech.map((t) => t.Technologia).filter(Boolean);
const TECHS_EARLY = ['Garncarstwo', 'Obróbka drewna', 'Gospodarka wodna', 'Wymiana'];

// Teren: wiersze napisow (r), znaki (q): P=rownina, H=wzgorza, F=rownina+las, W=morze.
const TERRAIN = { P: { base: 'rownina' }, H: { base: 'wzgorza' }, F: { base: 'rownina', nak: 'las' }, W: { base: 'morze' } };
function plainGrid(size) {
  return Array.from({ length: size }, () => 'P'.repeat(size));
}
function mkMap(grid) {
  const size = grid.length;
  const hexes = {};
  for (let r = 0; r < size; r++)
    for (let q = 0; q < size; q++) {
      const t = TERRAIN[grid[r][q]];
      hexes[`${q},${r}`] = {
        coords: { q, r }, terenBazowy: t.base, nakladka: t.nak ?? 'brak', ulepszenie: 'brak', wlasciciel: null,
        wioska: { istnieje: false, ludnosc: 0 }, widocznosc: {}, rzeka: { obecna: false },
      };
    }
  return { szerokoscQ: size, wysokoscR: size, hexes, seed: 1, rzeki: [] };
}
// Teren pseudolosowy (mulberry32) - zapisany w wektorze jako siatka, wiec Rust nie powtarza generatora.
function seededGrid(size, seed, safe) {
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rows = [];
  for (let r = 0; r < size; r++) {
    let row = '';
    for (let q = 0; q < size; q++) {
      const x = rnd();
      row += x < 0.12 ? 'W' : x < 0.30 ? 'H' : x < 0.50 ? 'F' : 'P';
    }
    rows.push(row);
  }
  for (const [q, r] of safe) { // pola startowe zawsze rownina
    rows[r] = rows[r].slice(0, q) + 'P' + rows[r].slice(q + 1);
  }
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

// Wejscie `decideAITurn` jak w `main.ts`: `isProductionAllowed` z `availableProduction` (zbudowane + kolejka miasta).
function decide(sc, units, cities, map, built, queues) {
  const cap = (sc.capitals ?? []).map(String);
  const opts = {
    currentTurn: sc.turn,
    canEngageOwner: () => false,
    capitalCityId: cap.length ? cap[0] : undefined,
    pracaAvailable: sc.praca ?? 0,
    cityBuildings: built,
    isProductionAllowed: (cityId, itemId) => {
      const c = cities.find((x) => x.id === cityId);
      if (!c) return false;
      const items = B.availableProduction(c, data, sc.techs ?? [], {
        epoch: 1, builtBuildingIds: built[cityId] ?? [], productionQueue: queues[cityId] ?? [], ownerId: sc.ai,
        isCapital: cap.includes(cityId), showStockGatedUnits: true, showResourceGatedBuildings: true,
      });
      return items.some((a) => a.id === itemId || a.nazwa === itemId);
    },
  };
  return B.decideAITurn(sc.ai, units, cities, map, data, opts);
}
// Normalizacja: id jako liczby, bez pol pomocniczych weba (`fallbackIds`, `allowFriendlyStack`, `targetCityId`).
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

const scenarios = [
  { name: 'a_jedno_miasto_wojownik_w_miescie', ai: 2, turn: 3, size: 14, capitals: [10], units: [[1, 2, 'Wojownik', 5, 5]], cities: [[10, 2, 5, 5, 1], [11, 1, 12, 12, 1]] },
  { name: 'b_ze_zwiadowca', ai: 2, turn: 3, size: 14, capitals: [10], units: [[1, 2, 'Wojownik', 5, 5], [3, 2, 'Zwiadowca', 5, 5]], cities: [[10, 2, 5, 5, 1], [11, 1, 12, 12, 1]] },
  { name: 'c_sasiedni_wrog_tylko_budowa', ai: 2, turn: 3, size: 14, capitals: [10], units: [[1, 2, 'Wojownik', 5, 5], [2, 1, 'Wojownik', 6, 5]], cities: [[10, 2, 5, 5, 1], [11, 1, 12, 12, 1]] },
  { name: 'd_trzy_miasta_pop5', ai: 2, turn: 3, size: 14, capitals: [10], units: [[1, 2, 'Wojownik', 5, 5]], cities: [[10, 2, 5, 5, 5], [12, 2, 2, 2, 5], [13, 2, 8, 2, 5], [11, 1, 12, 12, 1]] },
  { name: 'e_bez_wroga_ze_zwiadowca', ai: 2, turn: 3, size: 14, capitals: [10], units: [[1, 2, 'Wojownik', 5, 5], [3, 2, 'Zwiadowca', 5, 5]], cities: [[10, 2, 5, 5, 1]] },
  { name: 'f_wojownik_z_dala_od_domu', ai: 2, turn: 30, size: 14, capitals: [10], units: [[1, 2, 'Wojownik', 9, 9]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { name: 'g_miasto_pop3_tura30', ai: 2, turn: 30, size: 14, capitals: [10], units: [[1, 2, 'Wojownik', 5, 5]], cities: [[10, 2, 5, 5, 3]] },
  // Budynki dostepne dzieki technologiom (wczesna gra: majorEarly, jednostki i budynki mnozone).
  { name: 'h_technologie_wczesna_gra', ai: 2, turn: 5, size: 14, capitals: [10], techs: TECHS_EARLY, units: [[1, 2, 'Wojownik', 5, 5], [3, 2, 'Zwiadowca', 5, 5], [4, 2, 'Zwiadowca', 5, 5]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  // Tura 50, 3 miasta pop 6, wszystkie technologie epoki 1, czesc budynkow zbudowana: koszary/biblioteka/spichlerz.
  { name: 'i_srodkowa_faza_tura50', ai: 2, turn: 50, size: 16, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia', 'garncarnia'], 12: ['studnia'], 13: [] }, units: [[1, 2, 'Wojownik', 5, 5], [2, 2, 'Łucznik', 6, 5], [3, 2, 'Zwiadowca', 5, 5]], cities: [[10, 2, 5, 5, 6], [12, 2, 2, 2, 6], [13, 2, 9, 2, 6], [11, 1, 14, 14, 1]] },
  // Obcy wrog w promieniu 7 od miasta (pokoj, ale underThreat podbija jednostki i budynki).
  { name: 'j_zagrozenie_obcy_w_zasiegu', ai: 2, turn: 3, size: 14, capitals: [10], techs: TECHS_EARLY, units: [[1, 2, 'Wojownik', 5, 5], [2, 1, 'Wojownik', 9, 7]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  // Brak miast: pierwsze miasto zalozone wg hexCityScore (pierwszy najlepszy heks wg kolejnosci mapy).
  { name: 'k_pierwsze_miasto_bez_miast', ai: 2, turn: 1, size: 12, praca: 10, units: [[1, 2, 'Wojownik', 5, 5], [3, 2, 'Zwiadowca', 5, 5]], cities: [[11, 1, 10, 10, 1]], grid: seededGrid(12, 5, [[5, 5]]) },
  // Brak Pracy: zalozenie niemozliwe, jednostki bez miasta ida do srodka mapy.
  { name: 'l_bez_miast_bez_pracy', ai: 2, turn: 1, size: 12, praca: 0, units: [[1, 2, 'Wojownik', 2, 2]], cities: [[11, 1, 10, 10, 1]], grid: seededGrid(12, 9, [[2, 2]]) },
  // Teren mieszany: marsz do stolicy przez wzgorza/las/morze (koszt terenu, przyciecie do budzetu ruchu).
  { name: 'm_teren_mieszany_marsz', ai: 2, turn: 30, size: 14, capitals: [10], units: [[1, 2, 'Wojownik', 11, 11], [2, 2, 'Łucznik', 3, 10], [3, 2, 'Zwiadowca', 6, 6]], cities: [[10, 2, 6, 6, 3], [11, 1, 1, 1, 1]], grid: seededGrid(14, 3, [[11, 11], [3, 10], [6, 6]]) },
  // Zbiorka: kilka jednostek w roznych odleglosciach od stolicy, jedna juz na miejscu.
  { name: 'n_zbiorka_wielu_jednostek', ai: 2, turn: 30, size: 16, capitals: [10], units: [[1, 2, 'Wojownik', 12, 12], [2, 2, 'Wojownik', 2, 9], [3, 2, 'Łucznik', 6, 6], [4, 2, 'Wojownik', 6, 6], [5, 2, 'Wojownik', 9, 3], [6, 2, 'Wojownik', 6, 7]], cities: [[10, 2, 6, 6, 3], [12, 2, 12, 2, 3], [11, 1, 14, 14, 1]] },
  // Stolica nie pierwsza na liscie miast: rally = miasto z flaga stolicy.
  { name: 'o_stolica_nie_pierwsza', ai: 2, turn: 30, size: 16, capitals: [12], units: [[1, 2, 'Wojownik', 6, 6], [2, 2, 'Wojownik', 2, 2]], cities: [[10, 2, 6, 6, 3], [12, 2, 12, 2, 3], [11, 1, 14, 14, 1]] },
];

const vectors = scenarios.map((sc) => {
  const grid = sc.grid ?? plainGrid(sc.size);
  const built = {};
  for (const [id, list] of Object.entries(sc.built ?? {})) built[id] = list;
  const raw = decide(sc, mkUnits(sc.units), mkCities(sc.cities), mkMap(grid), built, {});
  return { ...sc, grid, built: sc.built ?? {}, techs: sc.techs ?? [], praca: sc.praca ?? 0, capitals: sc.capitals ?? [], web: normalize(raw) };
});

// ----------------------------------------------------------------------------- symulacje N-turowe
function simulate(sc, turns) {
  const map = mkMap(sc.grid);
  const units = mkUnits(sc.units);
  const cities = mkCities(sc.cities);
  const built = {};
  const queues = {};
  const log = [];
  for (let t = 0; t < turns; t++) {
    const turn = sc.turn + t;
    for (const u of units) u.ruchLeft = u.ruch;
    const raw = decide({ ...sc, turn }, units, cities, map, built, queues);
    for (const cmd of raw) {
      if (cmd.type === 'build') {
        const isBuilding = data.buildings.some((b) => b.id === cmd.buildingId);
        if (isBuilding) (queues[cmd.cityId] ??= []).push({ kind: 'budynek', id: cmd.buildingId, nazwa: cmd.buildingId, koszt: 1 });
        continue;
      }
      if (cmd.type === 'move') {
        const u = units.find((x) => x.id === cmd.unitId);
        if (!u || u.ownerId !== sc.ai) continue;
        const occ = B.buildMoveOccupancy(units, u.ownerId, [u.id]);
        for (const k of B.foreignCityHexKeys(u.ownerId, cities)) { occ.add(k); occ.passThrough.delete(k); }
        const full = B.computePath(u, map, cmd.toQ, cmd.toR, occ);
        if (full.length === 0) continue;
        const cut = B.trimPathToStackRoom(units, [u], u.ruchLeft > 0 ? B.truncatePathWithinBudget(full, u.ruchLeft, map) : full, STACK_LIMIT);
        let path = cut;
        if (cut.length < full.length) {
          const endBlocked = new Set([...occ, ...occ.passThrough]);
          let end = cut.length;
          while (end > 0 && endBlocked.has(B.keyOf(cut[end - 1].q, cut[end - 1].r))) end--;
          path = cut.slice(0, end);
        }
        if (path.length === 0) continue;
        const last = path[path.length - 1];
        u.q = last.q; u.r = last.r; u.ruchLeft = 0;
      }
      // foundCityAt: poza symulacja (scenariusze N-turowe maja miasta, ktore nie spelniaja min. wyniku heksu).
    }
    log.push({
      turn,
      web: normalize(raw),
      units: units.filter((u) => u.ownerId === sc.ai).map((u) => [Number(u.id), u.q, u.r]),
      cities: cities.filter((c) => c.ownerId === sc.ai).length,
      queues: Object.fromEntries(Object.entries(queues).map(([id, q]) => [id, q.map((i) => i.id)])),
    });
  }
  return log;
}

const simScenarios = [11, 7, 42].map((seed) => {
  const size = 18;
  const safe = [[5, 5], [6, 5], [5, 6], [13, 13], [12, 12], [13, 12], [9, 9]];
  return {
    name: `sim_seed_${seed}`, seed, ai: 2, turn: 1, size, capitals: [10], techs: TECHS_EARLY, built: {},
    praca: 0,
    units: [[1, 2, 'Wojownik', 5, 5], [2, 2, 'Wojownik', 6, 5], [3, 2, 'Zwiadowca', 5, 6], [4, 1, 'Wojownik', 13, 13], [5, 2, 'Łucznik', 12, 12]],
    cities: [[10, 2, 5, 5, 3], [11, 1, 13, 12, 3]],
    grid: seededGrid(size, seed, safe),
  };
}).map((sc) => ({ ...sc, turns: 12, log: simulate(sc, 12) }));

process.stdout.write(JSON.stringify({ pin: PIN, source: 'gra/src/game/ai.ts decideAITurn (A:3479), pokoj (canEngageOwner=false)', vectors, sims: simScenarios }, null, 2) + '\n');

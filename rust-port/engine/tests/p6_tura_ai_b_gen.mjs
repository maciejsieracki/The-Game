// R-CLAUDE-TURA-AI-B-20261221 (runda 1): generator wektorow B WYKONUJE kod z pinu (nie transkrypcja reki).
//
// Zrodlo (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, tylko odczyt, poza repo): `gra/src/game/ai.ts`
// `decideAITurn` (A:3479) z prawdziwymi danymi gry (`loadGameData`, `gra/data/*.json`) oraz `availableProduction`
// (`production.ts`) jako `isProductionAllowed` (jak `main.ts`). Bundlowane esbuildem, bo `ai.ts` importuje setki
// modulow TS i JSON; `three` (tylko render, nieuzywany w decyzjach AI) zastepuje atrapa.
//
// Wektory B (ta sama infrastruktura co A, rozszerzona o to, co `main.ts` przekazuje do `decideAITurn` w grze):
//  - `canAfford` (`main.ts:41124`: pula surowcow panstwa = suma `City.surowce` miast wlasciciela, `buildingStockCost`,
//    `canAffordUnitRecruitFull`) -> bramka budzetowa, priorytet konwerterow, deficyty rekrutacji (`ai.ts:2335-2480`);
//  - epoka wlasciciela (`epoch: empireEpochForOwner`) dla `availableProduction`;
//  - wojna: `canEngageOwner` = relacja `wojna` i `atWarWithCiv` (`main.ts:41042`) -> kroki 4b/4c (atak, wejscie na
//    miasto, marsz na miasto wroga) planisty (`ai.ts:4386-4580`).
// Kazdy scenariusz ma pole `class`: `afford` | `epoch` | `war`. Poza zakresem tej rundy (nie podane w opts): `visibleHexes`,
// `marchGuard`, `powerRank`, `civAiProfile`, `powerOfOwner`, `forcedWar`, `warAllIn`, `territoryNodes`.
// Mapa: kafle w kolejnosci r-zewnetrzne, q-wewnetrzne (jak `PlayableState.map.tiles` w tescie Rust).
//
// Uzycie (WEB_ROOT = wynik `git archive <pin> gra/src gra/data | tar -x -C <katalog>`, poza repo; Node 22):
//   ESBUILD=<sciezka do esbuild> node rust-port/engine/tests/p6_tura_ai_b_gen.mjs <WEB_ROOT> <PIN_SHA> \
//     > rust-port/engine/tests/p6_tura_ai_b_vectors/vectors.json
import { mkdtempSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [WEB_ROOT, PIN] = process.argv.slice(2);
if (!WEB_ROOT || !PIN) throw new Error('uzycie: gen.mjs <WEB_ROOT> <PIN_SHA>');
const ESBUILD = process.env.ESBUILD;
if (!ESBUILD) throw new Error('ustaw ESBUILD=<sciezka do esbuild>');

const dir = mkdtempSync(path.join(tmpdir(), 'tura-ai-b-'));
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
    `export { resetHomeWarMemory } from '${src}/game/ai-war-home-defense';`,
    `export { loadGameData } from '${src}/data/loader';`,
    `export { availableProduction } from '${src}/game/production';`,
    `export { computePath, buildMoveOccupancy, keyOf } from '${src}/units/setup';`,
    `export { foreignCityHexKeys } from '${src}/game/city-hex-movement';`,
    `export { truncatePathWithinBudget } from '${src}/game/ai-move-range';`,
    `export { trimPathToStackRoom } from '${src}/game/army-stack-limit';`,
    `export { buildingStockCost, canAffordBuildingStock, ownerResourceStockAll } from '${src}/game/building-stock-cost';`,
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
const B = await import(pathToFileURL(out).href);
const data = B.loadGameData();

const RUCH = { Wojownik: 2, Zwiadowca: 3, 'Łucznik': 2 };
const CATEGORY = { Wojownik: 'miecznik', Zwiadowca: 'zwiadowca', 'Łucznik': 'lucznik' };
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
function mkCities(list, stock) {
  return list.map(([id, owner, q, r, population]) => ({
    id: String(id), ownerId: owner, q, r, name: `C${id}`, population,
    ...(stock && stock[id] ? { surowce: { ...stock[id] } } : {}),
  }));
}
const ERA = { kamien: 1, braz: 2, zelazo: 3 };

// Wejscie `decideAITurn` jak w `main.ts`: `isProductionAllowed` z `availableProduction`, `canAfford` z puli panstwa.
function decide(sc, units, cities, map, built, queues) {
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
        epoch, builtBuildingIds: built[cityId] ?? [], productionQueue: queues[cityId] ?? [], ownerId: sc.ai,
        isCapital: cap.includes(cityId), showStockGatedUnits: true, showResourceGatedBuildings: true,
      });
      return items.some((a) => a.id === itemId || a.nazwa === itemId);
    },
  };
  return B.decideAITurn(sc.ai, units, cities, map, data, opts);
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

const RICH = { drewno: 500, kamien: 500, cegla: 500, braz: 500, zelazo: 500, glina: 500, ruda: 500, kon: 500, ceramika: 500 };
const W = 'Wojownik';
const L = 'Łucznik';
const Z = 'Zwiadowca';

const scenarios = [
  // ----- afford: pula surowcow panstwa (suma City.surowce) steruje wyborem produkcji.
  { class: 'afford', name: 'af1_tura30_bez_zapasu', ai: 2, turn: 30, size: 14, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia'] }, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { class: 'afford', name: 'af2_tura30_zapas_drewna', ai: 2, turn: 30, size: 14, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia'] }, stock: { 10: { drewno: 200 } }, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { class: 'afford', name: 'af3_tura30_drewno_i_kamien', ai: 2, turn: 30, size: 14, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia'] }, stock: { 10: { drewno: 200, kamien: 200 } }, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { class: 'afford', name: 'af4_tura50_cegla_konsument_bez_cegly', ai: 2, turn: 50, size: 16, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia', 'garncarnia'], 12: ['studnia'], 13: [] }, stock: { 10: { drewno: 300, kamien: 300 } }, units: [[1, 2, W, 5, 5], [2, 2, L, 6, 5], [3, 2, Z, 5, 5]], cities: [[10, 2, 5, 5, 6], [12, 2, 2, 2, 6], [13, 2, 9, 2, 6], [11, 1, 14, 14, 1]] },
  { class: 'afford', name: 'af5_zagrozenie_bez_zapasu', ai: 2, turn: 3, size: 14, capitals: [10], techs: TECHS_EARLY, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1], [2, 1, W, 9, 7]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { class: 'afford', name: 'af6_zagrozenie_ze_zapasem', ai: 2, turn: 3, size: 14, capitals: [10], techs: TECHS_EARLY, stock: { 10: { drewno: 100 } }, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1], [2, 1, W, 9, 7]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { class: 'afford', name: 'af7_wczesna_gra_bez_zapasu', ai: 2, turn: 3, size: 14, capitals: [10], units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1]], cities: [[10, 2, 5, 5, 1], [11, 1, 12, 12, 1]] },
  { class: 'afford', name: 'af8_zapas_w_innym_miescie_wlasciciela', ai: 2, turn: 30, size: 16, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia'], 12: [] }, stock: { 12: { drewno: 200 } }, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1]], cities: [[10, 2, 5, 5, 3], [12, 2, 12, 2, 3], [11, 1, 14, 14, 1]] },
  { class: 'afford', name: 'af9_zapas_obcego_nie_liczy_sie', ai: 2, turn: 30, size: 14, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia'] }, stock: { 11: { drewno: 999 } }, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { class: 'afford', name: 'af10_tura30_bogaty_zapas', ai: 2, turn: 30, size: 14, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia'] }, stock: { 10: RICH }, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { class: 'afford', name: 'af11_zagrozenie_tura30_bez_zapasu', ai: 2, turn: 30, size: 14, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia', 'garncarnia'] }, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1], [2, 1, W, 9, 7]], cities: [[10, 2, 5, 5, 4], [11, 1, 12, 12, 1]] },
  { class: 'afford', name: 'af12_tura50_bez_zapasu', ai: 2, turn: 50, size: 16, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia', 'garncarnia'], 12: ['studnia'], 13: [] }, units: [[1, 2, W, 5, 5], [2, 2, L, 6, 5], [3, 2, Z, 5, 5]], cities: [[10, 2, 5, 5, 6], [12, 2, 2, 2, 6], [13, 2, 9, 2, 6], [11, 1, 14, 14, 1]] },
  // ----- epoch: epoka wlasciciela (start era) dla availableProduction.
  { class: 'epoch', name: 'ep1_braz_wszystkie_tech_bogaty', ai: 2, turn: 30, epoch: 'braz', size: 14, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia'] }, stock: { 10: RICH }, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { class: 'epoch', name: 'ep2_zelazo_wszystkie_tech_bogaty', ai: 2, turn: 30, epoch: 'zelazo', size: 14, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia'] }, stock: { 10: RICH }, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { class: 'epoch', name: 'ep3_braz_tura50_trzy_miasta', ai: 2, turn: 50, epoch: 'braz', size: 16, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia', 'garncarnia'], 12: ['studnia'], 13: [] }, stock: { 10: RICH, 12: RICH }, units: [[1, 2, W, 5, 5], [2, 2, L, 6, 5], [3, 2, Z, 5, 5]], cities: [[10, 2, 5, 5, 6], [12, 2, 2, 2, 6], [13, 2, 9, 2, 6], [11, 1, 14, 14, 1]] },
  { class: 'epoch', name: 'ep4_braz_bez_zapasu', ai: 2, turn: 30, epoch: 'braz', size: 14, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia'] }, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { class: 'epoch', name: 'ep5_kamien_odniesienie_bogaty', ai: 2, turn: 30, epoch: 'kamien', size: 14, capitals: [10], techs: ALL_TECHS, built: { 10: ['studnia'] }, stock: { 10: RICH }, units: [[1, 2, W, 5, 5], [7, 2, Z, 1, 1], [8, 2, Z, 2, 1]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  // ----- war: kroki 4b/4c planisty (pokoj dla pozostalych wlascicieli).
  { class: 'war', name: 'w1_wrog_obok_atak', ai: 2, turn: 30, size: 14, capitals: [10], war: [1], stock: { 10: { drewno: 100 } }, units: [[1, 2, W, 5, 5], [2, 1, W, 6, 5]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { class: 'war', name: 'w2_wrog_obok_pokoj_brak_ataku', ai: 2, turn: 30, size: 14, capitals: [10], stock: { 10: { drewno: 100 } }, units: [[1, 2, W, 5, 5], [2, 1, W, 6, 5]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { class: 'war', name: 'w3_wrogie_miasto_obok_wejscie', ai: 2, turn: 30, size: 14, capitals: [10], war: [1], stock: { 10: { drewno: 100 } }, units: [[1, 2, W, 6, 5]], cities: [[10, 2, 5, 5, 3], [11, 1, 7, 5, 2]] },
  { class: 'war', name: 'w4_marsz_na_miasto_wroga_blisko', ai: 2, turn: 30, size: 14, capitals: [10], war: [1], stock: { 10: { drewno: 100 } }, units: [[1, 2, W, 5, 5]], cities: [[10, 2, 5, 5, 3], [11, 1, 11, 5, 2]] },
  { class: 'war', name: 'w5_marsz_na_miasto_wroga_daleko', ai: 2, turn: 30, size: 22, capitals: [10], war: [1], stock: { 10: { drewno: 100 } }, units: [[1, 2, W, 3, 3]], cities: [[10, 2, 3, 3, 3], [11, 1, 20, 18, 2]] },
  { class: 'war', name: 'w6_dwa_miasta_wroga_wybor_celu', ai: 2, turn: 30, size: 18, capitals: [10], war: [1], stock: { 10: { drewno: 100 } }, units: [[1, 2, W, 5, 5]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 5, 1], [13, 1, 5, 12, 6]] },
  { class: 'war', name: 'w7_lucznik_wstrzymanie_przy_miescie_wroga', ai: 2, turn: 30, size: 14, capitals: [10], war: [1], stock: { 10: { drewno: 100 } }, units: [[1, 2, L, 9, 5]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 5, 2]] },
  { class: 'war', name: 'w8_przechwycenie_jednostki_na_drodze', ai: 2, turn: 30, size: 14, capitals: [10], war: [1], stock: { 10: { drewno: 100 } }, units: [[1, 2, W, 5, 5], [2, 1, W, 8, 5]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 2]] },
  { class: 'war', name: 'w9_wojna_z_jednym_z_dwoch_wrogow', ai: 2, turn: 30, size: 16, capitals: [10], war: [3], stock: { 10: { drewno: 100 } }, units: [[1, 2, W, 5, 5], [2, 1, W, 6, 5], [3, 3, W, 5, 6]], cities: [[10, 2, 5, 5, 3], [11, 1, 14, 14, 1], [13, 3, 12, 12, 1]] },
  { class: 'war', name: 'w10_wojna_wojownik_i_zwiadowca', ai: 2, turn: 30, size: 14, capitals: [10], war: [1], stock: { 10: { drewno: 100 } }, units: [[1, 2, W, 5, 5], [3, 2, Z, 5, 5], [2, 1, W, 6, 5]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { class: 'war', name: 'w11_wojna_bez_celu_patrol_bez_zbiorki', ai: 2, turn: 30, size: 14, capitals: [10], war: [1], stock: { 10: { drewno: 100 } }, units: [[1, 2, W, 9, 9]], cities: [[10, 2, 5, 5, 3]] },
  { class: 'war', name: 'w12_wojna_budowa_i_ruch_miasto_wroga_w_zasiegu_8', ai: 2, turn: 30, size: 16, capitals: [10], war: [1], techs: ALL_TECHS, built: { 10: ['studnia'] }, stock: { 10: RICH }, units: [[1, 2, W, 5, 5], [2, 2, L, 5, 6]], cities: [[10, 2, 5, 5, 4], [11, 1, 12, 7, 2]] },
  { class: 'war', name: 'w13_dwie_jednostki_atak_i_marsz', ai: 2, turn: 30, size: 14, capitals: [10], war: [1], stock: { 10: { drewno: 100 } }, units: [[1, 2, W, 5, 5], [2, 2, W, 5, 6], [4, 1, W, 6, 5]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 2]] },
  { class: 'war', name: 'w14_wojna_teren_mieszany_marsz', ai: 2, turn: 30, size: 14, capitals: [10], war: [1], stock: { 10: { drewno: 100 } }, units: [[1, 2, W, 3, 3]], cities: [[10, 2, 3, 3, 3], [11, 1, 10, 9, 2]], grid: seededGrid(14, 21, [[3, 3], [10, 9]]) },
];


// ----- losowe scenariusze (ziarno stale, zapisane w wektorze): afford i wojna.
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
const BUILT_SETS = [[], ['studnia'], ['studnia', 'garncarnia'], ['studnia', 'garncarnia', 'stolarnia'], ['studnia', 'garncarnia', 'stolarnia', 'spichlerz', 'targowisko'], ['studnia', 'garncarnia', 'stolarnia', 'spichlerz', 'cegielnia', 'kamieniarski']];
const STOCKS = [{}, { drewno: 60 }, { drewno: 120, kamien: 120 }, { drewno: 300, kamien: 300, cegla: 100 }, RICH, { kamien: 200 }];
for (let i = 0; i < 24; i++) {
  const rnd = rng(1000 + i);
  const turn = pick(rnd, [8, 20, 35, 50, 70]);
  const pop = pick(rnd, [2, 3, 5, 6, 8]);
  const nCities = pick(rnd, [1, 2, 3]);
  const size = 16;
  const own = [[10, 2, 5, 5, pop], [12, 2, 11, 4, pop], [13, 2, 4, 11, pop]].slice(0, nCities);
  const built = {};
  for (const c of own) built[c[0]] = pick(rnd, BUILT_SETS);
  const stock = {};
  for (const c of own) stock[c[0]] = pick(rnd, STOCKS);
  const units = [[1, 2, W, 5, 5]];
  if (rnd() < 0.5) units.push([2, 2, L, 6, 5]);
  if (rnd() < 0.5) units.push([3, 2, Z, 1, 1]);
  if (rnd() < 0.5) units.push([4, 2, Z, 2, 1]);
  const foreign = rnd() < 0.4 ? [[5, 1, W, 8 + Math.floor(rnd() * 4), 5 + Math.floor(rnd() * 4)]] : [];
  scenarios.push({
    class: 'afford', name: `afr${String(i).padStart(2, '0')}_losowy_afford`, ai: 2, turn, size, capitals: [10],
    epoch: pick(rnd, ['kamien', 'kamien', 'braz']), techs: pick(rnd, [ALL_TECHS, ALL_TECHS, TECHS_EARLY]),
    built, stock, units: [...units, ...foreign], cities: [...own, [11, 1, 14, 14, 1]],
  });
}
for (let i = 0; i < 30; i++) {
  const rnd = rng(5000 + i);
  const size = 18;
  const grid = seededGrid(size, 77 + i, [[5, 5], [6, 5], [5, 6], [11, 11], [12, 11], [9, 5], [12, 5], [5, 12], [4, 9]]);
  const own = [[10, 2, 5, 5, pick(rnd, [2, 3, 5, 7])]];
  const units = [[1, 2, W, 5, 5]];
  if (rnd() < 0.4) units.push([2, 2, L, 6, 5]);
  if (rnd() < 0.3) units.push([3, 2, Z, 5, 6]);
  const enemyCities = [];
  const nEc = pick(rnd, [0, 1, 1, 2]);
  const ecSpots = [[11, 11], [12, 5], [5, 12], [9, 5]];
  for (let k = 0; k < nEc; k++) { const sp = ecSpots[(k + Math.floor(rnd() * 4)) % 4]; if (!enemyCities.some((c) => c[2] === sp[0] && c[3] === sp[1])) enemyCities.push([20 + k, 1, sp[0], sp[1], pick(rnd, [1, 2, 4, 6])]); }
  const enemyUnits = [];
  const nEu = pick(rnd, [0, 1, 1, 2]);
  for (let k = 0; k < nEu; k++) enemyUnits.push([30 + k, 1, W, pick(rnd, [6, 7, 8, 9, 12]), pick(rnd, [4, 5, 6, 7, 9])]);
  const occupied = new Set([...units, ...enemyUnits].map((u) => `${u[3]},${u[4]}`));
  const eu = enemyUnits.filter((u, idx) => !enemyCities.some((c) => c[2] === u[3] && c[3] === u[4]) && !(units.some((m) => m[3] === u[3] && m[4] === u[4])) && enemyUnits.findIndex((o) => o[3] === u[3] && o[4] === u[4]) === idx);
  void occupied;
  scenarios.push({
    class: 'warrand', name: `wr${String(i).padStart(2, '0')}_losowa_wojna`, ai: 2, turn: pick(rnd, [10, 30, 60]), size, capitals: [10], war: [1],
    grid, stock: { 10: pick(rnd, [{ drewno: 100 }, RICH, {}]) }, techs: pick(rnd, [[], ALL_TECHS]), built: { 10: pick(rnd, BUILT_SETS) },
    units: [...units, ...eu], cities: [...own, ...enemyCities, ...(enemyCities.length === 0 ? [[11, 1, 16, 16, 1]] : [])],
  });
}

const vectors = scenarios.map((sc) => {
  const grid = sc.grid ?? plainGrid(sc.size);
  const built = {};
  for (const [id, list] of Object.entries(sc.built ?? {})) built[id] = list;
  const cities = mkCities(sc.cities, sc.stock);
  // Every scenario is an independent game: the module-level home-war hysteresis must not leak between them.
  B.resetHomeWarMemory();
  const raw = decide(sc, mkUnits(sc.units), cities, mkMap(grid), built, {});
  return {
    ...sc, grid, built: sc.built ?? {}, techs: sc.techs ?? [], praca: sc.praca ?? 0, capitals: sc.capitals ?? [],
    stock: sc.stock ?? {}, war: sc.war ?? [], epoch: sc.epoch ?? 'kamien', web: normalize(raw),
  };
});

process.stdout.write(JSON.stringify({ pin: PIN, source: 'gra/src/game/ai.ts decideAITurn (A:3479) z canAfford/epoch/wojna jak main.ts', vectors }, null, 2) + '\n');

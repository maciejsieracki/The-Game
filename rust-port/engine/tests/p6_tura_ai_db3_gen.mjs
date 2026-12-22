// R-CLAUDE-TURA-AI-D-B3-20261222: vector generator that EXECUTES the pinned web code (no hand transcription).
//
// Source (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, read only, outside the repo):
//  * `war`: `gra/src/game/ai.ts` `decideAITurn` with `foundedBy` / `capturedFromOwnerId` cities, the contact gate
//    `hasContactWith` (web `main.ts`: AI targets always known, the human only with diplomatic contact) and
//    `atWarWithCiv` = some OTHER CITY OWNER is at war (web `atWarWithCivFor`, `main.ts:35014`);
//  * `siege`: `gra/src/game/siegeAi.ts` `decideAISiegeStance` (with `siege.ts` militia and city bonus).
// City: [id, owner, q, r, population, foundedBy|null, capturedFrom|null]; `foundedBy` null and a capture record
// means `foundedByOwner: false`. `contacts` = AI ids the human (owner 1) is in contact with; null = no contact
// data (every target known). Siege unit: [atak, obrona, uderzenie, pancerz, weaponDamage|null, health].
//
// Usage (WEB_ROOT = result of `git archive <pin> gra/src gra/data | tar -x -C <dir>`, outside the repo; Node 22):
//   ESBUILD=<path to esbuild> node rust-port/engine/tests/p6_tura_ai_db3_gen.mjs <WEB_ROOT> <PIN_SHA> \
//     > rust-port/engine/tests/p6_tura_ai_db3_vectors/vectors.json
import { mkdtempSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [WEB_ROOT, PIN] = process.argv.slice(2);
if (!WEB_ROOT || !PIN) throw new Error('uzycie: gen.mjs <WEB_ROOT> <PIN_SHA>');
const ESBUILD = process.env.ESBUILD;
if (!ESBUILD) throw new Error('ustaw ESBUILD=<sciezka do esbuild>');

const dir = mkdtempSync(path.join(tmpdir(), 'tura-ai-db3-'));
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
    `export { decideAISiegeStance } from '${src}/game/siegeAi';`,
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


const RUCH = { Wojownik: 2, Zwiadowca: 3, 'Łucznik': 2, 'Włócznik': 2, 'Rydwan konny': 4 };
const CATEGORY = { Wojownik: 'miecznik', Zwiadowca: 'zwiadowca', 'Łucznik': 'lucznik', 'Włócznik': 'wlocznik', 'Rydwan konny': 'rydwan' };
const W = 'Wojownik';
const L = 'Łucznik';
const Z = 'Zwiadowca';
const S = 'Włócznik';
const C = 'Rydwan konny';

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
function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
const int = (rnd, lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));

function mkUnits(list) {
  return list.map(([id, owner, typeId, q, r, hp, left]) => ({
    id: String(id), ownerId: owner, typeId, category: CATEGORY[typeId], q, r, ruch: RUCH[typeId],
    ruchLeft: left ?? RUCH[typeId], ...(hp === undefined || hp === null ? {} : { hp }),
  }));
}
function mkCities(list) {
  return list.map(([id, owner, q, r, population, founder, from]) => ({
    id: String(id), ownerId: owner, q, r, name: `C${id}`, population,
    ...(founder === null ? {} : { foundedBy: founder, foundedByOwner: true }),
    ...(from === null ? {} : { capturedFromOwnerId: from, ...(founder === null ? { foundedByOwner: false } : {}) }),
  }));
}

function decide(sc, step, map) {
  const cap = (sc.capitals ?? []).map(String);
  const war = new Set(sc.war);
  const built = sc.built ?? {};
  const cities = mkCities(step.cities);
  const opts = {
    currentTurn: step.turn,
    canEngageOwner: (o) => war.has(o),
    atWarWithCiv: [...new Set(cities.map((c) => c.ownerId))].some((o) => o !== sc.ai && war.has(o)),
    hasContactWith: (o) => o !== 1 || sc.contacts === null || sc.contacts.includes(sc.ai),
    capitalCityId: cap.length ? cap[0] : undefined,
    pracaAvailable: 0,
    cityBuildings: built,
    civEra: 1,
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
      const items = B.availableProduction(c, data, [], {
        epoch: 1, builtBuildingIds: built[cityId] ?? [], productionQueue: [], ownerId: sc.ai,
        isCapital: cap.includes(cityId), showStockGatedUnits: true, showResourceGatedBuildings: true,
      });
      return items.some((a) => a.id === itemId || a.nazwa === itemId);
    },
  };
  if (sc.territory) {
    opts.territoryNodes = cities.map((c) => ({ q: c.q, r: c.r, pop: c.population, level: 1, ownerId: c.ownerId }));
  }
  return B.decideAITurn(sc.ai, mkUnits(step.units), cities, map, data, opts);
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

const scenarios = [];
function one(cls, name, units, cities, extra = {}) {
  scenarios.push({ class: cls, name, ai: 2, size: 24, capitals: [10], war: [1], contacts: [2], steps: [{ turn: 30, units, cities }], ...extra });
}
const HOME = [10, 2, 5, 5, 4, 2, null];
const FAR = [20, 1, 20, 20, 4, 1, null];
const STRONG = [[1, 2, S, 9, 9], [2, 2, S, 9, 10], [3, 2, W, 5, 5], [30, 1, W, 12, 12]];
const LOST = [11, 1, 10, 10, 3, 2, 2];

one('contact', 'k1_odbicie_z_kontaktem', STRONG, [HOME, LOST, FAR]);
one('contact', 'k2_bez_kontaktu', STRONG, [HOME, LOST, FAR], { contacts: [] });
one('contact', 'k3_kontakt_innej_ai', STRONG, [HOME, LOST, FAR], { contacts: [3] });
one('contact', 'k4_brak_danych_kontaktu', STRONG, [HOME, LOST, FAR], { contacts: null });
one('contact', 'k5_armia_szuka_armii_bez_kontaktu', [[1, 2, S, 9, 12], [2, 2, S, 10, 12], [3, 2, S, 11, 12], [30, 1, W, 17, 12]], [HOME, LOST, FAR], { contacts: [] });
one('contact', 'k6_utracone_u_ai_bez_kontaktu_czlowieka', [[1, 2, S, 9, 9], [2, 2, S, 9, 10], [30, 3, W, 12, 12]], [HOME, [11, 3, 10, 10, 3, 2, 2], FAR], { war: [3], contacts: [] });
one('founder', 'z1_zalozone_przeze_mnie_z_rak_trzeciego', STRONG, [HOME, [11, 1, 10, 10, 3, 2, 3], FAR]);
one('founder', 'z2_zdobyte_od_mnie_ale_zalozyl_wrog', STRONG, [HOME, [11, 1, 10, 10, 3, 1, 2], FAR]);
one('founder', 'z3_bez_zalozyciela_zdobyte_ode_mnie', STRONG, [HOME, [11, 1, 10, 10, 3, null, 2], FAR]);
one('founder', 'z4_bez_zalozyciela_i_zapisu', STRONG, [HOME, [11, 1, 10, 10, 3, null, null], FAR]);
one('founder', 'z5_moje_zdobyte_zalozone_przez_wroga', [[1, 2, S, 5, 5], [2, 2, S, 14, 14], [30, 1, W, 8, 4], [31, 1, W, 17, 14]], [HOME, [12, 2, 15, 14, 3, 1, 1], FAR]);
one('atwar', 'w1_wojna_tylko_z_bez_miasta', [[1, 2, W, 5, 5], [2, 2, W, 10, 10], [3, 2, W, 14, 10], [30, 3, W, 12, 12]], [HOME, FAR], { war: [3] });
one('atwar', 'w2_wojna_z_wlascicielem_miasta', [[1, 2, W, 5, 5], [2, 2, W, 10, 10], [3, 2, W, 14, 10], [30, 3, W, 12, 12]], [HOME, [25, 3, 18, 6, 3, 3, null], FAR], { war: [3] });

// Random wars: founders, captures, contacts, war with a city-less enemy.
for (let i = 0; i < 220; i++) {
  const rnd = mulberry(31000 + i);
  const taken = new Set();
  const free = (near) => {
    for (;;) {
      let q = int(rnd, 1, 17);
      let r = int(rnd, 1, 17);
      if (near && rnd() < 0.7) { q = Math.max(0, Math.min(19, near[0] + int(rnd, -4, 4))); r = Math.max(0, Math.min(19, near[1] + int(rnd, -4, 4))); }
      if (!taken.has(`${q},${r}`)) { taken.add(`${q},${r}`); return [q, r]; }
    }
  };
  const cities = [];
  const addCity = (id, owner, pop, founder, from) => { const [q, r] = free(); cities.push([id, owner, q, r, pop, founder, from]); return [q, r]; };
  const cap = addCity(10, 2, pick(rnd, [2, 4, 6]), 2, null);
  if (rnd() < 0.4) addCity(12, 2, pick(rnd, [2, 3, 5]), pick(rnd, [1, 2, 3, null]), rnd() < 0.5 ? pick(rnd, [1, 3]) : null);
  if (rnd() < 0.7) addCity(11, pick(rnd, [1, 1, 3]), pick(rnd, [1, 3]), pick(rnd, [2, 2, 1, null]), rnd() < 0.7 ? pick(rnd, [2, 3, 1]) : null);
  const foeCity = addCity(20, 1, pick(rnd, [1, 2, 4, 6]), 1, null);
  const war = pick(rnd, [[1], [1], [3], [1, 3]]);
  if (rnd() < 0.5) addCity(25, 3, pick(rnd, [2, 4]), pick(rnd, [3, 2, null]), rnd() < 0.3 ? 2 : null);
  const hp = (type) => (rnd() < 0.25 ? int(rnd, 5, type === S ? 150 : 50) : null);
  const front = rnd() < 0.5 ? cap : foeCity;
  const units = [];
  const nMine = int(rnd, 2, 8);
  for (let k = 0; k < nMine; k++) {
    const type = pick(rnd, [W, W, S, S, L, C, Z]);
    const [q, r] = free(rnd() < 0.5 ? cap : front);
    units.push([1 + k, 2, type, q, r, hp(type), rnd() < 0.1 ? 0 : null]);
  }
  const nFoe = int(rnd, 0, 4);
  for (let k = 0; k < nFoe; k++) {
    const type = pick(rnd, [W, W, S, L, C]);
    const [q, r] = free(front);
    units.push([30 + k, pick(rnd, war), type, q, r, hp(type), null]);
  }
  const contacts = pick(rnd, [[2], [2], [], [3], null]);
  const turn = pick(rnd, [10, 30, 61]);
  const steps = [{ turn, units, cities }];
  if (i % 3 === 0) steps.push({ turn: turn + 1, units, cities }, { turn: turn + 4, units, cities });
  scenarios.push({ class: 'rand', name: `r${String(i).padStart(3, '0')}`, ai: 2, size: 20, capitals: [10], war, contacts, territory: i % 4 === 0, steps });
}

const vectors = scenarios.map((sc) => {
  const grid = plainGrid(sc.size);
  const map = mkMap(grid);
  B.resetHomeWarMemory();
  const steps = sc.steps.map((step) => ({ ...step, web: normalize(decide(sc, step, map)) }));
  return { ...sc, grid, territory: sc.territory === true, steps };
});

// Siege stance: army against a walled city (`SiegeUnit` objects as `main.ts` `runtimeUnitToSiegeUnit` builds them).
const unitOf = ([Atak, Obrona, Uderzenie, Pancerz, weaponDamage, Health]) => ({
  typNazwa: 'Wojownik', rola: 'Wrecz', Atak, Obrona, Uderzenie, Pancerz, Przebicie: 1,
  ...(weaponDamage === null ? {} : { weaponDamage }), Health,
});
const siege = [];
const stance = (name, army, garrison, terrain, population, garrisonBuilding, siegeTurn, machinesReady) => {
  const city = {
    id: '1', ownerId: 1, q: 0, r: 0, wallLevel: 1, garrison: garrison.map(unitOf), terrain, population,
    completedBuildingIds: garrisonBuilding ? ['garnizon'] : [],
  };
  const d = B.decideAISiegeStance(army.map(unitOf), city, { siegeTurn, machinesReady });
  siege.push({
    name, army, garrison, terrain, population, garrisonBuilding, siegeTurn, machinesReady,
    web: {
      // Floats as strings: the Rust side parses them exactly (`str::parse`), so the comparison is bit for bit.
      stance: d.stance, tier: d.tier, ratio: String(d.ratio), armyStrength: String(d.armyStrength),
      defenderStrength: String(d.defenderStrength), machinesPerTurn: d.machinesPerTurn,
    },
  });
};
const flat = (atak) => [atak, 0, 0, 0, 0, 30];
for (const a of [10, 11, 14, 17, 18, 19]) {
  for (const [turn, ready] of [[0, 0], [1, 0], [4, 0], [5, 0], [1, 1]]) {
    stance(`prog_${a}_${turn}_${ready}`, [flat(a)], [flat(10)], 'rownina', 0, false, turn, ready);
  }
}
stance('pusta_armia', [], [flat(10)], 'rownina', 2, true, 0, 0);
stance('puste_miasto', [flat(5)], [], 'rownina', 0, false, 0, 0);
stance('martwi', [[10, 10, 1, 1, 5, 0]], [[10, 10, 1, 1, 5, -3]], 'wzgorza', 3, true, 0, 0);
for (let i = 0; i < 400; i++) {
  const rnd = mulberry(77000 + i);
  const unit = () => [int(rnd, 1, 20), int(rnd, 1, 20), int(rnd, 0, 8), int(rnd, 0, 8), rnd() < 0.2 ? null : int(rnd, 1, 15), rnd() < 0.3 ? int(rnd, 1, 160) / 2 : int(rnd, 0, 60)];
  const army = Array.from({ length: int(rnd, 1, 24) }, unit);
  const garrison = Array.from({ length: int(rnd, 0, 6) }, unit);
  stance(`r${i}`, army, garrison, pick(rnd, ['rownina', 'Rownina', 'wzgorza', 'Wzgórza', 'gory', 'Góry', 'las']), int(rnd, 0, 9), rnd() < 0.5, int(rnd, 0, 7), rnd() < 0.2 ? int(rnd, 1, 3) : 0);
}

process.stdout.write(JSON.stringify({ pin: PIN, source: 'gra/src/game/ai.ts decideAITurn; gra/src/game/siegeAi.ts decideAISiegeStance', vectors, siege }) + '\n');

// R-CLAUDE-TURA-AI-D-B2-20261222 (B2a): war vector generator that EXECUTES the pinned web code (no hand transcription).
//
// Source (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, read only, outside the repo): `gra/src/game/ai.ts`
// `decideAITurn` (core + `applyHomeWarPriorities` + `applyArmySeeksEnemyArmy`) with the real game data.
// Bundled with esbuild like `p6_tura_ai_b_gen.mjs`. Scenario = list of steps (turns) of one owner: the home
// defense hysteresis memory (`memoryByOwner`) is carried between steps and reset between scenarios.
// Classes: `defense` (4b2), `flank`, `muster` (concentration and front merge), `homewar`, `seek` (army seeks
// army), `sequence` (several turns), `rand` (random, mulberry32).
// Unit: [id, owner, type, q, r, hp|null, ruchLeft|null]; city: [id, owner, q, r, population,
// previousOwner|null]. A captured city gets `foundedByOwner: false` (the port has no `foundedBy`).
// `territory: true` = `territoryNodes` built from the cities (like `main.ts`, without forts).
//
// Usage (WEB_ROOT = result of `git archive <pin> gra/src gra/data | tar -x -C <dir>`, outside the repo; Node 22):
//   ESBUILD=<path to esbuild> node rust-port/engine/tests/p6_tura_ai_db2_gen.mjs <WEB_ROOT> <PIN_SHA> \
//     > rust-port/engine/tests/p6_tura_ai_db2_vectors/vectors.json
import { mkdtempSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [WEB_ROOT, PIN] = process.argv.slice(2);
if (!WEB_ROOT || !PIN) throw new Error('uzycie: gen.mjs <WEB_ROOT> <PIN_SHA>');
const ESBUILD = process.env.ESBUILD;
if (!ESBUILD) throw new Error('ustaw ESBUILD=<sciezka do esbuild>');

const dir = mkdtempSync(path.join(tmpdir(), 'tura-ai-db2-'));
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
  return list.map(([id, owner, q, r, population, from]) => ({
    id: String(id), ownerId: owner, q, r, name: `C${id}`, population,
    ...(from === undefined || from === null ? {} : { capturedFromOwnerId: from, foundedByOwner: false }),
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
    atWarWithCiv: war.size > 0,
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
// One step (turn 30); `steps` for sequences.
function one(cls, name, units, cities, extra = {}) {
  scenarios.push({ class: cls, name, ai: 2, size: 24, capitals: [10], war: [1], steps: [{ turn: 30, units, cities }], ...extra });
}
const HOME = [10, 2, 5, 5, 4];
const FAR = [20, 1, 20, 20, 4];

one('defense', 'd1_dwa_zagrozenia_po_dwoch_obroncow', [[1, 2, W, 5, 5], [2, 2, W, 6, 5], [3, 2, W, 4, 6], [4, 2, W, 9, 3], [30, 1, W, 12, 3], [31, 1, W, 3, 11]], [HOME, FAR]);
one('defense', 'd2_zagrozenie_tuz_w_promieniu', [[1, 2, W, 5, 5], [2, 2, W, 5, 6], [30, 1, W, 13, 5]], [HOME, FAR]);
one('defense', 'd3_zagrozenie_poza_promieniem', [[1, 2, W, 5, 5], [2, 2, W, 5, 6], [30, 1, W, 15, 5]], [HOME, FAR]);
one('defense', 'd4_obronca_bez_ruchu', [[1, 2, W, 5, 5, null, 0], [2, 2, W, 5, 6], [3, 2, L, 4, 5], [30, 1, W, 9, 5]], [HOME, FAR]);
one('flank', 'f1_rydwan_w_zasiegu', [[1, 2, C, 5, 5], [2, 2, W, 6, 5], [30, 1, W, 13, 7]], [HOME, FAR]);
one('flank', 'f2_rydwan_poza_zasiegiem', [[1, 2, C, 12, 12], [30, 1, W, 18, 12]], [HOME, FAR]);
one('flank', 'f3_rydwan_poza_koncentracja', [[1, 2, C, 11, 11], [2, 2, W, 10, 11], [3, 2, W, 11, 10], [4, 2, W, 12, 11], [30, 1, W, 14, 13]], [HOME, FAR]);
one('flank', 'f4_rydwan_tylko_wrogie_miasto', [[1, 2, C, 5, 5], [2, 2, W, 6, 5], [3, 2, W, 8, 5], [4, 2, W, 7, 7]], [HOME, FAR]);
one('muster', 'c1_trzy_jednostki_kotwica', [[1, 2, W, 10, 10], [2, 2, W, 13, 10], [3, 2, W, 11, 12]], [HOME, FAR]);
one('muster', 'c2_dwa_skupiska_laczenie', [[1, 2, W, 10, 10], [2, 2, W, 11, 10], [3, 2, W, 12, 10], [4, 2, W, 2, 18], [5, 2, W, 3, 18]], [HOME, FAR]);
one('muster', 'c3_dwa_fronty', [[1, 2, W, 10, 10], [2, 2, W, 11, 10], [3, 2, W, 12, 10], [4, 2, W, 2, 18], [5, 2, W, 18, 2], [30, 1, W, 17, 12], [31, 1, W, 6, 19]], [HOME, FAR]);
one('muster', 'c4_dwie_tylko_bez_koncentracji', [[1, 2, W, 10, 10], [2, 2, W, 14, 10]], [HOME, FAR]);
one('homewar', 'h1_najazd_silniejsza_obrona', [[1, 2, S, 5, 5], [2, 2, S, 6, 5], [3, 2, W, 5, 7], [30, 1, W, 8, 5]], [HOME, FAR]);
one('homewar', 'h2_najazd_slabsza_obrona_w_miescie', [[1, 2, W, 11, 5], [30, 1, S, 7, 6], [31, 1, S, 8, 6]], [HOME, FAR]);
one('homewar', 'h3_maly_najazd_oderwany_oddzial', [[1, 2, S, 5, 5], [2, 2, S, 6, 5], [3, 2, S, 12, 12], [4, 2, S, 13, 12], [5, 2, S, 14, 12], [6, 2, S, 14, 13], [30, 1, W, 8, 4]], [HOME, FAR]);
one('homewar', 'h4_odbicie_silne', [[1, 2, S, 9, 9], [2, 2, S, 9, 10], [3, 2, W, 5, 5], [30, 1, W, 12, 12]], [HOME, [11, 1, 10, 10, 3, 2], FAR]);
one('homewar', 'h5_odbicie_za_slabe', [[1, 2, W, 9, 9, 10], [30, 1, S, 12, 12], [31, 1, S, 13, 12]], [HOME, [11, 1, 12, 12, 3, 2], FAR]);
one('homewar', 'h6_terytorium_z_wezlow', [[1, 2, S, 6, 5], [2, 2, S, 5, 6], [30, 1, W, 10, 5]], [HOME, [12, 2, 8, 8, 6], FAR], { territory: true });
one('homewar', 'h7_zdobyte_miasto_i_stolica', [[1, 2, S, 5, 5], [2, 2, S, 14, 14], [3, 2, S, 6, 6], [30, 1, W, 8, 4], [31, 1, W, 17, 14]], [HOME, [12, 2, 15, 14, 3, 1], FAR]);
one('homewar', 'h8_utracone_miasto_obok', [[1, 2, W, 9, 10], [2, 2, W, 8, 10]], [HOME, [11, 1, 10, 10, 2, 2], FAR]);
one('seek', 's1_armia_na_armie_kolumna', [[1, 2, S, 9, 12], [2, 2, S, 10, 12], [3, 2, S, 11, 12], [30, 1, W, 17, 12], [31, 1, W, 17, 13]], [HOME, FAR]);
one('seek', 's2_za_slaba', [[1, 2, W, 10, 12], [30, 1, S, 15, 12], [31, 1, S, 15, 13]], [HOME, FAR]);
one('seek', 's3_sasiedztwo_atak_najslabszego', [[1, 2, S, 12, 12], [2, 2, S, 11, 13], [30, 1, S, 13, 12], [31, 1, W, 12, 13, 20]], [HOME, FAR]);
one('seek', 's4_garnizon_zostaje', [[1, 2, S, 5, 5], [2, 2, S, 5, 5], [3, 2, S, 6, 5], [30, 1, W, 13, 6]], [HOME, FAR]);
one('seek', 's5_poza_zasiegiem', [[1, 2, S, 7, 7], [2, 2, S, 8, 7], [30, 1, W, 20, 8]], [HOME, FAR]);
one('seek', 's6_dwie_wojny', [[1, 2, S, 9, 12], [2, 2, S, 10, 12], [30, 1, W, 15, 12], [40, 3, W, 14, 8], [41, 3, W, 15, 8]], [HOME, FAR], { war: [1, 3] });

// Sequences: attack mode hysteresis (3 turns), city hold limit (12 turns), turn counter going back.
{
  const weak = [[1, 2, W, 8, 5]];
  const strongEnemy = [[30, 1, S, 8, 7], [31, 1, S, 9, 7]];
  const soft = [[30, 1, W, 9, 6, 8], [31, 1, W, 10, 6, 8]];
  scenarios.push({ class: 'sequence', name: 'q1_obrona_do_zwolnienia', ai: 2, size: 24, capitals: [10], war: [1],
    steps: [10, 11, 13, 21, 22, 23, 5].map((turn) => ({ turn, units: [...weak, ...strongEnemy], cities: [HOME, FAR] })) });
  scenarios.push({ class: 'sequence', name: 'q2_atak_trzymany_trzy_tury', ai: 2, size: 24, capitals: [10], war: [1],
    steps: [[10, soft], [11, strongEnemy], [12, strongEnemy], [13, strongEnemy], [14, soft], [16, soft]].map(([turn, e]) => ({ turn, units: [...weak, ...e], cities: [HOME, FAR] })) });
  scenarios.push({ class: 'sequence', name: 'q3_cel_odbicia_pamietany', ai: 2, size: 24, capitals: [10], war: [1],
    steps: [[20, [[1, 2, S, 9, 9]], [[11, 1, 13, 13, 3, 2]]], [21, [[1, 2, S, 9, 9]], [[11, 1, 13, 13, 3, 2], [13, 1, 9, 6, 3, 2]]],
      [22, [[1, 2, S, 9, 9, 5]], [[11, 1, 13, 13, 3, 2]]], [90, [[1, 2, S, 9, 9]], [[11, 1, 13, 13, 3, 2]]]]
      .map(([turn, units, lost]) => ({ turn, units: [...units, [30, 1, W, 13, 14]], cities: [HOME, ...lost, FAR] })) });
}

// Random wars: mixed types, HP, movement, captured/lost cities, two enemies, three turns with one memory.
for (let i = 0; i < 260; i++) {
  const rnd = mulberry(9000 + i);
  const size = 20;
  const terrain = i % 3 === 0;
  const spot = () => [int(rnd, 1, 17), int(rnd, 1, 17)];
  const taken = new Set();
  const free = (near) => {
    for (;;) {
      let [q, r] = spot();
      if (near && rnd() < 0.7) { q = Math.max(0, Math.min(19, near[0] + int(rnd, -4, 4))); r = Math.max(0, Math.min(19, near[1] + int(rnd, -4, 4))); }
      if (!taken.has(`${q},${r}`)) { taken.add(`${q},${r}`); return [q, r]; }
    }
  };
  const cities = [];
  const addCity = (id, owner, pop, from) => { const [q, r] = free(); cities.push([id, owner, q, r, pop, from]); return [q, r]; };
  const cap = addCity(10, 2, pick(rnd, [2, 4, 6]), null);
  if (rnd() < 0.6) addCity(12, 2, pick(rnd, [2, 3, 5]), rnd() < 0.4 ? 1 : null);
  if (rnd() < 0.35) addCity(11, 1, pick(rnd, [1, 3]), 2);
  const foeCity = addCity(20, 1, pick(rnd, [1, 2, 4, 6]), null);
  const war = rnd() < 0.25 ? [1, 3] : [1];
  if (war.length === 2) addCity(25, 3, pick(rnd, [2, 4]), rnd() < 0.3 ? 2 : null);
  const hp = (type) => (rnd() < 0.25 ? int(rnd, 5, type === S ? 150 : 50) : null);
  const front = rnd() < 0.5 ? cap : foeCity;
  const units = [];
  const nMine = int(rnd, 1, 8);
  for (let k = 0; k < nMine; k++) {
    const type = pick(rnd, [W, W, W, S, L, C, Z]);
    const [q, r] = k > 0 && rnd() < 0.15 ? [units[k - 1][3], units[k - 1][4]] : free(rnd() < 0.6 ? cap : front);
    units.push([1 + k, 2, type, q, r, hp(type), rnd() < 0.1 ? 0 : null]);
  }
  const nFoe = int(rnd, 0, 5);
  for (let k = 0; k < nFoe; k++) {
    const type = pick(rnd, [W, W, S, L, C]);
    const [q, r] = free(front);
    units.push([30 + k, war.length === 2 && rnd() < 0.4 ? 3 : 1, type, q, r, hp(type), null]);
  }
  const turn = pick(rnd, [10, 30, 61]);
  const steps = [{ turn, units, cities }];
  let prev = units;
  for (let s = 1; s < (i % 2 === 0 ? 3 : 1); s++) {
    const next = [];
    for (const u of prev) {
      if (rnd() < 0.1) continue;
      const moved = [...u];
      if (rnd() < 0.5) {
        const q = Math.max(0, Math.min(19, u[3] + int(rnd, -2, 2)));
        const r = Math.max(0, Math.min(19, u[4] + int(rnd, -2, 2)));
        if (!next.some((o) => o[3] === q && o[4] === r) && !cities.some((c) => c[2] === q && c[3] === r)) { moved[3] = q; moved[4] = r; }
      }
      next.push(moved);
    }
    prev = next;
    steps.push({ turn: turn + s * pick(rnd, [1, 2, 4]), units: next, cities });
  }
  scenarios.push({ class: 'rand', name: `r${String(i).padStart(3, '0')}`, ai: 2, size, capitals: [10], war, territory: terrain, steps });
}

const vectors = scenarios.map((sc) => {
  const grid = sc.grid ?? plainGrid(sc.size);
  const map = mkMap(grid);
  // Every scenario is a separate game: the hysteresis memory lives only within its steps.
  B.resetHomeWarMemory();
  const steps = sc.steps.map((step) => ({ ...step, web: normalize(decide(sc, step, map)) }));
  return { ...sc, grid, territory: sc.territory === true, steps };
});

process.stdout.write(JSON.stringify({ pin: PIN, source: 'gra/src/game/ai.ts decideAITurn: war core + overlays', vectors }) + '\n');

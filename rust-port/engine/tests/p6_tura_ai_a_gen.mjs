// R-CLAUDE-TURA-AI-A-20261221: generator wektorow WYKONUJE kod z pinu (nie transkrypcja reki).
//
// Zrodlo (pin 07d2fbd72f758705f8e1d59cc4968027ffbafe75, tylko odczyt, poza repo): `gra/src/game/ai.ts`
// `decideAITurn` (A:3479) z prawdziwymi danymi gry (`loadGameData`, `gra/data/*.json`). Bundlowane esbuildem,
// bo `ai.ts` importuje setki modulow TS i JSON; `three` (importowany tylko przez moduly renderu, nieuzywany
// w decyzjach AI) zastepuje atrapa.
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
  `export { decideAITurn } from '${src}/game/ai';\nexport { loadGameData } from '${src}/data/loader';\n`,
);
const out = path.join(dir, 'bundle.mjs');
execFileSync(
  ESBUILD,
  [entry, '--bundle', '--platform=node', '--format=esm', `--outfile=${out}`, `--alias:three=${stub}`, '--log-level=error'],
  { stdio: ['ignore', 'inherit', 'inherit'] },
);
const { decideAITurn, loadGameData } = await import(pathToFileURL(out).href);
const data = loadGameData();

// Teren sceny: samotna rownina (web `rownina`), `size` x `size` heksow o kluczach "q,r".
function mkMap(size) {
  const hexes = {};
  for (let q = 0; q < size; q++)
    for (let r = 0; r < size; r++)
      hexes[`${q},${r}`] = {
        coords: { q, r },
        terenBazowy: 'rownina',
        nakladka: 'brak',
        ulepszenie: 'brak',
        wlasciciel: null,
        wioska: { istnieje: false, ludnosc: 0 },
        widocznosc: {},
      };
  return { szerokoscQ: size, wysokoscR: size, hexes, seed: 1, rzeki: [] };
}
const RUCH = { Wojownik: 2, Zwiadowca: 3 };
const CATEGORY = { Wojownik: 'piechota', Zwiadowca: 'zwiadowca' };

// Scenariusze (wejscie neutralne; Rust buduje z niego PlayableState). `ai` = wlasciciel planowany.
const scenarios = [
  { name: 'a_jedno_miasto_wojownik_w_miescie', size: 14, ai: 2, turn: 3, units: [[1, 2, 'Wojownik', 5, 5]], cities: [[10, 2, 5, 5, 1], [11, 1, 12, 12, 1]] },
  { name: 'b_ze_zwiadowca', size: 14, ai: 2, turn: 3, units: [[1, 2, 'Wojownik', 5, 5], [3, 2, 'Zwiadowca', 5, 5]], cities: [[10, 2, 5, 5, 1], [11, 1, 12, 12, 1]] },
  { name: 'c_sasiedni_wrog', size: 14, ai: 2, turn: 3, units: [[1, 2, 'Wojownik', 5, 5], [2, 1, 'Wojownik', 6, 5]], cities: [[10, 2, 5, 5, 1], [11, 1, 12, 12, 1]] },
  { name: 'd_trzy_miasta_pop5', size: 14, ai: 2, turn: 3, units: [[1, 2, 'Wojownik', 5, 5]], cities: [[10, 2, 5, 5, 5], [12, 2, 2, 2, 5], [13, 2, 8, 2, 5], [11, 1, 12, 12, 1]] },
  { name: 'e_bez_wroga_ze_zwiadowca', size: 14, ai: 2, turn: 3, units: [[1, 2, 'Wojownik', 5, 5], [3, 2, 'Zwiadowca', 5, 5]], cities: [[10, 2, 5, 5, 1]] },
  { name: 'f_wojownik_z_dala_od_domu', size: 14, ai: 2, turn: 30, units: [[1, 2, 'Wojownik', 9, 9]], cities: [[10, 2, 5, 5, 3], [11, 1, 12, 12, 1]] },
  { name: 'g_miasto_pop3_tura30', size: 14, ai: 2, turn: 30, units: [[1, 2, 'Wojownik', 5, 5]], cities: [[10, 2, 5, 5, 3]] },
];

const vectors = scenarios.map((sc) => {
  const units = sc.units.map(([id, owner, typeId, q, r]) => ({
    id: String(id), ownerId: owner, typeId, category: CATEGORY[typeId], q, r, ruch: RUCH[typeId], ruchLeft: RUCH[typeId],
  }));
  const cities = sc.cities.map(([id, owner, q, r, population]) => ({ id: String(id), ownerId: owner, q, r, name: `C${id}`, population }));
  const raw = decideAITurn(sc.ai, units, cities, mkMap(sc.size), data, { currentTurn: sc.turn });
  // Normalizacja: id jako liczby, bez pol pomocniczych weba (`fallbackIds`, `allowFriendlyStack`).
  const web = raw.map((c) => {
    switch (c.type) {
      case 'build': return { type: 'build', cityId: Number(c.cityId), buildingId: c.buildingId };
      case 'move': return { type: 'move', unitId: Number(c.unitId), toQ: c.toQ, toR: c.toR };
      case 'attack': return { type: 'attack', unitId: Number(c.unitId), targetUnitId: Number(c.targetUnitId) };
      case 'foundCityAt': return { type: 'foundCityAt', q: c.q, r: c.r };
      default: return { type: c.type };
    }
  });
  return { ...sc, web };
});

process.stdout.write(JSON.stringify({ pin: PIN, source: 'gra/src/game/ai.ts decideAITurn (A:3479)', vectors }, null, 2) + '\n');

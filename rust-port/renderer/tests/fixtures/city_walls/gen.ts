// R-CLAUDE-R3D-D1-SCENA-MIASTA-MURY-20261230 - generator of the city wall model reference data.
//
// Run ONLY outside the repository (scratch dir), see README.md. The esbuild bundle links three@0.169.0
// (npm) and `render/cities.ts` of the web pin 07d2fbd72 (`git archive`), IMPORTED UNCHANGED. No web code is
// copied: the generator calls `CityRenderer.sync` with the callbacks `_cityRenderOpts` provides
// (`main.ts:2939-3005`: getEra, getCiv, getLevel, getWallKind, ownerColorFn) and dumps the object graph.
// No WebGL; stat chips are off (`hideStatChips`).
// Output: walls.json in the directory given as argv[2].

import * as THREE from 'three';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { TerenBazowy } from '../websrc/gra/src/types/hex';
import { CityRenderer } from '../websrc/gra/src/render/cities';

const OUT = process.argv[2];
if (!OUT) throw new Error('usage: node gen_walls.mjs <outdir>');
fs.mkdirSync(OUT, { recursive: true });

// FNV-1a 32-bit over little-endian u32 words (an f64 = low word, then high word).
const F64 = new Float64Array(1);
const U32 = new Uint32Array(F64.buffer);
class Fnv {
  h = 0x811c9dc5;
  u(v: number): void {
    for (let k = 0; k < 4; k++) {
      this.h ^= (v >>> (8 * k)) & 0xff;
      this.h = Math.imul(this.h, 0x01000193) >>> 0;
    }
  }
  d(v: number): void { F64[0] = v; this.u(U32[0]!); this.u(U32[1]!); }
  b(v: boolean): void { this.u(v ? 1 : 0); }
}

/** position / normal / uv (count + f32 words, or 0xffffffff), index, groups. */
function hashGeo(f: Fnv, geo: THREE.BufferGeometry): void {
  for (const name of ['position', 'normal', 'uv']) {
    const a = geo.getAttribute(name) as THREE.BufferAttribute | undefined;
    if (!a) { f.u(0xffffffff); continue; }
    const arr = a.array as Float32Array;
    const w = new Uint32Array(arr.buffer, arr.byteOffset, arr.length);
    f.u(arr.length);
    for (let i = 0; i < w.length; i++) f.u(w[i]!);
  }
  const idx = geo.getIndex();
  if (idx) {
    f.u(1); f.u(idx.array.length);
    for (let i = 0; i < idx.array.length; i++) f.u(idx.array[i]! >>> 0);
  } else f.u(0);
  f.u(geo.groups.length);
  for (const g of geo.groups) { f.u(g.start); f.u(g.count); f.u(g.materialIndex ?? 0); }
}

/** Material by VALUE (the renderer pools equal materials, so identity is not comparable). */
function hashMat(f: Fnv, m: any): void {
  if (m.type !== 'MeshLambertMaterial') throw new Error('unexpected material ' + m.type);
  f.u(1);
  f.d(m.color.r); f.d(m.color.g); f.d(m.color.b);
  f.b(m.flatShading === true);
  f.b(m.transparent); f.d(m.opacity); f.b(m.depthWrite); f.u(m.side);
}

/**
 * Two hashes of a city group. `full`: every node (type, parent, position, rotation, quaternion, scale,
 * matrixWorld, shadow / visibility flags), every geometry and material. `shape`: the same without the
 * placement of the root on the map (no root transform, no world matrices): equal for equal models.
 */
function dumpCity(root: THREE.Object3D): any {
  root.updateMatrixWorld(true);
  const full = new Fnv();
  const shape = new Fnv();
  const both = [full, shape];
  const index = new Map<THREE.Object3D, number>();
  let nodes = 0, meshes = 0, triangles = 0;
  root.traverse((o: any) => {
    const parent = o.parent && index.has(o.parent) ? index.get(o.parent)! : -1;
    index.set(o, nodes++);
    if (o.isLineLoop || o.isSprite) throw new Error('unexpected node ' + o.type);
    for (const f of both) { f.u(o.isMesh ? 2 : 1); f.u(parent >>> 0); }
    const local = [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z,
      o.quaternion.x, o.quaternion.y, o.quaternion.z, o.quaternion.w, o.scale.x, o.scale.y, o.scale.z];
    for (const v of local) { full.d(v); if (o !== root) shape.d(v); }
    for (const v of o.matrixWorld.elements) full.d(v);
    for (const f of both) { f.b(o.castShadow); f.b(o.receiveShadow); f.b(o.visible); f.u(o.renderOrder >>> 0); }
    if (o.isMesh) {
      meshes++;
      const geo = o.geometry as THREE.BufferGeometry;
      triangles += (geo.getIndex() ? geo.getIndex()!.count : geo.getAttribute('position').count) / 3;
      for (const f of both) { hashGeo(f, geo); hashMat(f, o.material); }
    }
  });
  return { full: full.h >>> 0, shape: shape.h >>> 0, nodes, meshes, triangles };
}

// ---------------------------------------------------------------------------
// The combinations: era (1 stone age, 2 bronze, 3 iron = bronze models) x civ (Greece, Rome, another one)
// x owner colour x wallKind x level. One owner per (era, civ, colour), one city per (owner, wall, level).
const ERAS = [1, 2, 3];
const CIVS = ['grecja', 'rzym', 'egipt'] as const;
const COLORS = [0x2f6fd0, 0xc8882a];
const WALLS = ['none', 'stone', 'palisada'] as const;
const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const owners: any[] = [];
for (const era of ERAS) for (const civ of CIVS) for (const color of COLORS) {
  owners.push({ id: owners.length, era, civ, color });
}
const cities: any[] = [];
const COLS = 30;
for (const o of owners) for (const wallKind of WALLS) for (const level of LEVELS) {
  const i = cities.length;
  cities.push({ id: String(i + 1), ownerId: o.id, q: (i % COLS) - (Math.floor(i / COLS) >> 1), r: Math.floor(i / COLS),
    population: level, name: String(i + 1), wallKind, level });
}
const T = TerenBazowy as any;
const terrains = [T.Laka, T.Rownina, T.Wzgorza, T.Pustynia, T.Polarny];
const hexes: Record<string, any> = {};
cities.forEach((c, i) => { hexes[`${c.q},${c.r}`] = { q: c.q, r: c.r, terenBazowy: terrains[i % terrains.length] }; });

const scene = new THREE.Scene();
const renderer = new CityRenderer(scene, { hexes } as any);
const byId = new Map(cities.map((c) => [c.id, c]));
renderer.sync(cities, {
  hideStatChips: true,
  getEra: (o: number) => owners[o].era,
  getCiv: (o: number) => owners[o].civ,
  getLevel: (id: string) => byId.get(id)!.level,
  getWallKind: (id: string) => byId.get(id)!.wallKind,
  ownerColorFn: (o: number) => owners[o].color,
} as any);

const models = scene.children.map((c) => ({ id: c.userData['cityId'], visualKey: c.userData['visualKey'], ...dumpCity(c) }));
if (models.length !== cities.length) throw new Error(`${models.length} models for ${cities.length} cities`);
const out = {
  owners, cities,
  hexes: cities.map((c, i) => [c.q, c.r, terrains[i % terrains.length]]),
  models,
};
fs.writeFileSync(path.join(OUT, 'walls.json'), JSON.stringify(out));
const distinct = new Set(models.map((m) => m.shape)).size;
console.log(`city walls: owners=${owners.length} cities=${cities.length} distinct shapes=${distinct}`);

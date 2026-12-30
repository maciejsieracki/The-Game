// Reference data of every unit of `units.json`: the model the web map builds
// (R-CLAUDE-R3D-D1-SCENA-JEDNOSTKI-KOMPLET-20261230). Bundled and run by build.mjs.
//
// The model is taken from the real `UnitRenderer.sync` (`render/units.ts:6095`)
// for `category = categoryOf(...)` (`units/setup.ts`), with the token put at the
// origin: `sync` overwrites the position some builders give their group.
import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
// The merged LOD table of `mergeUnitStaticParts`; the web files of both pins have it.
import { getMergedPartLod } from './render/unitStaticMerge';
// @ts-ignore -- ownerColor and cultureFromName are exported by build.mjs
import { UnitRenderer, buildUnitModel, cultureFromName, ownerColor } from './render/units';
import { categoryOf } from './units/setup';
import unitsJson from '../data/units.json';

/** Owners the models are recorded for. */
const OWNERS = [0, 1];

/** FNV-1a 32 over little-endian bytes (`scene::hash::Fnv` of the port). */
class Fnv {
  h = 0x811c9dc5;
  private readonly dv = new DataView(new ArrayBuffer(8));
  private bytes(n: number): void {
    for (let i = 0; i < n; i++) this.h = Math.imul(this.h ^ this.dv.getUint8(i), 0x01000193) >>> 0;
  }
  byte(v: number): void { this.dv.setUint8(0, v); this.bytes(1); }
  u32(v: number): void { this.dv.setUint32(0, v, true); this.bytes(4); }
  f32(v: number): void { this.dv.setFloat32(0, v, true); this.bytes(4); }
  f64(v: number): void { this.dv.setFloat64(0, v, true); this.bytes(8); }
}

const geoHashes = new WeakMap<THREE.BufferGeometry, number>();
/** `scene::geo_hash` of the port. */
function geoHash(g: THREE.BufferGeometry): number {
  const known = geoHashes.get(g);
  if (known !== undefined) return known;
  const f = new Fnv();
  f.u32(g.getAttribute('position').count);
  for (const name of ['position', 'normal', 'uv']) {
    const arr = (g.getAttribute(name) as THREE.BufferAttribute | undefined)?.array ?? [];
    f.u32(arr.length);
    for (let i = 0; i < arr.length; i++) f.f32(arr[i]!);
  }
  if (g.index) {
    f.byte(1);
    f.u32(g.index.array.length);
    for (const i of g.index.array) f.u32(i);
  } else f.byte(0);
  f.u32(g.groups.length);
  for (const gr of g.groups) { f.u32(gr.start); f.u32(gr.count); f.u32(gr.materialIndex ?? 0); }
  geoHashes.set(g, f.h);
  return f.h;
}

const hex = (v: number): string => (v >>> 0).toString(16);

function materialKey(m: THREE.MeshStandardMaterial): string {
  if (m.type !== 'MeshStandardMaterial' || m.map || m.polygonOffset) {
    throw new Error(`material outside the record: ${m.type}`);
  }
  return [m.color.getHex().toString(16).padStart(6, '0'), m.emissive.getHex(), m.metalness, m.roughness,
    m.transparent ? 1 : 0, m.opacity, m.flatShading ? 1 : 0, m.depthWrite ? 1 : 0, m.depthTest ? 1 : 0,
    m.side, ...(m.vertexColors ? ['vc'] : [])].join(' ');
}

/** What `geo_hash` does not cover: the `color` attribute, a draw range other than the whole
 * buffer (the far LOD prefix of `kamien-roblox-g1`) and the merged LOD table. Each is
 * written only when present, so the records of models without them are unchanged. */
function extras(m: THREE.Mesh): string[] {
  const out: string[] = [];
  const colors = m.geometry.getAttribute('color') as THREE.BufferAttribute | undefined;
  if (colors) {
    const f = new Fnv();
    f.u32(colors.array.length);
    for (const v of colors.array as Float32Array) f.f32(v);
    out.push(`col:${hex(f.h)}`);
  }
  const range = m.geometry.drawRange;
  if (range.start !== 0 || range.count !== Infinity) out.push(`draw:${range.start}:${range.count}`);
  const lod = getMergedPartLod(m);
  if (lod) {
    const f = new Fnv();
    f.u32(lod.diam.length);
    for (const d of lod.diam) f.f64(d);
    for (const e of lod.ends) f.u32(e);
    out.push(`lod:${hex(f.h)}`);
  }
  return out;
}

interface Model { mats: string[]; parts: string[] }
/** Meshes of `root` in traverse order: `vertices triangles geometry matrix material`. */
function record(root: THREE.Object3D): Model {
  root.updateMatrixWorld(true);
  const mats: string[] = [];
  const parts: string[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    if (!m.visible || m.renderOrder !== 0) throw new Error(`${m.name}: visible / renderOrder`);
    const key = materialKey(m.material as THREE.MeshStandardMaterial);
    if (!mats.includes(key)) mats.push(key);
    const f = new Fnv();
    for (const e of m.matrixWorld.elements) f.f64(e);
    const n = m.geometry.getAttribute('position').count;
    parts.push([n, (m.geometry.index?.count ?? n) / 3, hex(geoHash(m.geometry)), hex(f.h), ...extras(m),
      mats.indexOf(key)].join(' '));
  });
  return { mats, parts };
}

// The web function that builds a model: the frame below `buildUnitModel` in the
// stack of the first `add` to the returned group.
const firstAdd = new WeakMap<THREE.Object3D, string>();
const add = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.add = function patched(...args) {
  if (!firstAdd.has(this)) firstAdd.set(this, new Error().stack ?? '');
  return add.apply(this, args);
};
(Error as any).stackTraceLimit = 30;

function builderOf(g: THREE.Object3D): string {
  const frames = (firstAdd.get(g) ?? '').split('\n')
    .map((l) => /at (?:Object\.)?(\w+) \(.*?(\w[\w.-]*\.ts):(\d+)/.exec(l))
    .filter((m): m is RegExpExecArray => !!m);
  const top = frames.findIndex((m) => m[1] === 'buildUnitModel');
  if (top < 1) throw new Error(`no builder in ${firstAdd.get(g)}`);
  const via = ['buildNamedUnit', 'buildSuperUnit', 'buildCategoryModel'];
  const chain = frames.slice(0, top).reverse();
  const k = chain.findIndex((m) => !via.includes(m[1]!));
  const route = chain.slice(0, k < 0 ? chain.length : k).map((m) => `${m[1]}:${m[3]}`);
  const fn = k < 0 ? chain[chain.length - 1]! : chain[k]!;
  return `${route.join(' > ')} > ${fn[1]} (${fn[2]})`;
}

type Row = Record<string, unknown>;
const rows: { pl: string; category: string; epoka: unknown; kultura: unknown }[] = (unitsJson as unknown as Row[]).map((r) => ({
  pl: String(r['Jednostka']),
  category: categoryOf(String(r['Jednostka']), String(r['Rola'] ?? r['Rola (linia)'] ?? ''),
    r['Super-jednostka'] === 'TAK', r['Typ'] as string | undefined),
  epoka: r['Epoka'],
  kultura: r['Kultura'],
}));
// The civilians of the map that have no `units.json` row (CIVILIAN_TYPE_IDS).
for (const [pl, category] of [['Osadnik', 'osadnik'], ['Robotnik', 'robotnik']] as const) {
  rows.push({ pl, category, epoka: null, kultura: null });
}

const map = { hexes: {}, szerokoscQ: 1, wysokoscR: 1 } as any;
/** Parts of the model `UnitRenderer.sync` builds for the token. */
function onMap(category: string, ownerId: number, typeId: string): Model {
  const r = new UnitRenderer(new THREE.Scene(), map) as any;
  // The model is complete when its owner ring is attached; the ring, the merge
  // and the plate (a canvas, absent in node) come later.
  let seen: Model | null = null;
  const done = new Error('model seen');
  r._attachOwnerRing = (g: THREE.Group) => {
    g.position.set(0, 0, 0);
    seen = record(g);
    throw done;
  };
  try {
    r.sync([{ id: 'u', ownerId, typeId, category, q: 0, r: 0, ruch: 2, ruchLeft: 2, hp: 10 }]);
  } catch (e) {
    if (e !== done) throw e;
  }
  if (seen === null) throw new Error(`${typeId}: no token`);
  return seen;
}

const units = rows.map((row) => {
  const [a, b] = OWNERS.map((o) => onMap(row.category, o, row.pl)) as [Model, Model];
  // Compact: the second owner repeats the parts unless they differ.
  return {
    ...row,
    culture: cultureFromName(row.pl),
    builder: builderOf(buildUnitModel(row.category, ownerColor(OWNERS[0]!), row.pl)),
    models: [a, { mats: b.mats, parts: JSON.stringify(b.parts) === JSON.stringify(a.parts) ? null : b.parts }],
  };
});

const [out, table] = process.argv.slice(2) as [string, string];
const lines = units.map((u) => JSON.stringify(u));
writeFileSync(out, `{"owners":${JSON.stringify(OWNERS.map((o) => [o, ownerColor(o)]))},"units":[\n${lines.join(',\n')}\n]}\n`);
if (table) {
  writeFileSync(table, units.map((u, k) => `| ${k} | ${u.pl} | ${u.epoka ?? '-'} | ${u.kultura ?? '-'} | ${u.category} | ${u.builder} | ${u.models[0]!.parts!.length} |`).join('\n') + '\n');
}
console.log(`units=${units.length} parts=${units.reduce((n, u) => n + u.models[0]!.parts!.length, 0)}`);

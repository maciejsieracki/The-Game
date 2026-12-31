// Reference data of the ruin of every wonder (R-CLAUDE-R3D-D1-SCENA-CUDA-RUINA-20261230),
// at the pin of build-web.sh. Bundled and run by build.mjs.
//
// The real `WonderRenderer.sync` (`render/wonderRenderer.ts:71-112`) as
// `syncWonderRender` calls it (`main.ts:4315-4318`): the wonders of `cuda`
// standing in era 3, then the same renderer in era 7, where `wonderIsRuin`
// (`main.ts:4199-4203`) is true and `civColorFn` gives the banner colour.
import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
import { WonderRenderer } from './render/wonderRenderer';
import { getWonderAbsolutEpoka, getWonderById } from './game/wonders-data';
import { civColorForOwner } from './game/civ-visual';
import { TerenBazowy } from './types/hex';
import wondersJson from '../data/wonders.json';
import civsJson from '../data/civs.json';

const ERAS = [3, 7];

// Like JSON.stringify, but keeps the sign of -0.
function ser(v: any): string {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Error('non-finite number');
    return Object.is(v, -0) ? '-0' : String(v);
  }
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(ser).join(',') + ']';
  return '{' + Object.keys(v).filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ':' + ser(v[k])).join(',') + '}';
}

// FNV-1a 32 over little-endian bytes (`fnv_geometry` of tests/wonders_web_parity.rs).
function fnvGeometry(geo: THREE.BufferGeometry): number {
  let h = 0x811c9dc5;
  const feed = (u: number) => {
    for (let k = 0; k < 4; k++) {
      h ^= (u >>> (8 * k)) & 0xff;
      h = Math.imul(h, 0x01000193) >>> 0;
    }
  };
  for (const name of ['position', 'normal', 'uv']) {
    const f = (geo.getAttribute(name) as THREE.BufferAttribute).array as Float32Array;
    const u = new Uint32Array(f.buffer, f.byteOffset, f.length);
    for (let i = 0; i < u.length; i++) feed(u[i]!);
  }
  const idx = geo.getIndex();
  if (idx) for (let i = 0; i < idx.array.length; i++) feed(idx.array[i]! >>> 0);
  for (const g of geo.groups) { feed(g.start); feed(g.count); feed(g.materialIndex ?? 0); }
  return h >>> 0;
}

function geoDesc(geo: any): any {
  const p = geo.parameters;
  switch (geo.type) {
    case 'BoxGeometry': return { type: 'box', w: p.width, h: p.height, d: p.depth };
    case 'CylinderGeometry': return { type: 'cyl', rt: p.radiusTop, rb: p.radiusBottom, h: p.height, seg: p.radialSegments };
    case 'ConeGeometry': return { type: 'cone', r: p.radius, h: p.height, seg: p.radialSegments };
    default: throw new Error('unexpected geometry ' + geo.type);
  }
}

function matDesc(mat: any): any {
  if (mat.type !== 'MeshLambertMaterial' || mat.map) throw new Error('unexpected material ' + mat.type);
  return {
    type: 'lambert', hex: mat.color.getHex(), lin: [mat.color.r, mat.color.g, mat.color.b], flat: mat.flatShading,
    emissive: mat.emissive.getHex(), transparent: mat.transparent, opacity: mat.opacity,
    vertexColors: mat.vertexColors, depthWrite: mat.depthWrite, depthTest: mat.depthTest, side: mat.side,
    polygonOffset: mat.polygonOffset,
  };
}

// One wonder group of the scene, world matrices included (group position and scale).
function dumpModel(g: THREE.Object3D): any {
  const mats: THREE.Material[] = [...(g.userData['mats'] as THREE.Material[])];
  const userMats = mats.length;
  const nodes: any[] = [];
  const index = new Map<THREE.Object3D, number>();
  let vertices = 0;
  let triangles = 0;
  g.traverse((o) => {
    const node: any = {
      t: (o as any).isMesh ? 'M' : 'G',
      parent: o.parent && index.has(o.parent) ? index.get(o.parent) : -1,
      p: [o.position.x, o.position.y, o.position.z],
      r: [o.rotation.x, o.rotation.y, o.rotation.z],
      s: [o.scale.x, o.scale.y, o.scale.z],
      cs: o.castShadow,
      rs: o.receiveShadow,
      w: Array.from(o.matrixWorld.elements),
    };
    index.set(o, nodes.length);
    if ((o as any).isMesh) {
      const m = o as THREE.Mesh;
      if (!m.visible || m.renderOrder !== 0) throw new Error('visible / renderOrder');
      const geo = m.geometry as THREE.BufferGeometry;
      let mi = mats.indexOf(m.material as THREE.Material);
      if (mi < 0) { mats.push(m.material as THREE.Material); mi = mats.length - 1; }
      node.geo = geoDesc(geo);
      node.mat = mi;
      node.nv = geo.getAttribute('position').count;
      node.ni = geo.getIndex()!.count;
      node.hash = fnvGeometry(geo);
      vertices += node.nv;
      triangles += node.ni / 3;
    }
    nodes.push(node);
  });
  const bb = new THREE.Box3().setFromObject(g, true);
  return {
    userMats,
    materials: mats.map(matDesc),
    nodes,
    meshes: nodes.filter((n) => n.t === 'M').length,
    vertices,
    triangles,
    bbox: [bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z],
  };
}

const civs: string[] = (civsJson as any).cywilizacje.map((c: any) => c.ikonaId);
const owners = civs.map((civ, id) => ({
  id, civ, color: civColorForOwner(civsJson as any, id, (o) => civs[o]!),
}));
const T = TerenBazowy as any;
const terrains = [T.Laka, T.Rownina, T.Wzgorza, T.Gory, T.Pustynia, T.Polarny];
const cuda: string[] = (wondersJson as any).cuda.map((c: any) => c.id);
// Every wonder on its own hex, the terrains in turn (the height of the model).
const placed = cuda.map((wonderId, i) => ({
  wonderId, q: i % 5, r: 2 * Math.floor(i / 5), ownerId: i % owners.length,
}));
const hexes: Record<string, any> = {};
placed.forEach((p, i) => {
  hexes[`${p.q},${p.r}`] = { q: p.q, r: p.r, terenBazowy: terrains[i % terrains.length] };
});

const isRuin = (wonderId: string, era: number) => {
  const w = getWonderById(wonderId);
  return !!w && era > getWonderAbsolutEpoka(w);
};
const scene = new THREE.Scene();
const renderer = new WonderRenderer(scene, { hexes } as any);
const frames = ERAS.map((era) => {
  const snapshot = placed.map((p) => ({ ...p, ruin: isRuin(p.wonderId, era) }));
  renderer.sync(snapshot, { ownerColorFn: (o) => owners[o]!.color });
  scene.updateMatrixWorld(true);
  return {
    era,
    placed: snapshot,
    children: scene.children.map((g) => ({
      key: g.userData['wonderKey'],
      visualKey: g.userData['visualKey'],
      visible: g.visible,
      p: [g.position.x, g.position.y, g.position.z],
      s: [g.scale.x, g.scale.y, g.scale.z],
      model: dumpModel(g),
    })),
  };
});

const out = process.argv[2];
if (!out) throw new Error('usage: node build.mjs <work dir> <out.json>');
writeFileSync(out, ser({
  owners,
  hexes: placed.map((p) => [p.q, p.r, hexes[`${p.q},${p.r}`].terenBazowy]),
  cuda,
  frames,
}) + '\n');
console.log(`wonders=${cuda.length} owners=${owners.length}`);

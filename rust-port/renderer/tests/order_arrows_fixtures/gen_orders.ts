// Reference vectors of the battle order arrows (R-CLAUDE-R3D-D1-BITWA-ROZKAZY-20261231),
// for tests/battle_order_arrows.rs. See README.md for the recipe.
//
// Runs the REAL web code of pin 07d2fbd72 (`battle/battleScene.ts`, imported unchanged but
// for the appended `export { ... }` line of battle3d/build_units.mjs):
//   - `_refreshQueuedOrderVisuals` and `_updateOrderPreview` (with `_initDeployGhostLayer`,
//     as `_startBattle` does) on `Object.create(BattleScene.prototype)`; picking, selection
//     and formation lookups are injected (they are battle logic);
//   - the draw order: every order-arrow mesh is pushed into three.js r169
//     `WebGLRenderLists` with the depth `WebGLRenderer.projectObject` computes (bounding
//     sphere centre under `matrixWorld`, then the projection-view matrix) and sorted by the
//     real `sort()`, which breaks equal depths by `object.id`, i.e. creation order.

import './dom_stub';
import * as THREE from 'three';
// @ts-ignore -- plain JS module of the package, no typings
import { WebGLRenderLists } from 'three/src/renderers/webgl/WebGLRenderLists.js';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as BS from '../websrc/gra/src/battle/battleScene';

const P: any = BS.BattleScene.prototype;
const W = BS.BF_COLS, H = BS.BF_ROWS;

// Terrain: LCG mix of all kinds, so arrows start and end at different heights.
function lcg(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
}
const tiles = (() => {
  const rnd = lcg(7);
  const t = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) t[i] = Math.floor(rnd() * 8);
  return t;
})();
const tm: any = {
  cols: W, rows: H, tiles,
  at: (c: number, r: number) => (c < 0 || c >= W || r < 0 || r >= H ? 0 : tiles[r * W + c]!),
  passable: (c: number, r: number) => { const t = tm.at(c, r); return t !== 3 && t !== 6 && t !== 7; },
};

function fakeUnit(id: string, side: 'atk' | 'def', q: number, r: number, extra: Record<string, unknown> = {}): any {
  const group = new THREE.Group();
  const { x, z } = BS.cellToWorld(q, r);
  group.position.set(x, BS.tileTopY(tm, q, r), z);
  return { bu: { id }, side, q, r, group, dead: false, removed: false, routed: false, groupId: null,
    formationOffset: null, playerOrder: { type: 'none' }, ...extra };
}

const roster = () => [
  fakeUnit('a0', 'atk', 30, 70, { playerOrder: { type: 'move', col: 36, row: 70 } }),
  fakeUnit('a1', 'atk', 30, 72, { playerOrder: { type: 'attack', targetId: 'd0' } }),
  fakeUnit('a2', 'atk', 30, 74, { playerOrder: { type: 'attackMove', col: 36, row: 74 } }),
  fakeUnit('a3', 'atk', 30, 76, { playerOrder: { type: 'move', col: 36, row: 76 } }),
  fakeUnit('a4', 'atk', 30, 78, { playerOrder: { type: 'attack', targetId: 'd1' } }),
  fakeUnit('a5', 'atk', 30, 80, { playerOrder: { type: 'attackMove', col: 33, row: 84 } }),
  fakeUnit('a6', 'atk', 31, 82, { playerOrder: { type: 'attack', targetId: 'd2' } }), // target dead
  fakeUnit('a7', 'atk', 33, 73, { playerOrder: { type: 'move', col: 33, row: 73 } }), // zero length
  fakeUnit('a8', 'atk', 34, 74, { playerOrder: { type: 'move', col: 20, row: 90 }, routed: true }),
  fakeUnit('a9', 'atk', 35, 75, { playerOrder: { type: 'hold' } }),
  fakeUnit('b0', 'atk', 38, 72, { playerOrder: { type: 'move', col: 39, row: 72 } }), // one tile
  fakeUnit('b1', 'atk', 30, 68),
];
const enemies = () => [
  fakeUnit('d0', 'def', 40, 72),
  fakeUnit('d1', 'def', 40, 78),
  fakeUnit('d2', 'def', 45, 82, { dead: true }),
  // An order of the other side draws no arrow.
  fakeUnit('d3', 'def', 44, 70, { playerOrder: { type: 'move', col: 30, row: 70 } }),
];
const QUEUED = ['a3', 'a4', 'a5', 'd3'];

// The camera of the draw order (position and target in world units).
const camera = new THREE.PerspectiveCamera(48, 1.6, 0.1, 4000);
camera.position.set(34, 16, 88);
camera.lookAt(34, 0, 75);
camera.updateMatrixWorld(true);
const projScreen = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);

type Preview = { sel: string[]; hover?: string; tile: [number, number]; dest?: [string, number, number][] };
function instance(): any {
  const inst: any = Object.create(P);
  inst.scene = new THREE.Scene();
  inst.terrainMap = tm;
  inst.started = true;
  inst.finished = false;
  inst._orderLinesGroup = new THREE.Group(); inst._orderLinesGroup.name = 'orderLines'; inst.scene.add(inst._orderLinesGroup);
  inst._orderPreviewGroup = new THREE.Group(); inst._orderPreviewGroup.name = 'orderPreview'; inst._orderLinesGroup.add(inst._orderPreviewGroup);
  inst._queuedOrderArrows = [];
  inst._queuedOrderUnitIds = new Set(QUEUED);
  inst._deployGhostGroup = null; inst._deployGhostOwnedGeos = []; inst._deployGhostOwnedMats = [];
  inst._initDeployGhostLayer();
  inst.atk = roster();
  inst.def = enemies();
  inst._playerControlSide = () => 'atk';
  inst.deployPhase = false;
  inst._deployDrag = null;
  return inst;
}

// Puts the pointer and the selection of `preview` on the instance.
function point(inst: any, preview: Preview): void {
  const find = (id: string) => [...inst.atk, ...inst.def].find((u: any) => u.bu.id === id);
  inst._selectedUnits = new Set(preview.sel);
  inst._isManualInputActive = () => true;
  inst._pickUnitAtScreen = () => (preview.hover ? find(preview.hover) : null);
  inst._pickGroundTile = () => ({ col: preview.tile[0], row: preview.tile[1] });
  inst.occByKey = new Map<string, any>();
  for (const u of [...inst.atk, ...inst.def]) if (!u.dead) inst.occByKey.set(`${u.q},${u.r}`, u);
  inst._moveDestinationsForSelection = () => new Map((preview.dest ?? []).map(([id, col, row]) => [id, { col, row }]));
  inst._liveGroupMemberIds = () => [];
  inst._passableForUnit = (_ru: any, col: number, row: number) => tm.passable(col, row);
}

// FNV-1a of the bytes of the Float32 positions; a value under 1e-12 counts as 0 (the sines of
// V8 and of `jsmath` differ in the last bit there), like `hash` of battle_entry.ts.
function hash(a: ArrayLike<number>): string {
  const bytes = new Uint8Array(Float32Array.from(a, (v) => (Math.abs(v) < 1e-12 ? 0 : v)).buffer);
  let h = 0x811c9dc5;
  for (const b of bytes) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return h.toString(16);
}

// One record per arrow group in traverse order (preview group first).
function arrows(inst: any): unknown[] {
  inst.scene.updateMatrixWorld(true);
  const out: unknown[] = [];
  inst._orderLinesGroup.traverse((g: any) => {
    if (!g.name.startsWith('orderArrow')) return;
    out.push({
      name: g.name,
      renderOrder: g.renderOrder,
      parts: g.children.map((m: any) => {
        const a = m.geometry.getAttribute('position');
        const mat = m.material;
        return {
          geo: m.geometry.type,
          vertices: a.count,
          indices: m.geometry.index ? m.geometry.index.count : 0,
          positions: hash(a.array),
          material: mat.type,
          color: mat.color.getHexString(),
          opacity: mat.opacity,
          transparent: mat.transparent,
          depthWrite: mat.depthWrite,
          depthTest: mat.depthTest,
          side: mat.side,
          renderOrder: m.renderOrder,
          world: Array.from(m.matrixWorld.elements),
        };
      }),
    });
  });
  return out;
}

// `[colour, opacity, x, y, z]` of every arrow mesh in the order three.js draws it.
function drawOrder(inst: any): unknown[] {
  inst.scene.updateMatrixWorld(true);
  const lists = new (WebGLRenderLists as any)();
  const list = lists.get(inst.scene, 0);
  list.init();
  const v = new THREE.Vector4();
  inst._orderLinesGroup.traverse((o: any) => {
    if (!o.isMesh) return;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    v.copy(o.geometry.boundingSphere.center);
    v.applyMatrix4(o.matrixWorld).applyMatrix4(projScreen);
    // `groupOrder` = renderOrder of the nearest THREE.Group above the mesh.
    list.push(o, o.geometry, o.material, o.parent.renderOrder, v.z, null);
  });
  list.sort();
  return list.transparent.map(({ object: o }: any) => {
    const p = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
    return [o.material.color.getHexString(), o.material.opacity, p.x, p.y, p.z];
  });
}

// Destinations equal to the targets of a0 (move), a2 (attack-move) and a3 (queued move):
// those preview arrows lie exactly on the arrows at rest.
const MOVE: Preview = { sel: ['a0', 'a2', 'a3', 'b1'], tile: [36, 72],
  dest: [['a0', 36, 70], ['a2', 36, 74], ['a3', 36, 76], ['b1', 36, 68]] };
// d0 is the target of a1; b0 marches elsewhere, b1 has no order.
const ATTACK: Preview = { sel: ['a0', 'a1', 'b0', 'b1'], hover: 'd0', tile: [40, 72] };

const previews: Record<string, Preview> = { 'move-preview': MOVE, 'attack-preview': ATTACK };

// A step is `rest` (`_refreshQueuedOrderVisuals`) or the name of a preview (`_updateOrderPreview`).
const cases: unknown[] = [];
for (const [id, steps] of [
  ['rest', ['rest']],
  ['move-preview', ['rest', 'move-preview']],
  ['attack-preview', ['rest', 'attack-preview']],
  // A unit finishes a move while the pointer rests: the arrows at rest are made again, after
  // the preview.
  ['rest-after-move-preview', ['rest', 'move-preview', 'rest']],
  ['rest-after-attack-preview', ['rest', 'attack-preview', 'rest']],
  // The pointer moves on: the second preview takes the place of the first.
  ['preview-moved', ['rest', 'move-preview', 'attack-preview']],
] as [string, string[]][]) {
  const inst = instance();
  for (const s of steps) {
    if (s === 'rest') { inst._refreshQueuedOrderVisuals(); continue; }
    point(inst, previews[s]!);
    inst._updateOrderPreview(0, 0);
  }
  cases.push({ id, steps, arrows: arrows(inst), drawOrder: drawOrder(inst) });
}

const unit = (u: any) => ({ id: u.bu.id, side: u.side, col: u.q, row: u.r, dead: u.dead, routed: u.routed,
  order: u.playerOrder });
const out = {
  tilesHex: Buffer.from(tiles).toString('hex'),
  roster: roster().map(unit),
  enemies: enemies().map(unit),
  queued: QUEUED,
  viewProj: Array.from(projScreen.elements),
  previews,
  cases,
};
const dir = process.argv[2] ?? '.';
fs.writeFileSync(path.join(dir, 'orders.json'), `${JSON.stringify(out)}\n`);
console.log(`battle order arrows: ${cases.length} cases, ${cases.reduce((n: number, c: any) => n + c.drawOrder.length, 0)} drawn meshes`);

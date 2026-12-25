import * as THREE from 'three';

// Draw order (R-CLAUDE-R3D-D1-RZEKI-SORT-HIGH-20261223): the order in which
// three.js really drew the frame, read from its sorted render lists
// (`renderer.renderLists`), against `drawOrder` of scene.json (the order of the
// Rust renderer): river meshes (opaque list) and all transparent objects. An
// object is identified by renderOrder + world sort point. The order is compared
// for every pair whose screen boxes overlap; a wrong pair is an error.
// A web object without a Rust counterpart (`webOnly`) is an error too: its pairs
// cannot be compared, and the ROIs do not see it when the object is drawn but its
// sort point or renderOrder is wrong. Only the negative tests that change the
// Rust objects on purpose are exempt (`webOnlyAllowed` of scene.json, the name of
// the variable), so that they fail by their ROIs. `rustOnly` is only counted: the
// web list is frustum culled.
const SORT_POINT_TOL = 1e-3;
export function checkDrawOrder(res: any, want: [number, number, number, number, string][], webOnlyAllowed?: string): object {
  const cam = res.camera as THREE.PerspectiveCamera;
  const list = res.renderer.renderLists.get(res.scene, 0);
  const webRiver = (o: any) => o.isMesh && [50, 55, 58].includes(o.renderOrder) && o.material.fog === false;
  const items: { ro: number; z: number; at: THREE.Vector3; box: number[]; river: boolean }[] = [];
  for (const [entries, transparent] of [[list.opaque, false], [list.transparent, true]] as [any[], boolean][]) {
    for (const { object: o, z } of entries) {
      if (!transparent && !webRiver(o)) continue;
      const g = o.geometry as THREE.BufferGeometry;
      if (!g.boundingBox) g.computeBoundingBox();
      if (!g.boundingSphere) g.computeBoundingSphere();
      const n = o.isInstancedMesh ? o.count : 1;
      for (let k = 0; k < n; k++) {
        const m = new THREE.Matrix4();
        if (o.isInstancedMesh) o.getMatrixAt(k, m);
        m.premultiply(o.matrixWorld);
        const at = o.isSprite ? new THREE.Vector3().setFromMatrixPosition(m) : g.boundingSphere!.center.clone().applyMatrix4(m);
        const pts: THREE.Vector3[] = [];
        if (o.isSprite) {
          const mv = at.clone().applyMatrix4(cam.matrixWorldInverse);
          const e = m.elements;
          const sx = Math.hypot(e[0], e[1], e[2]) / 2, sy = Math.hypot(e[4], e[5], e[6]) / 2;
          for (const i of [-1, 1]) for (const j of [-1, 1]) {
            pts.push(new THREE.Vector3(mv.x + i * sx, mv.y + j * sy, mv.z).applyMatrix4(cam.projectionMatrix));
          }
        } else {
          const { min, max } = g.boundingBox!;
          for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
            pts.push(new THREE.Vector3(x, y, z).applyMatrix4(m).project(cam));
          }
        }
        const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
        items.push({ ro: o.renderOrder, z, at, river: !transparent,
          box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
      }
    }
  }
  const used = new Set<number>();
  let ambiguous = 0;
  const pos = items.map((it) => {
    const hits = want.map((_, k) => k).filter((k) => !used.has(k) && want[k][0] === it.ro &&
      Math.hypot(want[k][1] - it.at.x, want[k][2] - it.at.y, want[k][3] - it.at.z) <= SORT_POINT_TOL);
    if (hits.length === 0) return -1;
    if (hits.length > 1) ambiguous++;
    used.add(hits[0]);
    return hits[0];
  });
  const bad: string[] = [];
  let overlaps = 0, riverOverlaps = 0;
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i].box, b = items[j].box;
      if (pos[i] < 0 || pos[j] < 0 || a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1]) continue;
      overlaps++;
      if (items[i].river !== items[j].river) riverOverlaps++;
      if (pos[i] > pos[j]) bad.push(`${want[pos[i]][4]} (z ${items[i].z}) before ${want[pos[j]][4]} (z ${items[j].z})`);
    }
  }
  const missing = items.filter((_, i) => pos[i] < 0)
    .map((it) => `${it.river ? 'river' : 'transparent'} renderOrder ${it.ro} at ${it.at.toArray().map((v) => v.toFixed(4))}`);
  const info = { web: items.length, rust: want.length, webOnly: missing.length, webOnlyAllowed,
    rustOnly: want.length - used.size, ambiguous, overlaps, riverOverlaps, wrong: bad.length };
  const errors: string[] = [];
  if (bad.length) errors.push(`web draws ${bad.slice(0, 5).join('; ')}`);
  if (missing.length && !webOnlyAllowed) errors.push(`no Rust object for ${missing.slice(0, 5).join('; ')}`);
  if (errors.length) throw new Error(`web_compare draw order ${JSON.stringify(info)}: ${errors.join(' | ')}`);
  return info;
}

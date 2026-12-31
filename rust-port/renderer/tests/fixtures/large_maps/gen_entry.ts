// R-CLAUDE-R3D-D1-MAPA-DUZA-UPROSZCZENIA-20261230: runs the web `buildScene`
// of the pin on one map and returns the objects that the hex-count thresholds
// switch (read by gen.mjs, compared by tests/large_map_simplify.rs). Bundled
// next to the pin sources (`gra/src`), which are not touched.
import * as THREE from 'three';
import { buildScene } from './render/scene';
import { HEX_R } from './render/hexutil';

// FNV-1a 32 over little-endian words (`digest` of tests/large_map_simplify.rs).
function digest(words: Uint32Array): number {
  let h = 0x811c9dc5;
  for (const w of words) {
    for (let k = 0; k < 4; k++) h = Math.imul(h ^ ((w >>> (8 * k)) & 0xff), 0x01000193) >>> 0;
  }
  return h;
}
const floats = (a: Float32Array): number => digest(new Uint32Array(a.buffer, a.byteOffset, a.length));

function objects(scene: THREE.Scene): unknown {
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-4;
  const layers = new Map<string, unknown>();
  let clouds = 0;
  const rivers: unknown[] = [];
  scene.traverse((o: any) => {
    if (!o.isMesh) return;
    const g = o.geometry as THREE.BufferGeometry & { parameters?: any };
    const p = g.parameters ?? {};
    if (o.isInstancedMesh) {
      // getCoastSharedGeometries (mapRenderStyle.ts:1490-1517), R = HEX_R.
      const layer = g.type === 'CylinderGeometry' && near(p.radiusTop, HEX_R * 0.91) ? 'waterPool'
        : g.type === 'CylinderGeometry' && near(p.radiusTop, HEX_R * 0.86) ? 'waterLagoon'
          : g.type === 'BoxGeometry' && near(p.width, HEX_R * 1.04) ? 'waterEdge'
            : g.type === 'BoxGeometry' && near(p.width, HEX_R * 0.78) ? 'waterTongue'
              : g.type === 'BoxGeometry' && near(p.width, HEX_R * 1.02) ? 'landSand' : null;
      if (!layer) return;
      if (layers.has(layer)) throw new Error(`two ${layer} meshes`);
      const pos = g.getAttribute('position').array as Float32Array;
      let lo = Infinity, hi = -Infinity;
      for (let i = 1; i < pos.length; i += 3) { lo = Math.min(lo, pos[i]!); hi = Math.max(hi, pos[i]!); }
      layers.set(layer, {
        coast: layer, instances: o.count, height: hi - lo,
        matrices: floats((o.instanceMatrix.array as Float32Array).subarray(0, o.count * 16)),
      });
    } else if (g.type === 'IcosahedronGeometry' && (o.material as any).opacity === 0.9) {
      clouds++; // addRobloxSkyDecor (robloxCity.ts:270-293)
    } else if ([50, 55, 58].includes(o.renderOrder)) {
      // River ribbons and mouths (scene.ts:2895-2992), in scene order.
      const index = g.index!.array;
      rivers.push({
        renderOrder: o.renderOrder, triangles: g.index!.count / 3,
        positions: floats(g.getAttribute('position').array as Float32Array),
        indices: digest(Uint32Array.from(index as ArrayLike<number>)),
      });
    }
  });
  // Coast layers in the flush order of scene.ts:2771-2775.
  const coast = ['waterPool', 'waterEdge', 'waterLagoon', 'waterTongue', 'landSand']
    .filter((n) => layers.has(n)).map((n) => layers.get(n));
  return { coast, clouds, rivers };
}

(async () => {
  const w = window as any;
  const map = w.__MAP;
  const canvas = document.getElementById('c') as HTMLCanvasElement;
  const res = await buildScene(map, canvas, { mapDetailQuality: w.__DETAIL });
  w.__OUT = {
    hexes: Object.keys(map.hexes).length,
    detail: w.__DETAIL,
    ...(objects(res.scene) as object),
  };
  w.__DONE = true;
})().catch((e) => { (window as any).__ERR = String(e && e.stack || e); });

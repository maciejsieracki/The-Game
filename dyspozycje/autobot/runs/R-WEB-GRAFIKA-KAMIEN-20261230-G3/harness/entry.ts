// Harness G3: prawdziwe buildery z gry (buildUnitModel + pule + scalanie jak UnitRenderer._registerToken)
import * as THREE from 'three';
import { SmallPartLod } from 'GAME/render/smallPartLod';
import { buildUnitModel } from 'GAME/render/units';
import { categoryOf } from 'GAME/units/setup';
import { mergeUnitStaticParts } from 'GAME/render/unitStaticMerge';
import { MaterialContentPool } from 'GAME/render/materialContentPool';
import { GeometryContentPool } from 'GAME/render/geometryContentPool';
import * as LUC from 'GAME/render/kamien-lucznicy-opus5';
import * as RW from 'GAME/render/braz-rydwan-woly-opus5';
import unitsJson from 'UNITSJSON';

const list: any[] = Array.isArray(unitsJson) ? (unitsJson as any) : Object.values(unitsJson as any)[0] as any;
const HEX_R = 1;
function def(name: string) { return list.find((u) => u['Jednostka'] === name)!; }
function cat(name: string) {
  const u = def(name);
  return categoryOf(name, u['Rola (linia)'] ?? '', u['Super-jednostka'] === 'TAK', u['Typ']);
}

function stats(o: THREE.Object3D) {
  let meshes = 0, tris = 0, verts = 0;
  o.traverse((c: any) => {
    if (!c.isMesh) return;
    meshes++;
    const g = c.geometry as THREE.BufferGeometry;
    const n = g.index ? g.index.count : g.attributes.position.count;
    tris += n / 3; verts += g.attributes.position.count;
  });
  return { meshes, tris: Math.round(tris), verts };
}
function bbox(o: THREE.Object3D) {
  o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(o, true);
  return { min: b.min.toArray().map((v) => +v.toFixed(3)), max: b.max.toArray().map((v) => +v.toFixed(3)) };
}

const matPool = new MaterialContentPool();
const geoPool = new GeometryContentPool();
function makeToken(name: string, color: number, merge = true) {
  const group = buildUnitModel(cat(name), color, name);
  const mats = (group.userData['mats'] as THREE.Material[]) ?? [];
  matPool.poolOwned(group, mats);
  const geos = (group.userData['perTokenGeos'] as THREE.BufferGeometry[]) ?? [];
  group.userData['perTokenGeos'] = geos;
  if (merge) mergeUnitStaticParts(group, geos);
  geoPool.poolOwned(group, geos);
  return group;
}

function lights(scene: THREE.Scene, shadows: boolean) {
  // parytet scene.ts, styl 'roblox'
  scene.add(new THREE.HemisphereLight(0xffffff, 0x88cc88, 1.05));
  const sun = new THREE.DirectionalLight(0xfffef0, 1.25);
  sun.position.set(0.6, 1.0, 0.4).multiplyScalar(4);
  sun.castShadow = shadows;
  if (shadows) {
    sun.shadow.mapSize.set(2048, 2048);
    const c = sun.shadow.camera as THREE.OrthographicCamera;
    c.left = -1.5; c.right = 1.5; c.top = 1.5; c.bottom = -1.5; c.near = 0.1; c.far = 20;
    sun.shadow.bias = -0.0005;
  }
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbcd4ff, 0.35);
  fill.position.set(-50, 60, -30);
  scene.add(fill);
  scene.add(new THREE.AmbientLight(0xffffff, 0.3));
}

let R: THREE.WebGLRenderer | null = null;
function renderer(w: number, h: number) {
  if (!R) {
    R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    document.body.appendChild(R.domElement);
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  R.setSize(w, h, false);
  return R;
}

/** view: 'front' | 'back' | 'side' | 'game' */
(window as any).shot = (name: string, view: string, color: number, size = 640, targetH = 0.4, span = 0.98) => {
  const r = renderer(size, size);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fb8c8);
  lights(scene, true);
  const tile = new THREE.Mesh(new THREE.CylinderGeometry(0.6 * HEX_R, 0.6 * HEX_R, 0.04, 6), new THREE.MeshStandardMaterial({ color: 0x6b8b4a, roughness: 0.95 }));
  tile.position.y = -0.021; tile.receiveShadow = true; scene.add(tile);
  const t = makeToken(name, color);
  t.traverse((c: any) => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = false; } });
  scene.add(t);
  const bb = new THREE.Box3().setFromObject(t, true);
  const cz = (bb.min.z + bb.max.z) / 2;
  const yaw = { front: 28, back: 152, side: 90, game: 0, gameback: 180, left: -62, rear: 180, rear2: 215, right: -100 }[view]! * Math.PI / 180;
  const el = (view.startsWith('game') ? 52 : 18) * Math.PI / 180;
  const fov = view.startsWith('game') ? 50 : 24;
  const cam = new THREE.PerspectiveCamera(fov, 1, 0.05, 100);
  const tgt = new THREE.Vector3(0, targetH, cz * 0.8);
  const dist = (span / 2) / Math.tan(fov * Math.PI / 360);
  cam.position.set(tgt.x + dist * Math.cos(el) * Math.sin(yaw), tgt.y + dist * Math.sin(el), tgt.z + dist * Math.cos(el) * Math.cos(yaw));
  cam.lookAt(tgt);
  r.render(scene, cam);
  return r.domElement.toDataURL('image/png');
};

/** zrzut "jak w grze": grupa zetonow na siatce heksow, kamera 52 st. */
(window as any).board = (names: string[], colors: number[], w: number, h: number, dist: number, yawDeg = 0) => {
  const r = renderer(w, h);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fb8c8);
  lights(scene, true);
  const tileM = new THREE.MeshStandardMaterial({ color: 0x6fa044, roughness: 0.95 });
  const n = names.length;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 1.25;
    const tile = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.04, 6), tileM);
    tile.position.set(x, -0.021, 0); tile.receiveShadow = true; scene.add(tile);
    const t = makeToken(names[i]!, colors[i]!);
    t.position.set(x, 0, 0); t.rotation.y = yawDeg * Math.PI / 180;
    t.traverse((c: any) => { if (c.isMesh) c.castShadow = true; });
    scene.add(t);
  }
  const cam = new THREE.PerspectiveCamera(50, w / h, 0.05, 100);
  const el = 52 * Math.PI / 180;
  const tgt = new THREE.Vector3(0, 0.25, 0);
  cam.position.set(0, tgt.y + dist * Math.sin(el), dist * Math.cos(el));
  cam.lookAt(tgt);
  r.render(scene, cam);
  return r.domElement.toDataURL('image/png');
};

(window as any).measure = (name: string) => {
  const raw = makeToken(name, 0x1e88e5, false);
  const merged = makeToken(name, 0x1e88e5, true);
  // czas budowy zetonu (bez cache geometrii: pierwszy raz osobno)
  const t0 = performance.now();
  const K = 30;
  for (let i = 0; i < K; i++) makeToken(name, 0x1e88e5, true);
  const buildMs = (performance.now() - t0) / K;
  return { cat: cat(name), raw: stats(raw), merged: stats(merged), bbox: bbox(raw), buildMs: +buildMs.toFixed(2) };
};

/** Koszt klatki: COUNT zetonow tej jednostki, kamera 52 st., mediana z FR klatek (z gl.finish przez readPixels). */
(window as any).frame = (name: string, count: number, frames: number, shadows = false) => {
  const r = renderer(1280, 720);
  const scene = new THREE.Scene();
  lights(scene, false);
  const cols = 8;
  for (let i = 0; i < count; i++) {
    const t = makeToken(name, 0x1e88e5, true);
    t.position.set((i % cols - (cols - 1) / 2) * 1.0, 0, (Math.floor(i / cols) - 2) * 1.0);
    scene.add(t);
  }
  const cam = new THREE.PerspectiveCamera(50, 1280 / 720, 0.5, 100);
  const el = 52 * Math.PI / 180, dist = 9;
  cam.position.set(0, dist * Math.sin(el), dist * Math.cos(el));
  cam.lookAt(0, 0, 0);
  const gl = r.getContext();
  const px = new Uint8Array(4);
  const times: number[] = [];
  r.render(scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  for (let f = 0; f < frames; f++) {
    cam.position.x = Math.sin(f * 0.1) * 0.05; cam.lookAt(0, 0, 0);
    const a = performance.now();
    r.render(scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    times.push(performance.now() - a);
  }
  times.sort((a, b) => a - b);
  return { ms: +times[Math.floor(times.length / 2)]!.toFixed(2), calls: r.info.render.calls, tris: r.info.render.triangles };
};

(window as any).confirm = () => {
  const out: any = {};
  const pairs: [string, (c: number) => THREE.Group][] = [
    ['Łucznik egipski', LUC.buildEgyptianArcherOpus5],
    ['Łucznik sumeryjski', LUC.buildSumerianArcherOpus5],
    ['Rydwan (woły)', RW.buildRydwanWolyBrazOpus5],
  ];
  for (const [n, fn] of pairs) {
    const viaGame = buildUnitModel(cat(n), 0x1e88e5, n);
    const direct = fn(0x1e88e5);
    out[n] = { cat: cat(n), viaGame: stats(viaGame), direct: stats(direct), sameBbox: JSON.stringify(bbox(viaGame)) === JSON.stringify(bbox(direct)) };
  }
  return out;
};
(window as any).hist = (name: string) => {
  const t = makeToken(name, 0x1e88e5, false);
  const h: Record<string, number> = {};
  t.traverse((c: any) => { if (c.isMesh) { const n = (c.geometry.index.count) / 3; h[n] = (h[n] || 0) + 1; } });
  return Object.entries(h).map(([k, v]) => [Number(k), v, Number(k) * v]).sort((a, b) => b[2]! - a[2]!);
};
(window as any).sect = (name: string) => {
  const t = makeToken(name, 0x1e88e5, false);
  const body = t.children[0]!;
  const out: [string, number][] = [];
  let flat = 0;
  for (const ch of body.children as any[]) {
    let n = 0;
    ch.traverse((c: any) => { if (c.isMesh) n += c.geometry.index.count / 3; });
    if (ch.isMesh) flat += n; else out.push([ch.position.toArray().map((v: number) => v.toFixed(2)).join(','), n]);
  }
  out.push(['flat', flat]);
  return out;
};

/** Widok z oddali z LOD drobnych czesci jak w grze (minPx 3). */
(window as any).lod = (name: string, camDist: number, w: number, h: number) => {
  const r = renderer(w, h);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x9fb8c8);
  lights(scene, false);
  const tile = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.04, 6), new THREE.MeshStandardMaterial({ color: 0x6fa044, roughness: 0.95 }));
  tile.position.y = -0.021; scene.add(tile);
  const t = makeToken(name, 0x1e88e5);
  scene.add(t);
  const lod = new SmallPartLod();
  lod.apply([t], scene, 1, camDist, 50, h, 3);
  const cam = new THREE.PerspectiveCamera(50, w / h, 0.05, 200);
  const el = 52 * Math.PI / 180;
  cam.position.set(0, 0.25 + camDist * Math.sin(el), camDist * Math.cos(el));
  cam.lookAt(0, 0.25, 0);
  r.render(scene, cam);
  return { png: r.domElement.toDataURL('image/png'), hidden: lod.hiddenPartCount, tris: r.info.render.triangles };
};

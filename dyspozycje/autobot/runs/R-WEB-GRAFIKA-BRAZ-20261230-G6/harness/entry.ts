import * as THREE from 'three';
import { buildUnitModel } from 'GRA/render/units';
import { buildUnitModel as buildBefore } from 'PRZED/render/units';
import { categoryOf } from 'GRA/units/setup';
import { MaterialContentPool } from 'GRA/render/materialContentPool';
import { mergeUnitStaticParts } from 'GRA/render/unitStaticMerge';
import { GeometryContentPool } from 'GRA/render/geometryContentPool';
import * as KB from 'GRA/render/kamien-bazowe-opus5';
import { HEX_R } from 'GRA/render/hexutil';
import units from 'GRA/../data/units.json';

const UNITS = ['Włócznik sumeryjski', 'Gwardia Królewska Sumeru', 'Łucznik akadyjski', 'Łucznik asyryjski', 'Gwardia Ishtar', 'Wojownik babiloński'] as const;
const OWNER = 0xd23b2e;
function catOf(name: string): string {
  const u = (units as Array<Record<string, unknown>>).find((x) => String(x['Jednostka']) === name)!;
  return categoryOf(name, String(u['Rola (linia)'] ?? ''), u['Super-jednostka'] === 'TAK', u['Typ'] as string);
}
const builders: Record<string, Record<string, (c: number) => THREE.Group>> = {
  przed: Object.fromEntries(UNITS.map((n) => [n, (c: number) => buildBefore(catOf(n), c, n)])),
  po: Object.fromEntries(UNITS.map((n) => [n, (c: number) => buildUnitModel(catOf(n), c, n)])),
  kamien: { Wojownik: KB.buildWojownikOpus5, Oszczepnik: KB.buildOszczepnikOpus5, Łucznik: KB.buildLucznikOpus5 },
};

function lights(scene: THREE.Scene): void {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x88cc88, 1.05));
  const sun = new THREE.DirectionalLight(0xfffef0, 1.25); sun.position.set(60, 100, 40); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbcd4ff, 0.35); fill.position.set(-50, 60, -30); scene.add(fill);
  scene.add(new THREE.AmbientLight(0xffffff, 0.3));
}
function ground(): THREE.Mesh {
  const g = new THREE.CylinderGeometry(HEX_R * 0.98, HEX_R * 0.98, 0.08, 6);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x6fbf4a, roughness: 0.9 }));
  m.position.y = -0.041;
  return m;
}
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);

interface View { label: string; yaw: number; elev: number; dist: number; fov: number; ty: number }
const VIEWS: View[] = [
  { label: 'przod', yaw: 0, elev: 8, dist: 2.55, fov: 24, ty: 0.4 },
  { label: '3/4', yaw: 38, elev: 14, dist: 2.55, fov: 24, ty: 0.4 },
  { label: 'tyl', yaw: 180, elev: 10, dist: 2.55, fov: 24, ty: 0.4 },
  { label: 'tyl 3/4', yaw: 218, elev: 16, dist: 2.55, fov: 24, ty: 0.4 },
  { label: 'bok lewy', yaw: 90, elev: 8, dist: 2.55, fov: 24, ty: 0.4 },
  { label: 'bok prawy', yaw: -90, elev: 8, dist: 2.55, fov: 24, ty: 0.4 },
  { label: 'gra blisko (52°, d=5)', yaw: 0, elev: 52, dist: 5, fov: 50, ty: 0.25 },
  { label: 'gra (52°, d=10)', yaw: 0, elev: 52, dist: 10, fov: 50, ty: 0.25 },
];

function renderView(token: THREE.Group, v: View, w: number, h: number): void {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  lights(scene);
  scene.add(ground());
  scene.add(token);
  const cam = new THREE.PerspectiveCamera(v.fov, w / h, 0.05, 200);
  const e = (v.elev * Math.PI) / 180, y = (v.yaw * Math.PI) / 180;
  cam.position.set(Math.sin(y) * Math.cos(e) * v.dist, v.ty + Math.sin(e) * v.dist, Math.cos(y) * Math.cos(e) * v.dist);
  cam.lookAt(0, v.ty, 0);
  const game = v.label.startsWith('gra');
  renderer.setSize(game ? 1200 : w, game ? 900 : h);
  if (game) cam.aspect = 1200 / 900;
  cam.updateProjectionMatrix();
  renderer.render(scene, cam);
  scene.remove(token);
}

function sheet(name: string, views: View[] = VIEWS, cw = 330, ch = 420, which = ['przed', 'po'], owner = OWNER): string {
  const c = document.createElement('canvas');
  c.width = cw * views.length; c.height = ch * which.length;
  const x = c.getContext('2d')!;
  which.forEach((ver, row) => {
    const token = builders[ver]![name]!(owner);
    views.forEach((v, col) => {
      renderView(token, v, cw, ch);
      const src = renderer.domElement;
      if (v.label.startsWith('gra')) {
        x.imageSmoothingEnabled = false;
        x.drawImage(src, 600 - cw / 4, 450 - ch / 4, cw / 2, ch / 2, col * cw, row * ch, cw, ch);
        x.imageSmoothingEnabled = true;
      } else x.drawImage(src, col * cw, row * ch);
      x.fillStyle = '#000a'; x.fillRect(col * cw, row * ch, cw, 22);
      x.fillStyle = '#fff'; x.font = 'bold 14px sans-serif';
      x.fillText(`${ver === 'po' ? 'PO' : ver === 'przed' ? 'PRZED' : 'KAMIEN'} · ${name} · ${v.label}`, col * cw + 6, row * ch + 16);
      x.strokeStyle = '#333'; x.strokeRect(col * cw, row * ch, cw, ch);
    });
  });
  return c.toDataURL('image/png');
}

/** Jeden widok dowolnej wersji/jednostki w dowolnym kadrze (zbliżenia do kontroli). */
function one(ver: string, name: string, yaw: number, elev: number, dist: number, ty: number, w = 700, h = 800, owner = OWNER): string {
  const token = builders[ver]![name]!(owner);
  renderView(token, { label: 'z', yaw, elev, dist, fov: 24, ty }, w, h);
  return renderer.domElement.toDataURL('image/png');
}

/** Rzad porownawczy: jednostki brazu obok jednostek kamienia w tej samej skali (kamera gry 52°). */
function lineup(yaw: number, elev: number, list: [string, string][], cw = 360, ch = 420): string {
  const c = document.createElement('canvas'); c.width = cw * list.length; c.height = ch; const x = c.getContext('2d')!;
  list.forEach(([ver, n], i) => {
    const t = builders[ver]![n]!(OWNER);
    renderView(t, { label: 'l', yaw, elev, dist: 2.4, fov: 24, ty: 0.36 }, cw, ch);
    x.drawImage(renderer.domElement, i * cw, 0);
    x.fillStyle = '#000a'; x.fillRect(i * cw, 0, cw, 22); x.fillStyle = '#fff'; x.font = 'bold 14px sans-serif';
    x.fillText(`${ver} · ${n}`, i * cw + 6, 16);
  });
  return c.toDataURL('image/png');
}

function tri(g: THREE.BufferGeometry): number { return (g.index ? g.index.count : g.attributes['position']!.count) / 3; }

function register(tok: THREE.Group): void {
  const mats = (tok.userData['mats'] ?? []) as THREE.Material[];
  const geos = (tok.userData['perTokenGeos'] ?? []) as THREE.BufferGeometry[];
  new MaterialContentPool().poolOwned(tok, mats);
  mergeUnitStaticParts(tok, geos);
  new GeometryContentPool().poolOwned(tok, geos);
}

function stats(ver: string, name: string): Record<string, unknown> {
  const t0 = performance.now();
  const first = builders[ver]![name]!(OWNER);
  const t1 = performance.now();
  for (let i = 0; i < 20; i++) builders[ver]![name]!(OWNER);
  const t2 = performance.now();
  let meshes = 0, tris = 0, far = 0;
  first.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { meshes++; const dr = m.geometry.drawRange; tris += dr.count === Infinity ? tri(m.geometry) : dr.count / 3; if (dr.start) far += dr.start / 3; } });
  const b = new THREE.Box3().setFromObject(first);
  const tok = builders[ver]![name]!(OWNER);
  register(tok);
  let merged = 0; tok.traverse((o) => { if ((o as THREE.Mesh).isMesh) merged++; });
  renderView(tok, VIEWS[6]!, 330, 420);
  const callsNear = renderer.info.render.calls - 1, trisNear = renderer.info.render.triangles - 24;
  renderView(tok, VIEWS[7]!, 330, 420);
  const callsFar = renderer.info.render.calls - 1, trisFar = renderer.info.render.triangles - 24;
  return { ver, name, meshes, mergedMeshes: merged, tris, trisDrawnNear: trisNear, trisDrawnFar: trisFar, farBufferTris: far, callsNear, callsFar, firstBuildMs: +(t1 - t0).toFixed(1), next20Ms: +((t2 - t1) / 20).toFixed(2), minY: +b.min.y.toFixed(3), maxY: +b.max.y.toFixed(3), w: +(b.max.x - b.min.x).toFixed(3), d: +(b.max.z - b.min.z).toFixed(3) };
}

/** 201 żetonów (67 × 3 typy), kamera gry — draw calls, trójkąty, czas klatki. */
function crowd(ver: string, dist: number): Record<string, unknown> {
  const names = Object.keys(builders[ver]!);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x87ceeb); lights(scene);
  const mp = new MaterialContentPool(), gp = new GeometryContentPool();
  let i = 0;
  for (let r = 0; r < 10; r++) for (let c = 0; c < 20; c++, i++) {
    const tok = builders[ver]![names[i % names.length]!]!(OWNER);
    const mats = (tok.userData['mats'] ?? []) as THREE.Material[];
    const geos = (tok.userData['perTokenGeos'] ?? []) as THREE.BufferGeometry[];
    mp.poolOwned(tok, mats); mergeUnitStaticParts(tok, geos); gp.poolOwned(tok, geos);
    tok.position.set((c - 9.5) * 0.75, 0, (r - 4.5) * 0.9); scene.add(tok);
  }
  const cam = new THREE.PerspectiveCamera(50, 1200 / 900, 0.05, 400);
  const e = (52 * Math.PI) / 180; cam.position.set(0, Math.sin(e) * dist, Math.cos(e) * dist); cam.lookAt(0, 0, 0);
  renderer.setSize(1200, 900);
  for (let k = 0; k < 3; k++) renderer.render(scene, cam);
  const gl = renderer.getContext(); const px = new Uint8Array(4);
  const times: number[] = [];
  for (let k = 0; k < 15; k++) { const a = performance.now(); renderer.render(scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); times.push(performance.now() - a); }
  times.sort((a, b) => a - b);
  return { ver, dist, tokens: i, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, medianMs: +times[7]!.toFixed(1) };
}

/** Mapowanie units.json: które jednostki zmieniły model (sygnatura meshy/wierzchołków przed ≠ po). */
function mapping(): unknown[] {
  const out: unknown[] = [];
  const sig = (g: THREE.Group): string => { let n = 0, t = 0; const h: number[] = []; g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { n++; const p = m.geometry.attributes['position']!; t += p.count; const a = p.array as Float32Array; let s = 0; for (let i = 0; i < a.length; i += 97) s += a[i]!; h.push(+s.toFixed(3)); } }); return `${n}:${t}:${h.join(',')}`; };
  for (const u of units as Array<Record<string, unknown>>) {
    const name = String(u['Jednostka']);
    const cat = categoryOf(name, String(u['Rola (linia)'] ?? ''), u['Super-jednostka'] === 'TAK', u['Typ'] as string);
    const a = sig(buildBefore(cat, OWNER, name)), b = sig(buildUnitModel(cat, OWNER, name));
    out.push({ name, cat, epoka: u['Epoka'], zmieniony: a !== b });
  }
  return out;
}

function mem(): unknown[] { return UNITS.map((n) => { const t = builders['po']![n]!(OWNER); let b = 0, v = 0; t.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry; v += g.attributes['position']!.count; for (const a of Object.values(g.attributes)) b += (a as THREE.BufferAttribute).array.byteLength; b += g.index?.array.byteLength ?? 0; }); return { n, verts: v, MB: +(b / 1048576).toFixed(2) }; }); }

function colors(): string {
  const cols = [0xd23b2e, 0x2f6fe0, 0xf2c230, 0x2fa84f]; const cw = 300, ch = 360;
  const c = document.createElement('canvas'); c.width = cw * UNITS.length; c.height = ch * cols.length; const x = c.getContext('2d')!;
  cols.forEach((col, row) => UNITS.forEach((n, i) => { const t = builders['po']![n]!(col); renderView(t, { label: 'k', yaw: 20, elev: 30, dist: 2.4, fov: 24, ty: 0.34 }, cw, ch); x.drawImage(renderer.domElement, i * cw, row * ch); }));
  return c.toDataURL('image/png');
}

(window as unknown as Record<string, unknown>)['H'] = { sheet, one, lineup, stats, crowd, mapping, mem, colors, VIEWS, UNITS };

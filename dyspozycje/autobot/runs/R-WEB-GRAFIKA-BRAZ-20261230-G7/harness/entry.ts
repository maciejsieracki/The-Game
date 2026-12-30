// Harness zrzutów i pomiarów R-WEB-GRAFIKA-BRAZ-20261230-G7. „przed” = gra/src z commita bazowego (git archive),
// „po” = bieżące gra/src. Obie wersje budują żetony przez buildUnitModel(categoryOf(...)) — prawdziwy routing gry.
import * as THREE from 'three';
import { buildUnitModel as buildNew } from 'GRA/render/units';
import { buildUnitModel as buildOld } from 'PRZED/render/units';
import { categoryOf } from 'GRA/units/setup';
import { MaterialContentPool } from 'GRA/render/materialContentPool';
import { mergeUnitStaticParts } from 'GRA/render/unitStaticMerge';
import { GeometryContentPool } from 'GRA/render/geometryContentPool';
import * as KB from 'GRA/render/kamien-bazowe-opus5';
import { HEX_R } from 'GRA/render/hexutil';
import units from 'GRA/../data/units.json';

type Row = Record<string, unknown>;
const ROWS = units as unknown as Row[];
const PL = ['Piechota hetycka', 'Wojownik fenicki', 'Piechota induska', 'Strażnik bram Harappy', 'Halabardnik Shang', 'Hu Ben Wei (Gwardia Tygrysa)'];
const SHORT = ['hetyta', 'fenicjanin', 'indus', 'straznik-harappy', 'halabardnik-shang', 'hu-ben-wei'];
const OWNER = 0xd23b2e;

function viaGame(fn: typeof buildNew, name: string, color: number): THREE.Group {
  const u = ROWS.find((r) => r['Jednostka'] === name || r['Nazwa EN'] === name)!;
  const cat = categoryOf(String(u['Jednostka']), String(u['Rola (linia)'] ?? ''), u['Super-jednostka'] === 'TAK', u['Typ'] as string);
  return fn(cat, color, name);
}
const BUILD: Record<string, (name: string, color: number) => THREE.Group> = {
  przed: (n, c) => viaGame(buildOld, n, c),
  po: (n, c) => viaGame(buildNew, n, c),
  kamien: (n, c) => ({ Wojownik: KB.buildWojownikOpus5, Oszczepnik: KB.buildOszczepnikOpus5, Lucznik: KB.buildLucznikOpus5 } as Record<string, (c: number) => THREE.Group>)[n]!(c),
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
  { label: 'przod', yaw: 0, elev: 8, dist: 2.5, fov: 24, ty: 0.40 },
  { label: '3/4', yaw: 38, elev: 14, dist: 2.5, fov: 24, ty: 0.40 },
  { label: '-3/4', yaw: -38, elev: 14, dist: 2.5, fov: 24, ty: 0.40 },
  { label: 'tyl', yaw: 180, elev: 10, dist: 2.5, fov: 24, ty: 0.40 },
  { label: 'bok lewy', yaw: 90, elev: 8, dist: 2.5, fov: 24, ty: 0.40 },
  { label: 'bok prawy', yaw: -90, elev: 8, dist: 2.5, fov: 24, ty: 0.40 },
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

function paste(x: CanvasRenderingContext2D, v: View, dx: number, dy: number, cw: number, ch: number): void {
  const src = renderer.domElement;
  if (v.label.startsWith('gra')) {
    x.imageSmoothingEnabled = false;
    x.drawImage(src, 600 - cw / 4, 450 - ch / 4, cw / 2, ch / 2, dx, dy, cw, ch);
    x.imageSmoothingEnabled = true;
  } else x.drawImage(src, dx, dy);
}
function caption(x: CanvasRenderingContext2D, text: string, dx: number, dy: number, cw: number): void {
  x.fillStyle = '#000a'; x.fillRect(dx, dy, cw, 22);
  x.fillStyle = '#fff'; x.font = 'bold 14px sans-serif';
  x.fillText(text, dx + 6, dy + 16);
}

function sheet(name: string, views: View[] = VIEWS, cw = 330, ch = 430, which = ['przed', 'po'], owner = OWNER): string {
  const c = document.createElement('canvas');
  c.width = cw * views.length; c.height = ch * which.length;
  const x = c.getContext('2d')!;
  which.forEach((ver, row) => {
    const token = BUILD[ver]!(name, owner);
    views.forEach((v, col) => {
      renderView(token, v, cw, ch);
      paste(x, v, col * cw, row * ch, cw, ch);
      caption(x, `${ver.toUpperCase()} · ${name} · ${v.label}`, col * cw, row * ch, cw);
      x.strokeStyle = '#333'; x.strokeRect(col * cw, row * ch, cw, ch);
    });
  });
  return c.toDataURL('image/png');
}

/** Jeden widok dowolnej wersji/jednostki w dowolnym kadrze (zbliżenia do kontroli). */
function one(ver: string, name: string, yaw: number, elev: number, dist: number, ty: number, w = 700, h = 800, owner = OWNER): string {
  const token = BUILD[ver]!(name, owner);
  renderView(token, { label: 'z', yaw, elev, dist, fov: 24, ty }, w, h);
  return renderer.domElement.toDataURL('image/png');
}

/** Rząd porównawczy w tej samej skali (brąz G7 obok jednostek kamienia F1041). */
function lineup(yaw: number, elev: number, dist: number, list: [string, string][], cw = 330, ch = 420): string {
  const c = document.createElement('canvas'); c.width = cw * list.length; c.height = ch; const x = c.getContext('2d')!;
  const v: View = { label: 'l', yaw, elev, dist, fov: 24, ty: 0.40 };
  list.forEach(([ver, n], i) => {
    renderView(BUILD[ver]!(n, OWNER), v, cw, ch);
    x.drawImage(renderer.domElement, i * cw, 0);
    caption(x, `${ver} · ${n}`, i * cw, 0, cw);
  });
  return c.toDataURL('image/png');
}

/** Cztery kolory graczy (czerwony, niebieski, żółty, zielony) × 6 jednostek. */
function colors(ver = 'po'): string {
  const cols = [0xd23b2e, 0x2f6fe0, 0xf2c230, 0x2fa84f]; const cw = 320, ch = 380;
  const c = document.createElement('canvas'); c.width = cw * PL.length; c.height = ch * cols.length; const x = c.getContext('2d')!;
  cols.forEach((col, row) => PL.forEach((n, i) => {
    renderView(BUILD[ver]!(n, col), { label: 'k', yaw: 20, elev: 26, dist: 2.6, fov: 24, ty: 0.38 }, cw, ch);
    x.drawImage(renderer.domElement, i * cw, row * ch);
    x.fillStyle = `#${col.toString(16).padStart(6, '0')}`; x.fillRect(i * cw, row * ch, 40, 12);
  }));
  return c.toDataURL('image/png');
}

/** Liczba pikseli, które zmieniają się po zmianie koloru gracza (dowód, że kolor gracza działa). */
function colorDelta(ver: string, name: string): Row {
  const out: Row = { ver, name };
  for (const v of [VIEWS[0]!, VIEWS[3]!, VIEWS[6]!]) {
    const grab = (col: number): Uint8Array => {
      renderView(BUILD[ver]!(name, col), v, 330, 430);
      const gl = renderer.getContext();
      const px = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
      gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return px;
    };
    const a = grab(0xd23b2e), b = grab(0x2f6fe0);
    let n = 0;
    for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 2]! - b[i + 2]!) > 40) n++;
    out[v.label] = n;
  }
  return out;
}

const tri = (g: THREE.BufferGeometry): number => (g.index ? g.index.count : g.attributes['position']!.count) / 3;

function register(tok: THREE.Group): void {
  const mats = (tok.userData['mats'] ?? []) as THREE.Material[];
  const geos = (tok.userData['perTokenGeos'] ?? []) as THREE.BufferGeometry[];
  new MaterialContentPool().poolOwned(tok, mats);
  mergeUnitStaticParts(tok, geos);
  new GeometryContentPool().poolOwned(tok, geos);
}

function stats(ver: string, name: string): Row {
  const t0 = performance.now();
  const first = BUILD[ver]!(name, OWNER);
  const t1 = performance.now();
  for (let i = 0; i < 20; i++) BUILD[ver]!(name, OWNER);
  const t2 = performance.now();
  let meshes = 0, tris = 0, far = 0;
  first.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { meshes++; const dr = m.geometry.drawRange; tris += dr.count === Infinity ? tri(m.geometry) : dr.count / 3; if (dr.start) far += dr.start / 3; } });
  const b = new THREE.Box3().setFromObject(first);
  const tok = BUILD[ver]!(name, OWNER);
  register(tok);
  let merged = 0; tok.traverse((o) => { if ((o as THREE.Mesh).isMesh) merged++; });
  renderView(tok, VIEWS[6]!, 330, 430);
  const callsNear = renderer.info.render.calls - 1, trisNear = renderer.info.render.triangles - 24;
  renderView(tok, VIEWS[7]!, 330, 430);
  const callsFar = renderer.info.render.calls - 1, trisFar = renderer.info.render.triangles - 24;
  return { ver, name, meshes, mergedMeshes: merged, tris, trisDrawnNear: trisNear, trisDrawnFar: trisFar, farBufferTris: far, callsNear, callsFar, firstBuildMs: +(t1 - t0).toFixed(1), next20Ms: +((t2 - t1) / 20).toFixed(2), minY: +b.min.y.toFixed(3), maxY: +b.max.y.toFixed(3), w: +(b.max.x - b.min.x).toFixed(3), d: +(b.max.z - b.min.z).toFixed(3) };
}

/** 198 żetonów (33 × 6 typów), kamera gry — draw calle, trójkąty, czas klatki. */
function crowd(ver: string, dist: number): Row {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x87ceeb); lights(scene);
  const mp = new MaterialContentPool(), gp = new GeometryContentPool();
  let i = 0;
  for (let r = 0; r < 9; r++) for (let c = 0; c < 22; c++, i++) {
    const tok = BUILD[ver]!(PL[i % 6]!, OWNER);
    const mats = (tok.userData['mats'] ?? []) as THREE.Material[];
    const geos = (tok.userData['perTokenGeos'] ?? []) as THREE.BufferGeometry[];
    mp.poolOwned(tok, mats); mergeUnitStaticParts(tok, geos); gp.poolOwned(tok, geos);
    tok.position.set((c - 10.5) * 0.75, 0, (r - 4) * 0.9); scene.add(tok);
  }
  const cam = new THREE.PerspectiveCamera(50, 1200 / 900, 0.05, 400);
  const e = (52 * Math.PI) / 180; cam.position.set(0, Math.sin(e) * dist, Math.cos(e) * dist); cam.lookAt(0, 0, 0);
  renderer.setSize(1200, 900);
  for (let k = 0; k < 3; k++) renderer.render(scene, cam);
  const gl = renderer.getContext(); const px = new Uint8Array(4);
  const times: number[] = [];
  for (let k = 0; k < 15; k++) { const a = performance.now(); renderer.render(scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); times.push(performance.now() - a); }
  times.sort((a, b) => a - b);
  return { ver, dist, tokens: 198, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, medianMs: +times[7]!.toFixed(1) };
}

/** Sygnatura modelu: meshe + wierzchołki + kolory materiałów. */
function sig(g: THREE.Group): string {
  const parts: string[] = [];
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mt = m.material as THREE.MeshStandardMaterial;
    m.updateMatrix();
    parts.push(`${m.geometry.attributes['position']!.count}/${mt.color?.getHexString()}/${m.position.toArray().map((v) => v.toFixed(3)).join(',')}`);
  });
  return `${parts.length}:${parts.join(';')}`;
}

/** Routing: wszystkie jednostki z units.json (nazwa PL i EN, obie jak w grze) — które zmieniły model. */
function mapping(): unknown {
  const changed: string[] = [];
  let total = 0;
  for (const u of ROWS) {
    for (const key of ['Jednostka', 'Nazwa EN']) {
      const name = u[key] as string | undefined;
      if (!name) continue;
      const cat = categoryOf(String(u['Jednostka']), String(u['Rola (linia)'] ?? ''), u['Super-jednostka'] === 'TAK', u['Typ'] as string);
      total++;
      if (sig(buildOld(cat, OWNER, name)) !== sig(buildNew(cat, OWNER, name))) changed.push(name);
    }
  }
  return { total, changed };
}

(window as unknown as Row)['H'] = { sheet, one, lineup, colors, colorDelta, stats, crowd, mapping, VIEWS, PL, SHORT };

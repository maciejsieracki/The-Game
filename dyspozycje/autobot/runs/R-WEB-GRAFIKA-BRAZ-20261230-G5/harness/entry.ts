import * as THREE from 'three';
import * as PU from 'BASE/render/units';
import * as NU from 'GRA/render/units';
import * as KB from 'GRA/render/kamien-bazowe-opus5';
import { categoryOf } from 'GRA/units/setup';
import { MaterialContentPool } from 'GRA/render/materialContentPool';
import { mergeUnitStaticParts } from 'GRA/render/unitStaticMerge';
import { GeometryContentPool } from 'GRA/render/geometryContentPool';
import { HEX_R } from 'GRA/render/hexutil';
import units from 'GRA/../data/units.json';

type Row = Record<string, unknown>;
const NAMES: Record<string, string> = {
  mykenski: 'Wojownik mykeński', sherden: 'Wojownik Sherden', khopesh: 'Wojownik z khopesh',
  medzaj: 'Medżaj (Gwardia Faraona)', tyrrenski: 'Wojownik tyrreński', szekelesz: 'Wojownik szekelesz',
};
const UNITS = Object.keys(NAMES);
const OWNER = 0xd23b2e;

function catOf(name: string): string {
  const u = (units as Row[]).find((r) => r['Jednostka'] === name)!;
  return categoryOf(name, String(u['Rola (linia)'] ?? ''), u['Super-jednostka'] === 'TAK', u['Typ'] as string);
}
function build(ver: string, key: string, owner = OWNER): THREE.Group {
  if (ver === 'kamien') return KB.buildWojownikOpus5(owner);
  const name = NAMES[key]!;
  return (ver === 'po' ? NU : PU).buildUnitModel(catOf(name), owner, name);
}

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
  { label: 'przod', yaw: 0, elev: 8, dist: 2.4, fov: 24, ty: 0.37 },
  { label: '3/4', yaw: 35, elev: 14, dist: 2.4, fov: 24, ty: 0.37 },
  { label: '3/4 prawy', yaw: -40, elev: 14, dist: 2.4, fov: 24, ty: 0.37 },
  { label: 'tyl', yaw: 180, elev: 10, dist: 2.4, fov: 24, ty: 0.37 },
  { label: 'bok lewy', yaw: 90, elev: 8, dist: 2.4, fov: 24, ty: 0.37 },
  { label: 'bok prawy', yaw: -90, elev: 8, dist: 2.4, fov: 24, ty: 0.37 },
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

function label(x: CanvasRenderingContext2D, text: string, px: number, py: number, w: number, h: number): void {
  x.fillStyle = '#000a'; x.fillRect(px, py, w, 22);
  x.fillStyle = '#fff'; x.font = 'bold 14px sans-serif';
  x.fillText(text, px + 6, py + 16);
  x.strokeStyle = '#333'; x.strokeRect(px, py, w, h);
}

function sheet(key: string, views: View[] = VIEWS, cw = 330, ch = 420, which = ['przed', 'po'], owner = OWNER): string {
  const c = document.createElement('canvas');
  c.width = cw * views.length; c.height = ch * which.length;
  const x = c.getContext('2d')!;
  which.forEach((ver, row) => {
    const token = build(ver, key, owner);
    views.forEach((v, col) => {
      renderView(token, v, cw, ch);
      const src = renderer.domElement;
      if (v.label.startsWith('gra')) {
        x.imageSmoothingEnabled = false;
        x.drawImage(src, 600 - cw / 4, 450 - ch / 4, cw / 2, ch / 2, col * cw, row * ch, cw, ch);
        x.imageSmoothingEnabled = true;
      } else x.drawImage(src, col * cw, row * ch);
      label(x, `${ver.toUpperCase()} · ${NAMES[key]} · ${v.label}`, col * cw, row * ch, cw, ch);
    });
  });
  return c.toDataURL('image/png');
}

/** Jeden widok w dowolnym kadrze (zblizenia do kontroli). */
function one(ver: string, key: string, yaw: number, elev: number, dist: number, ty: number, w = 700, h = 800, owner = OWNER): string {
  renderView(build(ver, key, owner), { label: 'z', yaw, elev, dist, fov: 24, ty }, w, h);
  return renderer.domElement.toDataURL('image/png');
}

/** Rzad porownawczy wszystkich jednostek w tej samej skali. */
function lineup(yaw: number, elev: number, vers: string[] = ['przed', 'po'], cw = 340, ch = 420): string {
  const list = ['kamien', ...UNITS];
  const c = document.createElement('canvas'); c.width = cw * list.length; c.height = ch * vers.length; const x = c.getContext('2d')!;
  vers.forEach((ver, row) => list.forEach((k, i) => {
    const t = k === 'kamien' ? build('kamien', k) : build(ver, k);
    renderView(t, { label: 'l', yaw, elev, dist: 2.5, fov: 24, ty: 0.37 }, cw, ch);
    x.drawImage(renderer.domElement, i * cw, row * ch);
    label(x, k === 'kamien' ? 'WZORZEC: Wojownik (kamień, F1041)' : `${ver.toUpperCase()} · ${NAMES[k]}`, i * cw, row * ch, cw, ch);
  }));
  return c.toDataURL('image/png');
}

/** Kamera gry: caly rzad na jednym kadrze. */
function gameRow(dist: number, vers: string[] = ['przed', 'po']): string {
  const c = document.createElement('canvas'); c.width = 1400; c.height = 300 * vers.length; const x = c.getContext('2d')!;
  vers.forEach((ver, row) => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x87ceeb); lights(scene);
    UNITS.forEach((k, i) => { const t = build(ver, k); t.position.set((i - 2.5) * 0.85, 0, 0); const g = ground(); g.scale.set(0.42, 1, 0.42); g.position.x = t.position.x; scene.add(g, t); });
    const cam = new THREE.PerspectiveCamera(50, 1400 / 300, 0.05, 200);
    const e = (52 * Math.PI) / 180; cam.position.set(0, 0.2 + Math.sin(e) * dist, Math.cos(e) * dist); cam.lookAt(0, 0.2, 0);
    renderer.setSize(1400, 300); renderer.render(scene, cam);
    x.drawImage(renderer.domElement, 0, row * 300);
    label(x, `${ver.toUpperCase()} · kamera gry 52°, d=${dist}: ${UNITS.map((u) => NAMES[u]).join(' | ')}`, 0, row * 300, 1400, 300);
  });
  return c.toDataURL('image/png');
}

function colors(): string {
  const cols = [0xd23b2e, 0x2f6fe0, 0xf2c230, 0x2fa84f]; const cw = 300, ch = 360;
  const c = document.createElement('canvas'); c.width = cw * UNITS.length; c.height = ch * cols.length; const x = c.getContext('2d')!;
  cols.forEach((col, row) => UNITS.forEach((n, i) => { renderView(build('po', n, col), { label: 'k', yaw: 20, elev: 30, dist: 2.5, fov: 24, ty: 0.34 }, cw, ch); x.drawImage(renderer.domElement, i * cw, row * ch); }));
  return c.toDataURL('image/png');
}

/** Udzial pikseli figurki zmieniajacych sie ze zmiana koloru gracza (widok z kamery gry 52° i przod). */
function colorShare(ver: string, key: string): Row {
  const out: Row = { ver, key };
  for (const [nm, yaw, elev] of [['przod', 0, 8], ['gra52', 0, 52], ['tyl', 180, 20]] as [string, number, number][]) {
    const grab = (owner: number | null): Uint8Array => {
      const scene = new THREE.Scene(); scene.background = new THREE.Color(0xff00ff); lights(scene);
      if (owner !== null) scene.add(build(ver, key, owner));
      const cam = new THREE.PerspectiveCamera(24, 1, 0.05, 200);
      const e = (elev * Math.PI) / 180, y = (yaw * Math.PI) / 180;
      cam.position.set(Math.sin(y) * Math.cos(e) * 2.5, 0.37 + Math.sin(e) * 2.5, Math.cos(y) * Math.cos(e) * 2.5); cam.lookAt(0, 0.37, 0);
      renderer.setSize(400, 400); renderer.render(scene, cam);
      const px = new Uint8Array(400 * 400 * 4); const gl = renderer.getContext(); gl.readPixels(0, 0, 400, 400, gl.RGBA, gl.UNSIGNED_BYTE, px); return px;
    };
    const bg = grab(null), a = grab(0xd23b2e), b = grab(0x2f6fe0);
    let fig = 0, diff = 0;
    for (let i = 0; i < a.length; i += 4) {
      const isFig = a[i] !== bg[i] || a[i + 1] !== bg[i + 1] || a[i + 2] !== bg[i + 2];
      if (isFig) { fig++; if (Math.abs(a[i]! - b[i]!) + Math.abs(a[i + 2]! - b[i + 2]!) > 40) diff++; }
    }
    out[nm] = +(100 * diff / Math.max(1, fig)).toFixed(1);
  }
  return out;
}

function tri(g: THREE.BufferGeometry): number { return (g.index ? g.index.count : g.attributes['position']!.count) / 3; }

function register(tok: THREE.Group, mp = new MaterialContentPool(), gp = new GeometryContentPool()): void {
  const mats = (tok.userData['mats'] ?? []) as THREE.Material[];
  const geos = (tok.userData['perTokenGeos'] ?? []) as THREE.BufferGeometry[];
  mp.poolOwned(tok, mats); mergeUnitStaticParts(tok, geos); gp.poolOwned(tok, geos);
}

function stats(ver: string, key: string): Row {
  const t0 = performance.now();
  const first = build(ver, key);
  const t1 = performance.now();
  for (let i = 0; i < 20; i++) build(ver, key);
  const t2 = performance.now();
  let meshes = 0, tris = 0, far = 0;
  first.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { meshes++; const dr = m.geometry.drawRange; tris += dr.count === Infinity ? tri(m.geometry) : dr.count / 3; if (dr.start) far += dr.start / 3; } });
  const b = new THREE.Box3().setFromObject(first);
  const tok = build(ver, key);
  register(tok);
  let merged = 0; tok.traverse((o) => { if ((o as THREE.Mesh).isMesh) merged++; });
  renderView(tok, VIEWS[6]!, 330, 420);
  const callsNear = renderer.info.render.calls - 1, trisNear = renderer.info.render.triangles - 24;
  renderView(tok, VIEWS[7]!, 330, 420);
  const callsFar = renderer.info.render.calls - 1, trisFar = renderer.info.render.triangles - 24;
  return { ver, key, meshes, mergedMeshes: merged, tris, trisDrawnNear: trisNear, trisDrawnFar: trisFar, farBufferTris: far, callsNear, callsFar, firstBuildMs: +(t1 - t0).toFixed(1), next20Ms: +((t2 - t1) / 20).toFixed(2), minY: +b.min.y.toFixed(3), maxY: +b.max.y.toFixed(3), w: +(b.max.x - b.min.x).toFixed(3), d: +(b.max.z - b.min.z).toFixed(3) };
}

/** 200 zetonow (6 typow), kamera gry — draw calls, trojkaty, czas klatki. */
function crowd(ver: string, dist: number): Row {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x87ceeb); lights(scene);
  const mp = new MaterialContentPool(), gp = new GeometryContentPool();
  let i = 0;
  for (let r = 0; r < 10; r++) for (let c = 0; c < 20; c++, i++) {
    const tok = build(ver, UNITS[i % UNITS.length]!);
    register(tok, mp, gp);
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
  return { ver, dist, tokens: 200, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, medianMs: +times[7]!.toFixed(1) };
}

/** Ktora jednostka units.json dostaje ktory z 6 modeli (przed/po) — kontrola, ze routing nie zmienil innych. */
function sig(g: THREE.Group): string {
  let n = 0, t = 0; let h = 0;
  g.updateMatrixWorld(true);
  g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; n++; const p = m.geometry.attributes['position']!; t += p.count; const v = new THREE.Vector3(); for (let i = 0; i < p.count; i += 7) { v.fromBufferAttribute(p as THREE.BufferAttribute, i).applyMatrix4(m.matrixWorld); h += v.x * 3 + v.y * 5 + v.z * 7; } h += (m.material as THREE.MeshStandardMaterial).color.getHex() % 997; });
  return `${n}:${t}:${h.toFixed(3)}`;
}
function mapping(): Row[] {
  const out: Row[] = [];
  const mine = new Map(UNITS.map((k) => [sig(build('po', k)), k]));
  for (const u of units as Row[]) {
    for (const name of [String(u['Jednostka']), String(u['Nazwa EN'] ?? '')]) {
      if (!name) continue;
      const cat = categoryOf(String(u['Jednostka']), String(u['Rola (linia)'] ?? ''), u['Super-jednostka'] === 'TAK', u['Typ'] as string);
      const a = sig(PU.buildUnitModel(cat, OWNER, name)), b = sig(NU.buildUnitModel(cat, OWNER, name));
      if (a !== b || mine.has(b)) out.push({ name, cat, zmieniony: a !== b, model: mine.get(b) ?? '—' });
    }
  }
  return out;
}

function mem(): Row[] { return UNITS.map((k) => { const t = build('po', k); let b = 0, v = 0; t.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry; v += g.attributes['position']!.count; for (const a of Object.values(g.attributes)) b += (a as THREE.BufferAttribute).array.byteLength; b += g.index?.array.byteLength ?? 0; }); return { key: k, verts: v, MB: +(b / 1048576).toFixed(2) }; }); }

(window as unknown as Record<string, unknown>)['H'] = { sheet, one, lineup, gameRow, stats, crowd, mapping, mem, colors, colorShare, VIEWS, UNITS };

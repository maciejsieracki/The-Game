import { SmallPartLod } from 'GRA/render/smallPartLod';
import * as THREE from 'three';
import { MaterialContentPool } from 'GRA/render/materialContentPool';
import { mergeUnitStaticParts } from 'GRA/render/unitStaticMerge';
import { GeometryContentPool } from 'GRA/render/geometryContentPool';
import { buildUnitModel } from 'GRA/render/units';
import { categoryOf } from 'GRA/units/setup';
import * as NubP from 'przed:braz-lucznik-nubijski-opus5';
import * as KonP from 'przed:braz-konnica-opus5';
import * as TarP from 'przed:braz-taran-opus5';
import * as Nub from 'GRA/render/braz-lucznik-nubijski-opus5';
import * as Kon from 'GRA/render/braz-konnica-opus5';
import * as Tar from 'GRA/render/braz-taran-opus5';
import { HEX_R } from 'GRA/render/hexutil';
import units from 'GRA/../data/units.json';

type B = (c: number) => THREE.Group;
const UNITS = ['Nubijczyk', 'Konnica', 'Taran'] as const;
const OWNER = 0xd23b2e;
const builders: Record<string, Record<string, B>> = {
  przed: { Nubijczyk: NubP.buildNubianArcherOpus5, Konnica: KonP.buildKonnicaBrazOpus5, Taran: TarP.buildTaranOkutyOpus5 },
  po: { Nubijczyk: Nub.buildNubianArcherOpus5, Konnica: Kon.buildKonnicaBrazOpus5, Taran: Tar.buildTaranOkutyOpus5 },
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
renderer.toneMapping = THREE.NoToneMapping;

interface View { label: string; yaw: number; elev: number; dist: number; fov: number; ty: number; tx?: number; tz?: number }
const VIEWS: View[] = [
  { label: 'przod', yaw: 0, elev: 8, dist: 2.3, fov: 24, ty: 0.34 },
  { label: '3/4', yaw: 38, elev: 14, dist: 2.3, fov: 24, ty: 0.34 },
  { label: 'tyl', yaw: 180, elev: 10, dist: 2.3, fov: 24, ty: 0.34 },
  { label: 'tyl 3/4', yaw: 218, elev: 16, dist: 2.3, fov: 24, ty: 0.34 },
  { label: 'bok lewy', yaw: 90, elev: 8, dist: 2.3, fov: 24, ty: 0.34 },
  { label: 'bok prawy', yaw: -90, elev: 8, dist: 2.3, fov: 24, ty: 0.34 },
  { label: 'gra blisko (52°, d=5)', yaw: 0, elev: 52, dist: 5, fov: 50, ty: 0.25 },
  { label: 'gra (52°, d=10)', yaw: 0, elev: 52, dist: 10, fov: 50, ty: 0.25 },
];

function renderView(token: THREE.Object3D, v: View, w: number, h: number): void {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  lights(scene);
  scene.add(ground());
  scene.add(token);
  const cam = new THREE.PerspectiveCamera(v.fov, w / h, 0.05, 200);
  const e = (v.elev * Math.PI) / 180, y = (v.yaw * Math.PI) / 180;
  const tx = v.tx ?? 0, tz = v.tz ?? 0;
  cam.position.set(tx + Math.sin(y) * Math.cos(e) * v.dist, v.ty + Math.sin(e) * v.dist, tz + Math.cos(y) * Math.cos(e) * v.dist);
  cam.lookAt(tx, v.ty, tz);
  const game = v.label.startsWith('gra');
  renderer.setSize(game ? 1200 : w, game ? 900 : h);
  if (game) cam.aspect = 1200 / 900;
  cam.updateProjectionMatrix();
  renderer.render(scene, cam);
  scene.remove(token);
}

/** Arkusz: wiersze = wersje (przed/po), kolumny = widoki. */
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
      x.fillText(`${ver === 'po' ? 'PO' : 'PRZED'} · ${name} · ${v.label}`, col * cw + 6, row * ch + 16);
      x.strokeStyle = '#333'; x.strokeRect(col * cw, row * ch, cw, ch);
    });
  });
  return c.toDataURL('image/png');
}

/** Zbliżenia detali (runda 1 Obrony): grzywa konia z boku (bryła konia ma yaw 1,02 rad) i szczyty dachu tarana. */
const MANE = { elev: 4, dist: 2.3, fov: 9.5, ty: 0.455, tx: 0.135, tz: 0.082 };
const CLOSE: Record<string, View[]> = {
  Konnica: [
    { label: 'grzywa bok lewy', yaw: 148.4, ...MANE },
    { label: 'grzywa bok prawy', yaw: -31.6, ...MANE },
    { label: 'grzywa 3/4', yaw: 112, ...MANE, elev: 22 },
  ],
  Taran: [
    { label: 'szczyt tyl', yaw: 180, elev: 6, dist: 2.3, fov: 12, ty: 0.42 },
    { label: 'szczyt przod', yaw: 0, elev: 6, dist: 2.3, fov: 12, ty: 0.45 },
    { label: 'szczyt tyl 3/4', yaw: 205, elev: 10, dist: 2.3, fov: 12, ty: 0.42 },
  ],
};
function close(name: string): string { return sheet(name, CLOSE[name]!, 560, 560, ['po']); }

/** Cztery kolory gracza (PO) — dowód działania slotu tintu. */
function colors(): string {
  const cols = [0xd23b2e, 0x2f6fe0, 0xf2c230, 0x2fa84f]; const cw = 360, ch = 420;
  const c = document.createElement('canvas'); c.width = cw * UNITS.length; c.height = ch * cols.length;
  const x = c.getContext('2d')!;
  cols.forEach((col, row) => UNITS.forEach((n, i) => {
    renderView(builders['po']![n]!(col), { label: 'k', yaw: 30, elev: 30, dist: 2.4, fov: 24, ty: 0.32 }, cw, ch);
    x.drawImage(renderer.domElement, i * cw, row * ch);
  }));
  return c.toDataURL('image/png');
}

/** Żeton tak, jak rejestruje go UnitRenderer._registerToken. */
function registered(tok: THREE.Group, mp: MaterialContentPool, gp: GeometryContentPool): THREE.Group {
  const mats = (tok.userData['mats'] ?? []) as THREE.Material[];
  const geos = (tok.userData['perTokenGeos'] ?? []) as THREE.BufferGeometry[];
  mp.poolOwned(tok, mats);
  mergeUnitStaticParts(tok, geos);
  gp.poolOwned(tok, geos);
  return tok;
}

function trisOf(o: THREE.Object3D): number {
  let t = 0;
  o.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry; t += (g.index ? g.index.count : g.attributes['position']!.count) / 3; });
  return t;
}
function meshesOf(o: THREE.Object3D): number { let n = 0; o.traverse((q) => { if ((q as THREE.Mesh).isMesh) n++; }); return n; }

function stats(ver: string, name: string): Record<string, unknown> {
  const t0 = performance.now();
  const first = builders[ver]![name]!(OWNER);
  const t1 = performance.now();
  for (let i = 0; i < 20; i++) builders[ver]![name]!(OWNER);
  const t2 = performance.now();
  const b = new THREE.Box3().setFromObject(first);
  let rmax = 0;
  first.updateMatrixWorld(true);
  const p = new THREE.Vector3();
  first.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const a = m.geometry.attributes['position'] as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); rmax = Math.max(rmax, Math.hypot(p.x, p.z)); } });
  const tok = registered(builders[ver]![name]!(OWNER), new MaterialContentPool(), new GeometryContentPool());
  renderView(tok, VIEWS[6]!, 330, 420);
  const callsNear = renderer.info.render.calls - 1, trisNear = renderer.info.render.triangles - 24;
  renderView(tok, VIEWS[7]!, 330, 420);
  const callsFar = renderer.info.render.calls - 1, trisFar = renderer.info.render.triangles - 24;
  // LOD drobnych części jak w grze (SmallPartLod, próg 3 px, viewport 900 px, fov 50°)
  const lodTris: Record<string, number> = {};
  for (const d of [3, 6, 12, 24]) {
    const lt = registered(builders[ver]![name]!(OWNER), new MaterialContentPool(), new GeometryContentPool());
    new SmallPartLod().apply([lt], null, 0, d, 50, 900);
    renderView(lt, VIEWS[7]!, 330, 420);
    lodTris['lodD' + d] = renderer.info.render.triangles - 24;
  }
  let verts = 0, bytes = 0;
  first.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const g = m.geometry; verts += g.attributes['position']!.count; for (const a of Object.values(g.attributes)) bytes += (a as THREE.BufferAttribute).array.byteLength; if (g.index) bytes += g.index.array.byteLength; });
  return { ver, name, meshes: meshesOf(first), mergedMeshes: meshesOf(tok), mats: (first.userData['mats'] as unknown[]).length, tris: trisOf(first), verts, MB: +(bytes / 1048576).toFixed(3),
    callsNear, trisNear, callsFar, trisFar, firstBuildMs: +(t1 - t0).toFixed(1), next20Ms: +((t2 - t1) / 20).toFixed(2),
    ...lodTris,
    minY: +b.min.y.toFixed(3), maxY: +b.max.y.toFixed(3), w: +(b.max.x - b.min.x).toFixed(3), d: +(b.max.z - b.min.z).toFixed(3), rmax: +rmax.toFixed(3) };
}

/** 150 żetonów (50 × 3 typy) w siatce — czas klatki, draw calle, trójkąty. */
function crowd(ver: string, dist: number, lod = false): Record<string, unknown> {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x87ceeb); lights(scene);
  const mp = new MaterialContentPool(), gp = new GeometryContentPool();
  let i = 0;
  for (let r = 0; r < 10; r++) for (let c = 0; c < 15; c++, i++) {
    const tok = registered(builders[ver]![UNITS[i % 3]!]!(OWNER), mp, gp);
    tok.position.set((c - 7) * 0.9, 0, (r - 4.5) * 0.9); scene.add(tok);
  }
  const cam = new THREE.PerspectiveCamera(50, 1200 / 900, 0.05, 400);
  const e = (52 * Math.PI) / 180; cam.position.set(0, Math.sin(e) * dist, Math.cos(e) * dist); cam.lookAt(0, 0, 0);
  renderer.setSize(1200, 900);
  if (lod) new SmallPartLod().apply(scene.children.filter((o) => !(o as THREE.Light).isLight), scene, 0, dist, 50, 900);
  for (let k = 0; k < 3; k++) renderer.render(scene, cam);
  const gl = renderer.getContext(); const px = new Uint8Array(4);
  const times: number[] = [];
  for (let k = 0; k < 15; k++) { const a = performance.now(); renderer.render(scene, cam); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); times.push(performance.now() - a); }
  times.sort((a, b) => a - b);
  return { ver, dist, lod, tokens: 150, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, medianMs: +times[7]!.toFixed(1) };
}

/** Które nazwy z units.json faktycznie dostają te 3 modele (przez buildUnitModel gry). */
function mapping(): unknown[] {
  const probe = (b: B): number => trisOf(b(OWNER));
  const sig: Record<number, string> = {};
  for (const n of UNITS) sig[probe(builders['po']![n]!)] = n;
  const out: unknown[] = [];
  for (const u of units as Array<Record<string, unknown>>) {
    const name = String(u['Jednostka']);
    const cat = categoryOf(name, String(u['Rola (linia)'] ?? ''), u['Super-jednostka'] === 'TAK', u['Typ'] as string);
    const model = sig[trisOf(buildUnitModel(cat, OWNER, name))];
    if (model) out.push({ name, cat, epoka: u['Epoka'], model });
  }
  return out;
}

(window as unknown as Record<string, unknown>)['H'] = { sheet, close, stats, crowd, colors, mapping, VIEWS, UNITS };

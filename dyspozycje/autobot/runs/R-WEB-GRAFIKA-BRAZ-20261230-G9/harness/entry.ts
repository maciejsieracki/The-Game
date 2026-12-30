// Strona pomiarowa G9 (wzór: harness G4): PRZED (BASE = kopia bazy) i PO (GRA = worktree tematu).
import * as THREE from 'three';
import { buildUnitModel as buildPo } from 'GRA/render/units';
import { buildUnitModel as buildPrzed } from 'BASE/render/units';
import { buildGaleraBrazG9 } from 'GRA/render/braz-g9-galera';
import { BattleScene as BattlePo } from 'GRA/battle/battleScene';
import { BattleScene as BattlePrzed } from 'BASE/battle/battleScene';
import { categoryOf } from 'GRA/units/setup';
import { MaterialContentPool } from 'GRA/render/materialContentPool';
import { mergeUnitStaticParts } from 'GRA/render/unitStaticMerge';
import { GeometryContentPool } from 'GRA/render/geometryContentPool';
import { SmallPartLod } from 'GRA/render/smallPartLod';
import { HEX_R } from 'GRA/render/hexutil';
import units from 'GRA/../data/units.json';

type Ver = 'przed' | 'po';
const BUILD = { przed: buildPrzed, po: buildPo };
const UNITS = ['Galera', 'Wieża oblężnicza'];
const OWNER = 0xd23b2e;
const ROWS = units as unknown as Array<Record<string, unknown>>;

const rowOf = (name: string): Record<string, unknown> => ROWS.find((u) => u['Jednostka'] === name)!;
const catOf = (u: Record<string, unknown>): string =>
  categoryOf(String(u['Jednostka']), String(u['Rola (linia)'] ?? ''), u['Super-jednostka'] === 'TAK', u['Typ'] as string);
const token = (ver: Ver, name: string, color = OWNER): THREE.Group => BUILD[ver](catOf(rowOf(name)), color, name);

function lights(scene: THREE.Scene): void {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x88cc88, 1.05));
  const sun = new THREE.DirectionalLight(0xfffef0, 1.25); sun.position.set(60, 100, 40); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbcd4ff, 0.35); fill.position.set(-50, 60, -30); scene.add(fill);
  scene.add(new THREE.AmbientLight(0xffffff, 0.3));
}
const isSea = (name: string): boolean => name === 'Galera';
function ground(sea: boolean): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(HEX_R * 0.98, HEX_R * 0.98, 0.08, 6), new THREE.MeshStandardMaterial({ color: sea ? 0x2f86c4 : 0x6fbf4a, roughness: 0.9 }));
  m.position.y = -0.041;
  return m;
}

let renderer: THREE.WebGLRenderer | null = null;
function gl(): THREE.WebGLRenderer {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
  }
  return renderer;
}

interface View { label: string; yaw: number; elev: number; dist: number; fov: number; ty: number }
const VIEWS: View[] = [
  { label: 'przod (+Z)', yaw: 0, elev: 10, dist: 3.3, fov: 24, ty: 0.34 },
  { label: '3/4 przod', yaw: 45, elev: 18, dist: 3.3, fov: 24, ty: 0.32 },
  { label: 'bok (+Z w prawo)', yaw: -90, elev: 8, dist: 3.3, fov: 24, ty: 0.32 },
  { label: 'bok drugi', yaw: 90, elev: 8, dist: 3.3, fov: 24, ty: 0.32 },
  { label: 'tyl', yaw: 180, elev: 14, dist: 3.3, fov: 24, ty: 0.32 },
  { label: 'tyl 3/4', yaw: 220, elev: 26, dist: 3.3, fov: 24, ty: 0.32 },
  { label: 'gra blisko (52°, d=5)', yaw: 0, elev: 52, dist: 5, fov: 50, ty: 0.25 },
  { label: 'gra (52°, d=10)', yaw: 0, elev: 52, dist: 10, fov: 50, ty: 0.25 },
];

function renderView(obj: THREE.Object3D, v: View, w: number, h: number, sea: boolean): void {
  const r = gl();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  lights(scene);
  scene.add(ground(sea), obj);
  const cam = new THREE.PerspectiveCamera(v.fov, w / h, 0.05, 200);
  const e = (v.elev * Math.PI) / 180, y = (v.yaw * Math.PI) / 180;
  cam.position.set(Math.sin(y) * Math.cos(e) * v.dist, v.ty + Math.sin(e) * v.dist, Math.cos(y) * Math.cos(e) * v.dist);
  cam.lookAt(0, v.ty, 0);
  const game = v.label.startsWith('gra');
  r.setSize(game ? 1200 : w, game ? 900 : h);
  if (game) cam.aspect = 1200 / 900;
  cam.updateProjectionMatrix();
  r.render(scene, cam);
  scene.remove(obj);
}

function label(x: CanvasRenderingContext2D, text: string, px: number, py: number, w: number, h: number): void {
  x.fillStyle = '#000a'; x.fillRect(px, py, w, 22);
  x.fillStyle = '#fff'; x.font = 'bold 14px sans-serif';
  x.fillText(text, px + 6, py + 16);
  x.strokeStyle = '#333'; x.strokeRect(px, py, w, h);
}

function sheet(name: string, vers: Ver[] = ['przed', 'po'], cw = 400, ch = 400): string {
  const c = document.createElement('canvas');
  c.width = cw * 4; c.height = ch * 2 * vers.length;
  const x = c.getContext('2d')!;
  vers.forEach((ver, row) => {
    const t = token(ver, name);
    VIEWS.forEach((v, i) => {
      const col = i % 4, px = col * cw, py = (row * 2 + Math.floor(i / 4)) * ch;
      renderView(t, v, cw, ch, isSea(name));
      const src = gl().domElement;
      if (v.label.startsWith('gra')) {
        x.imageSmoothingEnabled = false;
        x.drawImage(src, 600 - cw / 4, 450 - ch / 4, cw / 2, ch / 2, px, py, cw, ch);
        x.imageSmoothingEnabled = true;
      } else x.drawImage(src, px, py);
      label(x, `${ver === 'po' ? 'PO' : 'PRZED'} · ${name} · ${v.label}`, px, py, cw, ch);
    });
  });
  return c.toDataURL('image/png');
}

/** Duzy kadr jednej wersji (zblizenie do kontroli detali). */
function close(name: string, yaw: number, elev: number, dist: number, ty: number, atak = false, color = OWNER): string {
  const t = atak ? buildGaleraBrazG9(color, 'atak') : token('po', name, color);
  renderView(t, { label: 'k', yaw, elev, dist, fov: 24, ty }, 1100, 900, isSea(name));
  return gl().domElement.toDataURL('image/png');
}

/** Obie jednostki PO obok sasiadow (skala): taran okuty, katapulta, wojownik, rydwan. */
function lineup(): string {
  const names = ['Galera', 'Wieża oblężnicza', 'Taran okuty', 'Katapulta', 'Wojownik', 'Rydwan konny'];
  const cw = 440, ch = 420;
  const c = document.createElement('canvas');
  c.width = cw * 3; c.height = ch * 2;
  const x = c.getContext('2d')!;
  names.forEach((n, i) => {
    renderView(token('po', n), { label: 'k', yaw: -40, elev: 26, dist: 3.4, fov: 24, ty: 0.3 }, cw, ch, isSea(n));
    x.drawImage(gl().domElement, (i % 3) * cw, Math.floor(i / 3) * ch);
    label(x, n, (i % 3) * cw, Math.floor(i / 3) * ch, cw, ch);
  });
  return c.toDataURL('image/png');
}

function colors(): string {
  const cols = [0xd23b2e, 0x2f6fe0, 0xf2c230, 0x2fa84f];
  const cw = 380, ch = 340;
  const c = document.createElement('canvas');
  c.width = cw * cols.length; c.height = ch * UNITS.length * 2;
  const x = c.getContext('2d')!;
  UNITS.forEach((n, row) => cols.forEach((col, i) => {
    const t = token('po', n, col);
    renderView(t, { label: 'k', yaw: 35, elev: 30, dist: 3.1, fov: 24, ty: 0.3 }, cw, ch, isSea(n));
    x.drawImage(gl().domElement, i * cw, row * 2 * ch);
    renderView(t, { label: 'gra', yaw: 0, elev: 52, dist: 6, fov: 50, ty: 0.25 }, cw, ch, isSea(n));
    x.drawImage(gl().domElement, 600 - cw / 3, 450 - ch / 3, cw / 1.5, ch / 1.5, i * cw, (row * 2 + 1) * ch, cw, ch);
  }));
  return c.toDataURL('image/png');
}

/** Token jak w UnitRenderer._registerToken: pula materialow, scalenie, pula geometrii. */
function register(t: THREE.Group, mp: MaterialContentPool, gp: GeometryContentPool): void {
  const mats = (t.userData['mats'] ?? []) as THREE.Material[];
  const geos = (t.userData['perTokenGeos'] ?? []) as THREE.BufferGeometry[];
  mp.poolOwned(t, mats);
  mergeUnitStaticParts(t, geos);
  gp.poolOwned(t, geos);
}

const tri = (g: THREE.BufferGeometry): number => (g.index ? g.index.count : g.attributes['position']!.count) / 3;

function stats(ver: Ver, name: string): Record<string, unknown> {
  const t0 = performance.now();
  const first = token(ver, name);
  const t1 = performance.now();
  for (let i = 0; i < 10; i++) token(ver, name);
  const t2 = performance.now();
  let meshes = 0, tris = 0, verts = 0, bytes = 0;
  first.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    meshes++; tris += tri(m.geometry); verts += m.geometry.attributes['position']!.count;
    for (const a of Object.values(m.geometry.attributes)) bytes += (a as THREE.BufferAttribute).array.byteLength;
    bytes += m.geometry.index?.array.byteLength ?? 0;
  });
  const b = new THREE.Box3().setFromObject(first);
  const tok = token(ver, name);
  register(tok, new MaterialContentPool(), new GeometryContentPool());
  let merged = 0; tok.traverse((o) => { if ((o as THREE.Mesh).isMesh) merged++; });
  renderView(tok, VIEWS[6]!, 400, 400, isSea(name));
  const callsNear = gl().info.render.calls - 1, trisNear = gl().info.render.triangles - 24;
  return {
    ver, name, meshes, mergedMeshes: merged, callsNear, tris, trisDrawnNear: trisNear, verts, MB: +(bytes / 1048576).toFixed(2),
    firstBuildMs: +(t1 - t0).toFixed(1), next10Ms: +((t2 - t1) / 10).toFixed(2),
    minY: +b.min.y.toFixed(3), maxY: +b.max.y.toFixed(3), w: +(b.max.x - b.min.x).toFixed(3), d: +(b.max.z - b.min.z).toFixed(3),
    zMin: +b.min.z.toFixed(3), zMax: +b.max.z.toFixed(3),
  };
}

/** 200 zetonow (100 galer + 100 wiez), kamera gry. */
function crowd(ver: Ver, dist: number, lod = false): Record<string, unknown> {
  const r = gl();
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x87ceeb); lights(scene);
  const mp = new MaterialContentPool(), gp = new GeometryContentPool();
  let i = 0;
  const tokens: THREE.Object3D[] = [];
  for (let rr = 0; rr < 10; rr++) for (let c = 0; c < 20; c++, i++) {
    const t = token(ver, UNITS[(c + rr) % 2]!);
    register(t, mp, gp);
    t.position.set((c - 9.5) * 0.9, 0, (rr - 4.5) * 1.15); scene.add(t); tokens.push(t);
  }
  const cam = new THREE.PerspectiveCamera(50, 1200 / 900, 0.05, 400);
  const e = (52 * Math.PI) / 180; cam.position.set(0, Math.sin(e) * dist, Math.cos(e) * dist); cam.lookAt(0, 0, 0);
  r.setSize(1200, 900);
  // LOD drobnych części jak w UnitRenderer (domyślny próg 3 px)
  if (lod) new SmallPartLod().apply(tokens, scene, 1, dist, 50, 900);
  for (let k = 0; k < 2; k++) r.render(scene, cam);
  const g = r.getContext(); const px = new Uint8Array(4);
  const times: number[] = [];
  for (let k = 0; k < 9; k++) {
    const a = performance.now(); r.render(scene, cam); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); times.push(performance.now() - a);
  }
  times.sort((a, b) => a - b);
  return { ver, dist, lod, tokens: 200, calls: r.info.render.calls, tris: r.info.render.triangles, medianMsSwiftShader: +times[4]!.toFixed(1) };
}

/** Skrot modelu (pozycje w swiecie, kolory, materialy) - ktore jednostki zmienily wyglad PRZED -> PO. */
function hashModel(t: THREE.Group): string {
  t.updateMatrixWorld(true);
  let h = 2166136261 >>> 0, tris = 0;
  const mix = (n: number): void => { h = Math.imul(h ^ (Math.round(n * 1e4) | 0), 16777619) >>> 0; };
  const p = new THREE.Vector3();
  t.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const pos = m.geometry.attributes['position'] as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); mix(p.x); mix(p.y); mix(p.z); }
    const c = (m.material as THREE.MeshStandardMaterial).color;
    if (c) mix(c.getHex());
    tris += tri(m.geometry);
  });
  return `${h.toString(16)}:${tris}`;
}
function changed(): unknown {
  const names = ROWS.map((u) => String(u['Jednostka']));
  const diff: string[] = [];
  let same = 0;
  for (const n of names) {
    const u = rowOf(n);
    const a = hashModel(buildPrzed(catOf(u), OWNER, n)), b = hashModel(buildPo(catOf(u), OWNER, n));
    if (a === b) same++; else diff.push(n);
  }
  // miejsce bez nazwy (fallback kategorii)
  const noName = ['galera', 'obleznicza'].map((c) => ({ cat: c, same: hashModel(buildPrzed(c, OWNER)) === hashModel(buildPo(c, OWNER)) }));
  return { units: names.length, same, changed: diff, categoryFallback: noName };
}

/** Kolor gracza: ile wierzcholkow/meshy przyjmuje kolor wlasciciela. */
function ownerShare(): unknown[] {
  return UNITS.map((n) => {
    const t = token('po', n, 0x2f6fe0);
    const parts: Array<{ color: string; vertexColors: boolean; tris: number }> = [];
    t.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const mm = m.material as THREE.MeshStandardMaterial; parts.push({ color: mm.color.getHexString(), vertexColors: mm.vertexColors, tris: tri(m.geometry) }); });
    return { n, parts };
  });
}

// ── prawdziwy widok bitwy ──────────────────────────────────────────────────
function side(names: string[], prefix: string, color: number): any[] {
  return names.map((n, i) => {
    const row = rowOf(n);
    const hp = Number(row['health'] ?? 100);
    return { id: prefix + i, nazwa: String(row['Nazwa EN'] ?? n), kategoria: catOf(row), ownerColor: color, stats: row, hp, maxHp: hp };
  });
}

let scene: any = null;
function battle(ver: Ver, atk: string[], def: string[]): void {
  scene?.dispose();
  document.body.innerHTML = '';
  const Ctor = (ver === 'po' ? BattlePo : BattlePrzed) as any;
  scene = new Ctor({
    attacker: side(atk, 'atk', 0xffd54a), defender: side(def, 'def', 0x4060c8),
    teren: 'Rownina', data: { units }, deploy: true, deployPlayerSide: 'atk',
  });
  scene.play(() => {});
}

/** Kadr na jedna strone (albo obie) z bliska; zwraca pozycje i obroty zetonow. */
function frame(which: 'atk' | 'def' | 'obie', dist: number, zGory = false): unknown[] {
  const groups = (scene.scene.children as THREE.Object3D[]).filter((o) => o.type === 'Group' && o.userData['mats']);
  const xs = groups.map((g) => g.position.x);
  const mid = (Math.min(...xs) + Math.max(...xs)) / 2;
  const sel = groups.filter((g) => which === 'obie' || (which === 'atk' ? g.position.x < mid : g.position.x > mid));
  const c = sel.reduce((a, g) => a.add(g.position), new THREE.Vector3()).divideScalar(Math.max(1, sel.length));
  scene.camTarget.copy(c);
  if (zGory) scene.camDir.set(0, 1, 0.001).normalize();
  scene.camDistMin = 0.5;
  scene.camDist = dist; scene.camDistTarget = dist;
  scene._applyCamera();
  scene.scene.traverse((o: THREE.Object3D) => { if ((o as THREE.Sprite).isSprite) o.visible = which === 'obie'; });
  return sel.map((g) => ({ x: +g.position.x.toFixed(2), z: +g.position.z.toFixed(2), rotY: +g.rotation.y.toFixed(3) }));
}

(window as unknown as Record<string, unknown>)['H'] = { sheet, close, lineup, colors, stats, crowd, changed, ownerShare, battle, frame, UNITS };

import * as THREE from 'three';
import { MaterialContentPool } from 'GRA/render/materialContentPool';
import { mergeUnitStaticParts } from 'GRA/render/unitStaticMerge';
import { GeometryContentPool } from 'GRA/render/geometryContentPool';
import { HEX_R } from 'GRA/render/hexutil';
import { buildUnitModel } from 'GRA/render/units';
import { categoryOf } from 'GRA/units/setup';
import { SmallPartLod } from 'GRA/render/smallPartLod';
import * as K0 from 'przed:konny';
import * as C0 from 'przed:kapadokijski';
import * as W0 from 'przed:woly';
import * as K1 from 'GRA/render/braz-rydwan-konny-opus5';
import * as C1 from 'GRA/render/braz-rydwan-kapadokijski-opus5';
import * as W1 from 'GRA/render/braz-rydwan-woly-opus5';

type Build = (c: number) => THREE.Group;
const builders: Record<string, Record<string, Build>> = {
  przed: { konny: K0.buildRydwanKonnyBrazOpus5, kapadokijski: C0.buildRydwanKapadokijskiOpus5, woly: W0.buildRydwanWolyBrazOpus5 },
  po: { konny: K1.buildRydwanKonnyBrazOpus5, kapadokijski: C1.buildRydwanKapadokijskiOpus5, woly: W1.buildRydwanWolyBrazOpus5 },
};
const NAMES: Record<string, string> = { konny: 'Rydwan konny', kapadokijski: 'Rydwan Kapadokijski', woly: 'Rydwan (woły)' };
const OWNER = 0xd23b2e;

function lights(scene: THREE.Scene): void {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x88cc88, 1.05));
  const sun = new THREE.DirectionalLight(0xfffef0, 1.25); sun.position.set(60, 100, 40); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbcd4ff, 0.35); fill.position.set(-50, 60, -30); scene.add(fill);
  scene.add(new THREE.AmbientLight(0xffffff, 0.3));
}
function ground(): THREE.Mesh {
  const g = new THREE.CylinderGeometry(HEX_R * 0.98, HEX_R * 0.98, 0.08, 6);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x6fbf4a, roughness: 0.9 }));
  m.position.y = -0.043;
  return m;
}
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);

interface View { label: string; yaw: number; elev: number; dist: number; fov: number; ty: number }
const VIEWS: View[] = [
  { label: 'przod', yaw: 0, elev: 12, dist: 4.0, fov: 24, ty: 0.3 },
  { label: '3/4 przod', yaw: 40, elev: 20, dist: 4.0, fov: 24, ty: 0.3 },
  { label: 'bok', yaw: 90, elev: 8, dist: 4.0, fov: 24, ty: 0.3 },
  { label: '3/4 tyl', yaw: 222, elev: 24, dist: 4.0, fov: 24, ty: 0.3 },
  { label: 'gra 3/4 (52, blisko)', yaw: 30, elev: 52, dist: 4.0, fov: 24, ty: 0.25 },
  { label: 'gra (52, d=9) x2', yaw: 0, elev: 52, dist: 9, fov: 50, ty: 0.2 },
];

function renderView(token: THREE.Group, v: View, w: number, h: number): void {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  lights(scene);
  scene.add(ground());
  scene.add(token);
  const game = v.label.startsWith('gra (');
  const cam = new THREE.PerspectiveCamera(v.fov, game ? 1200 / 900 : w / h, 0.05, 200);
  const e = (v.elev * Math.PI) / 180, y = (v.yaw * Math.PI) / 180;
  cam.position.set(Math.sin(y) * Math.cos(e) * v.dist, v.ty + Math.sin(e) * v.dist, Math.cos(y) * Math.cos(e) * v.dist);
  cam.lookAt(0, v.ty, 0);
  renderer.setSize(game ? 1200 : w, game ? 900 : h);
  renderer.render(scene, cam);
  scene.remove(token);
}

/** Arkusz: wiersze = warianty (przed/po), kolumny = widoki. */
function sheet(key: string, which: string[], cw: number, ch: number, views = VIEWS, color = OWNER): string {
  const c = document.createElement('canvas');
  c.width = cw * views.length; c.height = ch * which.length;
  const x = c.getContext('2d')!;
  which.forEach((ver, row) => {
    const token = builders[ver]![key]!(color);
    views.forEach((v, col) => {
      renderView(token, v, cw, ch);
      const src = renderer.domElement;
      if (v.label.startsWith('gra (')) {
        x.imageSmoothingEnabled = false;
        x.drawImage(src, 600 - cw / 4, 450 - ch / 4, cw / 2, ch / 2, col * cw, row * ch, cw, ch);
        x.imageSmoothingEnabled = true;
      } else x.drawImage(src, col * cw, row * ch);
      x.fillStyle = '#000a'; x.fillRect(col * cw, row * ch, cw, 20);
      x.fillStyle = '#fff'; x.font = 'bold 13px sans-serif';
      x.fillText(`${ver === 'po' ? 'PO' : 'PRZED'} · ${NAMES[key]} · ${v.label}`, col * cw + 5, row * ch + 14);
      x.strokeStyle = '#333'; x.strokeRect(col * cw, row * ch, cw, ch);
    });
  });
  return c.toDataURL('image/png');
}

/** Kolory gracza: wiersze = kolory, kolumny = jednostki (widok 3/4 i gra). */
function colors(ver: string): string {
  const cols = [0xd23b2e, 0x2f6fe0, 0xf2c230, 0x8e44ad];
  const keys = ['konny', 'kapadokijski', 'woly'];
  const cw = 380, ch = 300;
  const c = document.createElement('canvas');
  c.width = cw * keys.length; c.height = ch * cols.length;
  const x = c.getContext('2d')!;
  cols.forEach((col, row) => keys.forEach((k, i) => {
    renderView(builders[ver]![k]!(col), { label: 'k', yaw: 30, elev: 40, dist: 3.8, fov: 24, ty: 0.25 }, cw, ch);
    x.drawImage(renderer.domElement, i * cw, row * ch);
    x.fillStyle = '#' + col.toString(16).padStart(6, '0'); x.fillRect(i * cw, row * ch, 40, 14);
  }));
  return c.toDataURL('image/png');
}

function stats(ver: string, key: string): Record<string, unknown> {
  const build = builders[ver]![key]!;
  const count = (g: THREE.Object3D) => {
    let meshes = 0, tris = 0; const geos = new Set<THREE.BufferGeometry>(), mats = new Set<THREE.Material>();
    g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; meshes++; geos.add(m.geometry); mats.add(m.material as THREE.Material); tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes['position']!.count) / 3; });
    return { meshes, tris, geos: geos.size, mats: mats.size };
  };
  const raw = build(OWNER);
  const r = count(raw);
  const b = new THREE.Box3().setFromObject(raw);
  // promien poziomy w HEX_R po wierzcholkach (obrys heksu)
  let radius = 0; const p = new THREE.Vector3(); raw.updateMatrixWorld(true);
  raw.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const a = m.geometry.attributes['position']!; for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a as THREE.BufferAttribute, i).applyMatrix4(m.matrixWorld); radius = Math.max(radius, Math.hypot(p.x, p.z)); } });
  // jak UnitRenderer._registerToken
  const tok = build(OWNER);
  const mats = (tok.userData['mats'] ?? []) as THREE.Material[];
  const geos = (tok.userData['perTokenGeos'] ?? []) as THREE.BufferGeometry[];
  new MaterialContentPool().poolOwned(tok, mats);
  mergeUnitStaticParts(tok, geos);
  new GeometryContentPool().poolOwned(tok, geos);
  const m = count(tok);
  renderView(tok, VIEWS[5]!, 330, 300);
  const calls = renderer.info.render.calls - 1, drawn = renderer.info.render.triangles - 24;
  // LOD drobnych czesci jak w grze (SmallPartLod): trojkaty rysowane z oddali (FOV 50, wys. 900 px)
  const lod: Record<string, number> = {};
  const holder = new THREE.Scene();
  holder.add(tok);
  const smallLod = new SmallPartLod();
  [8, 16, 32].forEach((dist, i) => {
    smallLod.apply([tok], holder, i + 1, dist, 50, 900);
    renderView(tok, VIEWS[5]!, 330, 300);
    lod[`trisLodD${dist}`] = renderer.info.render.triangles - 24;
    holder.add(tok);
  });
  smallLod.reset();
  holder.remove(tok);
  // sciezka gry: buildUnitModel po nazwie z units.json
  const real = buildUnitModel(categoryOf(NAMES[key]!, '', false, 'Mount'), OWNER, NAMES[key]!);
  const realCount = count(real);
  return {
    ver, jednostka: NAMES[key], meshesBuilder: r.meshes, trisBuilder: r.tris, materialy: r.mats, meshesPoScaleniu: m.meshes, drawCalls: calls, trisRysowane: drawn,
    minY: +b.min.y.toFixed(3), maxY: +b.max.y.toFixed(3), szer: +(b.max.x - b.min.x).toFixed(3), dl: +(b.max.z - b.min.z).toFixed(3), promien: +radius.toFixed(3),
    buildUnitModelMeshes: realCount.meshes, ...lod,
  };
}

/** Kolor gracza: dwa tokeny w roznych kolorach -> roznica tylko na materialach gracza; geometrie wspolne. */
function ownerCheck(ver: string, key: string): Record<string, unknown> {
  const a = builders[ver]![key]!(0x2f6fe0), b = builders[ver]![key]!(0xf2c230);
  const list = (g: THREE.Group) => { const out: THREE.Mesh[] = []; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); }); return out; };
  const la = list(a), lb = list(b);
  let sharedGeo = 0, ownerMeshes = 0;
  la.forEach((m, i) => { if (m.geometry === lb[i]!.geometry) sharedGeo++; if (!(m.material as THREE.MeshStandardMaterial).color.equals((lb[i]!.material as THREE.MeshStandardMaterial).color)) ownerMeshes++; });
  // udzial pikseli zaleznych od koloru gracza w widoku gry
  const grab = (g: THREE.Group, v: View) => { renderView(g, v, 500, 400); const gl = renderer.getContext(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
  const share = (v: View) => {
    const pa = grab(a, v), pb = grab(b, v);
    renderView(new THREE.Group(), v, 500, 400);
    const gl = renderer.getContext(); const e = new Uint8Array(pa.length); gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, e);
    let fig = 0, own = 0;
    for (let i = 0; i < pa.length; i += 4) {
      const d = Math.abs(pa[i]! - e[i]!) + Math.abs(pa[i + 1]! - e[i + 1]!) + Math.abs(pa[i + 2]! - e[i + 2]!);
      if (d > 12) fig++;
      if (Math.abs(pa[i]! - pb[i]!) + Math.abs(pa[i + 1]! - pb[i + 1]!) + Math.abs(pa[i + 2]! - pb[i + 2]!) > 30) own++;
    }
    return +(100 * own / fig).toFixed(1);
  };
  return { ver, jednostka: NAMES[key], meshe: la.length, geometrieWspolne: sharedGeo, mesheWKolorzeGracza: ownerMeshes,
    procPikseliGraczaGraPrzod: share({ label: 'k', yaw: 0, elev: 52, dist: 4, fov: 24, ty: 0.25 }),
    procPikseliGracza34Tyl: share({ label: 'k', yaw: 222, elev: 40, dist: 4, fov: 24, ty: 0.25 }) };
}

(window as unknown as Record<string, unknown>)['H'] = { sheet, colors, stats, ownerCheck, VIEWS };

import * as THREE from 'three';
import { buildUnitModel } from 'GRA/render/units';
import { buildUnitModel as buildBefore } from 'PRZED/render/units';
import { categoryOf } from 'GRA/units/setup';
import { HEX_R } from 'GRA/render/hexutil';
import units from 'GRA/../data/units.json';

const OWNER = 0xd23b2e;
function catOf(name: string): string {
  const u = (units as Array<Record<string, unknown>>).find((x) => String(x['Jednostka']) === name)!;
  return categoryOf(name, String(u['Rola (linia)'] ?? ''), u['Super-jednostka'] === 'TAK', u['Typ'] as string);
}
const make = (ver: string, n: string, c = OWNER): THREE.Group => (ver === 'przed' ? buildBefore : buildUnitModel)(catOf(n), c, n);
function lights(scene: THREE.Scene): void {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x88cc88, 1.05));
  const sun = new THREE.DirectionalLight(0xfffef0, 1.25); sun.position.set(60, 100, 40); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbcd4ff, 0.35); fill.position.set(-50, 60, -30); scene.add(fill);
  scene.add(new THREE.AmbientLight(0xffffff, 0.3));
}
function ground(): THREE.Mesh {
  const g = new THREE.CylinderGeometry(HEX_R * 0.98, HEX_R * 0.98, 0.08, 6);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x6fbf4a, roughness: 0.9 }));
  m.position.y = -0.041; return m;
}
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
function shot(tok: THREE.Group, yaw: number, elev: number, dist: number, ty: number, w: number, h: number): void {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x87ceeb); lights(scene); scene.add(ground()); scene.add(tok);
  const cam = new THREE.PerspectiveCamera(24, w / h, 0.05, 200);
  const e = (elev * Math.PI) / 180, y = (yaw * Math.PI) / 180;
  cam.position.set(Math.sin(y) * Math.cos(e) * dist, ty + Math.sin(e) * dist, Math.cos(y) * Math.cos(e) * dist);
  cam.lookAt(0, ty, 0); renderer.setSize(w, h); renderer.render(scene, cam); scene.remove(tok);
}
/** przed/po (rzedy) x jednostki*yaw (kolumny). head = zblizenie glowy. */
function sheet(names: string[], yaws: number[], head: boolean, cw: number, ch: number): string {
  const c = document.createElement('canvas'); c.width = cw * yaws.length; c.height = ch * 2 * names.length;
  const x = c.getContext('2d')!;
  names.forEach((n, ni) => ['przed', 'po'].forEach((ver, vi) => {
    const tok = make(ver, n);
    yaws.forEach((yaw, col) => {
      if (head) shot(tok, yaw, 8, cw > 700 ? 0.7 : 1.25, cw > 700 ? 0.5 : 0.52, cw, ch); else shot(tok, yaw, 8, 2.55, 0.4, cw, ch);
      const row = ni * 2 + vi;
      x.drawImage(renderer.domElement, col * cw, row * ch);
      x.fillStyle = '#000a'; x.fillRect(col * cw, row * ch, cw, 20); x.fillStyle = '#fff'; x.font = 'bold 13px sans-serif';
      x.fillText(`${ver === 'po' ? 'PO' : 'PRZED'} · ${n} · yaw ${yaw}`, col * cw + 5, row * ch + 14);
      x.strokeStyle = '#333'; x.strokeRect(col * cw, row * ch, cw, ch);
    });
  }));
  return c.toDataURL('image/png');
}
/** Kamera miniatury 1:1 z ui/unitMiniPreview.ts placeCamera(). */
function miniCam(): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);
  const vFov = (camera.fov * Math.PI) / 180;
  const dist = (0.42 / Math.sin(vFov / 2)) * 1.18;
  camera.position.set(0, 0.27 + dist * 0.18, dist); camera.lookAt(0, 0.27, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  return camera;
}
function ndc(ver: string, name: string): Record<string, unknown> {
  const cam = miniCam(); const t = make(ver, name); t.updateMatrixWorld(true);
  let maxY = -9, minY = 9, maxX = -9, minX = 9, wy = -9;
  const v = new THREE.Vector3();
  t.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const p = m.geometry.attributes['position'] as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); wy = Math.max(wy, v.y); v.project(cam);
      maxY = Math.max(maxY, v.y); minY = Math.min(minY, v.y); maxX = Math.max(maxX, v.x); minX = Math.min(minX, v.x); } });
  let tris = 0, far = 0; t.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { const d = m.geometry.drawRange; tris += d.count / 3; far += d.start / 3; } });
  return { ver, name, maxNdcY: +maxY.toFixed(3), minNdcY: +minY.toFixed(3), minNdcX: +minX.toFixed(3), maxNdcX: +maxX.toFixed(3), worldTop: +wy.toFixed(3), trisNear: tris, trisFar: far };
}
/** Miniatury 80x80 jak w grze (przed/po), powiekszone x4. */
function minis(names: string[]): string {
  const c = document.createElement('canvas'); c.width = 320 * names.length; c.height = 640; const x = c.getContext('2d')!; x.imageSmoothingEnabled = false;
  names.forEach((n, i) => ['przed', 'po'].forEach((ver, row) => {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0x87ceeb);
    scene.add(new THREE.HemisphereLight(0xd4eaff, 0x5a5040, 0.9));
    const sun = new THREE.DirectionalLight(0xfff0cc, 1.4); sun.position.set(2, 3.4, 1.4); scene.add(sun);
    const fill = new THREE.DirectionalLight(0xffffff, 0.35); fill.position.set(0, 1.2, 3); scene.add(fill);
    scene.add(make(ver, n, 0x3b7dd8));
    renderer.setSize(80, 80); renderer.render(scene, miniCam());
    x.drawImage(renderer.domElement, i * 320, row * 320, 320, 320);
    x.fillStyle = '#000a'; x.fillRect(i * 320, row * 320 + 302, 320, 18); x.fillStyle = '#fff'; x.font = 'bold 12px sans-serif';
    x.fillText(`${ver === 'po' ? 'PO' : 'PRZED'} · ${n}`, i * 320 + 5, row * 320 + 315);
    x.strokeStyle = '#333'; x.strokeRect(i * 320, row * 320, 320, 320);
  }));
  return c.toDataURL('image/png');
}
(window as unknown as Record<string, unknown>)['H'] = { sheet, ndc, minis };

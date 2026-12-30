import * as THREE from 'three';
import * as PRZED from 'przed:kamien';
import * as PO from 'GRA/render/kamien-bazowe-opus5';
import { HEX_R } from 'GRA/render/hexutil';

const SC = 0.33 * HEX_R;
const NAMES = ['Wojownik', 'Oszczepnik', 'Lucznik', 'Zwiadowca'];
const mods: Record<string, any> = { przed: PRZED, po: PO };
const make = (ver: string, n: string, col = 0x2f6fe0): THREE.Group => mods[ver]['build' + n + 'Opus5'](col);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
function lights(scene: THREE.Scene): void {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x88cc88, 1.05));
  const sun = new THREE.DirectionalLight(0xfffef0, 1.25); sun.position.set(60, 100, 40); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xbcd4ff, 0.35); fill.position.set(-50, 60, -30); scene.add(fill);
  scene.add(new THREE.AmbientLight(0xffffff, 0.3));
}
function forceFar(token: THREE.Group): void {
  token.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const far = m.geometry.drawRange.start, full = m.geometry.drawRange.count;
    m.onBeforeRender = (_r, _s, _c, g) => { (g as THREE.BufferGeometry).setDrawRange(0, far); };
    m.onAfterRender = (_r, _s, _c, g) => { (g as THREE.BufferGeometry).setDrawRange(far, full); };
  });
}
interface View { yaw: number; elev: number; dist: number; ty: number; fov?: number }
function render(token: THREE.Group, v: View, w: number, h: number): void {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x87ceeb); lights(scene); scene.add(token);
  const cam = new THREE.PerspectiveCamera(v.fov ?? 24, w / h, 0.02, 50);
  const e = v.elev * Math.PI / 180, y = v.yaw * Math.PI / 180;
  cam.position.set(Math.sin(y) * Math.cos(e) * v.dist, v.ty + Math.sin(e) * v.dist, Math.cos(y) * Math.cos(e) * v.dist);
  cam.lookAt(0, v.ty, 0);
  renderer.setSize(w, h); renderer.render(scene, cam); scene.remove(token);
}
/** Arkusz: wiersze = jednostka × wersja × siatka, kolumny = widoki. */
function sheet(units: string[], vers: string[], lods: string[], views: View[], cw: number, ch: number): string {
  const c = document.createElement('canvas');
  c.width = cw * views.length; c.height = ch * units.length * vers.length * lods.length;
  const x = c.getContext('2d')!;
  let row = 0;
  for (const n of units) for (const ver of vers) for (const lod of lods) {
    const t = make(ver, n); if (lod === 'daleka') forceFar(t);
    views.forEach((v, col) => {
      render(t, v, cw, ch); x.drawImage(renderer.domElement, col * cw, row * ch);
      x.fillStyle = '#000a'; x.fillRect(col * cw, row * ch, cw, 18); x.fillStyle = '#fff'; x.font = 'bold 12px sans-serif';
      x.fillText(`${ver} · ${n} · ${lod} · yaw ${v.yaw} elev ${v.elev}`, col * cw + 4, row * ch + 13);
      x.strokeStyle = '#333'; x.strokeRect(col * cw, row * ch, cw, ch);
    });
    row++;
  }
  return c.toDataURL('image/png');
}
/** Wsp. głowy: yaw i przesunięcie jak w rzeźbie. */
const HEAD: Record<string, { yaw: number; off: [number, number, number] }> = {
  Wojownik: { yaw: 0.24, off: [0, 0, 0] },
  Oszczepnik: { yaw: 0.16, off: [0, 0, 0] },
};
const superR = (a: number, b: number, n: number, th: number): number =>
  Math.pow(Math.pow(Math.abs(Math.sin(th)) / a, n) + Math.pow(Math.abs(Math.cos(th)) / b, n), -1 / n);
/**
 * Test ciągłości opaski: z punktów tuż nad powierzchnią opaski (zasięg `reach` j.m. na zewnątrz)
 * promień radialnie do środka; pierwsze trafienie ma być częścią opaski (kolor gracza lub lniane
 * obszycie). Trafienie w coś innego (kosmyk) = opaska przykryta / przebita w tym punkcie.
 */
function bandCheck(ver: string, n: string, lod: string, reach = 0.06): Record<string, unknown> {
  const t = make(ver, n); if (lod === 'daleka') forceFar(t);
  const meshes = t.children as THREE.Mesh[];
  for (const m of meshes) { const g = m.geometry; const dr = { ...g.drawRange }; if (lod === 'daleka') g.setDrawRange(0, dr.start); (m as any)._dr = dr; }
  t.updateMatrixWorld(true);
  const head = new THREE.Object3D(); head.position.set(0, 1.6, 0.01); head.rotation.y = HEAD[n]!.yaw;
  const hb = new THREE.Object3D(); hb.position.set(0, 0.14, 0); hb.rotation.x = -0.09; head.add(hb); head.updateMatrixWorld(true);
  for (const m of meshes) (m.material as THREE.Material).side = THREE.DoubleSide;
  const rc = new THREE.Raycaster();
  const linen = new THREE.Color(0xc7a873);
  const dbg: any[] = []; let total = 0, bad = 0; const badDeg = new Set<number>();
  for (const y of [-0.03, -0.015, 0, 0.015, 0.03]) for (let deg = 0; deg < 360; deg += 2) {
    const th = deg * Math.PI / 180;
    const r = superR(0.308, 0.29, 3.6, th);
    const o = new THREE.Vector3(Math.sin(th) * (r + reach), y, Math.cos(th) * (r + reach)).applyMatrix4(hb.matrixWorld).multiplyScalar(SC);
    const i = new THREE.Vector3(0, y, 0).applyMatrix4(hb.matrixWorld).multiplyScalar(SC);
    rc.set(o, i.sub(o).normalize());
    const hit = rc.intersectObjects(meshes, false)[0];
    total++;
    let ok = false;
    if (hit) {
      const m = hit.object as THREE.Mesh;
      if (m === meshes[1]) ok = true; // kolor gracza
      else {
        const c = m.geometry.attributes['color'] as THREE.BufferAttribute; const a = hit.face!.a;
        ok = Math.abs(c.getX(a) - linen.r) < 0.02 && Math.abs(c.getY(a) - linen.g) < 0.02 && Math.abs(c.getZ(a) - linen.b) < 0.02;
      }
    }
    if (!ok) { bad++; badDeg.add(deg); if (hit && dbg.length < 400) { const c = (hit.object as THREE.Mesh).geometry.attributes['color'] as THREE.BufferAttribute; const a = hit.face!.a; dbg.push([deg, y, +(reach - hit.distance / SC).toFixed(3), hit.object === meshes[1] ? 'team' : new THREE.Color(c.getX(a), c.getY(a), c.getZ(a)).getHexString()]); } }
  }
  for (const m of meshes) m.geometry.setDrawRange((m as any)._dr.start, (m as any)._dr.count);
  return { ver, n, lod, reach, total, bad, dbg, deg: [...badDeg].sort((a, b) => a - b).join(',') };
}
function stats(ver: string, n: string): Record<string, unknown> {
  const t = make(ver, n); let meshes = 0, full = 0, far = 0;
  t.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { meshes++; full += m.geometry.drawRange.count / 3; far += m.geometry.drawRange.start / 3; } });
  const b = new THREE.Box3().setFromObject(t);
  return { ver, n, meshes, full, far, maxY: +(b.max.y / HEX_R).toFixed(3), minY: +(b.min.y / HEX_R).toFixed(3) };
}
(window as any).H = { sheet, bandCheck, stats, SC, NAMES };

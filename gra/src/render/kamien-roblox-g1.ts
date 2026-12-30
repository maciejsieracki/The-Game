/**
 * kamien-roblox-g1.ts — zestaw narzędzi „avatar Roblox” dla 4 jednostek bazowych epoki kamienia
 * (R-WEB-GRAFIKA-KAMIEN-20261230-G1: Wojownik, Oszczepnik, Łucznik, Zwiadowca).
 *
 * Figurka jest rzeźbiona w JEDNOSTKACH MODELU (wzrost ok. 2.0, stopy na y = 0, przód = +Z,
 * lewa strona postaci = +X), a potem RAZ na typ jednostki wypiekana do dwóch geometrii:
 *   - `body`: wszystkie kolory w atrybucie `color` wierzchołków (jeden materiał, jeden draw call),
 *   - `team`: części w kolorze gracza (materiał = kolor gracza, odcienie w `color`).
 * Czyli żeton to 2 meshe (bez zależności od `mergeUnitStaticParts`, więc tak samo na mapie,
 * w bitwie i w miniaturze), a geometrie są wspólne dla wszystkich żetonów danego typu.
 *
 * LOD: figurka rzeźbiona jest dwa razy — wersja daleka (rzadsza siatka, bez drobnych
 * detali) i pełna; obie leżą w jednej geometrii (najpierw daleka). Domyślny `drawRange`
 * wskazuje pełną; gdy figurka ma na ekranie mniej niż `DETAIL_MIN_PX` pikseli wysokości,
 * na czas rysowania `drawRange` przełącza się na daleką (bez nowych draw calli).
 */
import * as THREE from 'three';
import { HEX_R } from './hexutil';

/** Skala jednostek modelu → świat (wzrost 2.0 → ok. 0.66·HEX_R, jak reszta figurek). */
export const G1_SCALE = 0.33 * HEX_R;
/** Poniżej tej wysokości figurki na ekranie (px) rysujemy wersję daleką. */
const DETAIL_MIN_PX = 105;
const FIGURE_H = 2.0 * G1_SCALE;

export const V = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

interface SculptTag { color: number; team: boolean; detail: boolean; grain: number }

export interface AddOpts {
  x?: number; y?: number; z?: number;
  rx?: number; ry?: number; rz?: number;
  s?: [number, number, number];
  /** true → drobny detal (pomijany z daleka). */
  detail?: boolean;
  /** Losowa zmienność jasności wierzchołków (skóra/futro/kamień). */
  grain?: number;
}

/** Kolor specjalny: część w kolorze gracza; `shade` mnoży kolor gracza (1 = czysty). */
export interface TeamColor { team: number }
export const TEAM: TeamColor = { team: 1 };
export const TEAM_DK: TeamColor = { team: 0.62 };

export type Col = number | TeamColor;

// ── geometria ───────────────────────────────────────────────────────────────

/** true podczas rzeźbienia wersji dalekiej (LOD): prymitywy robią rzadszą siatkę. */
let LOW = false;

/** Spawa wierzchołki o tej samej pozycji, liczy gładkie normalne, naprawia orientację. */
function weldSmooth(pos: ArrayLike<number>, index: ArrayLike<number>): THREE.BufferGeometry {
  const map = new Map<string, number>();
  const out: number[] = [];
  const remap = new Array<number>(pos.length / 3);
  for (let i = 0; i < pos.length / 3; i++) {
    const x = pos[i * 3]!, y = pos[i * 3 + 1]!, z = pos[i * 3 + 2]!;
    const k = `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;
    let j = map.get(k);
    if (j === undefined) { j = out.length / 3; out.push(x, y, z); map.set(k, j); }
    remap[i] = j;
  }
  const idx: number[] = [];
  let vol = 0;
  const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), n = V(0, 0, 0);
  for (let i = 0; i < index.length; i += 3) {
    const i0 = remap[index[i]!]!, i1 = remap[index[i + 1]!]!, i2 = remap[index[i + 2]!]!;
    if (i0 === i1 || i1 === i2 || i0 === i2) continue;
    idx.push(i0, i1, i2);
    a.fromArray(out, i0 * 3); b.fromArray(out, i1 * 3); c.fromArray(out, i2 * 3);
    vol += a.dot(n.crossVectors(b, c));
  }
  if (vol < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]!; idx[i + 1] = idx[i + 2]!; idx[i + 2] = t; }
  const nor = new Float32Array(out.length);
  for (let i = 0; i < idx.length; i += 3) {
    a.fromArray(out, idx[i]! * 3);
    b.fromArray(out, idx[i + 1]! * 3).sub(a);
    c.fromArray(out, idx[i + 2]! * 3).sub(a);
    n.crossVectors(b, c);
    for (let j = 0; j < 3; j++) {
      const v = idx[i + j]! * 3;
      nor[v] = nor[v]! + n.x; nor[v + 1] = nor[v + 1]! + n.y; nor[v + 2] = nor[v + 2]! + n.z;
    }
  }
  for (let i = 0; i < nor.length; i += 3) {
    const l = Math.hypot(nor[i]!, nor[i + 1]!, nor[i + 2]!) || 1;
    nor[i] = nor[i]! / l; nor[i + 1] = nor[i + 1]! / l; nor[i + 2] = nor[i + 2]! / l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

export interface RBoxOpts {
  /** Segmenty zaokrąglenia na narożnik (1 lub 2). */
  k?: number;
  /** Segmenty płaskie na osiach x, y, z (do deformacji). */
  mm?: [number, number, number];
  def?: (v: THREE.Vector3) => void;
}

/** Zaokrąglony box (opcjonalnie deformowany). */
export function rbox(w: number, h: number, d: number, r: number, o: RBoxOpts = {}): THREE.BufferGeometry {
  const big = Math.max(w, h, d);
  // Drobiazgi (i w wersji dalekiej wszystko poniżej 0.2 j.m.) → zwykły box (12 trójkątów).
  if (!o.def && big < (LOW ? 0.2 : 0.06)) return new THREE.BoxGeometry(w, h, d);
  const k = LOW ? 1 : (o.k ?? 1);
  const mm = (o.mm ?? [1, 1, 1]).map((q) => (LOW ? Math.ceil(q / 2) : q)) as [number, number, number];
  const nn = [2 * k + mm[0], 2 * k + mm[1], 2 * k + mm[2]];
  const sz = [w, h, d];
  const src = new THREE.BoxGeometry(w, h, d, nn[0], nn[1], nn[2]);
  const p = src.attributes['position'] as THREE.BufferAttribute;
  const out = new Float32Array(p.count * 3);
  const dir = [0, 0, 0], inn = [0, 0, 0];
  const v = V(0, 0, 0);
  const rr = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3);
  for (let i = 0; i < p.count; i++) {
    for (let a = 0; a < 3; a++) {
      const H = sz[a]! / 2;
      const q = mm[a]!;
      const j = Math.round((p.getComponent(i, a) / sz[a]! + 0.5) * nn[a]!);
      if (j <= k) { dir[a] = -Math.tan((Math.PI / 4) * (1 - j / k)); inn[a] = -(H - rr); }
      else if (j >= k + q) { dir[a] = Math.tan((Math.PI / 4) * ((j - k - q) / k)); inn[a] = H - rr; }
      else { dir[a] = 0; inn[a] = (H - rr) * ((2 * (j - k)) / q - 1); }
    }
    const l = Math.hypot(dir[0]!, dir[1]!, dir[2]!);
    v.set(inn[0]! + (rr * dir[0]!) / l, inn[1]! + (rr * dir[1]!) / l, inn[2]! + (rr * dir[2]!) / l);
    o.def?.(v);
    out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z;
  }
  const g = weldSmooth(out, src.index!.array);
  src.dispose();
  return g;
}

/** Elipsoida (opcjonalnie tylko czasza od bieguna: `cap` = kąt w radianach). */
export function ell(rx: number, ry: number, rz: number, ws = 10, hs = 7, cap = Math.PI): THREE.BufferGeometry {
  if (LOW) { ws = Math.max(5, Math.ceil(ws / 2)); hs = Math.max(3, Math.ceil(hs / 2)); }
  const src = new THREE.SphereGeometry(1, ws, hs, 0, Math.PI * 2, 0, cap);
  src.scale(rx, ry, rz);
  const g = weldSmooth((src.attributes['position'] as THREE.BufferAttribute).array, src.index!.array);
  src.dispose();
  return g;
}

export function cyl(rt: number, rb: number, h: number, seg = 10, open = false): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(rt, rb, h, LOW ? Math.max(3, Math.ceil(seg / 2)) : seg, 1, open);
}

export function cone(r: number, h: number, seg = 5): THREE.BufferGeometry {
  return new THREE.ConeGeometry(r, h, seg, 1);
}

/** Płaska bryła z wielokąta 2D (XY), grubość `depth` ku +Z (bez fazy). */
export function prism(pts: [number, number][], depth: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => { if (i) s.lineTo(x, y); else s.moveTo(x, y); });
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 1 });
}

export interface TubeOpts {
  w: number;
  t?: number;
  seg?: number;
  rad?: number;
  closed?: boolean;
  /** Mnożnik przekroju wzdłuż długości (u 0..1). */
  taper?: (u: number) => number;
  /** Stały kierunek „grubości” (t); domyślnie od punktu `c`. */
  nrm?: THREE.Vector3;
  c?: THREE.Vector3;
}

/** Rurka / wstęga o przekroju eliptycznym wzdłuż krzywej (rzemienie, kosmyki, drzewce łuku). */
export function tube(pts: THREE.Vector3[], o: TubeOpts): THREE.BufferGeometry {
  const t = o.t ?? o.w;
  const closed = o.closed ?? false;
  const seg = LOW ? Math.max(closed ? 8 : 1, Math.ceil((o.seg ?? 8) / 3)) : (o.seg ?? 8);
  const rad = LOW ? 3 : (o.rad ?? 6);
  const center = o.c ?? V(0, 0, 0);
  const cur = pts.length === 2
    ? new THREE.LineCurve3(pts[0]!, pts[1]!)
    : new THREE.CatmullRomCurve3(pts, closed);
  const P: number[] = [];
  const I: number[] = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    const p = cur.getPoint(u);
    const T = cur.getTangent(u).normalize();
    const N = o.nrm ? o.nrm.clone() : p.clone().sub(center);
    N.addScaledVector(T, -N.dot(T));
    if (N.lengthSq() < 1e-8) N.set(0, 0, 1).addScaledVector(T, -T.z);
    N.normalize();
    const S = V(0, 0, 0).crossVectors(T, N);
    const f = o.taper ? Math.max(o.taper(u), 0.03) : 1;
    for (let j = 0; j < rad; j++) {
      const a = (j / rad) * Math.PI * 2;
      const x = p.clone().addScaledVector(S, Math.cos(a) * o.w * f).addScaledVector(N, Math.sin(a) * t * f);
      P.push(x.x, x.y, x.z);
      if (i < seg) {
        const s0 = i * rad + j, s1 = i * rad + ((j + 1) % rad), z0 = s0 + rad, z1 = s1 + rad;
        I.push(s0, z0, s1, s1, z0, z1);
      }
    }
  }
  if (!closed) {
    for (const i of [0, seg]) {
      const p = cur.getPoint(i / seg);
      const z = P.length / 3;
      P.push(p.x, p.y, p.z);
      for (let j = 0; j < rad; j++) {
        const s0 = i * rad + j, s1 = i * rad + ((j + 1) % rad);
        if (i) I.push(z, s1, s0); else I.push(z, s0, s1);
      }
    }
  }
  return weldSmooth(P, I);
}

/** Promień super-elipsy (półosie a, b, wykładnik n) w kierunku kąta th (0 = +Z). */
export function superR(a: number, b: number, n: number, th: number): number {
  return Math.pow(Math.pow(Math.abs(Math.sin(th)) / a, n) + Math.pow(Math.abs(Math.cos(th)) / b, n), -1 / n);
}

export interface ShellOpts { t?: number; N?: number; R?: number; n?: number }

/**
 * Powłoka ubrania o grubości t: przekrój super-elipsy, wysokość od `bot` do `top` (mogą zależeć od kąta).
 * `size(v, th)` → [półoś X, półoś Z, dodatek promienia]; v = 0 na dole, 1 na górze.
 */
export function shell(
  size: (v: number, th: number) => [number, number, number?],
  bot: number | ((th: number) => number),
  top: number | ((th: number) => number),
  o: ShellOpts = {},
): THREE.BufferGeometry {
  const t = o.t ?? 0.02, n = o.n ?? 4.5;
  const N = LOW ? Math.max(12, Math.ceil((o.N ?? 32) / 2)) : (o.N ?? 32);
  const R = LOW ? 1 : (o.R ?? 2);
  const P: number[] = [], I: number[] = [];
  const rows = 2 * R + 2;
  for (let i = 0; i <= rows; i++) {
    const ii = i % rows, out = ii <= R, v = out ? ii / R : (rows - 1 - ii) / R;
    for (let j = 0; j <= N; j++) {
      const th = ((j % N) / N) * Math.PI * 2;
      const [a, b, e = 0] = size(v, th);
      const rd = superR(a, b, n, th) + e - (out ? 0 : t);
      const y0 = typeof bot === 'function' ? bot(th) : bot;
      const y1 = typeof top === 'function' ? top(th) : top;
      P.push(Math.sin(th) * rd, y0 + (y1 - y0) * v, Math.cos(th) * rd);
      if (i < rows && j < N) {
        const s = i * (N + 1) + j, z = s + N + 1;
        I.push(s, s + 1, z, s + 1, z + 1, z);
      }
    }
  }
  return weldSmooth(P, I);
}

// ── rzeźbiarz ───────────────────────────────────────────────────────────────

export class Sculpt {
  readonly root = new THREE.Group();
  private seed: number;
  constructor(seed = 7) { this.seed = seed; }

  /** Deterministyczny los 0..1 (ten sam model za każdym razem). */
  rnd(): number { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  rr(a: number, b: number): number { return a + (b - a) * this.rnd(); }

  grp(par: THREE.Object3D = this.root, x = 0, y = 0, z = 0, ry = 0): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    par.add(g);
    return g;
  }

  /** Układ lokalny: początek w A, +y ku B, +z wg podpowiedzi. */
  frame(par: THREE.Object3D, A: THREE.Vector3, B: THREE.Vector3, hint: THREE.Vector3): THREE.Group {
    const g = this.grp(par, A.x, A.y, A.z);
    const y = B.clone().sub(A).normalize();
    const z = hint.clone().addScaledVector(y, -hint.dot(y)).normalize();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(y, z), y, z));
    return g;
  }

  add(par: THREE.Object3D, geo: THREE.BufferGeometry, col: Col, o: AddOpts = {}): THREE.Mesh {
    const m = new THREE.Mesh(geo);
    m.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0);
    m.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
    if (o.s) m.scale.set(o.s[0], o.s[1], o.s[2]);
    const team = typeof col !== 'number';
    const tag: SculptTag = {
      color: team ? 0 : (col as number), team, detail: o.detail ?? false, grain: o.grain ?? 0,
    };
    if (team) {
      const s = Math.round(Math.min(1, (col as TeamColor).team) * 255);
      tag.color = (s << 16) | (s << 8) | s;
    }
    m.userData['sculpt'] = tag;
    par.add(m);
    return m;
  }

  tube(par: THREE.Object3D, pts: THREE.Vector3[], col: Col, o: TubeOpts & AddOpts): THREE.Mesh {
    return this.add(par, tube(pts, o), col, { detail: o.detail, grain: o.grain });
  }
}

// ── wypiek ──────────────────────────────────────────────────────────────────

export interface Baked {
  body: THREE.BufferGeometry;
  team: THREE.BufferGeometry;
  /** Liczba indeksów wersji dalekiej (prefiks) w body / team. */
  bodyFar: number;
  teamFar: number;
}

interface Bucket { pos: number[]; nor: number[]; col: number[]; idx: number[] }

function hash3(x: number, y: number, z: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Dokłada meshe jednej rzeźby (dany kubełek: kolor wierzchołków / kolor gracza) do bufora. */
function append(b: Bucket, meshes: THREE.Mesh[], team: boolean, far: boolean): void {
  const scale = new THREE.Matrix4().makeScale(G1_SCALE, G1_SCALE, G1_SCALE);
  const col = new THREE.Color();
  const v = V(0, 0, 0);
  const nm = new THREE.Matrix3();
  for (const m of meshes) {
    const tag = m.userData['sculpt'] as SculptTag;
    if (tag.team !== team || (far && tag.detail)) continue;
    const g = m.geometry;
    const p = g.attributes['position'] as THREE.BufferAttribute;
    const n = g.attributes['normal'] as THREE.BufferAttribute;
    const M = new THREE.Matrix4().multiplyMatrices(scale, m.matrixWorld);
    nm.getNormalMatrix(M);
    col.setHex(tag.color);
    const base = b.pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const f = tag.grain ? 1 + (hash3(v.x * 9, v.y * 9, v.z * 9) - 0.5) * 2 * tag.grain : 1;
      v.applyMatrix4(M);
      b.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyNormalMatrix(nm);
      b.nor.push(v.x, v.y, v.z);
      b.col.push(col.r * f, col.g * f, col.b * f);
    }
    const flip = M.determinant() < 0;
    // ExtrudeGeometry (prism) nie ma indeksu — trójkąty po kolei.
    const ix = g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i);
    for (let i = 0; i < ix.length; i += 3) {
      b.idx.push(base + ix[i]!, base + ix[i + (flip ? 2 : 1)]!, base + ix[i + (flip ? 1 : 2)]!);
    }
  }
}

function meshesOf(s: Sculpt): THREE.Mesh[] {
  s.root.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  s.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
  return meshes;
}

/** Rzeźbi (wersja daleka + pełna) i wypieka do dwóch geometrii. */
export function bake(sculpt: () => Sculpt): Baked {
  LOW = true;
  let farMeshes: THREE.Mesh[];
  try { farMeshes = meshesOf(sculpt()); } finally { LOW = false; }
  const fullMeshes = meshesOf(sculpt());
  const run = (team: boolean): { geo: THREE.BufferGeometry; far: number } => {
    const b: Bucket = { pos: [], nor: [], col: [], idx: [] };
    append(b, farMeshes, team, true);
    const far = b.idx.length;
    append(b, fullMeshes, team, false);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    geo.setIndex(b.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.idx, 1) : new THREE.Uint16BufferAttribute(b.idx, 1));
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    geo.setDrawRange(far, b.idx.length - far);
    return { geo, far };
  };
  const body = run(false);
  const team = run(true);
  for (const m of [...farMeshes, ...fullMeshes]) m.geometry.dispose();
  return { body: body.geo, team: team.geo, bodyFar: body.far, teamFar: team.far };
}

// ── LOD detali ──────────────────────────────────────────────────────────────

const _p = V(0, 0, 0);
const _c = V(0, 0, 0);
const _size = new THREE.Vector2();

/** Wysokość figurki na ekranie w px (dla kamery perspektywicznej). */
function figurePx(obj: THREE.Object3D, renderer: THREE.WebGLRenderer, camera: THREE.Camera): number {
  const cam = camera as THREE.PerspectiveCamera;
  if (!cam.isPerspectiveCamera) return Infinity;
  _p.setFromMatrixPosition(obj.matrixWorld);
  _c.setFromMatrixPosition(cam.matrixWorld);
  const dist = Math.max(1e-4, _p.distanceTo(_c));
  const h = FIGURE_H * obj.matrixWorld.getMaxScaleOnAxis();
  const target = renderer.getRenderTarget();
  const vh = target ? target.height : renderer.getDrawingBufferSize(_size).y;
  return (h * vh) / (2 * dist * Math.tan((cam.fov * Math.PI) / 360)) * cam.zoom;
}

function lodMesh(geo: THREE.BufferGeometry, mtl: THREE.Material, far: number): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mtl);
  const full = geo.index!.count - far;
  mesh.onBeforeRender = function (this: THREE.Mesh, renderer, _scene, camera, geometry) {
    if (figurePx(this, renderer, camera) < DETAIL_MIN_PX) geometry.setDrawRange(0, far);
  } as THREE.Object3D['onBeforeRender'];
  mesh.onAfterRender = function (_r, _s, _cam, geometry) {
    geometry.setDrawRange(far, full);
  } as THREE.Object3D['onAfterRender'];
  return mesh;
}

/** Żeton: 2 meshe (ciało w kolorach wierzchołków + części w kolorze gracza). */
export function buildToken(baked: Baked, ownerColor: number): THREE.Group {
  const group = new THREE.Group();
  const mBody = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.74, metalness: 0.02 });
  const mTeam = new THREE.MeshStandardMaterial({ color: ownerColor, vertexColors: true, roughness: 0.66, metalness: 0.05 });
  group.add(lodMesh(baked.body, mBody, baked.bodyFar));
  group.add(lodMesh(baked.team, mTeam, baked.teamFar));
  group.userData['mats'] = [mBody, mTeam];
  group.userData['perTokenGeos'] = [];
  return group;
}

/**
 * kamien-ksztalty-g3.ts — wspólny warsztat brył dla jednostek grupy G3
 * (R-WEB-GRAFIKA-KAMIEN-20261230-G3): Łucznik egipski, Łucznik sumeryjski,
 * Rydwan (woły). Styl avatara Roblox: zaokrąglone „klocki", gładkie
 * cieniowanie, malowana twarz z geometrii (bez tekstur).
 *
 * Zasady techniczne:
 *   - modele autorskie w jednostkach „j.a." (czubek głowy ≈ 2,0), grupa
 *     wewnętrzna skaluje je o G3_U; KORZEŃ zostaje w skali 1, bo
 *     UnitRenderer nadpisuje mu skalę (_applyCityTokenStyle),
 *   - kolor wypalany w wierzchołkach → cały żeton to 2–4 materiały; `finish`
 *     scala go już w builderze do 2–4 meshy (widok bitwy i miniatura karty
 *     nie wołają mergeUnitStaticParts),
 *   - kolor gracza = osobne materiały (`OWNER`, `OWNER_DK`) bez atrybutu color,
 *   - geometrie (także scalone) = cache modułu wołającego (perTokenGeos puste), wszystkie
 *     z atrybutami position+normal(+color) i indeksem Uint16 (jeden kubełek
 *     scalania), bez lustrzanych skal (determinant > 0).
 */

import * as THREE from 'three';
import { HEX_R } from './hexutil';
import { mergeUnitStaticParts } from './unitStaticMerge';

/** Jednostka autorska → świat (czubek głowy 2,0 j.a. ≈ 0,60·HEX_R). */
export const G3_U = 0.30 * HEX_R;

export type P3 = readonly [number, number, number];
export const vec = (p: P3): THREE.Vector3 => new THREE.Vector3(p[0], p[1], p[2]);
const UP = new THREE.Vector3(0, 1, 0);

/** Barwa części: liczba = mat, `{ metal }` = brąz/metal, OWNER/OWNER_DK = kolor gracza. */
export const OWNER = 'owner';
export const OWNER_DK = 'ownerDk';
export type Tint = number | { readonly metal: number } | typeof OWNER | typeof OWNER_DK;

/** Przepis na bryłę: klucz cache + konstruktor. */
export interface Shape { readonly key: string; readonly make: () => THREE.BufferGeometry }

/** Cache geometrii jednego modułu (konwencja singletonów z units.ts). */
export class ShapeCache {
  private readonly map = new Map<string, THREE.BufferGeometry>();
  get(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
    let g = this.map.get(key);
    if (!g) { g = make(); this.map.set(key, g); }
    return g;
  }
  dispose(): void {
    for (const g of this.map.values()) g.dispose();
    this.map.clear();
  }
}

// ── normalizacja geometrii ─────────────────────────────────────────────────
/** position + normal, indeks Uint16, bez uv i grup — jeden podpis dla scalania. */
function tidy(src: THREE.BufferGeometry): THREE.BufferGeometry {
  const pos = src.getAttribute('position') as THREE.BufferAttribute;
  if (!src.getAttribute('normal')) src.computeVertexNormals();
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos.array as ArrayLike<number>), 3));
  out.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((src.getAttribute('normal') as THREE.BufferAttribute).array as ArrayLike<number>), 3));
  const idx = src.index ? Array.from(src.index.array as ArrayLike<number>) : Array.from({ length: pos.count }, (_, i) => i);
  out.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
  return out;
}

/** Normalne uśrednione po wspólnych pozycjach (bez szwów) + naprawa nawinięcia. */
function smooth(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const ix = Array.from(g.index!.array as ArrayLike<number>);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  const mid = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) mid.add(a.fromBufferAttribute(p, i));
  mid.divideScalar(Math.max(1, p.count));
  let volume = 0;
  for (let i = 0; i < ix.length; i += 3) {
    a.fromBufferAttribute(p, ix[i]!).sub(mid);
    b.fromBufferAttribute(p, ix[i + 1]!).sub(mid);
    c.fromBufferAttribute(p, ix[i + 2]!).sub(mid);
    volume += a.dot(n.crossVectors(b, c));
  }
  if (volume < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]!; ix[i + 1] = ix[i + 2]!; ix[i + 2] = t; }
  const byKey = new Map<string, number>();
  const id = new Int32Array(p.count);
  const acc: THREE.Vector3[] = [];
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 1e4)}_${Math.round(p.getY(i) * 1e4)}_${Math.round(p.getZ(i) * 1e4)}`;
    let j = byKey.get(k);
    if (j === undefined) { j = acc.length; byKey.set(k, j); acc.push(new THREE.Vector3()); }
    id[i] = j;
  }
  for (let i = 0; i < ix.length; i += 3) {
    a.fromBufferAttribute(p, ix[i]!);
    b.fromBufferAttribute(p, ix[i + 1]!).sub(a);
    c.fromBufferAttribute(p, ix[i + 2]!).sub(a);
    n.crossVectors(b, c);
    for (let j = 0; j < 3; j++) acc[id[ix[i + j]!]!]!.add(n);
  }
  const nor = new Float32Array(p.count * 3);
  for (const v of acc) v.normalize();
  for (let i = 0; i < p.count; i++) acc[id[i]!]!.toArray(nor, i * 3);
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(ix), 1));
  return g;
}

function indexed(pos: number[], idx: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
  return smooth(g);
}

// ── przepisy brył ──────────────────────────────────────────────────────────
/** Box o zaokrąglonych krawędziach (n segmentów na ścianę → 12·n² trójkątów). */
export function rbox(w: number, h: number, d: number, r: number, seg?: number): Shape {
  const big = Math.max(w, h, d);
  const n = Math.max(2, seg ?? (big < 0.2 ? 2 : big < 0.5 ? 3 : 4));
  return {
    key: `rb:${w}:${h}:${d}:${r}:${n}`,
    make: () => {
      // drobiazgi (ściegi, paznokcie) — zwykłe pudełko, rogu i tak nie widać
      if (seg === undefined && big < 0.1) return tidy(new THREE.BoxGeometry(w, h, d));
      const rr = Math.min(r, w / 2, h / 2, d / 2);
      const g = new THREE.BoxGeometry(2, 2, 2, n, n, n);
      const p = g.getAttribute('position') as THREE.BufferAttribute;
      const nm = g.getAttribute('normal') as THREE.BufferAttribute;
      const inner = [w / 2 - rr, h / 2 - rr, d / 2 - rr];
      const v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) {
        const u = [p.getX(i), p.getY(i), p.getZ(i)];
        const c = [0, 0, 0], s = [1, 1, 1];
        for (let a = 0; a < 3; a++) {
          s[a] = u[a]! < 0 ? -1 : 1;
          const t = Math.max(0, (Math.abs(u[a]!) - 1 / n) / (1 - 1 / n));
          c[a] = s[a]! * Math.tan(t * Math.PI / 4);
        }
        v.set(c[0]!, c[1]!, c[2]!).normalize();
        p.setXYZ(i, s[0]! * inner[0]! + v.x * rr, s[1]! * inner[1]! + v.y * rr, s[2]! * inner[2]! + v.z * rr);
        nm.setXYZ(i, v.x, v.y, v.z);
      }
      return tidy(g);
    },
  };
}

/** Ostre pudełko (spoiny, listwy) — 12 trójkątów. */
export function box(w: number, h: number, d: number): Shape {
  return { key: `bx:${w}:${h}:${d}`, make: () => tidy(new THREE.BoxGeometry(w, h, d)) };
}

/** Elipsoida o półosiach rx, ry, rz. */
export function ell(rx: number, ry: number, rz: number, segW?: number, segH?: number): Shape {
  const big = Math.max(rx, ry, rz);
  const ws = segW ?? (big < 0.03 ? 6 : big < 0.07 ? 8 : 10);
  const hs = segH ?? (big < 0.03 ? 4 : big < 0.07 ? 5 : 7);
  return {
    key: `el:${rx}:${ry}:${rz}:${ws}:${hs}`,
    make: () => { const g = new THREE.SphereGeometry(1, ws, hs); g.scale(rx, ry, rz); return tidy(g); },
  };
}

/** Walec / stożek ścięty wzdłuż +Y, środek w zerze. */
export function cyl(rt: number, rb: number, h: number, seg = 10, open = false): Shape {
  return {
    key: `cy:${rt}:${rb}:${h}:${seg}:${open ? 1 : 0}`,
    make: () => tidy(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open)),
  };
}

/** Torus w płaszczyźnie XY. */
export function torus(R: number, r: number, rs = 5, ts = 16): Shape {
  return { key: `to:${R}:${r}:${rs}:${ts}`, make: () => tidy(new THREE.TorusGeometry(R, r, rs, ts)) };
}

export interface SweepOpts {
  /** półszerokość przekroju */
  w: number;
  /** półgrubość (domyślnie = w) */
  t?: number;
  seg?: number;
  rad?: number;
  /** kierunek „grubości"; bez niego liczony od punktu `c` */
  nrm?: P3;
  c?: P3;
  /** mnożniki promienia rozłożone równo po długości */
  taper?: readonly number[];
  closed?: boolean;
  /** >0: proste odcinki między punktami (bez splajnu) */
  poly?: boolean;
}

/** Kosmyk / rzemień / witka / róg: przekrój eliptyczny prowadzony po krzywej. */
export function sweep(pts: readonly P3[], o: SweepOpts): Shape {
  return {
    key: `sw:${JSON.stringify(pts)}:${JSON.stringify(o)}`,
    make: () => {
      const { w, t = o.w, closed = false, rad = 6 } = o;
      const seg = o.seg ?? Math.max(2, (pts.length - 1) * 3);
      const points = pts.map(vec);
      const curve: THREE.Curve<THREE.Vector3> = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
      const centre = o.c ? vec(o.c) : new THREE.Vector3();
      const hint = o.nrm ? vec(o.nrm) : null;
      const taperAt = (u: number): number => {
        const k = o.taper;
        if (!k || k.length === 0) return 1;
        if (k.length === 1) return k[0]!;
        const x = u * (k.length - 1);
        const i = Math.min(k.length - 2, Math.floor(x));
        return k[i]! + (k[i + 1]! - k[i]!) * (x - i);
      };
      const pos: number[] = [], idx: number[] = [];
      let prevN: THREE.Vector3 | null = null;
      for (let i = 0; i <= seg; i++) {
        const u = i / seg;
        let p: THREE.Vector3, T: THREE.Vector3;
        if (o.poly) {
          const x = u * (points.length - 1);
          const k = Math.min(points.length - 2, Math.floor(x));
          p = points[k]!.clone().lerp(points[k + 1]!, x - k);
          T = points[k + 1]!.clone().sub(points[k]!).normalize();
        } else {
          p = curve.getPoint(u);
          T = curve.getTangent(u);
        }
        const N: THREE.Vector3 = hint ? hint.clone() : prevN ? prevN.clone() : p.clone().sub(centre);
        N.addScaledVector(T, -N.dot(T));
        if (N.lengthSq() < 1e-8) N.set(0, 0, 1).addScaledVector(T, -T.z);
        if (N.lengthSq() < 1e-8) N.set(1, 0, 0).addScaledVector(T, -T.x);
        N.normalize();
        prevN = N;
        const S = new THREE.Vector3().crossVectors(T, N);
        const f = Math.max(0.04, taperAt(u));
        for (let j = 0; j < rad; j++) {
          const a = (j / rad) * Math.PI * 2;
          const q = p.clone().addScaledVector(S, Math.cos(a) * w * f).addScaledVector(N, Math.sin(a) * t * f);
          pos.push(q.x, q.y, q.z);
        }
      }
      for (let i = 0; i < seg; i++) {
        for (let j = 0; j < rad; j++) {
          const a = i * rad + j, b = i * rad + ((j + 1) % rad), c = a + rad, d = b + rad;
          idx.push(a, c, b, b, c, d);
        }
      }
      if (!closed) {
        for (const end of [0, seg]) {
          const centreIdx = pos.length / 3;
          let x = 0, y = 0, z = 0;
          for (let j = 0; j < rad; j++) { const s = (end * rad + j) * 3; x += pos[s]!; y += pos[s + 1]!; z += pos[s + 2]!; }
          pos.push(x / rad, y / rad, z / rad);
          for (let j = 0; j < rad; j++) {
            const a = end * rad + j, b = end * rad + ((j + 1) % rad);
            if (end === 0) idx.push(centreIdx, a, b); else idx.push(centreIdx, b, a);
          }
        }
      }
      return indexed(pos, idx);
    },
  };
}

/** Jeden poziom powłoki ubrania: wysokość, półoś X, półoś Z, przesunięcie Z. */
export type LoftRow = readonly [y: number, a: number, b: number, z?: number];

/**
 * Powłoka z grubością (spódnica, pas, opaska): przekroje superelipsy od dołu do
 * góry + podwinięta podszewka. `fold` = fałdy (k sztuk, głębokość amp).
 * `solid` = pełna bryła bez podszewki (skrajne wiersze o promieniu ~0).
 */
export function loft(rows: readonly LoftRow[], o: { n?: number; exp?: number; fold?: number; amp?: number; t?: number; solid?: boolean } = {}): Shape {
  return {
    key: `lf:${JSON.stringify(rows)}:${JSON.stringify(o)}`,
    make: () => {
      const { n = 28, exp = 3.2, fold = 0, amp = 0, t = 0.022 } = o;
      const outer = rows.map((r) => ({ y: r[0], a: r[1], b: r[2], z: r[3] ?? 0, amp }));
      const inner = [...rows].reverse().map((r) => ({ y: r[0], a: Math.max(0.01, r[1] - t), b: Math.max(0.01, r[2] - t), z: r[3] ?? 0, amp }));
      const all = o.solid ? outer : [...outer, ...inner, outer[0]!];
      const pos: number[] = [], idx: number[] = [];
      for (const r of all) {
        for (let j = 0; j < n; j++) {
          const th = (j / n) * Math.PI * 2;
          const s = Math.sin(th), c = Math.cos(th);
          const k = Math.pow(Math.pow(Math.abs(s), exp) + Math.pow(Math.abs(c), exp), -1 / exp);
          const f = 1 + (fold ? r.amp * Math.sin(th * fold) : 0);
          pos.push(s * k * r.a * f, r.y, r.z + c * k * r.b * f);
        }
      }
      for (let i = 0; i < all.length - 1; i++) {
        for (let j = 0; j < n; j++) {
          const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n;
          idx.push(a, b, c, b, d, c);
        }
      }
      return indexed(pos, idx);
    },
  };
}

/** Płaska wycinanka o grubości `depth` (płaszczyzna XY, środek grubości w z=0). */
export function plate(pts: readonly (readonly [number, number])[], depth: number, bevel = 0.004): Shape {
  return {
    key: `pl:${JSON.stringify(pts)}:${depth}:${bevel}`,
    make: () => {
      const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1])));
      const g = new THREE.ExtrudeGeometry(s, {
        depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 6,
      });
      g.translate(0, 0, -depth / 2);
      return tidy(g);
    },
  };
}

/** Strzępek runa / futra: łezka od nasady (y=0) w dół (y=−len). */
export function tuft(len: number, rad: number, flat = 0.55, seg = 5): Shape {
  return {
    key: `tf:${len}:${rad}:${flat}:${seg}`,
    make: () => {
      const profile: [number, number][] = [[0.002, -1], [0.55, -0.82], [1, -0.5], [0.85, -0.2], [0.45, 0]];
      const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r * rad, y * len)), seg);
      g.scale(1, 1, flat);
      return smooth(tidy(g));
    },
  };
}

/** Część sklejki: [bryła, barwa, x, y, z]. */
export type ClusterPart = readonly [Shape, number, number, number, number];

// ── model ──────────────────────────────────────────────────────────────────
export class G3Model {
  /** Grupa zwracana grze (skala 1 — nadpisywana przez UnitRenderer). */
  readonly root = new THREE.Group();
  /** Grupa autorska (j.a.). */
  readonly body = new THREE.Group();
  private readonly mats: THREE.Material[] = [];
  private matte: THREE.MeshStandardMaterial | null = null;
  private metal: THREE.MeshStandardMaterial | null = null;
  private owner: THREE.MeshStandardMaterial | null = null;
  private ownerDk: THREE.MeshStandardMaterial | null = null;

  constructor(private readonly cache: ShapeCache, private readonly ownerColor: number) {
    this.body.scale.setScalar(G3_U);
    this.root.add(this.body);
    this.root.userData['mats'] = this.mats;
    this.root.userData['perTokenGeos'] = [];
  }

  private push(p: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
    const m = new THREE.MeshStandardMaterial(p);
    this.mats.push(m);
    return m;
  }

  private material(t: Tint): THREE.MeshStandardMaterial {
    if (t === OWNER) return (this.owner ||= this.push({ color: this.ownerColor, roughness: 0.66, metalness: 0.06 }));
    if (t === OWNER_DK) {
      return (this.ownerDk ||= this.push({ color: new THREE.Color(this.ownerColor).multiplyScalar(0.55), roughness: 0.7, metalness: 0.06 }));
    }
    if (typeof t === 'number') return (this.matte ||= this.push({ vertexColors: true, roughness: 0.76, metalness: 0.02 }));
    return (this.metal ||= this.push({ vertexColors: true, roughness: 0.42, metalness: 0.55 }));
  }

  private geometry(s: Shape, t: Tint): THREE.BufferGeometry {
    const base = this.cache.get(s.key, s.make);
    if (t === OWNER || t === OWNER_DK) return base;
    const color = typeof t === 'number' ? t : t.metal;
    return this.cache.get(`${s.key}|${color}`, () => {
      const g = base.clone();
      const c = new THREE.Color(color);
      const count = g.getAttribute('position').count;
      const arr = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      return g;
    });
  }

  /**
   * Zamyka model: scala części o wspólnym materiale w jeden mesh (z tablicą
   * LOD dla SmallPartLod). Scalona geometria nie zależy od koloru gracza, więc
   * trafia do cache modułu pod kluczem `unit` — każda następna figurka tej
   * jednostki dostaje tę samą instancję (świeża kopia nie trafia na GPU).
   */
  finish(unit: string): THREE.Group {
    const { merged } = mergeUnitStaticParts(this.root, [], { appendMerged: false });
    for (const o of this.root.children) {
      const mesh = o as THREE.Mesh;
      const i = mesh.isMesh ? merged.indexOf(mesh.geometry as THREE.BufferGeometry) : -1;
      if (i < 0) continue;
      const fresh = merged[i]!;
      const shared = this.cache.get(`merged:${unit}:${i}`, () => fresh);
      if (shared !== fresh) { mesh.geometry = shared; fresh.dispose(); }
    }
    return this.root;
  }

  /** Dodaje bryłę do `parent` (pozycja + obrót Eulera). */
  add(parent: THREE.Object3D, s: Shape, t: Tint, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): THREE.Mesh {
    const mesh = new THREE.Mesh(this.geometry(s, t), this.material(t));
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    parent.add(mesh);
    return mesh;
  }

  /**
   * Kilka brył matowych o różnych barwach jako JEDNA część modelu (np. oko:
   * białko + tęczówka + źrenica). SmallPartLod chowa części wg średnicy —
   * bez sklejenia z oddali zostawały same białka bez źrenic.
   */
  cluster(parent: THREE.Object3D, parts: readonly ClusterPart[], x = 0, y = 0, z = 0): THREE.Mesh {
    const key = `cl:${parts.map(([s, c, px, py, pz]) => `${s.key}@${c}@${px},${py},${pz}`).join(';')}`;
    const geo = this.cache.get(key, () => {
      const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [];
      for (const [s, hex, px, py, pz] of parts) {
        const g = this.cache.get(s.key, s.make);
        const p = g.getAttribute('position') as THREE.BufferAttribute;
        const n = g.getAttribute('normal') as THREE.BufferAttribute;
        const c = new THREE.Color(hex);
        const base = pos.length / 3;
        for (let i = 0; i < p.count; i++) {
          pos.push(p.getX(i) + px, p.getY(i) + py, p.getZ(i) + pz);
          nor.push(n.getX(i), n.getY(i), n.getZ(i));
          col.push(c.r, c.g, c.b);
        }
        for (const i of Array.from(g.index!.array as ArrayLike<number>)) idx.push(base + i);
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      out.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
      out.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
      out.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
      return out;
    });
    const mesh = new THREE.Mesh(geo, this.material(0));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  group(parent: THREE.Object3D, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.set(rx, ry, rz, 'YXZ');
    parent.add(g);
    return g;
  }

  /** Układ na odcinku A→B: oś Y wzdłuż odcinka, oś Z możliwie ku `front`. */
  frame(parent: THREE.Object3D, A: THREE.Vector3, B: THREE.Vector3, front: P3 = [0, 0, 1]): { g: THREE.Group; len: number } {
    const y = B.clone().sub(A);
    const len = y.length();
    y.normalize();
    const z = vec(front);
    z.addScaledVector(y, -z.dot(y));
    if (z.lengthSq() < 1e-6) z.set(1, 0, 0).addScaledVector(y, -y.x);
    z.normalize();
    const x = new THREE.Vector3().crossVectors(y, z);
    const g = new THREE.Group();
    g.position.copy(A);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
    parent.add(g);
    return { g, len };
  }

  /** Kończyna: zaokrąglony klocek od A do B. */
  limb(parent: THREE.Object3D, A: THREE.Vector3, B: THREE.Vector3, w: number, d: number, t: Tint, ext = 0.05, front?: P3): THREE.Group {
    const { g, len } = this.frame(parent, A, B, front);
    this.add(g, rbox(w, +(len + 2 * ext).toFixed(3), d, Math.min(w, d) * 0.4), t, 0, len / 2, 0);
    return g;
  }

  /** Odcinek walcowy od A do B (żerdzie, drzewca, dyszel). */
  rod(parent: THREE.Object3D, A: THREE.Vector3, B: THREE.Vector3, rA: number, rB: number, t: Tint, seg = 8): THREE.Mesh {
    const v = B.clone().sub(A);
    const len = +v.length().toFixed(3);
    const mesh = this.add(parent, cyl(rB, rA, len, seg), t);
    mesh.position.copy(A).addScaledVector(v, 0.5);
    mesh.quaternion.setFromUnitVectors(UP, v.normalize());
    return mesh;
  }

  /** Bryła ustawiona osią +Y wzdłuż `dir` w punkcie `at`. */
  aim(parent: THREE.Object3D, s: Shape, t: Tint, at: THREE.Vector3, dir: THREE.Vector3, spin = 0): THREE.Mesh {
    const mesh = this.add(parent, s, t);
    mesh.position.copy(at);
    mesh.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
    if (spin) mesh.rotateY(spin);
    return mesh;
  }
}

/** Łokieć z dwóch długości (bark S → dłoń H, `pole` = w którą stronę wygiąć). */
export function elbowIK(S: THREE.Vector3, H: THREE.Vector3, pole: P3, l1: number, l2: number): THREE.Vector3 {
  const d = H.clone().sub(S);
  const dist = Math.min(d.length(), (l1 + l2) * 0.999);
  const dn = d.normalize();
  const a = (dist * dist + l1 * l1 - l2 * l2) / (2 * dist);
  const h = Math.sqrt(Math.max(l1 * l1 - a * a, 0));
  const p = vec(pole);
  p.addScaledVector(dn, -p.dot(dn)).normalize();
  return S.clone().addScaledVector(dn, a).addScaledVector(p, h);
}

// ── elementy avatara ───────────────────────────────────────────────────────
/** Gładka kończyna przez trzy stawy (A → B → C) o promieniach wzdłuż długości. */
export function tube3(A: THREE.Vector3, B: THREE.Vector3, C: THREE.Vector3, radii: readonly number[], seg = 14): Shape {
  const p = (v: THREE.Vector3): P3 => [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)];
  const w = Math.max(...radii);
  return sweep(
    [p(A), p(B.clone().lerp(A, 0.22)), p(B), p(B.clone().lerp(C, 0.22)), p(C)],
    { w, seg, rad: 10, taper: radii.map((r) => +(r / w).toFixed(3)) },
  );
}

/** Ramię: bark + jedna rura przez łokieć (dłoń dodaje `fist`). */
export function arm(m: G3Model, parent: THREE.Object3D, S: THREE.Vector3, E: THREE.Vector3, H: THREE.Vector3, skin: Tint): { fore: THREE.Group; len: number } {
  m.add(parent, ell(0.122, 0.122, 0.122, 12, 8), skin, S.x, S.y, S.z);
  m.add(parent, tube3(S, E, H, [0.108, 0.098, 0.088, 0.09, 0.07]), skin);
  const fore = m.frame(parent, E, H);
  return { fore: fore.g, len: fore.len };
}

/**
 * Pięść obejmująca drzewce: układ lokalny y = oś drzewca, z = przód knykci.
 * `thumb` = ±1 (po której stronie kciuk).
 */
export function fist(m: G3Model, g: THREE.Object3D, skin: number, skinDk: number, thumb: 1 | -1): void {
  m.add(g, rbox(0.165, 0.19, 0.11, 0.045, 3), skin, 0, 0, -0.045);
  for (let i = 0; i < 4; i++) {
    m.add(g, rbox(0.175, 0.045, 0.1, 0.02, 2), skin, 0, 0.07 - i * 0.047, 0.042);
    m.add(g, rbox(0.012, 0.028, 0.012, 0.005, 2), skinDk, -thumb * 0.048, 0.07 - i * 0.047, 0.092);
  }
  m.add(g, rbox(0.055, 0.11, 0.07, 0.026, 2), skin, thumb * 0.09, 0.052, 0.025, 0.35, 0, thumb * 0.25);
}

/** Noga z bosą stopą: biodro → kolano → kostka, stopa płasko na y = 0. */
export function leg(m: G3Model, parent: THREE.Object3D, H: P3, K: P3, A: P3, footYaw: number, skin: number, skinDk: number, toes = true): void {
  const h = vec(H), k = vec(K), a = vec(A);
  m.add(parent, tube3(h, k, a, [0.128, 0.116, 0.102, 0.11, 0.084]), skin);
  const foot = m.group(parent, a.x, 0, a.z, footYaw);
  m.add(foot, rbox(0.215, 0.115, 0.31, 0.055, toes ? 4 : 3), skin, 0, 0.0575, 0.045);
  m.add(foot, ell(0.09, 0.085, 0.095, 10, 7), skin, 0, 0.11, -0.005);
  for (let i = 0; toes && i < 4; i++) {
    const r = i === 0 ? 1.15 : 1 - i * 0.06;
    m.add(foot, rbox(+(0.05 * r).toFixed(3), +(0.062 * r).toFixed(3), +(0.085 * r).toFixed(3), 0.022, 2), skin, -0.075 + i * 0.05, 0.035, 0.21 - i * 0.008);
    m.add(foot, rbox(0.026, 0.008, 0.026, 0.004), skinDk, -0.075 + i * 0.05, 0.064 - i * 0.002, 0.228 - i * 0.008);
  }
}

export interface FaceSpec {
  skin: number; skinDk: number; lip: number; iris: number; line: number; brow: number;
  /** skala oczu i grubość brwi */
  eye: number; browW: number;
  /** kreska kohlu wyciągnięta ku skroni */
  kohl?: boolean;
  /** zrośnięte brwi (plastyka wczesnodynastyczna) */
  joined?: boolean;
  smile: number;
}

/** Ogolona czaszka: krągła kopuła o przekroju głowy, przykrywa jej naroża. */
export function shavedDome(m: G3Model, head: THREE.Object3D, tint: Tint, seg = 28): void {
  m.add(head, loft([
    [0.13, 0.314, 0.284], [0.21, 0.313, 0.283], [0.265, 0.29, 0.262], [0.31, 0.235, 0.213], [0.338, 0.14, 0.128], [0.348, 0.001, 0.001],
  ], { n: seg, exp: 3.2, solid: true }), tint);
}

/** Twarz z geometrii na froncie głowy (płaszczyzna z = `fz`). */
export function face(m: G3Model, head: THREE.Object3D, f: FaceSpec, fz = 0.28): void {
  const e = f.eye;
  const WHITE = 0xfbf6ea;
  for (const s of [-1, 1] as const) {
    const ex = s * 0.128;
    m.cluster(head, [
      [ell(0.074 * e, 0.058 * e, 0.014), f.line, 0, 0.004, -0.008],
      [ell(0.063 * e, 0.047 * e, 0.016, 10, 6), WHITE, 0, 0, -0.002],
      [ell(0.034 * e, 0.04 * e, 0.012, 8, 6), f.iris, -s * 0.008, -0.002, 0.01],
      [ell(0.018 * e, 0.023 * e, 0.009, 8, 4), 0x0c0806, -s * 0.008, -0.002, 0.019],
      [ell(0.011, 0.013, 0.006, 6, 4), 0xffffff, -s * 0.008 + 0.014, 0.018 * e, 0.026],
    ], ex, 0, fz);
    // powieka górna
    m.add(head, sweep([
      [ex - 0.066 * e, 0.014, fz + 0.002], [ex - 0.02, 0.05 * e, fz + 0.018], [ex + 0.03, 0.048 * e, fz + 0.016], [ex + 0.068 * e, 0.012, fz - 0.002],
    ], { w: 0.011, t: 0.009, seg: 9, rad: 5, nrm: [0, 0, 1], taper: [0.6, 1.1, 0.7] }), f.line);
    if (f.kohl) {
      m.add(head, sweep([[s * 0.185, 0.008, fz - 0.002], [s * 0.225, 0.004, fz - 0.012], [s * 0.266, 0.016, fz - 0.05]],
        { w: 0.012, t: 0.008, seg: 6, rad: 5, nrm: [0, 0, 1], taper: [1, 0.8, 0.35] }), f.line);
    }
    const inner = f.joined ? 0.008 : 0.04;
    m.add(head, sweep([
      [s * inner, f.joined ? 0.078 : 0.074, fz + 0.008], [s * 0.11, 0.108, fz + 0.012], [s * 0.21, 0.088, fz - 0.014],
    ], { w: f.browW, t: 0.015, seg: 8, rad: 6, nrm: [0, 0, 1], taper: [0.9, 1.05, 0.45] }), f.brow);
    m.add(head, ell(0.034, 0.022, 0.006, 10, 5), f.skinDk, s * 0.19, -0.082, fz - 0.014);
    // ucho
    m.add(head, rbox(0.055, 0.12, 0.085, 0.025, 3), f.skin, s * 0.312, -0.015, -0.005);
    m.add(head, ell(0.012, 0.035, 0.022, 8, 5), f.skinDk, s * 0.34, -0.015, 0.002);
  }
  if (f.joined) m.add(head, ell(0.024, 0.016, 0.012, 8, 5), f.brow, 0, 0.078, fz + 0.006);
  // nos
  m.add(head, rbox(0.058, 0.098, 0.052, 0.025, 4), f.skin, 0, -0.048, fz + 0.006, -0.12);
  m.add(head, ell(0.047, 0.026, 0.028, 10, 6), f.skin, 0, -0.084, fz + 0.01);
  // usta
  const sm = f.smile;
  m.add(head, sweep([[-0.082, -0.148 + sm, fz - 0.002], [-0.03, -0.158, fz + 0.012], [0.035, -0.156, fz + 0.012], [0.086, -0.142 + sm * 1.3, fz - 0.002]],
    { w: 0.012, t: 0.012, seg: 10, rad: 6, nrm: [0, 0, 1], taper: [0.5, 1, 1, 0.5] }), f.line);
  m.add(head, sweep([[-0.052, -0.173, fz + 0.002], [0, -0.182, fz + 0.012], [0.056, -0.171, fz + 0.002]],
    { w: 0.013, t: 0.012, seg: 7, rad: 6, nrm: [0, 0, 1], taper: [0.5, 1, 0.5] }), f.lip);
}

// ── tułów ──────────────────────────────────────────────────────────────────
/** Przekroje tułowia: [y, półoś X, półoś Z] — też do kładzenia rzemieni. */
export type Torso = readonly (readonly [number, number, number])[];
const EXP = 3.2;

/** Punkt na powierzchni tułowia (strona +1 przód, −1 tył) odsunięty o `off`. */
export function onTorso(t: Torso, x: number, y: number, side: 1 | -1, off = 0.014): P3 {
  let i = 0;
  while (i < t.length - 2 && y > t[i + 1]![0]) i++;
  const p = t[i]!, q = t[i + 1]!;
  const k = Math.min(1, Math.max(0, (y - p[0]) / (q[0] - p[0])));
  const a = p[1] + (q[1] - p[1]) * k, b = p[2] + (q[2] - p[2]) * k;
  const z = b * Math.pow(Math.max(0.02, 1 - Math.pow(Math.min(0.99, Math.abs(x) / a), EXP)), 1 / EXP);
  return [+x.toFixed(3), +y.toFixed(3), +(side * (z + off)).toFixed(3)];
}

/** Tułów nagi (klocek o zaokrąglonych krawędziach) + szyja + rzeźba piersi. */
export function torso(m: G3Model, up: THREE.Object3D, t: Torso, skin: number, skinDk: number, seg = 32, relief = true): void {
  const rows: LoftRow[] = [[t[0]![0] - 0.04, 0.02, 0.02], ...t.map((r) => [r[0], r[1], r[2]] as LoftRow), [1.405, 0.02, 0.02]];
  m.add(up, loft(rows, { n: seg, exp: EXP, solid: true }), skin);
  m.add(up, ell(0.118, 0.1, 0.11, 12, 8), skin, 0, 1.4, 0);
  for (const s of [-1, 1] as const) {
    m.add(up, ell(0.135, 0.085, 0.04, 12, 8), skin, s * 0.125, 1.215, t[3]![2] - 0.028, 0, s * 0.16, s * 0.06);
    if (!relief) continue; // łopatki i brzuch zasłonięte pasami
    m.add(up, ell(0.09, 0.13, 0.035, 10, 7), skin, s * 0.12, 1.2, -(t[3]![2] - 0.024), 0, -s * 0.2, -s * 0.2);
    for (let i = 0; i < 2; i++) m.add(up, ell(0.056, 0.04, 0.018, 10, 6), skin, s * 0.062, 1.085 - i * 0.078, t[1]![2] - 0.008 + (1 - i) * 0.008);
  }
  m.add(up, ell(0.012, 0.018, 0.008, 8, 5), skinDk, ...onTorso(t, 0, 0.99, 1, 0.001));
}

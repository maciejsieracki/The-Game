/**
 * kamien-avatar-g2.ts — wspólne klocki „avatar Roblox” dla jednostek epoki
 * kamienia grupy G2 (R-WEB-GRAFIKA-KAMIEN-20261230-G2): Chaska, Estólica,
 * Oszczepnik Zulu i Taran.
 *
 * Styl wg wzorca wojownika: zaokrąglone bryły z gładkim cieniowaniem, malowana
 * geometrią twarz, włosy/futro jako osobne kosmyki, ubranie jako warstwa
 * z grubością. Zero tekstur (materiały muszą trafiać do MaterialContentPool),
 * każda geometria jest indeksowana i ma tylko atrybuty position+normal, więc
 * `mergeUnitStaticParts` scala cały żeton do jednego meshu na materiał — robi
 * to już `finishUnit` w builderze, więc także scena bitwy (która sama nie
 * scala) dostaje kilkanaście draw calli na figurę zamiast kilkuset.
 *
 * Układ jednostek: przód = +Z, góra = +Y, LEWA ręka = +X (tarcza), PRAWA = -X
 * (broń), stopy na y = 0. Wymiary w jednostkach świata (HEX_R = 1).
 */
import * as THREE from 'three';
import { HEX_R } from './hexutil';
import { mergeUnitStaticParts } from './unitStaticMerge';

export type V3 = [number, number, number];

export const v3 = (p: V3): THREE.Vector3 => new THREE.Vector3(p[0], p[1], p[2]);
const UP = new THREE.Vector3(0, 1, 0);

// ── wymiary sylwetki (w HEX_R) ─────────────────────────────────────────────
export const AV = {
  hipY: 0.205 * HEX_R,
  torsoBot: 0.185 * HEX_R,
  torsoTop: 0.385 * HEX_R,
  torsoW: 0.190 * HEX_R,
  torsoD: 0.118 * HEX_R,
  headW: 0.214 * HEX_R,
  headH: 0.196 * HEX_R,
  headD: 0.188 * HEX_R,
  headY: 0.487 * HEX_R,
  shoulderX: 0.122 * HEX_R,
  shoulderY: 0.350 * HEX_R,
  upArm: 0.092 * HEX_R,
  foreArm: 0.088 * HEX_R,
} as const;

// ── materiały: jeden materiał na barwę ─────────────────────────────────────
export class Palette {
  readonly mats: THREE.Material[] = [];
  private readonly by = new Map<number, THREE.MeshStandardMaterial>();

  /** Jeden materiał na barwę (chropowatość z pierwszego użycia). */
  m(color: number, roughness = 0.78, metalness = 0.02): THREE.MeshStandardMaterial {
    let mat = this.by.get(color);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({ color, roughness, metalness });
      this.by.set(color, mat);
      this.mats.push(mat);
    }
    return mat;
  }
}

// ── geometrie (singletony modułu jednostki) ────────────────────────────────
function indexedPN(g: THREE.BufferGeometry): THREE.BufferGeometry {
  g.deleteAttribute('uv');
  if (!g.index) {
    const n = g.attributes['position']!.count;
    const idx: number[] = [];
    for (let i = 0; i < n; i++) idx.push(i);
    g.setIndex(idx);
  }
  return g;
}

function fromArrays(pos: number[], nor: number[], idx: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/** Zaokrąglony prostopadłościan; `tt`/`tb` = zwężenie przekroju u góry/dołu. */
function roundedBoxGeo(
  w: number, h: number, d: number, r: number, seg: number, tt: number, tb: number,
): THREE.BufferGeometry {
  const half = [w / 2, h / 2, d / 2];
  r = Math.min(r, half[0]!, half[1]!, half[2]!);
  const samples = half.map((hf) => {
    const inner = hf - r;
    const out: number[] = [];
    for (let i = seg; i >= 0; i--) out.push(-inner - r * Math.tan((Math.PI / 4) * (i / seg)));
    for (let i = 0; i <= seg; i++) out.push(inner + r * Math.tan((Math.PI / 4) * (i / seg)));
    return out;
  });
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  const p = [0, 0, 0], c = [0, 0, 0], n = [0, 0, 0];
  const dk = (tt - tb) / h;
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3, v = (a + 2) % 3;
    const U = samples[u]!, V = samples[v]!;
    for (const s of [-1, 1]) {
      const base = pos.length / 3;
      for (let j = 0; j < V.length; j++) {
        for (let i = 0; i < U.length; i++) {
          p[a] = s * half[a]!; p[u] = U[i]!; p[v] = V[j]!;
          let len = 0;
          for (let k = 0; k < 3; k++) {
            const lim = half[k]! - r;
            c[k] = Math.max(-lim, Math.min(lim, p[k]!));
            n[k] = p[k]! - c[k]!;
            len += n[k]! * n[k]!;
          }
          len = Math.sqrt(len) || 1;
          for (let k = 0; k < 3; k++) n[k] = n[k]! / len;
          const x = c[0]! + n[0]! * r, y = c[1]! + n[1]! * r, z = c[2]! + n[2]! * r;
          const sc = tb + dk * (y + h / 2);
          pos.push(x * sc, y, z * sc);
          const nx = n[0]! / sc, nz = n[2]! / sc;
          const ny = n[1]! - (x * dk * n[0]! + z * dk * n[2]!) / sc;
          const nl = Math.hypot(nx, ny, nz) || 1;
          nor.push(nx / nl, ny / nl, nz / nl);
        }
      }
      for (let j = 0; j < V.length - 1; j++) {
        for (let i = 0; i < U.length - 1; i++) {
          const q = base + j * U.length + i;
          const q1 = q + 1, q2 = q + U.length, q3 = q2 + 1;
          if (s > 0) idx.push(q, q1, q3, q, q3, q2);
          else idx.push(q, q3, q1, q, q2, q3);
        }
      }
    }
  }
  return fromArrays(pos, nor, idx);
}

/** Rurka po krzywej (kosmyki, rzemienie, drzewca, sznury) z zaokrąglonymi końcami. */
function tubeGeo(
  pts: V3[], radius: (t: number) => number, radial: number, segs: number,
  flat: number, up: V3 | null,
): THREE.BufferGeometry {
  const curve = pts.length === 2
    ? new THREE.LineCurve3(v3(pts[0]!), v3(pts[1]!))
    : new THREE.CatmullRomCurve3(pts.map(v3));
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3();
  const prevN = new THREE.Vector3();
  const rings: { c: THREE.Vector3; t: THREE.Vector3; n: THREE.Vector3; b: THREE.Vector3; r: number }[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const c = curve.getPointAt(t);
    curve.getTangentAt(t, T);
    if (up) N.copy(v3(up));
    else if (i === 0) N.set(Math.abs(T.y) < 0.9 ? 0 : 1, Math.abs(T.y) < 0.9 ? 1 : 0, 0);
    else N.copy(prevN);
    N.addScaledVector(T, -N.dot(T));
    if (N.lengthSq() < 1e-10) N.set(1, 0, 0).addScaledVector(T, -T.x);
    N.normalize();
    prevN.copy(N);
    B.crossVectors(T, N).normalize();
    rings.push({ c, t: T.clone(), n: N.clone(), b: B.clone(), r: Math.max(radius(t), 1e-5) });
  }
  // czapeczki: dodatkowe pierścienie o mniejszym promieniu przed i za
  const first = rings[0]!, last = rings[rings.length - 1]!;
  const cap = (src: typeof first, dir: number) => ({
    c: src.c.clone().addScaledVector(src.t, dir * src.r * flat * 0.6), t: src.t, n: src.n, b: src.b, r: src.r * 0.66,
  });
  const all = [cap(first, -1), ...rings, cap(last, 1)];
  const p = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i < all.length; i++) {
    const g = all[i]!;
    for (let j = 0; j < radial; j++) {
      const a = (j / radial) * Math.PI * 2;
      const cs = Math.cos(a), sn = Math.sin(a);
      // B = szerokość, N = grubość (spłaszczenie `flat`)
      p.copy(g.c).addScaledVector(g.b, cs * g.r).addScaledVector(g.n, sn * g.r * flat);
      nn.set(0, 0, 0).addScaledVector(g.b, cs).addScaledVector(g.n, sn / flat);
      if (i === 0) nn.normalize().addScaledVector(g.t, -0.8);
      if (i === all.length - 1) nn.normalize().addScaledVector(g.t, 0.8);
      nn.normalize();
      pos.push(p.x, p.y, p.z);
      nor.push(nn.x, nn.y, nn.z);
    }
  }
  for (let i = 0; i < all.length - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const q = i * radial + j, q1 = i * radial + ((j + 1) % radial);
      const q2 = q + radial, q3 = q1 + radial;
      idx.push(q, q2, q1, q1, q2, q3);
    }
  }
  // wierzchołki zamykające
  for (const [ring, dir] of [[0, -1], [all.length - 1, 1]] as const) {
    const g = all[ring]!;
    const tip = g.c.clone().addScaledVector(g.t, dir * g.r * flat * 0.5);
    const ti = pos.length / 3;
    pos.push(tip.x, tip.y, tip.z);
    nor.push(g.t.x * dir, g.t.y * dir, g.t.z * dir);
    for (let j = 0; j < radial; j++) {
      const q = ring * radial + j, q1 = ring * radial + ((j + 1) % radial);
      if (dir < 0) idx.push(ti, q, q1);
      else idx.push(ti, q1, q);
    }
  }
  return fromArrays(pos, nor, idx);
}

function sheetGeo(nu: number, nv: number, t: number, fn: (u: number, v: number) => V3): THREE.BufferGeometry {
  const P: THREE.Vector3[] = [], N: THREE.Vector3[] = [];
  const du = new THREE.Vector3(), dv = new THREE.Vector3();
  const at = (u: number, v: number) => v3(fn(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))));
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      P.push(at(u, v));
      // normalna różnicowa; na zdegenerowanych brzegach próbkuje odrobinę do środka
      const uu = 0.002 + u * 0.996, vv = 0.01 + v * 0.98;
      du.copy(at(uu + 0.002, vv)).sub(at(uu - 0.002, vv));
      dv.copy(at(uu, vv + 0.002)).sub(at(uu, vv - 0.002));
      N.push(new THREE.Vector3().crossVectors(du, dv).normalize());
    }
  }
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  const W = nu + 1;
  for (const s of [1, -1]) {
    const base = pos.length / 3;
    for (let k = 0; k < P.length; k++) {
      const p = P[k]!, n = N[k]!;
      pos.push(p.x + n.x * s * t / 2, p.y + n.y * s * t / 2, p.z + n.z * s * t / 2);
      nor.push(n.x * s, n.y * s, n.z * s);
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const q = base + j * W + i, q1 = q + 1, q2 = q + W, q3 = q2 + 1;
        if (s > 0) idx.push(q, q1, q3, q, q3, q2);
        else idx.push(q, q3, q1, q, q2, q3);
      }
    }
  }
  // krawędź (obwód płata)
  const loop: number[] = [];
  for (let i = 0; i < nu; i++) loop.push(i);
  for (let j = 0; j < nv; j++) loop.push(j * W + nu);
  for (let i = nu; i > 0; i--) loop.push(nv * W + i);
  for (let j = nv; j > 0; j--) loop.push(j * W);
  const e = new THREE.Vector3();
  for (let k = 0; k < loop.length; k++) {
    const a = loop[k]!, b = loop[(k + 1) % loop.length]!;
    const pa = P[a]!, pb = P[b]!;
    if (pa.distanceToSquared(pb) < 1e-12) continue;
    e.crossVectors(du.copy(pb).sub(pa), N[a]!).normalize();
    const base = pos.length / 3;
    for (const [p, n] of [[pa, N[a]!], [pb, N[b]!]] as const) {
      for (const s of [1, -1]) {
        pos.push(p.x + n.x * s * t / 2, p.y + n.y * s * t / 2, p.z + n.z * s * t / 2);
        nor.push(e.x, e.y, e.z);
      }
    }
    idx.push(base, base + 1, base + 3, base, base + 3, base + 2);
  }
  return fromArrays(pos, nor, idx);
}

/** Zestaw geometrii-singletonów: ta sama bryła → ta sama instancja. */
export class Kit {
  private readonly geos = new Map<string, THREE.BufferGeometry>();

  get(key: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
    let g = this.geos.get(key);
    if (!g) { g = make(); this.geos.set(key, g); }
    return g;
  }

  /** Zaokrąglony klocek. `seg` = gęstość zaokrąglenia (1 = faza, 3–4 = gładko). */
  box(w: number, h: number, d: number, r: number, seg = 1, tt = 1, tb = 1): THREE.BufferGeometry {
    // faza do 0,0085 jest niewidoczna w grze — wystarczy ostry klocek
    if (r <= 0.0085 && seg <= 1 && tt === 1 && tb === 1) return this.flat(w, h, d);
    return this.get(`b${w},${h},${d},${r},${seg},${tt},${tb}`, () => roundedBoxGeo(w, h, d, r, seg, tt, tb));
  }

  /** Ostry prostopadłościan (drobne detale, 12 trójkątów). */
  flat(w: number, h: number, d: number): THREE.BufferGeometry {
    return this.get(`f${w},${h},${d}`, () => indexedPN(new THREE.BoxGeometry(w, h, d)));
  }

  ball(rx: number, ry: number, rz: number, ws = 10, hs = 7): THREE.BufferGeometry {
    return this.get(`s${rx},${ry},${rz},${ws},${hs}`, () => {
      const g = new THREE.SphereGeometry(1, ws, hs);
      g.scale(rx, ry, rz);
      return indexedPN(g);
    });
  }

  cyl(rt: number, rb: number, h: number, seg = 8, open = false): THREE.BufferGeometry {
    return this.get(`c${rt},${rb},${h},${seg},${open}`, () => indexedPN(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open)));
  }

  cone(r: number, h: number, seg = 6): THREE.BufferGeometry {
    return this.get(`k${r},${h},${seg}`, () => indexedPN(new THREE.ConeGeometry(r, h, seg)));
  }

  ring(r: number, t: number, rs = 5, ts = 12, arc = Math.PI * 2): THREE.BufferGeometry {
    return this.get(`t${r},${t},${rs},${ts},${arc}`, () => indexedPN(new THREE.TorusGeometry(r, t, rs, ts, arc)));
  }

  /** Bryła obrotowa; profil = [promień, y] od dołu do góry. */
  lathe(profile: [number, number][], seg = 12): THREE.BufferGeometry {
    return this.get(`l${profile.join(';')},${seg}`, () =>
      indexedPN(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg)));
  }

  /** Rurka po punktach; `r0`→`r1`, `flat` = spłaszczenie przekroju. */
  tube(pts: V3[], r0: number, r1 = r0, radial = 6, segs = 6, flat = 1, up: V3 | null = null): THREE.BufferGeometry {
    return this.get(`u${pts.join(';')},${r0},${r1},${radial},${segs},${flat},${up}`, () =>
      tubeGeo(pts, (t) => r0 + (r1 - r0) * t, radial, segs, flat, up));
  }

  /** Kosmyk: gruby w środku, ostry na końcu. */
  lock(pts: V3[], r: number, flat = 0.6, up: V3 | null = null, radial = 6, segs = 6): THREE.BufferGeometry {
    return this.get(`h${pts.join(';')},${r},${flat},${up},${radial},${segs}`, () =>
      tubeGeo(pts, (t) => r * Math.max(0.12, Math.sin(Math.PI * (0.22 + 0.76 * t))), radial, segs, flat, up));
  }

  /** Płaski wielokąt wyciągnięty w głąb (trójkątne jarzmo, postrzępiony brzeg). */
  poly(points: [number, number][], depth: number): THREE.BufferGeometry {
    return this.get(`p${points.join(';')},${depth}`, () => {
      const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
      const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
      g.translate(0, 0, -depth / 2);
      return indexedPN(g);
    });
  }

  /** Ciosany kamień (ostre ściany). */
  rock(rx: number, ry: number, rz: number): THREE.BufferGeometry {
    return this.get(`r${rx},${ry},${rz}`, () => {
      const g = new THREE.DodecahedronGeometry(1, 0);
      g.scale(rx, ry, rz);
      return indexedPN(g);
    });
  }

  /**
   * Zakrzywiony płat z grubością (peleryna, skóry, tarcza). `fn(u,v)` dla
   * u,v ∈ [0,1]; strona „lica” = kierunek ∂u × ∂v. `key` musi opisywać `fn`.
   */
  sheet(key: string, nu: number, nv: number, t: number, fn: (u: number, v: number) => V3): THREE.BufferGeometry {
    return this.get(`w${key},${nu},${nv},${t}`, () => sheetGeo(nu, nv, t, fn));
  }

  dispose(): void {
    for (const g of this.geos.values()) g.dispose();
    this.geos.clear();
  }
}

/** Nowy mesh dodany do rodzica. */
export function add(
  parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material,
  x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

/** Obraca obiekt tak, by jego oś +Y wskazywała `dir`. */
export function alignY<T extends THREE.Object3D>(o: T, dir: THREE.Vector3): T {
  const d = dir.clone().normalize();
  if (d.y < -0.9999) o.rotation.set(Math.PI, 0, 0);
  else o.quaternion.setFromUnitVectors(UP, d);
  return o;
}

export function grp(parent: THREE.Object3D, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(rx, ry, rz);
  parent.add(g);
  return g;
}

/** Zaokrąglony klocek rozpięty od A do B (kończyny, belki). */
export function bone(
  kit: Kit, parent: THREE.Object3D, mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3,
  w: number, d: number, r: number, seg = 2, taperTop = 1, over = 0,
): THREE.Mesh {
  const dir = b.clone().sub(a);
  const len = +(dir.length() + over).toFixed(5);
  const m = add(parent, kit.box(w, len, d, r, seg, taperTop, 1), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  return alignY(m, dir);
}

/** Deterministyczny generator (kosmyki, futro) — bez Math.random. */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Futro: kępki (krótkie, spłaszczone kosmyki) na powierzchni elipsoidy wokół
 * `c`. `from`..`to` = zakres kąta od bieguna (0 = czubek).
 */
export function furPatch(
  kit: Kit, parent: THREE.Object3D, mats: THREE.Material[], c: V3, radii: V3,
  count: number, size: number, seed: number, to = 1.9, droop = 0.6,
): void {
  const rand = rng(seed);
  const geo = kit.lock([[0, 0, 0], [0, size * 0.55, size * 0.14], [0, size * 1.1, 0]], size * 0.36, 0.55, [0, 0, 1], 5, 3);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const phi = Math.acos(1 - t * (1 - Math.cos(to)));
    const th = i * golden + rand() * 0.4;
    const n = new THREE.Vector3(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
    const p = new THREE.Vector3(c[0] + n.x * radii[0], c[1] + n.y * radii[1], c[2] + n.z * radii[2]);
    const dir = n.clone().multiplyScalar(0.55).add(new THREE.Vector3(0, -droop, 0)).normalize();
    const m = add(parent, geo, mats[Math.floor(rand() * mats.length)]!);
    m.position.copy(p).addScaledVector(dir, -size * 0.2);
    alignY(m, dir);
    m.scale.setScalar(0.85 + rand() * 0.35);
  }
}

/** Punkt obrysu zaokrąglonego prostokąta (połówki a×b, narożnik c), u ∈ [0,1], start z tyłu. */
export function outline(a: number, b: number, c: number, u: number): [number, number] {
  const sx = a - c, sz = b - c, q = (Math.PI / 2) * c;
  const segs = [sx, q, 2 * sz, q, 2 * sx, q, 2 * sz, q, sx];
  const total = segs.reduce((s, v) => s + v, 0);
  let d = (((u % 1) + 1) % 1) * total;
  let i = 0;
  while (i < segs.length - 1 && d > segs[i]!) { d -= segs[i]!; i++; }
  const s = Math.sin(d / c) * c, k = Math.cos(d / c) * c;
  switch (i) {
    case 0: return [d, -b];
    case 1: return [sx + s, -sz - k];
    case 2: return [a, -sz + d];
    case 3: return [sx + k, sz + s];
    case 4: return [sx - d, b];
    case 5: return [-sx - s, sz + k];
    case 6: return [-a, sz - d];
    case 7: return [-sx - k, -sz - s];
    default: return [-sx + d, -b];
  }
}

/** Opaska wokół głowy/tułowia (zaokrąglony prostokąt), środek w y=0. */
export function band(kit: Kit, a: number, b: number, c: number, h: number, t: number, nu = 26): THREE.BufferGeometry {
  return kit.sheet(`band${a},${b},${c},${h}`, nu, 1, t, (u, v) => {
    const [x, z] = outline(a, b, c, u);
    return [x, (v - 0.5) * h, z];
  });
}

/** Kopuła nad obrysem zaokrąglonego prostokąta (hełm, czupryna), podstawa w y=0. */
export function dome(kit: Kit, a: number, b: number, c: number, h: number, nu = 22, nv = 5): THREE.BufferGeometry {
  return kit.sheet(`dome${a},${b},${c},${h}`, nu, nv, 0.006, (u, v) => {
    const k = Math.max(0.02, Math.cos(v * Math.PI * 0.49));
    const [x, z] = outline(a, b, c, u);
    return [x * k, h * Math.sin(v * Math.PI * 0.5), z * k];
  });
}

/**
 * Domknięcie buildera: scala części wg materiału i ustawia `userData`.
 * `perTokenGeos` = scalone geometrie tego żetonu (zwalnia je wywołujący albo
 * `GeometryContentPool`); singletony z `Kit` zostają w module.
 */
export function finishUnit(g: THREE.Group, p: Palette): THREE.Group {
  const owned: THREE.BufferGeometry[] = [];
  g.userData['mats'] = p.mats;
  mergeUnitStaticParts(g, owned);
  g.userData['perTokenGeos'] = owned;
  return g;
}

// ═══════════════════════════════════════════════════════════════════════════
// POSTAĆ
// ═══════════════════════════════════════════════════════════════════════════

export interface FaceStyle {
  skin: THREE.Material;
  skinShade: THREE.Material;
  brow: THREE.Material;
  white: THREE.Material;
  iris: THREE.Material;
  dark: THREE.Material;
  lip: THREE.Material;
  /** true = grymas bojowy z zębami; false = lekki uśmiech. */
  grin: boolean;
  /** Połowa szerokości górnej wargi przy grymasie (domyślnie 0,038). */
  lipHalf?: number;
}

/**
 * Głowa avatara z twarzą. Zwraca grupę w środku głowy (lekko uniesiony
 * podbródek, żeby twarz była widoczna z kamery gry) — włosy i nakrycia głowy
 * dodaje się w jej układzie lokalnym.
 */
export function avatarHead(kit: Kit, parent: THREE.Object3D, f: FaceStyle, yaw = 0): THREE.Group {
  const H = AV.headH, W = AV.headW, D = AV.headD;
  const head = grp(parent, 0, AV.headY, 0.004 * HEX_R, -0.13, yaw, 0);
  add(head, kit.box(W, H, D, 0.066 * HEX_R, 3), f.skin);
  add(head, kit.box(0.07 * HEX_R, 0.05 * HEX_R, 0.07 * HEX_R, 0.02 * HEX_R, 1), f.skinShade, 0, -H * 0.53, -0.004);  // szyja
  const fz = D / 2;
  for (const s of [-1, 1]) {
    // uszy
    add(head, kit.box(0.028 * HEX_R, 0.050 * HEX_R, 0.034 * HEX_R, 0.012 * HEX_R, 2), f.skin, s * (W / 2 + 0.004), -0.004, -0.006);
    add(head, kit.ball(0.005, 0.012, 0.008, 6, 4), f.skinShade, s * (W / 2 + 0.019), -0.004, -0.004);
    // oczy: białko, tęczówka, źrenica, błysk
    const ex = s * 0.046 * HEX_R, ey = 0.006 * HEX_R;
    add(head, kit.ball(0.0270, 0.0245, 0.0070, 10, 6), f.white, ex, ey, fz - 0.0012);
    add(head, kit.ball(0.0165, 0.0180, 0.0045, 10, 6), f.iris, ex - s * 0.004, ey - 0.002, fz + 0.0050);
    add(head, kit.ball(0.0090, 0.0100, 0.0030, 8, 5), f.dark, ex - s * 0.004, ey - 0.002, fz + 0.0085);
    add(head, kit.ball(0.0050, 0.0050, 0.0025, 6, 4), f.white, ex - s * 0.004 + 0.007, ey + 0.006, fz + 0.0105);
    // powieka i brew (ściągnięta ku nasadzie nosa przy grymasie)
    add(head, kit.tube([[ex - 0.028, ey + 0.016, fz - 0.002], [ex, ey + 0.027, fz + 0.006], [ex + 0.028, ey + 0.016, fz - 0.002]], 0.0042, 0.0042, 5, 6), f.dark);
    const inner = f.grin ? 0.030 : 0.040;
    add(head, kit.tube([
      [s * 0.012, ey + inner, fz + 0.006], [s * 0.048, ey + 0.049, fz + 0.007], [s * 0.084, ey + 0.040, fz - 0.010],
    ], 0.0105, 0.0060, 6, 6, 0.75, [0, 0, 1]), f.brow);
  }
  // nos
  add(head, kit.box(0.028 * HEX_R, 0.036 * HEX_R, 0.030 * HEX_R, 0.012 * HEX_R, 2, 0.6, 1), f.skin, 0, -0.026, fz + 0.006, -0.1);
  const my = -0.062 * HEX_R;
  if (f.grin) {
    add(head, kit.box(0.066, 0.028, 0.008, 0.012, 2, 1.0, 0.72), f.dark, 0, my, fz - 0.0016);
    add(head, kit.box(0.052, 0.0095, 0.006, 0.003, 1), f.white, 0, my + 0.0065, fz + 0.0018);
    add(head, kit.box(0.034, 0.0060, 0.006, 0.002, 1), f.white, 0, my - 0.0085, fz + 0.0018);
    const lw = f.lipHalf ?? 0.038;
    add(head, kit.tube([[-lw, my + 0.018, fz - 0.001], [0, my + 0.014, fz + 0.004], [lw, my + 0.018, fz - 0.001]], 0.0042, 0.0042, 5, 6), f.lip);
    add(head, kit.tube([[-0.032, my - 0.010, fz - 0.001], [0, my - 0.018, fz + 0.003], [0.032, my - 0.010, fz - 0.001]], 0.0045, 0.0045, 5, 6), f.lip);
  } else {
    add(head, kit.tube([[-0.034, my + 0.006, fz - 0.001], [0, my - 0.008, fz + 0.004], [0.034, my + 0.006, fz - 0.001]], 0.0052, 0.0052, 5, 8), f.lip);
    add(head, kit.tube([[-0.018, my - 0.016, fz - 0.002], [0, my - 0.019, fz + 0.002], [0.018, my - 0.016, fz - 0.002]], 0.0040, 0.0040, 5, 6), f.skinShade);
  }
  return head;
}

export interface LegStyle {
  skin: THREE.Material;
  /** Materiał uda (np. krótkie spodenki); domyślnie skóra. */
  thigh?: THREE.Material;
}

/** Noga: biodro → kolano → kostka. Zwraca punkty do ozdób. */
export function avatarLeg(
  kit: Kit, parent: THREE.Object3D, st: LegStyle, hip: V3, knee: V3, ankle: V3,
): { knee: THREE.Vector3; ankle: THREE.Vector3; shin: THREE.Vector3 } {
  const h = v3(hip), k = v3(knee), a = v3(ankle);
  bone(kit, parent, st.thigh ?? st.skin, h, k, 0.074 * HEX_R, 0.078 * HEX_R, 0.028 * HEX_R, 2, 1.08, 0.028);
  add(parent, kit.ball(0.033, 0.033, 0.033, 8, 5), st.skin, k.x, k.y, k.z);
  bone(kit, parent, st.skin, k, a, 0.064 * HEX_R, 0.068 * HEX_R, 0.026 * HEX_R, 2, 1.12, 0.030);
  return { knee: k, ankle: a, shin: k.clone().sub(a).normalize() };
}

/** Bosa stopa z palcami (lub podstawa pod sandał) — płasko na y = 0. */
export function avatarFoot(
  kit: Kit, parent: THREE.Object3D, skin: THREE.Material, x: number, z: number, yaw: number,
  lift = 0,
): THREE.Group {
  const f = grp(parent, x, lift, z, 0, yaw, 0);
  add(f, kit.box(0.074, 0.040, 0.100, 0.019, 3, 0.92, 1), skin, 0, 0.022, 0.014);
  for (let i = 0; i < 4; i++) {
    add(f, kit.ball(0.0095, 0.0115 - i * 0.0006, 0.017, 7, 5), skin, -0.027 + i * 0.018, 0.013, 0.066 - Math.abs(i - 1) * 0.003);
  }
  return f;
}

/** Ramię 2-segmentowe (IK): bark → łokieć → nadgarstek `hand`. */
export function avatarArm(
  kit: Kit, parent: THREE.Object3D, skin: THREE.Material, shoulder: V3, hand: V3, pole: V3,
): { elbow: THREE.Vector3; hand: THREE.Vector3; fore: THREE.Vector3; upper: THREE.Vector3 } {
  const S = v3(shoulder), T = v3(hand);
  const dv = T.clone().sub(S);
  const L1 = AV.upArm, L2 = AV.foreArm;
  const dist = Math.min(dv.length(), (L1 + L2) * 0.998);
  const dn = dv.normalize();
  const end = S.clone().addScaledVector(dn, dist);
  const a = (dist * dist + L1 * L1 - L2 * L2) / (2 * dist);
  const hh = Math.sqrt(Math.max(L1 * L1 - a * a, 0));
  const pp = v3(pole).addScaledVector(dn, -v3(pole).dot(dn)).normalize();
  const E = S.clone().addScaledVector(dn, a).addScaledVector(pp, hh);
  add(parent, kit.ball(0.040, 0.040, 0.040, 9, 6), skin, S.x, S.y, S.z);
  bone(kit, parent, skin, S, E, 0.068 * HEX_R, 0.070 * HEX_R, 0.029 * HEX_R, 2, 0.94, 0.022);
  add(parent, kit.ball(0.031, 0.031, 0.031, 8, 5), skin, E.x, E.y, E.z);
  bone(kit, parent, skin, E, end, 0.062 * HEX_R, 0.064 * HEX_R, 0.026 * HEX_R, 2, 0.86, 0.016);
  return { elbow: E, hand: end, fore: end.clone().sub(E).normalize(), upper: E.clone().sub(S).normalize() };
}

/**
 * Zamknięta pięść. Lokalna oś +Y = oś trzymanego drzewca (przechodzi przez
 * środek pięści, więc broń siedzi W dłoni); +Z = strona palców.
 */
export function avatarFist(
  kit: Kit, parent: THREE.Object3D, skin: THREE.Material, shade: THREE.Material,
  pos: THREE.Vector3, axis: THREE.Vector3, forward: THREE.Vector3, thumbSide = 1,
): THREE.Group {
  const Y = axis.clone().normalize();
  const Z = forward.clone().addScaledVector(Y, -forward.dot(Y));
  if (Z.lengthSq() < 1e-8) Z.set(0, 0, 1).addScaledVector(Y, -Y.z);
  Z.normalize();
  const X = new THREE.Vector3().crossVectors(Y, Z).normalize();
  const g = new THREE.Group();
  g.position.copy(pos);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
  parent.add(g);
  add(g, kit.box(0.070, 0.064, 0.062, 0.022, 2), skin, 0, 0, -0.004);
  for (let i = 0; i < 4; i++) {
    const y = -0.0225 + i * 0.015;
    add(g, kit.tube([[-0.030, y, 0.018], [-0.006, y, 0.034], [0.018, y, 0.030], [0.030, y, 0.010]], 0.0086, 0.0076, 5, 4), i % 2 ? skin : shade);
  }
  add(g, kit.tube([[thumbSide * 0.030, -0.016, -0.004], [thumbSide * 0.034, 0.014, 0.020], [thumbSide * 0.016, 0.028, 0.032]], 0.0125, 0.0100, 6, 5), skin);
  return g;
}

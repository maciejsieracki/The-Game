/**
 * braz-rydwany-g4-wspolne.ts — wspólne bryły czterech rydwanów kulturowych
 * epoki Brązu (R-WEB-GRAFIKA-BRAZ-20261230-G4): egipskiego, sumeryjskiego,
 * mykeńskiego i Shang. Styl avatara Roblox jak F1041, warsztat
 * kamien-ksztalty-g3.ts.
 *
 * Układ autorski (j.a.; 1 j.a. = 0,30·HEX_R): PRZÓD = +Z (konie przed
 * skrzynią), Y w górę, koła i kopyta na y = 0. Korzeń modelu bez obrotu —
 * widok bitwy nadpisuje `rotation.y` korzenia, więc obrót wypalony w korzeniu
 * stawiał rydwan tyłem do wroga (naprawione w tym temacie).
 */
import * as THREE from 'three';
import {
  G3Model, OWNER, OWNER_DK, box, cyl, ell, elbowIK, face, loft, rbox, sweep,
  torso, torus, tuft, type P3, type Shape, type Tint, type Torso,
} from './kamien-ksztalty-g3';

export const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const UP = new THREE.Vector3(0, 1, 0);

/**
 * Ściana wzdłuż łamanej w planie (x, z): od `y0` do wysokości `tops[i]` w
 * punkcie i, grubość `thick`. Ostre krawędzie (osobne wierzchołki na lico).
 */
export function wall(path: readonly (readonly [number, number])[], y0: number, tops: readonly number[], thick: number): Shape {
  return {
    key: `wl:${JSON.stringify(path)}:${y0}:${JSON.stringify(tops)}:${thick}`,
    make: () => {
      const n = path.length;
      const loop: [number, number, number][][] = path.map((p, i) => {
        const a = path[Math.max(0, i - 1)]!, b = path[Math.min(n - 1, i + 1)]!;
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const l = Math.hypot(dx, dz) || 1;
        const nx = (dz / l) * thick * 0.5, nz = (-dx / l) * thick * 0.5;
        return [
          [p[0] + nx, y0, p[1] + nz], [p[0] + nx, tops[i]!, p[1] + nz],
          [p[0] - nx, tops[i]!, p[1] - nz], [p[0] - nx, y0, p[1] - nz],
        ];
      });
      const pos: number[] = [], idx: number[] = [];
      const push = (p: [number, number, number]): number => { pos.push(p[0], p[1], p[2]); return pos.length / 3 - 1; };
      for (let k = 0; k < 4; k++) {
        const ids = loop.map((l) => [push(l[k]!), push(l[(k + 1) % 4]!)]);
        for (let i = 0; i < n - 1; i++) {
          const A = ids[i]![0]!, B = ids[i]![1]!, C = ids[i + 1]![0]!, D = ids[i + 1]![1]!;
          idx.push(A, C, B, B, C, D);
        }
      }
      for (const [i, flip] of [[0, false], [n - 1, true]] as [number, boolean][]) {
        const q = loop[i]!.map(push);
        if (flip) idx.push(q[0]!, q[2]!, q[1]!, q[0]!, q[3]!, q[2]!);
        else idx.push(q[0]!, q[1]!, q[2]!, q[0]!, q[2]!, q[3]!);
      }
      // nawinięcie na zewnątrz (znak objętości)
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      let vol = 0;
      for (let i = 0; i < idx.length; i += 3) {
        a.fromArray(pos, idx[i]! * 3); b.fromArray(pos, idx[i + 1]! * 3); c.fromArray(pos, idx[i + 2]! * 3);
        vol += a.dot(b.cross(c));
      }
      if (vol < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]!; idx[i + 1] = idx[i + 2]!; idx[i + 2] = t; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
      g.computeVertexNormals();
      return g;
    },
  };
}

// ── koła ──────────────────────────────────────────────────────────────────
export interface SpokedWheel {
  R: number; spokes: number;
  rim: number; tire: number; spoke: number; hub: number; cap: number;
  /** grubość szprychy i obręczy */
  sw?: number; rw?: number;
}

/** Koło szprychowe w płaszczyźnie YZ (oś = X), środek w (x, R, z). */
export function spokedWheel(m: G3Model, x: number, z: number, o: SpokedWheel, spin: number): void {
  const side = x > 0 ? 1 : -1;
  const g = m.group(m.body, x, o.R, z, 0, spin);
  const rw = o.rw ?? 0.032, sw = o.sw ?? 0.024;
  m.add(g, torus(+(o.R - rw).toFixed(3), rw, 4, 22), o.tire, 0, 0, 0, 0, Math.PI / 2);
  m.add(g, torus(+(o.R - rw * 2.1).toFixed(3), +(rw * 0.7).toFixed(3), 3, 22), o.rim, 0, 0, 0, 0, Math.PI / 2);
  const r1 = o.R - rw * 2.1;
  for (let i = 0; i < o.spokes; i++) {
    const a = (i / o.spokes) * Math.PI * 2;
    m.rod(g, v(0, Math.cos(a) * 0.05, Math.sin(a) * 0.05), v(0, +(Math.cos(a) * r1).toFixed(3), +(Math.sin(a) * r1).toFixed(3)), sw, +(sw * 0.8).toFixed(3), o.spoke, 5);
  }
  m.add(g, cyl(0.07, 0.07, 0.14, 12), o.hub, 0, 0, 0, 0, 0, Math.PI / 2);
  m.add(g, torus(0.058, 0.016, 4, 14), { metal: o.cap }, side * 0.074, 0, 0, 0, Math.PI / 2);
  m.add(g, ell(0.04, 0.038, 0.038, 10, 6), { metal: o.cap }, side * 0.085, 0, 0);
  m.add(g, rbox(0.02, 0.1, 0.024, 0.008, 2), o.hub, side * 0.11, 0, 0, 0.6);
}

// ── zaprzęg ───────────────────────────────────────────────────────────────
export interface EquidSpec {
  x: number; z: number; s: number;
  body: number; belly: number; dk: number; muzzle: number; mane: number;
  onager?: boolean;
  /** grzywa w pęczkach (freski mykeńskie) */
  knots?: boolean;
  /** pióropusz (Egipt) */
  plume?: boolean;
  /** brązowa maska na łbie (Shang) */
  mask?: number;
  strap: number;
  metal: number;
  /** krok nóg: przesunięcia kopyt w Z (przód lewa/prawa, tył lewa/prawa) */
  step?: readonly [number, number, number, number];
}

export interface EquidPoints { bitL: THREE.Vector3; bitR: THREE.Vector3; withers: THREE.Vector3 }

/** Koń / onager w klockowym stylu; lokalnie tułów wokół z = 0, przód +Z. */
export function equid(m: G3Model, o: EquidSpec): EquidPoints {
  const g = m.group(m.body, o.x, 0, o.z);
  g.scale.setScalar(o.s);
  const wide = o.onager ? 0.27 : 0.3;
  // tułów, pierś, brzuch, zad
  m.add(g, rbox(wide, 0.38, 0.72, 0.15, 4), o.body, 0, 0.77, 0);
  m.add(g, ell(wide * 0.52, 0.2, 0.2, 9, 6), o.body, 0, 0.79, 0.25);
  m.add(g, ell(wide * 0.56, 0.2, 0.2, 9, 6), o.body, 0, 0.82, -0.26);
  m.add(g, ell(wide * 0.46, 0.12, 0.3, 9, 6), o.belly, 0, 0.66, 0);
  // nogi z kopytami
  const step = o.step ?? [0.09, -0.02, -0.05, 0.05];
  ([[-1, 0.27, step[0]], [1, 0.27, step[1]], [-1, -0.27, step[2]], [1, -0.27, step[3]]] as [number, number, number][])
    .forEach(([s, lz, st]) => {
      const lx = s * wide * 0.3;
      const rear = lz < 0;
      m.add(g, limbTube(v(lx, 0.73, lz), v(lx, 0.39, lz + st * 0.35 + (rear ? -0.07 : 0.03)), v(lx, 0.09, lz + st), [0.092, 0.042, 0.038], 7, 6), o.body);
      m.add(g, rbox(0.095, 0.085, 0.11, 0.03, 2), 0x241a12, lx, 0.043, lz + st + 0.012);
      if (o.onager) m.add(g, torus(0.042, 0.01, 4, 10), o.belly, lx, 0.14, lz + st, Math.PI / 2);
    });
  // szyja i łeb
  m.add(g, sweep([[0, 0.83, 0.27], [0, 1.02, 0.42], [0, 1.2, 0.5]], { w: 0.085, t: 0.13, seg: 6, rad: 8, nrm: [0, -0.6, 0.8], taper: [1.15, 0.9, 0.72] }), o.body);
  const h = m.group(g, 0, 1.24, 0.54, 0, 0.55);
  m.add(h, rbox(0.17, 0.18, 0.2, 0.07, 2), o.body, 0, 0, 0.02);
  m.add(h, rbox(0.125, 0.13, 0.2, 0.05, 2), o.body, 0, -0.025, 0.16);
  m.add(h, rbox(0.132, 0.118, 0.09, 0.04, 2), o.muzzle, 0, -0.033, 0.25);
  for (const s of [-1, 1] as const) {
    m.add(h, ell(0.016, 0.014, 0.008, 6, 4), 0x140c08, s * 0.035, -0.012, 0.296);
    m.cluster(h, [
      [ell(0.014, 0.032, 0.034, 6, 4), 0xf6f0e2, 0, 0, 0],
      [ell(0.01, 0.022, 0.022, 6, 4), 0x1a100a, s * 0.008, -0.002, 0.004],
      [ell(0.005, 0.007, 0.007, 6, 4), 0xffffff, s * 0.017, 0.01, 0.014],
    ], s * 0.082, 0.028, 0.055);
    const ear = o.onager ? 0.19 : 0.11;
    m.add(h, sweep([[s * 0.055, 0.075, -0.05], [s * 0.075, 0.075 + ear * 0.55, -0.062], [s * 0.092, 0.075 + ear, -0.07]], { w: 0.032, t: 0.016, seg: 4, rad: 5, nrm: [0, 0, 1], taper: [0.9, 1.05, 0.12] }), o.body);
    // uzda: pasek policzkowy i pierścień wędzidła
    m.add(h, sweep([[s * 0.09, 0.075, -0.035], [s * 0.095, 0.01, 0.06], [s * 0.078, -0.045, 0.2]], { w: 0.012, t: 0.008, seg: 4, rad: 4, nrm: [s, 0, 0] }), o.strap);
    m.add(h, torus(0.022, 0.006, 3, 8), { metal: o.metal }, s * 0.079, -0.05, 0.205, 0, Math.PI / 2);
  }
  m.add(h, loft([[-0.012, 0.07, 0.072], [0.012, 0.07, 0.072]], { n: 10, exp: 3, t: 0.01 }), o.strap, 0, -0.028, 0.2, Math.PI / 2);
  m.add(h, rbox(0.19, 0.022, 0.022, 0.008, 2), o.strap, 0, 0.07, 0.07);
  if (o.mask !== undefined) {
    m.add(h, rbox(0.11, 0.028, 0.2, 0.012, 2), { metal: o.mask }, 0, 0.096, 0.03);
    m.add(h, rbox(0.07, 0.024, 0.16, 0.01, 2), { metal: o.mask }, 0, 0.046, 0.17, 0.12);
    for (const s of [-1, 1]) m.add(h, ell(0.014, 0.03, 0.03, 8, 5), { metal: o.mask }, s * 0.09, 0.075, 0.015);
    m.add(h, ell(0.03, 0.018, 0.03, 8, 5), 0x8c2418, 0, 0.114, 0.03);
  }
  // grzywa i grzywka
  if (o.onager) {
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      m.add(g, box(0.032, 0.1, 0.07), o.mane, 0, 0.99 + t * 0.29, 0.21 + t * 0.26, -0.55);
    }
  } else if (o.knots) {
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      m.add(g, ell(0.042, 0.05, 0.042, 7, 4), o.mane, 0, 1.01 + t * 0.29, 0.22 + t * 0.27);
      m.add(g, torus(0.028, 0.008, 3, 8), OWNER, 0, 1.0 + t * 0.29, 0.228 + t * 0.268, -0.55 + Math.PI / 2);
    }
    for (const s of [-1, 1]) m.add(g, ell(0.022, 0.09, 0.03, 8, 5), o.mane, s * 0.072, 1.06, 0.34, -0.55);
  } else {
    m.add(g, sweep([[0, 0.98, 0.2], [0, 1.14, 0.35], [0, 1.31, 0.46], [0, 1.37, 0.55]], { w: 0.028, t: 0.075, seg: 8, rad: 6, nrm: [0, 0.6, -0.8], taper: [0.8, 1.1, 0.9, 0.3] }), o.mane);
    for (let i = 0; i < 4; i++) m.add(g, tuft(0.17, 0.06, 0.45), o.mane, (i % 2 ? 1 : -1) * 0.062, 1.05 + i * 0.07, 0.29 + i * 0.062, -0.25, 0, (i % 2 ? 1 : -1) * 0.18);
  }
  m.add(h, tuft(0.1, 0.035, 0.5), o.mane, 0, 0.12, 0.02, -0.9);
  // ogon
  if (o.onager) {
    m.add(g, sweep([[0, 0.9, -0.35], [0, 0.76, -0.45], [0, 0.55, -0.46]], { w: 0.025, seg: 5, rad: 5, taper: [1.2, 0.8, 0.6] }), o.body);
    m.add(g, tuft(0.19, 0.055, 0.7), o.mane, 0, 0.57, -0.46);
  } else {
    m.add(g, sweep([[0, 0.91, -0.34], [0, 0.85, -0.47], [0, 0.62, -0.53], [0, 0.37, -0.5]], { w: 0.055, seg: 9, rad: 6, taper: [0.6, 1.15, 1.0, 0.2] }), o.mane);
    m.add(g, torus(0.042, 0.012, 3, 8), OWNER, 0, 0.84, -0.475, 0.95);
  }
  if (o.plume) {
    m.add(h, cyl(0.022, 0.03, 0.07, 8), { metal: o.metal }, 0, 0.12, -0.035);
    ([[-0.45, OWNER], [0, 0xf4eeda], [0.45, OWNER]] as [number, Tint][]).forEach(([a, t]) => {
      m.add(h, ell(0.026, 0.13, 0.05, 8, 7), t, Math.sin(a) * 0.1, 0.14 + Math.cos(a) * 0.12, -0.05 - Math.abs(a) * 0.02, -0.35, 0, -a);
    });
  }
  // czaprak w kolorze gracza, popręg i napierśnik
  m.add(g, loft([[-0.19, wide * 0.5 + 0.014, 0.204], [0.19, wide * 0.5 + 0.014, 0.204]], { n: 16, exp: 3.6, t: 0.022 }), OWNER, 0, 0.775, -0.03, Math.PI / 2);
  for (const z of [-0.24, 0.18]) m.add(g, loft([[-0.018, wide * 0.5 + 0.022, 0.212], [0.018, wide * 0.5 + 0.022, 0.212]], { n: 12, exp: 3.6, t: 0.014 }), OWNER_DK, 0, 0.775, z, Math.PI / 2);
  m.add(g, sweep([[-wide * 0.5, 0.86, 0.2], [-0.11, 0.76, 0.38], [0, 0.73, 0.415], [0.11, 0.76, 0.38], [wide * 0.5, 0.86, 0.2]], { w: 0.028, t: 0.012, seg: 8, rad: 4, nrm: [0, 0, 1] }), o.strap);
  m.add(g, ell(0.044, 0.05, 0.016, 8, 5), { metal: o.metal }, 0, 0.735, 0.428);

  const W = (p: THREE.Vector3): THREE.Vector3 => p.clone().multiplyScalar(o.s).add(v(o.x, 0, o.z));
  const headQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.55, 0, 0, 'YXZ'));
  const bit = (s: number): THREE.Vector3 => W(v(s * 0.082, -0.05, 0.205).applyQuaternion(headQ).add(v(0, 1.24, 0.54)));
  return { bitL: bit(1), bitR: bit(-1), withers: W(v(0, 0.97, 0.17)) };
}

// ── załoga ────────────────────────────────────────────────────────────────
export interface CrewSpec {
  x: number; z: number; floor: number; s: number; ry?: number;
  skin: number; skinDk: number; lip: number; iris: number; brow: number;
  /** obie dłonie w układzie postaci (j.a. przed skalą `s`) */
  handL: P3; handR: P3;
  axisL?: P3; axisR?: P3; poleL?: P3; poleR?: P3;
  /** false: tułów w całości zakryty strojem (bez nagiej bryły pod spodem) */
  bare?: boolean;
  /** strój tułowia i bioder */
  dress?: (d: THREE.Group) => void;
  /** nakrycie głowy, włosy, broda */
  head?: (h: THREE.Group) => void;
}

export interface CrewPoints {
  /** punkt z układu postaci → układ modelu (j.a.) */
  world: (p: THREE.Vector3) => THREE.Vector3;
  dir: (p: THREE.Vector3) => THREE.Vector3;
  handL: THREE.Vector3; handR: THREE.Vector3;
}

export const TORSO: Torso = [[0.8, 0.265, 0.17], [0.94, 0.27, 0.178], [1.1, 0.305, 0.19], [1.25, 0.335, 0.19], [1.34, 0.322, 0.178], [1.385, 0.268, 0.148]];

/** Cała postać avatara stojąca w skrzyni. */
export function crew(m: G3Model, o: CrewSpec): CrewPoints {
  const d = m.group(m.body, o.x, o.floor, o.z, o.ry ?? 0);
  d.scale.setScalar(o.s);
  // nogi i stopy (w większości za burtą — uproszczone)
  for (const [s, fz] of [[1, 0.09], [-1, -0.09]] as [number, number][]) {
    m.add(d, limbTube(v(s * 0.14, 0.86, 0), v(s * 0.18, 0.5, fz * 0.8), v(s * 0.2, 0.13, fz), [0.128, 0.104, 0.084], 6, 7), o.skin);
    const foot = m.group(d, s * 0.2, 0, fz, s * 0.25);
    m.add(foot, rbox(0.215, 0.115, 0.31, 0.055, 2), o.skin, 0, 0.0575, 0.045);
  }
  if (o.bare ?? true) torso(m, d, TORSO, o.skin, o.skinDk, 16, false);
  else m.add(d, ell(0.118, 0.1, 0.11, 8, 6), o.skin, 0, 1.4, 0);
  o.dress?.(d);
  const h = m.group(d, 0, 1.715, 0.01);
  m.add(h, rbox(0.61, 0.55, 0.55, 0.18, 4), o.skin);
  face(m, h, { skin: o.skin, skinDk: o.skinDk, lip: o.lip, iris: o.iris, line: 0x15100b, brow: o.brow, eye: 1.1, browW: 0.022, smile: 0.004 }, 0.275);
  o.head?.(h);

  const hand = (sx: 1 | -1, grip: THREE.Vector3, axis: THREE.Vector3, pole: P3): void => {
    const S = v(sx * 0.39, 1.29, 0);
    const H = grip.clone().add(v(0, -0.01, -0.085));
    const E = elbowIK(S, H, pole, 0.3, 0.28);
    m.add(d, ell(0.122, 0.122, 0.122, 8, 6), o.skin, S.x, S.y, S.z);
    m.add(d, limbTube(S, E, H, [0.108, 0.09, 0.07], 8, 7), o.skin);
    const f = m.group(d, grip.x, grip.y, grip.z);
    f.quaternion.setFromUnitVectors(UP, axis.clone().normalize());
    // pięść: śródręcze, złożone palce (rowki) i kciuk
    m.add(f, rbox(0.165, 0.19, 0.11, 0.045, 2), o.skin, 0, 0, -0.045);
    m.add(f, rbox(0.175, 0.18, 0.1, 0.035, 2), o.skin, 0, 0, 0.042);
    for (let i = 0; i < 3; i++) m.add(f, box(0.177, 0.008, 0.012), o.skinDk, 0, 0.045 - i * 0.045, 0.09);
    m.add(f, rbox(0.055, 0.11, 0.07, 0.026, 2), o.skin, sx * 0.09, 0.052, 0.025, 0.35, 0, sx * 0.25);
  };
  const gl = v(...(o.handL as [number, number, number]));
  const gr = v(...(o.handR as [number, number, number]));
  hand(1, gl, v(...((o.axisL ?? [1, 0, 0]) as [number, number, number])), o.poleL ?? [0.8, -0.6, -0.2]);
  hand(-1, gr, v(...((o.axisR ?? [1, 0, 0]) as [number, number, number])), o.poleR ?? [-0.8, -0.6, -0.2]);

  const q = new THREE.Quaternion().setFromAxisAngle(UP, o.ry ?? 0);
  const world = (p: THREE.Vector3): THREE.Vector3 => p.clone().multiplyScalar(o.s).applyQuaternion(q).add(v(o.x, o.floor, o.z));
  const dir = (p: THREE.Vector3): THREE.Vector3 => p.clone().applyQuaternion(q).normalize();
  return { world, dir, handL: world(gl), handR: world(gr) };
}

// ── drobiazgi wspólne ─────────────────────────────────────────────────────
/** Gładka kończyna przez trzy stawy (rzadsza siatka niż `tube3` z warsztatu). */
export function limbTube(A: THREE.Vector3, B: THREE.Vector3, C: THREE.Vector3, radii: readonly number[], seg: number, rad: number): Shape {
  const w = Math.max(...radii);
  return sweep([r3(A), r3(B), r3(C)], { w, seg, rad, taper: radii.map((r) => +(r / w).toFixed(3)) });
}

export const r3 = (p: THREE.Vector3): P3 => [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)];

/** Lejce: z dłoni przez kółko nad jarzmem do wędzideł. */
export function reins(m: G3Model, hand: THREE.Vector3, ring: THREE.Vector3, bits: readonly THREE.Vector3[], colour: number): void {
  const mid = hand.clone().lerp(ring, 0.5).add(v(0, -0.02, 0));
  m.add(m.body, sweep([r3(hand), r3(mid), r3(ring)], { w: 0.013, seg: 6, rad: 4 }), colour);
  for (const b of bits) {
    const via = ring.clone().lerp(b, 0.55).add(v((b.x - ring.x) * 0.15, 0.02, 0));
    m.add(m.body, sweep([r3(ring), r3(via), r3(b)], { w: 0.011, seg: 5, rad: 4 }), colour);
  }
}

/** Włócznia / oszczep: drzewce + liściasty grot + tulejka. */
export function spear(m: G3Model, bottom: THREE.Vector3, top: THREE.Vector3, shaft: number, head: number, len = 0.2): void {
  const dir = top.clone().sub(bottom).normalize();
  m.rod(m.body, bottom, top, 0.022, 0.019, shaft, 7);
  m.aim(m.body, cyl(0.002, 0.048, +(len * 0.7).toFixed(3), 6), { metal: head }, top.clone().addScaledVector(dir, len * 0.55), dir);
  m.aim(m.body, cyl(0.048, 0.018, +(len * 0.3).toFixed(3), 6), { metal: head }, top.clone().addScaledVector(dir, len * 0.06), dir);
  m.aim(m.body, cyl(0.028, 0.028, 0.05, 8), { metal: head }, top.clone().addScaledVector(dir, -0.04), dir);
}

/** Proporzec w kolorze gracza na tylnym maszcie. */
export function pennant(m: G3Model, x: number, z: number, y0: number, y1: number, wood: number, metal: number): void {
  m.rod(m.body, v(x, y0, z), v(x, y1, z - 0.03), 0.024, 0.018, wood, 8);
  m.add(m.body, ell(0.034, 0.045, 0.034, 10, 7), { metal }, x, y1 + 0.03, z - 0.032);
  m.add(m.body, box(0.02, 0.3, 0.018), wood, x, y1 - 0.18, z - 0.05);
  const flag: Shape = loftFlag;
  m.add(m.body, flag, OWNER, x, y1 - 0.035, z - 0.04, 0, Math.PI / 2);
  m.add(m.body, box(0.3, 0.03, 0.03), OWNER_DK, x, y1 - 0.18, z - 0.2, 0, Math.PI / 2);
}

/** Płat proporca z wcięciem (XY, biegnie ku +X). */
const loftFlag: Shape = {
  key: 'g4:flag',
  make: () => {
    const s = new THREE.Shape([[0, 0], [0.46, -0.05], [0.33, -0.15], [0.46, -0.25], [0, -0.3]].map((p) => new THREE.Vector2(p[0], p[1])));
    const e = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: false });
    e.translate(0, 0, -0.011);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(e.getAttribute('position').array as ArrayLike<number>), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(e.getAttribute('normal').array as ArrayLike<number>), 3));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(Array.from({ length: e.getAttribute('position').count }, (_, i) => i)), 1));
    e.dispose();
    return g;
  },
};

/**
 * braz-rydwan-czesci.ts — wspólne części rydwanów konnych epoki Brązu
 * (R-WEB-GRAFIKA-BRAZ-20261230-G3): koń zaprzęgowy, koło szprychowe, gięta
 * burta skrzyni, załogant (cała postać) i drzewce. Styl avatara Roblox jak
 * w jednostkach epoki Kamienia: bryły i postać z `kamien-ksztalty-g3.ts`
 * (tu tylko importowane, bez zmian w tamtym pliku).
 *
 * Jednostki autorskie „j.a." (1 j.a. = 0,30·HEX_R), przód = +Z, ziemia y = 0.
 */

import * as THREE from 'three';
import {
  G3Model, OWNER, OWNER_DK, box, cyl, ell, elbowIK, loft, onTorso, plate, rbox, shavedDome,
  sweep, torso, torus, tuft, type P3, type Shape, type Tint, type Torso,
} from './kamien-ksztalty-g3';

export const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const p3 = (v: THREE.Vector3): P3 => [+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)];

export const BRONZE = 0xd39a45;
export const BRONZE_DK = 0x9a6a2a;
export const LEATHER = 0x7a4e2a;
export const LEATHER_DK = 0x452b18;
export const LINEN = 0xe8dcb8;
export const LINEN_DK = 0xc4b186;
const EYE_DK = 0x15100b;
const HOOF = 0x2c2118;

/**
 * Kończyna przez trzy stawy (jak `tube3` z warsztatu epoki Kamienia, ten sam
 * kształt, mniej segmentów — rydwan ma wiele postaci w jednym budżecie).
 */
export function limb3(A: THREE.Vector3, B: THREE.Vector3, C: THREE.Vector3, radii: readonly number[], seg = 8): Shape {
  const w = Math.max(...radii);
  return sweep([p3(A), p3(B.clone().lerp(A, 0.22)), p3(B), p3(B.clone().lerp(C, 0.22)), p3(C)],
    { w, seg, rad: 7, taper: radii.map((r) => +(r / w).toFixed(3)) });
}

// ── koło szprychowe ────────────────────────────────────────────────────────
export interface WheelSpec { r: number; spokes: number; wood: number; woodDk: number }

/** Koło: wieniec, obręcz ze skóry, `spokes` szprych, piasta z brązem i zawleczką. */
export function spokedWheel(m: G3Model, x: number, z: number, spin: number, s: WheelSpec): void {
  const side = x > 0 ? 1 : -1;
  const R = s.r;
  const g = m.group(m.body, x, R, z, 0, spin);
  // wieniec i obręcz (tor w płaszczyźnie XY → obrót na YZ)
  m.add(g, torus(+(R - 0.062).toFixed(3), 0.036, 4, 18), s.wood, 0, 0, 0, 0, Math.PI / 2);
  m.add(g, torus(+(R - 0.032).toFixed(3), 0.032, 5, 18), LEATHER_DK, 0, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < s.spokes; i++) {
    const a = (i / s.spokes) * Math.PI * 2;
    const len = +(R - 0.09).toFixed(3);
    m.add(g, rbox(0.05, len, 0.052, 0.018, 2), s.wood, 0, Math.cos(a) * len / 2, Math.sin(a) * len / 2, a);
    m.add(g, ell(0.012, 0.012, 0.012, 5, 3), { metal: BRONZE_DK }, side * 0.04, Math.cos(a) * (R - 0.065), Math.sin(a) * (R - 0.065));
  }
  m.add(g, cyl(0.085, 0.085, 0.13, 14), s.woodDk, side * 0.01, 0, 0, 0, 0, Math.PI / 2);
  m.add(g, torus(0.066, 0.018, 4, 12), { metal: BRONZE }, side * 0.078, 0, 0, 0, Math.PI / 2);
  m.add(g, ell(0.035, 0.046, 0.046, 8, 5), { metal: BRONZE }, side * 0.095, 0, 0);
  m.add(g, rbox(0.024, 0.1, 0.026, 0.008, 2), { metal: BRONZE_DK }, side * 0.12, 0.012, 0);
}

// ── skrzynia ───────────────────────────────────────────────────────────────
/**
 * Punkty obrysu D w płaszczyźnie XZ: od tylnego końca burty +X przez przód do
 * tylnego końca burty −X. `hw` = półszerokość, `zBack`/`zFront` = zakres.
 */
export function dOutline(hw: number, zBack: number, zFront: number, n = 14, exp = 3): [number, number][] {
  const out: [number, number][] = [[hw, zBack]];
  const zMid = zFront - Math.min(hw, (zFront - zBack) * 0.6);
  for (let i = 0; i <= n; i++) {
    const th = Math.PI / 2 - (i / n) * Math.PI;
    const s = Math.sin(th), c = Math.cos(th);
    const k = Math.pow(Math.pow(Math.abs(s), exp) + Math.pow(Math.abs(c), exp), -1 / exp);
    out.push([+(s * k * hw).toFixed(3), +(zMid + Math.max(0, c) * k * (zFront - zMid)).toFixed(3)]);
  }
  out.push([-hw, zBack]);
  return out;
}

/** Gięta ściana o grubości `t` wzdłuż obrysu D, od `y0` do `y1`. */
export function dWall(m: G3Model, tint: Tint, hw: number, zBack: number, zFront: number, y0: number, y1: number, t: number): void {
  const outer = dOutline(hw, zBack, zFront);
  const inner = dOutline(hw - t, zBack, zFront - t).reverse();
  // kształt w (x, −z): po obrocie −90° wokół X wyciągnięcie staje się wysokością
  const pts = [...outer, ...inner].map(([x, z]) => [x, -z] as const);
  m.add(m.body, plate(pts, +(y1 - y0).toFixed(3), 0.006), tint, 0, (y0 + y1) / 2, 0, -Math.PI / 2);
}

/** Poręcz / listwa biegnąca po obrysie D na wysokości `y`. */
export function dRail(m: G3Model, tint: Tint, hw: number, zBack: number, zFront: number, y: number, r: number): void {
  const pts = dOutline(hw, zBack, zFront).map(([x, z]) => [x, y, z] as P3);
  m.add(m.body, sweep(pts, { w: r, seg: pts.length - 1, rad: 6, poly: true }), tint);
}

// ── broń ───────────────────────────────────────────────────────────────────
/** Włócznia: drzewce, brązowy grot-liść, tulejka i stopka. */
export function spear(m: G3Model, bottom: THREE.Vector3, top: THREE.Vector3, wood: number, head = 1): void {
  const dir = top.clone().sub(bottom).normalize();
  m.rod(m.body, bottom, top, 0.026, 0.023, wood, 8);
  m.aim(m.body, plate([[-0.022, 0], [0.022, 0], [+(0.068 * head).toFixed(3), +(0.08 * head).toFixed(3)], [0, +(0.26 * head).toFixed(3)], [+(-0.068 * head).toFixed(3), +(0.08 * head).toFixed(3)]], 0.026, 0.007), { metal: BRONZE }, top, dir);
  m.aim(m.body, cyl(0.034, 0.034, 0.075, 10), { metal: BRONZE_DK }, top.clone().addScaledVector(dir, -0.02), dir);
  m.aim(m.body, cyl(0.016, 0.03, 0.08, 8), { metal: BRONZE_DK }, bottom.clone().addScaledVector(dir, -0.02), dir.clone().negate());
}

// ── koń zaprzęgowy ─────────────────────────────────────────────────────────
export interface HorseCoat { body: number; belly: number; mane: number; muzzle: number; sock: number }

export interface HorseSpec {
  x: number;
  /** środek tułowia w Z */
  z: number;
  coat: HorseCoat;
  /** która przednia noga jest uniesiona: ±1 albo 0 */
  lift: -1 | 0 | 1;
  /** strona ogona */
  tail: 1 | -1;
}

export interface HorseAnchors { bitL: THREE.Vector3; bitR: THREE.Vector3; withers: THREE.Vector3 }

/** Krępy koń w stylu klockowym: łeb wysoko, uzda, napierśnik, czaprak gracza. */
export function horse(m: G3Model, h: HorseSpec): HorseAnchors {
  const { coat } = h;
  const o = m.group(m.body, h.x, 0, h.z);
  // tułów: klocek + pierś + zad + kłąb
  m.add(o, rbox(0.37, 0.4, 0.76, 0.17, 4), coat.body, 0, 0.78, 0);
  m.add(o, ell(0.188, 0.205, 0.17, 12, 7), coat.body, 0, 0.8, 0.26);
  m.add(o, ell(0.192, 0.2, 0.2, 12, 7), coat.body, 0, 0.82, -0.23);
  m.add(o, ell(0.16, 0.12, 0.28, 10, 6), coat.belly, 0, 0.66, 0.01);
  m.add(o, ell(0.11, 0.1, 0.17, 8, 5), coat.body, 0, 0.97, 0.22);

  // nogi ze stawami (tylne ze skokiem odchylonym w tył) i kopyta
  for (const s of [-1, 1] as const) {
    const lx = s * 0.12;
    const raised = h.lift === s;
    const front: [THREE.Vector3, THREE.Vector3, THREE.Vector3] = raised
      ? [v3(lx, 0.72, 0.26), v3(lx, 0.45, 0.48), v3(lx, 0.25, 0.39)]
      : [v3(lx, 0.72, 0.26), v3(lx, 0.38, 0.29), v3(lx, 0.1, 0.3)];
    const rear: [THREE.Vector3, THREE.Vector3, THREE.Vector3] = [v3(lx, 0.76, -0.25), v3(lx, 0.4, -0.37 - s * 0.02), v3(lx, 0.1, -0.27 - s * 0.05)];
    for (const [a, b, c] of [front, rear]) {
      m.add(o, limb3(a, b, c, [0.105, 0.078, 0.058, 0.055, 0.05]), coat.body);
      const up = c.y > 0.15;
      m.add(o, cyl(0.058, 0.064, 0.085, 8, true), coat.sock, c.x, c.y + 0.018, c.z, up ? 0.7 : 0);
      m.add(o, rbox(0.13, 0.1, 0.14, 0.04, 2), HOOF, c.x, c.y - 0.05, c.z + (up ? -0.02 : 0.015), up ? 0.7 : 0);
    }
  }

  // ogon
  m.add(o, sweep([[0, 0.93, -0.38], [h.tail * 0.03, 0.9, -0.52], [h.tail * 0.07, 0.66, -0.57], [h.tail * 0.1, 0.38, -0.53]],
    { w: 0.075, t: 0.065, seg: 12, rad: 8, taper: [0.55, 1.15, 1, 0.35] }), coat.mane);
  m.add(o, torus(0.05, 0.018, 4, 12), OWNER, h.tail * 0.015, 0.915, -0.45, -0.25);

  // szyja w łuku
  m.add(o, sweep([[0, 0.83, 0.25], [0, 1.08, 0.4], [0, 1.32, 0.47], [0, 1.42, 0.55]],
    { w: 0.11, t: 0.15, seg: 10, rad: 12, taper: [1.25, 1, 0.84, 0.76] }), coat.body);
  // grzywa: kosmyki wzdłuż karku
  for (let i = 0; i < 6; i++) {
    const k = i / 5;
    m.add(o, tuft(0.2, 0.062, 0.6), coat.mane, 0, 1.55 - 0.5 * k, 0.45 - 0.31 * k - 0.02 * Math.sin(k * Math.PI), 0.75 - 0.2 * k);
  }

  // łeb (pysk w dół i do przodu)
  const hd = m.group(o, 0, 1.42, 0.6, 0, 0.42);
  m.add(hd, rbox(0.23, 0.24, 0.27, 0.095, 4), coat.body, 0, 0, 0);
  m.add(hd, rbox(0.175, 0.17, 0.2, 0.072, 3), coat.body, 0, -0.035, 0.18);
  m.add(hd, rbox(0.182, 0.13, 0.11, 0.05, 3), coat.muzzle, 0, -0.055, 0.28);
  for (const s of [-1, 1] as const) {
    m.add(hd, ell(0.02, 0.026, 0.012, 7, 5), EYE_DK, s * 0.047, -0.03, 0.334);
    // oko z boku-przodu łba
    const eye = m.group(hd, s * 0.112, 0.035, 0.07, s * 1.05);
    m.cluster(eye, [
      [ell(0.05, 0.054, 0.016, 10, 6), 0xfbf6ea, 0, 0, 0],
      [ell(0.033, 0.04, 0.012, 8, 5), 0x3a2010, 0.004, -0.004, 0.012],
      [ell(0.017, 0.022, 0.008, 7, 4), EYE_DK, 0.004, -0.004, 0.021],
      [ell(0.01, 0.012, 0.006, 6, 4), 0xffffff, 0.017, 0.013, 0.028],
    ], 0, 0, 0);
    m.add(eye, sweep([[-0.052, 0.03, 0.008], [0, 0.064, 0.022], [0.052, 0.034, 0.008]], { w: 0.013, t: 0.012, seg: 6, rad: 5, nrm: [0, 0, 1] }), coat.mane);
    // uszy
    m.add(hd, cyl(0.004, 0.052, 0.15, 8), coat.body, s * 0.075, 0.175, -0.07, -0.1, 0, -s * 0.22);
    m.add(hd, cyl(0.002, 0.027, 0.09, 6), coat.muzzle, s * 0.075, 0.165, -0.035, -0.1, 0, -s * 0.22);
  }
  m.add(hd, tuft(0.15, 0.05, 0.55), coat.mane, 0, 0.165, 0.06, -0.75);
  // uzda: nachrapnik, naczółek, paski policzkowe, guzy
  m.add(hd, loft([[-0.022, 0.101, 0.096], [0.022, 0.101, 0.096]], { n: 16, exp: 3.2, t: 0.016 }), LEATHER_DK, 0, -0.04, 0.2, Math.PI / 2);
  m.add(hd, sweep([[-0.118, 0.08, 0.05], [0, 0.11, 0.14], [0.118, 0.08, 0.05]], { w: 0.018, t: 0.012, seg: 8, rad: 5 }), LEATHER_DK);
  for (const s of [-1, 1]) {
    m.add(hd, sweep([[s * 0.112, -0.045, 0.2], [s * 0.128, 0.0, 0.01], [s * 0.11, 0.11, -0.08]], { w: 0.016, t: 0.01, seg: 7, rad: 5, nrm: [s, 0, 0] }), LEATHER_DK);
    m.add(hd, ell(0.012, 0.028, 0.028, 8, 5), { metal: BRONZE }, s * 0.106, -0.045, 0.215);
  }

  // napierśnik, popręg i czaprak w kolorze gracza
  m.add(o, sweep([[-0.175, 0.93, 0.17], [-0.16, 0.77, 0.36], [0, 0.73, 0.44], [0.16, 0.77, 0.36], [0.175, 0.93, 0.17]],
    { w: 0.038, t: 0.016, seg: 14, rad: 6, nrm: [0, 0, 1] }), LEATHER);
  m.add(o, ell(0.04, 0.045, 0.02, 10, 6), { metal: BRONZE }, 0, 0.73, 0.455);
  m.add(o, loft([[-0.17, 0.205, 0.222], [0.17, 0.205, 0.222]], { n: 24, exp: 3.6, t: 0.03 }), OWNER, 0, 0.792, -0.03, Math.PI / 2);
  for (const z of [-0.19, 0.13]) m.add(o, loft([[-0.022, 0.212, 0.229], [0.022, 0.212, 0.229]], { n: 18, exp: 3.6, t: 0.022 }), OWNER_DK, 0, 0.792, z, Math.PI / 2);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) m.add(o, rbox(0.015, 0.07, 0.028, 0.006), LINEN, s * 0.207, 0.66, -0.14 + i * 0.056);
  // siodełko jarzmowe
  m.add(o, rbox(0.15, 0.09, 0.11, 0.035, 2), LEATHER_DK, 0, 1.05, 0.2);

  // punkty wędzideł (układ modelu)
  o.updateMatrix(); hd.updateMatrix();
  const bit = (s: number): THREE.Vector3 => v3(s * 0.11, -0.045, 0.215).applyMatrix4(hd.matrix).applyMatrix4(o.matrix);
  return { bitL: bit(1), bitR: bit(-1), withers: v3(h.x, 1.1, h.z + 0.2) };
}

// ── załogant ───────────────────────────────────────────────────────────────
export interface CrewSpec {
  x: number;
  /** wysokość desek podłogi */
  floor: number;
  z: number;
  scale: number;
  skin: number;
  skinDk: number;
  iris: number;
  brow: number;
  /** tors przykryty tuniką (nie budujemy nagiego tułowia) */
  dressed?: boolean;
}

export interface Crew {
  g: THREE.Group;
  head: THREE.Group;
  shape: Torso;
  /** ręka: s = +1 lewa (+X), −1 prawa; dłoń w układzie załoganta, `axis` = oś drzewca w pięści */
  hand(s: 1 | -1, at: THREE.Vector3, axis: THREE.Vector3, pole: P3): THREE.Group;
  /** punkt z układu załoganta w układzie modelu */
  world(p: THREE.Vector3): THREE.Vector3;
}

export const CREW_TORSO: Torso = [[0.8, 0.265, 0.17], [0.94, 0.27, 0.178], [1.1, 0.305, 0.19], [1.25, 0.335, 0.19], [1.34, 0.322, 0.178], [1.385, 0.268, 0.148]];

/** Twarz jak `face` z warsztatu epoki Kamienia (te same kształty), lżejsza siatka. */
function crewFace(m: G3Model, head: THREE.Object3D, skin: number, skinDk: number, iris: number, brow: number): void {
  const fz = 0.275;
  for (const s of [-1, 1] as const) {
    const ex = s * 0.128;
    m.cluster(head, [
      [ell(0.083, 0.065, 0.014, 8, 5), EYE_DK, 0, 0.004, -0.008],
      [ell(0.071, 0.053, 0.016, 8, 5), 0xfbf6ea, 0, 0, -0.002],
      [ell(0.038, 0.045, 0.012, 7, 4), iris, -s * 0.008, -0.002, 0.01],
      [ell(0.02, 0.026, 0.009, 6, 4), 0x0c0806, -s * 0.008, -0.002, 0.019],
      [ell(0.012, 0.014, 0.006, 5, 3), 0xffffff, -s * 0.008 + 0.014, 0.02, 0.026],
    ], ex, 0, fz);
    m.add(head, sweep([[ex - 0.074, 0.016, fz + 0.002], [ex - 0.02, 0.056, fz + 0.018], [ex + 0.076, 0.013, fz - 0.002]],
      { w: 0.011, t: 0.009, seg: 6, rad: 4, nrm: [0, 0, 1], taper: [0.6, 1.1, 0.7] }), EYE_DK);
    m.add(head, sweep([[s * 0.04, 0.078, fz + 0.008], [s * 0.11, 0.112, fz + 0.012], [s * 0.21, 0.092, fz - 0.014]],
      { w: 0.022, t: 0.015, seg: 5, rad: 5, nrm: [0, 0, 1], taper: [0.9, 1.05, 0.45] }), brow);
    m.add(head, ell(0.034, 0.022, 0.006, 8, 4), skinDk, s * 0.19, -0.082, fz - 0.014);
    m.add(head, rbox(0.055, 0.12, 0.085, 0.025, 2), skin, s * 0.312, -0.015, -0.005);
    m.add(head, ell(0.012, 0.035, 0.022, 6, 4), skinDk, s * 0.34, -0.015, 0.002);
  }
  m.add(head, rbox(0.058, 0.098, 0.052, 0.025, 2), skin, 0, -0.048, fz + 0.006, -0.12);
  m.add(head, ell(0.047, 0.026, 0.028, 8, 5), skin, 0, -0.084, fz + 0.01);
  m.add(head, sweep([[-0.082, -0.14, fz - 0.002], [-0.03, -0.158, fz + 0.012], [0.035, -0.156, fz + 0.012], [0.086, -0.132, fz - 0.002]],
    { w: 0.012, t: 0.012, seg: 6, rad: 5, nrm: [0, 0, 1], taper: [0.5, 1, 1, 0.5] }), EYE_DK);
  m.add(head, sweep([[-0.052, -0.173, fz + 0.002], [0, -0.182, fz + 0.012], [0.056, -0.171, fz + 0.002]],
    { w: 0.013, t: 0.012, seg: 4, rad: 5, nrm: [0, 0, 1], taper: [0.5, 1, 0.5] }), 0x9c4f38);
}

/** Pięść z czterema palcami i kciukiem na drzewcu (układ: y = drzewce, z = knykcie). */
function crewFist(m: G3Model, g: THREE.Object3D, skin: number, skinDk: number): void {
  m.add(g, rbox(0.165, 0.19, 0.11, 0.045, 2), skin, 0, 0, -0.045);
  for (let i = 0; i < 4; i++) {
    m.add(g, rbox(0.175, 0.045, 0.1, 0.02, 2), skin, 0, 0.07 - i * 0.047, 0.042);
    m.add(g, box(0.012, 0.028, 0.012), skinDk, -0.048, 0.07 - i * 0.047, 0.092);
  }
  m.add(g, rbox(0.055, 0.11, 0.07, 0.026, 2), skin, 0.09, 0.052, 0.025, 0.35, 0, 0.25);
}

/** Cała postać stojąca w skrzyni: nogi, bose stopy, tułów, głowa z twarzą. */
export function crewman(m: G3Model, s: CrewSpec): Crew {
  const g = m.group(m.body, s.x, s.floor, s.z);
  g.scale.setScalar(s.scale);
  for (const [side, fz] of [[1, 0.09], [-1, -0.09]] as [number, number][]) {
    m.add(g, limb3(v3(side * 0.13, 0.86, 0), v3(side * 0.17, 0.5, fz * 0.8), v3(side * 0.19, 0.11, fz), [0.128, 0.116, 0.1, 0.108, 0.084]), s.skin);
    m.add(g, rbox(0.215, 0.115, 0.31, 0.055, 2), s.skin, side * 0.19, 0.0575, fz + 0.045, 0, side * 0.25);
  }
  // pod tuniką tułów jest niewidoczny — zostaje tylko szyja
  if (s.dressed) m.add(g, ell(0.118, 0.1, 0.11, 10, 6), s.skin, 0, 1.4, 0);
  else torso(m, g, CREW_TORSO, s.skin, s.skinDk, 16, false);
  const head = m.group(g, 0, 1.715, 0.01);
  m.add(head, rbox(0.61, 0.55, 0.55, 0.18, 3), s.skin);
  crewFace(m, head, s.skin, s.skinDk, s.iris, s.brow);

  const world = (p: THREE.Vector3): THREE.Vector3 => p.clone().multiplyScalar(s.scale).add(v3(s.x, s.floor, s.z));
  const hand = (side: 1 | -1, at: THREE.Vector3, axis: THREE.Vector3, pole: P3): THREE.Group => {
    const S = v3(side * 0.37, 1.29, 0);
    const H = at.clone().add(v3(-side * 0.015, -0.008, -0.085));
    const E = elbowIK(S, H, pole, 0.3, 0.29);
    m.add(g, ell(0.122, 0.122, 0.122, 8, 6), s.skin, S.x, S.y, S.z);
    m.add(g, limb3(S, E, H, [0.108, 0.098, 0.088, 0.09, 0.07]), s.skin);
    const f = m.group(g, at.x, at.y, at.z);
    f.quaternion.setFromUnitVectors(v3(0, 1, 0), axis.clone().normalize());
    crewFist(m, f, s.skin, s.skinDk);
    return m.frame(g, E, H).g;
  };
  return { g, head, shape: CREW_TORSO, hand, world };
}

/**
 * Włosy: czapa na czaszce + pasmo na potylicy; `long` = opadające na kark,
 * `dome` = false pod hełmem (czaszki i tak nie widać).
 */
export function hair(m: G3Model, head: THREE.Object3D, color: number, long = false, dome = true): void {
  if (dome) shavedDome(m, head, color, 18);
  m.add(head, rbox(0.6, long ? 0.56 : 0.34, 0.14, 0.06, 3), color, 0, long ? -0.14 : -0.02, -0.262);
  for (const s of [-1, 1]) m.add(head, rbox(0.075, long ? 0.4 : 0.2, 0.28, 0.035, 2), color, s * 0.3, long ? -0.06 : 0.05, -0.14);
}

/** Pas z węzłem na plecach. */
export function belt(m: G3Model, g: THREE.Object3D, tint: Tint, y = 0.965): void {
  m.add(g, loft([[y - 0.055, 0.318, 0.225], [y, 0.322, 0.23], [y + 0.055, 0.296, 0.21]], { n: 24, exp: 3, solid: true }), tint);
  m.add(g, rbox(0.11, 0.09, 0.055, 0.025), tint, 0.04, y, -0.235);
}

/** Skośny rzemień / szarfa przez tors (przód i tył). */
export function baldric(m: G3Model, g: THREE.Object3D, tint: Tint, s: 1 | -1, w: number): void {
  for (const side of [1, -1] as const) {
    const pts: P3[] = [];
    for (let i = 0; i <= 6; i++) pts.push(onTorso(CREW_TORSO, s * (0.23 - 0.44 * (i / 6)), 1.345 - 0.36 * (i / 6), side, 0.028));
    pts.unshift([s * 0.245, 1.4, side * 0.06]);
    m.add(g, sweep(pts, { w, t: 0.013, seg: 12, rad: 5, c: [0, 1.15, 0] }), tint);
  }
}

/** Lejce od pięści do wędzidła, ze zwisem w połowie. */
export function rein(m: G3Model, from: THREE.Vector3, to: THREE.Vector3, sag = 0.05): void {
  const mid = from.clone().lerp(to, 0.5).add(v3(0, -sag, 0));
  m.add(m.body, sweep([p3(from), p3(mid), p3(to)], { w: 0.016, seg: 10, rad: 4 }), LEATHER_DK);
}

/**
 * braz-g8-inka.ts — Inkowie: „Wojownik z toporem”, „Procarz (Huaracoc)”, „Gwardzista z champi”
 * i „Królewska Gwardia” (R-WEB-GRAFIKA-BRAZ-20261230-G8; opisy w katalogu runu -G8).
 *
 * Wspólne cechy: tunika unku bez rękawów do kolan, sandały usuta, opaska llautu.
 * Różnice: pleciony hełm + topór / proca nad głową / szachownica + gwiaździsta maczuga /
 * wachlarz piór, złoty pektorał, długi płaszcz i halabarda.
 */
import * as THREE from 'three';
import {
  C, V, TEAM, Sculpt, rbox, ell, cyl, cone, shell, superR, surf, unit, head, hairCap, longHair,
  headBand, headPoint, headRing, torso, garment, torsoPoint, torsoZ, torsoPatch, torsoRim, leg, arm,
  cuff, tassels, fist, feather, wrap, type Skin, type Col,
} from './braz-g8-avatar';
import { prism } from './kamien-roblox-g1';

const INKA: Skin = { skin: 0xc08050, skinDk: 0x995c33, hair: 0x17110c, iris: 0x3d1e0a };
const I = {
  burg: 0x84222a, red: 0xc53a22, ochre: 0xd59a32, ochreDk: 0x9c6a1c, teal: 0x1f9e90, cream: 0xeee0bd,
  black: 0x1b1512, cane: 0xb8904e, caneDk: 0x7a5826, stoneGrey: 0x8f8a82,
  fRed: 0xd4361c, fTeal: 0x18a89a, fYellow: 0xf2c22a, fGreen: 0x2f8a3c,
} as const;

// ── strój ───────────────────────────────────────────────────────────────────

const SKIRT_TOP = 0.83;
/** Półosie spódnicy unku: v = 0 dół (rąbek), 1 talia. */
const skirtAB = (v: number): [number, number] => [0.365 - 0.09 * v, 0.29 - 0.1 * v];

/** Punkt na spódnicy unku o rąbku na wysokości `hem`. */
function skirtPoint(th: number, y: number, hem: number, e = 0.004): THREE.Vector3 {
  const [a, b] = skirtAB(Math.min(1, Math.max(0, (y - hem) / (SKIRT_TOP - hem))));
  const r = superR(a + e, b + e, 4.5, th);
  return V(Math.sin(th) * r, y, Math.cos(th) * r);
}

function skirtPatch(
  s: Sculpt, g: THREE.Object3D, hem: number, th0: number, th1: number, y0: number, y1: number, col: Col,
  e = 0.007, detail = false, nu = 3, nv = 2,
): void {
  s.add(g, surf(nu, nv, (u, v) => skirtPoint(th0 + (th1 - th0) * u, y0 + (y1 - y0) * v, hem, e)), col, { detail });
}

/** Unku: spódnica do kolan + góra na tułowiu (bez rękawów). */
function unku(s: Sculpt, g: THREE.Object3D, col: number, hem: number): void {
  s.add(g, shell((v, th) => {
    const [a, b] = skirtAB(v);
    return [a, b, 0.006 * Math.sin(th * 9) * (1 - v)];
  }, hem, SKIRT_TOP, { t: 0.03, N: 40, R: 3 }), col, { grain: 0.05 });
  garment(s, g, col, 0.79, 1.315, 0.026, 0.004, 0.05);
  // ramiączka przez barki (tunika bez rękawów)
  for (const q of [-1, 1]) {
    s.tube(g, [V(q * 0.2, 1.17, torsoZ(0.2, 1.17, 0.004)), V(q * 0.215, 1.325, 0.12), V(q * 0.22, 1.345, 0), V(q * 0.215, 1.325, -0.12), V(q * 0.2, 1.17, -torsoZ(0.2, 1.17, 0.004))], col,
      { w: 0.07, t: 0.016, seg: 12, rad: 6, c: V(q * 0.2, 1.1, 0) });
  }
  // wycięcie pod szyję obszyte
  const neck: THREE.Vector3[] = [];
  for (let i = 0; i < 20; i++) {
    const th = (i / 20) * Math.PI * 2;
    neck.push(V(Math.sin(th) * 0.14, 1.34 - 0.035 * Math.max(0, Math.cos(th)), Math.cos(th) * 0.135));
  }
  s.tube(g, neck, I.cream, { w: 0.018, t: 0.012, closed: true, seg: 24, rad: 4, c: V(0, 1.3, 0) });
}

/** Płaszcz na plecach (yacolla): od barków w dół do `bottom`, dwie strony. */
function cloak(s: Sculpt, g: THREE.Object3D, col: Col, inner: Col, bottom: number, wTop: number, wBot: number, hem: Col | null = null): void {
  const pt = (u: number, v: number, lift: number): THREE.Vector3 => {
    const t = 1 - v, x = (u - 0.5) * 2 * (wTop + (wBot - wTop) * t);
    const fold = 0.022 * Math.sin(u * Math.PI * 5) * t;
    return V(x, 1.33 - (1.33 - bottom) * t - 0.02 * Math.abs(u - 0.5) * (1 - t) * 4, -(0.21 + 0.21 * Math.pow(t, 0.7) - 0.35 * x * x + fold + lift));
  };
  s.add(g, surf(16, 8, (u, v) => pt(1 - u, v, 0.012)), col, { grain: 0.03 });
  s.add(g, surf(16, 8, (u, v) => pt(u, v, -0.012)), inner);
  if (hem !== null) {
    s.add(g, surf(16, 2, (u, v) => pt(1 - u, v * 0.09, 0.018)), hem);
    s.add(g, surf(16, 1, (u, v) => pt(1 - u, 0.13 + v * 0.035, 0.017)), hem);
  }
}

/** Pasek płaszcza przez bark: od pleców (x = q·wTop) do punktu na piersi. */
function cloakStrap(s: Sculpt, g: THREE.Object3D, q: number, wTop: number, col: Col, end: THREE.Vector3, w: number): void {
  s.tube(g, [V(q * wTop * 0.92, 1.31, -0.19), V(q * 0.255, 1.39, -0.06), V(q * 0.245, 1.385, 0.11), end], col,
    { w, t: 0.017, seg: 14, rad: 6, c: V(q * 0.15, 1.1, 0) });
}

/** Orejones: duże krążki uszne. */
function earSpools(s: Sculpt, g: THREE.Object3D, r: number, col: number): void {
  for (const q of [-1, 1]) {
    const p = headRing(q * Math.PI / 2, -0.055, -0.004);
    s.add(g, cyl(r, r, 0.05, 16), col, { x: p.x + q * 0.022, y: p.y, z: p.z, rz: Math.PI / 2 });
    s.add(g, cyl(r * 0.55, r * 0.55, 0.02, 12), I.red, { x: p.x + q * 0.05, y: p.y, z: p.z, rz: Math.PI / 2 });
    s.add(g, ell(r * 0.3, r * 0.3, r * 0.3, 8, 6), C.goldLt, { x: p.x + q * 0.058, y: p.y, z: p.z, detail: true });
  }
}

/** Tocapu: kwadrat z obramowaniem i środkiem na tułowiu (th, y). */
function tocapu(s: Sculpt, g: THREE.Object3D, th: number, y: number, dth: number, h: number, outer: Col, inner: Col, e: number): void {
  torsoPatch(s, g, th - dth, th + dth, y - h, y + h, e, outer, false, 2, 1);
  torsoPatch(s, g, th - dth * 0.5, th + dth * 0.5, y - h * 0.5, y + h * 0.5, e + 0.006, inner, true, 2, 1);
}

// ── broń ────────────────────────────────────────────────────────────────────

/** Płaska bryła z wielokąta XY wyśrodkowana w z. */
function plate(s: Sculpt, g: THREE.Object3D, pts: [number, number][], d: number, col: Col, z = 0): void {
  s.add(g, prism(pts, d), col, { z: z - d / 2 });
}

/** Półksiężycowe ostrze topora od trzonka ku +x, środek na wysokości y. */
function axeBlade(s: Sculpt, g: THREE.Object3D, y: number, k: number): void {
  const pts: [number, number][] = [[0.02, 0.055], [0.12, 0.05], [0.19, 0.14]];
  const edge: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, a = 0.95 - 1.9 * t;
    const x = 0.14 + 0.135 * Math.cos(a), yy = 0.185 * Math.sin(a) / Math.sin(0.95);
    pts.push([x, yy]);
    edge.push(V(x * k, y + yy * k, 0));
  }
  pts.push([0.19, -0.14], [0.12, -0.05], [0.02, -0.055]);
  plate(s, g, pts.map(([x, yy]) => [x * k, y + yy * k] as [number, number]), 0.042, C.bronze);
  s.tube(g, edge, C.bronzeLt, { w: 0.022 * k, t: 0.028, seg: 16, rad: 6, nrm: V(0, 0, 1), taper: (u) => 0.4 + 0.6 * Math.sin(Math.PI * (0.1 + 0.8 * u)) });
}

// ── 1. Wojownik z toporem ───────────────────────────────────────────────────

function sculptTopornik(): Sculpt {
  const s = new Sculpt(61);
  leg(s, INKA, { sx: 1, knee: [0.01, 0.16], ankle: [0.01, 0.19], yaw: 0.16, sandals: true });
  leg(s, INKA, { sx: -1, knee: [-0.01, -0.07], ankle: [-0.02, -0.21], yaw: -0.4, sandals: true });

  const hips = s.grp(s.root);
  unku(s, hips, I.burg, 0.5);
  // rąbek: pas w barwie gracza + rząd schodkowy
  for (let i = 0; i < 24; i++) {
    const th = (i / 24) * Math.PI * 2;
    skirtPatch(s, hips, 0.5, th, th + Math.PI / 12, 0.522, 0.602, TEAM, 0.009, false, 2, 1);
    skirtPatch(s, hips, 0.5, th + 0.02, th + 0.11, 0.618 + (i % 2) * 0.022, 0.65 + (i % 2) * 0.022, i % 2 ? I.ochre : I.cream, 0.008);
  }
  // pas chumpi i pas tocapu
  garment(s, hips, I.teal, 0.81, 0.875, 0.04);
  torsoRim(s, hips, 0.812, 0.042, 0.012, I.ochre);
  torsoRim(s, hips, 0.874, 0.042, 0.012, I.ochre);

  const up = s.grp(s.root, 0, 0, 0, 0.1);
  torso(s, up, INKA);
  // pikowany bawełniany napierśnik
  garment(s, up, I.cream, 0.9, 1.215, 0.043, 0.003, 0.06);
  for (let i = 0; i < 18; i++) {
    const th = (i / 18) * Math.PI * 2 + 0.08;
    s.tube(up, [torsoPoint(th, 0.91, 0.046), torsoPoint(th, 1.06, 0.05), torsoPoint(th, 1.2, 0.046)], 0xb9a57c,
      { w: 0.008, t: 0.006, seg: 4, rad: 3, c: V(0, 1.05, 0), detail: true });
  }
  torsoRim(s, up, 1.215, 0.046, 0.022, C.leather);
  torsoRim(s, up, 0.9, 0.046, 0.022, C.leather);
  for (let i = -2; i <= 2; i++) tocapu(s, up, i * 0.3, 1.055, 0.11, 0.045, i % 2 ? I.ochre : I.burg, i % 2 ? I.burg : I.cream, 0.048);
  cloak(s, up, TEAM, C.leatherDk, 0.68, 0.25, 0.33, I.ochre);
  for (const q of [-1, 1]) cloakStrap(s, up, q, 0.25, TEAM, V(q * 0.07, 1.265, torsoZ(0.07, 1.265, 0.062)), 0.04);
  s.add(up, cyl(0.06, 0.06, 0.028, 16), C.bronzeLt, { y: 1.262, z: torsoZ(0, 1.262, 0.072), rx: Math.PI / 2 });
  s.add(up, ell(0.026, 0.026, 0.016, 10, 6), I.teal, { y: 1.262, z: torsoZ(0, 1.262, 0.09) });

  // prawa ręka: topór uniesiony do cięcia
  const SR = V(-0.39, 1.21, 0), ER = V(-0.63, 1.11, 0.12), HR_ = V(-0.58, 1.4, 0.32);
  arm(s, INKA, SR, ER, HR_, V(0.2, 0.2, 1), {
    upperDeco: (u, L) => cuff(s, u, L * 0.45, 0.06, 0.216, C.bronze),
    foreDeco: (f, L) => cuff(s, f, L - 0.14, 0.13, 0.194, C.leather),
  });
  const ax = s.frame(s.root, HR_, HR_.clone().add(V(-0.2, 0.93, -0.3)), V(0, 0.2, 1));
  fist(s, INKA, ax, 1);
  s.tube(ax, [V(0, -0.3, 0), V(0, 0.62, 0)], C.wood, { w: 0.034, seg: 1, rad: 8, nrm: V(0, 0, 1) });
  s.add(ax, ell(0.045, 0.04, 0.045, 8, 6), C.woodDk, { y: -0.3 });
  wrap(s, ax, -0.24, -0.1, 0.038, 4, C.leatherDk);
  wrap(s, ax, 0.3, 0.37, 0.038, 2.5, I.red);
  const hd = s.grp(ax, 0, 0, 0, 2.75);
  s.add(hd, rbox(0.09, 0.15, 0.09, 0.025), C.bronzeDk, { y: 0.52 });
  axeBlade(s, hd, 0.52, 1.05);
  s.add(hd, cone(0.042, 0.15, 8), C.bronze, { x: -0.11, y: 0.52, rz: Math.PI / 2 });
  s.add(hd, cone(0.035, 0.1, 8), C.bronze, { y: 0.66 });

  // lewa ręka: mała prostokątna tarcza
  const SL = V(0.39, 1.21, -0.02), EL = V(0.54, 0.97, 0.06), HL = V(0.45, 0.99, 0.33);
  arm(s, INKA, SL, EL, HL, V(-0.5, 0.2, 0.7), {
    upperDeco: (u, L) => cuff(s, u, L * 0.45, 0.06, 0.216, C.bronze),
    foreDeco: (f, L) => cuff(s, f, L - 0.14, 0.13, 0.194, C.leather),
  });
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.1, 1, 0)), V(-0.8, 0, 0.6));
  fist(s, INKA, fl, -1);
  const sh = s.grp(s.root, 0.55, 1.0, 0.45, 0.3);
  s.add(sh, rbox(0.4, 0.47, 0.055, 0.025), C.woodDk);
  s.add(sh, rbox(0.33, 0.4, 0.03, 0.012), TEAM, { z: 0.024 });
  // schodkowy romb
  for (let r = -2; r <= 2; r++) {
    const w = 0.21 - Math.abs(r) * 0.075;
    s.add(sh, rbox(Math.max(0.06, w), 0.05, 0.02, 0.006), I.cream, { y: r * 0.05, z: 0.042 });
  }
  s.add(sh, rbox(0.065, 0.065, 0.03, 0.012), C.bronzeLt, { z: 0.05 });
  for (const x of [-0.14, 0.14]) for (const y of [-0.17, 0.17]) s.add(sh, ell(0.018, 0.018, 0.012, 6, 4), C.bronze, { x, y, z: 0.042, detail: true });
  for (let i = 0; i < 9; i++) {
    const x = -0.16 + i * 0.04;
    s.tube(sh, [V(x, -0.23, 0.01), V(x * 1.06, -0.34, 0.015)], i % 2 ? I.ochre : I.red, { w: 0.015, seg: 2, rad: 4, nrm: V(0, 0, 1), taper: (u) => 1 - 0.4 * u });
  }

  // głowa: trzcinowy hełm z kitą w barwie gracza
  const g = head(s, INKA, { yaw: 0.08, mouth: 'stern', angry: true, paint: I.red });
  hairCap(s, g, INKA.hair, { front: 0.62, side: 0.2, back: -0.55, off: 0.016 });
  longHair(s, g, INKA.hair, 0x2a1d14, 0.14);
  earSpools(s, g, 0.05, C.bronzeLt);
  hairCap(s, g, I.cane, { front: 0.56, side: 0.42, back: 0.2, off: 0.052 });
  for (const phi of [0.82, 1.08]) {
    const ring: THREE.Vector3[] = [];
    for (let i = 0; i < 28; i++) ring.push(headPoint((i / 28) * Math.PI * 2, phi, 0.056));
    s.tube(g, ring, I.caneDk, { w: 0.012, t: 0.008, closed: true, seg: 36, rad: 4, c: V(0, 0, 0), detail: true });
  }
  headBand(s, g, 0.142, 0.198, 0.07, I.caneDk);
  for (let i = 0; i < 12; i++) {
    const p = headRing((i / 12) * Math.PI * 2, 0.17, 0.076);
    s.add(g, rbox(0.03, 0.03, 0.02, 0.008), C.bronzeLt, { x: p.x, y: p.y, z: p.z, ry: (i / 12) * Math.PI * 2, detail: true });
  }
  // kita: wachlarz od czoła po potylicę
  for (let i = 0; i < 7; i++) {
    const a = -0.75 + i * 0.25;
    const base = V(0, 0.3, 0.04 - i * 0.022);
    feather(s, g, base, V(0, 0.42 + 0.02 * Math.cos(a), base.z + Math.sin(-a) * 0.14), V(0, 0.45 + 0.09 * Math.cos(a), base.z - Math.sin(a) * 0.3), 0.05, TEAM, V(1, 0, 0), null);
  }
  s.add(g, ell(0.055, 0.045, 0.1, 10, 6), C.bronze, { y: 0.31, z: -0.03 });
  for (const q of [-1, 1]) {
    s.tube(g, [headRing(q * 1.25, 0.14, 0.05), headRing(q * 1.2, -0.02, 0.014), headRing(q * 0.85, -0.18, 0.012), V(q * 0.04, -0.268, 0.16)], C.leatherDk,
      { w: 0.014, t: 0.009, seg: 12, rad: 4, c: V(0, -0.05, 0) });
  }
  return s;
}

// ── 2. Procarz (Huaracoc) ───────────────────────────────────────────────────

/** Pleciony sznur procy: dwie barwy owinięte wokół krzywej. */
function slingCord(s: Sculpt, pts: THREE.Vector3[], par: THREE.Object3D): void {
  const cur = new THREE.CatmullRomCurve3(pts);
  s.tube(par, pts, I.cream, { w: 0.02, t: 0.02, seg: 20, rad: 5, c: V(0, 1.6, 0) });
  for (let i = 0; i < 9; i++) {
    const a = cur.getPoint((i + 0.25) / 9), b = cur.getPoint((i + 0.75) / 9);
    s.tube(par, [a, b], I.burg, { w: 0.025, seg: 1, rad: 5, nrm: V(0, 0, 1), detail: true });
  }
}

function sculptHuaracoc(): Sculpt {
  const s = new Sculpt(67);
  leg(s, INKA, { sx: 1, knee: [0.03, 0.14], ankle: [0.05, 0.19], yaw: 0.14, sandals: true });
  leg(s, INKA, { sx: -1, knee: [-0.04, -0.08], ankle: [-0.07, -0.19], yaw: -0.55, sandals: true });

  const hips = s.grp(s.root);
  unku(s, hips, I.ochre, 0.54);
  for (let i = 0; i < 22; i++) {
    const th = (i / 22) * Math.PI * 2;
    skirtPatch(s, hips, 0.54, th, th + Math.PI / 11, 0.555, 0.625, TEAM, 0.009, false, 2, 1);
  }
  for (let i = 0; i < 8; i++) {
    const th = (i / 8) * Math.PI * 2 + Math.PI / 8;
    skirtPatch(s, hips, 0.54, th - 0.07, th + 0.07, 0.63, 0.8, i % 2 ? I.burg : I.teal, 0.008);
    skirtPatch(s, hips, 0.54, th - 0.022, th + 0.022, 0.64, 0.79, I.cream, 0.012, true);
  }
  garment(s, hips, I.burg, 0.805, 0.875, 0.04);
  for (let i = 0; i < 20; i++) torsoPatch(s, hips, i * 0.314, i * 0.314 + 0.13, 0.822, 0.858, 0.045, i % 2 ? I.cream : I.teal, true, 1, 1);

  const up = s.grp(s.root, 0, 0, 0, 0.16);
  torso(s, up, INKA);
  for (const x of [-0.62, 0.62]) torsoPatch(s, up, x - 0.09, x + 0.09, 0.9, 1.24, 0.033, I.burg, false, 3, 6);
  for (let i = -2; i <= 2; i++) tocapu(s, up, i * 0.2, 1.2, 0.085, 0.034, i % 2 ? I.teal : I.burg, I.cream, 0.034);
  // lliclla w barwie gracza: plecy i lewy bark, spięta szpilą tupu
  cloak(s, up, TEAM, C.leatherDk, 0.74, 0.26, 0.32, I.cream);
  cloakStrap(s, up, 1, 0.26, TEAM, V(0.08, 1.17, torsoZ(0.08, 1.17, 0.045)), 0.085);
  cloakStrap(s, up, -1, 0.26, TEAM, V(-0.21, 1.24, torsoZ(0.21, 1.24, 0.02)), 0.038);
  s.tube(up, [V(-0.21, 1.24, torsoZ(0.21, 1.24, 0.036)), V(-0.07, 1.18, torsoZ(0.07, 1.18, 0.052)), V(0.08, 1.17, torsoZ(0.08, 1.17, 0.052))], TEAM,
    { w: 0.038, t: 0.016, seg: 8, rad: 5, nrm: V(0, 0, 1) });
  // szpila tupu
  s.add(up, cyl(0.05, 0.05, 0.022, 14), C.gold, { x: 0.08, y: 1.17, z: torsoZ(0.08, 1.17, 0.07), rx: Math.PI / 2 });
  s.tube(up, [V(0.07, 1.18, torsoZ(0.07, 1.18, 0.09)), V(0.19, 1.27, torsoZ(0.19, 1.27, 0.08))], C.goldLt, { w: 0.012, seg: 1, rad: 5, nrm: V(0, 0, 1) });
  // torba chuspa z pociskami na lewym biodrze, pasek przez pierś
  s.tube(up, [V(-0.22, 1.33, 0.1), V(-0.11, 1.2, torsoZ(0.11, 1.2, 0.055)), V(0.08, 1.04, torsoZ(0.08, 1.04, 0.055)), V(0.24, 0.9, torsoZ(0.24, 0.9, 0.055)), V(0.36, 0.77, 0.1)], C.leather,
    { w: 0.028, t: 0.011, seg: 18, rad: 4, c: V(0, 1.05, 0) });
  const bag = s.grp(hips, 0.39, 0.68, 0.09, 0.9);
  s.add(bag, rbox(0.24, 0.23, 0.14, 0.065, { k: 2, def: (v) => { v.x *= 1 - v.y * 0.9; v.z *= 1 - v.y * 1.2; } }), I.burg);
  for (const [y, col] of [[-0.02, I.cream], [-0.065, I.teal]] as const) s.add(bag, rbox(0.252, 0.025, 0.15, 0.01), col, { y });
  s.add(bag, rbox(0.23, 0.07, 0.13, 0.03), TEAM, { y: 0.075, z: 0.014 });
  for (const [x, z] of [[-0.06, -0.01], [0.03, 0.01], [0.075, -0.025]] as const) s.add(bag, ell(0.045, 0.038, 0.042, 9, 7), I.stoneGrey, { x, y: 0.125, z, grain: 0.15 });
  for (let i = 0; i < 5; i++) s.tube(bag, [V(-0.09 + i * 0.045, -0.11, 0.03), V(-0.1 + i * 0.05, -0.2, 0.035)], i % 2 ? I.ochre : I.red, { w: 0.016, seg: 1, rad: 4, nrm: V(0, 0, 1), detail: true });

  // prawa ręka w górze: proca w wirze nad głową
  const SR = V(-0.39, 1.22, 0), ER = V(-0.62, 1.42, 0.06), HR_ = V(-0.52, 1.76, 0.17);
  arm(s, INKA, SR, ER, HR_, V(0.2, 0, 1), { foreDeco: (f, L) => cuff(s, f, L - 0.1, 0.075, 0.194, I.red) });
  const hand = s.frame(s.root, HR_, HR_.clone().add(V(0.35, 0.93, -0.1)), V(0, 0, 1));
  fist(s, INKA, hand, 1);
  const P = V(0.33, 2.11, -0.27);
  slingCord(s, [V(-0.49, 1.83, 0.17), V(-0.3, 2.08, 0.14), V(0.06, 2.19, -0.05), P.clone().add(V(0, 0.015, 0.05))], s.root);
  slingCord(s, [V(-0.5, 1.82, 0.14), V(-0.33, 1.99, -0.05), V(0.02, 2.08, -0.24), P.clone().add(V(-0.05, -0.02, -0.02))], s.root);
  const pc = s.grp(s.root, P.x, P.y, P.z, 0.6);
  s.add(pc, ell(0.13, 0.055, 0.085, 12, 7), C.leather, { y: -0.015 });
  s.add(pc, ell(0.072, 0.066, 0.068, 10, 8), I.stoneGrey, { y: 0.03, grain: 0.18 });
  // koniec sznura zwisający z pięści (pętla na palec)
  s.tube(s.root, [V(-0.53, 1.68, 0.19), V(-0.6, 1.56, 0.26), V(-0.55, 1.44, 0.24)], I.cream, { w: 0.018, seg: 8, rad: 4, nrm: V(0, 0, 1) });
  s.add(s.root, ell(0.032, 0.05, 0.032, 8, 6), I.burg, { x: -0.55, y: 1.42, z: 0.24 });

  // lewa ręka wysunięta: celuje, w dłoni zapasowy kamień
  const SL = V(0.39, 1.21, 0), EL = V(0.52, 1.13, 0.24), HL = V(0.44, 1.2, 0.54);
  arm(s, INKA, SL, EL, HL, V(0, 1, -0.2), { foreDeco: (f, L) => cuff(s, f, L - 0.1, 0.075, 0.194, I.red) });
  const lh = s.frame(s.root, HL, HL.clone().add(V(0, 1, 0)), V(-0.2, 0.2, 1));
  fist(s, INKA, lh, -1);
  s.add(lh, ell(0.062, 0.055, 0.058, 10, 7), I.stoneGrey, { y: 0.125, z: 0.02, grain: 0.18 });

  // głowa: llautu, zapasowa proca owinięta wokół czoła, pióro
  const g = head(s, INKA, { yaw: 0.14, mouth: 'shout', angry: true });
  hairCap(s, g, INKA.hair, { front: 0.6, side: 0.18, back: -0.55, off: 0.02 });
  longHair(s, g, INKA.hair, 0x2a1d14, 0.19);
  headBand(s, g, 0.122, 0.19, 0.046, I.red);
  for (const [dy, col] of [[0.0, I.cream], [0.028, I.burg]] as const) {
    const ring: THREE.Vector3[] = [];
    for (let i = 0; i < 32; i++) {
      const th = (i / 32) * Math.PI * 2;
      ring.push(headRing(th, 0.195 + dy + 0.011 * Math.sin(th * 8 + dy * 100), 0.04));
    }
    s.tube(g, ring, col, { w: 0.018, t: 0.018, closed: true, seg: 48, rad: 5, c: V(0, 0.2, 0) });
  }
  s.add(g, rbox(0.075, 0.06, 0.03, 0.012), I.teal, { y: 0.156, z: headRing(0, 0.156, 0.05).z });
  feather(s, g, headRing(Math.PI, 0.17, 0.04), V(0, 0.4, -0.35), V(0.02, 0.54, -0.43), 0.055, I.cream, V(0.3, 0.2, 1), I.black);
  feather(s, g, headRing(Math.PI - 0.4, 0.17, 0.04), V(0.14, 0.34, -0.35), V(0.2, 0.42, -0.45), 0.046, TEAM, V(0.3, 0.2, 1), null);
  earSpools(s, g, 0.042, C.wood);
  return s;
}

// ── 3. Gwardzista z champi ──────────────────────────────────────────────────

/** Champi: trzonek z ciemnego drewna i brązowa głowica-gwiazda (6 promieni + kolec). */
function champi(s: Sculpt, g: THREE.Object3D, down: number, up: number): void {
  s.tube(g, [V(0, -down, 0), V(0, up, 0)], C.woodDk, { w: 0.037, seg: 1, rad: 8, nrm: V(0, 0, 1) });
  s.add(g, ell(0.052, 0.044, 0.052, 8, 6), C.bronzeDk, { y: -down });
  wrap(s, g, -0.2, -0.08, 0.042, 3.5, C.leatherLt);
  wrap(s, g, up - 0.16, up - 0.09, 0.042, 2.5, I.red);
  const hub = s.grp(g, 0, up, 0, 0.26);
  s.add(hub, cyl(0.082, 0.082, 0.13, 12), C.bronzeDk);
  s.add(hub, cyl(0.09, 0.09, 0.03, 12), C.bronzeLt, { y: 0.06 });
  s.add(hub, cyl(0.09, 0.09, 0.03, 12), C.bronzeLt, { y: -0.06 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const d = V(Math.cos(a), 0, Math.sin(a));
    s.tube(hub, [d.clone().multiplyScalar(0.05), d.clone().multiplyScalar(0.165)], C.bronze, { w: 0.048, seg: 1, rad: 8, nrm: V(0, 1, 0), taper: (u) => 1 - 0.18 * u });
    s.add(hub, ell(0.058, 0.058, 0.058, 8, 6), C.bronzeLt, { x: d.x * 0.175, z: d.z * 0.175 });
  }
  s.add(hub, cone(0.056, 0.15, 10), C.bronzeLt, { y: 0.14 });
}

function sculptChampi(): Sculpt {
  const s = new Sculpt(71);
  const greave = (lo: THREE.Group): void => {
    cuff(s, lo, 0.07, 0.07, 0.232, I.red);
    cuff(s, lo, 0.02, 0.028, 0.238, C.gold);
    tassels(s, lo, 0.09, 0.11, 11, 0.09, 0.02, [I.cream, I.ochre], 1, 0.3);
  };
  leg(s, INKA, { sx: 1, knee: [0.01, 0.14], ankle: [0.01, 0.17], yaw: 0.18, sandals: true, shinDeco: greave });
  leg(s, INKA, { sx: -1, knee: [-0.02, -0.06], ankle: [-0.03, -0.18], yaw: -0.36, sandals: true, shinDeco: greave });

  const hips = s.grp(s.root);
  unku(s, hips, I.cream, 0.52);
  // szachownica na spódnicy
  const N = 16;
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < N; i++) {
      if ((i + r) % 2) continue;
      const th = ((i - 0.5) / N) * Math.PI * 2;
      skirtPatch(s, hips, 0.52, th, th + (Math.PI * 2) / N, 0.6 + r * 0.075, 0.675 + r * 0.075, I.black, 0.008);
    }
  }
  for (let i = 0; i < 22; i++) {
    const th = (i / 22) * Math.PI * 2;
    skirtPatch(s, hips, 0.52, th, th + Math.PI / 11, 0.53, 0.598, TEAM, 0.009, false, 2, 1);
  }
  garment(s, hips, I.teal, 0.81, 0.885, 0.04);
  torsoRim(s, hips, 0.85, 0.045, 0.016, C.leatherDk);
  s.add(hips, cyl(0.055, 0.055, 0.025, 14), C.gold, { y: 0.85, z: torsoZ(0, 0.85, 0.055), rx: Math.PI / 2 });

  const up = s.grp(s.root, 0, 0, 0, 0.1);
  torso(s, up, INKA);
  const M = 14;
  for (let r = 0; r < 5; r++) {
    for (let i = 0; i < M; i++) {
      if ((i + r) % 2) continue;
      const th = ((i - 0.5) / M) * Math.PI * 2;
      torsoPatch(s, up, th, th + (Math.PI * 2) / M, 0.89 + r * 0.082, 0.972 + r * 0.082, 0.031, I.black, false, 2, 2);
    }
  }
  // czerwony karczek w V → barwa gracza (przód i tył)
  for (const c of [0, Math.PI]) {
    s.add(up, surf(8, 6, (u, v) => {
      const y = 1.02 + 0.29 * v;
      const half = 0.06 + 0.84 * v;
      return torsoPoint(c - half + 2 * half * u, y, 0.047);
    }), TEAM);
    for (const q of [-1, 1]) {
      s.tube(up, [torsoPoint(c + q * 0.07, 1.02, 0.052), torsoPoint(c + q * 0.48, 1.165, 0.054), torsoPoint(c + q * 0.9, 1.31, 0.05)], C.gold,
        { w: 0.016, t: 0.01, seg: 8, rad: 4, c: V(0, 1.15, 0) });
    }
  }
  torsoRim(s, up, 1.31, 0.03, 0.018, TEAM);

  // prawa ręka: champi wzniesione nad bark
  const SR = V(-0.39, 1.21, 0), ER = V(-0.64, 1.09, 0.1), HR_ = V(-0.6, 1.37, 0.3);
  const armDeco = {
    upperDeco: (u: THREE.Group, L: number): void => { cuff(s, u, L * 0.42, 0.08, 0.218, C.gold); cuff(s, u, L * 0.42, 0.026, 0.228, I.red); },
    foreDeco: (f: THREE.Group, L: number): void => { cuff(s, f, L - 0.14, 0.14, 0.196, C.leather); cuff(s, f, L - 0.075, 0.025, 0.208, C.gold); },
  };
  arm(s, INKA, SR, ER, HR_, V(0.2, 0.2, 1), armDeco);
  const mc = s.frame(s.root, HR_, HR_.clone().add(V(-0.3, 0.94, -0.16)), V(0, 0.2, 1));
  fist(s, INKA, mc, 1);
  champi(s, mc, 0.34, 0.54);

  // lewa ręka: mała okrągła tarcza pullcanca
  const SL = V(0.39, 1.21, -0.02), EL = V(0.56, 0.98, 0.05), HL = V(0.48, 1.0, 0.32);
  arm(s, INKA, SL, EL, HL, V(-0.5, 0.2, 0.7), armDeco);
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.1, 1, 0)), V(-0.8, 0, 0.6));
  fist(s, INKA, fl, -1);
  const sh = s.grp(s.root, 0.57, 1.0, 0.45, 0.32);
  s.add(sh, cyl(0.245, 0.245, 0.05, 28), C.woodDk, { rx: Math.PI / 2 });
  s.add(sh, cyl(0.215, 0.215, 0.03, 28), TEAM, { z: 0.024, rx: Math.PI / 2 });
  const rim: THREE.Vector3[] = [];
  for (let i = 0; i < 28; i++) rim.push(V(Math.cos((i / 28) * Math.PI * 2) * 0.235, Math.sin((i / 28) * Math.PI * 2) * 0.235, 0.022));
  s.tube(sh, rim, C.bronze, { w: 0.03, t: 0.028, closed: true, seg: 40, rad: 6 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    s.add(sh, rbox(0.045, 0.045, 0.02, 0.006), i % 2 ? I.cream : I.black, { x: Math.cos(a) * 0.145, y: Math.sin(a) * 0.145, z: 0.043, rz: a });
  }
  s.add(sh, ell(0.075, 0.075, 0.055, 14, 6, Math.PI / 2), C.bronzeLt, { z: 0.036, rx: Math.PI / 2 });
  for (let i = 0; i < 7; i++) {
    const x = -0.12 + i * 0.04, y = -Math.sqrt(0.235 * 0.235 - x * x);
    s.tube(sh, [V(x, y, 0.01), V(x * 1.1, y - 0.12, 0.012)], i % 2 ? I.cream : I.red, { w: 0.016, seg: 2, rad: 4, nrm: V(0, 0, 1), taper: (u) => 1 - 0.4 * u });
  }

  // głowa: złote llautu z krążkiem, trzy pióra, orejones
  const g = head(s, INKA, { yaw: 0.08, mouth: 'calm', angry: true });
  hairCap(s, g, INKA.hair, { front: 0.62, side: 0.18, back: -0.55, off: 0.02 });
  longHair(s, g, INKA.hair, 0x2a1d14, 0.12);
  headBand(s, g, 0.12, 0.215, 0.048, C.gold);
  headBand(s, g, 0.153, 0.182, 0.062, I.red);
  for (let i = -2; i <= 2; i++) {
    const th = i * 0.3, p = headRing(th, 0.167, 0.068);
    s.add(g, rbox(0.022, 0.022, 0.012, 0.005), C.goldLt, { x: p.x, y: p.y, z: p.z, ry: th, detail: true });
  }
  const fz = headRing(0, 0.17, 0.066).z;
  s.add(g, cyl(0.062, 0.062, 0.022, 16), C.gold, { y: 0.2, z: fz, rx: Math.PI / 2 });
  s.add(g, ell(0.028, 0.028, 0.016, 10, 6), C.goldLt, { y: 0.2, z: fz + 0.014 });
  for (const [a, col] of [[-0.5, I.fTeal], [0, TEAM], [0.5, I.fTeal]] as const) {
    const base = V(Math.sin(a) * 0.12, 0.25, 0.12);
    feather(s, g, base, V(Math.sin(a) * 0.27, 0.45, 0.09), V(Math.sin(a) * 0.4, 0.6 - 0.06 * Math.abs(a), -0.06), 0.062, col, V(0, 0.2, 1), C.gold);
  }
  earSpools(s, g, 0.082, C.gold);
  return s;
}

// ── 4. Królewska Gwardia ────────────────────────────────────────────────────

function sculptGwardia(): Sculpt {
  const s = new Sculpt(73);
  const greave = (lo: THREE.Group, L: number): void => {
    cuff(s, lo, L * 0.52, L * 0.72, 0.226, C.gold);
    cuff(s, lo, L * 0.2, 0.04, 0.244, I.red);
    cuff(s, lo, L * 0.86, 0.04, 0.24, I.red);
  };
  leg(s, INKA, { sx: 1, knee: [0.02, 0.02], ankle: [0.03, 0.04], yaw: 0.2, sandals: true, shinDeco: greave });
  leg(s, INKA, { sx: -1, knee: [-0.02, 0.0], ankle: [-0.03, -0.02], yaw: -0.22, sandals: true, shinDeco: greave });

  const hips = s.grp(s.root);
  unku(s, hips, I.red, 0.47);
  for (let i = 0; i < 24; i++) {
    const th = (i / 24) * Math.PI * 2;
    skirtPatch(s, hips, 0.47, th, th + Math.PI / 12, 0.48, 0.53, C.gold, 0.01, false, 2, 1);
    skirtPatch(s, hips, 0.47, th + 0.015, th + 0.12, 0.555, 0.585, i % 2 ? I.black : C.goldLt, 0.009, true);
  }
  for (let i = 0; i < 12; i++) {
    const th = (i / 12) * Math.PI * 2;
    skirtPatch(s, hips, 0.47, th - 0.17, th + 0.17, 0.62, 0.73, i % 2 ? C.gold : I.black, 0.008, false, 4, 2);
    skirtPatch(s, hips, 0.47, th - 0.075, th + 0.075, 0.648, 0.702, i % 2 ? I.burg : I.fTeal, 0.014, true);
  }
  garment(s, hips, C.gold, 0.81, 0.89, 0.042);
  for (let i = 0; i < 18; i++) torsoPatch(s, hips, i * 0.349, i * 0.349 + 0.14, 0.828, 0.872, 0.049, i % 2 ? I.red : I.fTeal, true, 1, 1);
  // tumi za pasem: półksiężycowe ostrze + figurka rękojeści
  const tm = s.grp(hips, 0.14, 0.81, torsoZ(0.14, 0.81, 0.075), 0.25);
  plate(s, tm, [[-0.085, -0.075], [-0.055, -0.115], [0, -0.135], [0.055, -0.115], [0.085, -0.075], [0.02, -0.07], [0.018, 0.035], [-0.018, 0.035], [-0.02, -0.07]], 0.03, C.goldLt, 0.012);
  s.add(tm, rbox(0.065, 0.065, 0.045, 0.016), C.gold, { y: 0.06, z: 0.012 });
  s.add(tm, ell(0.018, 0.018, 0.014, 6, 4), I.fTeal, { y: 0.062, z: 0.04, detail: true });

  const up = s.grp(s.root, 0, 0, 0, 0.06);
  torso(s, up, INKA);
  for (let i = -3; i <= 3; i++) tocapu(s, up, i * 0.26, 0.945, 0.1, 0.036, i % 2 ? C.gold : I.black, i % 2 ? I.burg : C.goldLt, 0.034);
  // złoty pektorał słoneczny
  const sunZ = torsoZ(0, 1.13, 0.052);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    s.add(up, cone(0.03, 0.085, 6), i % 2 ? C.gold : C.goldLt, { x: Math.sin(a) * 0.135, y: 1.13 + Math.cos(a) * 0.135, z: sunZ, rz: -a, s: [1, 1, 0.45] });
  }
  s.add(up, cyl(0.11, 0.11, 0.035, 24), C.gold, { y: 1.13, z: sunZ, rx: Math.PI / 2 });
  s.add(up, cyl(0.072, 0.072, 0.02, 20), C.goldLt, { y: 1.13, z: sunZ + 0.022, rx: Math.PI / 2 });
  for (const q of [-1, 1]) s.add(up, ell(0.014, 0.012, 0.008, 6, 4), C.goldDk, { x: q * 0.026, y: 1.145, z: sunZ + 0.034 });
  s.add(up, rbox(0.046, 0.012, 0.01, 0.004), C.goldDk, { y: 1.105, z: sunZ + 0.033 });
  torsoRim(s, up, 1.31, 0.034, 0.024, C.gold);
  // długi płaszcz yacolla w barwie gracza
  cloak(s, up, TEAM, I.burg, 0.3, 0.29, 0.47, C.gold);
  for (const q of [-1, 1]) cloakStrap(s, up, q, 0.29, TEAM, V(q * 0.27, 1.3, 0.14), 0.04);
  // złote naramienniki
  for (const q of [-1, 1]) {
    s.add(up, ell(0.15, 0.085, 0.155, 14, 6, Math.PI * 0.55), C.gold, { x: q * 0.36, y: 1.3, rz: -q * 0.42 });
    s.add(up, ell(0.162, 0.03, 0.167, 14, 3), C.goldDk, { x: q * 0.372, y: 1.282, rz: -q * 0.42 });
  }

  // prawa ręka: halabarda pionowo
  const armDeco = {
    foreDeco: (f: THREE.Group, L: number): void => { cuff(s, f, L - 0.14, 0.14, 0.198, C.gold); cuff(s, f, L - 0.14, 0.03, 0.21, I.red); },
  };
  const SR = V(-0.39, 1.21, 0), ER = V(-0.59, 0.98, 0.04), HR_ = V(-0.64, 1.02, 0.34);
  arm(s, INKA, SR, ER, HR_, V(0.2, 0.9, 0.1), armDeco);
  const hb = s.frame(s.root, HR_, HR_.clone().add(V(-0.03, 1, 0)), HR_.clone().sub(ER));
  fist(s, INKA, hb, 1);
  s.tube(s.root, [V(-0.62, 0.04, 0.34), V(-0.675, 2.14, 0.34)], C.woodDk, { w: 0.035, seg: 1, rad: 8, nrm: V(0, 0, 1) });
  s.add(s.root, cone(0.042, 0.12, 8), C.bronze, { x: -0.62, y: 0.06, z: 0.34, rx: Math.PI });
  for (const y of [0.62, 1.42]) s.add(s.root, cyl(0.046, 0.046, 0.05, 10), C.gold, { x: -0.62 - (y / 2.14) * 0.055, y, z: 0.34 });
  const top = s.grp(s.root, -0.674, 2.11, 0.34);
  s.add(top, cyl(0.062, 0.062, 0.14, 12), C.gold);
  // ostrze półksiężycowe na zewnątrz, obuch-gwiazda do środka
  const bl = s.grp(top, 0, 0, 0, Math.PI);
  axeBlade(s, bl, 0, 0.82);
  for (const [dx, dy] of [[1, 0], [0.7, 0.7], [0.7, -0.7]] as const) {
    s.add(top, cone(0.033, 0.1, 7), C.goldLt, { x: dx * 0.11, y: dy * 0.09, rz: Math.atan2(-dx, dy) });
  }
  s.tube(top, [V(0, 0.07, 0), V(0, 0.27, 0)], C.bronzeLt, { w: 0.05, t: 0.022, seg: 6, rad: 7, nrm: V(0, 0, 1), taper: (u) => Math.max(0.05, Math.sin(Math.min(1, 0.3 + u * 0.7) * Math.PI)) });
  // proporzec z piór pod głowicą (barwa gracza)
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const o = V(Math.sin(a), 0, Math.cos(a));
    s.tube(top, [V(o.x * 0.04, -0.09, o.z * 0.04), V(o.x * 0.11, -0.17, o.z * 0.11), V(o.x * 0.12, -0.31 - (i % 2) * 0.05, o.z * 0.12)], i % 3 === 2 ? I.fYellow : TEAM,
      { w: 0.04, t: 0.014, seg: 5, rad: 4, nrm: o, taper: (u) => 0.5 + 0.7 * Math.sin(Math.PI * u * 0.85) });
  }

  // lewa ręka: wysoka tarcza z tocapu
  const SL = V(0.39, 1.21, -0.02), EL = V(0.58, 0.98, 0.02), HL = V(0.52, 0.96, 0.28);
  arm(s, INKA, SL, EL, HL, V(-0.5, 0.2, 0.7), armDeco);
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.05, 1, 0)), V(-0.8, 0, 0.6));
  fist(s, INKA, fl, -1);
  const sh = s.grp(s.root, 0.6, 0.9, 0.41, 0.3);
  s.add(sh, rbox(0.46, 0.8, 0.055, 0.026), C.gold);
  s.add(sh, rbox(0.38, 0.72, 0.03, 0.012), TEAM, { z: 0.024 });
  // środkowy pas tocapu 2 × 4 i złote słońce
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const x = (c - 1) * 0.105, y = -0.075 - r * 0.105;
      s.add(sh, rbox(0.092, 0.092, 0.018, 0.006), (r + c) % 2 ? C.gold : I.black, { x, y, z: 0.042 });
      s.add(sh, rbox(0.042, 0.042, 0.018, 0.005), (r + c) % 2 ? I.burg : C.goldLt, { x, y, z: 0.05, detail: true });
    }
  }
  s.add(sh, cyl(0.082, 0.082, 0.024, 20), C.goldLt, { y: 0.19, z: 0.045, rx: Math.PI / 2 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    s.add(sh, cone(0.024, 0.065, 6), C.gold, { x: Math.sin(a) * 0.11, y: 0.19 + Math.cos(a) * 0.11, z: 0.045, rz: -a, s: [1, 1, 0.4] });
  }
  for (let i = 0; i < 10; i++) {
    const x = -0.19 + i * 0.042;
    s.tube(sh, [V(x, -0.39, 0.01), V(x * 1.05, -0.5, 0.015)], i % 2 ? C.gold : I.red, { w: 0.017, seg: 2, rad: 4, nrm: V(0, 0, 1), taper: (u) => 1 - 0.35 * u });
  }

  // głowa: złota korona z zębami i wachlarz piór, wielkie orejones
  const g = head(s, INKA, { yaw: 0.05, mouth: 'stern', angry: false });
  hairCap(s, g, INKA.hair, { front: 0.62, side: 0.18, back: -0.55, off: 0.018 });
  longHair(s, g, INKA.hair, 0x2a1d14, 0.12);
  headBand(s, g, 0.118, 0.225, 0.05, C.gold);
  headBand(s, g, 0.138, 0.162, 0.064, I.red);
  for (let i = 0; i < 14; i++) {
    const th = (i / 14) * Math.PI * 2;
    const p = headRing(th, 0.205, 0.03);
    s.add(g, cone(0.036, 0.095, 6), C.gold, { x: p.x, y: 0.26, z: p.z, ry: th, s: [1, 1, 0.5] });
  }
  const fz = headRing(0, 0.19, 0.064).z;
  s.add(g, cyl(0.078, 0.078, 0.028, 20), C.goldLt, { y: 0.21, z: fz + 0.008, rx: Math.PI / 2 });
  s.add(g, ell(0.033, 0.033, 0.018, 10, 6), I.fTeal, { y: 0.21, z: fz + 0.026 });
  const cols: Col[] = [I.fRed, I.fYellow, I.fTeal, TEAM, TEAM, TEAM, I.fTeal, I.fYellow, I.fRed];
  cols.forEach((col, i) => {
    const a = ((i - 4) / 4) * 1.1;
    const base = V(Math.sin(a) * 0.18, 0.25, -0.02);
    const len = 0.45 - 0.1 * Math.abs(a);
    feather(s, g, base, V(Math.sin(a) * (0.18 + len * 0.55), 0.25 + Math.cos(a) * len * 0.62, -0.04),
      V(Math.sin(a) * (0.18 + len), 0.24 + Math.cos(a) * len, -0.11), 0.065, col, V(0, 0.15, 1), C.gold);
  });
  earSpools(s, g, 0.105, C.gold);
  return s;
}

export function buildTopornikBrazG8(ownerColor: number): THREE.Group {
  return unit('braz-topornik-inka', sculptTopornik, ownerColor);
}

export function buildHuaracocBrazG8(ownerColor: number): THREE.Group {
  return unit('braz-huaracoc', sculptHuaracoc, ownerColor);
}

export function buildChampiBrazG8(ownerColor: number): THREE.Group {
  return unit('braz-champi', sculptChampi, ownerColor);
}

export function buildKrolewskaGwardiaBrazG8(ownerColor: number): THREE.Group {
  return unit('braz-krolewska-gwardia', sculptGwardia, ownerColor);
}

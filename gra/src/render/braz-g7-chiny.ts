/**
 * braz-g7-chiny.ts — HALABARDNIK SHANG („Shang Halberdier”) i HU BEN WEI — Gwardia Tygrysa (super-jednostka),
 * epoka BRĄZU, styl avatara Roblox (R-WEB-GRAFIKA-BRAZ-20261230-G7).
 *
 * Opisy: dyspozycje/autobot/runs/R-WEB-GRAFIKA-BRAZ-20261230-G7/opisy-jednostek.md.
 * Układ: przód = +Z, lewa ręka = +X, prawa = -X, stopy na y = 0.
 */
import * as THREE from 'three';
import { V, TEAM, TEAM_DK, rbox, ell, cyl, cone, prism, shell, superR, type Sculpt } from './kamien-roblox-g1';
import {
  B, arm, head, fist, torso, sash, belt, leaf, rig, metalAt, type BrazRig, type Skin,
} from './braz-roblox-avatar';
import { INK, INK_LT, shieldFrame, ovalPts, rimPts, spear, boot, stride, skirt, skirtBand, fretwork } from './braz-g7-wspolne';

const CSKIN: Skin = { base: 0xe2ad76, dk: 0xc38c58 };
const LAQ = 0xb3231a, LAQ_DK = 0x6e120e, LAQ_BK = 0x26181a, LAQ_BK_LT = 0x45292a, ROBE = 0x3a2420, HEMP = 0xe0c88a;
const TIGER = 0xe8791c, TIGER_LT = 0xf59b35, STRIPE = 0x1a0f0a, WHITE = 0xf6ecd6, BOOTC = 0x241816;

/** Pancerz lamelkowy: rzędy płytek dookoła torsu (z wiązaniem). */
function lamellar(s: Sculpt, g: THREE.Object3D, A: (y: number) => number, Bz: (y: number) => number, plate: number, plate2: number, lace: number): void {
  const n = 22;
  for (let row = 0; row < 4; row++) {
    const y = 0.905 + row * 0.092;
    for (let i = 0; i < n; i++) {
      const th = ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
      const a = A(y) + 0.04, b = Bz(y) + 0.044;
      if (row === 3 && Math.abs(Math.sin(th)) > 0.93) continue;
      const rd = superR(a, b, 5, th);
      s.add(g, new THREE.BoxGeometry(0.07, 0.096, 0.03), (i + row) % 2 ? plate : plate2, { x: Math.sin(th) * rd, y, z: Math.cos(th) * rd, ry: th, rx: -0.06 });
      s.add(g, rbox(0.018, 0.03, 0.01, 0.004), lace, { x: Math.sin(th) * (rd + 0.019), y: y + 0.022, z: Math.cos(th) * (rd + 0.019), ry: th, detail: true });
    }
    s.add(g, shell(() => [A(y) + 0.052, Bz(y) + 0.056], y - 0.054, y - 0.04, { t: 0.014, N: 32, R: 1, n: 5 }), lace);
  }
}

/** Naramiennik lamelkowy (3 zachodzące płyty) po stronie q. */
function pauldron(s: Sculpt, q: number, cols: [number, number, number], trim: 'team' | number): void {
  const g = s.grp(s.root, q * 0.42, 1.27, 0.01);
  g.rotation.z = -q * 0.45;
  for (let i = 0; i < 3; i++) {
    s.add(g, rbox(0.24 + i * 0.012, 0.075, 0.31 + i * 0.012, 0.035, { k: 2 }), cols[i]!, { x: q * i * 0.014, y: 0.035 - i * 0.065 });
    s.add(g, rbox(0.25 + i * 0.012, 0.017, 0.32 + i * 0.012, 0.007), trim === 'team' ? TEAM_DK : trim, { x: q * i * 0.014, y: 0.001 - i * 0.065 });
  }
}

/** Cienki wąs i mała bródka. */
function thinMoustache(s: Sculpt, g: THREE.Object3D): void {
  for (const q of [-1, 1]) {
    s.tube(g, [V(q * 0.008, -0.108, 0.27), V(q * 0.08, -0.116, 0.282), V(q * 0.125, -0.165, 0.27), V(q * 0.14, -0.225, 0.262)], INK,
      { w: 0.014, t: 0.012, seg: 8, rad: 4, nrm: V(0, 0, 1), taper: leaf });
  }
  s.tube(g, [V(0, -0.2, 0.262), V(0, -0.27, 0.265), V(0, -0.34, 0.245)], INK, { w: 0.042, t: 0.022, seg: 5, rad: 6, nrm: V(0, 0, 1), taper: (u) => 1 - 0.8 * u });
}

// ── Halabardnik Shang ───────────────────────────────────────────────────────

export function sculptShang(): BrazRig {
  const r = rig(263);
  const s = r.s, m = r.m;
  const [L, R] = stride(r, CSKIN, 'bare', 0.13, -0.11, 0.04);
  boot(r, L, BOOTC, 'round', LAQ);
  boot(r, R, BOOTC, 'round', LAQ);

  // spodnie i szata do kolan z meandrem
  for (const o of [L, R]) {
    const lo = s.frame(s.root, V(o.sx * 0.165 + o.knee[0], 0.42, o.knee[1]), V(o.sx * 0.175 + o.ankle[0], 0.13, o.ankle[1]), V(0, 0, 1));
    s.add(lo, rbox(0.25, 0.3, 0.26, 0.09), ROBE, { y: 0.07 });
    s.add(lo, shell(() => [0.132, 0.136], 0.19, 0.235, { t: 0.024, N: 20, R: 1, n: 3.6 }), LAQ);
  }
  const hips = s.grp(s.root, 0, 0, 0, -0.03);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), LAQ_DK, { y: 0.755 });
  skirt(s, hips, ROBE, 0.43, 0.065, 0.012);
  skirtBand(s, hips, LAQ, 0.43, 0.44, 0.465, 0.065);
  skirtBand(s, hips, LAQ, 0.43, 0.575, 0.6, 0.065);
  fretwork(s, hips, HEMP, 0.43, 0.52, 0.075, 12, 0.065);
  // fartuch z czerwonej laki z przodu
  s.add(hips, rbox(0.19, 0.33, 0.035, 0.015), LAQ, { y: 0.615, z: 0.305, rx: -0.13 });
  for (const x of [-0.083, 0.083]) s.add(hips, rbox(0.016, 0.32, 0.012, 0.005), HEMP, { x, y: 0.615, z: 0.327, rx: -0.13 });
  s.add(hips, rbox(0.075, 0.075, 0.012, 0.006), HEMP, { y: 0.56, z: 0.332, rx: -0.13, rz: Math.PI / 4 });
  belt(s, hips, 0.34, 0.243, false);
  sash(s, hips, 0.347, 0.25, -0.16, 0.24, 0.8);

  // tors: szata, pancerz lamelkowy, lustro z brązu
  const up = s.grp(s.root, 0, 0, 0, 0.04);
  const { A, Bz } = torso(s, up, CSKIN);
  s.add(up, shell((v) => { const y = 0.82 + 0.45 * v; return [A(y) + 0.022, Bz(y) + 0.026]; }, 0.82, 1.27, { t: 0.02, N: 40, R: 3, n: 5 }), LAQ_DK);
  s.add(up, rbox(0.46, 0.09, 0.3, 0.045), LAQ_DK, { y: 1.27 });
  lamellar(s, up, A, Bz, LAQ, 0xc93424, LAQ_BK);
  for (const q of [-1, 1]) s.tube(up, [V(q * 0.14, 1.325, 0.12), V(q * 0.055, 1.25, Bz(1.25) + 0.05), V(-q * 0.02, 1.2, Bz(1.2) + 0.068)], HEMP, { w: 0.026, t: 0.012, seg: 6, rad: 4, nrm: V(0, 0, 1) });
  const mUp = metalAt(r, up);
  m.add(mUp, ell(0.1, 0.1, 0.035, 20, 8), B.bronze, { y: 1.07, z: Bz(1.07) + 0.075 });
  m.add(mUp, ell(0.062, 0.062, 0.028, 16, 6), B.bronzeLt, { y: 1.07, z: Bz(1.07) + 0.095 });
  m.add(mUp, ell(0.018, 0.018, 0.018, 8, 5), B.bronzeDk, { y: 1.07, z: Bz(1.07) + 0.125 });
  pauldron(s, -1, [LAQ, 0xc93424, LAQ], 'team');
  pauldron(s, 1, [LAQ, 0xc93424, LAQ], 'team');

  // obie ręce na drzewcu ge (po skosie przed ciałem)
  const HR = V(-0.5, 1.13, 0.34), HL = V(-0.22, 0.79, 0.47);
  const SR = V(-0.4, 1.215, 0.02);
  const ER = V(-0.63, 0.99, 0.07);
  arm(s, SR, ER, HR, V(0.8, 0.1, 0.6), CSKIN, { sleeve: LAQ_DK, trim: HEMP, bracer: LAQ_BK });
  const SL = V(0.4, 1.21, 0.02);
  const EL = V(0.27, 0.9, 0.27);
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), CSKIN, { sleeve: LAQ_DK, trim: HEMP, bracer: LAQ_BK });
  const d = HR.clone().sub(HL).normalize();
  const fr = s.frame(s.root, HR, HR.clone().add(d), HR.clone().sub(ER));
  fist(s, fr, 1, CSKIN);
  const fl = s.frame(s.root, HL, HL.clone().add(d), HL.clone().sub(EL));
  fist(s, fl, -1, CSKIN);
  // drzewce: +y ku ostrzu, płaszczyzna ostrza (XY układu) zwrócona do widza
  const pole = s.frame(s.root, HR, HR.clone().add(d), V(0.0, -0.1, 1));
  const top = 0.85, bottom = -(HR.distanceTo(HL) + 0.5);
  s.tube(pole, [V(0, bottom, 0), V(0, top, 0)], LAQ_DK, { w: 0.034, seg: 1, rad: 8, nrm: V(0, 0, 1) });
  for (const y of [-0.14, -0.62, 0.17, 0.32]) s.add(pole, cyl(0.042, 0.042, 0.035, 10, true), HEMP, { y });
  for (const y of [top - 0.27, top - 0.215, top - 0.05]) s.add(pole, cyl(0.048, 0.048, 0.04, 10, true), B.strap, { y });
  s.add(pole, cyl(0.052, 0.052, 0.06, 10, true), TEAM, { y: top - 0.33 });
  for (const q of [-1, 0, 1]) {
    s.tube(pole, [V(0, top - 0.33, 0.05), V(q * 0.07 - 0.03, top - 0.45, 0.075), V(q * 0.11 - 0.05, top - 0.58, 0.08)], q ? TEAM : TEAM_DK,
      { w: 0.045, t: 0.01, seg: 6, rad: 4, nrm: V(0, 0, 1), taper: (u) => 1 - 0.65 * u });
  }
  // ostrze ge: poprzeczne, czubek w bok i lekko w dół; trzon (nei) po drugiej stronie. +x układu drzewca.
  const gy = top - 0.13;
  const sx = V(1, 0, 0).applyQuaternion(pole.quaternion).x < 0 ? 1 : -1; // ostrze ku zewnętrznej stronie (świat −X)
  const mp = metalAt(r, pole);
  const P = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [x * sx, y]);
  m.add(mp, prism(P([[0.02, 0.078], [0.18, 0.068], [0.33, 0.056], [0.47, 0.0], [0.33, -0.05], [0.18, -0.048], [0.09, -0.078], [0.062, -0.2], [0.02, -0.21]]), 0.032), B.bronze, { y: gy, z: -0.016 });
  m.add(mp, prism(P([[-0.02, -0.052], [-0.17, -0.06], [-0.18, 0.058], [-0.12, 0.07], [-0.02, 0.055]]), 0.028), B.bronzeDk, { y: gy, z: -0.014 });
  for (const q of [-1, 1]) m.tube(mp, [V(sx * 0.03, gy + 0.008, q * 0.018), V(sx * 0.2, gy + 0.012, q * 0.02), V(sx * 0.43, gy, q * 0.01)], B.bronzeLt, { w: 0.016, t: 0.012, seg: 6, rad: 4, nrm: V(0, 0, q), taper: (u) => 1 - 0.7 * u });
  m.add(mp, cyl(0.048, 0.048, 0.2, 10), B.bronzeDk, { y: gy - 0.02 });
  m.add(mp, cyl(0.02, 0.046, 0.09, 10), B.bronzeLt, { y: top + 0.04 });
  m.add(mp, cyl(0.046, 0.038, 0.09, 10), B.bronzeDk, { y: bottom + 0.03 });
  m.add(mp, cone(0.038, 0.07, 8), B.bronze, { y: bottom - 0.045, rx: Math.PI });

  // głowa: hełm z maską taotie i tulejką na pióropusz
  const g = head(s, { yaw: 0.06, mouth: 'firm', angry: true }, CSKIN);
  s.add(g, rbox(0.575, 0.34, 0.3, 0.13, { k: 2 }), INK, { y: 0.02, z: -0.12 });
  thinMoustache(s, g);
  // nakarczek z lamelek (laka)
  for (let row = 0; row < 3; row++) {
    s.add(g, shell((_v, th) => (Math.cos(th) < -0.1 ? [0.335 + row * 0.018, 0.32 + row * 0.018] : [0.2, 0.19]), 0.012 - row * 0.085, 0.095 - row * 0.085, { t: 0.03, N: 36, R: 1, n: 3.2 }), row === 1 ? 0xc93424 : LAQ);
  }
  const gm = metalAt(r, g);
  m.add(gm, ell(0.33, 0.27, 0.315, 24, 9, Math.PI / 2), B.bronze, { y: 0.17 });
  m.add(gm, shell((v) => [0.352 - 0.014 * v, 0.337 - 0.014 * v], 0.135, 0.205, { t: 0.05, N: 36, n: 3 }), B.bronzeDk);
  m.tube(gm, [V(0, 0.2, 0.33), V(0, 0.38, 0.22), V(0, 0.455, 0), V(0, 0.38, -0.22), V(0, 0.2, -0.32)], B.bronzeLt, { w: 0.022, t: 0.022, seg: 14, rad: 5, c: V(0, 0.15, 0) });
  // maska taotie: nos, oczy, zwinięte rogi
  m.add(gm, prism([[-0.05, 0.14], [0.05, 0.14], [0.035, 0.25], [0.02, 0.33], [-0.02, 0.33], [-0.035, 0.25]], 0.04), B.bronzeLt, { z: 0.315, rx: -0.3 });
  for (const q of [-1, 1]) {
    m.add(gm, ell(0.058, 0.044, 0.03, 14, 7), B.bronzeLt, { x: q * 0.115, y: 0.235, z: 0.308 });
    s.add(g, ell(0.026, 0.024, 0.016, 10, 6), STRIPE, { x: q * 0.115, y: 0.235, z: 0.336 });
    m.tube(gm, [V(q * 0.05, 0.3, 0.3), V(q * 0.15, 0.33, 0.285), V(q * 0.24, 0.3, 0.23), V(q * 0.235, 0.235, 0.24), V(q * 0.195, 0.25, 0.27)], B.bronzeLt, { w: 0.022, t: 0.018, seg: 12, rad: 5, c: V(0, 0.2, 0), taper: (u) => 1.1 - 0.5 * u });
    // nausznice
    const ck = s.grp(gm, q * 0.318, -0.01, 0.02);
    ck.rotation.y = q * Math.PI / 2;
    m.add(ck, prism([[-0.1, 0.15], [0.1, 0.15], [0.09, -0.06], [0.04, -0.15], [-0.07, -0.13], [-0.095, -0.04]], 0.03), B.bronze, { z: -0.015 });
    m.add(ck, ell(0.036, 0.036, 0.018, 10, 5), B.bronzeLt, { y: 0.025, z: 0.022 });
  }
  m.add(gm, cyl(0.04, 0.056, 0.14, 10), B.bronzeDk, { y: 0.5 });
  m.add(gm, cyl(0.052, 0.052, 0.025, 10), B.bronzeLt, { y: 0.575 });
  s.add(g, ell(0.08, 0.09, 0.08, 12, 9), TEAM, { y: 0.66 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    s.tube(g, [V(0, 0.63, 0), V(Math.sin(a) * 0.1, 0.71, Math.cos(a) * 0.1), V(Math.sin(a) * 0.17, 0.62, Math.cos(a) * 0.17 - 0.04), V(Math.sin(a) * 0.19, 0.51, Math.cos(a) * 0.19 - 0.08)], i % 2 ? TEAM : TEAM_DK,
      { w: 0.036, t: 0.022, seg: 8, rad: 5, c: V(0, 0.55, 0), taper: (u) => 1 - 0.7 * u });
  }
  return r;
}

// ── Hu Ben Wei (Gwardia Tygrysa) ────────────────────────────────────────────

/** Pysk tygrysa w układzie g (płaszczyzna XY, lico +z), skala k. */
function tigerFace(s: Sculpt, g: THREE.Object3D, z: number, k: number): void {
  const f = s.grp(g, 0, 0, z);
  f.scale.setScalar(k);
  s.add(f, ell(0.2, 0.185, 0.035, 18, 8), TIGER);
  for (const q of [-1, 1]) {
    s.add(f, ell(0.062, 0.062, 0.03, 12, 7), TIGER, { x: q * 0.145, y: 0.16 });
    s.add(f, ell(0.033, 0.033, 0.014, 10, 6), WHITE, { x: q * 0.147, y: 0.165, z: 0.027 });
    s.add(f, ell(0.05, 0.034, 0.014, 12, 7), 0xf7d63c, { x: q * 0.078, y: 0.04, z: 0.034, rz: q * 0.32 });
    s.add(f, ell(0.015, 0.03, 0.01, 8, 6), STRIPE, { x: q * 0.076, y: 0.04, z: 0.046 });
    s.tube(f, [V(q * 0.022, 0.07, 0.048), V(q * 0.085, 0.1, 0.05), V(q * 0.155, 0.075, 0.035)], STRIPE, { w: 0.016, t: 0.009, seg: 6, rad: 4, nrm: V(0, 0, 1), taper: leaf });
    for (const [y0, y1] of [[0.0, -0.012], [-0.055, -0.085]] as [number, number][]) {
      s.tube(f, [V(q * 0.198, y0, 0.012), V(q * 0.12, (y0 + y1) / 2, 0.038)], STRIPE, { w: 0.016, t: 0.008, seg: 2, rad: 4, nrm: V(0, 0, 1), taper: (u) => 1 - 0.75 * u });
    }
    s.add(f, ell(0.066, 0.052, 0.03, 12, 7), WHITE, { x: q * 0.052, y: -0.078, z: 0.034 });
    s.add(f, cone(0.017, 0.062, 6), WHITE, { x: q * 0.058, y: -0.138, z: 0.052, rx: Math.PI });
    s.tube(f, [V(q * 0.06, -0.07, 0.066), V(q * 0.17, -0.055, 0.062)], WHITE, { w: 0.006, t: 0.005, seg: 1, rad: 3, detail: true });
  }
  s.add(f, ell(0.038, 0.028, 0.022, 10, 6), STRIPE, { y: -0.034, z: 0.056 });
  s.add(f, ell(0.055, 0.03, 0.016, 10, 6), LAQ_DK, { y: -0.135, z: 0.03 });
  for (const [x, y, rz] of [[0, 0.135, 0], [-0.05, 0.128, -0.4], [0.05, 0.128, 0.4]] as [number, number, number][]) {
    s.add(f, rbox(0.022, 0.082, 0.014, 0.006), STRIPE, { x, y, z: 0.029, rz });
  }
}

export function sculptHuBen(): BrazRig {
  const r = rig(271);
  const s = r.s, m = r.m;
  const [L, R] = stride(r, CSKIN, 'bare', 0.09, -0.07, 0.055);
  boot(r, L, BOOTC, 'round', TIGER);
  boot(r, R, BOOTC, 'round', TIGER);
  // nagolenniki z brązu
  for (const o of [L, R]) {
    const lo = s.frame(s.root, V(o.sx * 0.165 + o.knee[0], 0.42, o.knee[1]), V(o.sx * 0.175 + o.ankle[0], 0.13, o.ankle[1]), V(0, 0, 1));
    s.add(lo, rbox(0.246, 0.22, 0.254, 0.08), LAQ_DK, { y: 0.07 });
    const ml = metalAt(r, lo);
    // w układzie goleni +y biegnie w dół, +z do przodu
    m.add(ml, rbox(0.16, 0.2, 0.04, 0.018), B.bronze, { y: 0.075, z: 0.128 });
    m.add(ml, ell(0.04, 0.04, 0.022, 10, 5), B.bronzeLt, { y: 0.045, z: 0.152 });
  }

  // szata czerwona, lakowe płyty biodrowe
  const hips = s.grp(s.root, 0, 0, 0, -0.02);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), LAQ_DK, { y: 0.755 });
  skirt(s, hips, LAQ, 0.42, 0.075, 0.012);
  skirtBand(s, hips, LAQ_BK, 0.42, 0.43, 0.458, 0.075);
  skirtBand(s, hips, HEMP, 0.42, 0.545, 0.56, 0.075);
  fretwork(s, hips, HEMP, 0.42, 0.5, 0.062, 12, 0.075);
  const mHips = metalAt(r, hips);
  for (const x of [-0.215, -0.072, 0.072, 0.215]) {
    s.add(hips, rbox(0.13, 0.22, 0.04, 0.016), LAQ_BK, { x, y: 0.69, z: 0.29 - Math.abs(x) * 0.1, rx: -0.13, ry: x * 0.9 });
    m.add(mHips, ell(0.026, 0.026, 0.016, 8, 5), B.bronzeLt, { x, y: 0.62, z: 0.325 - Math.abs(x) * 0.1 });
  }
  belt(s, hips, 0.345, 0.248, false);
  sash(s, hips, 0.352, 0.255, -0.15, 0.27, 0.8);
  m.add(mHips, ell(0.07, 0.062, 0.028, 14, 7), B.bronze, { y: 0.825, z: 0.27 });
  for (const q of [-1, 1]) s.add(hips, ell(0.012, 0.014, 0.008, 6, 4), STRIPE, { x: q * 0.024, y: 0.836, z: 0.298 });

  // tors: czarny pancerz lamelkowy z brązowymi płytami i czerwonym wiązaniem
  const up = s.grp(s.root, 0, 0, 0, 0.02);
  const { A, Bz } = torso(s, up, CSKIN, 1.08);
  s.add(up, shell((v) => { const y = 0.82 + 0.45 * v; return [A(y) + 0.022, Bz(y) + 0.026]; }, 0.82, 1.27, { t: 0.02, N: 40, R: 3, n: 5 }), LAQ_DK);
  s.add(up, rbox(0.48, 0.09, 0.31, 0.045), LAQ_DK, { y: 1.27 });
  lamellar(s, up, A, Bz, LAQ_BK, LAQ_BK_LT, LAQ);
  const mUp = metalAt(r, up);
  for (const q of [-1, 1]) {
    m.add(mUp, ell(0.082, 0.082, 0.032, 18, 7), B.bronze, { x: q * 0.115, y: 1.13, z: Bz(1.13) + 0.07 });
    m.add(mUp, ell(0.034, 0.034, 0.024, 10, 5), B.bronzeLt, { x: q * 0.115, y: 1.13, z: Bz(1.13) + 0.098 });
  }
  m.add(mUp, shell(() => [0.2, 0.19], 1.272, 1.335, { t: 0.04, N: 28, R: 1, n: 3 }), B.bronze);

  // płaszcz ze skóry tygrysa na plecach: płat z pręgami, łapy i ogon
  const pelt: [number, number][] = [[-0.31, 0.02], [0.31, 0.02], [0.37, -0.2], [0.41, -0.55], [0.3, -0.5], [0.24, -0.72], [0.1, -0.6], [0, -0.75], [-0.1, -0.6], [-0.24, -0.72], [-0.3, -0.5], [-0.41, -0.55], [-0.37, -0.2]];
  const cape = s.grp(up, 0, 1.3, -Bz(1.3) - 0.07);
  cape.rotation.x = 0.17;
  s.add(cape, prism(pelt, 0.04), TIGER, { z: -0.03, grain: 0.07 });
  s.add(cape, rbox(0.6, 0.1, 0.09, 0.04), TIGER_LT, { y: 0.01, z: -0.005 });
  s.tube(cape, rimPts(pelt, -0.012), TEAM, { w: 0.02, t: 0.02, closed: true, seg: 48, rad: 4, nrm: V(0, 0, -1) });
  for (const y of [-0.13, -0.27, -0.41]) for (const q of [-1, 1]) {
    s.tube(cape, [V(q * 0.36, y - 0.02, -0.038), V(q * 0.21, y + 0.005, -0.045), V(q * 0.07, y - 0.05, -0.04)], STRIPE,
      { w: 0.03, t: 0.008, seg: 6, rad: 4, nrm: V(0, 0, -1), taper: (u) => 1 - 0.8 * u });
  }
  s.tube(cape, [V(0, -0.02, -0.045), V(0, -0.34, -0.045), V(0, -0.54, -0.042)], STRIPE, { w: 0.022, t: 0.008, seg: 8, rad: 4, nrm: V(0, 0, -1), taper: (u) => 1 - 0.6 * u });
  s.tube(cape, [V(0, -0.66, -0.03), V(0.04, -0.82, -0.07), V(0.14, -0.9, -0.08), V(0.24, -0.85, -0.06)], TIGER, { w: 0.045, seg: 14, rad: 8, nrm: V(0, 0, -1), taper: (u) => 1 - 0.25 * u });
  for (const [x, y] of [[0.022, -0.76], [0.115, -0.885]] as [number, number][]) s.add(cape, ell(0.05, 0.035, 0.05, 8, 5), STRIPE, { x, y, z: -0.072 });

  // naramienniki w tygrysie pręgi
  for (const q of [-1, 1]) {
    const g2 = s.grp(s.root, q * 0.435, 1.28, 0.01);
    g2.rotation.z = -q * 0.42;
    s.add(g2, rbox(0.27, 0.16, 0.34, 0.075, { k: 2 }), TIGER, { grain: 0.06 });
    for (const x of [-0.07, 0.01, 0.085]) {
      s.add(g2, rbox(0.028, 0.026, 0.35, 0.01), STRIPE, { x, y: 0.08 - Math.abs(x) * 0.15, rz: -x });
      for (const z of [-1, 1]) s.add(g2, rbox(0.028, 0.11, 0.014, 0.006), STRIPE, { x, y: 0.03, z: z * 0.172, rz: q * 0.35 });
    }
    const mg2 = metalAt(r, g2);
    m.add(mg2, rbox(0.285, 0.035, 0.355, 0.014), B.bronze, { y: -0.075 });
  }

  // SZTANDAR na plecach (znak super-jednostki)
  const bn = s.grp(s.root, -0.1, 0, -0.385);
  bn.rotation.z = 0.05;
  s.add(bn, cyl(0.024, 0.024, 1.5, 8), LAQ_DK, { y: 1.7 });
  // uchwyt na plecach: skórzana tuleja i klamra do pancerza
  s.add(bn, rbox(0.085, 0.2, 0.075, 0.024), B.strap, { y: 1.1 });
  for (const y of [1.04, 1.16]) s.add(bn, rbox(0.1, 0.035, 0.09, 0.012), B.leatherLt, { y });
  s.add(bn, rbox(0.07, 0.1, 0.14, 0.024), B.leatherDk, { y: 1.1, z: 0.09 });
  s.add(bn, cyl(0.018, 0.018, 0.5, 6), LAQ_DK, { x: 0.23, y: 2.38, rz: Math.PI / 2 });
  s.add(bn, rbox(0.42, 0.56, 0.026, 0.01), TEAM, { x: 0.245, y: 2.09 });
  for (const x of [0.11, 0.245, 0.38]) s.add(bn, prism([[-0.066, 0], [0.066, 0], [0, -0.13]], 0.022), TEAM_DK, { x, y: 1.81, z: -0.011 });
  for (const q of [-1, 1]) {
    for (const [y, rz] of [[2.23, 0.25], [2.09, -0.2], [1.95, 0.25]] as [number, number][]) {
      s.add(bn, prism([[-0.21, -0.012], [0.02, -0.036], [0.19, 0], [0.02, 0.036]], 0.008), STRIPE, { x: 0.245, y, z: q * 0.02 - 0.004, rz });
    }
  }
  s.add(bn, rbox(0.44, 0.04, 0.036, 0.012), HEMP, { x: 0.245, y: 2.37 });
  const mbn = metalAt(r, bn);
  m.add(mbn, ell(0.042, 0.042, 0.042, 10, 6), B.bronzeLt, { y: 2.45 });
  m.add(mbn, cone(0.036, 0.14, 8), B.bronzeLt, { y: 2.55 });

  // PRAWA ręka: halabarda ji pionowo
  const SR = V(-0.43, 1.215, 0.02);
  const ER = SR.clone().addScaledVector(V(-0.7, -0.71, 0.04).normalize(), 0.28);
  const HR = ER.clone().addScaledVector(V(-0.02, 0.2, 0.98).normalize(), 0.31);
  arm(s, SR, ER, HR, V(0.8, 0.1, 0.6), CSKIN, { sleeve: LAQ, trim: HEMP, bracer: LAQ_BK });
  const sd = V(-0.07, 1, 0.07).normalize();
  const sp = s.frame(s.root, HR, HR.clone().add(sd), HR.clone().sub(ER));
  fist(s, sp, 1, CSKIN);
  const above = 2.12 - HR.y;
  spear(r, sp, { below: HR.y - 0.12, above, wood: LAQ_DK, pennant: TEAM, pennantDk: TEAM_DK });
  const msp = metalAt(r, sp);
  const side = V(1, 0, 0).applyQuaternion(sp.quaternion).x < 0 ? 1 : -1; // sierp na zewnątrz (świat −X)
  const P = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [x * side, y]);
  // boczne ostrze sierpowe (yue) i mała przeciwwaga po drugiej stronie
  m.add(msp, prism(P([[0.03, -0.03], [0.11, -0.055], [0.19, -0.14], [0.25, -0.12], [0.275, 0.0], [0.25, 0.12], [0.19, 0.14], [0.11, 0.055], [0.03, 0.03]]), 0.028), B.bronze, { y: above - 0.005, z: -0.014 });
  m.tube(msp, [V(side * 0.19, above - 0.14, 0), V(side * 0.262, above - 0.07, 0), V(side * 0.278, above, 0), V(side * 0.262, above + 0.07, 0), V(side * 0.19, above + 0.14, 0)], B.bronzeLt, { w: 0.014, t: 0.022, seg: 12, rad: 5, nrm: V(0, 0, 1) });
  m.add(msp, prism(P([[-0.03, -0.032], [-0.14, -0.012], [-0.14, 0.012], [-0.03, 0.032]]), 0.024), B.bronzeDk, { y: above - 0.005, z: -0.012 });

  // LEWA ręka: tarcza z pyskiem tygrysa
  const SL = V(0.43, 1.21, 0.02);
  const EL = SL.clone().addScaledVector(V(0.42, -0.88, 0.2).normalize(), 0.27);
  const HL = EL.clone().addScaledVector(V(0.12, 0.14, 0.98).normalize(), 0.28);
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), CSKIN, { sleeve: LAQ, trim: HEMP, bracer: LAQ_BK });
  const nS = V(0.42, 0.08, 0.9).normalize();
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.9, 0.05, 0.42)), nS);
  fist(s, fl, -1, CSKIN);
  const { sh, mg } = shieldFrame(r, HL.clone().addScaledVector(nS, 0.15).add(V(0.07, -0.04, 0)), nS);
  const shp = ovalPts(0.27, 0.36, 4, 32);
  s.add(sh, prism(shp, 0.045), LAQ_BK, { z: -0.022 });
  s.add(sh, prism(ovalPts(0.235, 0.325, 4, 32), 0.022), TEAM, { z: 0.016 });
  m.tube(mg, rimPts(shp, 0.022), B.bronze, { w: 0.026, t: 0.026, closed: true, seg: 48, rad: 6, nrm: V(0, 0, 1) });
  tigerFace(s, sh, 0.048, 1.02);
  for (const [x, y] of [[-0.19, 0.27], [0.19, 0.27], [-0.19, -0.27], [0.19, -0.27], [0, -0.3]] as [number, number][]) {
    m.add(mg, ell(0.026, 0.026, 0.018, 8, 5), B.bronzeLt, { x, y, z: 0.042 });
  }
  s.add(sh, rbox(0.4, 0.055, 0.03, 0.012), B.wood, { z: -0.036 });

  // głowa: kaptur z tygrysiej skóry
  const g = head(s, { yaw: 0.05, mouth: 'firm', angry: true }, CSKIN);
  thinMoustache(s, g);
  s.add(g, rbox(0.575, 0.3, 0.3, 0.12, { k: 2 }), INK, { y: 0.02, z: -0.12 });
  for (const q of [-1, 1]) s.tube(g, [V(q * 0.29, 0.1, 0.07), V(q * 0.292, -0.07, 0.11), V(q * 0.25, -0.19, 0.14)], INK_LT, { w: 0.032, t: 0.022, seg: 6, rad: 5, c: V(0, 0, 0), taper: leaf });
  // kopuła kaptura + tył i boki
  s.add(g, ell(0.355, 0.265, 0.345, 24, 10, Math.PI / 2), TIGER, { y: 0.155, grain: 0.05 });
  s.add(g, shell((v) => [0.36 - 0.012 * v, 0.345 - 0.012 * v], (th) => Math.cos(th) > 0.55 ? 0.15 : Math.cos(th) > 0 ? -0.02 : -0.2, 0.17, { t: 0.05, N: 40, R: 3, n: 3.2 }), TIGER, { grain: 0.05 });
  // pręgi na kopule
  for (const [a, len] of [[1.2, 1], [-1.2, 1], [2.2, 1.1], [-2.2, 1.1], [3.14, 1.2], [1.75, 0.8], [-1.75, 0.8]] as [number, number][]) {
    s.tube(g, [V(Math.sin(a) * 0.365, 0.1, Math.cos(a) * 0.35), V(Math.sin(a) * 0.32, 0.29, Math.cos(a) * 0.31), V(Math.sin(a + 0.12) * 0.17 * len, 0.405, Math.cos(a + 0.12) * 0.17 * len)], STRIPE,
      { w: 0.034, t: 0.01, seg: 8, rad: 4, c: V(0, 0.1, 0), taper: (u) => 1 - 0.75 * u });
  }
  // pysk tygrysa nad czołem: brwi, oczy, nos, wąsy i kły
  for (const q of [-1, 1]) {
    s.add(g, ell(0.085, 0.085, 0.05, 12, 8), TIGER, { x: q * 0.245, y: 0.4, z: 0.04 });
    s.add(g, ell(0.048, 0.048, 0.02, 10, 6), WHITE, { x: q * 0.245, y: 0.403, z: 0.085 });
    s.add(g, ell(0.052, 0.034, 0.02, 12, 7), 0xf7d63c, { x: q * 0.11, y: 0.305, z: 0.305, rz: q * 0.3, rx: -0.45 });
    s.add(g, ell(0.016, 0.028, 0.012, 8, 6), STRIPE, { x: q * 0.108, y: 0.306, z: 0.323, rx: -0.45 });
    s.tube(g, [V(q * 0.035, 0.335, 0.31), V(q * 0.12, 0.372, 0.29), V(q * 0.215, 0.325, 0.255)], STRIPE, { w: 0.022, t: 0.012, seg: 8, rad: 4, c: V(0, 0.2, 0), taper: leaf });
    s.add(g, ell(0.085, 0.052, 0.05, 12, 8), WHITE, { x: q * 0.075, y: 0.185, z: 0.338 });
    s.add(g, cone(0.03, 0.135, 8), WHITE, { x: q * 0.19, y: 0.085, z: 0.32, rx: Math.PI, rz: -q * 0.12 });
    s.add(g, cone(0.018, 0.06, 6), WHITE, { x: q * 0.075, y: 0.12, z: 0.355, rx: Math.PI });
  }
  s.add(g, ell(0.052, 0.038, 0.03, 10, 7), STRIPE, { y: 0.23, z: 0.375 });
  for (const [x, rz] of [[0, 0], [-0.055, -0.4], [0.055, 0.4]] as [number, number][]) s.add(g, rbox(0.022, 0.085, 0.018, 0.007), STRIPE, { x, y: 0.37, z: 0.27, rx: -0.75, rz });
  const gm = metalAt(r, g);
  m.add(gm, shell(() => [0.367, 0.352], 0.135, 0.165, { t: 0.02, N: 40, R: 1, n: 3.2 }), B.bronzeLt);
  return r;
}

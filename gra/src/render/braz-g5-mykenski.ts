/**
 * braz-g5-mykenski.ts — WOJOWNIK MYKEŃSKI („Mycenaean Warrior”, Grecja, epoka BRĄZU)
 * w stylu avatara Roblox (R-WEB-GRAFIKA-BRAZ-20261230-G5). Zastępuje `buildMycenaeanWarrior`
 * z `jednostki-p4-melee.ts`; wpięcie w `units.ts` (buildNamedUnit → 'wojownik mykensk' / 'mycenaean warrior').
 *
 *  - hełm z kłów dzika: skórzana czapa i cztery rzędy zakrzywionych płytek (łuk na przemian), kita gracza;
 *  - pancerz wzorowany na zbroi z Dendry: kirys, wysoki kołnierz, duże naramienniki, trzy obręcze na biodrach,
 *    nagolennice — wszystko z brązu;
 *  - tarcza ósemkowa ze skóry wołowej w łaty, talia i medaliony w kolorze gracza;
 *  - miecz typu Naue II (broń jak w dotychczasowym modelu), pochwa na rzemieniu; broda bez wąsów.
 * KOLOR GRACZA: kita hełmu, pas i medaliony tarczy, szarfa z połami, lamówki tuniki.
 */
import * as THREE from 'three';
import { V, TEAM, TEAM_DK, rbox, ell, cyl, cone, prism, shell, superR } from './kamien-roblox-g1';
import {
  C, SHOULDER_L, SHOULDER_R, arm, elbow, leg, head, napeHair, fist, torso, vest, kilt, hem, belt, sash,
  slab, patch, shieldFrame, ring, leaf, arcPts, rig, metalAt, bakeRig, buildG5Token, disposeRig,
  type G5Baked, type Rig, type Skin, type Surf,
} from './braz-g5-avatar';

const SKIN: Skin = { base: 0xd8955c, dk: 0xb87642 };
const TUNIC = 0xc8932e;

/** Zarys tarczy ósemkowej: półszerokość w funkcji wysokości (dolny płat większy). */
const SH_Y0 = -0.56, SH_Y1 = 0.54;
function halfW(y: number): number {
  const lobe = (c: number, rx: number, ry: number): number => {
    const d = (y - c) / ry;
    return d * d >= 1 ? 0 : rx * Math.sqrt(1 - d * d);
  };
  return Math.max(0.012, lobe(-0.24, 0.355, 0.325), lobe(0.265, 0.28, 0.28), y > -0.2 && y < 0.2 ? 0.2 : 0);
}
const surf: Surf = (u, y) => {
  const h = halfW(y);
  return V(u * h, y, 0.12 * (1 - u * u) * Math.min(1, h / 0.3));
};

function figureEightShield(r: Rig, sh: THREE.Group): void {
  const s = r.s;
  s.add(sh, slab(surf, SH_Y0, SH_Y1, 0.045, 8, 20), C.linenLt);
  // łaty skóry wołowej (jak na freskach)
  const spots: [number, number, number, number, number][] = [
    [-0.16, -0.34, 0.12, 0.1, 0x3b2314], [0.17, -0.2, 0.1, 0.085, 0x6e4020], [-0.05, -0.13, 0.085, 0.055, 0x3b2314],
    [0.1, -0.44, 0.1, 0.07, 0x6e4020], [0.13, 0.33, 0.085, 0.075, 0x3b2314], [-0.14, 0.22, 0.08, 0.09, 0x6e4020],
    [-0.04, 0.43, 0.07, 0.045, 0x3b2314], [-0.24, -0.16, 0.05, 0.075, 0x6e4020],
  ];
  spots.forEach(([x, y, rx, ry, col], i) => s.add(sh, patch(surf, halfW, x, y, rx, ry, 0.028, i * 1.7), col, { grain: 0.12 }));
  const mg = metalAt(r, sh);
  // brązowe obrzeże po całym zarysie
  const outline: THREE.Vector3[] = [];
  const n = 26;
  for (let i = 0; i <= n; i++) { const y = SH_Y0 + 0.012 + (SH_Y1 - SH_Y0 - 0.024) * (i / n); outline.push(surf(1, y)); }
  for (let i = n; i >= 0; i--) { const y = SH_Y0 + 0.012 + (SH_Y1 - SH_Y0 - 0.024) * (i / n); outline.push(surf(-1, y)); }
  r.m.tube(mg, outline, C.bronze, { w: 0.03, t: 0.03, closed: true, seg: 64, rad: 5, nrm: V(0, 0, 1) });
  // pionowe żebro
  r.m.tube(mg, arcPts(10, (u) => { const p = surf(0, -0.5 + u * 0.98); p.z += 0.03; return p; }), C.bronzeDk,
    { w: 0.022, t: 0.018, seg: 16, rad: 4, nrm: V(0, 0, 1) });
  // talia i medaliony w kolorze gracza
  s.tube(sh, arcPts(8, (u) => { const p = surf(u * 1.9 - 0.95, 0.02); p.z += 0.03; return p; }), TEAM,
    { w: 0.062, t: 0.016, seg: 14, rad: 6, nrm: V(0, 0, 1) });
  for (const [y, rad] of [[-0.27, 0.085], [0.27, 0.065]] as [number, number][]) {
    const p = surf(0, y);
    r.m.add(mg, cyl(rad + 0.025, rad + 0.03, 0.03, 16), C.bronzeLt, { y, z: p.z + 0.035, rx: Math.PI / 2 });
    s.add(sh, cyl(rad, rad, 0.03, 16), TEAM, { y, z: p.z + 0.05, rx: Math.PI / 2 });
    r.m.add(mg, ell(0.026, 0.026, 0.022, 8, 4, Math.PI / 2), C.bronzeLt, { y, z: p.z + 0.064, rx: Math.PI / 2 });
  }
  // tył: drewniane żebra i uchwyt
  s.add(sh, rbox(0.05, 0.9, 0.04, 0.014), C.woodDk, { z: 0.085 });
  s.add(sh, rbox(0.4, 0.055, 0.035, 0.012), C.wood, { z: 0.06 });
}

/** Hełm z kłów dzika na głowie `g`. */
function tuskHelmet(r: Rig, g: THREE.Group): void {
  const s = r.s, m = r.m;
  const base = 0.118;
  // skórzana czapa stożkowata
  s.add(g, shell((v) => { const k = 1 - 0.6 * v * v; return [0.318 * k, 0.302 * k]; }, base, 0.46, { t: 0.05, N: 36, R: 5, n: 3 }), C.leather);
  s.add(g, ell(0.135, 0.07, 0.128, 14, 5, Math.PI / 2), C.leatherDk, { y: 0.45 });
  // cztery rzędy kłów, łuk na przemian w lewo i w prawo
  for (let row = 0; row < 4; row++) {
    const y = base + 0.042 + row * 0.082;
    const v = (y - base) / (0.46 - base), k = 1 - 0.6 * v * v;
    const n = 15 - row * 2, bend = row % 2 ? -1 : 1;
    for (let i = 0; i < n; i++) {
      const a = ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
      const rd = superR(0.318 * k, 0.302 * k, 3, a) + 0.008;
      const P = (da: number, dy: number, dr: number): THREE.Vector3 =>
        V(Math.sin(a + da) * (rd + dr), y + dy, Math.cos(a + da) * (rd + dr));
      const w = (0.85 / n) * bend;
      // półksiężyc: końce po jednej stronie, brzuch po drugiej
      s.tube(g, [P(-w * 0.45, -0.042, -0.004), P(w * 0.3, -0.02, 0.014), P(w * 0.45, 0.006, 0.014), P(w * 0.2, 0.028, 0.004), P(-w * 0.45, 0.042, -0.014)],
        i % 3 === 0 ? C.tuskDk : C.tusk,
        { w: 0.025, t: 0.013, seg: 4, rad: 4, nrm: V(Math.sin(a), 0, Math.cos(a)), taper: (u) => 0.25 + 0.95 * Math.sin(u * Math.PI), detail: i % 2 === 1 });
    }
    s.add(g, shell(() => { const kk = 1 - 0.6 * ((y + 0.041 - base) / (0.46 - base)) ** 2; return [0.32 * kk, 0.304 * kk]; },
      y + 0.034, y + 0.047, { t: 0.02, N: 30, R: 1, n: 3 }), C.leatherDk, { detail: true });
  }
  s.add(g, shell(() => [0.33, 0.314], base - 0.022, base + 0.012, { t: 0.04, N: 36, n: 3 }), C.leatherDk);
  // policzki z drobnymi kłami
  for (const q of [-1, 1]) {
    s.add(g, rbox(0.05, 0.25, 0.17, 0.022, { mm: [1, 2, 1], def: (v) => { if (v.y < 0) v.z *= 1 + v.y * 2; } }), C.leather, { x: q * 0.298, y: 0.0, z: -0.01 });
    for (let i = 0; i < 3; i++) s.add(g, rbox(0.022, 0.03, 0.13 - i * 0.025, 0.009), C.tusk, { x: q * 0.326, y: 0.06 - i * 0.065, z: -0.01 });
  }
  // tulejka i kita gracza
  const mg = metalAt(r, g);
  m.add(mg, cyl(0.035, 0.055, 0.09, 10), C.bronze, { y: 0.54 });
  m.add(mg, ell(0.048, 0.035, 0.048, 10, 5), C.bronzeLt, { y: 0.59 });
  for (let i = 0; i < 11; i++) {
    const f = (i / 10 - 0.5) * 2, side = (i % 3 - 1) * 0.07;
    s.tube(g, [V(0, 0.6, 0), V(side * 0.7, 0.75 - 0.03 * f * f, f * 0.11 - 0.05), V(side * 1.4, 0.69 - 0.1 * Math.abs(f), f * 0.2 - 0.16), V(side * 1.7, 0.52 - 0.12 * (1 - f), f * 0.17 - 0.3)],
      i % 2 ? TEAM : TEAM_DK, { w: 0.045, t: 0.026, seg: 6, rad: 5, nrm: V(0, 1, 0), taper: leaf });
  }
}

/** Miecz Naue II w układzie pięści (+y = klinga). */
function naueSword(r: Rig, sp: THREE.Group): void {
  const s = r.s, m = r.m;
  s.add(sp, rbox(0.066, 0.24, 0.062, 0.026), C.leatherDk, { y: 0.0 });
  for (const y of [-0.07, 0.0, 0.07]) s.add(sp, cyl(0.014, 0.014, 0.074, 6), C.bone, { y, rx: Math.PI / 2 });
  const mg = metalAt(r, sp);
  m.add(mg, ell(0.062, 0.038, 0.05, 10, 6), C.bronzeLt, { y: -0.145 });
  m.add(mg, rbox(0.2, 0.052, 0.085, 0.022), C.bronze, { y: 0.135 });
  for (const q of [-1, 1]) m.add(mg, rbox(0.05, 0.085, 0.07, 0.022), C.bronze, { x: q * 0.075, y: 0.11, rz: q * 0.5 });
  m.add(mg, prism([[-0.05, 0], [0.05, 0], [0.045, 0.16], [0.072, 0.42], [0.056, 0.55], [0, 0.69], [-0.056, 0.55], [-0.072, 0.42], [-0.045, 0.16]], 0.028),
    C.bronzeLt, { y: 0.155, z: -0.014 });
  for (const q of [-1, 1]) {
    m.tube(mg, [V(0, 0.16, q * 0.017), V(0, 0.48, q * 0.019), V(0, 0.8, q * 0.006)], 0xffe6ac,
      { w: 0.014, t: 0.012, seg: 8, rad: 4, nrm: V(0, 0, q), taper: (u) => 1 - 0.7 * u });
  }
}

function sculpt(): Rig {
  const r = rig(211);
  const s = r.s, m = r.m;
  const legs = [
    leg(s, { sx: 1, knee: [0.01, 0.1], ankle: [0.015, 0.14], yaw: 0.14 }, SKIN),
    leg(s, { sx: -1, knee: [-0.015, -0.04], ankle: [-0.03, -0.11], yaw: -0.3 }, SKIN),
  ];
  // nagolennice
  for (const l of legs) {
    const mg = metalAt(r, l.shin);
    m.add(mg, shell((v) => [0.126 - 0.006 * (1 - v), 0.13 - 0.006 * (1 - v)], 0.0, l.len - 0.02, { t: 0.02, N: 24, R: 2, n: 3.4 }), C.bronze);
    for (const y of [0.012, l.len - 0.035]) m.add(mg, shell(() => [0.133, 0.137], y - 0.012, y + 0.012, { t: 0.012, N: 16, R: 1, n: 3.4 }), C.bronzeLt, { detail: true });
    m.add(mg, ell(0.07, 0.075, 0.035, 10, 6), C.bronzeLt, { y: 0.01, z: 0.125 });
  }

  // biodra: tunika, trzy obręcze płytowe (Dendra), pas i szarfa
  const hips = s.grp(s.root, 0, 0, 0, -0.02);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), TUNIC, { y: 0.755 });
  kilt(s, hips, 0.44, 0.8, TUNIC);
  hem(s, hips, 0.455, TEAM);
  const mh = metalAt(r, hips);
  for (let i = 0; i < 3; i++) {
    const y = 0.755 - i * 0.082, a = 0.34 + i * 0.022, b = 0.248 + i * 0.022;
    m.add(mh, shell((v) => [a - 0.02 * v, b - 0.02 * v], y - 0.055, y + 0.036, { t: 0.026, N: 28, R: 2, n: 4.2 }), i === 1 ? C.bronzeDk : C.bronze);
    m.add(mh, shell(() => [a + 0.004, b + 0.004], y - 0.06, y - 0.044, { t: 0.016, N: 28, R: 1, n: 4.2 }), C.bronzeLt, { detail: true });
  }
  belt(s, hips, C.leatherDk, C.leatherLt, 0.822, 0.09);
  sash(s, hips, -0.14, 0.3, 0.825);

  // tors: kirys, kołnierz, naramienniki
  const up = s.grp(s.root, 0, 0, 0, 0.03);
  const t = torso(s, up, SKIN);
  vest(s, up, t, 0.82, 1.2, 0.02, TUNIC);
  const mu = metalAt(r, up);
  m.add(mu, shell((v) => { const y = 0.86 + 0.42 * v; return [t.A(y) + 0.045 + 0.012 * Math.sin(v * Math.PI), t.Bz(y) + 0.052 + 0.016 * Math.sin(v * Math.PI)]; },
    0.86, (th) => 1.295 - 0.08 * Math.pow(Math.abs(Math.sin(th)), 4), { t: 0.03, N: 40, R: 4, n: 4.6 }), 0xe8ae4e);
  // mostek i linie mięśni kirysu
  m.tube(mu, [V(0, 1.24, t.Bz(1.24) + 0.072), V(0, 1.08, t.Bz(1.08) + 0.085), V(0, 0.9, t.Bz(0.9) + 0.064)], C.bronzeLt,
    { w: 0.012, t: 0.01, seg: 8, rad: 4, nrm: V(0, 0, 1) });
  for (const q of [-1, 1]) {
    m.tube(mu, [V(q * 0.02, 1.13, t.Bz(1.13) + 0.082), V(q * 0.11, 1.09, t.Bz(1.09) + 0.082), V(q * 0.2, 1.14, t.Bz(1.14) + 0.064)], C.bronzeDk,
      { w: 0.012, t: 0.008, seg: 8, rad: 4, nrm: V(0, 0, 1) });
  }
  for (const [y, col] of [[0.875, C.bronzeLt], [1.265, C.bronzeLt]] as [number, number][]) {
    m.add(mu, shell(() => [t.A(y) + 0.052, t.Bz(y) + 0.059], y - 0.013, y + 0.013, { t: 0.02, N: 28, R: 1, n: 4.6 }), col, { detail: true });
  }
  // wysoki kołnierz (gorget)
  m.add(mu, shell((v) => [0.2 - 0.03 * v, 0.19 - 0.02 * v], 1.265, 1.375, { t: 0.035, N: 28, R: 2, n: 3 }), C.bronzeDk);
  m.add(mu, shell(() => [0.182, 0.182], 1.362, 1.386, { t: 0.035, N: 28, R: 1, n: 3 }), C.bronzeLt);
  // rzemień pochwy przez pierś i pochwa u lewego biodra
  s.tube(up, [V(-0.24, 1.25, t.Bz(1.25) + 0.065), V(0.0, 1.07, t.Bz(1.07) + 0.1), V(0.27, 0.9, t.Bz(0.9) + 0.06)], C.leatherDk,
    { w: 0.032, t: 0.01, seg: 10, rad: 4, nrm: V(0, 0, 1) });
  const k = s.grp(hips, 0.36, 0.82, -0.14);
  k.rotation.set(0.62, 0, 0.16);
  s.add(k, rbox(0.11, 0.66, 0.055, 0.025, { mm: [1, 3, 1], def: (v) => { if (v.y < -0.18) v.x *= 1 + (v.y + 0.18) * 2.6; } }), C.leatherDk, { y: -0.36 });
  const mk = metalAt(r, k);
  m.add(mk, rbox(0.13, 0.06, 0.07, 0.022), C.bronze, { y: -0.05 });
  m.add(mk, cone(0.036, 0.09, 8), C.bronze, { y: -0.715, rx: Math.PI });

  // PRAWA ręka: miecz wzniesiony do pchnięcia
  const S = SHOULDER_R(), H = V(-0.62, 1.12, 0.38);
  const E = elbow(S, H, V(-1, -0.5, -0.3));
  arm(s, S, E, H, V(0.6, 0.2, 0.6), SKIN, { sleeve: TUNIC, trim: TEAM, bracer: C.leatherDk });
  const sd = V(-0.42, 0.74, 0.52).normalize();
  const sp = s.frame(s.root, H, H.clone().add(sd), V(0.1, 0.35, 1));
  fist(s, sp, 1, SKIN);
  naueSword(r, sp);

  // LEWA ręka: tarcza ósemkowa
  const SL = SHOULDER_L(), HL = V(0.5, 0.92, 0.27);
  const EL = elbow(SL, HL, V(1, -0.4, -0.5));
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), SKIN, { sleeve: TUNIC, trim: TEAM, bracer: C.leatherDk });
  const nS = V(0.62, 0.06, 0.78).normalize();
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.78, 0.05, 0.62)), nS);
  fist(s, fl, -1, SKIN);
  const shPos = HL.clone().addScaledVector(nS, 0.06).add(V(0.07, -0.16, 0));
  const sh = shieldFrame(s, shPos, nS);
  figureEightShield(r, sh);

  // naramienniki (nad ramionami, po rękach — żeby przykryły barki)
  for (const q of [-1, 1]) {
    const px = q * 0.4;
    m.add(mu, ell(0.19, 0.145, 0.2, 18, 7, Math.PI / 2), C.bronze, { x: px, y: 1.235, z: 0.01, rz: -q * 0.32 });
    m.add(mu, ell(0.21, 0.09, 0.215, 18, 5, Math.PI / 2), C.bronzeDk, { x: q * 0.43, y: 1.19, z: 0.01, rz: -q * 0.55 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.7;
      m.add(mu, ell(0.02, 0.02, 0.018, 6, 4), C.bronzeLt, { x: px + Math.sin(a) * 0.13 + q * 0.03, y: 1.325, z: 0.01 + Math.cos(a) * 0.14, detail: true });
    }
  }

  // głowa: broda bez wąsów, długie włosy, hełm z kłów
  const g = head(s, { yaw: 0.05, mouth: 'firm', beard: 'chin', angry: true, hairCol: C.hairDk }, SKIN);
  napeHair(s, g, C.hairDk, C.hair, 0.46);
  tuskHelmet(r, g);
  ring(s, up, 1.385, 0.13, 0.135, 0.02, C.leatherDk, true);
  return r;
}

let baked: G5Baked | null = null;

export function buildMykenskiBrazG5(ownerColor_: number): THREE.Group {
  baked ??= bakeRig(sculpt);
  return buildG5Token(baked, ownerColor_, 'braz-mykenski');
}

/** Zwolnienie wspólnych geometrii modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeMykenskiBrazG5Geometries(): void {
  if (baked) disposeRig(baked);
  baked = null;
}

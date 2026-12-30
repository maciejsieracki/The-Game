/**
 * braz-g5-avatar.ts — wspólne klocki „avatar Roblox” dla jednostek cywilizacji epoki BRĄZU
 * (R-WEB-GRAFIKA-BRAZ-20261230-G5: Mykeńczyk, Sherden, khopesh, Medżaj, Tyrreńczyk, Szekelesz).
 *
 * Rzeźbiarz, prymitywy, wypiek i LOD pochodzą z `kamien-roblox-g1.ts` (bez zmian w tamtym pliku), więc figurki mają
 * ten sam wzrost, styl i koszt rysowania co jednostki epoki kamienia z F1041. METAL (brąz, złoto) to osobna rzeźba
 * (`Rig.m`) wypiekana do trzeciego mesha z połyskliwym materiałem: żeton = maks. 3 meshe (ciało / kolor gracza / metal),
 * geometrie wspólne dla wszystkich żetonów danego typu.
 *
 * Układ: przód = +Z, góra = +Y, LEWA ręka = +X, stopy na y = 0; wymiary w jednostkach modelu (wzrost ok. 2.0).
 */
import * as THREE from 'three';
import {
  Sculpt, V, TEAM, TEAM_DK, rbox, ell, cyl, prism, shell, superR,
  bake, buildToken, type Baked, type Col,
} from './kamien-roblox-g1';

// ── paleta (sRGB; oświetlenie mapy jest mocne, więc kolory nasycone) ──────
export const C = {
  hairDk: 0x1d120a, hair: 0x35200f, hairLt: 0x5c3716, strap: 0x3f2510,
  leather: 0x7a4c26, leatherDk: 0x52311a, leatherLt: 0xa87c46,
  linen: 0xeee2c0, linenDk: 0xc3ad7c, linenLt: 0xfaf0d4,
  wood: 0x9b6030, woodDk: 0x653a1c, woodLt: 0xbd8647,
  bone: 0xeee0bd, tusk: 0xf6ecd0, tuskDk: 0xd6c39a, sinew: 0xd9c89c,
  bronze: 0xd99a3e, bronzeLt: 0xf6c870, bronzeDk: 0x9c6a24,
  gold: 0xf2c440, goldLt: 0xffe08a, goldDk: 0xb8871f,
  eye: 0xfbf5ea, iris: 0x5a2e12, pupil: 0x130904, lip: 0x3a140b,
} as const;

/** Karnacja jednej figurki (skóra i cień). */
export interface Skin { base: number; dk: number }

/** Para rzeźb: `s` — wszystko poza metalem (+ kolor gracza), `m` — metal (osobny, błyszczący mesh). */
export interface Rig { s: Sculpt; m: Sculpt }

export function rig(seed: number): Rig {
  return { s: new Sculpt(seed), m: new Sculpt(seed + 1000) };
}

/** Układ w rzeźbie metalu o tym samym położeniu co grupa `g` w rzeźbie ciała (dłoń z bronią, tarcza, głowa). */
export function metalAt(r: Rig, g: THREE.Object3D): THREE.Group {
  r.s.root.updateMatrixWorld(true);
  const out = r.m.grp();
  g.matrixWorld.decompose(out.position, out.quaternion, out.scale);
  return out;
}

export const leaf = (u: number): number =>
  u < 0.35 ? 0.62 + 0.38 * Math.sin((u / 0.35) * Math.PI / 2) : Math.pow(Math.cos(((u - 0.35) / 0.65) * Math.PI / 2), 0.85);

export const arcPts = (n: number, f: (u: number) => THREE.Vector3): THREE.Vector3[] =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n));

// ── ręce i nogi ────────────────────────────────────────────────────────────

export const SHOULDER_R = (): THREE.Vector3 => V(-0.4, 1.215, 0.02);
export const SHOULDER_L = (): THREE.Vector3 => V(0.4, 1.21, 0.02);
export const UPPER_ARM = 0.29;
export const FORE_ARM = 0.31;

/** Łokieć dla ręki z barku `S` do dłoni `H`; `pole` = kierunek, w który wystaje łokieć. */
export function elbow(S: THREE.Vector3, H: THREE.Vector3, pole: THREE.Vector3): THREE.Vector3 {
  const dir = H.clone().sub(S);
  const d = Math.min(Math.max(dir.length(), 0.08), UPPER_ARM + FORE_ARM - 0.005);
  dir.normalize();
  const along = (UPPER_ARM * UPPER_ARM - FORE_ARM * FORE_ARM + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, UPPER_ARM * UPPER_ARM - along * along));
  const perp = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  return S.clone().addScaledVector(dir, along).addScaledVector(perp, h);
}

/** Pięść obejmująca trzonek: układ lokalny y = oś trzonka, z = kierunek przedramienia. */
export function fist(s: Sculpt, g: THREE.Object3D, thumb: number, skin: Skin): void {
  for (let i = 0; i < 4; i++) {
    s.add(g, rbox(0.19, 0.054, 0.17 - (i === 3 ? 0.02 : 0), 0.025), skin.base, { y: 0.076 - i * 0.05, z: 0.012 });
  }
  s.add(g, rbox(0.17, 0.19, 0.14, 0.05), skin.base, { z: -0.028 });
  s.add(g, rbox(0.056, 0.13, 0.064, 0.027), skin.base, { x: thumb * 0.092, y: 0.034, z: 0.036, rz: 0.75 * thumb });
}

/** Obręcz (rzemień / bransoleta) wokół kończyny na wysokości `y` układu `g`; półosie a×b. */
export function ring(s: Sculpt, g: THREE.Object3D, y: number, a: number, b: number, h: number, col: Col, detail = false): void {
  s.add(g, shell(() => [a, b], y - h / 2, y + h / 2, { t: 0.02, N: 16, R: 1, n: 3.6 }), col, { detail });
}

export interface ArmOpts {
  /** Krótki rękaw tuniki (kolor), z lamówką `trim`. */
  sleeve?: Col;
  trim?: Col;
  /** Karwasz (skórzany ochraniacz przedramienia). */
  bracer?: Col;
  /** Skórzana opaska na ramieniu. */
  band?: Col;
  /** Złote bransolety na ramieniu i nadgarstku (rzeźba metalu). */
  gold?: Rig;
}

export interface Arm {
  /** Układ przedramienia (+y ku dłoni). */
  fore: THREE.Group;
  /** Układ ramienia (+y ku łokciowi). */
  upper: THREE.Group;
}

/** Ramię S→E i przedramię E→H (zaokrąglone bryły). */
export function arm(
  s: Sculpt, S: THREE.Vector3, E: THREE.Vector3, H: THREE.Vector3, hint: THREE.Vector3, skin: Skin, o: ArmOpts = {},
): Arm {
  const u = s.frame(s.root, S, E, hint);
  const uL = S.distanceTo(E);
  s.add(u, rbox(0.205, uL + 0.17, 0.215, 0.09, { k: 2 }), skin.base, { y: uL / 2 });
  if (o.sleeve !== undefined) {
    const end = uL * 0.62;
    // nasada rękawa = powłoka 0.015 nad kulistym końcem ramienia (0.205 × 0.215, r 0.09, dół −0.085)
    s.add(u, rbox(0.235, 0.22, 0.245, 0.105, { k: 2 }), o.sleeve, { y: 0.01 });
    s.add(u, shell((v) => [0.118 + 0.008 * (1 - v), 0.123 + 0.008 * (1 - v)], 0.04, end, { t: 0.03, N: 24, R: 1, n: 3.2 }), o.sleeve);
    if (o.trim !== undefined) s.add(u, shell(() => [0.127, 0.132], end - 0.04, end + 0.008, { t: 0.024, N: 24, R: 1, n: 3.2 }), o.trim);
  }
  if (o.band !== undefined) ring(s, u, uL * 0.72, 0.11, 0.115, 0.05, o.band);
  const f = s.frame(s.root, E, H, hint);
  const L = E.distanceTo(H);
  s.add(f, rbox(0.19, L + 0.1, 0.2, 0.075), skin.base, { y: L / 2 - 0.035 });
  if (o.bracer !== undefined) {
    const y = L - 0.17;
    s.add(f, rbox(0.222, 0.19, 0.232, 0.06), o.bracer, { y });
    for (const yy of [y - 0.085, y + 0.085]) ring(s, f, yy, 0.115, 0.12, 0.028, C.leatherLt);
    for (let i = 0; i < 3; i++) for (const q of [-1, 1]) for (const k of [-1, 1]) {
      const st = s.add(f, cyl(0.008, 0.008, 0.08, 3, true), C.sinew, { y: y - 0.05 + i * 0.05, z: q * 0.119, detail: true });
      st.rotation.z = k * 1.0;
    }
  }
  if (o.gold) {
    const mu = metalAt(o.gold, u);
    ring(o.gold.m, mu, uL * 0.68, 0.116, 0.121, 0.06, C.gold);
    const mf = metalAt(o.gold, f);
    ring(o.gold.m, mf, L - 0.13, 0.11, 0.115, 0.08, C.gold);
    ring(o.gold.m, mf, L - 0.07, 0.112, 0.117, 0.02, C.goldLt, true);
  }
  return { fore: f, upper: u };
}

export interface LegOpts {
  sx: number;
  knee: [number, number];
  ankle: [number, number];
  yaw: number;
}

export interface Leg {
  /** Układ goleni (+y ku kostce), długość `len`. */
  shin: THREE.Group;
  len: number;
}

/** Noga z biodra (±0.15, 0.72): udo, goleń, stopa w sandale. */
export function leg(s: Sculpt, o: LegOpts, skin: Skin): Leg {
  const { sx } = o;
  const H = V(sx * 0.15, 0.72, 0);
  const K = V(sx * 0.165 + o.knee[0], 0.42, o.knee[1]);
  const A = V(sx * 0.175 + o.ankle[0], 0.13, o.ankle[1]);
  const F = V(0, 0, 1);
  const up = s.frame(s.root, H, K, F);
  const uL = H.distanceTo(K);
  s.add(up, rbox(0.25, uL + 0.15, 0.255, 0.095, { k: 2 }), skin.base, { y: uL / 2 - 0.01 });
  const lo = s.frame(s.root, K, A, F);
  const L = K.distanceTo(A);
  s.add(lo, rbox(0.226, L + 0.14, 0.234, 0.082), skin.base, { y: L / 2 });
  const b = s.grp(s.root, A.x, 0, A.z, o.yaw);
  for (const y of [L - 0.03, L - 0.15]) ring(s, lo, y, 0.119, 0.123, 0.03, C.leatherDk, true);
  for (const q of [-1, 1]) for (const k of [-1, 1]) {
    s.tube(lo, [V(-k * 0.085, L - 0.15, q * 0.12), V(0, L - 0.09, q * 0.124), V(k * 0.085, L - 0.03, q * 0.12)], C.leather,
      { w: 0.015, t: 0.008, seg: 3, rad: 4, nrm: V(0, 0, q), detail: q < 0 });
  }
  s.add(b, rbox(0.27, 0.05, 0.4, 0.022), C.leatherDk, { y: 0.026, z: 0.062 });
  s.add(b, rbox(0.23, 0.11, 0.32, 0.052, { k: 2 }), skin.base, { y: 0.1, z: 0.05 });
  for (let i = 0; i < 4; i++) s.add(b, rbox(0.05, 0.058, 0.075, 0.024), skin.base, { x: -0.075 + i * 0.05, y: 0.078, z: 0.222 });
  s.add(b, rbox(0.248, 0.135, 0.06, 0.024), C.leather, { y: 0.105, z: 0.13 });
  s.add(b, rbox(0.052, 0.05, 0.14, 0.02), C.leather, { y: 0.155, z: 0.08 });
  s.add(b, rbox(0.248, 0.16, 0.075, 0.03), C.leather, { y: 0.11, z: -0.11 });
  s.add(b, rbox(0.252, 0.045, 0.27, 0.02), C.leather, { y: 0.19, z: -0.005 });
  return { shin: lo, len: L };
}

// ── głowa ──────────────────────────────────────────────────────────────────

export interface HeadOpts {
  yaw: number;
  /** 'full' = pełna broda, 'chin' = broda bez wąsów, 'goatee' = wąsy + bródka, 'moustache' = same wąsy. */
  beard?: 'full' | 'chin' | 'goatee' | 'moustache' | 'none';
  mouth: 'calm' | 'firm' | 'grin';
  angry?: boolean;
  /** Egipska kreska wokół oczu. */
  kohl?: boolean;
  hairCol?: number;
}

const HW = 0.57, HH = 0.53, HD = 0.52, HR = 0.165;

/** Współrzędna z przedniej powierzchni głowy w punkcie (x, y). */
export function faceZ(x: number, y: number): number {
  const dx = Math.max(0, Math.abs(x) - (HW / 2 - HR));
  const dy = Math.max(0, Math.abs(y) - (HH / 2 - HR));
  return HD / 2 - HR + Math.sqrt(Math.max(0, HR * HR - dx * dx - dy * dy));
}
const FP = (x: number, y: number, off = 0.006): THREE.Vector3 => V(x, y, faceZ(x, y) + off);

/** Przybliżony promień powierzchni głowy w kierunku kąta `a` (0 = +Z) na wysokości y. */
export function headR(a: number, y: number): number {
  const dy = Math.max(0, Math.abs(y) - (HH / 2 - HR));
  const inset = HR - Math.sqrt(Math.max(0, HR * HR - dy * dy));
  return superR(HW / 2 - inset, HD / 2 - inset, 3.6, a);
}

/** Głowa z twarzą (oczy z błyskiem, brwi, nos, usta, zarost). Zwraca grupę głowy (środek na y = 1.6). */
export function head(s: Sculpt, o: HeadOpts, skin: Skin): THREE.Group {
  const hc = o.hairCol ?? C.hair;
  const g = s.grp(s.root, 0, 1.6, 0.01, o.yaw);
  s.add(g, rbox(HW, HH, HD, HR, { k: 3 }), skin.base);
  for (const q of [-1, 1]) {
    const x = q * 0.11;
    s.add(g, ell(0.056, 0.066, 0.016, 12, 8), C.eye, { x, y: 0.004, z: 0.255 });
    s.add(g, ell(0.037, 0.048, 0.012, 10, 7), C.iris, { x: x - q * 0.008, y: -0.004, z: 0.267 });
    s.add(g, ell(0.022, 0.03, 0.008, 8, 6), C.pupil, { x: x - q * 0.009, y: -0.002, z: 0.277 });
    s.add(g, ell(0.0135, 0.0165, 0.005, 6, 4), C.eye, { x: x - q * 0.008 + 0.015, y: 0.022, z: 0.284 });
    s.add(g, ell(0.0065, 0.0065, 0.003, 5, 3), C.eye, { x: x - q * 0.008 - 0.015, y: -0.026, z: 0.283, detail: true });
    s.tube(g, [V(x - q * 0.06, 0.02, 0.268), V(x, 0.072, 0.273), V(x + q * 0.064, 0.03, 0.26)], C.hairDk,
      { w: 0.01, t: 0.01, seg: 6, rad: 4, nrm: V(0, 0, 1) });
    if (o.kohl) {
      s.tube(g, [V(x - q * 0.066, -0.012, 0.266), V(x, -0.062, 0.268), V(x + q * 0.068, -0.006, 0.26), FP(q * 0.228, 0.012, 0.01)], C.hairDk,
        { w: 0.012, t: 0.008, seg: 9, rad: 4, nrm: V(0, 0, 1) });
    }
    const inY = o.angry ? 0.082 : 0.104;
    s.tube(g, [FP(q * 0.032, inY, 0.02), FP(q * 0.105, 0.115, 0.022), FP(q * 0.192, 0.105, 0.016)], o.kohl ? C.hairDk : hc,
      { w: 0.022, t: 0.016, seg: 6, rad: 5, nrm: V(0, 0, 1), taper: (u) => 1.1 - 0.6 * u * u });
  }
  s.add(g, rbox(0.075, 0.072, 0.058, 0.027, { k: 2 }), skin.dk, { y: -0.056, z: 0.262 });
  if (o.mouth === 'grin') {
    s.add(g, prism([[-0.084, -0.132], [0, -0.14], [0.094, -0.118], [0.062, -0.182], [0, -0.195], [-0.062, -0.182]], 0.02), C.lip, { z: 0.246 });
    s.add(g, rbox(0.12, 0.028, 0.018, 0.006), C.eye, { x: 0.004, y: -0.146, z: 0.262, rz: 0.06 });
  } else {
    const y = o.mouth === 'firm' ? -0.146 : -0.163;
    s.tube(g, [FP(-0.064, -0.142, 0.005), FP(0, y, 0.007), FP(0.066, -0.138, 0.005)], C.lip,
      { w: 0.013, t: 0.008, seg: 6, rad: 4, nrm: V(0, 0, 1) });
  }
  const beard = o.beard ?? 'none';
  if (beard === 'full' || beard === 'chin') {
    s.add(g, rbox(0.3, 0.105, 0.11, 0.048, { k: 2 }), hc, { y: -0.228, z: 0.183 });
    const jaw: THREE.Vector3[] = [];
    for (let i = -6; i <= 6; i++) {
      const a = (i / 6) * 1.58, y = -0.232 + 0.25 * Math.pow(Math.abs(i / 6), 2.4);
      const rd = Math.max(headR(a, y) + 0.004, superR(0.285, 0.262, 3.6, a) - 0.03);
      jaw.push(V(Math.sin(a) * rd, y, Math.cos(a) * rd));
    }
    s.tube(g, jaw, hc, { w: 0.052, t: 0.03, seg: 20, rad: 6, c: V(0, -0.08, 0), taper: (u) => 0.55 + 0.45 * Math.sin(u * Math.PI) });
    const n = beard === 'full' ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const f = (i / (n - 1) - 0.5) * 2, a = f * (beard === 'full' ? 0.85 : 0.6), sg = Math.sign(f);
      const rd = superR(0.285, 0.262, 3.6, a);
      const q = (rr: number, y: number, d: number): THREE.Vector3 => V(Math.sin(a - sg * d) * rr, y, Math.cos(a - sg * d) * rr);
      const y0 = -0.232 + 0.25 * Math.pow(Math.abs(f) * 0.7, 2.4), drop = beard === 'full' ? 0.1 : 0.082;
      s.tube(g, [q(rd - 0.032, y0 + 0.012, 0), q(rd + 0.008, y0 - drop * 0.45, 0.025), q(rd - 0.022, y0 - drop, 0.07)],
        i === (n >> 1) ? C.hairLt : hc, { w: 0.056, t: 0.022, seg: 5, rad: 6, nrm: V(Math.sin(a), 0.1, Math.cos(a)), taper: leaf });
    }
  }
  if (beard === 'goatee') {
    s.add(g, rbox(0.13, 0.09, 0.075, 0.032, { k: 2 }), hc, { y: -0.224, z: 0.222 });
    s.tube(g, [V(0, -0.225, 0.245), V(0, -0.3, 0.25), V(0, -0.37, 0.205)], hc, { w: 0.055, t: 0.025, seg: 5, rad: 5, nrm: V(0, 0, 1), taper: leaf });
  }
  if (beard === 'full' || beard === 'goatee' || beard === 'moustache') {
    for (const q of [-1, 1]) {
      s.tube(g, [V(q * 0.006, -0.102, 0.272), V(q * 0.062, -0.104, 0.285), V(q * 0.118, -0.134, 0.272), V(q * 0.152, -0.185, 0.252)], hc,
        { w: beard === 'moustache' ? 0.03 : 0.022, t: 0.018, seg: 7, rad: 5, nrm: V(0, 0, 1), taper: leaf });
    }
  }
  return g;
}

/** Włosy widoczne spod nakrycia głowy: czepiec z tyłu i kosmyki na karku. */
export function napeHair(s: Sculpt, g: THREE.Object3D, col: number, col2: number, len: number): void {
  s.add(g, rbox(0.578, 0.4, 0.31, 0.15, { k: 2 }), col, { y: 0.03, z: -0.112 });
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + ((i - 4) / 4) * 1.6, rd = superR(0.285, 0.262, 3.6, a), L = len + 0.03 * Math.sin(i * 2.3) - (i % 8 ? 0 : 0.08);
    const q = (r: number, y: number, d = 0): THREE.Vector3 => V(Math.sin(a + d) * r, y, Math.cos(a + d) * r);
    s.tube(g, [q(rd - 0.03, 0.12), q(rd + 0.005, 0.02), q(rd + 0.022, 0.12 - L * 0.65, 0.03), q(rd + 0.028, 0.12 - L, 0.08)], i % 3 === 0 ? col2 : col,
      { w: 0.1, t: 0.032, seg: 6, rad: 5, nrm: V(Math.sin(a), 0, Math.cos(a)), taper: (u) => u < 0.55 ? 0.85 + 0.15 * Math.sin(u * 2.8) : Math.pow(Math.cos(((u - 0.55) / 0.45) * Math.PI / 2), 0.7) });
  }
}

// ── tułów i ubranie ────────────────────────────────────────────────────────

export interface TorsoSize { A: (y: number) => number; Bz: (y: number) => number }

/** Tors: bryła zwężona w talii + szyja. Zwraca półosie A(y), Bz(y) do ubrań. */
export function torso(s: Sculpt, g: THREE.Object3D, skin: Skin, wScale = 1): TorsoSize {
  const k = (y: number): number => Math.min(1, Math.max(0, (y - 0.8) / 0.35));
  const A = (y: number): number => (0.258 + 0.048 * k(y)) * wScale;
  const Bz = (y: number): number => (0.156 + 0.022 * k(y)) * (0.4 + 0.6 * wScale);
  s.add(g, rbox(0.6, 0.55, 0.356, 0.11, {
    k: 2, mm: [1, 3, 1],
    def: (v) => {
      const y = v.y + 1.05;
      v.x *= A(y) / 0.3; v.z *= Bz(y) / 0.178;
    },
  }), skin.base, { y: 1.05 });
  s.add(g, cyl(0.11, 0.125, 0.12, 12), skin.base, { y: 1.34 });
  return { A, Bz };
}

/** Warstwa ubrania na torsie od y0 do y1 (odstęp `e` od skóry). */
export function vest(
  s: Sculpt, g: THREE.Object3D, t: TorsoSize, y0: number, y1: number, e: number, col: Col, grain = 0, neck = 0,
): void {
  s.add(g, shell((v) => { const y = y0 + (y1 - y0) * v; return [t.A(y) + e, t.Bz(y) + e + 0.004]; }, y0,
    (th) => y1 - neck * Math.pow(Math.abs(Math.sin(th)), 3), { t: 0.022, N: 40, R: 3, n: 5 }), col, { grain });
}

/** Spódnica / kilt od y1 (pas) w dół do y0, z fałdami. */
export function kilt(s: Sculpt, g: THREE.Object3D, y0: number, y1: number, col: Col, pleats = 0.012, a = 0.342, b = 0.248, n = 11): void {
  s.add(g, shell((v, th) => [a - 0.046 * v, b - 0.044 * v, pleats * Math.sin(th * n) * (1 - v * 0.6)], y0, y1,
    { t: 0.024, N: 56, R: 4, n: 4.5 }), col, { grain: 0.04 });
}

/** Lamówka dołu kiltu (np. kolor gracza). */
export function hem(s: Sculpt, g: THREE.Object3D, y: number, col: Col, pleats = 0.012, a = 0.347, b = 0.253, n = 11, h = 0.06): void {
  s.add(g, shell((_v, th) => [a, b, pleats * Math.sin(th * n) * 0.9], y, y + h, { t: 0.02, N: 56, R: 1, n: 4.5 }), col);
}

/** Skórzany pas z obszyciem. */
export function belt(s: Sculpt, g: THREE.Object3D, col: Col = C.leatherDk, edge: Col = C.leatherLt, y = 0.815, h = 0.11): void {
  s.add(g, shell((v) => [0.318, 0.224, 0.006 * Math.sin(v * Math.PI)], y - h / 2, y + h / 2, { t: 0.03, N: 32, R: 1 }), col);
  for (const yy of [y - h / 2 + 0.014, y + h / 2 - 0.014]) {
    s.add(g, shell(() => [0.325, 0.231], yy - 0.006, yy + 0.006, { t: 0.01, N: 24, R: 1 }), edge, { detail: true });
  }
}

/** Szarfa w kolorze gracza z węzłem i dwoma końcami z przodu. */
export function sash(s: Sculpt, g: THREE.Object3D, knotX: number, len: number, y = 0.815): void {
  s.add(g, shell((v) => [0.326, 0.232, 0.008 * Math.sin(v * Math.PI * 2)], y - 0.05, y + 0.05, { t: 0.034, N: 32, R: 2 }), TEAM);
  const z = 0.218;
  s.add(g, rbox(0.11, 0.1, 0.06, 0.028), TEAM_DK, { x: knotX, y, z: z + 0.02 });
  for (const q of [-1, 1]) {
    s.tube(g, [V(knotX + q * 0.02, y - 0.02, z + 0.028), V(knotX + q * 0.05, y - len * 0.45, z + 0.066), V(knotX + q * 0.065, y - len, z + 0.062)],
      q > 0 ? TEAM : TEAM_DK, { w: 0.048, t: 0.012, seg: 6, rad: 5, nrm: V(0, 0, 1), taper: (u) => 0.75 + 0.35 * u });
  }
}

// ── tarcze i powierzchnie ──────────────────────────────────────────────────

/** Punkt powierzchni tarczy: x ∈ [-1, 1] (ułamek półszerokości), y w j. modelu; +z = lico. */
export type Surf = (u: number, y: number) => THREE.Vector3;

/** Płat powierzchni (dwustronny, z bokiem) rozpięty na siatce nu×nv między y0 i y1; grubość `t`. */
export function slab(f: Surf, y0: number, y1: number, t: number, nu: number, nv: number): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  const grid = (dz: number): number => {
    const base = pos.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const p = f((i / nu) * 2 - 1, y0 + (y1 - y0) * (j / nv));
      pos.push(p.x, p.y, p.z + dz);
    }
    return base;
  };
  const a = grid(t / 2), b = grid(-t / 2), w = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const k = j * w + i;
    idx.push(a + k, a + k + 1, a + k + w, a + k + 1, a + k + w + 1, a + k + w);
    idx.push(b + k, b + k + w, b + k + 1, b + k + 1, b + k + w, b + k + w + 1);
  }
  // boki (osobne wierzchołki, żeby krawędź nie rozmywała normalnych lica)
  const edge: number[] = [];
  for (let i = 0; i < nu; i++) edge.push(i);
  for (let j = 0; j < nv; j++) edge.push(j * w + nu);
  for (let i = nu; i > 0; i--) edge.push(nv * w + i);
  for (let j = nv; j > 0; j--) edge.push(j * w);
  const side = pos.length / 3;
  for (const k of edge) for (const base of [a, b]) pos.push(pos[(base + k) * 3]!, pos[(base + k) * 3 + 1]!, pos[(base + k) * 3 + 2]!);
  for (let i = 0; i < edge.length; i++) {
    const p = side + i * 2, q = side + ((i + 1) % edge.length) * 2;
    idx.push(p, p + 1, q, q, p + 1, q + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Łata (eliptyczny, lekko postrzępiony płat) leżąca na powierzchni `f` — plamy skóry wołowej. */
export function patch(f: Surf, half: (y: number) => number, cx: number, cy: number, rx: number, ry: number, lift: number, seed: number): THREE.BufferGeometry {
  const N = 12;
  const pos: number[] = [], idx: number[] = [];
  const at = (x: number, y: number): void => {
    const h = Math.max(1e-3, half(y));
    const p = f(Math.max(-0.94, Math.min(0.94, x / h)), y);
    pos.push(p.x, p.y, p.z + lift);
  };
  at(cx, cy);
  for (const k of [0.55, 1]) for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = k * (1 + 0.22 * Math.sin(i * 2.7 + seed) * k);
    at(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r);
  }
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    idx.push(0, 1 + i, 1 + j);
    idx.push(1 + i, 1 + N + i, 1 + j, 1 + j, 1 + N + i, 1 + N + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Układ tarczy: środek w `pos`, lico (+z) w kierunku `n`. */
export function shieldFrame(s: Sculpt, pos: THREE.Vector3, n: THREE.Vector3): THREE.Group {
  const g = s.grp(s.root, pos.x, pos.y, pos.z);
  const z = n.clone().normalize();
  const x = V(0, 1, 0).cross(z).normalize();
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z));
  return g;
}

/** Okrągła tarcza: deska, lico `face`, obrzeże i umbo z metalu, tylny uchwyt. */
export function roundShield(r: Rig, sh: THREE.Group, R: number, face: Col, bosses = 0): THREE.Group {
  const s = r.s;
  s.add(sh, cyl(R - 0.006, R - 0.006, 0.036, 30), C.woodDk, { rx: Math.PI / 2 });
  s.add(sh, cyl(R - 0.035, R - 0.035, 0.02, 30), face, { z: 0.022, rx: Math.PI / 2 });
  s.add(sh, rbox(0.56 * (R / 0.35), 0.055, 0.03, 0.012), C.wood, { z: -0.034 });
  s.add(sh, rbox(0.17, 0.2, 0.05, 0.024), C.leather, { y: 0.02, z: -0.045 });
  const mg = metalAt(r, sh);
  const rim = arcPts(24, (u) => V(Math.cos(u * Math.PI * 2) * (R - 0.004), Math.sin(u * Math.PI * 2) * (R - 0.004), 0.012)).slice(0, 24);
  r.m.tube(mg, rim, C.bronze, { w: 0.036, t: 0.032, closed: true, seg: 40, rad: 6 });
  for (let i = 0; i < bosses; i++) {
    const a = (i / bosses) * Math.PI * 2 + Math.PI / 2;
    r.m.add(mg, ell(0.036, 0.036, 0.03, 8, 4, Math.PI / 2), C.bronzeLt, { x: Math.cos(a) * R * 0.62, y: Math.sin(a) * R * 0.62, z: 0.033, rx: Math.PI / 2 });
  }
  r.m.add(mg, cyl(0.11, 0.118, 0.022, 20), C.bronzeDk, { z: 0.04, rx: Math.PI / 2 });
  r.m.add(mg, ell(0.082, 0.072, 0.082, 14, 6, Math.PI / 2), C.bronze, { z: 0.05, rx: Math.PI / 2 });
  r.m.add(mg, ell(0.024, 0.03, 0.024, 8, 4, Math.PI / 2), C.bronzeLt, { z: 0.118, rx: Math.PI / 2 });
  return mg;
}

// ── żeton ──────────────────────────────────────────────────────────────────

export interface G5Baked { main: Baked; metal: Baked | null }

/** Wypiek (LOD daleki + pełny) obu rzeźb; `metal` = null, gdy figurka nie ma metalu. */
export function bakeRig(sculpt: () => Rig): G5Baked {
  // `bake` rzeźbi dwa razy (wersja daleka, potem pełna); oba przebiegi od razu dają też metal,
  // więc drugi wypiek tylko odbiera gotowe rzeźby w tej samej kolejności.
  const rigs: Rig[] = [];
  const main = bake(() => { const r = sculpt(); rigs.push(r); return r.s; });
  let i = 0;
  const metal = bake(() => rigs[i++]!.m);
  metal.team.dispose();
  if (metal.body.index!.count === 0) { metal.body.dispose(); return { main, metal: null }; }
  return { main, metal };
}

/** Żeton: ciało + kolor gracza (materiały jak w epoce kamienia) + błyszczący metal. */
export function buildG5Token(baked: G5Baked, ownerColor: number, name: string): THREE.Group {
  const group = buildToken(baked.main, ownerColor);
  if (baked.metal) {
    const tmp = buildToken(baked.metal, ownerColor);
    const mesh = tmp.children[0] as THREE.Mesh;
    for (const m of tmp.userData['mats'] as THREE.Material[]) m.dispose();
    const mMetal = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.34, metalness: 0.42 });
    mesh.material = mMetal;
    group.add(mesh);
    (group.userData['mats'] as THREE.Material[]).push(mMetal);
  }
  group.name = name;
  return group;
}

export function disposeRig(b: G5Baked): void {
  b.main.body.dispose();
  b.main.team.dispose();
  b.metal?.body.dispose();
}

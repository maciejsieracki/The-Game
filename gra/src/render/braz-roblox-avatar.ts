/**
 * braz-roblox-avatar.ts — wspólne klocki „avatar Roblox” dla bazowych jednostek epoki BRĄZU
 * (R-WEB-GRAFIKA-BRAZ-20261230-G1: Miecznik, Włócznik, Procarz).
 *
 * Rzeźbiarz, prymitywy, wypiek i LOD pochodzą z `kamien-roblox-g1.ts` (bez zmian w tamtym pliku), dzięki czemu
 * figurki brązu mają identyczny wzrost, styl i koszt rysowania co jednostki epoki kamienia. Różnica: BRĄZ to
 * osobna rzeźba (`BrazRig.m`) wypiekana do trzeciego mesha z połyskliwym materiałem — żeton to maksymalnie
 * 3 meshe (ciało / kolor gracza / brąz), geometrie wspólne dla wszystkich żetonów danego typu.
 *
 * Klocki ciała (ręce, nogi, pięść, twarz, włosy) zaadaptowane z `kamien-bazowe-opus5.ts` — tam nie są
 * eksportowane, a tamten plik należy do epoki kamienia (bez zmian).
 *
 * Układ: przód = +Z, góra = +Y, LEWA ręka = +X, stopy na y = 0; wymiary w jednostkach modelu (wzrost ok. 2.0).
 */
import * as THREE from 'three';
import {
  Sculpt, V, TEAM, TEAM_DK, rbox, ell, cyl, prism, shell, superR,
  bake, buildToken, type Baked, type Col,
} from './kamien-roblox-g1';

// ── paleta (kolory sRGB; oświetlenie mapy jest mocne, więc nasycone) ──────
export const B = {
  hair: 0x35200f, hairTip: 0x5c3716, strap: 0x3f2510,
  leather: 0x7a4c26, leatherDk: 0x52311a, leatherLt: 0xa87c46,
  linen: 0xd9c48f, linenDk: 0xb29a62, linenLt: 0xeadbab,
  wood: 0x9b6030, woodDk: 0x653a1c, woodLt: 0xbd8647,
  bone: 0xeee0bd, sinew: 0xd9c89c,
  bronze: 0xd99a3e, bronzeLt: 0xf6c870, bronzeDk: 0x9c6a24,
  eye: 0xfbf5ea, iris: 0x5a2e12, pupil: 0x130904, lip: 0x3a140b, tooth: 0xfff7ea,
  clay: 0xb65c32, clayLt: 0xd1804c, gourd: 0xc4963c,
} as const;

/** Karnacja jednej figurki (skóra i cień). */
export interface Skin { base: number; dk: number }

/** Para rzeźb: `s` — wszystko poza metalem (+ kolor gracza), `m` — brąz (osobny, błyszczący mesh). */
export interface BrazRig { s: Sculpt; m: Sculpt }

export function rig(seed: number): BrazRig {
  return { s: new Sculpt(seed), m: new Sculpt(seed + 1000) };
}

/** Układ w rzeźbie brązu o tym samym położeniu co grupa `g` w rzeźbie ciała (np. dłoń z bronią, tarcza). */
export function metalAt(r: BrazRig, g: THREE.Object3D): THREE.Group {
  r.s.root.updateMatrixWorld(true);
  const out = r.m.grp();
  g.matrixWorld.decompose(out.position, out.quaternion, out.scale);
  return out;
}

export const leaf = (u: number): number =>
  u < 0.35 ? 0.62 + 0.38 * Math.sin((u / 0.35) * Math.PI / 2) : Math.pow(Math.cos(((u - 0.35) / 0.65) * Math.PI / 2), 0.85);

/** Krótki ścieg (walec 3-kątny). */
export function stitch(
  s: Sculpt, par: THREE.Object3D, x: number, y: number, z: number, rz = 0, ry = 0, col: Col = B.sinew,
): void {
  const m = s.add(par, cyl(0.0075, 0.0075, 0.04, 3, true), col, { x, y, z, detail: true });
  m.rotation.set(0, ry, rz, 'YXZ');
}

/** Pięść obejmująca trzonek: układ lokalny y = oś trzonka, z = kierunek przedramienia. */
export function fist(s: Sculpt, g: THREE.Object3D, thumb: number, skin: Skin): void {
  for (let i = 0; i < 4; i++) {
    s.add(g, rbox(0.19, 0.054, 0.17 - (i === 3 ? 0.02 : 0), 0.025), skin.base, { y: 0.076 - i * 0.05, z: 0.012 });
  }
  s.add(g, rbox(0.17, 0.19, 0.14, 0.05), skin.base, { z: -0.028 });
  s.add(g, rbox(0.056, 0.13, 0.064, 0.027), skin.base, { x: thumb * 0.092, y: 0.034, z: 0.036, rz: 0.75 * thumb });
}

/** Obręcz (rzemień / sznur) wokół kończyny na wysokości `y` układu `g`; półosie a×b. */
export function ring(s: Sculpt, g: THREE.Object3D, y: number, a: number, b: number, h: number, col: Col, detail = false): void {
  s.add(g, shell(() => [a, b], y - h / 2, y + h / 2, { t: 0.02, N: 24, R: 1, n: 3.6 }), col, { detail });
}

export interface ArmOpts {
  /** Krótki rękaw tuniki (kolor), z lamówką `trim`. */
  sleeve?: Col;
  trim?: Col;
  /** Karwasz (skórzany ochraniacz przedramienia). */
  bracer?: Col;
  /** Opaska na ramieniu / nadgarstku. */
  band?: Col;
}

/** Ramię S→E i przedramię E→H (zaokrąglone bryły). Zwraca układ przedramienia (+y ku dłoni). */
export function arm(
  s: Sculpt, S: THREE.Vector3, E: THREE.Vector3, H: THREE.Vector3, hint: THREE.Vector3, skin: Skin, o: ArmOpts = {},
): THREE.Group {
  const u = s.frame(s.root, S, E, hint);
  const uL = S.distanceTo(E);
  s.add(u, rbox(0.205, uL + 0.17, 0.215, 0.09, { k: 2 }), skin.base, { y: uL / 2 });
  if (o.sleeve !== undefined) {
    const end = uL * 0.62;
    s.add(u, rbox(0.235, 0.17, 0.245, 0.092, { k: 2 }), o.sleeve, { y: 0.015 });
    s.add(u, shell((v) => [0.118 + 0.008 * (1 - v), 0.123 + 0.008 * (1 - v)], 0.04, end, { t: 0.03, N: 24, R: 1, n: 3.2 }), o.sleeve);
    if (o.trim !== undefined) s.add(u, shell(() => [0.127, 0.132], end - 0.04, end + 0.008, { t: 0.024, N: 24, R: 1, n: 3.2 }), o.trim);
  }
  if (o.band !== undefined) ring(s, u, uL * 0.55, 0.11, 0.115, 0.05, o.band);
  const f = s.frame(s.root, E, H, hint);
  const L = E.distanceTo(H);
  s.add(f, rbox(0.19, L + 0.1, 0.2, 0.075), skin.base, { y: L / 2 - 0.035 });
  if (o.bracer !== undefined) {
    const y = L - 0.17;
    s.add(f, rbox(0.222, 0.19, 0.232, 0.06), o.bracer, { y });
    for (const yy of [y - 0.085, y + 0.085]) ring(s, f, yy, 0.115, 0.12, 0.028, B.leatherLt);
    for (let i = 0; i < 3; i++) for (const q of [-1, 1]) for (const r of [-1, 1]) {
      const st = s.add(f, cyl(0.008, 0.008, 0.08, 3, true), B.sinew, { y: y - 0.05 + i * 0.05, z: q * 0.119, detail: true });
      st.rotation.z = r * 1.0;
    }
  }
  return f;
}

export interface LegOpts {
  sx: number;
  knee: [number, number];
  ankle: [number, number];
  yaw: number;
  /** 'sandals' = sandały z rzemieniami po łydce, 'bare' = bosa stopa. */
  foot: 'sandals' | 'bare';
}

/** Noga z biodra (±0.15, 0.72): udo, goleń, stopa w sandale albo bosa. */
export function leg(s: Sculpt, o: LegOpts, skin: Skin): void {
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
  if (o.foot === 'sandals') {
    // rzemienie sandałów krzyżujące się na łydce
    for (const y of [L - 0.03, L - 0.15]) ring(s, lo, y, 0.119, 0.123, 0.03, B.leatherDk);
    for (const q of [-1, 1]) for (const r of [-1, 1]) {
      s.tube(lo, [V(-r * 0.085, L - 0.15, q * 0.12), V(0, L - 0.09, q * 0.124), V(r * 0.085, L - 0.03, q * 0.12)], B.leather,
        { w: 0.015, t: 0.008, seg: 3, rad: 4, nrm: V(0, 0, q), detail: q < 0 });
    }
    s.add(b, rbox(0.27, 0.05, 0.4, 0.022), B.leatherDk, { y: 0.026, z: 0.062 });
    s.add(b, rbox(0.23, 0.11, 0.32, 0.052, { k: 2 }), skin.base, { y: 0.1, z: 0.05 });
    for (let i = 0; i < 4; i++) s.add(b, rbox(0.05, 0.058, 0.075, 0.024), skin.base, { x: -0.075 + i * 0.05, y: 0.078, z: 0.222 });
    s.add(b, rbox(0.248, 0.135, 0.06, 0.024), B.leather, { y: 0.105, z: 0.13 });
    s.add(b, rbox(0.052, 0.05, 0.14, 0.02), B.leather, { y: 0.155, z: 0.08 });
    s.add(b, rbox(0.248, 0.16, 0.075, 0.03), B.leather, { y: 0.11, z: -0.11 });
    s.add(b, rbox(0.252, 0.045, 0.27, 0.02), B.leather, { y: 0.19, z: -0.005 });
    for (const q of [-1, 1]) s.add(b, ell(0.022, 0.022, 0.014, 6, 4), B.bone, { x: q * 0.126, y: 0.17, z: 0.05, ry: Math.PI / 2, detail: true });
  } else {
    s.add(b, rbox(0.24, 0.12, 0.34, 0.056, { k: 2 }), skin.base, { y: 0.06, z: 0.055 });
    for (let i = 0; i < 4; i++) s.add(b, rbox(0.052, 0.062, 0.08, 0.025), skin.base, { x: -0.078 + i * 0.052, y: 0.035, z: 0.232 });
    ring(s, lo, L - 0.04, 0.118, 0.122, 0.034, B.leatherDk);
    ring(s, lo, L - 0.085, 0.118, 0.122, 0.018, B.sinew, true);
  }
}

export interface HeadOpts {
  yaw: number;
  beard?: 'short' | 'none';
  /** 'grin' = uśmiech z zębami, 'calm' = lekki uśmiech, 'firm' = zacięte usta. */
  mouth: 'grin' | 'calm' | 'firm';
  angry?: boolean;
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
function headR(a: number, y: number): number {
  const dy = Math.max(0, Math.abs(y) - (HH / 2 - HR));
  const inset = HR - Math.sqrt(Math.max(0, HR * HR - dy * dy));
  return superR(HW / 2 - inset, HD / 2 - inset, 3.6, a);
}

/** Głowa z twarzą (oczy z błyskiem, brwi, nos, usta) i opcjonalną krótką brodą. Zwraca grupę głowy. */
export function head(s: Sculpt, o: HeadOpts, skin: Skin): THREE.Group {
  const g = s.grp(s.root, 0, 1.6, 0.01, o.yaw);
  s.add(g, rbox(HW, HH, HD, HR, { k: 3 }), skin.base);
  for (const q of [-1, 1]) {
    const x = q * 0.11;
    s.add(g, ell(0.056, 0.066, 0.016, 12, 8), B.eye, { x, y: 0.004, z: 0.255 });
    s.add(g, ell(0.037, 0.048, 0.012, 10, 7), B.iris, { x: x - q * 0.008, y: -0.004, z: 0.267 });
    s.add(g, ell(0.022, 0.03, 0.008, 8, 6), B.pupil, { x: x - q * 0.009, y: -0.002, z: 0.277 });
    s.add(g, ell(0.0135, 0.0165, 0.005, 6, 4), B.eye, { x: x - q * 0.008 + 0.015, y: 0.022, z: 0.284 });
    s.add(g, ell(0.0065, 0.0065, 0.003, 5, 3), B.eye, { x: x - q * 0.008 - 0.015, y: -0.026, z: 0.283, detail: true });
    s.tube(g, [V(x - q * 0.06, 0.02, 0.268), V(x, 0.072, 0.273), V(x + q * 0.064, 0.03, 0.26)], B.strap,
      { w: 0.01, t: 0.01, seg: 6, rad: 4, nrm: V(0, 0, 1) });
    const inY = o.angry ? 0.082 : 0.104;
    s.tube(g, [FP(q * 0.032, inY, 0.02), FP(q * 0.105, 0.115, 0.022), FP(q * 0.192, 0.105, 0.016)], B.hair,
      { w: 0.022, t: 0.016, seg: 6, rad: 5, nrm: V(0, 0, 1), taper: (u) => 1.1 - 0.6 * u * u });
  }
  s.add(g, rbox(0.075, 0.072, 0.058, 0.027, { k: 2 }), skin.dk, { y: -0.056, z: 0.262 });
  if (o.mouth === 'grin') {
    s.add(g, prism([[-0.084, -0.132], [0, -0.14], [0.094, -0.118], [0.062, -0.182], [0, -0.195], [-0.062, -0.182]], 0.02), B.lip, { z: 0.246 });
    s.add(g, rbox(0.12, 0.028, 0.018, 0.006), B.tooth, { x: 0.004, y: -0.146, z: 0.262, rz: 0.06 });
  } else {
    const y = o.mouth === 'firm' ? -0.146 : -0.163;
    s.tube(g, [FP(-0.064, -0.142, 0.005), FP(0, y, 0.007), FP(0.066, -0.138, 0.005)], B.lip,
      { w: 0.013, t: 0.008, seg: 6, rad: 4, nrm: V(0, 0, 1) });
  }
  if (o.beard === 'short') {
    // zwarta masa brody pod ustami (bez niej skóra prześwitywała między wąsem a linią żuchwy)
    s.add(g, rbox(0.3, 0.105, 0.11, 0.048, { k: 2 }), B.hair, { y: -0.228, z: 0.183 });
    const bt = (u: number): number => u < 0.4 ? 0.35 + 0.65 * Math.sin((u / 0.4) * Math.PI / 2) : Math.pow(Math.cos(((u - 0.4) / 0.6) * Math.PI / 2), 1.05);
    const jaw: THREE.Vector3[] = [];
    for (let i = -6; i <= 6; i++) {
      const a = (i / 6) * 1.58, y = -0.232 + 0.25 * Math.pow(Math.abs(i / 6), 2.4);
      const rd = Math.max(headR(a, y) + 0.004, superR(0.285, 0.262, 3.6, a) - 0.03);
      jaw.push(V(Math.sin(a) * rd, y, Math.cos(a) * rd));
    }
    s.tube(g, jaw, B.hair, { w: 0.052, t: 0.03, seg: 20, rad: 6, c: V(0, -0.08, 0), taper: (u) => 0.55 + 0.45 * Math.sin(u * Math.PI) });
    for (let i = 2; i <= 8; i++) {
      const f = (i / 10 - 0.5) * 2, a = f * 1.4, sg = Math.sign(f);
      const rd = superR(0.285, 0.262, 3.6, a);
      const q = (r: number, y: number, d: number): THREE.Vector3 => V(Math.sin(a - sg * d) * r, y, Math.cos(a - sg * d) * r);
      const y0 = -0.232 + 0.25 * Math.pow(Math.abs(f), 2.4);
      s.tube(g, [q(rd - 0.032, y0 + 0.012, 0), q(rd + 0.008, y0 - 0.035, 0.025), q(rd - 0.022, y0 - 0.082, 0.07)],
        i === 5 ? B.hairTip : B.hair, { w: 0.056, t: 0.022, seg: 5, rad: 7, nrm: V(Math.sin(a), 0.1, Math.cos(a)), taper: bt });
    }
    for (const q of [-1, 1]) {
      s.tube(g, [V(q * 0.006, -0.102, 0.272), V(q * 0.062, -0.104, 0.285), V(q * 0.118, -0.134, 0.272), V(q * 0.152, -0.185, 0.252)], B.hair,
        { w: 0.022, t: 0.018, seg: 7, rad: 5, nrm: V(0, 0, 1), taper: leaf });
    }
  }
  return g;
}

/** Włosy: czepiec z tyłu, kosmyki na potylicy; `top` = czubek i grzywka (bez nakrycia głowy). */
export function hair(s: Sculpt, g: THREE.Object3D, o: { top: boolean; back?: number; tousled?: boolean }): void {
  const ctr = V(0, 0.02, -0.02);
  const full = o.top;
  if (full) s.add(g, rbox(0.58, 0.25, 0.49, 0.122, { k: 2 }), B.hair, { y: 0.172, z: -0.014 });
  s.add(g, rbox(0.578, 0.42, 0.33, 0.158, { k: 2 }), B.hair, { y: 0.03, z: -0.106 });
  const lock = (pts: THREE.Vector3[], w: number, t: number, col: Col, taper: (u: number) => number = leaf): void => {
    s.tube(g, pts, col, { w, t, seg: 7, rad: 5, taper, c: ctr });
  };
  if (full) {
    for (let l = 0; l < 2; l++) {
      const n = l ? 6 : 7;
      for (let i = 0; i < n; i++) {
        const f = l ? (i - 2.5) / 2.7 : (i - 3) / 3, h = l ? 0.035 : 0, j = s.rr(-0.02, 0.02);
        const lift = o.tousled ? s.rr(0, 0.055) : 0;
        lock([V(f * 0.235 + j, 0.205 + h, 0.245 - 0.03 * f * f), V(f * 0.28, 0.29 + h + lift - 0.035 * f * f, 0.13), V(f * 0.265 + j * 2, 0.318 + h + lift - 0.05 * f * f, -0.06), V(f * 0.17, 0.27 + h + lift * 1.6, -0.24)],
          0.062, 0.044, (i + l) % 3 === 1 ? B.hairTip : B.hair, (u) => 0.55 + 0.5 * Math.sin(Math.min(1, u * 1.25 + 0.12) * Math.PI * 0.8) - 0.25 * u);
      }
    }
    for (const q of [-1, 1]) for (let i = 0; i < 2; i++) {
      lock([V(q * (0.245 + i * 0.025), 0.262 - i * 0.028, 0.18), V(q * (0.292 + i * 0.02), 0.272 - i * 0.032, 0.03), V(q * (0.258 + i * 0.022), 0.24 - i * 0.03, -0.17), V(q * 0.19, 0.19, -0.27)],
        0.046, 0.032, i ? B.hair : B.hairTip, (u) => 0.6 + 0.45 * Math.sin(u * Math.PI) - 0.2 * u);
    }
    for (const [x, dx, L] of [[-0.2, -0.07, 0.15], [-0.11, -0.05, 0.11], [-0.02, -0.04, 0.09], [0.07, 0.05, 0.1], [0.15, 0.07, 0.13], [0.22, 0.07, 0.16]] as [number, number, number][]) {
      lock([V(x * 0.8, 0.29, 0.13), V(x + dx * 0.3, 0.3, 0.252), V(x + dx * 0.75, 0.28 - L * 0.2, 0.3), V(x + dx * 1.2, 0.264 - L * 0.3, 0.3)],
        0.05, 0.028, B.hair);
    }
  }
  const back = o.back ?? 0.3;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + ((i - 4) / 4) * 1.7, rd = superR(0.285, 0.262, 3.6, a), L = back + 0.03 * Math.sin(i * 2.3) - (i % 8 ? 0 : 0.08);
    const q = (r: number, y: number, d = 0): THREE.Vector3 => V(Math.sin(a + d) * r, y, Math.cos(a + d) * r);
    s.tube(g, [q(rd - 0.03, 0.12), q(rd + 0.005, 0.02), q(rd + 0.022, 0.12 - L * 0.65, 0.03), q(rd + 0.028, 0.12 - L, 0.08)], i % 3 === 0 ? B.hairTip : B.hair,
      { w: 0.1, t: 0.032, seg: 6, rad: 5, nrm: V(Math.sin(a), 0, Math.cos(a)), taper: (u) => u < 0.55 ? 0.85 + 0.15 * Math.sin(u * 2.8) : Math.pow(Math.cos(((u - 0.55) / 0.45) * Math.PI / 2), 0.7) });
  }
}

/** Opaska na czole (kolor `col`) z węzłem i dwoma końcami z tyłu. */
export function headband(s: Sculpt, g: THREE.Object3D, y: number, col: Col, tails: boolean, stripe: Col = B.linenLt): void {
  const hb = s.grp(g, 0, y, 0);
  hb.rotation.x = -0.09;
  s.add(hb, shell((v) => [0.31, 0.292, 0.007 * Math.sin(v * Math.PI)], -0.04, 0.04, { t: 0.03, N: 32, n: 3.6 }), col);
  s.add(hb, shell(() => [0.316, 0.298, 0.003], -0.006, 0.006, { t: 0.01, N: 24, R: 1, n: 3.6 }), stripe, { detail: true });
  if (tails) {
    s.add(hb, rbox(0.095, 0.085, 0.055, 0.024), col, { z: -0.31 });
    for (const q of [-1, 1]) {
      s.tube(hb, [V(q * 0.015, 0, -0.32), V(q * 0.085, -0.08, -0.375), V(q * 0.09, -0.2, -0.365), V(q * 0.14, -0.31, -0.39)], q > 0 ? TEAM : TEAM_DK,
        { w: 0.04, t: 0.01, seg: 9, rad: 5, nrm: V(q * 0.15, 0.1, -1), taper: (u) => 0.6 + 0.5 * u });
    }
  }
}

/** Tors: bryła zwężona w talii + szyja. Zwraca półosie A(y), B(y) do ubrań. */
export function torso(s: Sculpt, g: THREE.Object3D, skin: Skin, wScale = 1): { A: (y: number) => number; Bz: (y: number) => number } {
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

/** Szarfa w kolorze gracza na biodrach z węzłem i dwoma końcami (przód-bok). */
export function sash(s: Sculpt, g: THREE.Object3D, a: number, b: number, knotX: number, len: number, y = 0.815): void {
  s.add(g, shell((v) => [a, b, 0.008 * Math.sin(v * Math.PI * 2)], y - 0.052, y + 0.052, { t: 0.034, N: 32, R: 2 }), TEAM);
  const z = b * 0.93;
  s.add(g, rbox(0.11, 0.1, 0.06, 0.028), TEAM_DK, { x: knotX, y, z: z + 0.012 });
  for (const q of [-1, 1]) {
    s.tube(g, [V(knotX + q * 0.02, y - 0.02, z + 0.02), V(knotX + q * 0.05, y - len * 0.45, z + 0.062), V(knotX + q * 0.065, y - len, z + 0.058)], q > 0 ? TEAM : TEAM_DK,
      { w: 0.048, t: 0.012, seg: 6, rad: 5, nrm: V(0, 0, 1), taper: (u) => 0.75 + 0.35 * u });
    s.add(g, rbox(0.07, 0.022, 0.028, 0.01), B.linenLt, { x: knotX + q * 0.065, y: y - len + 0.028, z: z + 0.062, detail: true });
  }
}

/** Skórzany pas z obszyciem i (opcjonalnie) klamrą z kości. */
export function belt(s: Sculpt, g: THREE.Object3D, a: number, b: number, buckle: boolean): void {
  s.add(g, shell((v) => [a, b, 0.006 * Math.sin(v * Math.PI)], 0.758, 0.872, { t: 0.03, N: 32, R: 1 }), B.leatherDk);
  for (const y of [0.772, 0.858]) s.add(g, shell(() => [a + 0.006, b + 0.006], y - 0.006, y + 0.006, { t: 0.01, N: 24, R: 1 }), B.leatherLt, { detail: true });
  if (buckle) {
    s.add(g, rbox(0.115, 0.1, 0.036, 0.016), B.bone, { y: 0.815, z: b + 0.012 });
    s.add(g, rbox(0.05, 0.052, 0.022, 0.009), B.strap, { y: 0.815, z: b + 0.027 });
  }
}

// ── żeton ───────────────────────────────────────────────────────────────────

export interface BrazBaked { main: Baked; metal: Baked | null }

/** Wypiek (LOD daleki + pełny) obu rzeźb. `metal` = null, gdy figurka nie ma brązu. */
export function bakeBraz(sculpt: () => BrazRig): BrazBaked {
  const main = bake(() => sculpt().s);
  if (sculpt().m.root.children.length === 0) return { main, metal: null };
  const metal = bake(() => sculpt().m);
  metal.team.dispose();
  return { main, metal };
}

/** Żeton: ciało + kolor gracza (materiały jak w epoce kamienia) + opcjonalnie błyszczący brąz. */
export function buildBrazToken(baked: BrazBaked, ownerColor: number): THREE.Group {
  const group = buildToken(baked.main, ownerColor);
  if (baked.metal) {
    const tmp = buildToken(baked.metal, ownerColor);
    const mesh = tmp.children[0] as THREE.Mesh;
    for (const m of tmp.userData['mats'] as THREE.Material[]) m.dispose();
    const mBronze = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.34, metalness: 0.42 });
    mesh.material = mBronze;
    group.add(mesh);
    (group.userData['mats'] as THREE.Material[]).push(mBronze);
  }
  return group;
}

export function disposeBraz(b: BrazBaked): void {
  b.main.body.dispose();
  b.main.team.dispose();
  b.metal?.body.dispose();
}

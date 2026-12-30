/**
 * braz-g7-wspolne.ts — części wspólne sześciu jednostek R-WEB-GRAFIKA-BRAZ-20261230-G7
 * (Piechota hetycka, Wojownik fenicki, Piechota induska, Strażnik bram Harappy, Halabardnik Shang, Hu Ben Wei).
 *
 * Ciało, twarz, ręce, nogi i wypiek pochodzą z `braz-roblox-avatar.ts` / `kamien-roblox-g1.ts`; tutaj są tylko
 * klocki, których tamte nie mają: broń drzewcowa, układ tarczy, buty, tunika i pas z meandrem.
 */
import * as THREE from 'three';
import { V, rbox, ell, cyl, cone, prism, shell, superR, type Col, type Sculpt } from './kamien-roblox-g1';
import { B, leg, leaf, metalAt, type BrazRig, type LegOpts, type Skin } from './braz-roblox-avatar';

/** Czarne włosy i kosmyki (hetyta, fenicjanin, Indus, Chiny). */
export const INK = 0x1b120c;
export const INK_LT = 0x35231a;

/** Układ tarczy: środek `at`, +z = lico (normalna `n`), +y ≈ góra. Zwraca grupę ciała i brązu. */
export function shieldFrame(r: BrazRig, at: THREE.Vector3, n: THREE.Vector3): { sh: THREE.Group; mg: THREE.Group } {
  const z = n.clone().normalize();
  const x = V(0, 1, 0).cross(z).normalize();
  const sh = r.s.grp(r.s.root);
  sh.position.copy(at);
  sh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z));
  return { sh, mg: metalAt(r, sh) };
}

/** Punkty owalu / zaokrąglonego prostokąta (super-elipsa) w płaszczyźnie XY. */
export function ovalPts(a: number, b: number, n = 2, count = 28, cy = 0): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    out.push([Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * a, cy + Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * b]);
  }
  return out;
}

export const rimPts = (pts: [number, number][], z: number): THREE.Vector3[] => pts.map(([x, y]) => V(x, y, z));

export interface SpearOpts {
  wood?: number;
  /** Długość drzewca poniżej i powyżej dłoni (układ włóczni: +y ku grotowi). */
  below: number;
  above: number;
  /** Kolor wstążek pod grotem (np. TEAM). */
  pennant?: Col;
  pennantDk?: Col;
  butt?: boolean;
}

/**
 * Nakrycie barku: dosłania koniec bryły ramienia (y = -0,085 w `arm`), który wystaje spod czapy rękawa
 * (y = -0,07) jako łata skóry. Wołać po `arm` z tymi samymi S, E, hint.
 */
export function shoulderCap(s: Sculpt, S: THREE.Vector3, E: THREE.Vector3, hint: THREE.Vector3, col: Col): void {
  const u = s.frame(s.root, S, E, hint);
  s.add(u, rbox(0.237, 0.19, 0.247, 0.095, { k: 2 }), col, { y: -0.008 });
}

// ── włosy i broda jako ciągła masa na bryle głowy (układ grupy z `head`) ─────

/** Półosie przekroju głowy (0,57 × 0,52, zaokrąglenie 0,165 — jak w `head`) na wysokości y. */
function headHalf(y: number): [number, number] {
  const dy = Math.max(0, Math.abs(y) - 0.1);
  const inset = 0.165 - Math.sqrt(Math.max(0, 0.165 * 0.165 - dy * dy));
  return [0.285 - inset, 0.26 - inset];
}

const step = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Powłoka przylegająca do głowy od `bot(d)` do `top(d)`; d = kąt od przodu 0..π; `show(d, y)` 0 = schowana w głowie. */
function headShell(
  bot: (d: number) => number, top: (d: number) => number, off: number, show: (d: number, y: number) => number,
): THREE.BufferGeometry {
  const front = (th: number): number => Math.acos(Math.cos(th));
  const y0 = (th: number): number => bot(front(th)) - 0.01 * Math.abs(Math.sin(th * 9));
  const y1 = (th: number): number => top(front(th));
  return shell((v, th) => {
    const y = y0(th) + (y1(th) - y0(th)) * v;
    const [a, b] = headHalf(Math.min(0.2, Math.max(-0.21, y)));
    const k = show(front(th), y);
    return [a, b, k * (off + 0.004 * Math.sin(th * 17) * Math.sin(y * 40)) - (1 - k) * 0.07];
  }, y0, y1, { t: 0.03, N: 56, R: 6, n: 3.6 });
}

/** Punkt nad powierzchnią głowy: bok q (±1), kąt d od przodu, wysokość y. */
function onHead(q: number, d: number, y: number, off: number): THREE.Vector3 {
  const [a, b] = headHalf(y);
  const rd = superR(a, b, 3.6, d) + off;
  return V(q * Math.sin(d) * rd, y, Math.cos(d) * rd);
}

/** Drobny lok (spłaszczona kulka) w połowie zatopiony w masie włosów. */
function curl(s: Sculpt, g: THREE.Object3D, q: number, d: number, y: number, off: number, col: Col, r = 0.034): void {
  const p = onHead(q, d, Math.max(-0.21, y), off);
  s.add(g, ell(r, r * 0.95, r * 0.8, 8, 6), col, { x: p.x, y, z: p.z, ry: q * d });
}

/**
 * Włosy z tyłu i po bokach z baczkami: od skroni przez ucho do karku, bez prześwitu skóry, z pasmami zaczesania.
 * Linia włosów jest łukiem (na skroni wysunięta do przodu). Górę przykrywa czupryna albo czapka.
 */
export function hairMass(s: Sculpt, g: THREE.Object3D, col: Col, alt: Col): void {
  const bot = (d: number): number => -0.06 - 0.13 * step(1.42, 1.68, d);
  const edge = (y: number): number => 0.92 + 0.32 * (1 - step(0.0, 0.17, y));
  s.add(g, headShell(bot, () => 0.2, 0.034, (d, y) => step(edge(y), edge(y) + 0.18, d)), col, { grain: 0.05 });
  const strands: [number, number][][] = [
    [[1.12, 0.13], [1.55, 0.095], [2.15, 0.08], [2.9, 0.1]],
    [[1.35, 0.07], [1.75, 0.025], [2.3, 0.0], [3.0, 0.02]],
    [[1.6, 0.0], [1.95, -0.055], [2.45, -0.08], [3.05, -0.07]],
  ];
  for (const q of [-1, 1]) {
    for (const p of strands) {
      s.tube(g, p.map(([d, y]) => onHead(q, d, y, 0.033)), alt, { w: 0.012, t: 0.008, seg: 12, rad: 4, taper: leaf });
    }
    for (const d of [1.85, 2.2, 2.55, 2.9]) curl(s, g, q, d, -0.165, 0.026, col, 0.036);
  }
}

/** Pełna broda od baczka po podbródek: szeroki policzek z lokami zamiast cienkiego paska wzdłuż żuchwy. */
export function beardMass(s: Sculpt, g: THREE.Object3D, col: Col, alt: Col): void {
  const bot = (d: number): number => -0.29 + 0.09 * step(1.0, 1.6, d);
  const top = (d: number): number => -0.188 + 0.075 * step(0.35, 0.95, d) + 0.163 * step(0.95, 1.4, d);
  s.add(g, headShell(bot, top, 0.043, (d) => 1 - step(1.72, 1.86, d)), col, { grain: 0.05 });
  const curls: [number, number][] = [
    [1.55, 0.015], [1.46, -0.04], [1.6, -0.085], [1.3, -0.075], [1.43, -0.135], [1.16, -0.125], [1.22, -0.195],
    [0.95, -0.165], [1.0, -0.235], [0.72, -0.2], [0.75, -0.26], [0.46, -0.215], [0.48, -0.268], [0.18, -0.222], [0.2, -0.272],
  ];
  for (const q of [-1, 1]) curls.forEach(([d, y], i) => curl(s, g, q, d, y, 0.04, i % 3 === 1 ? alt : col));
}

/** Włócznia w układzie `g` (początek = dłoń, +y = oś drzewca, +z = lico grotu). */
export function spear(r: BrazRig, g: THREE.Object3D, o: SpearOpts): void {
  const s = r.s, m = r.m;
  const { below, above } = o;
  s.tube(g, [V(0, -below, 0), V(0, above, 0)], o.wood ?? B.woodLt, { w: 0.031, seg: 1, rad: 8, nrm: V(0, 0, 1) });
  for (const y of [-0.17, 0.17]) s.add(g, cyl(0.039, 0.039, 0.045, 8, true), B.strap, { y });
  for (const y of [above - 0.09, above - 0.035]) s.add(g, cyl(0.045, 0.045, 0.038, 10, true), B.leatherDk, { y });
  if (o.pennant !== undefined) {
    s.add(g, cyl(0.046, 0.046, 0.05, 10, true), o.pennant, { y: above - 0.16 });
    for (const q of [-1, 1]) {
      s.tube(g, [V(0, above - 0.16, 0.04), V(q * 0.075, above - 0.27, 0.056), V(q * 0.1, above - 0.4, 0.062)],
        q > 0 ? o.pennant : (o.pennantDk ?? o.pennant), { w: 0.042, t: 0.008, seg: 6, rad: 4, nrm: V(0, 0, 1), taper: (u) => 1 - 0.7 * u });
    }
  }
  const mg = metalAt(r, g);
  m.add(mg, cyl(0.038, 0.05, 0.1, 10), B.bronzeDk, { y: above + 0.035 });
  m.add(mg, cyl(0.056, 0.056, 0.022, 10), B.bronzeLt, { y: above - 0.01 });
  m.add(mg, prism([[-0.028, 0], [0.028, 0], [0.085, 0.085], [0.074, 0.145], [0.042, 0.225], [0, 0.3], [-0.042, 0.225], [-0.074, 0.145], [-0.085, 0.085]], 0.03), B.bronze,
    { y: above + 0.075, z: -0.015 });
  for (const q of [-1, 1]) {
    m.tube(mg, [V(0, above + 0.08, q * 0.015), V(0, above + 0.19, q * 0.018), V(0, above + 0.355, q * 0.006)], B.bronzeLt,
      { w: 0.017, t: 0.013, seg: 5, rad: 4, nrm: V(0, 0, q), taper: (u) => 1 - 0.75 * u });
  }
  if (o.butt !== false) {
    m.add(mg, cyl(0.038, 0.038, 0.05, 8), B.bronzeDk, { y: -below + 0.02 });
    m.add(mg, cone(0.036, 0.1, 8), B.bronze, { y: -below - 0.05, rx: Math.PI });
  }
}

/**
 * But zakrywający bosą stopę z `leg(..., foot: 'bare')`. `toe` = 'up' → czubek zadarty i zawinięty (Hetyci),
 * 'round' → okrągły nosek (Chiny).
 */
export function boot(r: BrazRig, o: Pick<LegOpts, 'sx' | 'ankle' | 'yaw'>, col: number, toe: 'up' | 'round', trim: number = B.leatherLt): void {
  const s = r.s;
  const b = s.grp(s.root, o.sx * 0.175 + o.ankle[0], 0, o.ankle[1], o.yaw);
  s.add(b, rbox(0.285, 0.045, 0.43, 0.02), B.strap, { y: 0.024, z: 0.062 });
  s.add(b, rbox(0.27, 0.13, 0.4, 0.06, { k: 2 }), col, { y: 0.1, z: 0.062 });
  s.add(b, rbox(0.262, 0.14, 0.27, 0.05), col, { y: 0.185, z: -0.008 });
  s.add(b, rbox(0.278, 0.04, 0.285, 0.018), trim, { y: 0.262, z: -0.008 });
  if (toe === 'up') {
    s.tube(b, [V(0, 0.085, 0.2), V(0, 0.09, 0.3), V(0, 0.15, 0.37), V(0, 0.235, 0.355), V(0, 0.262, 0.3)], col,
      { w: 0.1, t: 0.052, seg: 10, rad: 7, nrm: V(0, 1, 0), taper: (u) => 1 - 0.8 * u });
    s.add(b, ell(0.03, 0.03, 0.03, 8, 5), trim, { y: 0.262, z: 0.3 });
    for (let i = 0; i < 3; i++) for (const q of [-1, 1]) {
      const st = s.add(b, cyl(0.008, 0.008, 0.11, 3, true), B.sinew, { y: 0.172, z: 0.13 + i * 0.045, detail: true });
      st.rotation.z = Math.PI / 2 + q * 0.55;
    }
  } else {
    s.add(b, ell(0.14, 0.075, 0.1, 10, 6), col, { y: 0.1, z: 0.245 });
    s.add(b, rbox(0.06, 0.03, 0.16, 0.012), trim, { y: 0.17, z: 0.17 });
  }
}

/** Dwie nogi w lekkim wykroku (lewa = +X z przodu). Zwraca opcje (dla butów). */
export function stride(r: BrazRig, skin: Skin, foot: 'sandals' | 'bare', front = 0.11, back = -0.08, spread = 0.01): [LegOpts, LegOpts] {
  const L: LegOpts = { sx: 1, knee: [spread * 0.5, front * 0.7], ankle: [spread, front], yaw: 0.16, foot };
  const R: LegOpts = { sx: -1, knee: [-spread * 0.5, back * 0.4], ankle: [-spread * 1.6, back], yaw: -0.25, foot };
  leg(r.s, L, skin);
  leg(r.s, R, skin);
  return [L, R];
}

/** Spódnica tuniki: od talii do `bot`, z fałdami. */
export function skirt(s: Sculpt, g: THREE.Object3D, col: Col, bot: number, flare = 0.05, folds = 0.012): void {
  s.add(g, shell((v, th) => [0.33 + flare * (1 - v), 0.232 + flare * (1 - v), folds * Math.sin(th * 11) * (1 - v)], bot, 0.83, { t: 0.024, N: 48, R: 4, n: 4.5 }), col, { grain: 0.04 });
}

/** Pas na spódnicy na wysokości y0..y1 (ta sama bryła co `skirt`, o `out` na zewnątrz). */
export function skirtBand(s: Sculpt, g: THREE.Object3D, col: Col, bot: number, y0: number, y1: number, flare = 0.05, folds = 0.012, detail = false): void {
  const v = (y: number): number => (y - bot) / (0.83 - bot);
  s.add(g, shell((q, th) => {
    const k = v(y0) + (v(y1) - v(y0)) * q;
    return [0.336 + flare * (1 - k), 0.238 + flare * (1 - k), folds * Math.sin(th * 11) * (1 - k)];
  }, y0, y1, { t: 0.02, N: 48, R: 1, n: 4.5 }), col, { detail });
}

/** Punkt na powierzchni spódnicy (kąt th, wysokość y) — do wzorów naszywanych. */
export function onSkirt(th: number, y: number, bot: number, flare = 0.05, folds = 0.012, off = 0.012): THREE.Vector3 {
  const k = (y - bot) / (0.83 - bot);
  const a = 0.33 + flare * (1 - k), b = 0.232 + flare * (1 - k), n = 4.5;
  const rd = Math.pow(Math.pow(Math.abs(Math.sin(th)) / a, n) + Math.pow(Math.abs(Math.cos(th)) / b, n), -1 / n)
    + folds * Math.sin(th * 11) * (1 - k) + off;
  return V(Math.sin(th) * rd, y, Math.cos(th) * rd);
}

/** Zygzak wokół spódnicy (motyw anatolijski / falisty). */
export function zigzag(s: Sculpt, g: THREE.Object3D, col: Col, bot: number, y: number, amp: number, teeth: number, flare = 0.05): void {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= teeth * 2; i++) pts.push(onSkirt((i / (teeth * 2)) * Math.PI * 2, y + (i % 2 ? amp : -amp), bot, flare, 0.012, 0.014));
  for (let i = 0; i < teeth * 2; i++) s.tube(g, [pts[i]!, pts[i + 1]!], col, { w: 0.017, t: 0.008, seg: 1, rad: 4 });
}

/** Meander kwadratowy (leiwen) z przodu i boków spódnicy. */
export function fretwork(s: Sculpt, g: THREE.Object3D, col: Col, bot: number, y: number, h: number, units: number, flare = 0.05): void {
  const step = (Math.PI * 2) / units;
  const P = (i: number, fx: number, fy: number): THREE.Vector3 => onSkirt(i * step + fx * step, y + (fy - 0.5) * h, bot, flare, 0.012, 0.016);
  for (let i = 0; i < units; i++) {
    const path: [number, number][] = [[0.05, 0], [0.05, 1], [0.82, 1], [0.82, 0.22], [0.36, 0.22], [0.36, 0.62], [0.58, 0.62]];
    for (let k = 0; k < path.length - 1; k++) {
      s.tube(g, [P(i, path[k]![0], path[k]![1]), P(i, path[k + 1]![0], path[k + 1]![1])], col,
        { w: 0.0095, t: 0.006, seg: 1, rad: 3, detail: k > 3 });
    }
  }
}

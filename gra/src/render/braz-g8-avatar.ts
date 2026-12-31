/**
 * braz-g8-avatar.ts — wspólne części „avatara Roblox” dla jednostek epoki brązu grupy G8
 * (R-WEB-GRAFIKA-BRAZ-20261230-G8: Impi, uThulwana, Wojownik z toporem, Procarz (Huaracoc),
 * Gwardzista z champi, Królewska Gwardia).
 *
 * Rzeźbienie i wypiek jak w F1041 (`kamien-roblox-g1.ts`): 2 meshe na żeton (kolory
 * wierzchołków + kolor gracza), wspólne geometrie, wersja daleka w tym samym buforze.
 *
 * Wszystko, co przylega do ciała (włosy, opaski, naszywki, łaty tarcz), jest liczone
 * z kształtu głowy / tułowia / tarczy (`headPoint`, `torsoPoint`, `surf`), więc nie wisi
 * w powietrzu i nie przebija bryły.
 *
 * Układ: jednostki modelu (wzrost ok. 2.0), przód +Z, lewa ręka = +X, stopy na y = 0.
 */
import * as THREE from 'three';
import {
  Sculpt, V, TEAM, rbox, ell, cyl, cone, shell, superR, bake, buildToken,
  type Baked, type Col,
} from './kamien-roblox-g1';

export const C = {
  eye: 0xfbf5ea, pupil: 0x130904, lip: 0x4a1c10, tooth: 0xfff7ea,
  black: 0x17110d, white: 0xf4efe2, cream: 0xe6d8b4,
  leather: 0x6b3f1f, leatherDk: 0x402410, leatherLt: 0x9c6532,
  wood: 0x8a5428, woodDk: 0x553015,
  bronze: 0xc8883a, bronzeLt: 0xf2bc5e, bronzeDk: 0x7e521f,
  gold: 0xf2bd2c, goldLt: 0xffdd6a, goldDk: 0xb07d14,
  stone: 0x8b8d91,
} as const;

/** Barwy skóry i włosów postaci. */
export interface Skin { skin: number; skinDk: number; hair: number; iris: number }

export { Sculpt, V, TEAM, rbox, ell, cyl, cone, shell, superR, type Col };

// ── powierzchnie parametryczne ──────────────────────────────────────────────

/** Siatka z funkcji f(u,v) (u, v w 0..1); normalna = d/du × d/dv. */
export function surf(nu: number, nv: number, f: (u: number, v: number) => THREE.Vector3): THREE.BufferGeometry {
  const pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const p = f(i / nu, j / nv);
      pos.push(p.x, p.y, p.z);
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // zamknięte obwody (u=0 i u=1 w tym samym miejscu): uśrednij normalne na szwie
  const n = g.attributes['normal'] as THREE.BufferAttribute;
  for (let j = 0; j <= nv; j++) {
    const a = j * (nu + 1), b = a + nu;
    if (Math.hypot(pos[a * 3]! - pos[b * 3]!, pos[a * 3 + 1]! - pos[b * 3 + 1]!, pos[a * 3 + 2]! - pos[b * 3 + 2]!) > 1e-4) continue;
    const s = V(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, s.x, s.y, s.z);
    n.setXYZ(b, s.x, s.y, s.z);
  }
  return g;
}

// ── głowa ───────────────────────────────────────────────────────────────────

export const HW = 0.56, HH = 0.52, HD = 0.51, HR = 0.165;
/** Środek głowy w układzie modelu. */
export const HEAD_Y = 1.6, HEAD_Z = 0.01;

/** Odległość (ze znakiem) od zaokrąglonej bryły głowy, układ lokalny głowy. */
function headSdf(x: number, y: number, z: number): number {
  const qx = Math.abs(x) - (HW / 2 - HR), qy = Math.abs(y) - (HH / 2 - HR), qz = Math.abs(z) - (HD / 2 - HR);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - HR;
}

/** Największe t∈[0,1], dla którego headSdf(o + t·d) ≤ off. */
function march(o: THREE.Vector3, d: THREE.Vector3, off: number): THREE.Vector3 {
  let lo = 0, hi = 1;
  for (let i = 0; i < 22; i++) {
    const m = (lo + hi) / 2;
    if (headSdf(o.x + d.x * m, o.y + d.y * m, o.z + d.z * m) > off) hi = m; else lo = m;
  }
  return o.clone().addScaledVector(d, lo);
}

/** Punkt na głowie (odsunięty o `off`) w kierunku: kąt poziomy th (0 = +Z), wzniesienie phi. */
export function headPoint(th: number, phi: number, off: number): THREE.Vector3 {
  return march(V(0, 0, 0), V(Math.cos(phi) * Math.sin(th), Math.sin(phi), Math.cos(phi) * Math.cos(th)), off);
}

/** Punkt na bocznej powierzchni głowy na wysokości y (|y| < HH/2). */
export function headRing(th: number, y: number, off: number): THREE.Vector3 {
  return march(V(0, y, 0), V(Math.sin(th), 0, Math.cos(th)), off);
}

/** z przedniej ściany głowy w punkcie (x, y). */
export function faceZ(x: number, y: number): number {
  const dx = Math.max(0, Math.abs(x) - (HW / 2 - HR));
  const dy = Math.max(0, Math.abs(y) - (HH / 2 - HR));
  return HD / 2 - HR + Math.sqrt(Math.max(0, HR * HR - dx * dx - dy * dy));
}
export const FP = (x: number, y: number, off = 0.006): THREE.Vector3 => V(x, y, faceZ(x, y) + off);

export interface FaceOpts {
  yaw?: number;
  /** 'shout' = otwarte usta (okrzyk), 'calm' = lekki uśmiech, 'stern' = zacięte usta. */
  mouth?: 'shout' | 'calm' | 'stern';
  angry?: boolean;
  /** Kreski malunku na policzkach. */
  paint?: Col;
}

/** Głowa z malowaną twarzą (oczy z błyskiem, brwi, nos, usta). Zwraca grupę głowy. */
export function head(s: Sculpt, k: Skin, o: FaceOpts = {}): THREE.Group {
  const g = s.grp(s.root, 0, HEAD_Y, HEAD_Z, o.yaw ?? 0);
  s.add(g, rbox(HW, HH, HD, HR, { k: 3 }), k.skin);
  for (const q of [-1, 1]) {
    const x = q * 0.108;
    s.add(g, ell(0.056, 0.064, 0.016, 12, 8), C.eye, { x, y: 0.002, z: 0.25 });
    s.add(g, ell(0.036, 0.046, 0.012, 10, 7), k.iris, { x: x - q * 0.008, y: -0.006, z: 0.262 });
    s.add(g, ell(0.021, 0.028, 0.008, 8, 6), C.pupil, { x: x - q * 0.009, y: -0.004, z: 0.272 });
    s.add(g, ell(0.013, 0.016, 0.005, 6, 4), C.eye, { x: x - q * 0.008 + 0.014, y: 0.018, z: 0.279 });
    s.tube(g, [V(x - q * 0.06, 0.018, 0.262), V(x, 0.07, 0.268), V(x + q * 0.064, 0.028, 0.254)], k.hair,
      { w: 0.01, t: 0.01, seg: 6, rad: 4, nrm: V(0, 0, 1) });
    const inY = o.angry ? 0.08 : 0.106;
    s.tube(g, [FP(q * 0.032, inY, 0.02), FP(q * 0.105, 0.114, 0.022), FP(q * 0.188, 0.104, 0.016)], k.hair,
      { w: 0.02, t: 0.014, seg: 6, rad: 5, nrm: V(0, 0, 1), taper: (u) => 1.1 - 0.6 * u * u });
    if (o.paint !== undefined) {
      s.tube(g, [FP(q * 0.07, -0.074, 0.001), FP(q * 0.15, -0.082, 0.001), FP(q * 0.222, -0.062, 0.001)], o.paint,
        { w: 0.015, t: 0.007, seg: 5, rad: 4, nrm: V(q * 0.3, 0, 1) });
    }
  }
  s.add(g, rbox(0.072, 0.07, 0.056, 0.026, { k: 2 }), k.skinDk, { y: -0.062, z: 0.256 });
  const mouth = o.mouth ?? 'calm';
  if (mouth === 'shout') {
    s.add(g, ell(0.07, 0.048, 0.016, 12, 8), C.lip, { y: -0.152, z: faceZ(0, -0.152) - 0.002 });
    s.add(g, rbox(0.092, 0.022, 0.016, 0.006), C.tooth, { y: -0.128, z: faceZ(0, -0.128) + 0.012 });
    s.add(g, rbox(0.06, 0.014, 0.014, 0.005), C.tooth, { y: -0.182, z: faceZ(0, -0.182) + 0.008, detail: true });
  } else {
    const dy = mouth === 'calm' ? -0.024 : 0.006;
    s.tube(g, [FP(-0.064, -0.142, 0.005), FP(0, -0.142 + dy, 0.008), FP(0.064, -0.142, 0.005)], C.lip,
      { w: 0.013, t: 0.008, seg: 6, rad: 4, nrm: V(0, 0, 1) });
  }
  return g;
}

export interface HairCapOpts {
  /** Wzniesienie linii włosów: przód, bok, tył (radiany). */
  front?: number; side?: number; back?: number;
  off?: number;
}

/** Czepiec włosów przylegający do głowy; od linii włosów po czubek. */
export function hairCap(s: Sculpt, g: THREE.Object3D, col: Col, o: HairCapOpts = {}): void {
  const f = o.front ?? 0.6, sd = o.side ?? 0.15, b = o.back ?? -0.55, off = o.off ?? 0.02;
  const low = (th: number): number => {
    const c = Math.cos(th);
    const a = c >= 0 ? sd + (f - sd) * Math.pow(c, 1.6) : sd + (b - sd) * Math.pow(-c, 1.2);
    return a;
  };
  s.add(g, surf(48, 12, (u, v) => {
    // u rośnie z th, v w górę: normalna d/du × d/dv skierowana na zewnątrz
    const th = u * Math.PI * 2;
    const a = low(th);
    // v = 0: rant wsunięty w skórę (domknięcie krawędzi)
    if (v === 0) return headPoint(th, a - 0.02, -0.012);
    const t = (v - 1 / 12) / (1 - 1 / 12);
    return headPoint(th, a + (Math.PI / 2 - a) * t, off);
  }), col, { grain: 0.06 });
}

/** Kosmyk po powierzchni głowy przez punkty (th, phi). */
export function lockOnHead(
  s: Sculpt, g: THREE.Object3D, pts: [number, number, number?][], w: number, col: Col, detail = false,
): void {
  s.tube(g, pts.map(([th, phi, off]) => headPoint(th, phi, off ?? 0.028)), col,
    { w, t: w * 0.5, seg: 6, rad: 4, c: V(0, 0, 0), taper: (u) => 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, 0.15 + u * 0.8)), detail });
}

/** Zwisające włosy na karku i po bokach (długie, proste). */
export function longHair(s: Sculpt, g: THREE.Object3D, col: number, col2: number, len: number): void {
  const n = 11;
  for (let i = 0; i < n; i++) {
    const th = Math.PI + ((i - (n - 1) / 2) / ((n - 1) / 2)) * 1.62;
    const p0 = headPoint(th, 0.2, 0.0), p1 = headPoint(th, -0.25, 0.028);
    const out = V(Math.sin(th), 0, Math.cos(th));
    const end = p1.clone().addScaledVector(out, 0.012);
    end.y -= len * (1 - 0.18 * Math.abs(Math.cos(i * 2.1)));
    s.tube(g, [p0, p1, p1.clone().lerp(end, 0.55).addScaledVector(out, 0.02), end], i % 3 === 1 ? col2 : col,
      { w: 0.075, t: 0.028, seg: 6, rad: 5, nrm: out, taper: (u) => (u < 0.6 ? 1 : Math.max(0.15, 1 - (u - 0.6) * 2.1)) });
  }
}

/** Opaska wokół głowy między wysokościami y0..y1 (przylega do bryły). */
export function headBand(
  s: Sculpt, g: THREE.Object3D, y0: number, y1: number, off: number, col: Col, detail = false,
  tilt = 0,
): void {
  const ym = (y0 + y1) / 2, h = (y1 - y0) / 2;
  const prof: [number, number][] = [[-1, -0.012], [-0.95, off * 0.7], [-0.55, off], [0.55, off], [0.95, off * 0.7], [1, -0.012]];
  s.add(g, surf(48, prof.length - 1, (u, v) => {
    const [dy, o] = prof[Math.round(v * (prof.length - 1))]!;
    const th = u * Math.PI * 2;
    // tilt > 0: z tyłu niżej niż z przodu
    return headRing(th, ym + dy * h - tilt * (1 - Math.cos(th)) * 0.5, o);
  }), col, { detail });
}

/** Łata na powierzchni głowy wokół (th, y) o półrozmiarach (dth, dy). */
export function headPatch(
  s: Sculpt, g: THREE.Object3D, th: number, y: number, dth: number, dy: number, off: number, col: Col, detail = true,
): void {
  s.add(g, surf(5, 4, (u, v) => {
    const a = (u - 0.5) * 2, b = (v - 0.5) * 2;
    const e = Math.sqrt(Math.max(0, 1 - 0.6 * a * a * b * b));
    return headRing(th + a * dth * e, y + b * dy * e, off);
  }), col, { detail });
}

/** Klapka opaski przy uchu: zwęża się ku dołowi, z lamówką po obwodzie. Zwraca dolny punkt. */
export function earFlap(
  s: Sculpt, g: THREE.Object3D, q: 1 | -1, y1: number, y0: number, col: Col, rim: Col,
): THREE.Vector3 {
  const th = q * 1.45;
  const half = (v: number): number => 0.13 + 0.19 * Math.pow(v, 0.7);
  const pt = (u: number, v: number, off: number): THREE.Vector3 =>
    headRing(th + (u - 0.5) * 2 * half(v), y0 + (y1 - y0) * v, off);
  s.add(g, surf(6, 6, (u, v) => pt(u, v, 0.012 + 0.036 * Math.sin(Math.PI * (0.12 + 0.76 * u)))), col, { grain: 0.1 });
  const edge: THREE.Vector3[] = [];
  for (let i = 0; i <= 6; i++) edge.push(pt(0, 1 - i / 6, 0.03));
  for (let i = 1; i <= 4; i++) edge.push(pt(i / 4, 0, 0.03));
  for (let i = 1; i <= 6; i++) edge.push(pt(1, i / 6, 0.03));
  s.tube(g, edge, rim, { w: 0.016, t: 0.012, seg: 24, rad: 4, c: V(0, y0, 0) });
  return pt(0.5, 0, 0.04);
}

// ── tułów ───────────────────────────────────────────────────────────────────

export const TORSO_A = (y: number): number => 0.258 + 0.05 * Math.min(1, Math.max(0, (y - 0.8) / 0.36));
export const TORSO_B = (y: number): number => 0.156 + 0.022 * Math.min(1, Math.max(0, (y - 0.8) / 0.35));

/** Punkt na „ubraniu” tułowia: kąt th (0 = przód), wysokość y, odsunięcie e od skóry. */
export function torsoPoint(th: number, y: number, e = 0.028): THREE.Vector3 {
  const r = superR(TORSO_A(y) + e, TORSO_B(y) + e, 5, th);
  return V(Math.sin(th) * r, y, Math.cos(th) * r);
}

/** Przybliżone z przedniej ściany tułowia w punkcie (x, y) (+e). */
export function torsoZ(x: number, y: number, e = 0.028): number {
  const a = TORSO_A(y) + e, b = TORSO_B(y) + e;
  return b * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / a), 5)), 0.2);
}

/** Naszywka na tułowiu: kąty th0..th1, wysokości y0..y1. */
export function torsoPatch(
  s: Sculpt, g: THREE.Object3D, th0: number, th1: number, y0: number, y1: number, e: number, col: Col,
  detail = false, nu = 4, nv = 3,
): void {
  s.add(g, surf(nu, nv, (u, v) => torsoPoint(th0 + (th1 - th0) * u, y0 + (y1 - y0) * v, e)), col, { detail });
}

/** Powłoka ubrania na tułowiu (grubość t) od y0 do y1; y1 może zależeć od kąta. */
export function garment(
  s: Sculpt, g: THREE.Object3D, col: Col, y0: number, y1: number | ((th: number) => number), e = 0.026,
  fold = 0, grain = 0.04,
): void {
  s.add(g, shell((v, th) => {
    const top = typeof y1 === 'function' ? y1(th) : y1;
    const y = y0 + (top - y0) * v;
    return [TORSO_A(y) + e, TORSO_B(y) + e, fold * Math.sin(th * 7 + v * 4) * Math.sin(v * Math.PI)];
  }, y0, y1, { t: 0.026, N: 40, R: 3, n: 5 }), col, { grain });
}

/** Zamknięta lamówka po obwodzie tułowia na wysokości y. */
export function torsoRim(
  s: Sculpt, g: THREE.Object3D, y: number | ((th: number) => number), e: number, w: number, col: Col,
  detail = false,
): void {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 36; i++) {
    const th = (i / 36) * Math.PI * 2;
    pts.push(torsoPoint(th, typeof y === 'function' ? y(th) : y, e));
  }
  s.tube(g, pts, col, { w, t: w * 0.8, closed: true, seg: 40, rad: 5, c: V(0, typeof y === 'number' ? y : 1.1, 0), detail });
}

/** Nagi tors (lekko umięśniony) + szyja. */
export function torso(s: Sculpt, g: THREE.Object3D, k: Skin): void {
  s.add(g, rbox(0.6, 0.55, 0.356, 0.11, {
    k: 2, mm: [2, 3, 1],
    def: (v) => {
      const y = v.y + 1.05;
      v.x *= TORSO_A(y) / 0.3; v.z *= TORSO_B(y) / 0.178;
      if (v.z > 0.1 && v.y > 0.02) v.z += 0.016 * Math.sin(Math.min(1, Math.abs(v.x) / 0.27) * Math.PI);
    },
  }), k.skin, { y: 1.05, grain: 0.02 });
  s.add(g, cyl(0.11, 0.125, 0.14, 12), k.skin, { y: 1.35 });
}

/** Zarys mięśni piersi i brzucha (dla nagich torsów). */
export function chestLines(s: Sculpt, g: THREE.Object3D, k: Skin): void {
  for (const q of [-1, 1]) {
    s.tube(g, [V(q * 0.012, 1.165, torsoZ(0.012, 1.165, 0.002)), V(q * 0.09, 1.135, torsoZ(0.09, 1.135, 0.014)), V(q * 0.205, 1.17, torsoZ(0.205, 1.17, -0.004))], k.skinDk,
      { w: 0.011, t: 0.006, seg: 8, rad: 4, nrm: V(0, 0, 1), detail: true });
  }
  s.tube(g, [V(0, 1.13, torsoZ(0, 1.13, 0.001)), V(0, 1.0, torsoZ(0, 1.0, 0.001)), V(0, 0.9, torsoZ(0, 0.9, 0.001))], k.skinDk,
    { w: 0.008, t: 0.005, seg: 8, rad: 4, nrm: V(0, 0, 1), detail: true });
}

/** Sznur koralików / zębów po torsie: łuk od barku do barku. */
export function necklace(
  s: Sculpt, g: THREE.Object3D, y0: number, rise: number, n: number, cols: Col[], size: number, e = 0.04,
): void {
  const half = 0.19;
  const at = (i: number): THREE.Vector3 => {
    const x = -half + (2 * half * i) / (n - 1);
    const y = y0 + rise * Math.pow(Math.abs(x / half), 2);
    return V(x, y, torsoZ(x, y, e));
  };
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) pts.push(at(i));
  s.tube(g, pts, C.leatherDk, { w: 0.008, seg: 20, rad: 4, nrm: V(0, 0, 1) });
  for (let i = 0; i < n; i++) {
    s.add(g, rbox(size, size * 1.2, size * 0.8, size * 0.3), cols[i % cols.length]!, {
      x: pts[i]!.x, y: pts[i]!.y, z: pts[i]!.z + 0.004, detail: i % 2 === 1,
    });
  }
}

// ── kończyny ────────────────────────────────────────────────────────────────

export interface LegOpts {
  sx: number;
  knee: [number, number];
  ankle: [number, number];
  yaw: number;
  /** Sandały usuta (podeszwa + rzemienie); brak = boso. */
  sandals?: boolean;
  /** Dodatkowe ozdoby w układzie goleni (kolano na y=0, kostka na y=L). */
  shinDeco?: (lo: THREE.Group, len: number) => void;
}

export function leg(s: Sculpt, k: Skin, o: LegOpts): void {
  const { sx } = o;
  const H = V(sx * 0.15, 0.73, 0);
  const K = V(sx * 0.165 + o.knee[0], 0.42, o.knee[1]);
  const A = V(sx * 0.175 + o.ankle[0], 0.13, o.ankle[1]);
  const F = V(0, 0, 1);
  const up = s.frame(s.root, H, K, F);
  const uL = H.distanceTo(K);
  s.add(up, rbox(0.235, uL + 0.14, 0.245, 0.095, { k: 2 }), k.skin, { y: uL / 2 - 0.01 });
  const lo = s.frame(s.root, K, A, F);
  const L = K.distanceTo(A);
  s.add(lo, rbox(0.212, L + 0.13, 0.22, 0.082, {
    k: 2, mm: [1, 3, 1],
    def: (v) => { const t = v.y / (L + 0.13) + 0.5; const f = 1 + 0.07 * Math.sin(Math.min(1, t * 1.6) * Math.PI) - 0.16 * Math.max(0, t - 0.55); v.x *= f; v.z *= f; },
  }), k.skin, { y: L / 2 });
  o.shinDeco?.(lo, L);
  const b = s.grp(s.root, A.x, 0, A.z, o.yaw);
  s.add(b, rbox(0.215, 0.12, 0.32, 0.054, { k: 2 }), k.skin, { y: o.sandals ? 0.082 : 0.062, z: 0.052 });
  for (let i = 0; i < 4; i++) {
    s.add(b, rbox(0.048, 0.056, 0.078, 0.023), k.skin, { x: -0.072 + i * 0.048, y: o.sandals ? 0.062 : 0.036, z: 0.216 });
  }
  s.add(b, rbox(0.19, 0.16, 0.19, 0.075), k.skin, { y: 0.14 });
  if (o.sandals) {
    s.add(b, rbox(0.246, 0.04, 0.39, 0.018), C.leatherDk, { y: 0.02, z: 0.072 });
    for (const [z, y] of [[0.17, 0.11], [0.05, 0.145]] as const) {
      s.add(b, rbox(0.232, 0.03, 0.044, 0.012), C.leather, { y, z });
    }
    for (const q of [-1, 1]) s.add(b, rbox(0.024, 0.13, 0.044, 0.009), C.leather, { x: q * 0.11, y: 0.08, z: 0.05 });
    s.add(b, rbox(0.21, 0.036, 0.21, 0.016), C.leather, { y: 0.19, z: -0.002 });
  }
}

export interface ArmOpts {
  /** Ozdoba na ramieniu (układ ramienia: bark y=0 → łokieć y=len). */
  upperDeco?: (u: THREE.Group, len: number) => void;
  /** Ozdoba na przedramieniu (łokieć y=0 → nadgarstek y=len). */
  foreDeco?: (f: THREE.Group, len: number) => void;
}

/** Ramię S→E i przedramię E→H. */
export function arm(
  s: Sculpt, k: Skin, S: THREE.Vector3, E: THREE.Vector3, H: THREE.Vector3, hint: THREE.Vector3, o: ArmOpts = {},
): void {
  const u = s.frame(s.root, S, E, hint);
  const uL = S.distanceTo(E);
  s.add(u, rbox(0.2, uL + 0.15, 0.21, 0.088, { k: 2 }), k.skin, { y: uL / 2 });
  o.upperDeco?.(u, uL);
  const f = s.frame(s.root, E, H, hint);
  const L = E.distanceTo(H);
  s.add(f, rbox(0.182, L + 0.09, 0.192, 0.072, {
    k: 2, mm: [1, 3, 1],
    def: (v) => { const t = v.y / (L + 0.09) + 0.5; const q = 1.04 - 0.14 * t; v.x *= q; v.z *= q; },
  }), k.skin, { y: L / 2 - 0.035 });
  o.foreDeco?.(f, L);
}

/** Opaska/bransoleta wokół kończyny na wysokości y układu kończyny. */
export function cuff(s: Sculpt, par: THREE.Object3D, y: number, h: number, d: number, col: Col): void {
  s.add(par, rbox(d, h, d * 1.05, Math.min(0.07, d * 0.34), { k: 2 }), col, { y });
}

/** Kita (amashoba / frędzle): pasma zwisające z pierścienia wokół osi y układu `par`. */
export function tassels(
  s: Sculpt, par: THREE.Object3D, y: number, radius: number, n: number, len: number, w: number,
  cols: Col[], dir = 1, flare = 0.35,
): void {
  for (let i = 0; i < n; i++) {
    const th = ((i + 0.5) / n) * Math.PI * 2;
    const o = V(Math.sin(th), 0, Math.cos(th));
    const l = len * (0.82 + 0.3 * s.rnd());
    const p0 = V(o.x * radius * 0.86, y, o.z * radius * 0.86);
    const p1 = V(o.x * (radius + len * flare * 0.7), y + dir * l * 0.45, o.z * (radius + len * flare * 0.7));
    const p2 = V(o.x * (radius + len * flare), y + dir * l, o.z * (radius + len * flare));
    s.tube(par, [p0, p1, p2], cols[i % cols.length]!,
      { w, t: w * 0.6, seg: 3, rad: 4, nrm: o, taper: (u) => 0.6 + 0.7 * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.1)) - 0.35 * u, detail: i % 2 === 1 });
  }
}

/** Pięść obejmująca trzonek: układ lokalny y = oś trzonka, z = kierunek przedramienia. */
export function fist(s: Sculpt, k: Skin, g: THREE.Object3D, thumb: number): void {
  for (let i = 0; i < 4; i++) {
    s.add(g, rbox(0.176, 0.05, 0.16 - (i === 3 ? 0.02 : 0), 0.023), k.skin, { y: 0.072 - i * 0.047, z: 0.012 });
  }
  s.add(g, rbox(0.158, 0.18, 0.132, 0.048), k.skin, { z: -0.028 });
  s.add(g, rbox(0.052, 0.122, 0.06, 0.025), k.skin, { x: thumb * 0.086, y: 0.03, z: 0.034, rz: 0.75 * thumb });
}

// ── elementy wspólne broni i stroju ─────────────────────────────────────────

/** Pióro: z punktu `a` do `c` przez `b`, płaskie, szerokość w; `nrm` = normalna płaszczyzny. */
export function feather(
  s: Sculpt, par: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, w: number,
  col: Col, nrm: THREE.Vector3, rib: Col | null = C.cream,
): void {
  s.tube(par, [a, b, c], col, {
    w, t: 0.012, seg: 8, rad: 5, nrm,
    taper: (u) => (u < 0.14 ? 0.2 : Math.pow(Math.max(0, Math.sin(Math.min(1, ((u - 0.08) / 0.92) * 0.9 + 0.08) * Math.PI)), 0.7)),
  });
  if (rib !== null) {
    const n = nrm.clone().normalize().multiplyScalar(0.011);
    s.tube(par, [a.clone().add(n), b.clone().add(n), c.clone().lerp(b, 0.2).add(n)], rib,
      { w: 0.006, seg: 5, rad: 3, nrm, detail: true });
  }
}

/** Owijka rzemieniem wokół drzewca (oś y układu `par`). */
export function wrap(s: Sculpt, par: THREE.Object3D, y0: number, y1: number, r: number, turns: number, col: Col): void {
  const n = Math.round(turns * 7);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / 7) * Math.PI * 2;
    pts.push(V(Math.sin(a) * r, y0 + ((y1 - y0) * i) / n, Math.cos(a) * r));
  }
  s.tube(par, pts, col, { w: 0.014, t: 0.009, seg: n, rad: 4, c: V(0, (y0 + y1) / 2, 0) });
}

// ── buildery ────────────────────────────────────────────────────────────────

const cache = new Map<string, Baked>();

export function unit(key: string, sculpt: () => Sculpt, ownerColor: number): THREE.Group {
  let b = cache.get(key);
  if (!b) { b = bake(sculpt); cache.set(key, b); }
  const g = buildToken(b, ownerColor);
  g.name = key;
  return g;
}

/** Zwolnienie wspólnych geometrii modeli G8. */
export function disposeBrazG8Geometries(): void {
  for (const b of cache.values()) { b.body.dispose(); b.team.dispose(); }
  cache.clear();
}

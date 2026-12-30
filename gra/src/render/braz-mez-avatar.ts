/**
 * braz-mez-avatar.ts — wspólne klocki „avatar Roblox” dla MEZOPOTAMSKICH jednostek epoki BRĄZU
 * (R-WEB-GRAFIKA-BRAZ-20261230-G6: Sumer, Akad, Asyria, Babilonia).
 *
 * Rzeźbiarz, prymitywy, wypiek i LOD pochodzą z `kamien-roblox-g1.ts` (bez zmian w tamtym pliku), dzięki czemu
 * figurki mają ten sam wzrost, styl i koszt rysowania co jednostki epoki kamienia. Metal (brąz, miedź, złoto)
 * to osobna rzeźba (`Rig.m`) wypiekana do trzeciego mesha z połyskliwym materiałem — żeton to maksymalnie
 * 3 meshe (ciało / kolor gracza / metal), geometrie wspólne dla wszystkich żetonów danego typu.
 *
 * Klocki ciała (pięść, ręka, noga, twarz, tors) zaadaptowane z `kamien-bazowe-opus5.ts` (tam nieeksportowane).
 * Układ: przód = +Z, góra = +Y, LEWA ręka = +X, stopy na y = 0; wymiary w jednostkach modelu (wzrost ok. 2.0).
 */
import * as THREE from 'three';
import {
  Sculpt, V, TEAM, TEAM_DK, rbox, ell, cyl, cone, prism, shell, superR,
  bake, buildToken, type Baked, type Col,
} from './kamien-roblox-g1';

// ── paleta (kolory sRGB; oświetlenie mapy jest mocne, więc nasycone) ──────
export const M = {
  hair: 0x1f130b, hairTip: 0x3d2513,
  leather: 0x7a4c26, leatherDk: 0x4e2f17, leatherLt: 0xa87c46, strap: 0x3a220e,
  linen: 0xe2cf9c, linenDk: 0xbaa26a, linenLt: 0xf0e2b8,
  fleece: 0xe0cda0, fleeceDk: 0xbf9f6c, fleeceTip: 0xf1e3bd,
  wood: 0x9b6030, woodDk: 0x653a1c, woodLt: 0xbd8647,
  bone: 0xeee0bd, sinew: 0xd9c89c,
  wicker: 0xc79a52, wickerDk: 0x96692f, horn: 0x6b5236,
  bronze: 0xd2913a, bronzeLt: 0xf2c066, bronzeDk: 0x94621f,
  copper: 0xc4683a, copperLt: 0xe08b55, copperDk: 0x8a4222,
  gold: 0xf2c23a, goldLt: 0xffdf78, goldDk: 0xb8861c,
  lapis: 0x2450a8, lapisDk: 0x173578, lapisLt: 0x4a78cc,
  brick: 0xa8462a, brickDk: 0x7c2f1b, cream: 0xeedfb6,
  eye: 0xfbf5ea, iris: 0x4e2610, pupil: 0x120804, lip: 0x3a140b,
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

/** Profil liścia / kosmyka: szeroki w 1/3, ostry na końcu. */
export const leaf = (u: number): number =>
  u < 0.35 ? 0.62 + 0.38 * Math.sin((u / 0.35) * Math.PI / 2) : Math.pow(Math.cos(((u - 0.35) / 0.65) * Math.PI / 2), 0.85);

/** Punkt na super-elipsie (półosie a, b) w kierunku kąta `th` (0 = +Z, π/2 = +X) na wysokości y. */
export function onRing(a: number, b: number, y: number, th: number, off = 0, n = 4.5): THREE.Vector3 {
  const r = superR(a, b, n, th) + off;
  return V(Math.sin(th) * r, y, Math.cos(th) * r);
}

/** Krótki ścieg (walec 3-kątny). */
export function stitch(s: Sculpt, par: THREE.Object3D, x: number, y: number, z: number, rz = 0, col: Col = M.sinew): void {
  const m = s.add(par, cyl(0.0075, 0.0075, 0.04, 3, true), col, { x, y, z, detail: true });
  m.rotation.z = rz;
}

/** Pięść obejmująca trzonek: układ lokalny y = oś trzonka, z = kierunek przedramienia. */
export function fist(s: Sculpt, g: THREE.Object3D, thumb: number, skin: Skin): void {
  for (let i = 0; i < 4; i++) {
    s.add(g, rbox(0.19, 0.054, 0.17 - (i === 3 ? 0.02 : 0), 0.025), skin.base, { y: 0.076 - i * 0.05, z: 0.012 });
  }
  s.add(g, rbox(0.17, 0.19, 0.14, 0.05), skin.base, { z: -0.028 });
  s.add(g, rbox(0.056, 0.13, 0.064, 0.027), skin.base, { x: thumb * 0.092, y: 0.034, z: 0.036, rz: 0.75 * thumb });
}

/** Obręcz (rzemień / sznur / obrączka) wokół kończyny na wysokości `y` układu `g`; półosie a×b. */
export function ring(s: Sculpt, g: THREE.Object3D, y: number, a: number, b: number, h: number, col: Col, detail = false): void {
  s.add(g, shell(() => [a, b], y - h / 2, y + h / 2, { t: 0.02, N: 24, R: 1, n: 3.6 }), col, { detail });
}

export interface ArmOpts {
  /** Krótki rękaw tuniki (kolor), z lamówką `trim`. */
  sleeve?: Col;
  trim?: Col;
  /** Karwasz. */
  bracer?: Col;
  /** Metalowa obręcz na przedramieniu (rysowana w rzeźbie metalu). */
  cuff?: { m: Sculpt; col: number };
}

/** Ramię S→E i przedramię E→H (zaokrąglone bryły). Zwraca układ przedramienia (+y ku dłoni). */
export function arm(
  r: Rig, S: THREE.Vector3, E: THREE.Vector3, H: THREE.Vector3, hint: THREE.Vector3, skin: Skin, o: ArmOpts = {},
): THREE.Group {
  const s = r.s;
  const u = s.frame(s.root, S, E, hint);
  const uL = S.distanceTo(E);
  s.add(u, rbox(0.205, uL + 0.17, 0.215, 0.09, { k: 2 }), skin.base, { y: uL / 2 });
  if (o.sleeve !== undefined) {
    const end = uL * 0.62;
    s.add(u, rbox(0.235, 0.17, 0.245, 0.092, { k: 2 }), o.sleeve, { y: 0.015 });
    s.add(u, shell((v) => [0.118 + 0.008 * (1 - v), 0.123 + 0.008 * (1 - v)], 0.04, end, { t: 0.03, N: 24, R: 1, n: 3.2 }), o.sleeve);
    if (o.trim !== undefined) s.add(u, shell(() => [0.127, 0.132], end - 0.04, end + 0.008, { t: 0.024, N: 24, R: 1, n: 3.2 }), o.trim);
  }
  const f = s.frame(s.root, E, H, hint);
  const L = E.distanceTo(H);
  s.add(f, rbox(0.19, L + 0.1, 0.2, 0.075), skin.base, { y: L / 2 - 0.035 });
  if (o.bracer !== undefined) {
    const y = L - 0.17;
    s.add(f, rbox(0.222, 0.19, 0.232, 0.06), o.bracer, { y });
    for (const yy of [y - 0.085, y + 0.085]) ring(s, f, yy, 0.115, 0.12, 0.028, M.leatherLt);
    for (let i = 0; i < 3; i++) for (const q of [-1, 1]) stitch(s, f, 0, y - 0.05 + i * 0.05, q * 0.119, i % 2 ? 1 : -1);
  }
  if (o.cuff) {
    const mf = metalAt(r, f);
    for (const yy of [L - 0.13, L - 0.2]) ring(o.cuff.m, mf, yy, 0.11, 0.115, 0.038, o.cuff.col);
  }
  return f;
}

export interface LegOpts {
  sx: number;
  knee: [number, number];
  ankle: [number, number];
  yaw: number;
  /** sandals — sandały z rzemieniami po łydce; bare — bosa stopa; boots — wysokie sznurowane buty. */
  foot: 'sandals' | 'bare' | 'boots';
}

/** Noga z biodra (±0.15, 0.72): udo, goleń, stopa. */
export function leg(r: Rig, o: LegOpts, skin: Skin): void {
  const s = r.s;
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
  if (o.foot === 'boots') {
    s.add(lo, rbox(0.248, L * 0.8, 0.256, 0.078), M.leatherDk, { y: L * 0.64 });
    ring(s, lo, L * 0.24, 0.135, 0.14, 0.055, M.leather);
    for (let i = 0; i < 4; i++) {
      const y = L * 0.34 + i * 0.055;
      for (const q of [-1, 1]) {
        s.tube(lo, [V(-q * 0.055, y - 0.025, 0.13), V(q * 0.055, y + 0.025, 0.132)], M.sinew,
          { w: 0.009, seg: 1, rad: 4, nrm: V(0, 0, 1), detail: q < 0 });
      }
    }
    s.add(b, rbox(0.27, 0.052, 0.41, 0.022), M.strap, { y: 0.026, z: 0.06 });
    s.add(b, rbox(0.256, 0.16, 0.36, 0.07, { k: 2 }), M.leatherDk, { y: 0.115, z: 0.045 });
    s.add(b, rbox(0.21, 0.07, 0.1, 0.03), M.leather, { y: 0.08, z: 0.205 });
    return;
  }
  if (o.foot === 'sandals') {
    for (const y of [L - 0.03, L - 0.15]) ring(s, lo, y, 0.119, 0.123, 0.03, M.leatherDk);
    for (const q of [-1, 1]) for (const rr of [-1, 1]) {
      s.tube(lo, [V(-rr * 0.085, L - 0.15, q * 0.12), V(0, L - 0.09, q * 0.124), V(rr * 0.085, L - 0.03, q * 0.12)], M.leather,
        { w: 0.015, t: 0.008, seg: 3, rad: 4, nrm: V(0, 0, q), detail: q < 0 });
    }
    s.add(b, rbox(0.27, 0.05, 0.4, 0.022), M.leatherDk, { y: 0.026, z: 0.062 });
    s.add(b, rbox(0.23, 0.11, 0.32, 0.052, { k: 2 }), skin.base, { y: 0.1, z: 0.05 });
    for (let i = 0; i < 4; i++) s.add(b, rbox(0.05, 0.058, 0.075, 0.024), skin.base, { x: -0.075 + i * 0.05, y: 0.078, z: 0.222 });
    s.add(b, rbox(0.248, 0.135, 0.06, 0.024), M.leather, { y: 0.105, z: 0.13 });
    s.add(b, rbox(0.052, 0.05, 0.14, 0.02), M.leather, { y: 0.155, z: 0.08 });
    s.add(b, rbox(0.248, 0.16, 0.075, 0.03), M.leather, { y: 0.11, z: -0.11 });
    s.add(b, rbox(0.252, 0.045, 0.27, 0.02), M.leather, { y: 0.19, z: -0.005 });
    return;
  }
  s.add(b, rbox(0.24, 0.12, 0.34, 0.056, { k: 2 }), skin.base, { y: 0.06, z: 0.055 });
  for (let i = 0; i < 4; i++) s.add(b, rbox(0.052, 0.062, 0.08, 0.025), skin.base, { x: -0.078 + i * 0.052, y: 0.035, z: 0.232 });
  ring(s, lo, L - 0.05, 0.118, 0.122, 0.03, M.leatherDk);
}

const HW = 0.57, HH = 0.53, HD = 0.52, HR = 0.165;

/** Współrzędna z przedniej powierzchni głowy w punkcie (x, y). */
export function faceZ(x: number, y: number): number {
  const dx = Math.max(0, Math.abs(x) - (HW / 2 - HR));
  const dy = Math.max(0, Math.abs(y) - (HH / 2 - HR));
  return HD / 2 - HR + Math.sqrt(Math.max(0, HR * HR - dx * dx - dy * dy));
}
const FP = (x: number, y: number, off = 0.006): THREE.Vector3 => V(x, y, faceZ(x, y) + off);

export interface HeadOpts {
  yaw: number;
  /** 'firm' — zacięte usta, 'calm' — lekki uśmiech. */
  mouth: 'calm' | 'firm';
  /** Liczba rzędów loków długiej „mezopotamskiej” brody (0 = ogolony). */
  beard?: 0 | 2 | 3;
  angry?: boolean;
}

/** Głowa z twarzą (oczy z błyskiem, brwi, nos, usta) i opcjonalną kwadratową brodą w rzędach loków. */
export function head(s: Sculpt, o: HeadOpts, skin: Skin): THREE.Group {
  const g = s.grp(s.root, 0, 1.6, 0.01, o.yaw);
  s.add(g, rbox(HW, HH, HD, HR, { k: 3 }), skin.base);
  for (const q of [-1, 1]) {
    const x = q * 0.11;
    s.add(g, ell(0.056, 0.066, 0.016, 12, 8), M.eye, { x, y: 0.004, z: 0.255 });
    s.add(g, ell(0.037, 0.048, 0.012, 10, 7), M.iris, { x: x - q * 0.008, y: -0.004, z: 0.267 });
    s.add(g, ell(0.022, 0.03, 0.008, 8, 6), M.pupil, { x: x - q * 0.009, y: -0.002, z: 0.277 });
    s.add(g, ell(0.0135, 0.0165, 0.005, 6, 4), M.eye, { x: x - q * 0.008 + 0.015, y: 0.022, z: 0.284 });
    // czarna kreska (kohl) nad okiem
    s.tube(g, [V(x - q * 0.062, 0.018, 0.268), V(x, 0.072, 0.273), V(x + q * 0.072, 0.02, 0.258)], M.hair,
      { w: 0.011, t: 0.01, seg: 6, rad: 4, nrm: V(0, 0, 1) });
    const inY = o.angry ? 0.084 : 0.106;
    s.tube(g, [FP(q * 0.03, inY, 0.02), FP(q * 0.105, 0.118, 0.022), FP(q * 0.195, 0.106, 0.016)], M.hair,
      { w: 0.024, t: 0.016, seg: 6, rad: 5, nrm: V(0, 0, 1), taper: (u) => 1.1 - 0.6 * u * u });
  }
  s.add(g, rbox(0.078, 0.078, 0.06, 0.027, { k: 2 }), skin.dk, { y: -0.052, z: 0.262 });
  const y = o.mouth === 'firm' ? -0.14 : -0.156;
  s.tube(g, [FP(-0.062, -0.138, 0.005), FP(0, y, 0.007), FP(0.064, -0.134, 0.005)], M.lip,
    { w: 0.013, t: 0.008, seg: 6, rad: 4, nrm: V(0, 0, 1) });
  if (o.beard) curledBeard(s, g, o.beard);
  return g;
}

/** Kwadratowa broda w poziomych rzędach loków (Akad, Asyria, Babilon) z wąsem; bokobrody daje `napeHair`. */
export function curledBeard(s: Sculpt, g: THREE.Object3D, rows: 2 | 3): void {
  const len = rows === 3 ? 0.3 : 0.2;
  const top = -0.17;
  // zwarta bryła pod lokami (żeby skóra nie prześwitywała)
  s.add(g, rbox(0.4, len, 0.15, 0.055, { k: 2, def: (v) => { if (v.y < 0) v.x *= 1 + v.y * 0.35; } }), M.hair, { y: top - len / 2, z: 0.21 });
  for (const q of [-1, 1]) {
    // kąt żuchwy: łączy brodę z bokobrodem
    s.add(g, rbox(0.14, 0.11, 0.11, 0.045), M.hair, { x: q * 0.19, y: -0.19, z: 0.19 });
    // wąs
    s.tube(g, [V(q * 0.008, -0.1, 0.276), V(q * 0.075, -0.1, 0.29), V(q * 0.135, -0.128, 0.272), V(q * 0.175, -0.175, 0.248)], M.hair,
      { w: 0.028, t: 0.022, seg: 7, rad: 5, nrm: V(0, 0, 1), taper: leaf });
  }
  const rh = (len - 0.03) / rows;
  for (let i = 0; i < rows; i++) {
    const yy = top - 0.035 - i * rh;
    const w = 0.4 * (1 - 0.1 * (i / rows));
    const n = 6 - (i === rows - 1 ? 1 : 0);
    for (let j = 0; j < n; j++) {
      const x = ((j + 0.5) / n - 0.5) * w;
      s.add(g, ell(w / n * 0.62, rh * 0.52, 0.04, 7, 5), (i + j) % 3 === 0 ? M.hairTip : M.hair,
        { x, y: yy - rh * 0.22, z: 0.285 - Math.abs(x) * 0.12, detail: true });
    }
    s.add(g, new THREE.BoxGeometry(w + 0.015, 0.018, 0.05), M.strap, { y: yy - rh * 0.72, z: 0.265, detail: true });
  }
}

/** Liczba kolumn powłoki włosów: od linii włosów przy +X przez bok i kark do linii włosów przy −X. */
const HAIR_N = 22;
/** Odstęp włosów od skóry. */
const HAIR_T = 0.022;

/**
 * Punkt powłoki włosów (układ głowy) w kolumnie `q` (0..HAIR_N, może być ułamkiem) na wysokości `y`.
 * Powłoka to ten sam zaokrąglony box co głowa, odsunięty o `off` — jest więc wszędzie równoległa do skóry
 * i nie przecina jej. Z przodu kończy się linią włosów przed skronią, która u dołu schodzi ku brodzie.
 */
function hairPoint(q: number, y: number, off: number): THREE.Vector3 {
  const bx = HW / 2 - HR, by = HH / 2 - HR, bz = HD / 2 - HR;
  const side = q <= HAIR_N / 2 ? 1 : -1;
  const u = side > 0 ? q : HAIR_N - q; // 0 = linia włosów, 11 = środek karku
  const R = HR + off;
  const rr = Math.sqrt(Math.max(0, R * R - Math.max(0, Math.abs(y) - by) ** 2));
  const front = 0.13 + 0.035 * Math.min(1, Math.max(0, (-0.05 - y) / 0.15));
  let x = bx + rr, z = bz;
  if (u <= 3) { // przedni narożnik (skroń, bokobród)
    const a = Math.asin(Math.min(1, (front - bz) / rr)) * (1 - u / 3);
    x = bx + rr * Math.cos(a); z = bz + rr * Math.sin(a);
  } else if (u <= 5) { // płaski bok
    z = bz * (1 - (u - 3));
  } else if (u <= 9) { // tylny narożnik
    const a = ((u - 5) / 4) * (Math.PI / 2);
    x = bx + rr * Math.cos(a); z = -bz - rr * Math.sin(a);
  } else { // potylica
    x = bx * (1 - (u - 9) / 2); z = -bz - rr;
  }
  return V(side * x, y, z);
}

/** Ciągłe włosy: skronie, bokobrody, boki i kark jako jedna powłoka z domkniętym brzegiem. */
function hairShell(): THREE.BufferGeometry {
  const top = 0.17; // chowa się pod rondem hełmu / czapki
  const rows = [0, 0.08, 0.17, 0.28, 0.5, 0.72, 0.86, 1];
  const R = rows.length - 1, stride = HAIR_N + 1;
  const bottom = (j: number): number => -0.21 - 0.04 * Math.min(1, Math.max(0, (Math.min(j, HAIR_N - j) - 5) / 4));
  const at = (i: number, j: number, off: number): THREE.Vector3 => hairPoint(j, bottom(j) + (top - bottom(j)) * rows[i]!, off);
  const pos: number[] = [], idx: number[] = [];
  const push = (p: THREE.Vector3): number => { pos.push(p.x, p.y, p.z); return pos.length / 3 - 1; };
  for (let i = 0; i <= R; i++) for (let j = 0; j <= HAIR_N; j++) push(at(i, j, HAIR_T));
  for (let i = 0; i < R; i++) for (let j = 0; j < HAIR_N; j++) {
    const p = i * stride + j;
    idx.push(p, p + 1, p + stride, p + 1, p + stride + 1, p + stride);
  }
  // brzeg: pas od powłoki do wnętrza głowy (bez prześwitu pod krawędzią)
  const edge = (list: [number, number][]): void => {
    for (let k = 0; k + 1 < list.length; k++) {
      const [i0, j0] = list[k]!, [i1, j1] = list[k + 1]!;
      const o0 = push(at(i0, j0, HAIR_T)), o1 = push(at(i1, j1, HAIR_T));
      const n0 = push(at(i0, j0, -0.006)), n1 = push(at(i1, j1, -0.006));
      idx.push(o0, n0, o1, o1, n0, n1);
    }
  };
  const cols = Array.from({ length: HAIR_N + 1 }, (_, j) => j);
  const lines = Array.from({ length: R + 1 }, (_, i) => i);
  edge(cols.map((j): [number, number] => [0, j]));                  // dół
  edge(cols.map((j): [number, number] => [R, HAIR_N - j]));         // góra
  edge(lines.map((i): [number, number] => [R - i, 0]));             // linia włosów +X
  edge(lines.map((i): [number, number] => [i, HAIR_N]));            // linia włosów −X
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Włosy od skroni przez bokobrody do karku + węzeł albo kaskada loków na karku. */
export function napeHair(s: Sculpt, g: THREE.Object3D, curls: boolean): void {
  s.add(g, hairShell(), M.hair);
  // kosmyki przylegające do powłoki, żeby bok nie był jednolitą plamą
  for (const [y0, y1] of [[0.1, -0.02], [0.02, -0.11], [-0.07, -0.18]] as [number, number][]) {
    for (const m of [false, true]) {
      const pts = [1.5, 3, 4, 5, 6, 7, 8, 9].map((u) => hairPoint(m ? HAIR_N - u : u, y0 + (y1 - y0) * ((u - 1.5) / 7.5), HAIR_T + 0.002));
      s.tube(g, pts, M.hairTip, { w: 0.011, t: 0.006, seg: 14, rad: 4, c: V(0, y0, 0), detail: true, taper: (u) => 0.4 + 0.6 * Math.sin(Math.PI * u) });
    }
  }
  if (curls) {
    s.add(g, rbox(0.54, 0.22, 0.2, 0.09, { k: 2 }), M.hair, { y: -0.17, z: -0.18 });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
      s.add(g, ell(0.055, 0.052, 0.045, 7, 5), (i + j) % 3 === 0 ? M.hairTip : M.hair,
        { x: -0.225 + i * 0.09, y: -0.14 - j * 0.085, z: -0.285 + Math.abs(i - 2.5) * 0.014, detail: true });
    }
  } else {
    // płaski węzeł wtopiony we włosy (wystaje ok. 0.07 za potylicę)
    s.add(g, ell(0.18, 0.12, 0.085, 14, 9), M.hair, { y: -0.13, z: -0.265 });
    // pasma opięte na węźle (punkty leżą na jego elipsoidzie, więc nic nie odstaje)
    for (const dy of [0.04, 0, -0.04]) {
      const pts = [-0.14, -0.075, 0, 0.075, 0.14].map((x) => V(x, -0.13 + dy, -0.265 - 0.085 * Math.sqrt(Math.max(0, 1 - (x / 0.18) ** 2 - (dy / 0.12) ** 2))));
      s.tube(g, pts, M.hairTip, { w: 0.011, t: 0.008, seg: 8, rad: 4, c: V(0, -0.13 + dy, -0.265) });
    }
  }
}

/** Tors: bryła zwężona w talii + szyja. Zwraca półosie A(y), Bz(y) do ubrań. */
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
      { w: 0.05, t: 0.012, seg: 6, rad: 5, nrm: V(0, 0, 1), taper: (u) => 0.75 + 0.35 * u });
    s.add(g, rbox(0.07, 0.022, 0.028, 0.01), M.linenLt, { x: knotX + q * 0.065, y: y - len + 0.028, z: z + 0.062, detail: true });
  }
}

/** Skórzany pas z obszyciem. */
export function belt(s: Sculpt, g: THREE.Object3D, a: number, b: number, col: Col = M.leatherDk, y = 0.815, h = 0.114): void {
  s.add(g, shell((v) => [a, b, 0.006 * Math.sin(v * Math.PI)], y - h / 2, y + h / 2, { t: 0.03, N: 32, R: 1 }), col);
  for (const yy of [y - h / 2 + 0.014, y + h / 2 - 0.014]) {
    s.add(g, shell(() => [a + 0.006, b + 0.006], yy - 0.006, yy + 0.006, { t: 0.01, N: 24, R: 1 }), M.leatherLt, { detail: true });
  }
}

/** Frędzle: rząd cienkich pasemek zwisających z obwodu (a×b) od wysokości `y`; kąty od `from` do `to`. */
export function fringe(
  s: Sculpt, g: THREE.Object3D, a: number, b: number, y: number, len: number, col: Col, n: number,
  from = 0, to = Math.PI * 2, knot?: Col, detail = false,
): void {
  for (let i = 0; i < n; i++) {
    const th = from + ((to - from) * (i + 0.5)) / n;
    const out = V(Math.sin(th), 0, Math.cos(th));
    const p0 = onRing(a, b, y, th);
    const p1 = onRing(a, b, y - len * (0.9 + 0.2 * s.rnd()), th, 0.012);
    s.tube(g, [p0, p1], col, { w: 0.017, t: 0.01, seg: 1, rad: 4, nrm: out, taper: (u) => 1 - 0.55 * u, detail });
    if (knot !== undefined) s.add(g, ell(0.016, 0.016, 0.016, 6, 4), knot, { x: p0.x * 1.03, y, z: p0.z * 1.03, detail: true });
  }
}

/** Kaunakes: podkład + `rows` rzędów zachodzących kosmyków runa od `top` w dół. */
export function kaunakes(
  s: Sculpt, g: THREE.Object3D, top: number, rows: number, rowH: number, a0: number, b0: number,
): number {
  const bottom = top - rows * rowH;
  s.add(g, shell((v) => [a0 + 0.04 * (1 - v), b0 + 0.04 * (1 - v)], bottom + 0.02, top, { t: 0.03, N: 36, R: 2 }), M.fleeceDk);
  for (let r = 0; r < rows; r++) {
    const y = top - r * rowH;
    const grow = 0.04 * ((r + 1) / rows);
    const n = 17 + r;
    for (let i = 0; i < n; i++) {
      const th = ((i + (r % 2) * 0.5) / n) * Math.PI * 2;
      const out = V(Math.sin(th), 0, Math.cos(th));
      const p0 = onRing(a0 + grow - 0.01, b0 + grow - 0.01, y - 0.005, th);
      const p1 = onRing(a0 + grow + 0.02, b0 + grow + 0.02, y - rowH * 0.6, th);
      const p2 = onRing(a0 + grow + 0.012, b0 + grow + 0.012, y - rowH * 1.3, th);
      s.tube(g, [p0, p1, p2], i % 4 === 0 ? M.fleeceTip : M.fleece,
        { w: 0.05, t: 0.022, seg: 4, rad: 5, nrm: out, taper: leaf });
    }
  }
  return bottom;
}

/** Płaszczyzna tkaniny o grubości t: kąty `from..to` (0 = +Z) wokół pionu, wysokość `bot..top`. */
export function drape(
  size: (v: number, th: number) => [number, number], bot: number | ((th: number) => number), top: number | ((th: number) => number),
  from: number, to: number, t = 0.026, N = 26, R = 8, wave = 0,
): THREE.BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  const stride = N + 1;
  for (const inner of [0, 1]) {
    for (let i = 0; i <= R; i++) {
      for (let j = 0; j <= N; j++) {
        const v = i / R, th = from + ((to - from) * j) / N;
        const [a, b] = size(v, th);
        const y0 = typeof bot === 'function' ? bot(th) : bot;
        const y1 = typeof top === 'function' ? top(th) : top;
        const rr = superR(a, b, 4, th) - inner * t + wave * Math.sin(th * 9) * (1 - v);
        pos.push(Math.sin(th) * rr, y0 + (y1 - y0) * v, Math.cos(th) * rr);
      }
    }
  }
  const base = stride * (R + 1);
  const quad = (p: number, q: number, u: number, w: number): void => { idx.push(p, q, u, q, w, u); };
  for (let i = 0; i < R; i++) for (let j = 0; j < N; j++) {
    const p = i * stride + j;
    quad(p, p + 1, p + stride, p + stride + 1);
    quad(base + p + 1, base + p, base + p + stride + 1, base + p + stride);
  }
  for (let j = 0; j < N; j++) {
    quad(base + j, base + j + 1, j, j + 1);
    const p = R * stride + j;
    quad(p, p + 1, base + p, base + p + 1);
  }
  for (let i = 0; i < R; i++) {
    const p = i * stride;
    quad(base + p, p, base + p + stride, p + stride);
    quad(p + N, base + p + N, p + N + stride, base + p + N + stride);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Bryła obrotowa z profilu [promień, wysokość] (od dołu do góry): hełmy. */
export function lathe(profile: [number, number][], seg = 20): THREE.BufferGeometry {
  return new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), seg);
}

/** Włócznia w układzie dłoni `g` (+y = oś drzewca): drzewce, grot liściasty z żebrem, tuleja, stopka. */
export function spear(
  r: Rig, g: THREE.Object3D, fwd: number, back: number, head_: number, metal: number, metalLt: number, bands: number,
): void {
  const s = r.s, m = r.m;
  const mg = metalAt(r, g);
  s.add(g, cyl(0.032, 0.035, fwd + back, 9), M.wood, { y: (fwd - back) / 2 });
  // grot: liść + żebro + tuleja
  m.add(mg, prism([[-0.018, 0], [-head_ * 0.3, head_ * 0.34], [0, head_], [head_ * 0.3, head_ * 0.34], [0.018, 0]], 0.022), metal, { y: fwd + 0.07, z: -0.011 });
  m.add(mg, cyl(0.004, 0.017, head_ * 0.82, 6), metalLt, { y: fwd + 0.07 + head_ * 0.41 });
  m.add(mg, cyl(0.034, 0.048, 0.15, 10), metal, { y: fwd + 0.04 });
  for (let i = 0; i < bands; i++) m.add(mg, cyl(0.046, 0.046, 0.035, 10), metalLt, { y: fwd - 0.12 - i * 0.1 });
  m.add(mg, cone(0.042, 0.16, 8), metal, { y: -back - 0.07, rx: Math.PI });
  // rzemienny oplot pod dłonią
  for (let i = 0; i < 5; i++) s.add(g, cyl(0.04, 0.04, 0.03, 9, true), i % 2 ? M.leatherDk : M.strap, { y: -0.14 - i * 0.034, detail: true });
}

/** Strzała: drzewce od `tail` do `tip`, brązowy grot i trzy lotki (jedna w bieli, dwie w kolorze gracza). */
export function arrow(r: Rig, tail: THREE.Vector3, tip: THREE.Vector3, side: THREE.Vector3): void {
  const s = r.s;
  const dir = tip.clone().sub(tail).normalize();
  s.tube(s.root, [tail.clone().addScaledVector(dir, -0.02), tip], M.woodLt, { w: 0.016, seg: 1, rad: 6, nrm: side });
  const ar = s.frame(s.root, tip, tip.clone().add(dir), side);
  const mg = metalAt(r, ar);
  r.m.add(mg, cone(0.05, 0.16, 4), M.bronzeLt, { y: 0.075, s: [1, 1, 0.4] });
  r.m.add(mg, cyl(0.022, 0.022, 0.05, 6, true), M.bronze, { y: -0.01 });
  const af = s.frame(s.root, tail, tail.clone().add(dir), side);
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI * 2) / 3 + 0.4;
    const n = V(Math.cos(a), 0, Math.sin(a));
    s.tube(af, [V(n.x * 0.018, 0.04, n.z * 0.018), V(n.x * 0.047, 0.1, n.z * 0.047), V(n.x * 0.018, 0.2, n.z * 0.018)], k ? TEAM : M.linenLt,
      { w: 0.004, t: 0.026, seg: 4, rad: 4, nrm: n });
  }
}

/** Kołczan z opaskami i strzałami w układzie `q` (+y = ku otworowi). */
export function quiver(s: Sculpt, q: THREE.Object3D, body: Col, band: Col, fletch: Col, arrows: number): void {
  s.add(q, cyl(0.11, 0.09, 0.56, 14), body);
  for (const y of [-0.28, -0.05, 0.27]) s.add(q, cyl(0.118, 0.112, 0.05, 14, true), band, { y });
  s.add(q, ell(0.092, 0.05, 0.092, 10, 4, Math.PI / 2), M.leatherDk, { y: -0.28, rx: Math.PI });
  for (let i = 0; i < 8; i++) stitch(s, q, 0, -0.2 + i * 0.06, -0.107, i % 2 ? 0.7 : -0.7);
  for (let i = 0; i < arrows; i++) {
    const a = (i / arrows) * Math.PI * 2, rr = i % 2 ? 0.055 : 0.035;
    const x = Math.cos(a) * rr, z = Math.sin(a) * rr, h = 0.14 + 0.09 * s.rnd();
    s.tube(q, [V(x * 0.7, 0.22, z * 0.7), V(x, 0.28 + h, z)], M.wood, { w: 0.012, seg: 1, rad: 5, nrm: V(0, 0, 1) });
    for (let k = 0; k < 3; k++) {
      const b = (k * Math.PI * 2) / 3 + a;
      const n = V(Math.cos(b), 0, Math.sin(b));
      s.tube(q, [V(x + n.x * 0.018, 0.28 + h - 0.13, z + n.z * 0.018), V(x + n.x * 0.032, 0.28 + h - 0.06, z + n.z * 0.032), V(x + n.x * 0.014, 0.28 + h - 0.005, z + n.z * 0.014)], k ? fletch : M.linenLt,
        { w: 0.004, t: 0.022, seg: 3, rad: 4, nrm: n });
    }
  }
}

// ── żeton ───────────────────────────────────────────────────────────────────

interface MezBaked { main: Baked; metal: Baked }

const cache = new Map<string, MezBaked>();

/** Żeton: ciało + kolor gracza (materiały jak w epoce kamienia) + połyskliwy metal; wypiek raz na typ. */
export function mezToken(key: string, sculpt: () => Rig, ownerColor: number): THREE.Group {
  let b = cache.get(key);
  if (!b) {
    const main = bake(() => sculpt().s);
    const metal = bake(() => sculpt().m);
    metal.team.dispose();
    b = { main, metal };
    cache.set(key, b);
  }
  const group = buildToken(b.main, ownerColor);
  group.name = key;
  const tmp = buildToken(b.metal, ownerColor);
  const mesh = tmp.children[0] as THREE.Mesh;
  for (const mt of tmp.userData['mats'] as THREE.Material[]) mt.dispose();
  const mMetal = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.34, metalness: 0.42 });
  mesh.material = mMetal;
  group.add(mesh);
  (group.userData['mats'] as THREE.Material[]).push(mMetal);
  return group;
}

/** Zwolnienie wspólnych geometrii modułu. */
export function disposeBrazMezGeometries(): void {
  for (const b of cache.values()) { b.main.body.dispose(); b.main.team.dispose(); b.metal.body.dispose(); }
  cache.clear();
}

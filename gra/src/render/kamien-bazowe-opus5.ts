/**
 * kamien-bazowe-opus5.ts — 4 jednostki BAZOWE epoki KAMIENIA (grafika żywa w grze)
 * ---------------------------------------------------------------------------
 *   buildWojownikOpus5(c)    „Wojownik”    (buildNamedUnit po nazwie, units.ts)
 *   buildOszczepnikOpus5(c)  „Oszczepnik”  (kategoria 'oszczepnik')
 *   buildLucznikOpus5(c)     „Łucznik”     (kategoria 'lucznik')
 *   buildZwiadowcaOpus5(c)   „Zwiadowca”   (kategoria 'zwiadowca')
 *
 * Sygnatura `(ownerColor) => THREE.Group`, stopy na y = 0, przód = +Z, LEWA ręka = +X.
 * Styl: nowoczesny avatar Roblox (R-WEB-GRAFIKA-KAMIEN-20261230, wzorce/) — duża
 * zaokrąglona głowa z namalowaną twarzą, kosmyki, warstwowe ubrania, pięści obejmujące
 * broń. Geometrie i LOD: `kamien-roblox-g1.ts` (2 meshe na żeton, wspólne geometrie,
 * `userData['perTokenGeos']` puste, zwalnianie przez `disposeKamienBazoweOpus5Geometries()`).
 *
 * ZGODNOŚĆ HISTORYCZNA (neolit/chalkolit): ZERO METALU — kamień, kość, poroże, drewno,
 * skóra, futro, łyko, trawa. Wojownik: dwustronny kamienny młot bojowy (decyzja
 * właściciela 2026-12-30) i okrągła tarcza z desek z kamiennym guzem. Oszczepnik:
 * miotacz oszczepów (atlatl). Łucznik: długi łuk prosty typu Holmegaard, kamienny
 * naramiennik łuczniczy, kołczan. Zwiadowca: wyposażenie „Ötziego” — czapa
 * niedźwiedzia, płaszcz z trawy, nosidło z leszczyny; bez broni ofensywnej.
 */

import * as THREE from 'three';
import {
  Sculpt, V, TEAM, TEAM_DK, rbox, ell, cyl, cone, prism, shell, superR,
  bake, buildToken, type Baked, type Col,
} from './kamien-roblox-g1';

// ── paleta (kolory sRGB; oświetlenie mapy roblox jest mocne, więc nasycone) ──
const C = {
  skin: 0xd8955f, skinDk: 0xb8743f, hair: 0x4a2812, hairTip: 0x7d4a22,
  hide: 0x94592c, hideDk: 0x57331a, hideLt: 0xb4824a, strap: 0x3f2510,
  fur: 0x6d533c, furLt: 0x94775a, furTip: 0xd2b98f, bone: 0xeee0bd,
  wood: 0x9b6030, woodDk: 0x653a1c, woodLt: 0xbd8647,
  stone: 0x858e98, stoneDk: 0x5b636d, linen: 0xc7a873, boot: 0x653a1d,
  eye: 0xfbf5ea, iris: 0x6a3414, pupil: 0x130904, lip: 0x3a140b, tooth: 0xfff7ea,
  ochre: 0xb5431c, grass: 0xbc9c4c, grassDk: 0x8d742f, sinew: 0xd9c89c,
} as const;

// ── wspólne części avatara ──────────────────────────────────────────────────

const leaf = (u: number): number =>
  u < 0.35 ? 0.62 + 0.38 * Math.sin((u / 0.35) * Math.PI / 2) : Math.pow(Math.cos(((u - 0.35) / 0.65) * Math.PI / 2), 0.85);

/** Kępka futra: zwężająca się rurka od `p` w kierunku `dir`, wybrzuszona ku `out`. */
function tuft(
  s: Sculpt, par: THREE.Object3D, p: THREE.Vector3, dir: THREE.Vector3, out: THREE.Vector3,
  len: number, w: number, col: Col, detail = false,
): void {
  const d = dir.clone().normalize();
  const e = p.clone().addScaledVector(d, len);
  const mid = p.clone().addScaledVector(d, len * 0.5).addScaledVector(out, len * 0.2);
  s.tube(par, [p, mid, e], col, { w, t: w * 0.6, seg: 2, rad: 4, taper: leaf, nrm: out, detail });
}

/** Kosmyk włosów. */
function lock(
  s: Sculpt, par: THREE.Object3D, pts: THREE.Vector3[], w: number, t: number,
  col: Col, ctr: THREE.Vector3, taper: (u: number) => number = leaf,
): void {
  s.tube(par, pts, col, { w, t, seg: 7, rad: 5, taper, c: ctr });
}

/** Krótki ścieg (walec 3-kątny). */
function stitch(
  s: Sculpt, par: THREE.Object3D, x: number, y: number, z: number, rz = 0, ry = 0, col: Col = C.bone,
): void {
  const m = s.add(par, cyl(0.0075, 0.0075, 0.04, 3, true), col, { x, y, z, detail: true });
  m.rotation.set(0, ry, rz, 'YXZ');
}

/** Pięść obejmująca trzonek: układ lokalny y = oś trzonka, z = kierunek przedramienia. */
function fist(s: Sculpt, g: THREE.Object3D, thumb: number): void {
  for (let i = 0; i < 4; i++) {
    s.add(g, rbox(0.19, 0.054, 0.17 - (i === 3 ? 0.02 : 0), 0.025), C.skin, { y: 0.076 - i * 0.05, z: 0.012 });
  }
  s.add(g, rbox(0.17, 0.19, 0.14, 0.05), C.skin, { z: -0.028 });
  s.add(g, rbox(0.056, 0.13, 0.064, 0.027), C.skin, { x: thumb * 0.092, y: 0.034, z: 0.036, rz: 0.75 * thumb });
}

interface ArmOpts {
  upper?: Col;
  /** Karwasz (skórzany ochraniacz przedramienia). */
  bracer?: Col;
  /** Opaska na ramieniu. */
  band?: Col;
}

/** Ramię S→E i przedramię E→H (zaokrąglone bryły). Zwraca układ przedramienia (+y ku dłoni). */
function arm(
  s: Sculpt, S: THREE.Vector3, E: THREE.Vector3, H: THREE.Vector3, hint: THREE.Vector3, o: ArmOpts = {},
): THREE.Group {
  const u = s.frame(s.root, S, E, hint);
  const uL = S.distanceTo(E);
  if (o.upper === undefined) s.add(u, rbox(0.21, uL + 0.17, 0.22, 0.09, { k: 2 }), C.skin, { y: uL / 2 });
  else {
    // rękaw kończy się NAD zgięciem łokcia mankietem-pierścieniem; łokieć jest goły, więc
    // materiał rękawa nie przecina się z przedramieniem (brak ząbkowanego szwu)
    const end = uL - 0.14, from = end - 0.12;
    s.add(u, rbox(0.215, 0.2, 0.225, 0.09, { k: 2 }), o.upper, { y: 0.015 });
    s.add(u, shell(() => [0.115, 0.12], 0.04, end, { t: 0.03, N: 24, R: 1, n: 3.2 }), o.upper);
    s.add(u, rbox(0.21, uL + 0.085 - from, 0.22, 0.09, { k: 2 }), C.skin, { y: (uL + 0.085 + from) / 2 });
    s.add(u, shell((v) => [0.124, 0.129, 0.004 * Math.sin(v * Math.PI)], end - 0.022, end + 0.022, { t: 0.026, N: 24, n: 2.8 }), C.hide);
  }
  if (o.band !== undefined) s.add(u, rbox(0.228, 0.062, 0.238, 0.05), o.band, { y: uL * 0.55 });
  const f = s.frame(s.root, E, H, hint);
  const L = E.distanceTo(H);
  s.add(f, rbox(0.195, L + 0.1, 0.205, 0.075), C.skin, { y: L / 2 - 0.035 });
  if (o.bracer !== undefined) {
    const y = L - 0.16;
    s.add(f, rbox(0.228, 0.18, 0.238, 0.06), o.bracer, { y });
    for (const yy of [y - 0.085, y + 0.085]) s.add(f, rbox(0.242, 0.028, 0.252, 0.012), C.hideLt, { y: yy });
    for (let i = 0; i < 3; i++) for (const q of [-1, 1]) for (const r of [-1, 1]) {
      const st = s.add(f, cyl(0.008, 0.008, 0.085, 3, true), C.linen, { y: y - 0.05 + i * 0.05, z: q * 0.122, detail: true });
      st.rotation.z = r * 1.0;
    }
  }
  return f;
}

interface LegOpts {
  sx: number;
  knee: [number, number];
  ankle: [number, number];
  yaw: number;
  thigh?: Col;
  shin?: Col;
  /** 'wraps' = owijki na łydce, 'legging' = nogawka skórzana, 'bare' = goła. */
  cover?: 'wraps' | 'legging' | 'bare';
  boot?: boolean;
}

/** Noga z biodra (±0.15, 0.72): udo, goleń, but z futrzanym mankietem lub bosa stopa. */
function leg(s: Sculpt, o: LegOpts): void {
  const { sx } = o;
  const H = V(sx * 0.15, 0.72, 0);
  const K = V(sx * 0.165 + o.knee[0], 0.42, o.knee[1]);
  const A = V(sx * 0.175 + o.ankle[0], 0.13, o.ankle[1]);
  const F = V(0, 0, 1);
  const up = s.frame(s.root, H, K, F);
  const uL = H.distanceTo(K);
  s.add(up, rbox(0.25, uL + 0.15, 0.255, 0.095, { k: 2 }), o.thigh ?? C.skin, { y: uL / 2 - 0.01 });
  const lo = s.frame(s.root, K, A, F);
  const L = K.distanceTo(A);
  s.add(lo, rbox(0.232, L + 0.14, 0.24, 0.082), o.shin ?? C.skin, { y: L / 2 });
  const cover = o.cover ?? 'wraps';
  if (cover === 'wraps') {
    for (let i = 0; i < 4; i++) {
      s.add(lo, rbox(0.262, 0.056, 0.27, 0.06), i % 2 ? C.linen : C.hide, { y: 0.05 + i * 0.05, rz: 0.16 * sx, rx: 0.05 });
    }
    s.add(lo, rbox(0.05, 0.04, 0.035, 0.012), C.linen, { x: -sx * 0.07, y: 0.06, z: 0.14, rz: 0.5 });
    for (const q of [-1, 1]) {
      s.tube(lo, [V(-sx * 0.07, 0.06, 0.145), V(-sx * 0.07 + q * 0.025, 0.09, 0.158), V(-sx * 0.07 + q * 0.035, 0.135, 0.148)], C.linen,
        { w: 0.011, t: 0.006, seg: 4, rad: 4, nrm: F, detail: true });
    }
  } else if (cover === 'legging') {
    s.add(lo, rbox(0.255, 0.05, 0.262, 0.05), C.hide, { y: 0.02 });
    for (let i = 0; i < 4; i++) stitch(s, lo, sx * 0.02, 0.09 + i * 0.05, 0.124, i % 2 ? 0.7 : -0.7, 0, C.sinew);
  }
  const b = s.grp(s.root, A.x, 0, A.z, o.yaw);
  if (o.boot ?? true) {
    s.add(b, rbox(0.28, 0.16, 0.39, 0.075, {
      k: 2, mm: [1, 1, 2],
      def: (v) => { if (v.z > 0 && v.y > 0) v.y *= 1 - v.z * 1.3; v.x *= 1 + 0.1 * Math.max(0, v.z) / 0.2; },
    }), C.boot, { y: 0.098, z: 0.06 });
    s.add(b, rbox(0.3, 0.05, 0.42, 0.022), C.strap, { y: 0.026, z: 0.062 });
    s.add(b, rbox(0.262, 0.17, 0.27, 0.08), C.boot, { y: 0.15 });
    s.add(b, rbox(0.3, 0.075, 0.31, 0.035, { k: 2 }), C.furLt, { y: 0.228 });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 11; i++) {
      const th = ((i + r * 0.5) / 11) * Math.PI * 2 + s.rr(-0.06, 0.06);
      const n = V(Math.sin(th), 0, Math.cos(th));
      const rad = superR(0.15, 0.155, 4, th);
      tuft(s, b, n.clone().multiplyScalar(rad - 0.01).setY(0.262 - r * 0.036), V(n.x * 0.35, -1, n.z * 0.35), V(n.x, 0.25, n.z),
        s.rr(0.07, 0.09), 0.033, r ? C.fur : C.furTip, true);
    }
    for (let i = 0; i < 3; i++) {
      s.tube(b, [V(-0.07, 0.11 + i * 0.008, 0.19 - i * 0.035), V(0, 0.182 - i * 0.002, 0.205 - i * 0.04), V(0.07, 0.11 + i * 0.008, 0.19 - i * 0.035)], C.linen,
        { w: 0.012, t: 0.008, seg: 5, rad: 4, nrm: V(0, 1, 0.5), detail: true });
    }
  } else {
    s.add(b, rbox(0.24, 0.12, 0.34, 0.056, { k: 2 }), C.skin, { y: 0.06, z: 0.055 });
    for (let i = 0; i < 4; i++) s.add(b, rbox(0.052, 0.062, 0.08, 0.025), C.skin, { x: -0.078 + i * 0.052, y: 0.035, z: 0.232 });
    s.add(b, rbox(0.246, 0.04, 0.25, 0.018), C.strap, { y: 0.17, z: -0.005 });
    s.add(b, rbox(0.25, 0.028, 0.255, 0.013), C.bone, { y: 0.21, z: -0.005, detail: true });
  }
}

interface HeadOpts {
  yaw: number;
  /** Kolor pręg na policzkach. */
  paint?: Col;
  beard?: 'full' | 'short' | 'none';
  /** 'grin' = bojowy uśmiech z zębami, 'calm' = lekki uśmiech. */
  mouth?: 'grin' | 'calm';
  angry?: boolean;
}

const HW = 0.57, HH = 0.53, HD = 0.52, HR = 0.165;

/** Współrzędna z przedniej powierzchni głowy w punkcie (x, y). */
function faceZ(x: number, y: number): number {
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

/** Głowa z twarzą (oczy z błyskiem, brwi, nos, usta, pręgi) i opcjonalną brodą. Zwraca grupę głowy. */
function head(s: Sculpt, o: HeadOpts): THREE.Group {
  const g = s.grp(s.root, 0, 1.6, 0.01, o.yaw);
  s.add(g, rbox(HW, HH, HD, HR, { k: 3 }), C.skin);
  // Uszu nie modelujemy: fryzury zakrywają boki głowy, a niepełne ucho przebijało włosy klinem.
  for (const q of [-1, 1]) {
    const x = q * 0.11;
    s.add(g, ell(0.056, 0.066, 0.016, 12, 8), C.eye, { x, y: 0.004, z: 0.255 });
    s.add(g, ell(0.037, 0.048, 0.012, 10, 7), C.iris, { x: x - q * 0.008, y: -0.004, z: 0.267 });
    s.add(g, ell(0.022, 0.03, 0.008, 8, 6), C.pupil, { x: x - q * 0.009, y: -0.002, z: 0.277 });
    s.add(g, ell(0.0135, 0.0165, 0.005, 6, 4), C.eye, { x: x - q * 0.008 + 0.015, y: 0.022, z: 0.284 });
    s.add(g, ell(0.0065, 0.0065, 0.003, 5, 3), C.eye, { x: x - q * 0.008 - 0.015, y: -0.026, z: 0.283, detail: true });
    // powieka
    s.tube(g, [V(x - q * 0.06, 0.02, 0.268), V(x, 0.072, 0.273), V(x + q * 0.064, 0.03, 0.26)], C.strap,
      { w: 0.01, t: 0.01, seg: 6, rad: 4, nrm: V(0, 0, 1) });
    // brew
    const inY = o.angry === false ? 0.104 : 0.082;
    s.tube(g, [FP(q * 0.032, inY, 0.02), FP(q * 0.105, 0.115, 0.022), FP(q * 0.192, 0.105, 0.016)], C.hair,
      { w: 0.022, t: 0.016, seg: 6, rad: 5, nrm: V(0, 0, 1), taper: (u) => 1.1 - 0.6 * u * u });
    if (o.paint !== undefined) {
      for (const d of [0, 1]) {
        s.tube(g, [FP(q * (0.1 + d * 0.01), -0.088 - d * 0.038, 0.001), FP(q * 0.168, -0.082 - d * 0.038, 0.001), FP(q * 0.23, -0.054 - d * 0.038, 0.001)], o.paint,
          { w: 0.012, t: 0.006, seg: 5, rad: 4, nrm: V(q * 0.3, 0, 1) });
      }
    }
  }
  s.add(g, rbox(0.075, 0.072, 0.058, 0.027, { k: 2 }), C.skinDk, { y: -0.056, z: 0.262 });
  if ((o.mouth ?? 'grin') === 'grin') {
    s.add(g, prism([[-0.084, -0.132], [0, -0.14], [0.094, -0.118], [0.062, -0.182], [0, -0.195], [-0.062, -0.182]], 0.02), C.lip, { z: 0.246 });
    s.add(g, rbox(0.12, 0.028, 0.018, 0.006), C.tooth, { x: 0.004, y: -0.146, z: 0.262, rz: 0.06 });
    s.add(g, rbox(0.075, 0.016, 0.016, 0.005), C.tooth, { x: 0, y: -0.18, z: 0.261, detail: true });
  } else {
    s.tube(g, [FP(-0.064, -0.138, 0.005), FP(0, -0.163, 0.007), FP(0.068, -0.134, 0.005)], C.lip,
      { w: 0.013, t: 0.008, seg: 6, rad: 4, nrm: V(0, 0, 1) });
  }
  const beard = o.beard ?? 'none';
  if (beard !== 'none') {
    const full = beard === 'full';
    if (full) s.add(g, rbox(0.47, 0.095, 0.27, 0.045), C.hair, { y: -0.262, z: 0.098 });
    const bt = (u: number): number => u < 0.4 ? 0.35 + 0.65 * Math.sin((u / 0.4) * Math.PI / 2) : Math.pow(Math.cos(((u - 0.4) / 0.6) * Math.PI / 2), 1.05);
    for (let l = 0; l < (full ? 2 : 1); l++) {
      const n = l ? 8 : 11;
      for (let i = 0; i < n; i++) {
        // krótka broda bez skrajnych kosmyków: na policzku nie miały połączenia z resztą (plama)
        if (!full && (i < 2 || i > n - 3)) continue;
        const f = (i / (n - 1) - 0.5) * 2, k = Math.abs(f), sg = Math.sign(f);
        const a = f * (l ? 1.3 : 1.55);
        const rd = superR(0.285, 0.262, 3.6, a);
        const q = (r: number, y: number, d: number): THREE.Vector3 => V(Math.sin(a - sg * d) * r, y, Math.cos(a - sg * d) * r);
        const y0 = (l ? -0.224 : -0.232) + (l ? 0.12 : 0.25) * Math.pow(k, 2.4);
        const len = ((l ? 0.14 : 0.185) + 0.024 * Math.sin(i * 2.7)) * (full ? 1 : 0.55);
        s.tube(g, [q(rd - 0.035, y0 + 0.005, 0), q(rd + 0.012 + l * 0.012, y0 - len * 0.4, 0.03), q(rd + 0.004 + l * 0.012, y0 - len * 0.75, 0.07), q(rd - 0.035, y0 - len, 0.13 * Math.min(1, k * 3))],
          (i + l) % 3 === 0 ? C.hairTip : C.hair, { w: 0.062, t: 0.027, seg: 5, rad: 5, nrm: V(Math.sin(a), 0.1, Math.cos(a)), taper: bt });
      }
    }
    if (!full) {
      // ciągły pas brody wzdłuż żuchwy: od boków włosów przez brodę; łączy wszystkie kosmyki
      const jaw: THREE.Vector3[] = [];
      for (let i = -6; i <= 6; i++) {
        const a = (i / 6) * 1.58, y = -0.232 + 0.25 * Math.pow(Math.abs(i / 6), 2.4);
        const rd = Math.max(headR(a, y) + 0.004, superR(0.285, 0.262, 3.6, a) - 0.03);
        jaw.push(V(Math.sin(a) * rd, y, Math.cos(a) * rd));
      }
      s.tube(g, jaw, C.hair, { w: 0.048, t: 0.027, seg: 20, rad: 6, c: V(0, -0.08, 0), taper: (u) => 0.55 + 0.45 * Math.sin(u * Math.PI) });
    }
    for (const q of [-1, 1]) {
      s.tube(g, [V(q * 0.006, -0.102, 0.272), V(q * 0.062, -0.104, 0.285), V(q * 0.118, -0.134, 0.272), V(q * 0.152, -0.185, 0.252)], C.hair,
        { w: 0.022, t: 0.018, seg: 7, rad: 5, nrm: V(0, 0, 1), taper: leaf });
    }
  }
  return g;
}

interface HairOpts {
  /** Punkt, do którego zbiegają się kosmyki (kita / węzeł). */
  gather: THREE.Vector3;
  /** Długość kosmyków na potylicy. */
  back?: number;
  /** false → fryzura pod czapką (tylko boki i potylica). */
  top?: boolean;
}

/** Fryzura: czepiec, kosmyki na czubku, bokach i potylicy, grzywka. */
function hair(s: Sculpt, g: THREE.Object3D, o: HairOpts): void {
  const ctr = V(0, 0.02, -0.02);
  const tie = o.gather;
  const full = o.top ?? true;
  if (full) s.add(g, rbox(0.58, 0.25, 0.49, 0.122, { k: 2 }), C.hair, { y: 0.172, z: -0.014 });
  s.add(g, rbox(0.578, 0.42, 0.33, 0.158, { k: 2 }), C.hair, { y: 0.03, z: -0.106 });
  if (full) {
    for (let l = 0; l < 2; l++) {
      const n = l ? 6 : 7;
      for (let i = 0; i < n; i++) {
        const f = l ? (i - 2.5) / 2.7 : (i - 3) / 3, h = l ? 0.035 : 0, j = s.rr(-0.015, 0.015);
        lock(s, g, [V(f * 0.235 + j, 0.205 + h, 0.245 - 0.03 * f * f), V(f * 0.27, 0.29 + h - 0.035 * f * f, 0.13), V(f * 0.255, 0.318 + h - 0.05 * f * f, -0.06), V(f * 0.13, 0.285 + h, -0.23), tie.clone().add(V(f * 0.03, 0, 0))],
          0.058, 0.042, (i + l) % 3 === 1 ? C.hairTip : C.hair, ctr, (u) => 0.55 + 0.5 * Math.sin(Math.min(1, u * 1.25 + 0.12) * Math.PI * 0.8) - 0.25 * u);
      }
    }
    // boczne kosmyki leżą NAD pasem opaski (opaska: y 0.095…0.185 z boku, z przodu wyżej)
    for (const q of [-1, 1]) for (let i = 0; i < 2; i++) {
      lock(s, g, [V(q * (0.245 + i * 0.025), 0.262 - i * 0.028, 0.18), V(q * (0.28 + i * 0.02), 0.272 - i * 0.032, 0.03), V(q * (0.248 + i * 0.022), 0.264 - i * 0.03, -0.16), tie.clone().add(V(q * 0.03, -0.005 - i * 0.012, 0.01))],
        0.046, 0.032, i ? C.hair : C.hairTip, ctr, (u) => 0.6 + 0.45 * Math.sin(u * Math.PI) - 0.2 * u);
    }
    for (const [x, dx, L] of [[-0.2, -0.07, 0.15], [-0.12, -0.06, 0.12], [-0.04, -0.05, 0.095], [0.05, 0.05, 0.1], [0.13, 0.07, 0.125], [0.21, 0.07, 0.16]] as [number, number, number][]) {
      // grzywka kończy się nad opaską (nie przechodzi przez nią)
      lock(s, g, [V(x * 0.8, 0.29, 0.13), V(x + dx * 0.3, 0.3, 0.252), V(x + dx * 0.75, 0.28 - L * 0.2, 0.3), V(x + dx * 1.2, 0.264 - L * 0.3, 0.3)],
        0.05, 0.028, C.hair, ctr);
    }
  }
  const back = o.back ?? 0.33;
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + ((i - 4) / 4) * 1.7, rd = superR(0.285, 0.262, 3.6, a), L = back + 0.03 * Math.sin(i * 2.3) - (i % 8 ? 0 : 0.08);
    const q = (r: number, y: number, d = 0): THREE.Vector3 => V(Math.sin(a + d) * r, y, Math.cos(a + d) * r);
    // gdy jest opaska (pełna fryzura), górny odcinek kosmyka biegnie pod nią
    s.tube(g, [q(rd - (full ? 0.05 : 0.02), 0.12), q(rd + (full ? -0.008 : 0.012), 0.02), q(rd + 0.022, 0.12 - L * 0.65, 0.03), q(rd + 0.028, 0.12 - L, 0.08)], i % 3 === 0 ? C.hairTip : C.hair,
      { w: 0.1, t: 0.032, seg: 6, rad: 5, nrm: V(Math.sin(a), 0, Math.cos(a)), taper: (u) => u < 0.55 ? 0.85 + 0.15 * Math.sin(u * 2.8) : Math.pow(Math.cos(((u - 0.55) / 0.45) * Math.PI / 2), 0.7) });
  }
}

/** Opaska na czole w kolorze gracza z węzłem i dwoma końcami z tyłu. */
function headband(s: Sculpt, g: THREE.Object3D, tails = true): void {
  const hb = s.grp(g, 0, 0.14, 0);
  hb.rotation.x = -0.09;
  s.add(hb, shell((v) => [0.308, 0.29, 0.007 * Math.sin(v * Math.PI)], -0.045, 0.045, { t: 0.03, N: 32, n: 3.6 }), TEAM);
  for (const y of [-0.034, 0.034]) s.add(hb, shell(() => [0.312, 0.294, 0.003], y - 0.004, y + 0.004, { t: 0.01, N: 24, R: 1, n: 3.6 }), C.linen, { detail: true });
  if (tails) {
    s.add(hb, rbox(0.095, 0.085, 0.055, 0.024), TEAM, { z: -0.31 });
    for (const q of [-1, 1]) {
      s.tube(hb, [V(q * 0.015, 0, -0.32), V(q * 0.085, -0.08, -0.375), V(q * 0.09, -0.2, -0.365), V(q * 0.145, -0.33, -0.4)], q > 0 ? TEAM : TEAM_DK,
        { w: 0.04, t: 0.01, seg: 9, rad: 5, nrm: V(q * 0.15, 0.1, -1), taper: (u) => 0.6 + 0.5 * u });
    }
  }
}

/** Tors: bryła zwężona w talii + szyja. Zwraca półosie A(y), B(y) do ubrań. */
function torso(s: Sculpt, g: THREE.Object3D, wScale = 1): { A: (y: number) => number; B: (y: number) => number } {
  const k = (y: number): number => Math.min(1, Math.max(0, (y - 0.8) / 0.35));
  const A = (y: number): number => (0.258 + 0.048 * k(y)) * wScale;
  const B = (y: number): number => (0.156 + 0.022 * k(y)) * (0.4 + 0.6 * wScale);
  s.add(g, rbox(0.6, 0.55, 0.356, 0.11, {
    k: 2, mm: [1, 3, 1],
    def: (v) => {
      const y = v.y + 1.05;
      v.x *= A(y) / 0.3; v.z *= B(y) / 0.178;
      if (v.z > 0.1 && v.y > 0.02) v.z += 0.012 * Math.sin(Math.min(1, Math.abs(v.x) / 0.28) * Math.PI);
    },
  }), C.skin, { y: 1.05 });
  s.add(g, cyl(0.11, 0.125, 0.12, 12), C.skin, { y: 1.34 });
  return { A, B };
}

/** Poszarpany dół tuniki: płaty skóry wokół bioder. */
function raggedSkirt(s: Sculpt, g: THREE.Object3D, col: Col, col2: Col, len: number): void {
  const n = 15;
  for (let i = 0; i < n; i++) {
    const th = (i / n) * Math.PI * 2 + 0.1;
    const r = superR(0.292, 0.19, 4, th);
    const w = 0.064;
    const h = len * (1 + 0.16 * Math.sin(i * 2.4) + 0.1 * Math.sin(i * 5.1));
    const flap = s.grp(g, Math.sin(th) * r, 0.8, Math.cos(th) * r, th);
    const m = s.add(flap, prism([[-w, 0.02], [w, 0.02], [w * 0.95, -h * 0.72], [w * 0.25, -h], [-w * 0.35, -h * 0.78], [-w * 0.9, -h * 0.9]], 0.022), i % 2 ? col : col2);
    m.rotation.x = -0.2;
    m.position.z = -0.012;
  }
}

/** Przepaska biodrowa (płat z przodu lub z tyłu). `dir` = +1 przód, −1 tył. */
function loincloth(s: Sculpt, g: THREE.Object3D, dir: number, h: number, w = 0.25, z0 = 0.216): void {
  const m = s.add(g, rbox(w, h, 0.028, 0.012, {
    mm: [6, 4, 1],
    def: (v) => {
      const t = 0.5 - v.y / h, x = v.x;
      v.x *= 1 + 0.16 * t;
      v.z += 0.09 * Math.pow(Math.max(0, t), 0.8) + 0.011 * t * Math.sin(x * 58) - 0.25 * x * x;
      if (t > 0.5) v.y -= (t - 0.5) * 2 * (0.045 - Math.abs(x) * 0.4 + 0.014 * Math.sin(x * 95));
    },
  }), TEAM, { y: 0.815 - h / 2, z: dir * z0 });
  if (dir < 0) m.rotation.y = Math.PI;
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.033 * (w / 0.25);
    stitch(s, m, x * 1.1, -h * 0.3 - 0.02 + Math.abs(x) * 0.3, 0.105 + 0.009 * Math.sin(x * 58) - 0.25 * x * x, i % 2 ? 0.6 : -0.6);
  }
}

/** Pas skórzany z obszyciem i (opcjonalnie) kościaną klamrą. */
function belt(s: Sculpt, g: THREE.Object3D, buckle: boolean, a = 0.306, b = 0.21): void {
  s.add(g, shell((v) => [a, b, 0.006 * Math.sin(v * Math.PI)], 0.772, 0.852, { t: 0.03, N: 32, R: 1 }), C.strap);
  for (const y of [0.786, 0.838]) s.add(g, shell(() => [a + 0.005, b + 0.005], y - 0.005, y + 0.005, { t: 0.01, N: 24, R: 1 }), C.linen, { detail: true });
  if (buckle) {
    s.add(g, rbox(0.125, 0.105, 0.036, 0.016), C.bone, { y: 0.812, z: b + 0.012 });
    s.add(g, rbox(0.07, 0.052, 0.022, 0.009), C.strap, { y: 0.812, z: b + 0.025 });
    s.add(g, rbox(0.018, 0.085, 0.022, 0.008), C.bone, { y: 0.812, z: b + 0.034 });
  }
}

/** Mieszek na pasie. */
function pouch(s: Sculpt, g: THREE.Object3D, x: number, y: number, z: number, ry: number, flap: Col): void {
  const p = s.grp(g, x, y, z, ry);
  s.add(p, rbox(0.125, 0.135, 0.085, 0.04, { k: 2, def: (v) => { v.x *= 1 - v.y * 1.4; } }), C.hideDk);
  s.add(p, rbox(0.132, 0.068, 0.098, 0.028), flap, { y: 0.045, z: 0.003 });
  s.add(p, rbox(0.028, 0.042, 0.022, 0.009), C.bone, { y: 0.01, z: 0.054 });
  s.add(p, rbox(0.05, 0.1, 0.018, 0.008), C.strap, { y: 0.09, z: -0.02 });
}

/** Nóż krzemienny w pochwie z łyka. */
function knife(s: Sculpt, g: THREE.Object3D, x: number, y: number, z: number, rz: number): void {
  const k = s.grp(g, x, y, z);
  k.rotation.set(-0.12, 0.15, rz);
  s.add(k, rbox(0.068, 0.2, 0.036, 0.015, { k: 2, mm: [1, 3, 1], def: (v) => { if (v.y < 0) v.x *= 1 + v.y * 5; } }), C.linen, { y: -0.105 });
  s.add(k, rbox(0.078, 0.03, 0.046, 0.013), C.strap, { y: -0.018 });
  s.add(k, rbox(0.042, 0.115, 0.038, 0.016, { def: (v) => { v.x *= 1 + v.y * v.y * 90; } }), C.bone, { y: 0.058 });
  for (const yy of [0.035, 0.075]) s.add(k, rbox(0.046, 0.022, 0.043, 0.01), C.strap, { y: yy });
  for (let i = 0; i < 3; i++) stitch(s, k, 0, -0.06 - i * 0.035, 0.02, 1.2, 0, C.strap);
}

/** Naszyjnik: rzemień + wisiory (kły albo muszle) z paciorkami. */
function necklace(s: Sculpt, g: THREE.Object3D, n: number, y0: number, z0: number, fang: boolean, bead: Col): void {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12 - 0.5) * 2;
    pts.push(V(a * 0.19, y0 + 0.165 * Math.pow(Math.abs(a), 2.2), z0 - 0.09 * Math.pow(Math.abs(a), 4)));
  }
  s.tube(g, pts, C.strap, { w: 0.009, seg: 20, rad: 4, nrm: V(0, 0, 1) });
  const half = (n - 1) / 2;
  for (let i = 0; i < n; i++) {
    const k = i - half;
    const x = k * 0.058, y = y0 + 0.165 * Math.pow(Math.abs(x / 0.19), 2.2), l = 0.108 - Math.abs(k) * 0.014;
    if (fang) {
      s.tube(g, [V(x, y + 0.006, z0 + 0.008), V(x * 1.03, y - l * 0.5, z0 + 0.028), V(x - 0.008 * Math.sign(k || 1), y - l, z0 + 0.016)], C.bone,
        { w: 0.021, t: 0.018, seg: 5, rad: 6, nrm: V(0, 0, 1), taper: (u) => Math.pow(1 - u, 0.6) });
    } else {
      s.add(g, ell(0.027, 0.034, 0.012, 8, 5), C.bone, { x, y: y - 0.02, z: z0 + 0.014 });
    }
    s.add(g, rbox(0.034, 0.022, 0.034, 0.01), bead, { x, y, z: z0 + 0.008, detail: true });
  }
}

/** Futrzany naramiennik (czasza + 4 rzędy kępek). */
function pauldron(s: Sculpt, g: THREE.Object3D, x: number, y: number): void {
  const pd = s.grp(g, x, y, 0);
  pd.rotation.z = -0.28;
  s.add(pd, ell(0.165, 0.125, 0.185, 14, 6, Math.PI * 0.56), C.fur, { grain: 0.1 });
  const rows = [[1.5, 15], [1.12, 13], [0.72, 10], [0.3, 5]] as const;
  rows.forEach(([ph, cnt], r) => {
    for (let i = 0; i < cnt; i++) {
      const th = ((i + (r % 2) * 0.5) / cnt) * Math.PI * 2 + s.rr(-0.08, 0.08);
      const o = V(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th));
      const p = V(o.x * 0.16, o.y * 0.122, o.z * 0.18);
      const d = V(Math.cos(ph) * Math.sin(th) + o.x * 0.28, -Math.sin(ph) - 0.1, Math.cos(ph) * Math.cos(th) + o.z * 0.28);
      tuft(s, pd, p, d, o.clone().normalize(), s.rr(0.095, 0.125), 0.046, [C.fur, C.furLt, C.furTip][(i + r) % 3]!);
    }
  });
}

/** Pióro (lotka z ciemną stosiną i czubkiem w kolorze gracza), układ: +y wzdłuż pióra. */
function feather(s: Sculpt, g: THREE.Object3D, pos: THREE.Vector3, rx: number, rz: number, l: number): void {
  const f = s.grp(g, pos.x, pos.y, pos.z);
  f.rotation.set(rx, 0, rz);
  s.tube(f, [V(0, 0, 0), V(0.012, l * 0.55, -0.012), V(0, l, -0.045)], C.bone,
    { w: 0.052, t: 0.01, seg: 8, rad: 5, nrm: V(0, 0, 1), taper: (u) => u < 0.18 ? 0.18 : Math.sin(Math.min(1, ((u - 0.1) / 0.9) * 0.88 + 0.08) * Math.PI) });
  s.tube(f, [V(0, l * 0.74, -0.026), V(0, l * 1.02, -0.048)], TEAM, { w: 0.033, t: 0.016, seg: 3, rad: 5, nrm: V(0, 0, 1), taper: (u) => 1 - 0.85 * u });
  s.tube(f, [V(0, 0, 0.012), V(0.01, l * 0.7, -0.012)], C.strap, { w: 0.007, seg: 4, rad: 4, nrm: V(0, 0, 1), detail: true });
}

// ===========================================================================
// 1. WOJOWNIK — młot bojowy uniesiony w prawej dłoni, okrągła tarcza w lewej,
//    futrzany naramiennik po stronie tarczy, tunika na lewe ramię.
// ===========================================================================
function sculptWojownik(): Sculpt {
  const s = new Sculpt(7);
  leg(s, { sx: 1, knee: [0, 0.15], ankle: [0, 0.165], yaw: 0.22 });
  leg(s, { sx: -1, knee: [0, -0.05], ankle: [0, -0.17], yaw: -0.38 });

  const hips = s.grp(s.root, 0, 0, 0, 0.06);
  s.add(hips, rbox(0.53, 0.2, 0.31, 0.09), C.hideDk, { y: 0.755 });
  raggedSkirt(s, hips, C.hide, C.hideLt, 0.22);
  loincloth(s, hips, 1, 0.39);
  loincloth(s, hips, -1, 0.42);
  belt(s, hips, true);
  pouch(s, hips, -0.2, 0.725, 0.232, -0.3, C.hide);
  knife(s, hips, 0.215, 0.79, 0.235, 0.2);

  const up = s.grp(s.root, 0, 0, 0, 0.18);
  const { A, B } = torso(s, up);
  const top = (th: number): number => {
    const x = (Math.sin(th) * superR(0.33, 0.2, 5, th)) / 0.33;
    return 1.135 + 0.13 * x + 0.006 * Math.sin(th * 9);
  };
  s.add(up, shell((v, th) => {
    const y = 0.8 + (top(th) - 0.8) * v;
    const fold = 0.008 * Math.sin(th * 5 + v * 5) * Math.sin(v * Math.PI);
    return [A(y) + 0.026, B(y) + 0.028, fold];
  }, 0.8, top, { t: 0.022, N: 40, R: 4, n: 5 }), C.hide, { grain: 0.09 });
  const edge: THREE.Vector3[] = [];
  for (let i = 0; i < 36; i++) {
    const th = (i / 36) * Math.PI * 2, y = top(th), r = superR(A(y) + 0.028, B(y) + 0.03, 5, th);
    edge.push(V(Math.sin(th) * r, y, Math.cos(th) * r));
  }
  s.tube(up, edge, C.hideDk, { w: 0.02, t: 0.014, closed: true, seg: 40, rad: 5, c: V(0, 1.1, 0) });
  for (let i = 0; i < 36; i++) {
    const th = (i / 36) * Math.PI * 2, y = top(th) - 0.042, r = superR(A(y) + 0.036, B(y) + 0.038, 5, th);
    stitch(s, up, Math.sin(th) * r, y, Math.cos(th) * r, 0.45, th, C.sinew);
  }
  s.tube(up, [V(0.19, 1.2, 0.208), V(0.195, 1.3, 0.168), V(0.2, 1.345, 0), V(0.195, 1.3, -0.168), V(0.19, 1.2, -0.208)], C.hide,
    { w: 0.1, t: 0.018, seg: 12, rad: 8, c: V(0.19, 1.12, 0) });
  // plecy: szew, łata, rzemień tarczy z kościaną sprzączką
  s.tube(up, [V(0, 0.86, -0.198), V(0.004, 0.98, -0.213), V(0, 1.11, -0.218)], C.strap, { w: 0.01, t: 0.008, seg: 6, rad: 4, nrm: V(0, 0, -1) });
  for (let i = 0; i < 6; i++) for (const q of [-1, 1]) stitch(s, up, 0, 0.88 + i * 0.042, -0.21 - 0.008 * Math.min(1, i / 3), q * 0.85, 0, C.sinew);
  const patch = s.grp(up, 0.145, 0.965, -0.215);
  patch.rotation.set(0.05, Math.PI, -0.12);
  s.add(patch, rbox(0.145, 0.135, 0.022, 0.009), C.linen);
  for (let i = 0; i < 4; i++) for (const q of [-1, 1]) {
    stitch(s, patch, -0.05 + i * 0.034, q * 0.064, 0.012, 0.15, 0, C.strap);
    stitch(s, patch, q * 0.069, -0.048 + i * 0.033, 0.012, 1.45, 0, C.strap);
  }
  s.tube(up, [V(0.232, 1.0, 0.224), V(0.234, 1.2, 0.225), V(0.23, 1.32, 0.16), V(0.21, 1.37, 0), V(0.17, 1.3, -0.175), V(0.08, 1.18, -0.236), V(-0.09, 1.0, -0.234), V(-0.24, 0.85, -0.2)], C.strap,
    { w: 0.028, t: 0.01, seg: 26, rad: 5, c: V(0, 1.02, 0) });
  s.tube(up, [V(0.232, 1.02, 0.224), V(0.232, 0.92, 0.218), V(0.23, 0.83, 0.2)], C.strap, { w: 0.028, t: 0.01, seg: 4, rad: 5, nrm: V(0, 0, 1) });
  s.add(up, rbox(0.072, 0.052, 0.022, 0.009), C.bone, { x: -0.09, y: 1.0, z: -0.245, ry: Math.PI, rz: 0.8 });
  s.add(up, rbox(0.068, 0.046, 0.02, 0.008), C.bone, { x: 0.232, y: 1.0, z: 0.236 });
  necklace(s, up, 5, 1.155, 0.222, true, TEAM);
  pauldron(s, up, 0.385, 1.262);

  // prawa ręka z młotem (trzonek W DŁONI, koniec wystaje poniżej pięści)
  const SR = V(-0.4, 1.215, 0.06);
  const ER = SR.clone().addScaledVector(V(-0.82, 0.12, 0.22).normalize(), 0.28);
  const HR_ = ER.clone().addScaledVector(V(-0.1, 0.76, 0.62).normalize(), 0.34);
  arm(s, SR, ER, HR_, V(1, 0.2, 0.9), { bracer: C.hideDk });
  const hDir = V(-0.2, 0.88, -0.42).normalize();
  const ham = s.frame(s.root, HR_, HR_.clone().add(hDir), HR_.clone().sub(ER));
  fist(s, ham, 1);
  s.tube(ham, [V(0, -0.235, 0), V(0.004, -0.1, 0), V(0, 0.15, 0), V(-0.012, 0.4, 0), V(0, 0.66, 0)], C.wood,
    { w: 0.032, seg: 12, rad: 8, nrm: V(0, 0, 1), taper: (u) => 1.12 - 0.16 * Math.sin(u * Math.PI) });
  s.add(ham, rbox(0.085, 0.055, 0.085, 0.025), C.woodDk, { y: -0.235 });
  const coil = (y0: number, y1: number, turns: number, col: Col): void => {
    const pts: THREE.Vector3[] = [];
    const n = Math.round(turns * 7);
    for (let i = 0; i <= n; i++) {
      const a = (i / 7) * Math.PI * 2;
      pts.push(V(Math.sin(a) * 0.037, y0 + ((y1 - y0) * i) / n, Math.cos(a) * 0.037));
    }
    s.tube(ham, pts, col, { w: 0.015, t: 0.009, seg: n, rad: 4, c: V(0, (y0 + y1) / 2, 0) });
  };
  coil(-0.195, -0.1, 3, C.strap);
  coil(0.11, 0.23, 4, C.strap);
  coil(0.39, 0.45, 2.5, C.linen);
  s.tube(ham, [V(0.03, -0.2, 0.02), V(0.062, -0.25, 0.03), V(0.052, -0.33, 0.04)], C.strap, { w: 0.012, t: 0.006, seg: 5, rad: 4, nrm: V(0, 0, 1), detail: true });
  // głowica: dwa obuchy po obu stronach trzonka, przywiązane skrzyżowanymi rzemieniami
  const hd = s.grp(ham, 0, 0.56, 0);
  {
    const ax = V(-0.97, 0, 0.24).applyQuaternion(ham.quaternion.clone().invert());
    hd.rotation.y = Math.atan2(-ax.z, ax.x);
  }
  s.add(hd, rbox(0.5, 0.235, 0.215, 0.05, {
    k: 2, mm: [8, 1, 1],
    def: (v) => {
      const a = Math.min(1, Math.abs(v.x) / 0.25);
      const f = 0.82 + 0.23 * THREE.MathUtils.smoothstep(a, 0.3, 0.72) - 0.05 * THREE.MathUtils.smoothstep(a, 0.86, 1);
      v.y *= f; v.z *= f;
      v.y += 0.004 * Math.sin(v.x * 40 + v.z * 30); v.z += 0.004 * Math.sin(v.x * 33 + v.y * 34); v.x += 0.004 * Math.sin(v.y * 31 + v.z * 27);
    },
  }), C.stone, { grain: 0.14 });
  const ring = (x0: number, dx: number, col: Col, a: number, b: number): void => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 16; i++) {
      const th = (i / 16) * Math.PI * 2, r = superR(a, b, 4, th);
      pts.push(V(x0 + dx * Math.cos(th), Math.cos(th) * r, Math.sin(th) * r));
    }
    s.tube(hd, pts, col, { w: 0.0135, t: 0.011, closed: true, seg: 22, rad: 4, c: V(x0, 0, 0) });
  };
  for (const off of [-0.014, 0.014]) { ring(off, 0.075, C.linen, 0.102, 0.095); ring(off, -0.075, C.linen, 0.102, 0.095); }
  for (const x of [-0.092, 0.092]) ring(x, 0, C.strap, 0.106, 0.099);

  // lewa ręka z okrągłą tarczą z desek
  const SL = V(0.4, 1.2, -0.05);
  const EL = SL.clone().addScaledVector(V(0.5, -0.82, 0.14).normalize(), 0.27);
  const HL = EL.clone().addScaledVector(V(0.45, 0.0, 0.9).normalize(), 0.33);
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), { bracer: C.hideDk });
  const nS = V(0.4, 0.12, 0.91).normalize();
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.9, 0.1, 0.4)), nS);
  fist(s, fl, -1);
  const sh = s.grp(s.root);
  sh.position.copy(HL).addScaledVector(nS, 0.165);
  {
    const x = V(0, 1, 0).cross(nS).normalize();
    sh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, nS.clone().cross(x), nS));
    sh.rotateZ(-0.1);
  }
  const R = 0.31;
  const edges = [-R, -0.192, -0.065, 0.063, 0.191, R];
  const planks = [0xb0743a, 0x955a2a, 0xbd8444, 0x9e622f, 0xab7238];
  const Y = (x: number): number => Math.sqrt(Math.max(0, R * R - x * x));
  for (let i = 0; i < 5; i++) {
    const a = edges[i]! + 0.004, b = edges[i + 1]! - 0.004, pts: [number, number][] = [];
    for (let j = 0; j <= 5; j++) { const x = a + ((b - a) * j) / 5; pts.push([x, Y(x)]); }
    for (let j = 5; j >= 0; j--) { const x = a + ((b - a) * j) / 5; pts.push([x, -Y(x)]); }
    s.add(sh, prism(pts, 0.034), planks[i]!, { z: -0.014 + (i % 2) * 0.004 });
  }
  const rim: THREE.Vector3[] = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; rim.push(V(Math.cos(a) * R, Math.sin(a) * R, 0.004)); }
  s.tube(sh, rim, C.hideDk, { w: 0.038, t: 0.03, closed: true, seg: 36, rad: 6 });
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2;
    s.add(sh, ell(0.018, 0.014, 0.018, 6, 3, Math.PI / 2), C.bone, { x: Math.cos(a) * R, y: Math.sin(a) * R, z: 0.032, rx: Math.PI / 2 });
  }
  const chev = (y: number, W: number, H: number, T: number): void => {
    s.add(sh, prism([[-W, y - H], [0, y], [W, y - H], [W, y - H - T], [0, y - T], [-W, y - H - T]], 0.012), TEAM, { z: 0.021 });
  };
  chev(0.258, 0.178, 0.106, 0.064);
  chev(-0.11, 0.146, 0.07, 0.062);
  s.add(sh, cyl(0.098, 0.108, 0.024, 20), C.hideDk, { z: 0.034, rx: Math.PI / 2 });
  s.add(sh, ell(0.08, 0.07, 0.08, 14, 5, Math.PI / 2), C.stone, { z: 0.042, rx: Math.PI / 2, grain: 0.08 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    s.add(sh, ell(0.009, 0.007, 0.009, 5, 3, Math.PI / 2), C.bone, { x: Math.cos(a) * 0.091, y: Math.sin(a) * 0.091, z: 0.045, rx: Math.PI / 2, detail: true });
  }
  for (const y of [-0.17, 0.17]) s.add(sh, rbox(0.49, 0.055, 0.028, 0.011), C.woodDk, { y, z: -0.03 });
  s.tube(sh, [V(0, -0.17, -0.05), V(0, -0.13, -0.135), V(0, 0, -0.163), V(0, 0.13, -0.135), V(0, 0.17, -0.05)], C.strap, { w: 0.025, t: 0.021, seg: 12, rad: 6, nrm: V(0, 0, -1) });
  for (const y of [-0.17, 0.17]) for (const x of [-0.2, 0.2]) s.add(sh, ell(0.015, 0.012, 0.015, 6, 3, Math.PI / 2), C.bone, { x, y, z: -0.044, rx: -Math.PI / 2, detail: true });

  // głowa: broda, czerwone pręgi w barwie gracza, opaska, włosy związane w kitę
  const g = head(s, { yaw: 0.24, paint: TEAM, beard: 'full' });
  hair(s, g, { gather: V(0, 0.215, -0.315) });
  headband(s, g);
  s.add(g, cyl(0.056, 0.056, 0.05, 10, true), C.strap, { y: 0.22, z: -0.335, rx: -0.9 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
    lock(s, g, [V(x * 0.02, 0.215, -0.31), V(x * 0.065, 0.285 + z * 0.035, -0.42 - z * 0.02), V(x * 0.11, 0.16 + z * 0.03, -0.515 + z * 0.045), V(x * 0.095 + 0.02, -0.02 - 0.03 * Math.abs(x), -0.495 + z * 0.05)],
      0.06, 0.042, i % 3 ? C.hair : C.hairTip, V(0, 0.13, -0.43));
  }
  return s;
}

// ===========================================================================
// 2. OSZCZEPNIK — lekki harcownik w wykroku: atlatl z oszczepem znad prawego
//    barku, dwa zapasowe oszczepy w lewej; nagi tors, pióra, ochra, warkocz.
// ===========================================================================
/** Oszczep: drzewce wzdłuż +y od 0 do `len`, grot krzemienny, lotki. */
function javelin(s: Sculpt, par: THREE.Object3D, len: number): void {
  s.tube(par, [V(0, 0, 0), V(0, len, 0)], C.woodLt, { w: 0.022, seg: 1, rad: 7, nrm: V(0, 0, 1) });
  s.add(par, ell(0.05, 0.115, 0.022, 6, 6), C.stone, { y: len + 0.09, grain: 0.18 });
  for (const y of [len - 0.035, len - 0.005, len + 0.025]) s.add(par, cyl(0.031, 0.031, 0.018, 7, true), C.sinew, { y });
  s.add(par, cyl(0.028, 0.028, 0.06, 7, true), TEAM, { y: len - 0.1 });
  for (let k = 0; k < 2; k++) {
    s.tube(par, [V(0, len - 0.1, 0), V(k ? 0.05 : -0.04, len - 0.19, 0.02), V(k ? 0.065 : -0.06, len - 0.28, 0.035)], k ? TEAM : C.bone,
      { w: 0.024, t: 0.006, seg: 5, rad: 4, nrm: V(0, 0, 1), taper: leaf });
  }
  s.add(par, cyl(0.026, 0.026, 0.03, 6, true), C.strap, { y: 0.02, detail: true });
}

function sculptOszczepnik(): Sculpt {
  const s = new Sculpt(11);
  leg(s, { sx: 1, knee: [0.02, 0.2], ankle: [0.05, 0.28], yaw: 0.2, cover: 'bare', boot: false });
  leg(s, { sx: -1, knee: [-0.02, -0.1], ankle: [-0.05, -0.28], yaw: -0.55, cover: 'bare', boot: false });
  // przepaski pod kolanami
  s.add(s.root, rbox(0.258, 0.06, 0.266, 0.028), TEAM, { x: 0.178, y: 0.36, z: 0.215, rx: 0.2 });
  s.add(s.root, rbox(0.258, 0.06, 0.266, 0.028), C.hideDk, { x: -0.19, y: 0.36, z: -0.14, rx: 0.5 });

  const hips = s.grp(s.root, 0, 0, 0, -0.18);
  s.add(hips, rbox(0.5, 0.2, 0.3, 0.09), C.hide, { y: 0.755 });
  for (let i = 0; i < 18; i++) {
    const th = (i / 18) * Math.PI * 2 + 0.17, r = superR(0.262, 0.172, 3.4, th);
    const n = V(Math.sin(th), 0, Math.cos(th));
    if (Math.abs(n.x) < 0.45) continue;
    tuft(s, hips, V(n.x * r, 0.79, n.z * r), V(n.x * 0.35, -1, n.z * 0.35), n, s.rr(0.2, 0.26), 0.064, i % 2 ? C.furLt : C.fur);
  }
  loincloth(s, hips, 1, 0.33, 0.22, 0.195);
  loincloth(s, hips, -1, 0.36, 0.24, 0.195);
  belt(s, hips, false, 0.285, 0.196);
  s.add(hips, ell(0.05, 0.05, 0.022, 10, 5), C.bone, { y: 0.812, z: 0.205 });
  pouch(s, hips, 0.215, 0.73, 0.185, 0.45, C.hideLt);

  const up = s.grp(s.root, 0, 0, 0, -0.34);
  const { A, B } = torso(s, up, 0.94);
  for (const q of [-1, 1]) {
    s.add(up, rbox(0.215, 0.13, 0.06, 0.028), C.skin, { x: q * 0.115, y: 1.17, z: B(1.17) - 0.012 });
    for (let i = 0; i < 2; i++) s.add(up, rbox(0.088, 0.066, 0.03, 0.014), C.skin, { x: q * 0.049, y: 1.03 - i * 0.075, z: B(1.0) - 0.006 });
  }
  // skrzyżowane rzemienie (przód i tył) z kościaną spinką
  for (const q of [-1, 1]) {
    s.tube(up, [V(q * (A(0.86) - 0.02), 0.86, B(0.86) + 0.008), V(q * 0.04, 1.08, B(1.1) + 0.028), V(-q * 0.16, 1.27, B(1.25) + 0.012), V(-q * 0.19, 1.34, 0), V(-q * 0.16, 1.25, -B(1.25) - 0.012), V(q * 0.02, 1.07, -B(1.07) - 0.02), V(q * (A(0.86) - 0.02), 0.86, -B(0.86) - 0.008)],
      q > 0 ? C.strap : C.hideDk, { w: 0.028, t: 0.011, seg: 20, rad: 4, c: V(0, 1.05, 0) });
  }
  s.add(up, ell(0.052, 0.052, 0.025, 10, 5), C.bone, { y: 1.082, z: B(1.1) + 0.036 });
  s.add(up, ell(0.026, 0.026, 0.016, 8, 4), TEAM, { y: 1.082, z: B(1.1) + 0.056 });
  // plecy: zwinięta skóra w barwie gracza przytroczona rzemieniami
  const rz = -B(1.0) - 0.078;
  s.add(up, cyl(0.078, 0.078, 0.4, 12), TEAM, { y: 0.97, z: rz, rz: Math.PI / 2 + 0.16 });
  for (const q of [-1, 1]) {
    s.add(up, ell(0.074, 0.074, 0.03, 10, 5), C.hideLt, { x: q * 0.198, y: 0.97 + q * 0.032, z: rz, ry: Math.PI / 2 });
    s.add(up, cyl(0.084, 0.084, 0.035, 12, true), C.strap, { x: q * 0.1, y: 0.97 + q * 0.016, z: rz, rz: Math.PI / 2 + 0.16 });
  }
  necklace(s, up, 3, 1.16, B(1.18) + 0.045, false, C.strap);

  // prawa ręka: atlatl z oszczepem znad barku
  const SR = V(-0.36, 1.22, -0.13);
  const ER = SR.clone().addScaledVector(V(-0.82, 0.04, -0.55).normalize(), 0.29);
  const HR_ = ER.clone().addScaledVector(V(-0.14, 0.96, 0.24).normalize(), 0.34);
  arm(s, SR, ER, HR_, V(0.6, 0.1, 0.8), { band: TEAM, bracer: C.hide });
  const jd = V(-0.17, 0.27, 1).normalize();
  const atl = s.frame(s.root, HR_, HR_.clone().add(jd), V(0, 1, 0)); // +y = kierunek rzutu, +z = góra
  fist(s, atl, 1);
  s.tube(atl, [V(0, 0.17, 0), V(0, -0.05, 0), V(0, -0.25, 0.012), V(0, -0.46, 0.03)], C.wood,
    { w: 0.032, t: 0.024, seg: 10, rad: 6, nrm: V(0, 0, 1) });
  s.tube(atl, [V(0, -0.45, 0.026), V(0, -0.47, 0.09), V(0, -0.44, 0.135)], C.bone, { w: 0.027, seg: 5, rad: 6, nrm: V(1, 0, 0), taper: (u) => 1 - 0.65 * u });
  s.add(atl, ell(0.048, 0.07, 0.036, 8, 5), C.stone, { y: -0.3, z: -0.012 });
  for (const y of [-0.3, -0.19]) s.add(atl, cyl(0.04, 0.04, 0.028, 8, true), C.sinew, { y });
  const jv = s.grp(atl, 0, -0.44, 0.122);
  javelin(s, jv, 1.34);
  // kciuk i palec przytrzymujące drzewce
  s.add(atl, rbox(0.05, 0.07, 0.13, 0.024), C.skin, { x: 0.052, y: 0.02, z: 0.07 });
  s.add(atl, rbox(0.05, 0.07, 0.11, 0.024), C.skin, { x: -0.052, y: 0.04, z: 0.075 });

  // lewa ręka: dwa zapasowe oszczepy
  const SL = V(0.36, 1.21, 0.13);
  const EL = SL.clone().addScaledVector(V(0.7, -0.62, 0.35).normalize(), 0.28);
  const HL = EL.clone().addScaledVector(V(0.12, 0.05, 1).normalize(), 0.31);
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), { band: TEAM, bracer: C.hide });
  const fl = s.frame(s.root, HL, HL.clone().add(V(0.14, 1, -0.02)), V(0, 0, 1));
  fist(s, fl, -1);
  for (const [x, z, tilt, len] of [[-0.022, 0.012, 0.04, 1.3], [0.028, -0.012, -0.06, 1.2]] as [number, number, number, number][]) {
    const sp = s.grp(fl, x, 0, z);
    sp.rotation.z = tilt;
    javelin(s, s.grp(sp, 0, -0.56, 0), len);
  }

  const g = head(s, { yaw: 0.16, paint: C.ochre, beard: 'none', mouth: 'grin' });
  s.tube(g, [FP(-0.21, 0.16), FP(0, 0.176), FP(0.21, 0.16)], C.ochre, { w: 0.016, t: 0.007, seg: 8, rad: 4, nrm: V(0, 0, 1), detail: true });
  hair(s, g, { gather: V(0, 0.2, -0.29), back: 0.3 });
  headband(s, g, false);
  for (let i = 0; i < 6; i++) {
    s.add(g, ell(0.078 - i * 0.007, 0.064, 0.064 - i * 0.005, 8, 6), i % 2 ? C.hair : C.hairTip,
      { x: i % 2 ? 0.014 : -0.014, y: 0.1 - i * 0.085, z: -0.378 - 0.012 * Math.min(i, 3), rz: i % 2 ? 0.5 : -0.5 });
  }
  // nasada warkocza NAD opaską; sam warkocz zwisa za nią, nie przez nią
  s.add(g, ell(0.064, 0.036, 0.07, 8, 5), C.hair, { y: 0.19, z: -0.33 });
  s.add(g, rbox(0.078, 0.038, 0.072, 0.015), TEAM, { y: -0.39, z: -0.412 });
  tuft(s, g, V(0, -0.4, -0.412), V(0, -1, 0), V(0, 0, -1), 0.11, 0.04, C.hair);
  feather(s, g, V(-0.1, 0.21, -0.29), -0.4, 0.35, 0.36);
  feather(s, g, V(-0.2, 0.18, -0.28), -0.45, 0.8, 0.3);
  return s;
}

// ===========================================================================
// 3. ŁUCZNIK — postawa boczna, pełny naciąg do policzka; długi łuk prosty,
//    kamienny naramiennik łuczniczy, kołczan na plecach, skórzana czapka.
// ===========================================================================
function sculptLucznik(): Sculpt {
  const s = new Sculpt(23);
  const aim = 0.72;
  const d = V(Math.sin(aim), 0, Math.cos(aim)); // kierunek strzału
  const chest = V(-Math.cos(aim), 0, Math.sin(aim));
  const twist = aim - Math.PI / 2;
  leg(s, { sx: 1, knee: [-0.03, 0.14], ankle: [0.0, 0.25], yaw: 0.45, thigh: C.hideLt, shin: C.hideLt });
  leg(s, { sx: -1, knee: [0.0, -0.09], ankle: [-0.02, -0.22], yaw: -0.75, thigh: C.hideLt, shin: C.hideLt });

  const hips = s.grp(s.root, 0, 0, 0, twist * 0.5);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), C.hide, { y: 0.755 });
  raggedSkirt(s, hips, C.hideDk, C.hide, 0.19);
  loincloth(s, hips, 1, 0.34, 0.2);
  belt(s, hips, true);
  pouch(s, hips, 0.215, 0.72, 0.21, 0.4, TEAM);
  knife(s, hips, -0.22, 0.78, 0.23, -0.18);

  const up = s.grp(s.root, 0, 0, 0, twist);
  const { A, B } = torso(s, up);
  // kamizela skórzana (oba barki) ze sznurowaniem
  s.add(up, shell((v) => { const y = 0.82 + 0.4 * v; return [A(y) + 0.026, B(y) + 0.028]; }, 0.82, 1.22, { t: 0.022, N: 36, R: 3, n: 5 }), C.hide, { grain: 0.09 });
  for (const q of [-1, 1]) {
    s.tube(up, [V(q * 0.19, 1.2, B(1.2) + 0.016), V(q * 0.21, 1.315, 0.12), V(q * 0.215, 1.34, 0), V(q * 0.21, 1.315, -0.12), V(q * 0.19, 1.2, -B(1.2) - 0.016)], C.hide,
      { w: 0.085, t: 0.02, seg: 10, rad: 7, c: V(q * 0.19, 1.1, 0) });
    s.tube(up, [V(q * 0.052, 0.86, B(0.86) + 0.035), V(q * 0.06, 1.05, B(1.05) + 0.042), V(q * 0.11, 1.22, B(1.22) + 0.03)], C.hideDk,
      { w: 0.022, t: 0.014, seg: 6, rad: 4, nrm: V(0, 0, 1) });
  }
  for (let i = 0; i < 4; i++) for (const q of [-1, 1]) {
    s.tube(up, [V(-0.052, 0.9 + i * 0.075, B(0.95) + 0.044), V(0.052, 0.9 + i * 0.075 + q * 0.055, B(0.95) + 0.044)], C.sinew,
      { w: 0.008, seg: 1, rad: 4, nrm: V(0, 0, 1) });
  }
  // futrzany kołnierz
  for (let i = 0; i < 26; i++) {
    const th = (i / 26) * Math.PI * 2, n = V(Math.sin(th), 0, Math.cos(th));
    const p = V(n.x * 0.19, 1.335 - 0.035 * Math.max(0, n.z), n.z * 0.15);
    tuft(s, up, p, V(n.x, -0.55, n.z), V(n.x * 0.4, 1, n.z * 0.4), s.rr(0.09, 0.12), 0.042, [C.fur, C.furLt, C.furTip][i % 3]!);
  }
  necklace(s, up, 3, 1.11, B(1.15) + 0.05, true, TEAM);
  // kołczan po przekątnej pleców + strzały z lotkami
  const q = s.grp(up, -0.05, 1.04, -B(1.05) - 0.125);
  q.rotation.z = 0.5;
  s.add(q, cyl(0.095, 0.078, 0.5, 12), TEAM);
  for (const y of [-0.25, -0.04, 0.245]) s.add(q, cyl(0.102, 0.1, 0.045, 12, true), C.strap, { y });
  s.add(q, ell(0.08, 0.04, 0.08, 10, 4, Math.PI / 2), C.hideDk, { y: -0.25, rx: Math.PI });
  s.tube(q, [V(0.108, -0.24, 0), V(0.108, 0.27, 0)], C.woodLt, { w: 0.014, seg: 1, rad: 5, nrm: V(1, 0, 0) });
  for (let i = 0; i < 9; i++) stitch(s, q, 0, -0.2 + i * 0.05, -0.096, i % 2 ? 0.7 : -0.7, 0, C.sinew);
  for (const [x, z, h] of [[-0.045, -0.02, 0.17], [0.0, -0.035, 0.22], [0.046, -0.015, 0.19], [-0.015, 0.03, 0.15], [0.035, 0.035, 0.2]] as [number, number, number][]) {
    s.tube(q, [V(x * 0.7, 0.2, z * 0.7), V(x, 0.25 + h, z)], C.wood, { w: 0.012, seg: 1, rad: 5, nrm: V(0, 0, 1) });
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3;
      const n = V(Math.cos(a), 0, Math.sin(a));
      s.tube(q, [V(x + n.x * 0.018, 0.25 + h - 0.12, z + n.z * 0.018), V(x + n.x * 0.028, 0.25 + h - 0.05, z + n.z * 0.028), V(x + n.x * 0.014, 0.25 + h - 0.005, z + n.z * 0.014)], k ? C.bone : TEAM,
        { w: 0.004, t: 0.019, seg: 3, rad: 4, nrm: n });
    }
  }
  s.tube(up, [V(-0.2, 1.33, -0.16), V(-0.19, 1.37, 0), V(-0.14, 1.25, B(1.25) + 0.035), V(0.05, 1.04, B(1.04) + 0.045), V(0.24, 0.87, B(0.87) + 0.02)], C.strap,
    { w: 0.027, t: 0.012, seg: 16, rad: 4, c: V(0, 1.05, 0) });

  // ręce i łuk
  const rot = (x: number, y: number, z: number): THREE.Vector3 => V(x, y, z).applyAxisAngle(V(0, 1, 0), twist);
  const SL = rot(0.37, 1.23, 0);
  // Duża głowa avatara: linia strzału odsunięta na prawo od twarzy (ku `chest`),
  // inaczej cięciwa przechodziłaby przez policzek.
  const EL = SL.clone().addScaledVector(d, 0.27).addScaledVector(chest, 0.09).add(V(0, 0.01, 0));
  const HL = SL.clone().addScaledVector(d, 0.55).addScaledVector(chest, 0.2).add(V(0, 0.09, 0));
  const fa = arm(s, SL, EL, HL, chest.clone());
  // naramiennik łuczniczy: płytka łupkowa na dwóch rzemieniach
  {
    const L = EL.distanceTo(HL);
    for (const y of [L - 0.25, L - 0.11]) s.add(fa, rbox(0.215, 0.032, 0.228, 0.015), C.strap, { y });
    s.add(fa, rbox(0.11, 0.21, 0.05, 0.022, { k: 2 }), C.stoneDk, { y: L - 0.18, z: 0.11, grain: 0.1 });
    for (const [x, y] of [[-0.03, -0.075], [0.03, -0.075], [-0.03, 0.075], [0.03, 0.075]] as [number, number][]) {
      s.add(fa, ell(0.01, 0.01, 0.008, 6, 4), C.bone, { x, y: L - 0.18 + y, z: 0.137, detail: true });
    }
  }
  const bowUp = V(0, 1, 0);
  const fl = s.frame(s.root, HL, HL.clone().add(bowUp), d);
  fist(s, fl, 1);
  const HALF = 0.76;
  const bowPt = (t: number): THREE.Vector3 => HL.clone().addScaledVector(bowUp, t * HALF).addScaledVector(d, -0.27 * t * t + 0.03 * Math.pow(Math.abs(t), 6));
  const bowPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) bowPts.push(bowPt(-1 + i / 6));
  s.tube(s.root, bowPts, C.woodLt, {
    w: 0.043, t: 0.023, seg: 28, rad: 7, nrm: d,
    taper: (u) => { const t = Math.abs(u * 2 - 1); return t < 0.16 ? 0.78 : 1.0 - 0.55 * Math.pow((t - 0.16) / 0.84, 1.5); },
  });
  s.tube(s.root, [bowPt(-0.14), bowPt(0), bowPt(0.14)], C.strap, { w: 0.042, t: 0.042, seg: 4, rad: 8, nrm: d });
  for (const t of [-0.55, 0.55]) s.tube(s.root, [bowPt(t - 0.035), bowPt(t + 0.035)], TEAM, { w: 0.043, t: 0.032, seg: 2, rad: 8, nrm: d });
  for (const t of [-0.17, 0.17]) s.tube(s.root, [bowPt(t - 0.022), bowPt(t + 0.022)], C.sinew, { w: 0.043, t: 0.032, seg: 2, rad: 8, nrm: d });
  for (const t of [-1, 1]) s.tube(s.root, [bowPt(t * 0.93), bowPt(t * 1.015)], C.bone, { w: 0.022, t: 0.018, seg: 2, rad: 6, nrm: d });

  const SR = rot(-0.37, 1.23, 0);
  const anchor = chest.clone().multiplyScalar(0.375).addScaledVector(d, -0.05).add(V(0, 1.385, 0));
  const ER = SR.clone().addScaledVector(chest, 0.2).addScaledVector(d, -0.16).add(V(0, 0.1, 0));
  const hand = anchor.clone().addScaledVector(d, -0.055);
  arm(s, SR, ER, hand.clone().addScaledVector(d, -0.02), V(0, 1, 0), { bracer: C.hideDk });
  // dłoń ciągnąca: zwarta pięść, palce zaczepione o cięciwę
  const fr = s.frame(s.root, hand, hand.clone().add(bowUp), d);
  s.add(fr, rbox(0.13, 0.165, 0.13, 0.05, { k: 2 }), C.skin);
  for (let i = 0; i < 3; i++) s.add(fr, rbox(0.125, 0.046, 0.065, 0.022), C.skin, { x: -0.006, y: 0.048 - i * 0.048, z: 0.055 });
  // cięciwa ze ścięgna (V) i strzała z grotem
  for (const t of [-0.97, 0.97]) s.tube(s.root, [bowPt(t), anchor], C.sinew, { w: 0.0085, seg: 1, rad: 4, nrm: chest });
  const aDir = HL.clone().add(V(0, 0.115, 0)).addScaledVector(chest, 0.052).sub(anchor).normalize();
  const tip = anchor.clone().addScaledVector(aDir, anchor.distanceTo(HL) + 0.2);
  s.tube(s.root, [anchor.clone().addScaledVector(aDir, -0.01), tip], C.wood, { w: 0.015, seg: 1, rad: 6, nrm: chest });
  const ar = s.frame(s.root, tip, tip.clone().add(aDir), chest);
  s.add(ar, cone(0.047, 0.15, 4), C.stone, { y: 0.07, s: [1, 1, 0.45], grain: 0.15 });
  s.add(ar, cyl(0.022, 0.022, 0.05, 6, true), C.sinew, { y: -0.01 });
  const af = s.frame(s.root, anchor, anchor.clone().add(aDir), chest);
  for (let k = 0; k < 3; k++) {
    const a = (k * Math.PI * 2) / 3 + 0.4;
    const n = V(Math.cos(a), 0, Math.sin(a));
    s.tube(af, [V(n.x * 0.018, 0.04, n.z * 0.018), V(n.x * 0.045, 0.09, n.z * 0.045), V(n.x * 0.018, 0.18, n.z * 0.018)], k ? C.bone : TEAM,
      { w: 0.004, t: 0.024, seg: 4, rad: 4, nrm: n });
  }

  // głowa zwrócona w cel; skórzana czapka z opaską, nausznikami i piórem
  const g = head(s, { yaw: aim, beard: 'short', mouth: 'calm' });
  g.position.addScaledVector(chest, -0.06);
  hair(s, g, { gather: V(0, -0.02, -0.33), back: 0.34, top: false });
  s.add(g, ell(0.318, 0.215, 0.3, 18, 7, Math.PI / 2), C.hideDk, { y: 0.15, grain: 0.08 });
  s.add(g, shell((v) => [0.322, 0.305, 0.006 * Math.sin(v * Math.PI)], 0.14, 0.215, { t: 0.04, N: 32, n: 3 }), TEAM);
  for (let i = 0; i < 4; i++) {
    const th = (i / 4) * Math.PI * 2 + Math.PI / 4;
    s.tube(g, [V(Math.sin(th) * 0.31, 0.21, Math.cos(th) * 0.29), V(Math.sin(th) * 0.235, 0.32, Math.cos(th) * 0.222), V(0, 0.37, 0)], C.strap,
      { w: 0.012, t: 0.008, seg: 8, rad: 4, c: V(0, 0.15, 0) });
  }
  s.add(g, ell(0.04, 0.035, 0.04, 8, 5), C.bone, { y: 0.372 });
  for (const sx of [-1, 1]) {
    s.add(g, rbox(0.05, 0.22, 0.17, 0.024, { def: (v) => { if (v.y < 0) v.z *= 1 + v.y * 2.4; } }), C.hideDk, { x: sx * 0.312, y: 0.05, z: -0.05, rz: sx * 0.07 });
    s.tube(g, [V(sx * 0.315, -0.055, -0.05), V(sx * 0.3, -0.16, 0.02), V(sx * 0.27, -0.25, 0.08)], C.strap, { w: 0.012, t: 0.008, seg: 6, rad: 4, c: V(0, -0.1, 0), detail: true });
  }
  feather(s, g, V(0.27, 0.2, -0.14), -0.55, -0.5, 0.34);
  return s;
}

// ===========================================================================
// 4. ZWIADOWCA — „Ötzi” w marszu: lewa dłoń nad oczami, prawa na rozwidlonym
//    kiju, czapa niedźwiedzia, płaszcz z trawy, nosidło z leszczyny, chusta.
//    BEZ broni ofensywnej.
// ===========================================================================
function sculptZwiadowca(): Sculpt {
  const s = new Sculpt(31);
  leg(s, { sx: 1, knee: [0.01, 0.19], ankle: [0.01, 0.24], yaw: 0.14, thigh: C.hideLt, shin: C.hideDk, cover: 'legging' });
  leg(s, { sx: -1, knee: [-0.01, -0.09], ankle: [-0.01, -0.25], yaw: -0.3, thigh: C.hideLt, shin: C.hideDk, cover: 'legging' });

  const hips = s.grp(s.root, 0, 0, 0, 0.04);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), C.hide, { y: 0.755 });
  raggedSkirt(s, hips, C.hide, C.hideDk, 0.2);
  belt(s, hips, true);
  loincloth(s, hips, 1, 0.3, 0.17);
  pouch(s, hips, 0.21, 0.72, 0.24, 0.3, TEAM);
  knife(s, hips, -0.215, 0.79, 0.235, -0.2);
  s.tube(hips, [V(-0.11, 0.78, 0.23), V(-0.125, 0.7, 0.262), V(-0.12, 0.64, 0.268)], C.strap, { w: 0.01, seg: 6, rad: 4, nrm: V(0, 0, 1), detail: true });
  s.add(hips, ell(0.04, 0.052, 0.032, 8, 5), C.linen, { x: -0.12, y: 0.61, z: 0.268 });

  const up = s.grp(s.root, 0, 0, 0, 0.08);
  const { A, B } = torso(s, up);
  // kaftan z pionowych pasów skóry [Ötzi]
  s.add(up, shell((v) => { const y = 0.82 + 0.42 * v; return [A(y) + 0.024, B(y) + 0.026]; }, 0.82, 1.24, { t: 0.022, N: 36, R: 3, n: 5 }), C.hideLt, { grain: 0.08 });
  for (const x of [-0.16, 0, 0.16]) for (const q of [1, -1]) {
    s.tube(up, [V(x * 0.92, 0.84, q * (B(0.84) + 0.022)), V(x, 1.04, q * (B(1.04) + 0.028)), V(x, 1.22, q * (B(1.22) + 0.022))], x === 0 ? C.strap : C.hideDk,
      { w: x === 0 ? 0.012 : 0.042, t: 0.012, seg: 6, rad: 5, nrm: V(0, 0, q) });
  }
  for (let i = 0; i < 5; i++) for (const x of [-0.08, 0.08]) stitch(s, up, x, 0.9 + i * 0.065, B(0.95) + 0.036, i % 2 ? 1.1 : -1.1, 0, C.sinew);
  for (const q of [-1, 1]) {
    s.tube(up, [V(q * 0.19, 1.2, B(1.2) + 0.016), V(q * 0.21, 1.315, 0.12), V(q * 0.215, 1.342, 0), V(q * 0.2, 1.315, -0.12), V(q * 0.19, 1.2, -B(1.2) - 0.016)], C.hideLt,
      { w: 0.09, t: 0.02, seg: 10, rad: 7, c: V(q * 0.19, 1.1, 0) });
    // szelki nosidła
    s.tube(up, [V(q * 0.2, 0.93, B(0.93) + 0.028), V(q * 0.19, 1.18, B(1.18) + 0.042), V(q * 0.2, 1.37, 0.05), V(q * 0.19, 1.3, -0.2)], C.strap,
      { w: 0.028, t: 0.012, seg: 14, rad: 4, c: V(q * 0.19, 1.08, 0) });
  }
  // chusta w barwie gracza
  s.add(up, shell((v) => [0.205 - 0.03 * v, 0.17 - 0.02 * v, 0.012 * Math.sin(v * Math.PI * 2)], 1.3, 1.385, { t: 0.05, N: 24, n: 2.4 }), TEAM);
  s.add(up, prism([[-0.15, 0], [0.15, 0], [0.012, -0.21]], 0.024), TEAM, { y: 1.325, z: B(1.3) + 0.018, rx: -0.07 });
  s.add(up, rbox(0.07, 0.05, 0.04, 0.02), TEAM_DK, { y: 1.312, z: B(1.3) + 0.045 });
  necklace(s, up, 1, 0.96, B(1.0) + 0.048, true, C.bone);

  // płaszcz z trawy — źdźbła z barków, plecy i boki
  const strand = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, col: Col, w: number): void => {
    s.tube(up, [V(x0, y0, z0), V(((x0 + x1) / 2) * 1.04, (y0 + y1) / 2, z1 * 0.92 + z0 * 0.08), V(x1, y1, z1)], col,
      { w, t: 0.014, seg: 4, rad: 4, nrm: V(x1 * 0.8, 0, z1 < 0 ? -1 : 1), taper: (u) => 1 - 0.7 * Math.pow(u, 2.5) });
  };
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 15; i++) {
      const f = (i - 7) / 7;
      strand(f * 0.27, 1.32 - r * 0.01, -0.17 - r * 0.025, f * 0.37 + s.rr(-0.012, 0.012), (r ? 0.95 : 0.68) + s.rr(-0.05, 0.05) + Math.abs(f) * 0.05, -0.245 - r * 0.045,
        (i + r) % 3 === 0 ? C.grassDk : C.grass, 0.036);
    }
  }
  for (const q of [-1, 1]) for (let i = 0; i < 6; i++) {
    const z = 0.08 - i * 0.046;
    strand(q * 0.29, 1.335, z * 0.6, q * (0.47 + s.rr(-0.01, 0.015)), 1.04 + s.rr(-0.05, 0.04) - (i > 2 ? 0.1 : 0), z, i % 3 === 0 ? C.grassDk : C.grass, 0.032);
  }
  s.tube(up, [V(-0.33, 1.3, 0.1), V(-0.26, 1.36, -0.1), V(0, 1.34, -0.2), V(0.26, 1.36, -0.1), V(0.33, 1.3, 0.1)], C.grassDk,
    { w: 0.035, seg: 16, rad: 6, c: V(0, 1.2, 0) });

  // nosidło z leszczyny z tobołkiem, zwiniętą matą i kubkiem z kory
  const pk = s.grp(up, 0, 0, -0.37);
  for (const q of [-1, 1]) {
    s.tube(pk, [V(q * 0.2, 0.72, 0), V(q * 0.21, 1.2, -0.01), V(q * 0.17, 1.46, 0.01), V(q * 0.06, 1.53, 0.02), V(0, 1.535, 0.02)], C.woodLt,
      { w: 0.024, seg: 14, rad: 6, nrm: V(0, 0, 1) });
  }
  for (const y of [0.78, 1.0, 1.34]) s.tube(pk, [V(-0.24, y, 0), V(0.24, y, 0)], C.woodLt, { w: 0.02, seg: 1, rad: 6, nrm: V(0, 0, 1) });
  s.add(pk, rbox(0.34, 0.3, 0.17, 0.07, { k: 2 }), C.furTip, { y: 1.0, z: -0.09, grain: 0.14 });
  for (const x of [-0.085, 0.085]) s.add(pk, rbox(0.03, 0.312, 0.186, 0.013), C.strap, { x, y: 1.0, z: -0.09 });
  for (let i = 0; i < 9; i++) tuft(s, pk, V(-0.14 + i * 0.035, 0.87, -0.15), V(s.rr(-0.2, 0.2), -1, -0.1), V(0, 0, -1), s.rr(0.08, 0.12), 0.032, i % 2 ? C.furLt : C.furTip, true);
  s.add(pk, cyl(0.082, 0.082, 0.48, 12), C.grass, { y: 1.235, z: -0.06, rz: Math.PI / 2, grain: 0.12 });
  for (const q of [-1, 1]) {
    s.add(pk, ell(0.078, 0.078, 0.03, 10, 5), C.grassDk, { x: q * 0.24, y: 1.235, z: -0.06, ry: Math.PI / 2 });
    s.add(pk, cyl(0.09, 0.09, 0.07, 12, true), TEAM, { x: q * 0.13, y: 1.235, z: -0.06, rz: Math.PI / 2 });
  }
  s.add(pk, cyl(0.06, 0.05, 0.14, 10), C.hideDk, { x: 0.23, y: 0.84, z: -0.07 });
  s.add(pk, cyl(0.064, 0.064, 0.025, 10, true), C.linen, { x: 0.23, y: 0.9, z: -0.07, detail: true });

  // lewa ręka: dłoń nad oczami
  const SL = V(0.4, 1.22, 0.02);
  const EL = V(0.62, 1.4, 0.19);
  const HL = V(0.335, 1.665, 0.35);
  arm(s, SL, EL, HL, V(-0.2, 0.2, 1), { upper: C.hideLt, bracer: C.hideDk });
  const hand = s.frame(s.root, HL, V(0.1, 1.755, 0.41), V(0, 1, -0.25)); // +y wzdłuż palców, +z góra
  s.add(hand, rbox(0.17, 0.17, 0.066, 0.03), C.skin, { y: 0.06 });
  for (let i = 0; i < 4; i++) s.add(hand, rbox(0.04, 0.13, 0.055, 0.019), C.skin, { x: -0.063 + i * 0.042, y: 0.18 });
  s.add(hand, rbox(0.05, 0.11, 0.055, 0.023), C.skin, { x: 0.1, y: 0.08, z: -0.015, rz: -0.55 });

  // prawa ręka: kij
  const SR = V(-0.4, 1.21, 0.02);
  const ER = SR.clone().addScaledVector(V(-0.62, -0.74, 0.14).normalize(), 0.29);
  const HR_ = ER.clone().addScaledVector(V(-0.04, -0.04, 1).normalize(), 0.31);
  arm(s, SR, ER, HR_, V(0.6, 0.3, 0.3), { upper: C.hideLt, bracer: C.hideDk });
  const st = s.frame(s.root, HR_, HR_.clone().add(V(0, 1, 0)), V(0.12, 0, 1));
  fist(s, st, 1);
  const y0 = -HR_.y + 0.02, y1 = 1.88 - HR_.y;
  s.tube(st, [V(0, y0, 0), V(0.012, y0 * 0.45, 0), V(0, 0, 0), V(-0.012, y1 * 0.55, 0), V(0.004, y1, 0)], C.wood,
    { w: 0.033, seg: 18, rad: 8, nrm: V(0, 0, 1) });
  for (const q of [-1, 1]) {
    s.tube(st, [V(0.004, y1 - 0.03, 0), V(q * 0.065, y1 + 0.07, 0), V(q * 0.085, y1 + 0.2, 0)], C.wood,
      { w: 0.028, seg: 7, rad: 6, nrm: V(0, 0, 1), taper: (u) => 1 - 0.55 * u });
  }
  for (let i = 0; i < 4; i++) s.add(st, cyl(0.042, 0.042, 0.024, 8, true), i % 2 ? C.strap : TEAM, { y: y1 - 0.14 + i * 0.027 });
  for (let k = 0; k < 2; k++) {
    s.tube(st, [V(0, y1 - 0.12, 0.03), V(k ? 0.05 : -0.03, y1 - 0.24, 0.06), V(k ? 0.06 : -0.045, y1 - 0.37, 0.065)], k ? TEAM : C.bone,
      { w: 0.028, t: 0.007, seg: 6, rad: 4, nrm: V(0, 0, 1), taper: leaf });
  }
  s.add(st, cone(0.034, 0.08, 6), C.bone, { y: y0 + 0.02, rx: Math.PI });

  // głowa: czapa niedźwiedzia z uszami i paskiem pod brodą
  const g = head(s, { yaw: 0.1, beard: 'full', mouth: 'calm', angry: false });
  hair(s, g, { gather: V(0, -0.05, -0.33), back: 0.36, top: false });
  s.add(g, ell(0.32, 0.25, 0.302, 18, 8, Math.PI / 2), C.fur, { y: 0.15, grain: 0.16 });
  s.add(g, shell((v) => [0.332, 0.314, 0.02 * Math.sin(v * Math.PI)], 0.14, 0.23, { t: 0.06, N: 32, n: 3 }), C.furLt, { grain: 0.15 });
  for (let r = 0; r < 3; r++) {
    const ph = [1.05, 0.68, 0.32][r]!, cnt = [15, 11, 6][r]!;
    for (let i = 0; i < cnt; i++) {
      const th = ((i + (r % 2) * 0.5) / cnt) * Math.PI * 2;
      const o = V(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th));
      const p = V(o.x * 0.31, 0.15 + o.y * 0.24, o.z * 0.29);
      tuft(s, g, p, V(o.x * 0.5, -0.8 * Math.sin(ph), o.z * 0.5), o.clone().normalize(), s.rr(0.085, 0.115), 0.042, [C.fur, C.furLt, C.hideDk][(i + r) % 3]!);
    }
  }
  for (const q of [-1, 1]) {
    s.add(g, ell(0.075, 0.08, 0.042, 10, 6), C.fur, { x: q * 0.2, y: 0.36, z: -0.02 });
    s.add(g, ell(0.042, 0.047, 0.02, 8, 5), C.furTip, { x: q * 0.2, y: 0.357, z: 0.02 });
    // pasek idzie PO włosach (kosmyki sięgają tu promienia ok. 0.35), nie przez nie
    s.tube(g, [V(q * 0.327, 0.15, 0.02), V(q * 0.352, 0.02, 0.05), V(q * 0.345, -0.11, 0.1), V(q * 0.245, -0.27, 0.2), V(0, -0.335, 0.24)], C.strap,
      { w: 0.016, t: 0.01, seg: 12, rad: 4, c: V(0, -0.05, 0) });
  }
  s.add(g, rbox(0.075, 0.062, 0.04, 0.018), TEAM, { y: 0.185, z: 0.326 });
  return s;
}

// ── buildery ────────────────────────────────────────────────────────────────

const cache = new Map<string, Baked>();

function unit(key: string, sculpt: () => Sculpt, ownerColor: number): THREE.Group {
  let b = cache.get(key);
  if (!b) { b = bake(sculpt); cache.set(key, b); }
  const g = buildToken(b, ownerColor);
  g.name = key;
  return g;
}

export function buildWojownikOpus5(ownerColor_: number): THREE.Group {
  return unit('kamien-wojownik', sculptWojownik, ownerColor_);
}

export function buildOszczepnikOpus5(ownerColor_: number): THREE.Group {
  return unit('kamien-oszczepnik', sculptOszczepnik, ownerColor_);
}

export function buildLucznikOpus5(ownerColor_: number): THREE.Group {
  return unit('kamien-lucznik', sculptLucznik, ownerColor_);
}

export function buildZwiadowcaOpus5(ownerColor_: number): THREE.Group {
  return unit('kamien-zwiadowca', sculptZwiadowca, ownerColor_);
}

/** Zwolnienie WSZYSTKICH wspólnych geometrii modułu (konwencja disposeUnitGeometries). */
export function disposeKamienBazoweOpus5Geometries(): void {
  for (const b of cache.values()) { b.body.dispose(); b.team.dispose(); }
  cache.clear();
}

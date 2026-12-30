/**
 * braz-lucznik-nubijski-opus5.ts — ŁUCZNIK NUBIJSKI (Nubian Archer), jednostka
 * specjalna Egiptu EPOKI BRĄZU (units.json: „Łucznik nubijski", Epoka=Brąz,
 * Kultura=Egipt, W zamian za=Łucznik).
 * R-WEB-GRAFIKA-BRAZ-20261230-G2: przebudowa w stylu avatara Roblox (wzorzec:
 * łucznicy epoki kamienia z F1041) — bryły z kamien-ksztalty-g3.ts (tylko
 * import, plik wspólny bez zmian).
 * ---------------------------------------------------------------------------
 * Drop-in:
 *   buildNubianArcherOpus5(ownerColor) : THREE.Group
 *   (wpięcie: units.ts — dispatch 'lucznik nubijski' / 'nubian archer')
 *
 * Konwencje: PRZODEM do +Z, stopy na y = 0, lewa ręka = +X, korzeń w skali 1,
 * kolor w wierzchołkach (żeton = 4 meshe scalone w builderze), geometrie w
 * cache modułu (perTokenGeos puste). Poza pełnego naciągu i punkty GRIP/NOCK
 * jak u łuczników z epoki kamienia (spójność rodziny łuczników).
 *
 * KOLOR GRACZA: szarfa na biodrach z końcami + lotki strzał (na cięciwie
 * i w kołczanie).
 *
 * ===========================================================================
 * ZGODNOŚĆ HISTORYCZNA — DECYZJE I UZASADNIENIA
 * ===========================================================================
 * Ramy: Nubia/Kusz („Ta-Seti" = „Kraina Łuku"); wzorzec ikonograficzny —
 * model „40 łuczników nubijskich" z grobowca Mesehtiego w Asjut (Średnie
 * Państwo): ciemna karnacja, przepaski biodrowe, łuki wyższe od sylwetki.
 *
 * N1. ŁUK DŁUGI, PROSTY (self bow) — od ziemi do ponad głowę, profil płynny,
 *     bez „podwójnie wypukłego" wygięcia łuku egipskiego.
 * N2. GROT BRĄZOWY — jedyny metal w modelu.
 * N3. KARNACJA wyraźnie ciemniejsza niż u pozostałych modeli.
 * N4. PRZEPASKA BIODROWA ZE SKÓRY z frędzlami i węzłem na boku (nie len).
 * N5. JEDNO PIÓRO STRUSIA pionowo w skórzanej opasce; krótkie kręcone włosy,
 *     bez brody.
 * N6. KOŁCZAN SKÓRZANY na plecach, rzemień przez pierś.
 * N7. KARWASZ na lewym (łukowym) przedramieniu.
 * N8. MAŁA TARCZA ze skóry bydlęcej przewieszona nisko na plecach.
 * N9. BOSE STOPY.
 * N10. BEZ innego metalu, zbroi, nemesu i oznak rangi.
 */

import * as THREE from 'three';
import {
  G3Model, ShapeCache, OWNER, OWNER_DK, arm, ell, elbowIK, face, fist, leg, loft, onTorso, plate, rbox,
  shavedDome, sweep, torso, torus, vec, type P3, type Tint, type Torso,
} from './kamien-ksztalty-g3';

const CACHE = new ShapeCache();

// ── paleta ─────────────────────────────────────────────────────────────────
const NB_SKIN        = 0x74462a;   // bardzo ciemna karnacja (N3)
const NB_SKIN_DK     = 0x4c2b19;
const NB_HIDE        = 0xb48c58;   // skórzana przepaska
const NB_HIDE_DK     = 0x7c5c36;
const NB_FRINGE      = 0x5a3f24;
const NB_LEATHER     = 0x7a532c;   // kołczan / karwasz / rzemienie
const NB_LEATHER_DK  = 0x4a331b;
const NB_HEADBAND    = 0x5a3a1c;
const NB_HAIR        = 0x1c120b;
const NB_HAIR_LT     = 0x35231a;
const NB_WOOD_BOW    = 0x7a5229;
const NB_WOOD_LT     = 0xab7a42;
const NB_WOOD_SHAFT  = 0xb08a55;
const NB_STRING      = 0xf0e8d2;
const NB_SINEW       = 0xd8cba8;
const NB_BONE        = 0xeae0c8;
const NB_FEATHER     = 0xf0ead8;
const NB_FEATHER_DK  = 0x7c6a52;
const NB_SHIELD      = 0x8a3a26;
const NB_SHIELD_DK   = 0x5a2416;
const NB_SHIELD_SPOT = 0xd8c4a0;
const NB_BRONZE      = 0xd0953f;   // JEDYNY metal — grot strzały (N2)

// ── wymiary sylwetki (j.a.) ────────────────────────────────────────────────
const HEAD_Y = 1.72;
const TORSO_YAW = -0.32;
const HEAD_YAW = 0.5;
const AIM = new THREE.Vector3(0.9, 0, 0.436).normalize();
const NOCK: P3 = [-0.1, 1.25, 0.37];
const GRIP: P3 = [0.69, 1.16, 0.55];

const TORSO_NB: Torso = [[0.8, 0.232, 0.15], [0.94, 0.234, 0.153], [1.1, 0.272, 0.168], [1.25, 0.31, 0.176], [1.34, 0.298, 0.166], [1.385, 0.248, 0.138]];

/** Ramiona w naciągu: lewa pięść na majdanie, prawa na osadzie strzały. */
function drawArms(m: G3Model, skin: number, skinDk: number): { left: { fore: THREE.Group; len: number }; right: { fore: THREE.Group; len: number } } {
  const c = Math.cos(TORSO_YAW), s = Math.sin(TORSO_YAW);
  const SL = new THREE.Vector3(0.385 * c, 1.29, -0.385 * s);
  const SR = new THREE.Vector3(-0.385 * c, 1.29, 0.385 * s);
  const G = vec(GRIP);
  const dirL = G.clone().sub(SL).setY(0).normalize();
  const HL = G.clone().addScaledVector(dirL, -0.075);
  const EL = elbowIK(SL, HL, [0.6, -0.8, 0.1], 0.3, 0.29);
  const left = arm(m, m.body, SL, EL, HL, skin);
  const fl = m.group(m.body, G.x, G.y, G.z, Math.atan2(dirL.x, dirL.z));
  fist(m, fl, skin, skinDk, -1);
  const N = vec(NOCK);
  const handR = N.clone().add(new THREE.Vector3(-0.01, -0.035, -0.005));
  const HR = handR.clone().add(new THREE.Vector3(-0.07, 0, -0.035));
  const ER = elbowIK(SR, HR, [-1, 0.45, -0.25], 0.3, 0.27);
  const right = arm(m, m.body, SR, ER, HR, skin);
  const dirR = handR.clone().sub(ER).setY(0).normalize();
  const fr = m.group(m.body, handR.x, handR.y, handR.z, Math.atan2(dirR.x, dirR.z));
  fist(m, fr, skin, skinDk, 1);
  return { left, right };
}

/** Karwasz łuczniczy na lewym przedramieniu. */
function bracer(m: G3Model, fore: THREE.Group, len: number): void {
  const a = +(len * 0.2).toFixed(3), b = +(len * 0.86).toFixed(3);
  m.add(fore, loft([[a, 0.096, 0.096], [(a + b) / 2, 0.104, 0.104], [b, 0.095, 0.095]], { n: 24, exp: 2.8 }), NB_LEATHER_DK);
  for (const y of [a + 0.012, b - 0.012]) m.add(fore, loft([[y - 0.012, 0.108, 0.108], [y + 0.012, 0.108, 0.108]], { n: 24, exp: 2.8 }), NB_LEATHER);
  for (let i = 0; i < 3; i++) {
    const y = a + 0.04 + i * (b - a - 0.08) / 2;
    for (const s of [-1, 1]) m.add(fore, rbox(0.085, 0.013, 0.013, 0.005, 2), NB_SINEW, 0, y, 0.104, 0, 0, s * 0.5);
  }
}

/** Lotki (3 chorągiewki koloru gracza) na drzewcu od punktu `at` wzdłuż `dir`. */
function fletching(m: G3Model, parent: THREE.Object3D, at: THREE.Vector3, dir: THREE.Vector3, len: number): void {
  for (let k = 0; k < 3; k++) {
    const vane = plate([[0, 0], [0.054, 0.022], [0.054, len * 0.7], [0.012, len], [0, len]], 0.008, 0.002);
    m.aim(parent, vane, k === 2 ? OWNER_DK : OWNER, at, dir, (k / 3) * Math.PI * 2);
  }
}

/** Długi prosty self bow: łęczysko po profilu [wysokość, wychylenie ku celowi]. */
function bow(m: G3Model): void {
  const G = vec(GRIP);
  const profile: readonly (readonly [number, number])[] = [
    [-1.11, -0.245], [-0.86, -0.14], [-0.56, -0.058], [-0.28, -0.014], [0, 0],
    [0.28, -0.014], [0.56, -0.058], [0.86, -0.14], [1.15, -0.26],
  ];
  const at = (p: readonly [number, number]): P3 => [
    +(G.x + AIM.x * p[1]).toFixed(3), +(G.y + p[0]).toFixed(3), +(G.z + AIM.z * p[1]).toFixed(3),
  ];
  const pts = profile.map(at);
  const side: P3 = [-AIM.z, 0, AIM.x];
  const wMax = 0.047;
  m.add(m.body, sweep(pts, { w: wMax * 0.82, t: wMax, seg: 32, rad: 8, nrm: side, taper: [0.42, 0.66, 0.88, 1, 1.08, 1, 0.88, 0.66, 0.42] }), NB_WOOD_BOW);
  // jaśniejsza słój-linia na grzbiecie
  m.add(m.body, sweep(profile.map((p) => at([p[0] * 0.95, p[1] + wMax * 0.74])), { w: wMax * 0.28, t: wMax * 0.28, seg: 24, rad: 4, nrm: side, taper: [0.3, 1, 1, 1, 1, 1, 0.3] }), NB_WOOD_LT);
  // majdan: owijka skórzana
  for (let i = 0; i < 6; i++) {
    const y = -0.13 + i * 0.052;
    if (Math.abs(y) < 0.085) continue;
    m.add(m.body, torus(wMax * 1.06, 0.015, 5, 14), i % 2 ? NB_LEATHER : NB_LEATHER_DK, G.x, G.y + y, G.z, Math.PI / 2);
  }
  // wzmocnienia ścięgnem na ramionach
  for (const y of [-0.62, -0.58, 0.58, 0.62]) {
    const bend = -0.064 - (Math.abs(y) - 0.56) * 0.27;
    m.add(m.body, torus(wMax * 0.82, 0.009, 4, 12), NB_SINEW, G.x + AIM.x * bend, G.y + y, G.z + AIM.z * bend, Math.PI / 2);
  }
  const tips = [pts[0]!, pts[pts.length - 1]!];
  for (const [i, t] of tips.entries()) {
    const sgn = i === 0 ? -1 : 1;
    m.add(m.body, ell(0.026, 0.042, 0.026, 8, 6), NB_BONE, t[0], t[1], t[2]);
    for (const k of [0.052, 0.082]) m.add(m.body, torus(wMax * 0.55, 0.01, 4, 10), NB_SINEW, t[0] + AIM.x * k * 0.3, t[1] - sgn * k, t[2] + AIM.z * k * 0.3, Math.PI / 2);
    m.rod(m.body, vec(t), vec(NOCK), 0.0085, 0.0085, NB_STRING, 5);
  }
}

/** Strzała na cięciwie: drzewce, oplot, BRĄZOWY grot liściasty, lotki. */
function nockedArrow(m: G3Model): void {
  const N = vec(NOCK);
  const side = new THREE.Vector3(-AIM.z, 0, AIM.x);
  const rest = vec(GRIP).add(new THREE.Vector3(0, 0.115, 0)).addScaledVector(side, 0.062);
  const dir = rest.clone().sub(N).normalize();
  const end = rest.clone().addScaledVector(dir, 0.2);
  m.rod(m.body, N, end, 0.016, 0.016, NB_WOOD_SHAFT, 6);
  m.aim(m.body, ell(0.022, 0.028, 0.022, 8, 6), NB_LEATHER_DK, N, dir);
  for (const k of [-0.035, -0.012]) m.aim(m.body, rbox(0.042, 0.016, 0.042, 0.008, 2), NB_SINEW, end.clone().addScaledVector(dir, k), dir);
  const blade = plate([[-0.018, 0], [0.018, 0], [0.058, 0.07], [0, 0.19], [-0.058, 0.07]], 0.02, 0.006);
  m.aim(m.body, blade, { metal: NB_BRONZE }, end, dir, Math.PI / 2);
  m.aim(m.body, rbox(0.02, 0.13, 0.028, 0.008, 2), { metal: NB_BRONZE }, end.clone().addScaledVector(dir, 0.07), dir);
  fletching(m, m.body, N.clone().addScaledVector(dir, 0.07), dir, 0.16);
}

/** Kołczan na plecach (układ tułowia) + rzemień przez pierś i plecy. */
function quiver(m: G3Model, up: THREE.Object3D): void {
  const B = new THREE.Vector3(0.11, 1.12, -0.31);
  const T = new THREE.Vector3(-0.25, 1.45, -0.33);
  const dir = T.clone().sub(B).normalize();
  m.rod(up, B, T, 0.078, 0.098, NB_LEATHER, 14);
  m.aim(up, ell(0.08, 0.048, 0.08, 12, 8), NB_LEATHER_DK, B, dir);
  const along = (k: number): THREE.Vector3 => B.clone().lerp(T, k);
  for (const [k, r, tint] of [[0.08, 0.086, NB_LEATHER_DK], [0.5, 0.092, NB_HIDE], [0.98, 0.1, NB_LEATHER_DK]] as [number, number, Tint][]) {
    m.aim(up, loft([[-0.022, r, r], [0.022, r, r]], { n: 20, exp: 2, t: 0.016 }), tint, along(k), dir);
  }
  for (let i = 0; i < 5; i++) {
    const p = along(0.18 + i * 0.13);
    m.aim(up, rbox(0.045, 0.011, 0.012, 0.004, 2), NB_SINEW, p.add(new THREE.Vector3(0, 0, -(0.082 + i * 0.004) - 0.004)), dir, i % 2 ? 0.45 : -0.45);
  }
  for (const [ox, oz, l] of [[-0.045, 0.0, 0.25], [0.0, -0.04, 0.29], [0.045, 0.0, 0.22], [-0.01, 0.038, 0.27]] as [number, number, number][]) {
    const base = T.clone().add(new THREE.Vector3(ox * 0.8, ox * 0.65, oz));
    const tip = base.clone().addScaledVector(dir, l);
    m.rod(up, base.clone().addScaledVector(dir, -0.08), tip, 0.014, 0.014, NB_WOOD_SHAFT, 5);
    fletching(m, up, base.clone().addScaledVector(dir, l - 0.14), dir, 0.13);
    m.aim(up, ell(0.018, 0.022, 0.018, 6, 5), NB_BONE, tip, dir);
  }
  // rzemień: prawy bark → lewe biodro (przód i tył)
  for (const side of [1, -1] as const) {
    const pts: P3[] = [[-0.2, 1.402, side * 0.075]];
    for (let i = 0; i <= 6; i++) {
      const k = i / 6;
      pts.push(onTorso(TORSO_NB, -0.185 + 0.39 * k, 1.355 - 0.385 * k, side, 0.032 - 0.01 * k));
    }
    m.add(up, sweep(pts, { w: 0.03, t: 0.012, seg: 20, rad: 6, c: [0, 1.15, 0] }), NB_LEATHER_DK);
    const toggle = onTorso(TORSO_NB, -0.035, 1.218, side, 0.048);
    m.add(up, rbox(0.072, 0.032, 0.026, 0.012, 3), NB_BONE, ...toggle, 0, 0, -0.77 * side);
  }
}

/** Mała tarcza z bydlęcej skóry, przewieszona nisko na plecach (N8). */
function shield(m: G3Model, up: THREE.Object3D): void {
  const g = m.group(up, 0.075, 0.84, -0.335, 0, 0.06, -0.14);
  const outline: [number, number][] = [[-0.17, -0.2], [-0.11, -0.25], [0.11, -0.25], [0.17, -0.2], [0.195, 0.04], [0.15, 0.17], [0.07, 0.235], [0, 0.25], [-0.07, 0.235], [-0.15, 0.17], [-0.195, 0.04]];
  m.add(g, plate(outline, 0.045, 0.012), NB_SHIELD, 0, 0, 0);
  // obwódka i szwy
  m.add(g, sweep(outline.map((p) => [p[0], p[1], -0.028] as P3), { w: 0.022, t: 0.018, seg: 30, rad: 5, closed: true, nrm: [0, 0, -1] }), NB_SHIELD_DK);
  for (const [x, y] of outline) m.add(g, ell(0.011, 0.011, 0.008, 5, 3), NB_SINEW, x * 0.93, y * 0.93, -0.046);
  m.add(g, sweep([[0, -0.21, -0.038], [0, 0.0, -0.05], [0, 0.21, -0.038]], { w: 0.025, t: 0.016, seg: 10, rad: 6, nrm: [0, 0, -1], taper: [0.5, 1, 0.5] }), NB_SHIELD_DK);
  for (const [x, y, rx, ry, c] of [[-0.085, 0.08, 0.052, 0.038, NB_SHIELD_SPOT], [0.09, -0.04, 0.04, 0.062, NB_SHIELD_SPOT], [-0.07, -0.13, 0.04, 0.03, NB_SHIELD_DK], [0.08, 0.12, 0.028, 0.026, NB_SHIELD_DK]] as number[][]) {
    m.add(g, ell(rx!, ry!, 0.012, 10, 6), c!, x!, y!, -0.031);
  }
  m.add(g, ell(0.036, 0.036, 0.024, 10, 7), NB_HIDE, 0, 0.005, -0.06);
}

/** Krótkie, gęsto skręcone włosy: kopuła + drobne loki. */
function hair(m: G3Model, h: THREE.Group): void {
  shavedDome(m, h, NB_HAIR);
  m.add(h, rbox(0.625, 0.3, 0.17, 0.08, 4), NB_HAIR, 0, 0.04, -0.238);
  for (const s of [-1, 1]) m.add(h, rbox(0.07, 0.17, 0.3, 0.033, 3), NB_HAIR, s * 0.3, 0.12, -0.08);
  const sup = (th: number, a: number, b: number): [number, number] => {
    const s = Math.sin(th), c = Math.cos(th);
    const k = Math.pow(Math.pow(Math.abs(s), 3.2) + Math.pow(Math.abs(c), 3.2), -1 / 3.2);
    return [s * k * a, c * k * b];
  };
  let n = 0;
  const curl = (x: number, y: number, z: number): void => {
    m.add(h, ell(0.043, 0.036, 0.043, 6, 3), n++ % 3 === 0 ? NB_HAIR_LT : NB_HAIR, x, y, z);
  };
  for (const [y, a, b, count] of [[0.235, 0.31, 0.28, 22], [0.295, 0.265, 0.24, 18], [0.338, 0.17, 0.155, 12]] as number[][]) {
    for (let i = 0; i < count!; i++) {
      const [x, z] = sup(((i + 0.5) / count!) * Math.PI * 2, a!, b!);
      curl(x, y!, z);
    }
  }
  for (let i = 0; i < 7; i++) { const [x, z] = sup((i / 7) * Math.PI * 2, 0.07, 0.065); curl(x, 0.355, z); }
  curl(0, 0.362, 0);
  // tył i boki pod opaską
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9 - r; i++) {
    const x = -0.27 + i * (0.54 / (8 - r));
    curl(x, 0.1 - r * 0.078, -0.312 + x * x * 0.45);
  }
  for (const s of [-1, 1]) for (const [y, z] of [[0.09, -0.04], [0.09, -0.13], [0.02, -0.15], [0.17, 0.05]] as number[][]) curl(s * 0.322, y!, z!);
}

export function buildNubianArcherOpus5(ownerColor_: number): THREE.Group {
  const m = new G3Model(CACHE, ownerColor_);
  const skin = NB_SKIN, skinDk = NB_SKIN_DK;

  // ── nogi (lewa w przód), bose stopy, rzemyki na kostkach ──
  const legs: [P3, P3, P3, number][] = [
    [[0.135, 0.86, 0], [0.165, 0.5, 0.13], [0.19, 0.13, 0.17], 0.3],
    [[-0.135, 0.86, 0], [-0.175, 0.5, -0.08], [-0.22, 0.13, -0.2], -0.42],
  ];
  for (const [H, K, A, yaw] of legs) {
    leg(m, m.body, H, K, A, yaw, skin, skinDk);
    const dir = vec(K).sub(vec(A)).normalize();
    for (const [at, r] of [[0.17, 0.09], [0.24, 0.094]] as [number, number][]) {
      const band = m.add(m.body, torus(r, 0.015, 4, 14), at < 0.2 ? NB_LEATHER_DK : NB_HIDE);
      band.position.copy(vec(A)).lerp(vec(K), at);
      band.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    }
  }

  const up = m.group(m.body, 0, 0, 0, TORSO_YAW);
  torso(m, up, TORSO_NB, skin, skinDk);

  // ── skórzana przepaska: zawój, szew, frędzle, węzeł na prawym biodrze ──
  m.add(up, rbox(0.44, 0.17, 0.28, 0.07), NB_HIDE_DK, 0, 0.85, 0);
  m.add(up, loft([[0.66, 0.315, 0.238], [0.8, 0.298, 0.218], [0.95, 0.25, 0.168]], { n: 36, exp: 3, fold: 9, amp: 0.018 }), NB_HIDE);
  m.add(up, loft([[0.66, 0.323, 0.246], [0.695, 0.32, 0.242]], { n: 36, exp: 3, fold: 9, amp: 0.018, t: 0.016 }), NB_HIDE_DK);
  const rim = (th: number, a: number, b: number): [number, number] => {
    const s = Math.sin(th), c = Math.cos(th);
    const k = Math.pow(Math.pow(Math.abs(s), 3) + Math.pow(Math.abs(c), 3), -1 / 3);
    return [s * k * a, c * k * b];
  };
  for (let i = 0; i < 30; i++) {
    const th = (i / 30) * Math.PI * 2;
    const [x, z] = rim(th, 0.318, 0.241);
    const len = 0.11 + (i * 7 % 5) * 0.012;
    m.add(up, sweep([[x, 0.675, z], [x * 1.05, 0.675 - len * 0.55, z * 1.05], [x * 1.07, 0.675 - len, z * 1.07]], { w: 0.017, t: 0.01, seg: 4, rad: 4, c: [0, 0.6, 0], taper: [1, 0.85, 0.45] }), i % 2 ? NB_FRINGE : NB_HIDE_DK);
  }
  // ukośny zakład na przedzie
  m.add(up, sweep([[-0.17, 0.93, 0.176], [0.0, 0.84, 0.215], [0.13, 0.68, 0.245]], { w: 0.022, t: 0.012, seg: 10, rad: 5, nrm: [0, 0, 1] }), NB_HIDE_DK);
  for (let i = 0; i < 5; i++) m.add(up, rbox(0.042, 0.01, 0.012, 0.004), NB_SINEW, -0.1 + i * 0.048, 0.892 - i * 0.043, 0.212 + i * 0.008, 0, 0, i % 2 ? 0.6 : -0.6);
  const knot = m.group(up, -0.29, 0.9, 0.06, -1.4);
  m.add(knot, rbox(0.095, 0.085, 0.06, 0.028), NB_LEATHER);
  for (const s of [-1, 1]) m.add(knot, sweep([[s * 0.02, -0.02, 0.02], [s * 0.05, -0.16, 0.055], [s * 0.065, -0.3, 0.06]], { w: 0.028, t: 0.012, seg: 8, rad: 6, nrm: [0, 0, 1], taper: [0.8, 1, 0.55] }), NB_FRINGE);

  // ── szarfa w kolorze gracza z końcami na lewym boku ──
  m.add(up, loft([[0.905, 0.288, 0.203], [0.955, 0.291, 0.206], [1.005, 0.268, 0.186]], { n: 32, exp: 3 }), OWNER);
  m.add(up, loft([[0.948, 0.3, 0.214], [0.964, 0.3, 0.214]], { n: 32, exp: 3, t: 0.012 }), OWNER_DK);
  const sk = m.group(up, 0.275, 0.945, 0.08, 1.15);
  m.add(sk, rbox(0.105, 0.09, 0.06, 0.028), OWNER);
  for (const s of [-1, 1]) {
    m.add(sk, sweep([[s * 0.022, -0.02, 0.025], [s * 0.06, -0.18, 0.1], [s * 0.085, -0.34, 0.1]], { w: 0.036, t: 0.014, seg: 10, rad: 6, nrm: [0, 0, 1], taper: [0.8, 1, 1.15] }), OWNER);
    m.add(sk, rbox(0.082, 0.022, 0.035, 0.01, 2), OWNER_DK, s * 0.085, -0.345, 0.1);
  }

  // ── naszyjnik z muszli ──
  const cord: P3[] = [];
  for (let i = 0; i <= 8; i++) {
    const k = (i / 8) * 2 - 1;
    cord.push(onTorso(TORSO_NB, k * 0.165, 1.265 + 0.11 * k * k, 1, 0.026));
  }
  m.add(up, sweep(cord, { w: 0.009, rad: 5, seg: 20 }), NB_LEATHER_DK);
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.043;
    m.add(up, ell(0.019, i === 0 ? 0.046 : 0.03, 0.014, 8, 5), i === 0 ? NB_BONE : NB_SHIELD_SPOT, ...onTorso(TORSO_NB, x, 1.25 + 0.11 * (x / 0.165) ** 2 - (i === 0 ? 0.022 : 0), 1, 0.038));
  }

  quiver(m, up);
  shield(m, up);

  // ── głowa: twarz, krótkie loki, skórzana opaska, pióro, kolczyki ──
  const h = m.group(m.body, 0, HEAD_Y, 0.015, HEAD_YAW, -0.02);
  m.add(h, rbox(0.62, 0.56, 0.56, 0.18, 7), skin);
  face(m, h, { skin, skinDk, lip: 0x8e4a3c, iris: 0x2c1608, line: 0x120a05, brow: 0x120a05, eye: 1.08, browW: 0.019, smile: 0.006 });
  hair(m, h);
  m.add(h, loft([[0.125, 0.352, 0.34, -0.015], [0.2, 0.348, 0.332, -0.015]], { n: 44, exp: 3.4 }), NB_HEADBAND);
  for (const y of [0.133, 0.192]) m.add(h, loft([[y - 0.007, 0.357, 0.345, -0.015], [y + 0.007, 0.356, 0.343, -0.015]], { n: 44, exp: 3.4, t: 0.012 }), NB_HIDE);
  for (let i = -3; i <= 3; i++) m.add(h, rbox(0.03, 0.012, 0.008, 0.004), NB_SINEW, i * 0.064, 0.163, 0.328 - Math.abs(i) ** 3 * 0.0012, 0, i * 0.05, i % 2 ? 0.75 : -0.75);
  m.add(h, rbox(0.1, 0.08, 0.06, 0.025), NB_LEATHER_DK, 0, 0.162, -0.36);
  for (const s of [-1, 1]) m.add(h, sweep([[s * 0.02, 0.155, -0.368], [s * 0.065, 0.04, -0.375], [s * 0.085, -0.1, -0.345]], { w: 0.026, t: 0.01, seg: 8, rad: 6, nrm: [0, 0, -1], taper: [0.8, 1, 0.8] }), NB_HEADBAND);

  // jedno pionowe strusie pióro po prawej stronie opaski
  const f = m.group(h, -0.27, 0.17, 0.18, -0.4, 0.04, 0.14);
  const plume = plate([[0, 0], [0.042, 0.07], [0.088, 0.24], [0.096, 0.4], [0.064, 0.52], [0.005, 0.57], [-0.056, 0.5], [-0.066, 0.36], [-0.046, 0.18], [-0.014, 0.05]], 0.032, 0.01);
  const plumeTip = plate([[0.096, 0.42], [0.064, 0.522], [0.006, 0.574], [-0.058, 0.502], [-0.067, 0.42], [-0.026, 0.46], [0.018, 0.432], [0.058, 0.47]], 0.056, 0.005);
  m.add(f, plume, NB_FEATHER);
  m.add(f, plumeTip, NB_FEATHER_DK);
  for (const z of [0.028, -0.028]) {
    m.add(f, sweep([[0, -0.03, z], [0.012, 0.26, z], [0.006, 0.47, z]], { w: 0.009, rad: 5, seg: 8, taper: [1.3, 1, 0.4] }), NB_HIDE);
    for (let i = 0; i < 4; i++) for (const d of [-1, 1]) m.add(f, rbox(0.058, 0.008, 0.006, 0.003, 2), 0xcfc2a4, d * 0.034 + 0.008, 0.12 + i * 0.078, z, 0, 0, d * 0.7);
  }
  m.add(h, rbox(0.052, 0.07, 0.05, 0.018), NB_LEATHER, -0.29, 0.17, 0.19, 0, -0.9, 0);
  // kolczyki z kości słoniowej
  for (const s of [-1, 1]) m.add(h, torus(0.034, 0.012, 6, 14), NB_BONE, s * 0.348, -0.1, 0, 0, Math.PI / 2);

  // ── ramiona w naciągu, karwasz, bransolety ──
  const a = drawArms(m, skin, skinDk);
  bracer(m, a.left.fore, a.left.len);
  for (const [y, tint] of [[0.66, NB_BONE], [0.77, NB_LEATHER]] as [number, number][]) {
    m.add(a.right.fore, torus(0.093, 0.016, 5, 16), tint, 0, a.right.len * y, 0, Math.PI / 2);
  }

  bow(m);
  nockedArrow(m);
  return m.finish('nubijski');
}

/** Zwolnienie singletonów modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeBrazLucznikNubijskiOpus5Geometries(): void {
  CACHE.dispose();
}

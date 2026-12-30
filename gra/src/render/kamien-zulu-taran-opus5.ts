/**
 * kamien-zulu-taran-opus5.ts — dwie jednostki EPOKI KAMIENIA używane przez grę:
 *   buildZuluJavelineerOpus5(ownerColor) → Oszczepnik Zulu (Izijula)
 *   buildBatteringRamOpus5(ownerColor)   → Taran
 * (wywoływane z `units.ts`; Taran także jako domyślny model kategorii
 * oblężniczej).
 *
 * R-WEB-GRAFIKA-KAMIEN-20261230-G2: przebudowa do stylu „avatar Roblox” wg
 * wzorca wojownika (zaokrąglone bryły, malowana twarz, kosmyki, warstwy).
 * Klocki wspólne: `kamien-avatar-g2.ts`.
 *
 * Układ: przód = +Z, góra = +Y, LEWA ręka = +X (tarcza), PRAWA = -X (broń),
 * stopy/płozy na y = 0. `userData['mats']` + `['perTokenGeos']` (geometrie
 * scalone per żeton, patrz `finishUnit`; bryły źródłowe są singletonami modułu). Czubek poniżej tabliczki (0,77 HEX_R).
 *
 * ── Izijula (poziom bez metalu) ────────────────────────────────────────────
 * Grot i zapas z KOŚCI na wiązaniu ze ścięgien; tarcza Nguni (ostry owal,
 * łaty, plecionka izintsinga, kij umgobo, bez umba); isinene z przodu,
 * ibheshu z tyłu, amashoba pod kolanami i na ramionach, umqhele + isicoco +
 * isakala, pióra żurawia; bosy. Naramiennik z futra lamparta po stronie
 * tarczy. KOLOR GRACZA: plecionka tarczy, oploty zapasowych, kołnierz ucu,
 * opaska na ramieniu, listwa na umqhele, pióro, obwódka ibheshu.
 *
 * ── Taran ──────────────────────────────────────────────────────────────────
 * Przedkołowy: płozy z zadartymi dziobami, kozły z bali, kalenica, dach ze
 * skór, pień na linach z ciosanym klinem kamiennym (bez metalu), drągi do
 * pchania i liny do ciągnięcia. KOLOR GRACZA: proporzec, pasy na dachu,
 * zwisy burtowe, oploty pnia.
 */

import * as THREE from 'three';
import { HEX_R } from './hexutil';
import {
  AV, Kit, Palette, add, alignY, avatarArm, avatarFist, avatarFoot, avatarHead, avatarLeg,
  band, bone, dome, finishUnit, furPatch, grp, outline, rng, v3, type FaceStyle, type V3,
} from './kamien-avatar-g2';

const KIT = new Kit();

// ── paleta Nguni ───────────────────────────────────────────────────────────
const SKIN       = 0x9c5c36;
const SKIN_SHADE = 0x7c4426;
const HAIR       = 0x1e1512;
const LIP        = 0x5a2418;
const WHITE      = 0xf2ede2;
const BONE       = 0xddd2b0;
const HIDE_BROWN = 0x8a3e24;
const HIDE_DARK  = 0x2c1e16;
const LEATHER    = 0x6e4426;
const FUR        = 0x4a2e1a;
const PELT       = 0xd9a04a;
const WOOD       = 0x8a5e34;

// ═══════════════════════════════════════════════════════════════════════════
// 1. OSZCZEPNIK ZULU „IZIJULA”
// ═══════════════════════════════════════════════════════════════════════════

/** Oszczep z kościanym liściastym grotem; `tail`→`tip` w układzie rodzica. */
function spear(p: Palette, parent: THREE.Object3D, tail: THREE.Vector3, tip: THREE.Vector3, r = 0.0078): void {
  const dir = tip.clone().sub(tail);
  const len = +dir.length().toFixed(4);
  const g = grp(parent, tail.x, tail.y, tail.z);
  alignY(g, dir);
  add(g, KIT.tube([[0, 0, 0], [0, len - 0.060, 0]], r, r * 0.9, 7, 1), p.m(WOOD, 0.8));
  add(g, KIT.ball(r * 1.35, r * 1.6, r * 1.35, 7, 5), p.m(HIDE_DARK, 0.85), 0, 0.004, 0);
  add(g, KIT.cyl(r * 1.3, r * 1.45, 0.024, 8), p.m(LEATHER, 0.9), 0, len - 0.062, 0);
  add(g, KIT.ring(r * 1.45, 0.0028, 3, 8), p.m(HIDE_DARK, 0.9), 0, len - 0.056, 0, Math.PI / 2);
  add(g, KIT.ring(r * 1.45, 0.0028, 3, 8), p.m(HIDE_DARK, 0.9), 0, len - 0.068, 0, Math.PI / 2);
  const blade = add(g, KIT.lathe([[0.001, 0], [0.009, 0.006], [0.0190, 0.022], [0.012, 0.042], [0.0004, 0.062]], 8), p.m(BONE, 0.55), 0, len - 0.055, 0);
  blade.scale.z = 0.45;
}

// tarcza: ostry owal, lekko wypukły (układ lokalny: środek w chwycie, +Z = lico)
const SH_HW = 0.084, SH_HH = 0.182;
// ostre końce z minimalną szerokością (bez zdegenerowanych, skręconych trójkątów)
const shHalf = (v: number): number => SH_HW * Math.max(0.05, Math.pow(Math.max(0, Math.sin(Math.PI * v)), 0.62));
const shZ = (x: number, lift: number): number => lift - 0.030 * Math.pow(x / SH_HW, 2);
/** Punkt lica; s ∈ [-1,1] w poprzek, v ∈ [0,1] od dołu. */
const shP = (s: number, v: number, lift = 0): V3 => {
  const x = s * shHalf(v);
  return [x, (v - 0.5) * 2 * SH_HH, shZ(x, lift)];
};

function nguniShield(p: Palette, parent: THREE.Group, owner: THREE.Material): void {
  const cream = p.m(WHITE, 0.85), brown = p.m(HIDE_BROWN, 0.85), dark = p.m(HIDE_DARK, 0.85);
  const leather = p.m(LEATHER, 0.9), wood = p.m(WOOD, 0.85);
  add(parent, KIT.sheet('nguniBase', 10, 14, 0.012, (u, v) => shP(u * 2 - 1, v)), cream);
  // łaty o nieregularnych brzegach (cienkie płaty tuż nad licem)
  const patch = (key: string, mat: THREE.Material, s0: (t: number) => number, s1: (t: number) => number, v0: number, v1: number, lift: number): void => {
    add(parent, KIT.sheet(key, 4, 6, 0.003, (u, v) => {
      const vv = v0 + (v1 - v0) * v;
      return shP(s0(v) + (s1(v) - s0(v)) * u, vv, lift);
    }), mat);
  };
  patch('nguniA', brown, () => -0.97, (t) => -0.26 + 0.20 * Math.sin(t * 7), 0.56, 0.88, 0.0080);
  patch('nguniB', brown, (t) => 0.22 + 0.16 * Math.sin(t * 9 + 1), () => 0.96, 0.12, 0.40, 0.0080);
  patch('nguniC', dark, () => -0.96, (t) => -0.40 + 0.22 * Math.sin(t * 6 + 2), 0.14, 0.34, 0.0082);
  patch('nguniD', dark, (t) => 0.36 + 0.18 * Math.sin(t * 8), () => 0.95, 0.62, 0.78, 0.0082);
  // rant ze skóry
  for (const s of [-1, 1]) {
    const pts: V3[] = [];
    for (let i = 0; i <= 12; i++) pts.push(shP(s, 0.004 + (i / 12) * 0.992, 0.001));
    add(parent, KIT.tube(pts, 0.0068, 0.0068, 5, 18), dark);
  }
  // pas plecionki w kolorze gracza z rzemiennymi przeplotami
  add(parent, KIT.sheet('nguniLace', 3, 14, 0.004, (u, v) => {
    const vv = 0.07 + v * 0.86;
    const x = (u - 0.5) * 0.040;
    return [x, (vv - 0.5) * 2 * SH_HH, shZ(x, 0.0105)];
  }), owner);
  for (let i = 0; i < 10; i++) {
    const y = -0.140 + i * 0.031;
    add(parent, KIT.flat(0.052, 0.011, 0.005), i % 2 ? dark : leather, 0, y, shZ(0, 0.0135), 0, 0, i % 2 ? 0.20 : -0.20);
    for (const s of [-1, 1]) add(parent, KIT.ball(0.0055, 0.0075, 0.0040, 6, 4), cream, s * 0.030, y, shZ(0.030, 0.0105));
  }
  // tył: kij umgobo, przewiązki, chwyt
  add(parent, KIT.tube([[0, -SH_HH - 0.012, -0.014], [0, SH_HH + 0.014, -0.014]], 0.0085, 0.0078, 7, 1), wood);
  add(parent, KIT.ball(0.012, 0.014, 0.012, 8, 6), p.m(FUR, 0.95), 0, SH_HH + 0.018, -0.014);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    add(parent, KIT.lock([[0, 0, 0], [Math.sin(a) * 0.012, -0.020, Math.cos(a) * 0.010], [Math.sin(a) * 0.015, -0.040, Math.cos(a) * 0.012]], 0.0085, 0.6, null, 5, 4), i % 2 ? cream : p.m(FUR, 0.95), 0, -SH_HH - 0.004, -0.014);
  }
  for (const y of [-0.095, 0.095]) add(parent, KIT.ring(0.0105, 0.0045, 5, 10), leather, 0, y, -0.014, Math.PI / 2);
  add(parent, KIT.tube([[0, -0.052, -0.016], [0, -0.038, -0.043], [0, 0.038, -0.043], [0, 0.052, -0.016]], 0.0082, 0.0082, 7, 10), leather);
}

export function buildZuluJavelineerOpus5(ownerColor_: number): THREE.Group {
  const p = new Palette();
  const g = new THREE.Group();
  const skin = p.m(SKIN, 0.66), shade = p.m(SKIN_SHADE, 0.7);
  const owner = p.m(ownerColor_, 0.62);
  const white = p.m(WHITE, 0.85), dark = p.m(HIDE_DARK, 0.9), brown = p.m(HIDE_BROWN, 0.88);
  const leather = p.m(LEATHER, 0.9), fur = p.m(FUR, 0.95), pelt = p.m(PELT, 0.9), bone_ = p.m(BONE, 0.6);
  const TW = AV.torsoW, TD = AV.torsoD;

  // ── nogi i bose stopy (wykrok, lewa w przód) ─────────────────────────────
  const legL = avatarLeg(KIT, g, { skin }, [0.046, 0.205, 0.004], [0.066, 0.124, 0.040], [0.072, 0.048, 0.050]);
  const legR = avatarLeg(KIT, g, { skin }, [-0.046, 0.205, -0.004], [-0.066, 0.118, -0.008], [-0.078, 0.048, -0.050]);
  avatarFoot(KIT, g, skin, 0.074, 0.054, 0.12);
  avatarFoot(KIT, g, skin, -0.084, -0.048, -0.55);
  for (const l of [legL, legR]) {
    const up = l.knee.clone().sub(l.ankle).normalize();
    const at = l.knee.clone().addScaledVector(up, -0.018);
    const cg = grp(g, at.x, at.y, at.z);
    alignY(cg, up);
    add(cg, KIT.ring(0.036, 0.0080, 4, 12), dark, 0, 0, 0, Math.PI / 2);
    // amashoba: kity ogonów pod kolanem
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const tuft = grp(cg, Math.sin(a) * 0.035, -0.002, Math.cos(a) * 0.035, 0, a, 0);
      add(tuft, KIT.lock([[0, 0.004, 0], [0, -0.018, 0.010], [0, -0.040 - (i % 3) * 0.005, 0.008]], 0.0150, 0.6, [0, 0, 1], 5, 2), i % 3 === 1 ? fur : white);
    }
    add(g, KIT.ring(0.033, 0.0050, 4, 12), owner, l.ankle.x, l.ankle.y + 0.004, l.ankle.z, Math.PI / 2);
    add(g, KIT.ring(0.033, 0.0042, 4, 12), white, l.ankle.x, l.ankle.y + 0.014, l.ankle.z, Math.PI / 2);
  }

  // ── nagi tors ────────────────────────────────────────────────────────────
  add(g, KIT.box(TW * 0.94, 0.176, TD * 0.96, 0.040, 3, 1.09, 0.90), skin, 0, 0.300, 0);
  add(g, KIT.box(TW * 0.86, 0.060, TD * 0.96, 0.024, 2), skin, 0, 0.212, 0);
  for (const s of [-1, 1]) {
    add(g, KIT.box(0.082, 0.052, 0.026, 0.020, 2, 1.04, 0.9), skin, s * 0.043, 0.342, TD * 0.44);
    add(g, KIT.tube([[s * 0.006, 0.314, TD * 0.555], [s * 0.045, 0.309, TD * 0.565], [s * 0.078, 0.322, TD * 0.50]], 0.0030, 0.0030, 4, 6), shade);
    // łopatki
    add(g, KIT.tube([[s * 0.026, 0.360, -TD * 0.50], [s * 0.040, 0.326, -TD * 0.515], [s * 0.022, 0.300, -TD * 0.50]], 0.0034, 0.0022, 4, 6), shade);
    for (let i = 0; i < 2; i++) add(g, KIT.box(0.030, 0.022, 0.012, 0.0090, 1), skin, s * 0.018, 0.282 - i * 0.026, TD * 0.445);
  }
  add(g, KIT.tube([[0, 0.306, TD * 0.50], [0, 0.240, TD * 0.49]], 0.0028, 0.0028, 4, 1), shade);
  add(g, KIT.tube([[0, 0.370, -TD * 0.50], [0, 0.300, -TD * 0.485], [0, 0.240, -TD * 0.48]], 0.0036, 0.0036, 4, 8), shade);

  // ── kołnierz ucu (koraliki) ──────────────────────────────────────────────
  add(g, band(KIT, 0.060, 0.056, 0.036, 0.014, 0.014), owner, 0, 0.386, 0);
  for (let i = 0; i < 13; i++) {
    const t = i / 12, x = -0.068 + t * 0.136, sag = Math.sin(t * Math.PI);
    add(g, KIT.ball(0.0090, 0.0090, 0.0070, 5, 4), i % 2 ? white : dark, x, 0.380 - sag * 0.022, TD * 0.52 + sag * 0.004);
    add(g, KIT.ball(0.0095, 0.0110, 0.0070, 5, 4), i % 3 ? owner : white, x * 1.04, 0.364 - sag * 0.030, TD * 0.54 + sag * 0.004);
  }
  add(g, KIT.lathe([[0.0005, -0.024], [0.012, -0.010], [0.010, 0.004], [0.0005, 0.008]], 7), bone_, 0, 0.314, TD * 0.60);

  // ── umutsha: pas, isinene (przód), ibheshu (tył) ─────────────────────────
  add(g, KIT.box(TW * 0.99, 0.026, TD * 1.10, 0.012, 1), dark, 0, 0.206, 0);
  for (let i = 0; i < 11; i++) {
    add(g, KIT.ball(0.0062, 0.0062, 0.0050, 5, 4), i % 2 ? owner : white, -0.075 + i * 0.015, 0.206, TD * 0.57);
  }
  for (let i = 0; i < 9; i++) {
    const x = -0.056 + i * 0.014;
    const len = 0.078 - Math.abs(i - 4) * 0.005;
    add(g, KIT.tube([[x, 0.196, TD * 0.54], [x * 1.08 + 0.004, 0.196 - len * 0.5, TD * 0.62], [x * 1.14 - 0.003, 0.196 - len, TD * 0.60]], 0.0072, 0.0058, 5, 6), i % 3 === 0 ? brown : fur);
    add(g, KIT.ball(0.0072, 0.0090, 0.0072, 6, 4), i % 2 ? white : bone_, x * 1.14 - 0.003, 0.190 - len, TD * 0.60);
  }
  const flap = (u: number, v: number, lift: number): V3 => {
    const t = u * 2 - 1;
    const x = -t * (0.080 - 0.012 * v);
    const y = 0.104 + v * 0.098 - 0.016 * (1 - v) * (1 - t * t);
    const z = -TD * 0.56 - 0.024 * (1 - v) + 0.010 * t * t - lift;
    return [x, y, z];
  };
  add(g, KIT.sheet('ibheshu', 10, 6, 0.010, (u, v) => flap(u, v, 0)), brown);
  add(g, KIT.tube([0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map((u) => flap(u, 0.04, 0.006)), 0.0068, 0.0068, 6, 16), owner);
  add(g, KIT.tube([0, 0.25, 0.5, 0.75, 1].map((u) => flap(u, 0.40, 0.006)), 0.0038, 0.0038, 5, 10), white);
  for (const [u, v] of [[0.28, 0.66], [0.70, 0.72], [0.52, 0.22]] as const) {
    const q = flap(u, v, 0.006);
    add(g, KIT.ball(0.014, 0.011, 0.0035, 7, 5), white, q[0], q[1], q[2]);
  }
  // boczne futrzane kitki na biodrach
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      add(g, KIT.lock([[0, 0, 0], [s * 0.012, -0.030, 0], [s * 0.008, -0.062 - (i % 2) * 0.010, 0]], 0.013, 0.6, [1, 0, 0], 5, 4), i % 2 ? white : fur, s * (TW * 0.50), 0.200, -0.026 + i * 0.018);
    }
  }

  // ── prawa ręka: oszczep w zamachu nad barkiem ────────────────────────────
  const armR = avatarArm(KIT, g, skin, [-AV.shoulderX, AV.shoulderY, 0], [-0.178, 0.440, -0.012], [-1, -0.55, -0.25]);
  const jDir = new THREE.Vector3(0.03, 0.10, 1).normalize();
  avatarFist(KIT, g, skin, shade, armR.hand, jDir, new THREE.Vector3(-1, 0, 0), 1);
  spear(p, g, armR.hand.clone().addScaledVector(jDir, -0.170), armR.hand.clone().addScaledVector(jDir, 0.245), 0.0085);
  {
    const at = v3([-AV.shoulderX, AV.shoulderY, 0]).addScaledVector(armR.upper, 0.052);
    const cg = grp(g, at.x, at.y, at.z);
    alignY(cg, armR.upper);
    add(cg, KIT.ring(0.038, 0.0095, 5, 14), owner, 0, 0, 0, Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tuft = grp(cg, Math.sin(a) * 0.037, -0.004, Math.cos(a) * 0.037, 0, a, 0);
      add(tuft, KIT.lock([[0, 0, 0], [0, -0.014, 0.008], [0, -0.031, 0.006]], 0.0130, 0.6, [0, 0, 1], 5, 2), i % 3 === 1 ? fur : white);
    }
    bone(KIT, g, leather, armR.elbow.clone().lerp(armR.hand, 0.58), armR.elbow.clone().lerp(armR.hand, 0.74), 0.066, 0.068, 0.022, 2);
  }

  // ── lewa ręka, tarcza i trzy zapasowe oszczepy ───────────────────────────
  const yaw = 0.52;
  const shN = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const armL = avatarArm(KIT, g, skin, [AV.shoulderX, AV.shoulderY, 0], [0.164, 0.244, 0.062], [1, -0.3, -0.55]);
  avatarFist(KIT, g, skin, shade, armL.hand, new THREE.Vector3(0, 1, 0), shN, -1);
  bone(KIT, g, leather, armL.elbow.clone().lerp(armL.hand, 0.40), armL.elbow.clone().lerp(armL.hand, 0.66), 0.066, 0.068, 0.022, 2);
  const sc = armL.hand.clone().addScaledVector(shN, 0.043);
  const sh = grp(g, sc.x, sc.y, sc.z, 0, yaw, 0);
  nguniShield(p, sh, owner);
  // wiązka zapasowych tuż za tarczą, przy zewnętrznej krawędzi
  const bx = 0.050;
  const bz = shZ(bx, 0) - 0.019;
  for (const [dx, dz] of [[-0.0085, 0.002], [0.0085, 0.002], [0, -0.012]] as const) {
    spear(p, sh, new THREE.Vector3(bx + dx, -0.170, bz + dz), new THREE.Vector3(bx + dx * 1.3, 0.300, bz + dz), 0.0074);
  }
  for (const y of [-0.108, 0.200]) {
    add(sh, KIT.ring(0.0165, 0.0070, 6, 14), owner, bx, y, bz - 0.003, Math.PI / 2);
    add(sh, KIT.ring(0.0172, 0.0030, 4, 14), white, bx, y + 0.009, bz - 0.003, Math.PI / 2);
  }

  // ── naramiennik z futra lamparta (lewy bark) + rzemień przez pierś ───────
  const pad = grp(g, 0.132, 0.376, -0.004, 0, 0, -0.44);
  add(pad, KIT.box(0.090, 0.042, 0.108, 0.020, 3), pelt, 0, 0, 0);
  add(pad, KIT.box(0.078, 0.022, 0.114, 0.010, 2), dark, 0.014, -0.022, 0);
  for (const [x, z, y] of [[-0.020, 0.030, 0.021], [0.016, 0.016, 0.022], [-0.008, -0.012, 0.022], [0.022, -0.032, 0.020], [-0.024, -0.038, 0.019], [0.002, 0.046, 0.018], [0.030, 0.042, 0.010]] as const) {
    add(pad, KIT.ball(0.0090, 0.0030, 0.0090, 7, 4), dark, x, y, z);
  }
  furPatch(KIT, pad, [pelt, pelt, white], [0.022, -0.012, 0], [0.030, 0.014, 0.056], 16, 0.026, 5, 2.0, 1.1);
  // rzemień przylega do torsu i biegnie pod kołnierzem koralików; góra schowana
  // w futrze naramiennika, oba końce w pasie
  const straps: V3[][] = [
    [[0.098, 0.390, 0.014], [0.090, 0.368, 0.044], [0.066, 0.328, 0.067], [0.028, 0.292, 0.061], [-0.028, 0.258, 0.058], [-0.068, 0.226, 0.055], [-0.084, 0.208, 0.028]],
    [[0.098, 0.390, -0.014], [0.090, 0.368, -0.042], [0.066, 0.328, -0.056], [0.028, 0.292, -0.058], [-0.028, 0.258, -0.057], [-0.068, 0.226, -0.055], [-0.084, 0.208, -0.028]],
  ];
  for (const path of straps) add(g, KIT.tube(path, 0.0085, 0.0085, 6, 20, 0.5, [0, 0, 1]), pelt);

  // ── głowa ────────────────────────────────────────────────────────────────
  const fs: FaceStyle = {
    skin, skinShade: shade, brow: p.m(HAIR, 0.9), white: p.m(WHITE, 0.45), iris: leather,
    dark: p.m(HAIR, 0.35), lip: p.m(LIP, 0.6), grin: true,
  };
  const head = avatarHead(KIT, g, fs, 0.04);
  const H = AV.headH, W = AV.headW, D = AV.headD;
  const hm = p.m(HAIR, 0.95);
  for (const s of [-1, 1]) {                       // białe kropki pod oczami
    for (let i = 0; i < 3; i++) {
      add(head, KIT.ball(0.0062, 0.0062, 0.0035, 7, 5), white, s * (0.052 + i * 0.016), -0.032 - i * 0.002, D / 2 - 0.001 - i * i * 0.0036);
    }
  }
  // włosy: krótka czupryna z kępkami, isicoco
  add(head, dome(KIT, W / 2 + 0.003, D / 2 + 0.003, 0.066, 0.052), hm, 0, 0.066, -0.002);
  add(head, KIT.sheet('zuluNape', 14, 4, 0.006, (u, v) => {
    const t = u * 2 - 1;                                   // płat po potylicy
    const [x, z] = outline(W / 2 + 0.002, D / 2 + 0.002, 0.066, -0.19 * t);
    const y = -0.020 - 0.026 * (1 - t * t) + v * (0.098 + 0.026 * (1 - t * t));
    const k = y < -0.030 ? 0.90 + (y + 0.050) * 4 : 1;
    return [x * k, y, z * k];
  }), hm);
  for (let i = 0; i < 9; i++) {
    const [x, z] = outline(W / 2 + 0.004, D / 2 + 0.004, 0.066, -0.15 + (i / 8) * 0.30);
    add(head, KIT.lock([[0, 0.052, 0], [0, 0.012, -0.010], [0.006, -0.036 - (i % 2) * 0.012, 0.004]], 0.015, 0.55, [0, 0, 1], 5, 3), i % 3 === 1 ? p.m(FUR, 0.95) : hm, x, 0, z);
  }
  furPatch(KIT, head, [hm], [0, 0.072, -0.008], [0.090, 0.046, 0.078], 18, 0.022, 21, 1.35, 0.2);
  add(head, KIT.ring(0.046, 0.0105, 6, 20), p.m(HAIR, 0.45), 0, 0.121, -0.006, Math.PI / 2);
  // umqhele: opaska z futra z listwą koralików
  add(head, band(KIT, W / 2 + 0.008, D / 2 + 0.009, 0.068, 0.030, 0.012), fur, 0, 0.066, 0);
  add(head, band(KIT, W / 2 + 0.016, D / 2 + 0.017, 0.074, 0.008, 0.005), owner, 0, 0.055, 0);
  for (let i = 0; i < 7; i++) {
    add(head, KIT.ball(0.0065, 0.0065, 0.0050, 7, 5), i % 2 ? owner : white, -0.048 + i * 0.016, 0.068, D / 2 + 0.017);
  }
  furPatch(KIT, head, [fur, p.m(WOOD, 0.95)], [0, 0.066, 0], [W / 2 + 0.010, 0.020, D / 2 + 0.010], 10, 0.020, 9, 2.6, 0.9);
  // isakala: nauszne klapki z lamparta
  for (const s of [-1, 1]) {
    add(head, KIT.box(0.014, 0.078, 0.044, 0.0068, 1, 1.1, 0.75), pelt, s * (W / 2 + 0.028), 0.012, 0.016, 0, 0, s * 0.10);
    for (let i = 0; i < 3; i++) add(head, KIT.ball(0.0030, 0.0075, 0.0075, 6, 4), dark, s * (W / 2 + 0.036 - i * 0.003), 0.034 - i * 0.022, 0.016 + (i % 2) * 0.010 - 0.005);
    add(head, KIT.lock([[0, 0, 0], [s * 0.004, -0.024, 0.002], [s * 0.002, -0.046, 0]], 0.012, 0.6, [1, 0, 0], 5, 4), white, s * (W / 2 + 0.030), -0.024, 0.016);
  }
  // pióra żurawia (boczne białe z czarnym końcem, środkowe w kolorze gracza)
  for (const [x, lean, top, mat] of [[-0.052, -0.040, 0.198, white], [0, 0, 0.228, owner], [0.052, 0.040, 0.198, white]] as const) {
    add(head, KIT.lock([[x, 0.092, 0.060], [x + lean * 0.5, 0.155, 0.052], [x + lean, top, 0.018]], 0.020, 0.28, [0, 0, 1], 7, 9), mat);
    add(head, KIT.lock([[x + lean * 0.80, top - 0.040, 0.035], [x + lean * 0.93, top - 0.016, 0.026], [x + lean * 1.06, top + 0.012, 0.012]], 0.015, 0.45, [0, 0, 1], 6, 5), dark);
    add(head, KIT.cyl(0.008, 0.010, 0.022, 7), leather, x, 0.096, 0.060);
  }

  return finishUnit(g, p);
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. TARAN
// ═══════════════════════════════════════════════════════════════════════════

const KT_WOOD = 0x8a5a30;
const KT_WOOD_DK = 0x5c3a20;
const KT_WOOD_END = 0xd0a266;
const KT_CHAR = 0x241a14;
const KT_ROPE = 0xc9a86a;
const KT_THONG = 0x5a3a22;
const KT_HIDE_A = 0xa8713f;
const KT_HIDE_B = 0x8a5630;
const KT_HIDE_C = 0xc0915a;
const KT_STONE = 0x8b8d84;
const KT_STONE_DK = 0x5f6259;
const KT_CREAM = 0xe6dcc0;

/** Okrągły bal z jasnymi przekrojami (słoje) na obu końcach. */
function pole(p: Palette, parent: THREE.Object3D, a: V3, b: V3, r: number, mat?: THREE.Material): void {
  const A = v3(a), B = v3(b);
  const dir = B.clone().sub(A);
  const len = +dir.length().toFixed(4);
  const g = grp(parent, A.x, A.y, A.z);
  alignY(g, dir);
  const bark = mat ?? p.m(KT_WOOD, 0.92);
  add(g, KIT.cyl(r * 0.94, r, len, 9, true), bark, 0, len / 2, 0);
  for (const [y, rr] of [[0, r], [len, r * 0.94]] as const) {
    add(g, KIT.cyl(rr * 0.98, rr * 0.98, 0.004, 9), p.m(KT_WOOD_END, 0.85), 0, y, 0);
    add(g, KIT.ring(rr * 0.52, rr * 0.11, 3, 9), p.m(KT_WOOD_DK, 0.9), 0, y + (y ? 0.0022 : -0.0022), 0, Math.PI / 2);
    add(g, KIT.ring(rr * 0.96, rr * 0.14, 4, 9), bark, 0, y, 0, Math.PI / 2);
  }
}

/** Wiązanie rzemienne: kilka zwojów wokół osi `axis` i krzyż na wierzchu. */
function lashing(p: Palette, parent: THREE.Object3D, at: V3, axis: V3, r: number): void {
  const g = grp(parent, at[0], at[1], at[2]);
  alignY(g, v3(axis));
  const rope = p.m(KT_ROPE, 0.95);
  for (let i = -1; i <= 1; i++) add(g, KIT.ring(r, 0.0052, 5, 12), rope, 0, i * 0.0095, 0, Math.PI / 2);
  add(g, KIT.ring(r + 0.003, 0.0040, 4, 12), p.m(KT_THONG, 0.95), 0, 0, 0, Math.PI / 2, 0.55);
}

export function buildBatteringRamOpus5(ownerColor_: number): THREE.Group {
  const p = new Palette();
  const g = new THREE.Group();
  const owner = p.m(ownerColor_, 0.65);
  const wood = p.m(KT_WOOD, 0.92), woodDk = p.m(KT_WOOD_DK, 0.92), end = p.m(KT_WOOD_END, 0.85);
  const rope = p.m(KT_ROPE, 0.95), thong = p.m(KT_THONG, 0.95), cream = p.m(KT_CREAM, 0.9);
  const hides = [p.m(KT_HIDE_A, 0.92), p.m(KT_HIDE_B, 0.92), p.m(KT_HIDE_C, 0.92)];
  const stone = p.m(KT_STONE, 0.65, 0.05), stoneDk = p.m(KT_STONE_DK, 0.75, 0.05);
  const RX = 0.124;

  // ── płozy z zadartymi dziobami i poprzeczki ──────────────────────────────
  for (const s of [-1, 1]) {
    const x = s * RX;
    add(g, KIT.tube([[x, 0.026, -0.205], [x, 0.025, -0.060], [x, 0.025, 0.110], [x, 0.034, 0.172], [x, 0.070, 0.212], [x, 0.122, 0.222]], 0.025, 0.019, 9, 22), woodDk);
    add(g, KIT.cyl(0.021, 0.021, 0.006, 9), end, x, 0.026, -0.211, Math.PI / 2);
    add(g, KIT.ball(0.022, 0.022, 0.022, 9, 6), end, x, 0.126, 0.222);
    for (const z of [-0.145, -0.015, 0.110]) lashing(p, g, [x, 0.044, z], [1, 0, 0], 0.022);
  }
  for (const z of [-0.145, -0.015, 0.110]) pole(p, g, [-0.162, 0.056, z], [0.162, 0.056, z], 0.0165);
  pole(p, g, [-0.150, 0.096, 0.205], [0.150, 0.096, 0.205], 0.0130);

  // ── kozły i kalenica ─────────────────────────────────────────────────────
  for (const z of [-0.145, 0.100]) {
    for (const s of [-1, 1]) {
      pole(p, g, [s * 0.134, 0.040, z + s * 0.008], [-s * 0.030, 0.386, z + s * 0.008], 0.0175);
      lashing(p, g, [s * 0.126, 0.058, z + s * 0.008], [-s * 0.45, 0.9, 0], 0.022);
    }
    lashing(p, g, [0, 0.324, z], [0, 0, 1], 0.031);
  }
  pole(p, g, [0, 0.342, -0.185], [0, 0.342, 0.135], 0.0185, woodDk);
  for (const s of [-1, 1]) {
    pole(p, g, [s * 0.120, 0.082, -0.145], [s * 0.056, 0.222, 0.100], 0.0105);
    pole(p, g, [s * 0.090, 0.160, -0.150], [s * 0.090, 0.160, 0.108], 0.0100);
  }

  // ── pień taranujący na linach ────────────────────────────────────────────
  const LY = 0.158, LR = 0.047;
  const log = grp(g, 0, LY, 0, Math.PI / 2, 0, 0);   // lokalne +Y = przód (+Z)
  add(log, KIT.cyl(LR * 0.98, LR * 0.90, 0.390, 14, true), wood, 0, 0.015, 0);
  add(log, KIT.cyl(LR * 0.89, LR * 0.89, 0.006, 14), end, 0, -0.180, 0);
  add(log, KIT.ring(LR * 0.56, 0.0044, 3, 16), woodDk, 0, -0.184, 0, Math.PI / 2);
  add(log, KIT.ring(LR * 0.26, 0.0040, 3, 12), woodDk, 0, -0.184, 0, Math.PI / 2);
  add(log, KIT.ring(LR * 0.89, 0.0070, 4, 16), woodDk, 0, -0.176, 0, Math.PI / 2);
  const rand = rng(41);
  for (let i = 0; i < 22; i++) {                    // płaty kory
    const a = i * 2.39996;
    add(log, KIT.box(0.014, 0.052, 0.008, 0.0038, 1), woodDk, Math.sin(a) * LR * 0.95, -0.15 + rand() * 0.31, Math.cos(a) * LR * 0.95, 0, a, 0);
  }
  for (const [a, y] of [[1.9, -0.10], [-1.2, 0.03], [2.8, 0.12], [-2.4, -0.06]] as const) {
    const st = grp(log, Math.sin(a) * LR * 0.9, y, Math.cos(a) * LR * 0.9, 0, a, 0);
    add(st, KIT.cyl(0.010, 0.016, 0.030, 8), woodDk, 0, 0, 0.012, Math.PI / 2);
    add(st, KIT.cyl(0.0095, 0.0095, 0.004, 8), end, 0, 0, 0.028, Math.PI / 2);
  }
  // opalone czoło i ciosany klin kamienny na rzemieniach
  const char = p.m(KT_CHAR, 0.95);
  add(log, KIT.cyl(LR * 1.07, LR * 1.00, 0.066, 14), char, 0, 0.215, 0);
  add(log, KIT.lathe([[0.001, 0], [0.052, 0.004], [0.050, 0.030], [0.032, 0.066], [0.001, 0.088]], 7), stone, 0, 0.240, 0);
  for (const [x, y, z, r] of [[0.030, 0.270, 0.020, 0.018], [-0.028, 0.262, -0.022, 0.020], [-0.014, 0.292, 0.020, 0.014]] as const) {
    add(log, KIT.rock(r, r * 1.3, r), stoneDk, x, y, z, 0.4, x * 20, 0);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    add(log, KIT.tube([[Math.sin(a) * LR * 1.10, 0.190, Math.cos(a) * LR * 1.10], [Math.sin(a + 0.5) * 0.056, 0.248, Math.cos(a + 0.5) * 0.056], [Math.sin(a + 1.1) * 0.038, 0.292, Math.cos(a + 1.1) * 0.038]], 0.0052, 0.0046, 5, 8), rope);
  }
  for (const y of [0.196, 0.238]) add(log, KIT.ring(LR * 1.09, 0.0064, 5, 18), rope, 0, y, 0, Math.PI / 2);
  // oploty w kolorze gracza
  for (const y of [0.160, -0.140]) {
    add(log, KIT.cyl(LR * 1.06, LR * 1.06, 0.024, 16, true), owner, 0, y, 0);
    for (const s of [-1, 1]) add(log, KIT.ring(LR * 1.06, 0.0046, 4, 18), cream, 0, y + s * 0.013, 0, Math.PI / 2);
  }
  // zawiesia: pętle wokół pnia i liny do kalenicy
  for (const z of [-0.082, 0.064]) {
    for (let i = 0; i < 2; i++) add(g, KIT.ring(LR + 0.004, 0.0055, 5, 18), rope, 0, LY, z + i * 0.011);
    for (const s of [-1, 1]) {
      add(g, KIT.tube([[s * (LR + 0.002), LY + 0.012, z + 0.005], [s * 0.012, 0.338, z + 0.005]], 0.0060, 0.0060, 6, 1), rope);
    }
    lashing(p, g, [0, 0.342, z + 0.005], [0, 0, 1], 0.024);
  }

  // ── dach ze skór: trzy nachodzące płaty na stronę, pasy w kolorze gracza ─
  const roofP = (s: number, z: number, v: number, lift: number): V3 => {
    // v = 0 okap, 1 kalenica
    const x = s * (0.150 - 0.142 * v);
    const y = 0.262 + 0.124 * v + lift + 0.008 * Math.sin(v * Math.PI);
    return [x, y, z];
  };
  const panels = [[-0.180, -0.072], [-0.080, 0.028], [0.020, 0.122]] as const;
  for (const s of [-1, 1]) {
    panels.forEach(([z0, z1], k) => {
      const lift = k * 0.0045;
      const fn = (u: number, v: number): V3 => {
        const z = s > 0 ? z1 - u * (z1 - z0) : z0 + u * (z1 - z0);
        const ragged = (1 - v) * (1 - v) * 0.022 * Math.abs(Math.sin(u * Math.PI * 3 + k));
        const q = roofP(s, z, v, lift);
        return [q[0] + s * ragged * 0.7, q[1] - ragged * 0.6, q[2]];
      };
      add(g, KIT.sheet(`ramRoof${s},${k}`, 9, 5, 0.010, fn), hides[(k + (s > 0 ? 0 : 1)) % 3]!);
      // pas malowany (szewron) w kolorze gracza
      const mid = (z0 + z1) / 2;
      add(g, KIT.sheet(`ramStripe${s},${k}`, 4, 8, 0.004, (u, v) => {
        const vv = 0.10 + v * 0.80;
        const zz = mid + (s > 0 ? -1 : 1) * (u - 0.5) * 0.034 + 0.020 * Math.abs(vv - 0.5) - 0.006;
        return roofP(s, zz, vv, lift + 0.0085);
      }), owner);
      for (let i = 0; i < 5; i++) {                  // szwy na krawędzi płata
        const q = roofP(s, z1 - 0.008, 0.12 + i * 0.19, lift + 0.008);
        add(g, KIT.flat(0.006, 0.006, 0.022), thong, q[0], q[1], q[2], 0, 0, -s * 0.72);
      }
    });
    pole(p, g, [s * 0.148, 0.260, -0.186], [s * 0.148, 0.260, 0.128], 0.0100);
    for (let i = 0; i < 4; i++) {
      const z = -0.150 + i * 0.086;
      add(g, KIT.tube([[s * 0.146, 0.262, z], [s * 0.158, 0.228, z + 0.006], [s * 0.154, 0.196, z]], 0.0048, 0.0035, 5, 6), thong);
      add(g, KIT.rock(0.012, 0.017, 0.012), i % 2 ? stoneDk : stone, s * 0.154, 0.186, z);
    }
  }
  pole(p, g, [0, 0.400, -0.190], [0, 0.400, 0.132], 0.0130);
  for (let i = 0; i < 4; i++) lashing(p, g, [0, 0.396, -0.150 + i * 0.084], [0, 0, 1], 0.017);
  for (let i = 0; i < 11; i++) {
    const z = -0.166 + i * 0.028;
    for (const s of [-1, 1]) {
      add(g, KIT.lock([[0, 0, 0], [s * 0.018, -0.006, 0.002], [s * 0.034, -0.026, 0]], 0.012, 0.5, [0, 1, 0], 5, 4), i % 2 ? hides[2]! : hides[1]!, s * 0.008, 0.404, z);
    }
  }
  // zwisy burtowe w kolorze gracza z obszyciem i frędzlami
  for (const s of [-1, 1]) {
    const fn = (u: number, v: number): V3 => {
      const z = s > 0 ? 0.060 - u * 0.170 : -0.110 + u * 0.170;
      return [s * (0.156 + 0.006 * Math.sin(u * Math.PI * 3) * (1 - v)), 0.176 + v * 0.086, z];
    };
    add(g, KIT.sheet(`ramDrape${s}`, 9, 3, 0.008, fn), owner);
    add(g, KIT.tube([0, 0.25, 0.5, 0.75, 1].map((u) => { const q = fn(u, 0.12); return [q[0] + s * 0.006, q[1], q[2]] as V3; }), 0.0044, 0.0044, 5, 12), cream);
    for (let i = 0; i < 9; i++) {
      const q = fn(i / 8, 0);
      add(g, KIT.tube([[0, 0, 0], [0, -0.028, 0]], 0.0050, 0.0030, 4, 1), rope, q[0], q[1], q[2]);
    }
    add(g, KIT.flat(0.006, 0.034, 0.034), cream, s * 0.164, 0.222, -0.025, Math.PI / 4);
    add(g, KIT.flat(0.007, 0.018, 0.018), thong, s * 0.166, 0.222, -0.025, Math.PI / 4);
  }

  // ── drągi do pchania i liny do ciągnięcia ────────────────────────────────
  for (const s of [-1, 1]) {
    pole(p, g, [s * 0.078, 0.074, -0.140], [s * 0.096, 0.150, -0.250], 0.0120);
    lashing(p, g, [s * 0.079, 0.078, -0.146], [s * 0.1, 0.6, -0.8], 0.017);
    add(g, KIT.tube([[s * 0.124, 0.096, 0.215], [s * 0.130, 0.040, 0.252], [s * 0.100, 0.010, 0.272], [s * 0.060, 0.008, 0.256], [s * 0.040, 0.008, 0.280]], 0.0065, 0.0065, 6, 20), rope);
    add(g, KIT.ring(0.022, 0.0065, 5, 14), rope, s * 0.040, 0.008, 0.280, Math.PI / 2);
  }
  pole(p, g, [-0.128, 0.150, -0.250], [0.128, 0.150, -0.250], 0.0110);

  // ── proporzec na maszcie z tyłu ──────────────────────────────────────────
  pole(p, g, [0, 0.335, -0.188], [0, 0.610, -0.188], 0.0090, woodDk);
  add(g, KIT.ball(0.016, 0.018, 0.016, 9, 7), stone, 0, 0.620, -0.188);
  pole(p, g, [-0.006, 0.590, -0.184], [0.128, 0.590, -0.184], 0.0055, woodDk);
  const flag = (u: number, v: number): V3 => {
    const x = 0.010 + u * 0.110;
    const drop = v < 0.5 ? 0.030 * (1 - Math.abs(u * 2 - 1)) * (1 - v * 2) : 0;
    return [x, 0.482 + v * 0.104 + drop, -0.184 + 0.012 * Math.sin(u * Math.PI * 2) * (1 - v * 0.6)];
  };
  add(g, KIT.sheet('ramFlag', 10, 6, 0.006, flag), owner);
  for (const s of [-1, 1]) {
    const q = flag(0.5, 0.64);
    add(g, KIT.flat(0.030, 0.030, 0.004), cream, q[0], q[1], q[2] + s * 0.005, 0, 0, Math.PI / 4);
    add(g, KIT.flat(0.014, 0.014, 0.004), owner, q[0], q[1], q[2] + s * 0.007, 0, 0, Math.PI / 4);
  }

  // rozrzucone kliny kamienne przy płozach (amunicja ciesielska)
  for (const [x, z, r] of [[0.066, -0.200, 0.020], [-0.050, -0.212, 0.016]] as const) add(g, KIT.rock(r, r * 0.8, r * 1.2), stoneDk, x, r * 1.05, z, 0, x * 9, 0);
  g.scale.setScalar(HEX_R);

  return finishUnit(g, p);
}

/** Zwolnienie singletonów modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeKamienZuluTaranOpus5Geometries(): void {
  KIT.dispose();
}

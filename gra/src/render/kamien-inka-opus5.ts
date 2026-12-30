/**
 * kamien-inka-opus5.ts — dwie jednostki inkaskie EPOKI KAMIENIA używane przez grę:
 *   buildMaceWarriorOpus5(ownerColor)    → Wojownik z maczugą (Chaska)
 *   buildInkaJavelineerOpus5(ownerColor) → Oszczepnik (Estólica)
 * (wywoływane z `units.ts` przez `buildNamedUnit`).
 *
 * R-WEB-GRAFIKA-KAMIEN-20261230-G2: przebudowa do stylu „avatar Roblox” wg
 * wzorca wojownika (zaokrąglone bryły, malowana twarz, kosmyki, warstwowy
 * ubiór). Klocki wspólne: `kamien-avatar-g2.ts`.
 *
 * Układ: przód = +Z, góra = +Y, LEWA ręka = +X (tarcza), PRAWA = -X (broń),
 * stopy na y = 0, broń zawsze w zamkniętej pięści. `userData['mats']` +
 * `['perTokenGeos']` (geometrie scalone per żeton, patrz `finishUnit`; bryły
 * źródłowe są singletonami modułu). Czubek figury
 * poniżej dolnej krawędzi tabliczki statystyk (0,77 HEX_R).
 *
 * Zgodność historyczna (Andy bez żelaza, bez złota u szeregowych):
 *  - Chaska: unku w szachownicę (tocapu) z czerwonym jarzmem, macana z
 *    kamienną głowicą gwiaździstą na drewnie chonta, pleciony hełm chuku,
 *    llautu, mała prostokątna tarcza wallqanqa, chuspa, spondylus, usuta.
 *  - Estólica: llautu i pióropusz bez hełmu i tarczy, unku ochrowe z pasami
 *    tkackimi, miotacz (atlatl) z kościanym hakiem, groty obsydianowe,
 *    razem 6 pocisków (1 w miotaczu, 3 w lewej ręce, 2 w kołczanie).
 *
 * KOLOR GRACZA — Chaska: peleryna yacolla, lico tarczy, obrzeże unku, boczne
 * pióra. Estólica: szarfa, pas, dół unku, pióropusz, wiązanie kucyka, kołczan.
 */

import * as THREE from 'three';
import { HEX_R } from './hexutil';
import {
  AV, Kit, Palette, add, alignY, avatarArm, avatarFist, avatarFoot, avatarHead, avatarLeg,
  band, bone, dome, finishUnit, furPatch, grp, rng, v3, type FaceStyle, type V3,
} from './kamien-avatar-g2';

const KIT = new Kit();

// ── paleta: barwniki i surowce andyjskie ───────────────────────────────────
const SKIN        = 0xc8875a;
const SKIN_SHADE  = 0xa8663f;
const SKIN_YOUNG  = 0xd69a66;
const SKIN_Y_SH   = 0xb4764a;
const HAIR        = 0x231a15;
const HAIR_HI     = 0x46342a;
const COCHINEAL   = 0xb52a30;
const OCHRE       = 0xd39a2c;
const CREAM       = 0xe8dcc0;
const BROWN_DK    = 0x4a3324;
const INDIGO      = 0x2e4a72;
const TEAL        = 0x2a9d8f;
const STONE       = 0x8a8c80;
const STONE_DK    = 0x646a62;
const OBSIDIAN    = 0x2a2430;
const CHONTA      = BROWN_DK;
const WOOD        = 0x8a6238;
const WOOD_LT     = 0xc29a58;   // trzcina i jasne drewno
const LEATHER     = 0x7a5230;
const LEATHER_DK  = 0x46301c;
const BONE        = CREAM;
const SPONDYLUS   = 0xe0602c;
const FEATHER     = 0xf6f2e8;
const EYE_WHITE   = FEATHER;
const IRIS        = LEATHER_DK;
const EYE_DK      = HAIR;
const LIP         = LEATHER;   // kreska uśmiechu (Estólica)

interface Ctx {
  p: Palette;
  g: THREE.Group;
}

function face(p: Palette, skin: number, shade: number, grin: boolean): FaceStyle {
  return {
    skin: p.m(skin, 0.72), skinShade: p.m(shade, 0.76), brow: p.m(HAIR, 0.9),
    white: p.m(EYE_WHITE, 0.45), iris: p.m(IRIS, 0.4), dark: p.m(EYE_DK, 0.35),
    // przy grymasie wargi w cieniu skóry — brązowa górna warga czytała się jak wąs
    lip: grin ? p.m(shade, 0.76) : p.m(LIP, 0.6), grin, lipHalf: 0.030,
  };
}

/** Sandał usuta: podeszwa + rzemienie przez podbicie i kostkę. */
function sandal(c: Ctx, skin: THREE.Material, x: number, z: number, yaw: number, ankle: THREE.Vector3): void {
  const f = avatarFoot(KIT, c.g, skin, x, z, yaw, 0.010);
  const sole = c.p.m(LEATHER_DK, 0.9), strap = c.p.m(LEATHER, 0.85);
  add(f, KIT.box(0.086, 0.014, 0.128, 0.007, 1), sole, 0, -0.003, 0.018);
  add(f, KIT.box(0.082, 0.010, 0.014, 0.004, 1), strap, 0, 0.042, 0.038);
  add(f, KIT.box(0.008, 0.040, 0.012, 0.003, 1), strap, 0.038, 0.022, 0.038);
  add(f, KIT.box(0.008, 0.040, 0.012, 0.003, 1), strap, -0.038, 0.022, 0.038);
  add(f, KIT.tube([[0, 0.046, 0.040], [0, 0.047, 0.062], [0, 0.020, 0.078]], 0.005, 0.004, 5, 4), strap);
  add(c.g, KIT.ring(0.036, 0.0065, 5, 14), strap, ankle.x, ankle.y + 0.010, ankle.z, Math.PI / 2);
}

/** Pierścień (opaska) wokół kończyny w punkcie `at`, prostopadły do `dir`. */
function cuff(c: Ctx, mat: THREE.Material, at: THREE.Vector3, dir: THREE.Vector3, r: number, t: number): void {
  const g = grp(c.g, at.x, at.y, at.z);
  alignY(g, dir);
  add(g, KIT.ring(r, t, 5, 14), mat, 0, 0, 0, Math.PI / 2);
}

/** Frędzle: krótkie sznurki od punktów w dół. */
function fringe(parent: THREE.Object3D, mat: THREE.Material, from: V3, to: V3, n: number, len: number, r = 0.0042): void {
  const geo = KIT.tube([[0, 0, 0], [0.0012, -len * 0.55, 0.002], [0, -len, 0]], r, r * 0.55, 4, 2);
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    add(parent, geo, mat,
      from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t);
  }
}

/** Oszczep/włócznia: drzewce, grot obsydianowy z wiązaniem, lotki. */
function dart(c: Ctx, tail: THREE.Vector3, tip: THREE.Vector3, fletch: boolean, fletchColor: number): void {
  const dir = tip.clone().sub(tail);
  const len = +dir.length().toFixed(4);
  const g = grp(c.g, tail.x, tail.y, tail.z);
  alignY(g, dir);
  add(g, KIT.tube([[0, 0, 0], [0, len - 0.050, 0]], 0.0075, 0.0068, 7, 1), c.p.m(WOOD_LT, 0.8));
  add(g, KIT.cyl(0.0105, 0.0105, 0.022, 8), c.p.m(LEATHER_DK, 0.9), 0, len - 0.052, 0);
  add(g, KIT.cyl(0.0095, 0.0095, 0.006, 8), c.p.m(BONE, 0.7), 0, len - 0.066, 0);
  add(g, KIT.lathe([[0.001, 0], [0.012, 0.004], [0.0185, 0.018], [0.011, 0.040], [0.0005, 0.062]], 6), c.p.m(OBSIDIAN, 0.28, 0.15), 0, len - 0.045, 0);
  if (fletch) {
    const fm = c.p.m(fletchColor, 0.9), wm = c.p.m(FEATHER, 0.9);
    for (let i = 0; i < 3; i++) {
      const v = grp(g, 0, 0.012, 0, 0, (i * Math.PI * 2) / 3, 0);
      add(v, KIT.lock([[0, 0, 0.006], [0, 0.026, 0.018], [0, 0.060, 0.008]], 0.010, 0.2, [1, 0, 0], 5, 5), i === 0 ? wm : fm);
    }
    add(g, KIT.cyl(0.0095, 0.0095, 0.010, 8), c.p.m(COCHINEAL, 0.85), 0, 0.074, 0);
  }
}

/** Naszyjnik z paciorków spondylusa i kości na piersi. */
function necklace(c: Ctx, z: number, y: number): void {
  const a = c.p.m(SPONDYLUS, 0.55), b = c.p.m(BONE, 0.65);
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const x = -0.058 + t * 0.116;
    const sag = Math.sin(t * Math.PI);
    add(c.g, KIT.ball(0.0085, 0.0085, 0.007, 6, 5), i % 2 ? b : a, x, y - sag * 0.032, z + sag * 0.004);
  }
  add(c.g, KIT.lathe([[0.0005, -0.026], [0.014, -0.008], [0.010, 0.004], [0.0005, 0.008]], 7), a, 0, y - 0.042, z + 0.005);
}

/** Włosy: czarna masa z tyłu i boków + kosmyki (układ głowy). */
function hairBase(c: Ctx, head: THREE.Group, seed: number, backLen: number): void {
  const H = AV.headH, W = AV.headW, D = AV.headD;
  const hm = c.p.m(HAIR, 0.92), hi = c.p.m(HAIR_HI, 0.92);
  add(head, KIT.box(W * 1.05, H * 0.74, D * 0.58, 0.052, 3), hm, 0, H * 0.11, -D * 0.25);
  add(head, dome(KIT, W * 0.515, D * 0.505, 0.066, 0.052), hm, 0, H * 0.27, -0.004);
  const rand = rng(seed);
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const x = -W * 0.46 + t * W * 0.92;
    const z = -D * 0.50 - Math.sin(t * Math.PI) * 0.010 + 0.006;
    const l = backLen * (0.85 + rand() * 0.3);
    add(head, KIT.lock([[x * 0.9, H * 0.18, z + 0.004], [x, -H * 0.18, z - 0.012], [x * 1.04, -H * 0.18 - l, z + 0.002]], 0.020, 0.55, [0, 0, 1]), i % 3 === 1 ? hi : hm);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const z = 0.030 - i * 0.030;
      add(head, KIT.lock([[s * W * 0.48, H * 0.34, z], [s * (W * 0.53 + 0.004), H * 0.02, z - 0.010], [s * W * 0.50, -H * (0.20 + i * 0.10), z - 0.020]], 0.016, 0.55, [1, 0, 0]), i === 1 ? hi : hm);
    }
  }
}

/** Grzywka pod opaską: krótkie kosmyki na czole. */
function hairFringe(c: Ctx, head: THREE.Group, y: number): void {
  const D = AV.headD;
  const hm = c.p.m(HAIR, 0.92), hi = c.p.m(HAIR_HI, 0.92);
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const x = -0.078 + t * 0.156;
    const side = Math.abs(t - 0.5) * 2;
    const z = D / 2 - 0.004 - side * side * 0.026;
    add(head, KIT.lock([[x * 0.8, y + 0.020, z - 0.012], [x, y, z + 0.008], [x + 0.012, y - 0.020 - side * 0.012, z + 0.001]], 0.0135, 0.55, [0, 0, 1]), i % 3 === 0 ? hi : hm);
  }
}

/** Llautu: pleciona wełniana taśma z rombami wokół głowy. */
function llautu(c: Ctx, head: THREE.Group, y: number): void {
  const W = AV.headW, D = AV.headD;
  const a = W / 2 + 0.006, b = D / 2 + 0.007;
  add(head, band(KIT, a, b, 0.066, 0.028, 0.007), c.p.m(COCHINEAL, 0.85), 0, y, 0);
  for (const s of [-1, 1]) add(head, band(KIT, a + 0.003, b + 0.003, 0.068, 0.007, 0.004), c.p.m(OCHRE, 0.85), 0, y + s * 0.012, 0);
  const cr = c.p.m(CREAM, 0.85), te = c.p.m(TEAL, 0.85);
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) {
      add(head, KIT.flat(0.012, 0.012, 0.005), i % 2 ? te : cr, -0.033 + i * 0.022, y, s * (b + 0.004), 0, 0, Math.PI / 4);
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// 1. CHASKA — Wojownik z maczugą
// ═══════════════════════════════════════════════════════════════════════════
export function buildMaceWarriorOpus5(ownerColor_: number): THREE.Group {
  const c: Ctx = { p: new Palette(), g: new THREE.Group() };
  const { p, g } = c;
  const skin = p.m(SKIN, 0.72), shade = p.m(SKIN_SHADE, 0.76);
  const owner = p.m(ownerColor_, 0.62);
  const cream = p.m(CREAM, 0.9), brown = p.m(BROWN_DK, 0.9), red = p.m(COCHINEAL, 0.85);
  const ochre = p.m(OCHRE, 0.85), leather = p.m(LEATHER, 0.85), leatherDk = p.m(LEATHER_DK, 0.9);
  const wool = p.m(WOOD_LT, 0.95), bone_ = p.m(BONE, 0.65);

  // ── nogi i sandały (lewa w przód) ────────────────────────────────────────
  const legL = avatarLeg(KIT, g, { skin }, [0.047, 0.205, 0], [0.062, 0.122, 0.030], [0.068, 0.048, 0.032]);
  const legR = avatarLeg(KIT, g, { skin }, [-0.047, 0.205, -0.004], [-0.064, 0.120, -0.004], [-0.074, 0.048, -0.034]);
  sandal(c, skin, 0.070, 0.036, 0.16, legL.ankle);
  sandal(c, skin, -0.078, -0.034, -0.34, legR.ankle);
  for (const l of [legL, legR]) {
    const up = l.knee.clone().sub(l.ankle).normalize();
    const at = l.knee.clone().addScaledVector(up, -0.022);
    cuff(c, red, at, up, 0.037, 0.0075);
    fringe(g, ochre, [at.x - 0.022, at.y - 0.004, at.z + 0.034], [at.x + 0.022, at.y - 0.004, at.z + 0.034], 4, 0.024);
  }

  // ── tułów: unku w szachownicę ────────────────────────────────────────────
  const TW = AV.torsoW, TD = AV.torsoD;
  add(g, KIT.box(TW, 0.170, TD, 0.032, 3), cream, 0, 0.302, 0);
  add(g, KIT.box(TW * 1.07, 0.092, TD * 1.09, 0.022, 2, 0.94, 1.04), cream, 0, 0.196, 0);
  const tile = KIT.flat(0.028, 0.026, 0.005), dot = KIT.flat(0.010, 0.010, 0.004);
  for (let row = 0; row < 6; row++) {
    const y = 0.171 + row * 0.028;
    if (row === 2) continue;                       // tu biegnie pas chumpi
    const zf = row < 2 ? TD * 0.545 * 1.0 : TD * 0.5;
    for (let col = 0; col < 5; col++) {
      if ((row + col) % 2) continue;
      const x = (col - 2) * 0.030;
      add(g, tile, brown, x, y, zf + 0.0005);       // tył zakrywa peleryna
      if ((col + row) % 4 === 0) add(g, dot, row % 2 ? ochre : red, x, y, zf + 0.0032, 0, 0, Math.PI / 4);
    }
    for (const s of [-1, 1]) {                     // boki
      for (let k = 0; k < 3; k++) {
        if ((row + k) % 2) continue;
        add(g, KIT.flat(0.005, 0.026, 0.028), brown, s * (row < 2 ? TW * 0.535 : TW * 0.5), y, (k - 1) * 0.030);
      }
    }
  }
  // czerwone jarzmo (trójkąt) z ochrową lamówką
  add(g, KIT.poly([[-0.062, 0.030], [0.062, 0.030], [0, -0.052]], 0.006), red, 0, 0.350, TD / 2 + 0.004);
  add(g, KIT.tube([[-0.064, 0.381, TD / 2 + 0.006], [-0.032, 0.338, TD / 2 + 0.009], [0, 0.296, TD / 2 + 0.008], [0.032, 0.338, TD / 2 + 0.009], [0.064, 0.381, TD / 2 + 0.006]], 0.0055, 0.0055, 5, 12), ochre);
  add(g, KIT.box(0.110, 0.018, TD * 1.06, 0.008, 1), red, 0, 0.383, 0);
  // obrzeże i frędzle u dołu (kolor gracza)
  add(g, KIT.box(TW * 1.135, 0.020, TD * 1.17, 0.008, 1), owner, 0, 0.153, 0);
  fringe(g, owner, [-0.092, 0.147, TD * 0.57], [0.092, 0.147, TD * 0.57], 12, 0.022);

  // pas chumpi z rombami i węzłem
  add(g, KIT.box(TW * 1.11, 0.032, TD * 1.15, 0.012, 1), ochre, 0, 0.229, 0);
  for (let i = 0; i < 5; i++) {
    add(g, KIT.flat(0.015, 0.015, 0.006), i % 2 ? p.m(TEAL, 0.85) : red, (i - 2) * 0.037, 0.229, TD * 0.575 + 0.001, 0, 0, Math.PI / 4);
  }
  add(g, KIT.ball(0.016, 0.014, 0.012, 10, 7), red, -0.030, 0.229, TD * 0.60);
  add(g, KIT.lock([[-0.030, 0.225, TD * 0.62], [-0.040, 0.195, TD * 0.66], [-0.044, 0.158, TD * 0.64]], 0.011, 0.45, [0, 0, 1]), ochre);
  add(g, KIT.lock([[-0.024, 0.225, TD * 0.62], [-0.016, 0.200, TD * 0.66], [-0.014, 0.170, TD * 0.64]], 0.011, 0.45, [0, 0, 1]), red);

  // chuspa na prawym biodrze
  const bag = grp(g, -0.122, 0.180, 0.022, 0, -0.45, 0.08);
  add(bag, KIT.box(0.052, 0.058, 0.032, 0.012, 1, 0.88, 1.04), p.m(INDIGO, 0.9), 0, 0, 0);
  add(bag, KIT.box(0.055, 0.022, 0.035, 0.008, 1), red, 0, 0.022, 0);
  add(bag, KIT.flat(0.046, 0.008, 0.004), cream, 0, -0.002, 0.017);
  add(bag, KIT.flat(0.046, 0.008, 0.004), ochre, 0, -0.016, 0.017);
  fringe(bag, ochre, [-0.020, -0.028, 0.008], [0.020, -0.028, 0.008], 6, 0.022);
  add(bag, KIT.tube([[0.004, 0.028, 0], [0.020, 0.050, -0.006], [0.030, 0.056, -0.012]], 0.0045, 0.0045, 5, 4), leather);

  necklace(c, TD / 2 + 0.012, 0.386);

  // ── peleryna yacolla (kolor gracza) ──────────────────────────────────────
  const capeFn = (u: number, v: number): V3 => {
    const halfW = 0.128 - 0.040 * v;
    const x = halfW * (1 - 2 * u);
    const y = 0.150 + v * 0.236;
    const flare = (1 - v) * (1 - v);
    const z = -0.072 - 0.052 * flare - 0.009 * Math.sin(u * Math.PI * 5) * (1 - v) + 0.010 * Math.pow(Math.abs(2 * u - 1), 2);
    return [x, y, z];
  };
  add(g, KIT.sheet('chaskaCape', 20, 8, 0.008, capeFn), owner);
  const edge = (v: number, off: number): V3[] => [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map((u) => {
    const q = capeFn(u, v);
    return [q[0], q[1], q[2] - off];
  });
  add(g, KIT.tube(edge(0.02, 0.002), 0.0075, 0.0075, 6, 24), ochre);
  add(g, KIT.tube(edge(0.17, 0.006), 0.0040, 0.0040, 5, 24), cream);
  for (let i = 0; i < 9; i++) {
    const q = capeFn(i / 8, 0.0);
    add(g, KIT.tube([[0, 0, 0], [0, -0.022, -0.002]], 0.0042, 0.0025, 4, 1), ochre, q[0], q[1], q[2]);
  }
  for (const s of [-1, 1]) {
    add(g, KIT.tube([capeFn(s < 0 ? 1 : 0, 1), [s * 0.092, 0.395, -0.030], [s * 0.070, 0.386, 0.040], [s * 0.020, 0.372, TD / 2 + 0.010]], 0.0095, 0.0070, 6, 10), owner);
  }
  add(g, KIT.ball(0.018, 0.018, 0.011, 10, 7), ochre, -0.052, 0.381, TD / 2 + 0.006);
  add(g, KIT.ball(0.007, 0.007, 0.006, 8, 5), red, -0.052, 0.381, TD / 2 + 0.018);

  // ── prawa ręka: macana uniesiona w bok ───────────────────────────────────
  const armR = avatarArm(KIT, g, skin, [-AV.shoulderX, AV.shoulderY, 0], [-0.190, 0.372, 0.078], [-1, -0.7, -0.15]);
  const haft = new THREE.Vector3(-0.20, 1, -0.12).normalize();
  avatarFist(KIT, g, skin, shade, armR.hand, haft, new THREE.Vector3(-0.2, 0, 1), 1);
  cuff(c, red, v3([-AV.shoulderX, AV.shoulderY, 0]).addScaledVector(armR.upper, 0.052), armR.upper, 0.038, 0.0085);
  bone(KIT, g, leather, armR.elbow.clone().lerp(armR.hand, 0.30), armR.elbow.clone().lerp(armR.hand, 0.70), 0.068, 0.070, 0.024, 1);
  cuff(c, ochre, armR.elbow.clone().lerp(armR.hand, 0.50), armR.fore, 0.037, 0.0045);

  const mace = grp(g, armR.hand.x, armR.hand.y, armR.hand.z);
  alignY(mace, haft);
  add(mace, KIT.tube([[0, -0.078, 0], [0, 0.205, 0]], 0.0125, 0.0150, 9, 1), p.m(CHONTA, 0.6));
  add(mace, KIT.ball(0.020, 0.018, 0.020, 10, 7), p.m(CHONTA, 0.6), 0, -0.084, 0);
  for (let i = 0; i < 4; i++) add(mace, KIT.ring(0.0145, 0.0042, 5, 12), leather, 0, -0.052 + i * 0.012, 0, Math.PI / 2, 0, 0.12);
  for (let i = 0; i < 3; i++) add(mace, KIT.ring(0.0150, 0.0038, 5, 12), leather, 0, 0.040 + i * 0.010, 0, Math.PI / 2);
  // pętla: opaska na nadgarstku i rzemień od niej do gałki trzonka
  const wrist = armR.elbow.clone().lerp(armR.hand, 0.64);
  cuff(c, leatherDk, wrist, armR.fore, 0.0385, 0.0052);
  const butt = armR.hand.clone().addScaledVector(haft, -0.084);
  const out = butt.clone().sub(wrist);
  out.addScaledVector(armR.fore, -out.dot(armR.fore)).normalize();
  const tie = wrist.clone().addScaledVector(out, 0.040);
  // łuk na zewnątrz i w przód od pięści, żeby rzemień nie ginął w gałce
  const side = new THREE.Vector3(-0.8, 0, 0.6);
  const low = butt.clone().addScaledVector(side, 0.032);
  const high = tie.clone().addScaledVector(side, 0.030);
  add(g, KIT.tube([butt.toArray(), low.toArray(), high.toArray(), tie.toArray()], 0.0050, 0.0050, 5, 16), leatherDk);
  const stone = p.m(STONE, 0.62, 0.05), stoneDk = p.m(STONE_DK, 0.7, 0.05);
  const mh = grp(mace, 0, 0.202, 0, 0, 0.3, 0);
  add(mh, KIT.lathe([[0.001, -0.032], [0.026, -0.028], [0.044, -0.008], [0.044, 0.008], [0.026, 0.028], [0.001, 0.032]], 12), stone);
  add(mh, KIT.ring(0.043, 0.0065, 6, 24), stoneDk, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const sp = grp(mh, 0, 0, 0, 0, (i * Math.PI) / 3, 0);
    add(sp, KIT.lathe([[0.001, 0], [0.019, 0.002], [0.0145, 0.016], [0.0005, 0.038]], 7), i % 2 ? stone : stoneDk, 0, 0, 0.037, Math.PI / 2);
  }
  add(mh, KIT.lathe([[0.001, 0], [0.017, 0.002], [0.013, 0.014], [0.0005, 0.030]], 8), stoneDk, 0, 0.028, 0);
  for (const s of [-1, 1]) {
    add(mace, KIT.tube([[s * 0.015, 0.150, 0], [0, 0.172, 0.018], [-s * 0.018, 0.186, 0]], 0.0042, 0.0042, 5, 8), leather);
    add(mace, KIT.tube([[0, 0.150, s * 0.015], [s * 0.018, 0.172, 0], [0, 0.186, -s * 0.018]], 0.0042, 0.0042, 5, 8), leather);
  }

  // ── lewa ręka i tarcza wallqanqa ─────────────────────────────────────────
  const shYaw = 0.40;
  const shN = new THREE.Vector3(Math.sin(shYaw), 0, Math.cos(shYaw));
  const armL = avatarArm(KIT, g, skin, [AV.shoulderX, AV.shoulderY, 0], [0.158, 0.262, 0.068], [1, -0.4, -0.5]);
  avatarFist(KIT, g, skin, shade, armL.hand, new THREE.Vector3(0, 1, 0), shN, -1);
  bone(KIT, g, leather, armL.elbow.clone().lerp(armL.hand, 0.25), armL.elbow.clone().lerp(armL.hand, 0.66), 0.068, 0.070, 0.024, 1);
  const sc = armL.hand.clone().addScaledVector(shN, 0.052);
  const sh = grp(g, sc.x, sc.y, sc.z, 0, shYaw, 0);
  const SW = 0.140, SH = 0.196;
  add(sh, KIT.box(SW, SH, 0.018, 0.009, 2), p.m(WOOD, 0.85), 0, 0, -0.002);
  add(sh, KIT.box(SW - 0.022, SH - 0.026, 0.008, 0.004, 1), owner, 0, 0, 0.010);
  for (const s of [-1, 1]) {
    add(sh, KIT.tube([[s * (SW / 2 - 0.006), -SH / 2 + 0.008, 0.009], [s * (SW / 2 - 0.006), SH / 2 - 0.008, 0.009]], 0.0075, 0.0075, 6, 1), leatherDk);
    add(sh, KIT.tube([[-SW / 2 + 0.008, s * (SH / 2 - 0.007), 0.009], [SW / 2 - 0.008, s * (SH / 2 - 0.007), 0.009]], 0.0085, 0.0085, 6, 1), leatherDk);
    for (let i = 0; i < 4; i++) add(sh, KIT.ball(0.0055, 0.0055, 0.0045, 7, 5), bone_, s * (SW / 2 - 0.006), -0.064 + i * 0.043, 0.0175);
    add(sh, KIT.flat(SW - 0.030, 0.012, 0.004), ochre, 0, s * 0.056, 0.0155);
  }
  add(sh, KIT.flat(0.052, 0.052, 0.005), red, 0, 0, 0.0158, 0, 0, Math.PI / 4);
  add(sh, KIT.flat(0.030, 0.030, 0.006), cream, 0, 0, 0.0175, 0, 0, Math.PI / 4);
  add(sh, KIT.ball(0.0100, 0.0100, 0.007, 10, 6), red, 0, 0, 0.022);
  fringe(sh, ochre, [-SW / 2 + 0.014, -SH / 2 - 0.004, 0.004], [SW / 2 - 0.014, -SH / 2 - 0.004, 0.004], 9, 0.028, 0.0048);
  // tył: poprzeczki i uchwyt
  for (const y of [-0.050, 0.050]) add(sh, KIT.box(SW - 0.012, 0.016, 0.008, 0.004, 1), p.m(WOOD_LT, 0.85), 0, y, -0.013);
  add(sh, KIT.tube([[0, -0.050, -0.016], [0, -0.038, -0.050], [0, 0.038, -0.050], [0, 0.050, -0.016]], 0.0085, 0.0085, 7, 10), p.m(CHONTA, 0.6));

  // ── naramiennik (lewy bark): pikowana wełna alpaki z futrem ──────────────
  const pad = grp(g, 0.134, 0.374, -0.002, 0, 0, -0.42);
  add(pad, KIT.box(0.092, 0.044, 0.108, 0.022, 3), wool, 0, 0, 0);
  add(pad, KIT.box(0.082, 0.020, 0.114, 0.009, 2), leather, 0.012, -0.022, 0);
  add(pad, KIT.box(0.086, 0.008, 0.118, 0.003, 1), red, 0.013, -0.030, 0);
  furPatch(KIT, pad, [cream, cream, p.m(WOOD, 0.95)], [0, -0.004, 0], [0.044, 0.026, 0.052], 24, 0.028, 11, 1.45, 0.5);
  fringe(pad, leatherDk, [0.050, -0.032, -0.042], [0.050, -0.032, 0.042], 5, 0.022);

  // ── głowa ────────────────────────────────────────────────────────────────
  const fs = face(p, SKIN, SKIN_SHADE, true);
  const head = avatarHead(KIT, g, fs, 0.05);
  const H = AV.headH, W = AV.headW, D = AV.headD;
  for (const s of [-1, 1]) {                       // pasy koszenili na policzkach
    for (let i = 0; i < 2; i++) {
      add(head, KIT.tube([[s * 0.056, -0.030 - i * 0.015, D / 2 - 0.001], [s * 0.072, -0.033 - i * 0.015, D / 2 - 0.005], [s * 0.088, -0.035 - i * 0.015, D / 2 - 0.018]], 0.0048, 0.0030, 5, 6, 0.6, [0, 0, 1]), red);
    }
  }
  hairBase(c, head, 31, 0.048);
  hairFringe(c, head, 0.068);
  // hełm chuku: pleciona kopuła z obręczami, nakarczek i troki
  const reed = p.m(WOOD_LT, 0.95), reedDk = p.m(WOOD, 0.95);
  add(head, dome(KIT, W / 2 + 0.005, D / 2 + 0.006, 0.066, 0.074), reed, 0, 0.074, 0);
  add(head, band(KIT, W / 2 - 0.001, D / 2, 0.064, 0.009, 0.006), reedDk, 0, 0.108, 0);
  add(head, band(KIT, W / 2 - 0.017, D / 2 - 0.015, 0.054, 0.008, 0.006), reedDk, 0, 0.128, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    add(head, KIT.tube([[Math.sin(a) * 0.108, 0.090, Math.cos(a) * 0.098], [Math.sin(a) * 0.086, 0.130, Math.cos(a) * 0.078], [Math.sin(a) * 0.018, 0.151, Math.cos(a) * 0.016]], 0.0042, 0.0034, 5, 6), reedDk);
  }
  llautu(c, head, 0.077);
  add(head, KIT.sheet('chukuNeck', 14, 3, 0.008, (u, v) => {
    const t = u * 2 - 1;
    return [-t * W * 0.50, 0.002 + v * 0.068, -D / 2 - 0.022 + 0.040 * t * t - 0.004 * (1 - v)];
  }), reedDk);
  for (const y of [0.020, 0.048]) {
    add(head, KIT.tube([-1, -0.5, 0, 0.5, 1].map((t) => [-t * W * 0.47, y, -D / 2 - 0.028 + 0.040 * t * t] as V3), 0.0036, 0.0036, 4, 10), ochre);
  }
  for (let i = 0; i < 5; i++) {
    const t = (i - 2) / 2.4;
    add(head, KIT.flat(0.012, 0.012, 0.005), i % 2 ? red : reed, -t * W * 0.47, 0.034, -D / 2 - 0.028 + 0.040 * t * t, 0, t * 0.6, Math.PI / 4);
  }
  fringe(head, red, [-W * 0.42, 0.006, -D / 2 - 0.022], [W * 0.42, 0.006, -D / 2 - 0.022], 9, 0.028);
  for (const s of [-1, 1]) {
    add(head, KIT.tube([[s * (W / 2 + 0.008), 0.070, 0.022], [s * (W / 2 + 0.006), -0.030, 0.030], [s * 0.066, -H / 2 - 0.002, 0.052], [0, -H / 2 - 0.012, 0.064]], 0.0048, 0.0048, 5, 12), leather);
    add(head, KIT.ball(0.012, 0.014, 0.012, 8, 6), red, s * (W / 2 + 0.012), 0.056, 0.020);
  }
  add(head, KIT.ball(0.012, 0.012, 0.012, 8, 6), leatherDk, 0, -H / 2 - 0.014, 0.064);
  // pióra: białe środkowe, boczne w kolorze gracza
  const white = p.m(FEATHER, 0.9);
  add(head, KIT.cyl(0.016, 0.022, 0.028, 10), ochre, 0, 0.152, 0.008);
  add(head, KIT.lock([[0, 0.150, 0.012], [0, 0.212, 0.020], [0, 0.262, -0.004]], 0.024, 0.28, [0, 0, 1], 7, 9), white);
  add(head, KIT.tube([[0, 0.150, 0.019], [0, 0.212, 0.027], [0, 0.254, 0.006]], 0.0028, 0.0015, 4, 8), reedDk);
  for (const s of [-1, 1]) {
    add(head, KIT.lock([[s * 0.008, 0.148, 0.008], [s * 0.040, 0.196, 0.008], [s * 0.066, 0.228, -0.018]], 0.022, 0.28, [0, 0, 1], 7, 9), owner);
    add(head, KIT.tube([[s * 0.008, 0.148, 0.015], [s * 0.040, 0.196, 0.015], [s * 0.060, 0.222, -0.008]], 0.0026, 0.0014, 4, 8), white);
  }

  return finishUnit(g, p);
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. ESTÓLICA — Oszczepnik z miotaczem
// ═══════════════════════════════════════════════════════════════════════════
export function buildInkaJavelineerOpus5(ownerColor_: number): THREE.Group {
  const c: Ctx = { p: new Palette(), g: new THREE.Group() };
  const { p, g } = c;
  const skin = p.m(SKIN_YOUNG, 0.72), shade = p.m(SKIN_Y_SH, 0.76);
  const owner = p.m(ownerColor_, 0.62);
  const cream = p.m(CREAM, 0.9), red = p.m(COCHINEAL, 0.85), ochre = p.m(OCHRE, 0.88);
  const teal = p.m(TEAL, 0.85), indigo = p.m(INDIGO, 0.9), white = p.m(FEATHER, 0.9);
  const leather = p.m(LEATHER, 0.85), leatherDk = p.m(LEATHER_DK, 0.9), bone_ = p.m(BONE, 0.65);
  const reed = p.m(WOOD_LT, 0.95);

  // ── nogi (szeroki rozkrok miotacza) ──────────────────────────────────────
  const legL = avatarLeg(KIT, g, { skin }, [0.045, 0.205, 0.004], [0.062, 0.124, 0.044], [0.068, 0.048, 0.054]);
  const legR = avatarLeg(KIT, g, { skin }, [-0.045, 0.205, -0.004], [-0.064, 0.118, -0.012], [-0.076, 0.048, -0.050]);
  sandal(c, skin, 0.070, 0.058, 0.10, legL.ankle);
  sandal(c, skin, -0.082, -0.050, -0.55, legR.ankle);
  for (const l of [legL, legR]) {
    const up = l.knee.clone().sub(l.ankle).normalize();
    const at = l.knee.clone().addScaledVector(up, -0.022);
    cuff(c, owner, at, up, 0.037, 0.0075);
    fringe(g, white, [at.x - 0.020, at.y - 0.004, at.z + 0.035], [at.x + 0.020, at.y - 0.004, at.z + 0.035], 3, 0.022);
  }

  // ── unku ochrowe z pasami tkackimi ───────────────────────────────────────
  const TW = AV.torsoW * 0.95, TD = AV.torsoD * 0.96;
  add(g, KIT.box(TW, 0.170, TD, 0.032, 3), ochre, 0, 0.302, 0);
  add(g, KIT.box(TW * 1.08, 0.092, TD * 1.10, 0.022, 2, 0.93, 1.05), ochre, 0, 0.196, 0);
  const band = (y: number, h: number, mat: THREE.Material, k = 1.02): void => {
    add(g, KIT.box(TW * k, h, TD * (k + 0.015), 0.006, 1), mat, 0, y, 0);
  };
  band(0.352, 0.016, red, 1.015);
  band(0.334, 0.008, indigo, 1.012);
  band(0.276, 0.006, indigo, 1.012);
  band(0.252, 0.006, red, 1.012);
  band(0.188, 0.008, indigo, 1.105);
  for (let i = 0; i < 6; i++) {                    // rząd rombów + motyw schodkowy
    const x = -0.065 + i * 0.026;
    for (const s of [1, -1]) {
      add(g, KIT.flat(0.017, 0.017, 0.005), i % 2 ? teal : red, x, 0.306, s * (TD / 2 + 0.001), 0, 0, Math.PI / 4);
      add(g, KIT.flat(0.007, 0.007, 0.006), cream, x, 0.306, s * (TD / 2 + 0.002), 0, 0, Math.PI / 4);
      add(g, KIT.flat(0.012, 0.012, 0.005), i % 2 ? indigo : cream, x, 0.204, s * (TD * 0.55 + 0.001));
      add(g, KIT.flat(0.006, 0.010, 0.005), i % 2 ? indigo : cream, x + 0.009, 0.213, s * (TD * 0.55 + 0.001));
    }
  }
  add(g, KIT.box(TW * 1.15, 0.030, TD * 1.19, 0.010, 2), owner, 0, 0.158, 0);       // dół w kolorze gracza
  add(g, KIT.box(TW * 1.16, 0.006, TD * 1.20, 0.002, 1), white, 0, 0.176, 0);
  fringe(g, cream, [-0.090, 0.144, TD * 0.57], [0.090, 0.144, TD * 0.57], 11, 0.018, 0.0038);
  fringe(g, cream, [-0.090, 0.144, -TD * 0.57], [0.090, 0.144, -TD * 0.57], 11, 0.018, 0.0038);
  add(g, KIT.box(TW * 1.12, 0.028, TD * 1.16, 0.011, 2), owner, 0, 0.228, 0);       // pas
  for (let i = 0; i < 4; i++) add(g, KIT.flat(0.012, 0.012, 0.005), white, -0.045 + i * 0.030, 0.228, TD * 0.585, 0, 0, Math.PI / 4);
  add(g, KIT.ball(0.015, 0.014, 0.011, 10, 7), owner, 0.028, 0.228, TD * 0.62);
  add(g, KIT.lock([[0.028, 0.224, TD * 0.63], [0.040, 0.196, TD * 0.66], [0.042, 0.160, TD * 0.66]], 0.011, 0.45, [0, 0, 1]), owner);
  add(g, KIT.box(0.094, 0.018, TD * 1.06, 0.008, 2), red, 0, 0.384, 0);             // dekolt

  // skośna szarfa (lewy bark → prawe biodro), przód i tył
  const zs = TD / 2 + 0.008;
  add(g, KIT.tube([[0.068, 0.394, 0.020], [0.052, 0.366, zs], [0, 0.306, zs + 0.004], [-0.062, 0.248, zs + 0.003], [-0.096, 0.226, 0.020]], 0.020, 0.020, 8, 16, 0.30, [0, 0, 1]), owner);
  add(g, KIT.tube([[0.068, 0.394, -0.020], [0.052, 0.366, -zs], [0, 0.306, -zs - 0.004], [-0.062, 0.248, -zs - 0.003], [-0.096, 0.226, -0.020]], 0.020, 0.020, 8, 16, 0.30, [0, 0, 1]), owner);
  add(g, KIT.lathe([[0.0005, -0.010], [0.017, -0.004], [0.017, 0.002], [0.0005, 0.010]], 10), bone_, 0.028, 0.338, zs + 0.010, Math.PI / 2);

  necklace(c, TD / 2 + 0.014, 0.388);

  // chuspa na lewym biodrze
  const bag = grp(g, 0.112, 0.180, 0.012, 0, 0.55, -0.08);
  add(bag, KIT.box(0.048, 0.054, 0.030, 0.011, 2, 0.88, 1.04), red, 0, 0, 0);
  add(bag, KIT.box(0.051, 0.020, 0.033, 0.008, 1), indigo, 0, 0.022, 0);
  add(bag, KIT.flat(0.044, 0.007, 0.004), cream, 0, -0.004, 0.016);
  add(bag, KIT.flat(0.044, 0.007, 0.004), teal, 0, -0.017, 0.016);
  fringe(bag, cream, [-0.018, -0.026, 0.008], [0.018, -0.026, 0.008], 5, 0.020);

  // ── kołczan trzcinowy na plecach z dwoma pociskami ───────────────────────
  // wylot za lewym barkiem: drzewca i wylot mijają kucyk (odstęp ok. 1 cm)
  const qDir = new THREE.Vector3(0.50, 1, -0.06).normalize();
  const qBase = new THREE.Vector3(0.012, 0.200, -0.092);
  const q = grp(g, qBase.x, qBase.y, qBase.z);
  alignY(q, qDir);
  add(q, KIT.lathe([[0.001, 0], [0.024, 0.004], [0.028, 0.060], [0.033, 0.200], [0.028, 0.203]], 12), reed);
  add(q, KIT.ring(0.033, 0.0062, 5, 18), leatherDk, 0, 0.198, 0, Math.PI / 2);
  add(q, KIT.ring(0.0255, 0.0055, 5, 18), leatherDk, 0, 0.012, 0, Math.PI / 2);
  add(q, KIT.cyl(0.0322, 0.0306, 0.040, 14, true), owner, 0, 0.132, 0);
  add(q, KIT.ring(0.0322, 0.0036, 4, 18), white, 0, 0.154, 0, Math.PI / 2);
  add(q, KIT.ring(0.0308, 0.0036, 4, 18), white, 0, 0.110, 0, Math.PI / 2);
  fringe(q, leather, [-0.016, 0.110, -0.030], [0.016, 0.110, -0.030], 4, 0.034);
  for (const k of [-1, 1]) {
    const a = qBase.clone().addScaledVector(qDir, 0.070).add(new THREE.Vector3(k * 0.012, 0, k * 0.008));
    const b = qBase.clone().addScaledVector(qDir, 0.400 + k * 0.018).add(new THREE.Vector3(k * 0.030, 0, k * 0.008));
    dart(c, a, b, false, ownerColor_);
  }
  // troki: z obu obręczy kołczana do kościanych kołków na szarfie
  for (const [t, r, peg] of [[0.198, 0.033, [0.047, 0.362, -0.072]], [0.012, 0.0255, [-0.040, 0.268, -0.074]]] as const) {
    const o = qBase.clone().addScaledVector(qDir, t);
    const to = v3([...peg]).sub(o);
    const from = o.addScaledVector(to.addScaledVector(qDir, -to.dot(qDir)).normalize(), r);
    const mid = from.clone().add(v3([...peg])).multiplyScalar(0.5);
    add(g, KIT.tube([from.toArray(), [mid.x, mid.y, mid.z - 0.004], [...peg]], 0.0090, 0.0090, 6, 8, 0.38, [0, 0, 1]), leather);
    add(g, KIT.ball(0.0105, 0.0105, 0.0065, 8, 5), bone_, ...peg);
  }

  // ── prawa ręka: miotacz w zamachu, oszczep w rowku ───────────────────────
  const armR = avatarArm(KIT, g, skin, [-AV.shoulderX, AV.shoulderY, 0], [-0.176, 0.430, -0.040], [-1, -0.45, -0.35]);
  const aDir = new THREE.Vector3(-0.28, 0.14, 1).normalize();
  avatarFist(KIT, g, skin, shade, armR.hand, aDir, new THREE.Vector3(-1, 0, 0), 1);
  cuff(c, owner, v3([-AV.shoulderX, AV.shoulderY, 0]).addScaledVector(armR.upper, 0.052), armR.upper, 0.038, 0.0085);
  bone(KIT, g, leather, armR.elbow.clone().lerp(armR.hand, 0.30), armR.elbow.clone().lerp(armR.hand, 0.66), 0.067, 0.069, 0.024, 2);

  const atl = grp(g, armR.hand.x, armR.hand.y, armR.hand.z);
  alignY(atl, aDir);                               // lokalne +Y = w przód, lokalne -Z = góra
  const wood = p.m(WOOD, 0.75), woodLt = p.m(WOOD_LT, 0.75);
  add(atl, KIT.box(0.022, 0.215, 0.014, 0.006, 2), wood, 0, -0.050, -0.012);
  add(atl, KIT.tube([[0, -0.035, 0], [0, 0.072, 0]], 0.0115, 0.0125, 8, 1), wood);
  for (const s of [-1, 1]) add(atl, KIT.tube([[s * 0.0095, -0.150, -0.022], [s * 0.0095, 0.050, -0.022]], 0.0042, 0.0042, 5, 1), woodLt);
  add(atl, KIT.tube([[0, -0.135, -0.014], [0, -0.163, -0.026], [0, -0.160, -0.052], [0, -0.146, -0.056]], 0.0085, 0.0045, 7, 10), bone_);
  add(atl, KIT.ring(0.0150, 0.0045, 5, 12), leatherDk, 0, -0.118, -0.012, Math.PI / 2);
  add(atl, KIT.ring(0.0150, 0.0045, 5, 12), owner, 0, -0.104, -0.012, Math.PI / 2);
  for (const s of [-1, 1]) add(atl, KIT.ball(0.0085, 0.0085, 0.0085, 8, 6), bone_, s * 0.018, 0.048, 0);
  // palce przytrzymujące oszczep
  add(atl, KIT.tube([[-0.020, 0.012, -0.024], [-0.006, 0.014, -0.052], [0.014, 0.014, -0.044]], 0.0085, 0.0070, 6, 8), skin);
  const up = new THREE.Vector3(0, 1, 0).addScaledVector(aDir, -aDir.y).normalize();
  const rest = armR.hand.clone().addScaledVector(up, 0.035);
  dart(c, rest.clone().addScaledVector(aDir, -0.156), rest.clone().addScaledVector(aDir, 0.232), true, ownerColor_);

  // ── lewa ręka z trzema zapasowymi ────────────────────────────────────────
  const armL = avatarArm(KIT, g, skin, [AV.shoulderX, AV.shoulderY, 0], [0.170, 0.262, 0.074], [1, -0.35, -0.5]);
  const sDir = new THREE.Vector3(0.14, 1, 0.06).normalize();
  avatarFist(KIT, g, skin, shade, armL.hand, sDir, new THREE.Vector3(0, 0, 1), -1);
  bone(KIT, g, leather, armL.elbow.clone().lerp(armL.hand, 0.30), armL.elbow.clone().lerp(armL.hand, 0.66), 0.067, 0.069, 0.024, 2);
  for (let k = 0; k < 3; k++) {
    const off = new THREE.Vector3((k - 1) * 0.011, 0, k === 1 ? 0.009 : -0.005);
    const spread = new THREE.Vector3((k - 1) * 0.030, 0, 0);
    const a = armL.hand.clone().add(off).addScaledVector(sDir, -0.165);
    const b = armL.hand.clone().add(off).add(spread).addScaledVector(sDir, 0.285 - (k === 1 ? 0 : 0.022));
    dart(c, a, b, true, ownerColor_);
  }

  // ── naramiennik (lewy bark): pleciona nakładka ze sznurów ────────────────
  const pad = grp(g, 0.130, 0.376, -0.002, 0, 0, -0.45);
  add(pad, KIT.box(0.078, 0.028, 0.098, 0.014, 2), reed, 0, 0, 0);
  for (let i = 0; i < 5; i++) {
    add(pad, KIT.tube([[-0.038, 0.012, -0.036 + i * 0.018], [0, 0.020, -0.036 + i * 0.018], [0.040, 0.008, -0.036 + i * 0.018]], 0.0075, 0.0070, 6, 6), i % 2 ? red : cream);
  }
  add(pad, KIT.box(0.018, 0.024, 0.104, 0.008, 1), owner, 0.038, -0.004, 0);
  fringe(pad, owner, [0.042, -0.014, -0.040], [0.042, -0.014, 0.040], 6, 0.028);

  // ── głowa ────────────────────────────────────────────────────────────────
  const fs = face(p, SKIN_YOUNG, SKIN_Y_SH, false);
  const head = avatarHead(KIT, g, fs, -0.06);
  const H = AV.headH, W = AV.headW, D = AV.headD;
  for (const s of [-1, 1]) {
    add(head, KIT.tube([[s * 0.054, -0.030, D / 2 - 0.001], [s * 0.074, -0.028, D / 2 - 0.006], [s * 0.090, -0.022, D / 2 - 0.018]], 0.0046, 0.0030, 5, 6, 0.6, [0, 0, 1]), white);
    add(head, KIT.tube([[s * 0.056, -0.043, D / 2 - 0.002], [s * 0.076, -0.043, D / 2 - 0.008], [s * 0.089, -0.040, D / 2 - 0.019]], 0.0046, 0.0030, 5, 6, 0.6, [0, 0, 1]), red);
  }
  hairBase(c, head, 77, 0.022);
  hairFringe(c, head, 0.066);
  // czubek włosów
  const hm = p.m(HAIR, 0.92), hi = p.m(HAIR_HI, 0.92);
  add(head, dome(KIT, W * 0.50, D * 0.50, 0.066, 0.062), hm, 0, 0.078, -0.004);
  for (let i = 0; i < 9; i++) {
    const x = -0.074 + i * 0.0185;
    add(head, KIT.lock([[x * 0.4, 0.140, -0.038], [x, 0.134 - Math.abs(x) * 0.25, 0.022], [x * 1.18, 0.092, 0.078]], 0.015, 0.5, [0, 1, 0]), i % 3 === 1 ? hi : hm);
  }
  llautu(c, head, 0.076);
  // długi kucyk z wiązaniem w kolorze gracza
  add(head, KIT.ball(0.030, 0.028, 0.026, 10, 7), hm, 0, 0.040, -D / 2 - 0.014);
  add(head, KIT.ring(0.022, 0.0090, 6, 14), owner, 0, 0.014, -D / 2 - 0.022, Math.PI / 2 - 0.35);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.013;
    add(head, KIT.lock([[x * 0.5, 0.018, -D / 2 - 0.022], [x * 1.5, -0.050, -D / 2 - 0.042], [x * 1.2, -0.128 - (i % 2) * 0.014, -D / 2 - 0.024]], 0.019, 0.7, [0, 0, 1]), i === 1 ? hi : hm);
  }
  // pióropusz w kolorze gracza z białym czubkiem (nad lewą skronią)
  add(head, KIT.cyl(0.014, 0.018, 0.026, 10), ochre, 0.052, 0.100, D * 0.56);
  for (const [dx, h, lean] of [[-0.030, 0.214, -0.024], [0, 0.240, 0], [0.030, 0.212, 0.024]] as const) {
    add(head, KIT.lock([[0.052, 0.106, D * 0.56], [0.052 + dx * 0.6, 0.168, D * 0.52 - 0.010], [0.052 + dx + lean, h, D * 0.34 - 0.012]], 0.022, 0.30, [0, 0, 1], 7, 9), owner);
    add(head, KIT.ball(0.008, 0.016, 0.005, 8, 6), white, 0.052 + dx + lean, h - 0.008, D * 0.34 - 0.012, -0.5, 0, -dx * 6);
  }
  fringe(head, red, [-W * 0.36, 0.064, -D * 0.56], [W * 0.36, 0.064, -D * 0.56], 8, 0.026);

  return finishUnit(g, p);
}

/** Zwolnienie singletonów modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeKamienInkaOpus5Geometries(): void {
  KIT.dispose();
}

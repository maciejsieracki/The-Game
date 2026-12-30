/**
 * braz-g7-lewant.ts — PIECHOTA HETYCKA („Hittite Infantry”) i WOJOWNIK FENICKI („Phoenician Warrior”),
 * epoka BRĄZU, styl avatara Roblox (R-WEB-GRAFIKA-BRAZ-20261230-G7).
 *
 * Opisy: dyspozycje/autobot/runs/R-WEB-GRAFIKA-BRAZ-20261230-G7/opisy-jednostek.md.
 * Układ: przód = +Z, lewa ręka = +X (tarcza), prawa = -X (broń), stopy na y = 0.
 */
import * as THREE from 'three';
import { V, TEAM, TEAM_DK, rbox, ell, cyl, cone, prism, shell, superR } from './kamien-roblox-g1';
import {
  B, arm, head, fist, torso, sash, belt, leaf, rig, metalAt, type BrazRig, type Skin,
} from './braz-roblox-avatar';
import { INK, INK_LT, shieldFrame, ovalPts, rimPts, spear, boot, stride, skirt, skirtBand, zigzag, shoulderCap, hairMass, beardMass } from './braz-g7-wspolne';

// ── Piechota hetycka ────────────────────────────────────────────────────────

const HSKIN: Skin = { base: 0xd59a68, dk: 0xb57a4a };
const WOOL = 0xe6dab8, WOOL_DK = 0xc4b48c, RUST = 0x8c3a22;

/** Zarys tarczy ósemkowej (dwa płaty i przewężenie). */
function fig8Pts(k: number): [number, number][] {
  const half: [number, number][] = [[0, 0.46], [0.11, 0.448], [0.2, 0.395], [0.243, 0.31], [0.238, 0.215], [0.19, 0.125], [0.128, 0.055],
    [0.112, 0], [0.128, -0.055], [0.19, -0.125], [0.238, -0.215], [0.243, -0.31], [0.2, -0.395], [0.11, -0.448], [0, -0.46]];
  const pts: [number, number][] = [...half];
  for (let i = half.length - 2; i > 0; i--) pts.push([-half[i]![0], half[i]![1]]);
  return pts.map(([x, y]) => [x * k, y * k]);
}

export function sculptHetyta(): BrazRig {
  const r = rig(211);
  const s = r.s, m = r.m;
  const [L, R] = stride(r, HSKIN, 'bare', 0.11, -0.09);
  boot(r, L, B.leather, 'up');
  boot(r, R, B.leather, 'up');

  // biodra: tunika do kolan, zygzak, lamówka gracza, szeroki pas z brązowych płytek
  const hips = s.grp(s.root, 0, 0, 0, -0.03);
  s.add(hips, rbox(0.5, 0.2, 0.3, 0.09), WOOL_DK, { y: 0.755 });
  skirt(s, hips, WOOL, 0.45);
  skirtBand(s, hips, TEAM, 0.45, 0.45, 0.5);
  skirtBand(s, hips, RUST, 0.45, 0.515, 0.53);
  zigzag(s, hips, RUST, 0.45, 0.57, 0.025, 13);
  skirtBand(s, hips, RUST, 0.45, 0.61, 0.625, 0.05, 0.012, true);
  s.add(hips, shell(() => [0.345, 0.248], 0.775, 0.9, { t: 0.03, N: 32, R: 1 }), B.leatherDk);
  const mHips = metalAt(r, hips);
  for (let i = 0; i < 16; i++) {
    const th = (i / 16) * Math.PI * 2, rd = superR(0.348, 0.251, 4.5, th);
    m.add(mHips, rbox(0.085, 0.095, 0.022, 0.009), i % 2 ? B.bronzeLt : B.bronze, { x: Math.sin(th) * rd, y: 0.838, z: Math.cos(th) * rd, ry: th });
    m.add(mHips, ell(0.014, 0.014, 0.01, 6, 4), B.bronzeDk, { x: Math.sin(th) * (rd + 0.014), y: 0.838, z: Math.cos(th) * (rd + 0.014), ry: th, detail: true });
  }
  sash(s, hips, 0.352, 0.255, -0.17, 0.3, 0.765);
  // sierpowaty toporek za pasem na prawym biodrze
  const axe = s.grp(hips, -0.375, 0.79, 0.06);
  axe.rotation.set(0.45, 0, -0.12);
  s.add(axe, cyl(0.022, 0.026, 0.36, 8), B.woodDk, { y: -0.06 });
  s.add(axe, rbox(0.055, 0.07, 0.05, 0.015), B.strap, { y: -0.22 });
  const mAxe = metalAt(r, axe);
  m.add(mAxe, prism([[0, -0.045], [0.05, -0.05], [0.12, -0.02], [0.135, 0.05], [0.09, 0.11], [0.02, 0.135], [0.06, 0.075], [0.05, 0.04], [0, 0.035]], 0.028), B.bronze,
    { y: 0.1, z: 0.014, ry: Math.PI / 2 });

  // tors: tunika z krótkimi rękawami, ozdobny dekolt i ukośny rzemień
  const up = s.grp(s.root, 0, 0, 0, 0.04);
  const { A, Bz } = torso(s, up, HSKIN);
  s.add(up, shell((v) => { const y = 0.82 + 0.42 * v; return [A(y) + 0.024, Bz(y) + 0.028]; }, 0.82, (th) => 1.265 - 0.04 * Math.pow(Math.abs(Math.sin(th)), 3), { t: 0.02, N: 40, R: 3, n: 5 }), WOOL, { grain: 0.04 });
  s.add(up, rbox(0.46, 0.09, 0.3, 0.045), WOOL, { y: 1.27 });
  s.tube(up, [V(-0.14, 1.31, 0.15), V(-0.07, 1.21, Bz(1.21) + 0.034), V(0, 1.17, Bz(1.17) + 0.038), V(0.07, 1.21, Bz(1.21) + 0.034), V(0.14, 1.31, 0.15)], RUST,
    { w: 0.026, t: 0.01, seg: 14, rad: 4, c: V(0, 1.2, 0) });
  for (const x of [-0.17, -0.085, 0.085, 0.17]) s.add(up, rbox(0.022, 0.28, 0.014, 0.006), WOOL_DK, { x, y: 1.02, z: Bz(1.02) + 0.028, detail: true });
  s.tube(up, [V(0.235, 1.3, 0.1), V(0.12, 1.14, Bz(1.14) + 0.04), V(-0.05, 1.0, Bz(1.0) + 0.042), V(-0.2, 0.88, Bz(0.9) + 0.035)], B.leatherDk,
    { w: 0.038, t: 0.012, seg: 10, rad: 4, nrm: V(0, 0, 1) });
  const mUp = metalAt(r, up);
  m.add(mUp, ell(0.052, 0.052, 0.02, 12, 6), B.bronzeLt, { x: 0.055, y: 1.085, z: Bz(1.085) + 0.055 });

  // PRAWA ręka: włócznia pionowo
  const SR = V(-0.4, 1.215, 0.02);
  const ER = SR.clone().addScaledVector(V(-0.66, -0.75, 0.02).normalize(), 0.28);
  const HR = ER.clone().addScaledVector(V(-0.04, 0.22, 0.97).normalize(), 0.31);
  arm(s, SR, ER, HR, V(0.8, 0.1, 0.6), HSKIN, { sleeve: WOOL, trim: RUST, bracer: B.leatherDk });
  shoulderCap(s, SR, ER, V(0.8, 0.1, 0.6), WOOL);
  const sd = V(-0.05, 1, 0.06).normalize();
  const sp = s.frame(s.root, HR, HR.clone().add(sd), HR.clone().sub(ER));
  fist(s, sp, 1, HSKIN);
  spear(r, sp, { below: HR.y - 0.12, above: 2.14 - HR.y, pennant: TEAM, pennantDk: TEAM_DK });

  // LEWA ręka: tarcza ósemkowa
  const SL = V(0.4, 1.21, 0.02);
  const EL = SL.clone().addScaledVector(V(0.45, -0.86, 0.15).normalize(), 0.27);
  const HL = EL.clone().addScaledVector(V(0.2, 0.06, 0.95).normalize(), 0.28);
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), HSKIN, { sleeve: WOOL, trim: RUST, bracer: B.leatherDk });
  shoulderCap(s, SL, EL, V(-0.6, 0.2, 0.6), WOOL);
  const nS = V(0.5, 0.06, 0.86).normalize();
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.86, 0.05, 0.5)), nS);
  fist(s, fl, -1, HSKIN);
  const { sh, mg } = shieldFrame(r, HL.clone().addScaledVector(nS, 0.14).add(V(0.09, -0.03, 0)), nS);
  s.add(sh, prism(fig8Pts(1), 0.045), B.leather, { z: -0.022, grain: 0.1 });
  s.add(sh, prism(fig8Pts(0.83), 0.02), B.linenLt, { z: 0.02 });
  s.add(sh, prism(fig8Pts(0.76), 0.02), TEAM, { z: 0.026 });
  for (const [x, y, rx, ry] of [[-0.1, 0.27, 0.05, 0.075], [0.11, 0.33, 0.035, 0.04], [0.09, -0.27, 0.055, 0.08], [-0.11, -0.33, 0.035, 0.04]] as [number, number, number, number][]) {
    s.add(sh, ell(rx, ry, 0.008, 10, 5), B.linenLt, { x, y, z: 0.047, rz: x * 3 });
  }
  m.tube(mg, rimPts(fig8Pts(1), 0.018), B.bronze, { w: 0.022, t: 0.022, closed: true, seg: 56, rad: 5, nrm: V(0, 0, 1) });
  m.add(mg, rbox(0.04, 0.78, 0.028, 0.012), B.bronze, { z: 0.052 });
  m.add(mg, ell(0.075, 0.075, 0.06, 14, 6, Math.PI / 2), B.bronzeLt, { z: 0.056, rx: Math.PI / 2 });
  for (const y of [-0.36, -0.2, 0.2, 0.36]) m.add(mg, ell(0.022, 0.022, 0.018, 8, 4), B.bronzeLt, { y, z: 0.066 });
  s.add(sh, rbox(0.3, 0.055, 0.03, 0.012), B.wood, { z: -0.036 });
  s.add(sh, rbox(0.05, 0.6, 0.024, 0.01), B.woodDk, { z: -0.032 });

  // głowa: ogolona twarz, hełm z policzkami, pióropusz, długie włosy i warkocz
  const g = head(s, { yaw: 0.07, mouth: 'calm' }, HSKIN);
  s.add(g, rbox(0.575, 0.4, 0.3, 0.14, { k: 2 }), INK, { y: 0.01, z: -0.12 });
  for (const q of [-1, 1]) {
    s.tube(g, [V(q * 0.285, 0.1, -0.02), V(q * 0.318, -0.08, -0.06), V(q * 0.29, -0.24, -0.09), V(q * 0.21, -0.36, -0.14)], INK,
      { w: 0.07, t: 0.04, seg: 8, rad: 6, c: V(0, -0.1, 0), taper: (u) => 1 - 0.55 * u });
  }
  // gruby warkocz
  const braid: [number, number, number][] = [[-0.12, -0.29, 0.105], [-0.235, -0.31, 0.098], [-0.345, -0.315, 0.09], [-0.45, -0.31, 0.082], [-0.55, -0.305, 0.07], [-0.635, -0.3, 0.056]];
  braid.forEach(([y, z, rr], i) => {
    s.add(g, ell(rr, 0.075, rr * 0.78, 10, 7), i % 2 ? INK_LT : INK, { y, z, x: (i % 2 ? 0.014 : -0.014), rz: i % 2 ? 0.35 : -0.35 });
  });
  s.add(g, cyl(0.05, 0.05, 0.04, 10), TEAM, { y: -0.69, z: -0.297 });
  s.tube(g, [V(0, -0.69, -0.297), V(0, -0.79, -0.3)], INK, { w: 0.045, seg: 3, rad: 6, taper: leaf, nrm: V(0, 0, -1) });
  // hełm
  const gm = metalAt(r, g);
  m.add(gm, ell(0.315, 0.2, 0.3, 24, 8, Math.PI / 2), B.bronze, { y: 0.17 });
  m.add(gm, cone(0.19, 0.2, 16), B.bronze, { y: 0.39 });
  m.add(gm, shell((v) => [0.342 - 0.016 * v, 0.327 - 0.016 * v], 0.145, 0.2, { t: 0.05, N: 36, n: 3 }), B.bronzeDk);
  m.add(gm, shell(() => [0.318, 0.303], 0.215, 0.235, { t: 0.022, N: 32, R: 1, n: 2.5 }), B.bronzeLt);
  m.tube(gm, [V(0, 0.19, 0.318), V(0, 0.33, 0.215), V(0, 0.47, 0.03), V(0, 0.38, -0.16), V(0, 0.19, -0.31)], B.bronzeLt, { w: 0.018, t: 0.02, seg: 14, rad: 5, c: V(0, 0.1, 0) });
  for (const q of [-1, 1]) {
    const ck = s.grp(gm, q * 0.303, 0.01, 0.03);
    ck.rotation.set(0, q * Math.PI / 2, 0);
    m.add(ck, prism([[-0.11, 0.14], [0.11, 0.14], [0.085, -0.04], [0.03, -0.17], [-0.035, -0.17], [-0.095, -0.04]], 0.03), B.bronze, { z: -0.012 });
    m.add(ck, ell(0.035, 0.035, 0.016, 10, 5), B.bronzeLt, { y: 0.02, z: 0.022 });
  }
  m.add(gm, cyl(0.04, 0.052, 0.09, 10), B.bronzeDk, { y: 0.51 });
  m.add(gm, ell(0.05, 0.022, 0.05, 10, 5), B.bronzeLt, { y: 0.555 });
  // długi pióropusz w kolorze gracza spływający na plecy
  s.tube(g, [V(0, 0.55, 0.0), V(0, 0.69, -0.1), V(0, 0.64, -0.29), V(0, 0.42, -0.43), V(0, 0.14, -0.46), V(0, -0.12, -0.48)], TEAM,
    { w: 0.07, t: 0.052, seg: 18, rad: 8, nrm: V(1, 0, 0).cross(V(0, 0.3, 1)).normalize(), taper: (u) => 0.45 + 0.75 * Math.sin(Math.min(1, u * 1.1) * Math.PI * 0.82) });
  for (const q of [-1, 1]) {
    s.tube(g, [V(q * 0.02, 0.55, -0.02), V(q * 0.07, 0.64, -0.2), V(q * 0.085, 0.42, -0.4), V(q * 0.095, 0.12, -0.44), V(q * 0.075, -0.06, -0.47)], TEAM_DK,
      { w: 0.038, t: 0.022, seg: 14, rad: 5, c: V(0, 0.1, 0), taper: (u) => 0.4 + 0.75 * Math.sin(Math.min(1, u * 1.05 + 0.05) * Math.PI) });
  }
  return r;
}

// ── Wojownik fenicki ────────────────────────────────────────────────────────

const PSKIN: Skin = { base: 0xcf9260, dk: 0xae7344 };
const PURPLE = 0x86206a, PURPLE_DK = 0x571047, FELT = 0xeedfb8, FELT_DK = 0xc9b58a, ROPE = 0xc9a66a;

export function sculptFenicjanin(): BrazRig {
  const r = rig(227);
  const s = r.s, m = r.m;
  stride(r, PSKIN, 'sandals', 0.12, -0.08);

  // biodra: purpurowa tunika z frędzlami, pas, szarfa, lina i mieszek
  const hips = s.grp(s.root, 0, 0, 0, -0.03);
  s.add(hips, rbox(0.5, 0.2, 0.3, 0.09), PURPLE_DK, { y: 0.755 });
  skirt(s, hips, PURPLE, 0.47, 0.045, 0.016);
  skirtBand(s, hips, PURPLE_DK, 0.47, 0.485, 0.535, 0.045, 0.016);
  skirtBand(s, hips, B.bronzeLt, 0.47, 0.548, 0.562, 0.045, 0.016);
  for (let i = 0; i < 30; i++) {
    const th = (i / 30) * Math.PI * 2, rd = superR(0.375, 0.277, 4.5, th);
    s.add(hips, new THREE.BoxGeometry(0.028, 0.085, 0.022), i % 2 ? TEAM : TEAM_DK, { x: Math.sin(th) * rd, y: 0.448, z: Math.cos(th) * rd, ry: th });
  }
  belt(s, hips, 0.335, 0.237, false);
  sash(s, hips, 0.342, 0.244, 0.13, 0.33, 0.79);
  // zwój liny na lewym biodrze
  const coil = s.grp(hips, 0.405, 0.69, -0.03);
  coil.rotation.y = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    const rr = 0.105 - i * 0.008;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; pts.push(V(Math.cos(a) * rr, Math.sin(a) * rr * 1.12 - i * 0.008, i * 0.022 - 0.022)); }
    s.tube(coil, pts, i === 1 ? B.sinew : ROPE, { w: 0.02, closed: true, seg: 22, rad: 5 });
  }
  s.add(coil, rbox(0.05, 0.09, 0.09, 0.02), B.leatherDk, { y: 0.11 });
  // mieszek kupiecki na prawym biodrze
  s.add(hips, ell(0.085, 0.095, 0.07, 12, 8), B.leather, { x: -0.385, y: 0.66, z: 0.04, grain: 0.1 });
  s.add(hips, cyl(0.042, 0.052, 0.045, 10), B.leatherDk, { x: -0.385, y: 0.755, z: 0.04 });
  s.add(hips, cyl(0.05, 0.05, 0.015, 10), B.sinew, { x: -0.385, y: 0.738, z: 0.04 });

  // tors: tunika + lniany pikowany napierśnik z brązową płytką
  const up = s.grp(s.root, 0, 0, 0, 0.04);
  const { A, Bz } = torso(s, up, PSKIN);
  s.add(up, shell((v) => { const y = 0.82 + 0.44 * v; return [A(y) + 0.022, Bz(y) + 0.026]; }, 0.82, (th) => 1.28 - 0.04 * Math.pow(Math.abs(Math.sin(th)), 3), { t: 0.02, N: 40, R: 3, n: 5 }), PURPLE, { grain: 0.04 });
  s.add(up, rbox(0.45, 0.09, 0.3, 0.045), PURPLE, { y: 1.27 });
  s.add(up, shell((v) => { const y = 0.85 + 0.31 * v; return [A(y) + 0.043, Bz(y) + 0.048]; }, 0.87, 1.175, { t: 0.026, N: 40, R: 2, n: 5 }), FELT, { grain: 0.05 });
  for (const y of [0.88, 1.165]) s.add(up, shell(() => [A(y) + 0.05, Bz(y) + 0.055], y - 0.018, y + 0.018, { t: 0.016, N: 32, R: 1, n: 5 }), B.leather);
  for (const x of [-0.19, -0.115, 0.115, 0.19]) for (const q of [-1, 1]) {
    s.add(up, rbox(0.016, 0.24, 0.012, 0.005), FELT_DK, { x, y: 1.02, z: q * (Bz(1.02) + 0.049) });
  }
  for (const q of [-1, 1]) {
    s.tube(up, [V(q * 0.17, 1.15, Bz(1.15) + 0.05), V(q * 0.2, 1.3, 0.14), V(q * 0.205, 1.33, 0), V(q * 0.2, 1.3, -0.14), V(q * 0.17, 1.15, -Bz(1.15) - 0.05)], FELT_DK,
      { w: 0.05, t: 0.016, seg: 14, rad: 5, c: V(0, 1.1, 0) });
  }
  const mUp = metalAt(r, up);
  m.add(mUp, ell(0.11, 0.11, 0.026, 18, 7), B.bronze, { y: 1.06, z: Bz(1.06) + 0.062 });
  m.add(mUp, ell(0.04, 0.04, 0.02, 10, 5), B.bronzeLt, { y: 1.06, z: Bz(1.06) + 0.086 });
  for (const q of [-1, 1]) m.add(mUp, ell(0.026, 0.026, 0.016, 8, 4), B.bronzeLt, { x: q * 0.172, y: 1.155, z: Bz(1.155) + 0.064 });

  // PRAWA ręka: krótki liściasty miecz wysunięty w przód-bok
  const SR = V(-0.4, 1.21, 0.02);
  const ER = SR.clone().addScaledVector(V(-0.6, -0.76, 0.12).normalize(), 0.28);
  const HR = ER.clone().addScaledVector(V(-0.22, 0.28, 0.93).normalize(), 0.3);
  arm(s, SR, ER, HR, V(0.8, 0.1, 0.6), PSKIN, { sleeve: PURPLE, trim: FELT, bracer: B.leather });
  shoulderCap(s, SR, ER, V(0.8, 0.1, 0.6), PURPLE);
  const sd = V(-0.36, 0.76, 0.52).normalize();
  const sw = s.frame(s.root, HR, HR.clone().add(sd), V(0.55, -0.2, 0.83));
  fist(s, sw, 1, PSKIN);
  const msw = metalAt(r, sw);
  s.add(sw, cyl(0.03, 0.032, 0.2, 10), B.bone, { y: -0.005 });
  for (const y of [-0.055, -0.01, 0.035]) s.add(sw, cyl(0.035, 0.035, 0.016, 10, true), B.strap, { y });
  m.add(msw, ell(0.048, 0.036, 0.048, 10, 6), B.bronzeLt, { y: -0.135 });
  m.add(msw, rbox(0.19, 0.04, 0.07, 0.016), B.bronze, { y: 0.108 });
  const blade: [number, number][] = [[-0.038, 0], [0.038, 0], [0.052, 0.12], [0.075, 0.3], [0.056, 0.43], [0, 0.545], [-0.056, 0.43], [-0.075, 0.3], [-0.052, 0.12]];
  m.add(msw, prism(blade, 0.028), B.bronze, { y: 0.125, z: -0.014 });
  for (const q of [-1, 1]) {
    m.tube(msw, [V(0, 0.13, q * 0.015), V(0, 0.36, q * 0.017), V(0, 0.61, q * 0.006)], B.bronzeLt,
      { w: 0.015, t: 0.012, seg: 6, rad: 4, nrm: V(0, 0, q), taper: (u) => 1 - 0.7 * u });
  }

  // LEWA ręka: okrągła tarcza z malowanym okiem
  const SL = V(0.4, 1.21, 0.02);
  const EL = SL.clone().addScaledVector(V(0.45, -0.86, 0.2).normalize(), 0.27);
  const HL = EL.clone().addScaledVector(V(0.14, 0.2, 0.96).normalize(), 0.29);
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), PSKIN, { sleeve: PURPLE, trim: FELT, bracer: B.leather });
  shoulderCap(s, SL, EL, V(-0.6, 0.2, 0.6), PURPLE);
  const nS = V(0.46, 0.1, 0.88).normalize();
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.89, 0.05, 0.45)), nS);
  fist(s, fl, -1, PSKIN);
  const { sh, mg } = shieldFrame(r, HL.clone().addScaledVector(nS, 0.16).add(V(0.05, -0.05, 0)), nS);
  const R0 = 0.33;
  s.add(sh, cyl(R0, R0, 0.038, 32), B.woodDk, { rx: Math.PI / 2 });
  s.add(sh, cyl(R0 - 0.03, R0 - 0.03, 0.03, 32), TEAM, { z: 0.018, rx: Math.PI / 2 });
  m.tube(mg, rimPts(ovalPts(R0 - 0.004, R0 - 0.004, 2, 28), 0.022), B.bronze, { w: 0.028, t: 0.026, closed: true, seg: 44, rad: 6, nrm: V(0, 0, 1) });
  m.tube(mg, rimPts(ovalPts(0.235, 0.235, 2, 24), 0.038), B.bronzeLt, { w: 0.012, t: 0.012, closed: true, seg: 40, rad: 4, nrm: V(0, 0, 1) });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.13;
    m.add(mg, ell(0.02, 0.02, 0.014, 6, 4), B.bronzeLt, { x: Math.cos(a) * 0.272, y: Math.sin(a) * 0.272, z: 0.04 });
  }
  // oko (oculus)
  const eye: [number, number][] = [[-0.185, 0], [-0.11, 0.072], [0, 0.1], [0.11, 0.072], [0.185, 0], [0.11, -0.072], [0, -0.1], [-0.11, -0.072]];
  s.add(sh, prism(eye, 0.012), B.eye, { z: 0.03 });
  s.tube(sh, rimPts(eye, 0.044), INK, { w: 0.016, t: 0.008, closed: true, seg: 24, rad: 4, nrm: V(0, 0, 1) });
  s.add(sh, ell(0.066, 0.066, 0.016, 14, 7), 0x1f5f7a, { z: 0.046 });
  s.add(sh, ell(0.034, 0.034, 0.012, 10, 6), INK, { z: 0.058 });
  s.add(sh, ell(0.013, 0.013, 0.008, 6, 4), B.eye, { x: 0.022, y: 0.022, z: 0.068 });
  s.tube(sh, [V(-0.2, 0.09, 0.04), V(-0.06, 0.158, 0.04), V(0.09, 0.152, 0.04), V(0.21, 0.08, 0.04)], INK, { w: 0.018, t: 0.008, seg: 10, rad: 4, nrm: V(0, 0, 1) });
  s.add(sh, rbox(0.5, 0.055, 0.03, 0.012), B.wood, { z: -0.034 });
  s.add(sh, rbox(0.17, 0.2, 0.05, 0.024), B.leather, { z: -0.045 });

  // głowa: czarne loki, długa spiczasta broda, wysoka stożkowa czapka, kolczyk
  const g = head(s, { yaw: 0.06, mouth: 'calm' }, PSKIN);
  hairMass(s, g, INK, INK_LT);
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + ((i - 5) / 5) * 1.5, rd = superR(0.295, 0.27, 3.6, a);
    s.add(g, ell(0.066, 0.066, 0.058, 8, 6), i % 3 === 1 ? INK_LT : INK, { x: Math.sin(a) * rd, y: -0.15 - 0.025 * (i % 2), z: Math.cos(a) * rd });
    if (i > 0 && i < 10) s.add(g, ell(0.062, 0.062, 0.05, 8, 5), i % 3 === 2 ? INK_LT : INK, { x: Math.sin(a) * rd, y: -0.065, z: Math.cos(a) * rd });
  }
  beardMass(s, g, INK, INK_LT);
  // broda: podstawa na żuchwie i trzy rzędy loków zwężone ku dołowi
  s.add(g, rbox(0.36, 0.13, 0.12, 0.055, { k: 2 }), INK, { y: -0.232, z: 0.19 });
  s.add(g, rbox(0.24, 0.17, 0.1, 0.048, { k: 2 }), INK, { y: -0.33, z: 0.205 });
  s.tube(g, [V(0, -0.36, 0.205), V(0, -0.47, 0.215), V(0, -0.545, 0.232)], INK, { w: 0.085, t: 0.042, seg: 5, rad: 8, nrm: V(0, 0, 1), taper: (u) => 1 - 0.82 * u });
  const curls: [number, number][] = [[6, -0.25], [4, -0.33], [3, -0.405], [2, -0.47]];
  curls.forEach(([n, y], row) => {
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.06;
      s.add(g, ell(0.035, 0.04, 0.026, 7, 5), (i + row) % 2 ? INK_LT : INK, { x, y, z: (row ? 0.262 : 0.255) - Math.abs(x) * 0.18 });
    }
  });
  for (const q of [-1, 1]) {
    s.tube(g, [V(q * 0.006, -0.1, 0.272), V(q * 0.068, -0.103, 0.288), V(q * 0.13, -0.14, 0.272), V(q * 0.155, -0.2, 0.256)], INK,
      { w: 0.024, t: 0.02, seg: 7, rad: 5, nrm: V(0, 0, 1), taper: leaf });
  }
  const gm = metalAt(r, g);
  for (const q of [-1, 1]) {
    m.tube(gm, [V(q * 0.338, -0.045, 0.03), V(q * 0.352, -0.09, 0.075), V(q * 0.354, -0.135, 0.035), V(q * 0.34, -0.09, -0.005)], B.bronzeLt, { w: 0.012, closed: true, seg: 12, rad: 5 });
  }
  // czapka: rondo z pasem gracza, wysoki filcowy stożek z zaokrąglonym czubkiem i brązowym guzem
  s.add(g, shell((v) => [0.322 - 0.01 * v, 0.306 - 0.01 * v], 0.135, 0.215, { t: 0.04, N: 36, n: 3 }), TEAM);
  s.add(g, shell(() => [0.326, 0.31], 0.213, 0.232, { t: 0.02, N: 32, R: 1, n: 3 }), B.sinew);
  s.add(g, shell((v) => [0.298 - 0.15 * v, 0.283 - 0.14 * v], 0.215, 0.6, { t: 0.04, N: 32, R: 3, n: 2.3 }), FELT, { grain: 0.04 });
  s.add(g, ell(0.149, 0.085, 0.144, 18, 6, Math.PI / 2), FELT, { y: 0.597, grain: 0.04 });
  s.add(g, shell(() => [0.242, 0.23], 0.342, 0.374, { t: 0.016, N: 28, R: 1, n: 2.3 }), PURPLE);
  s.add(g, shell(() => [0.196, 0.187], 0.462, 0.48, { t: 0.016, N: 28, R: 1, n: 2.3 }), PURPLE);
  m.add(gm, cyl(0.03, 0.045, 0.04, 10), B.bronzeDk, { y: 0.69 });
  m.add(gm, ell(0.048, 0.048, 0.048, 10, 7), B.bronzeLt, { y: 0.735 });
  m.add(gm, ell(0.038, 0.048, 0.016, 10, 6), B.bronzeLt, { y: 0.29, z: 0.268 });
  return r;
}

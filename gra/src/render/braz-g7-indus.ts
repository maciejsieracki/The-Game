/**
 * braz-g7-indus.ts — PIECHOTA INDUSKA („Indus Infantry”) i STRAŻNIK BRAM HARAPPY („Harappan Gate Guard”),
 * epoka BRĄZU, styl avatara Roblox (R-WEB-GRAFIKA-BRAZ-20261230-G7).
 *
 * Opisy: dyspozycje/autobot/runs/R-WEB-GRAFIKA-BRAZ-20261230-G7/opisy-jednostek.md.
 * Układ: przód = +Z, lewa ręka = +X (tarcza), prawa = -X (włócznia), stopy na y = 0.
 */
import * as THREE from 'three';
import { V, TEAM, TEAM_DK, rbox, ell, cyl, prism, shell, superR, type Col, type Sculpt } from './kamien-roblox-g1';
import {
  B, arm, head, fist, torso, sash, belt, ring, leaf, rig, metalAt, type BrazRig, type Skin,
} from './braz-roblox-avatar';
import { INK, INK_LT, shieldFrame, ovalPts, rimPts, spear, stride, skirt, skirtBand, onSkirt, shoulderCap, hairMass, beardMass } from './braz-g7-wspolne';

const ISKIN: Skin = { base: 0xb4763f, dk: 0x945a2c };
const COTTON = 0xf1e9d4, COTTON_DK = 0xcdbf9c, MADDER = 0x8e2f1f;
const INK_HI = 0x4d3224;
const CARNELIAN = 0xd2451c, TURQ = 0x2f9d92, REED = 0xc9a45c, REED_DK = 0x8f6d32, BRICK = 0xb4502c, BRICK_LT = 0xcf6c3e, MORTAR = 0xe3cfa6;

/** Trójlistek (motyw z chusty „Króla-Kapłana”) w punkcie p, licem ku +z układu g. */
function trefoil(s: Sculpt, g: THREE.Object3D, p: THREE.Vector3, col: Col, ry = 0, k = 1): void {
  const t = s.grp(g, p.x, p.y, p.z, ry);
  for (const [x, y] of [[0, 0.02], [-0.019, -0.013], [0.019, -0.013]] as [number, number][]) {
    s.add(t, ell(0.022 * k, 0.022 * k, 0.009, 8, 5), col, { x: x * k, y: y * k });
  }
}

/** Naszyjnik z paciorków (karneol / turkus). */
function beads(s: Sculpt, g: THREE.Object3D, n: number, y: number, drop: number, z: number, big: number): void {
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1) - 0.5;
    s.add(g, ell(big, big, big * 0.8, 7, 5), i % 2 ? TURQ : CARNELIAN, { x: t * 0.27, y: y - drop * (1 - 4 * t * t), z: z - 0.035 * 4 * t * t });
  }
}

// ── Piechota induska ────────────────────────────────────────────────────────

export function sculptIndus(): BrazRig {
  const r = rig(239);
  const s = r.s, m = r.m;
  const [L, R] = stride(r, ISKIN, 'bare', 0.16, -0.13, 0.035);
  const mLegs = metalAt(r, s.root);
  for (const o of [L, R]) {
    const b = s.grp(mLegs, o.sx * 0.175 + o.ankle[0], 0, o.ankle[1], o.yaw);
    for (const y of [0.15, 0.185]) m.add(b, shell(() => [0.128, 0.132], y - 0.012, y + 0.012, { t: 0.02, N: 20, R: 1, n: 3.6 }), B.bronze);
  }

  // dhoti: biała przepaska z fałdami, przeplot z przodu, szeroka szarfa gracza
  const hips = s.grp(s.root, 0, 0, 0, -0.03);
  s.add(hips, rbox(0.5, 0.2, 0.3, 0.09), COTTON_DK, { y: 0.755 });
  skirt(s, hips, COTTON, 0.55, 0.03, 0.02);
  skirtBand(s, hips, MADDER, 0.55, 0.562, 0.595, 0.03, 0.02);
  s.add(hips, rbox(0.15, 0.36, 0.05, 0.022, { mm: [1, 3, 1], def: (v) => { v.x *= 1 - v.y * 0.6; } }), COTTON, { y: 0.56, z: 0.262, rx: -0.07 });
  s.add(hips, rbox(0.022, 0.32, 0.012, 0.005), COTTON_DK, { y: 0.57, z: 0.292, rx: -0.07 });
  sash(s, hips, 0.343, 0.246, -0.16, 0.27, 0.8);
  s.add(hips, shell(() => [0.346, 0.249], 0.853, 0.875, { t: 0.02, N: 32, R: 1 }), B.leatherDk);

  // nagi tors z mięśniami, chusta przez lewe ramię z trójlistkami, naszyjnik
  const up = s.grp(s.root, 0, 0, 0, 0.05);
  const { Bz } = torso(s, up, ISKIN);
  for (const q of [-1, 1]) {
    s.add(up, rbox(0.22, 0.135, 0.06, 0.028, { k: 2 }), ISKIN.base, { x: q * 0.124, y: 1.175, z: Bz(1.17) - 0.012, rz: -q * 0.06 });
    for (let i = 0; i < 3; i++) s.add(up, rbox(0.075, 0.06, 0.028, 0.013), ISKIN.base, { x: q * 0.047, y: 1.06 - i * 0.07, z: Bz(1.0) - 0.008 });
  }
  const drape: THREE.Vector3[] = [V(-0.31, 0.93, 0.03), V(-0.19, 0.95, Bz(0.95) + 0.025), V(0.0, 1.06, Bz(1.06) + 0.04), V(0.17, 1.2, Bz(1.2) + 0.038), V(0.25, 1.33, 0.09), V(0.25, 1.35, -0.05), V(0.17, 1.22, -Bz(1.22) - 0.035), V(-0.05, 1.04, -Bz(1.04) - 0.04), V(-0.3, 0.93, -0.06)];
  s.tube(up, drape, COTTON, { w: 0.115, t: 0.022, seg: 28, rad: 8, c: V(0, 1.02, 0) });
  for (const [x, y] of [[-0.14, 0.975], [-0.035, 1.042], [0.07, 1.12], [0.17, 1.202]] as [number, number][]) {
    trefoil(s, up, V(x, y, Bz(y) + 0.065), TEAM, 0, 1.15);
  }
  for (const [x, y] of [[-0.05, 1.05], [0.1, 1.165]] as [number, number][]) trefoil(s, up, V(x, y, -Bz(y) - 0.064), TEAM, Math.PI, 1.15);
  beads(s, up, 11, 1.31, 0.075, Bz(1.27) + 0.042, 0.024);
  // bukłak z gliny na plecach (handel doliny Indusu)
  s.tube(up, [V(-0.18, 1.3, -0.13), V(0.0, 1.13, -Bz(1.13) - 0.055), V(0.12, 0.99, -Bz(1.0) - 0.075)], B.leatherDk, { w: 0.022, t: 0.01, seg: 8, rad: 4, nrm: V(0, 0, -1) });
  s.add(up, ell(0.1, 0.12, 0.085, 14, 10), B.clay, { x: 0.13, y: 0.94, z: -Bz(0.94) - 0.11, grain: 0.06 });
  s.add(up, cyl(0.04, 0.052, 0.06, 10), B.clayLt, { x: 0.13, y: 1.065, z: -Bz(1.0) - 0.11 });
  s.add(up, shell(() => [0.102, 0.087], 0.93, 0.955, { t: 0.01, N: 20, R: 1, n: 2 }), INK_LT, { x: 0.13, z: -Bz(0.94) - 0.11 });

  // PRAWA ręka: włócznia nisko, grot w przód-górę (pchnięcie)
  const SR = V(-0.4, 1.215, 0.02);
  const ER = SR.clone().addScaledVector(V(-0.7, -0.68, -0.22).normalize(), 0.29);
  const HR = ER.clone().addScaledVector(V(-0.02, -0.1, 0.99).normalize(), 0.3);
  arm(s, SR, ER, HR, V(0.8, 0.3, 0.5), ISKIN);
  const sd = V(0.02, 0.55, 0.83).normalize();
  const sp = s.frame(s.root, HR, HR.clone().add(sd), V(-0.9, 0.1, 0.2));
  fist(s, sp, 1, ISKIN);
  spear(r, sp, { below: 0.56, above: 0.82, pennant: TEAM, pennantDk: TEAM_DK });
  // ozdoby rąk: opaska na ramieniu i bransolety
  const armBands = (S: THREE.Vector3, E: THREE.Vector3, H: THREE.Vector3): void => {
    const u = s.frame(s.root, S, E, V(0, 0, 1)), f = s.frame(s.root, E, H, V(0, 1, 0));
    const mu = metalAt(r, u), mf = metalAt(r, f);
    m.add(mu, shell(() => [0.12, 0.125], 0.12, 0.165, { t: 0.022, N: 20, R: 1, n: 3.4 }), B.bronze);
    m.add(mu, ell(0.03, 0.03, 0.012, 8, 5), B.bronzeLt, { y: 0.142, z: 0.128 });
    const len = E.distanceTo(H);
    for (let i = 0; i < 4; i++) {
      m.add(mf, shell(() => [0.11, 0.115], len - 0.16 - i * 0.034, len - 0.14 - i * 0.034, { t: 0.02, N: 20, R: 1, n: 3.6 }), i % 2 ? B.bronzeLt : B.bronze);
    }
  };
  armBands(SR, ER, HR);

  // LEWA ręka: mała okrągła tarcza pleciona
  const SL = V(0.4, 1.21, 0.02);
  const EL = SL.clone().addScaledVector(V(0.5, -0.84, 0.18).normalize(), 0.27);
  const HL = EL.clone().addScaledVector(V(0.18, 0.16, 0.97).normalize(), 0.29);
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), ISKIN);
  armBands(SL, EL, HL);
  const nS = V(0.42, 0.14, 0.9).normalize();
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.9, 0.05, 0.42)), nS);
  fist(s, fl, -1, ISKIN);
  const { sh, mg } = shieldFrame(r, HL.clone().addScaledVector(nS, 0.15).add(V(0.05, -0.02, 0)), nS);
  s.add(sh, cyl(0.265, 0.265, 0.034, 28), REED_DK, { rx: Math.PI / 2 });
  for (let i = 0; i < 5; i++) {
    s.tube(sh, rimPts(ovalPts(0.235 - i * 0.036, 0.235 - i * 0.036, 2, 20), 0.02 + i * 0.006), i % 2 ? REED_DK : REED,
      { w: 0.02, t: 0.016, closed: true, seg: 30, rad: 4, nrm: V(0, 0, 1) });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    s.tube(sh, [V(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.05), V(Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.03)], B.strap, { w: 0.01, t: 0.008, seg: 1, rad: 3 });
  }
  s.tube(sh, rimPts(ovalPts(0.265, 0.265, 2, 24), 0.012), B.leatherDk, { w: 0.03, t: 0.026, closed: true, seg: 36, rad: 6, nrm: V(0, 0, 1) });
  s.add(sh, cyl(0.095, 0.095, 0.02, 20), TEAM, { z: 0.056, rx: Math.PI / 2 });
  m.add(mg, ell(0.045, 0.045, 0.04, 12, 5, Math.PI / 2), B.bronzeLt, { z: 0.066, rx: Math.PI / 2 });
  s.add(sh, rbox(0.34, 0.05, 0.03, 0.012), B.wood, { z: -0.032 });

  // głowa: włosy w węźle, broda bez wąsów, przepaska z krążkiem
  const g = head(s, { yaw: 0.07, mouth: 'firm' }, ISKIN);
  // niska zaokrąglona czupryna: powłoka 0,02 j.m. nad bryłą głowy (nie klocek na czubku), zaczesana do węzła
  s.add(g, rbox(0.612, 0.572, 0.562, 0.186, {
    k: 3, mm: [4, 10, 4],
    def: (v) => {
      // linia włosów: z przodu nad przepaską, po bokach niżej; wszystko pod nią chowa się w głowie
      const d = Math.atan2(Math.abs(v.x), v.z);
      const cut = 0.212 - 0.11 * Math.min(1, Math.max(0, (d - 0.75) / 0.7));
      if (v.y < cut) { v.y = cut - 0.012; v.x *= 0.88; v.z *= 0.88; }
      else if (v.y > 0.2) v.y += 0.012 * Math.max(0, 1 - (v.x / 0.25) ** 2);
    },
  }), INK, {});
  hairMass(s, g, INK, INK_LT);
  s.add(g, ell(0.135, 0.125, 0.11, 14, 10), INK, { y: 0.02, z: -0.335 });
  s.tube(g, rimPts(ovalPts(0.1, 0.092, 2, 16, 0.02), -0.405), INK_LT, { w: 0.022, closed: true, seg: 20, rad: 5 });
  // pasma zaczesane od linii włosów przez czubek do węzła (jaśniejsze, żeby czytały się jak włosy, nie futro)
  for (let i = -3; i <= 3; i++) {
    const hy = 0.3 - 0.0042 * i * i;
    s.tube(g, [V(i * 0.058, 0.232 - 0.003 * i * i, 0.228 - 0.004 * i * i), V(i * 0.07, hy - 0.016, 0.14), V(i * 0.072, hy, -0.03), V(i * 0.06, hy - 0.04, -0.2), V(i * 0.026, 0.1, -0.325)],
      Math.abs(i) % 2 ? INK_HI : INK_LT, { w: 0.014, t: 0.009, seg: 14, rad: 4, c: V(0, 0.08, 0) });
  }
  // broda bez wąsów: szeroki policzek od baczka po podbródek
  beardMass(s, g, INK, INK_LT);
  s.add(g, rbox(0.3, 0.12, 0.11, 0.05, { k: 2 }), INK, { y: -0.245, z: 0.18 });
  for (let i = 0; i < 6; i++) s.add(g, ell(0.026, 0.045, 0.02, 7, 5), i % 2 ? INK_LT : INK, { x: -0.11 + i * 0.044, y: -0.29 + 0.012 * Math.abs(i - 2.5), z: 0.222 });
  s.add(g, shell(() => [0.312, 0.296], 0.128, 0.175, { t: 0.03, N: 32, n: 3.4 }), TEAM);
  s.add(g, ell(0.058, 0.058, 0.024, 16, 7), MORTAR, { y: 0.158, z: 0.3 });
  const gm = metalAt(r, g);
  m.tube(gm, rimPts(ovalPts(0.056, 0.056, 2, 16, 0.158), 0.318), B.bronzeLt, { w: 0.014, closed: true, seg: 18, rad: 5, nrm: V(0, 0, 1) });
  s.add(g, ell(0.026, 0.026, 0.016, 10, 6), CARNELIAN, { y: 0.158, z: 0.32 });
  for (const q of [-1, 1]) {
    s.tube(g, [V(q * 0.04, 0.15, -0.3), V(q * 0.11, 0.0, -0.375), V(q * 0.12, -0.16, -0.36), V(q * 0.17, -0.3, -0.37)], q > 0 ? TEAM : TEAM_DK,
      { w: 0.036, t: 0.01, seg: 9, rad: 4, nrm: V(q * 0.15, 0.1, -1), taper: (u) => 0.65 + 0.45 * u });
    m.add(gm, ell(0.022, 0.034, 0.022, 8, 6), B.bronzeLt, { x: q * 0.342, y: -0.085, z: 0.03 });
  }
  return r;
}

// ── Strażnik bram Harappy ───────────────────────────────────────────────────

export function sculptStraznik(): BrazRig {
  const r = rig(251);
  const s = r.s, m = r.m;
  const [L, R] = stride(r, ISKIN, 'sandals', 0.04, -0.02, 0.06);
  for (const o of [L, R]) {
    const b = s.grp(s.root, o.sx * 0.175 + o.ankle[0], 0, o.ankle[1]);
    s.add(b, shell(() => [0.128, 0.132], 0.245, 0.3, { t: 0.024, N: 20, R: 1, n: 3.6 }), MADDER);
  }

  // długa bawełniana tunika do łydek z pasem karneolowym, pas i topór
  const hips = s.grp(s.root, 0, 0, 0, -0.02);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), COTTON_DK, { y: 0.755 });
  skirt(s, hips, COTTON, 0.34, 0.06, 0.014);
  skirtBand(s, hips, MADDER, 0.34, 0.355, 0.425, 0.06, 0.014);
  skirtBand(s, hips, COTTON_DK, 0.34, 0.445, 0.462, 0.06, 0.014);
  for (let i = 0; i < 22; i++) {
    const p = onSkirt((i / 22) * Math.PI * 2, 0.39, 0.34, 0.06, 0.014, 0.014);
    s.add(hips, rbox(0.032, 0.032, 0.016, 0.006), MORTAR, { x: p.x, y: p.y, z: p.z, ry: (i / 22) * Math.PI * 2, rz: Math.PI / 4 });
  }
  belt(s, hips, 0.345, 0.248, false);
  sash(s, hips, 0.352, 0.255, -0.13, 0.3, 0.775);
  const mHips = metalAt(r, hips);
  m.add(mHips, rbox(0.12, 0.1, 0.035, 0.015), B.bronze, { y: 0.842, z: 0.262 });
  m.add(mHips, ell(0.028, 0.028, 0.018, 8, 5), B.bronzeLt, { y: 0.842, z: 0.283 });
  const axe = s.grp(hips, -0.385, 0.8, 0.0);
  axe.rotation.set(0.35, 0, -0.14);
  s.add(axe, cyl(0.024, 0.028, 0.38, 8), B.woodDk, { y: -0.08 });
  const mAxe = metalAt(r, axe);
  m.add(mAxe, prism([[-0.035, -0.05], [0.07, -0.065], [0.13, -0.085], [0.145, 0], [0.13, 0.085], [0.07, 0.055], [-0.035, 0.05]], 0.034), 0xc0683a, { y: 0.085, z: 0.017, ry: Math.PI / 2 });

  // tors: tunika, skórzana kamizela pikowana w romby, naszyjnik
  const up = s.grp(s.root, 0, 0, 0, 0.02);
  const { A, Bz } = torso(s, up, ISKIN, 1.06);
  s.add(up, shell((v) => { const y = 0.82 + 0.44 * v; return [A(y) + 0.022, Bz(y) + 0.026]; }, 0.82, (th) => 1.285 - 0.04 * Math.pow(Math.abs(Math.sin(th)), 3), { t: 0.02, N: 40, R: 3, n: 5 }), COTTON, { grain: 0.04 });
  s.add(up, rbox(0.48, 0.09, 0.31, 0.045), COTTON, { y: 1.27 });
  s.add(up, shell((v) => { const y = 0.86 + 0.33 * v; return [A(y) + 0.045, Bz(y) + 0.05]; }, 0.86, (th) => 1.23 - 0.07 * Math.pow(Math.abs(Math.sin(th)), 4), { t: 0.028, N: 40, R: 3, n: 5 }), B.leather, { grain: 0.07 });
  for (const q of [-1, 1]) for (const d of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x0 = -0.2 + i * 0.13;
    s.tube(up, [V(x0, 1.0 - d * 0.11, q * (Bz(1.0) + 0.056)), V(x0 + 0.17, 1.0 + d * 0.11, q * (Bz(1.05) + 0.056))], B.leatherDk, { w: 0.01, t: 0.007, seg: 1, rad: 3 });
  }
  const mUp = metalAt(r, up);
  for (const x of [-0.135, -0.005, 0.125]) for (const y of [0.945, 1.055]) m.add(mUp, ell(0.022, 0.022, 0.014, 8, 4), B.bronzeLt, { x, y, z: Bz(y) + 0.062 });
  for (const q of [-1, 1]) s.add(up, rbox(0.17, 0.06, 0.33, 0.028), B.leatherDk, { x: q * 0.2, y: 1.315 });
  beads(s, up, 9, 1.3, 0.06, Bz(1.27) + 0.058, 0.028);

  // PRAWA ręka: włócznia pionowo jak u wartownika (tylec przy ziemi)
  const SR = V(-0.415, 1.215, 0.02);
  const ER = SR.clone().addScaledVector(V(-0.66, -0.75, 0.0).normalize(), 0.28);
  const HR = ER.clone().addScaledVector(V(-0.02, 0.26, 0.96).normalize(), 0.3);
  arm(s, SR, ER, HR, V(0.8, 0.1, 0.6), ISKIN, { sleeve: COTTON, trim: MADDER, bracer: B.leather });
  shoulderCap(s, SR, ER, V(0.8, 0.1, 0.6), COTTON);
  const sp = s.frame(s.root, HR, HR.clone().add(V(0, 1, 0)), HR.clone().sub(ER));
  fist(s, sp, 1, ISKIN);
  spear(r, sp, { below: HR.y - 0.11, above: 2.06 - HR.y });
  const u = s.frame(s.root, SR, ER, V(0, 0, 1));
  ring(s, u, 0.15, 0.135, 0.14, 0.05, MADDER);

  // LEWA ręka: wielka tarcza bramna z motywem muru z cegieł
  const SL = V(0.415, 1.21, 0.02);
  const EL = SL.clone().addScaledVector(V(0.4, -0.9, 0.16).normalize(), 0.27);
  const HL = EL.clone().addScaledVector(V(-0.02, 0.1, 0.99).normalize(), 0.27);
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), ISKIN, { sleeve: COTTON, trim: MADDER, bracer: B.leather });
  shoulderCap(s, SL, EL, V(-0.6, 0.2, 0.6), COTTON);
  const nS = V(0.34, 0.02, 0.94).normalize();
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.94, 0.05, 0.34)), nS);
  fist(s, fl, -1, ISKIN);
  const center = V(HL.x + 0.1, 0.78, HL.z + 0.13);
  const { sh, mg } = shieldFrame(r, center, nS);
  const W = 0.29, H0 = -0.56, H1 = 0.55;
  // zarys: prosty dół, zaokrąglony szczyt (jak łuk bramy)
  const outline: [number, number][] = [[-W, H0], [W, H0], [W, H1 - 0.2], [W * 0.86, H1 - 0.08], [W * 0.5, H1 - 0.01], [0, H1 + 0.015], [-W * 0.5, H1 - 0.01], [-W * 0.86, H1 - 0.08], [-W, H1 - 0.2]];
  s.add(sh, prism(outline, 0.05), MORTAR, { z: -0.025 });
  // cegły w wiązaniu (dwa odcienie gliny)
  const bh = 0.098, rows = 10;
  for (let row = 0; row < rows; row++) {
    const y = H0 + 0.064 + row * (bh + 0.008);
    const half = y < H1 - 0.2 ? W - 0.028 : y < H1 - 0.08 ? W * 0.85 - 0.02 : W * 0.5;
    const n = row % 2 ? 3 : 2;
    const cuts: number[] = [-half];
    for (let i = 1; i < n + 1; i++) cuts.push(-half + (2 * half) * ((i - (row % 2 ? 0.5 : 0)) / (row % 2 ? n : n)));
    cuts.push(half);
    for (let i = 0; i < cuts.length - 1; i++) {
      const x0 = Math.min(cuts[i]!, half), x1 = Math.min(cuts[i + 1]!, half);
      if (x1 - x0 < 0.04) continue;
      s.add(sh, rbox(x1 - x0 - 0.012, bh, 0.03, 0.012), (row + i) % 3 === 1 ? BRICK_LT : BRICK, { x: (x0 + x1) / 2, y, z: 0.03, grain: 0.09 });
    }
  }
  // rama i pas gracza
  // prosty odcinek na każdej krawędzi płyty (krzywa przez same narożniki odstawała od obrysu) + zaślepki narożników
  const rim = rimPts(outline, 0.022);
  rim.forEach((p, i) => {
    s.tube(sh, [p, rim[(i + 1) % rim.length]!], B.woodDk, { w: 0.034, t: 0.034, seg: 1, rad: 6, nrm: V(0, 0, 1) });
    s.add(sh, ell(0.034, 0.034, 0.034, 8, 6), B.woodDk, { x: p.x, y: p.y, z: p.z });
  });
  s.add(sh, rbox(2 * W + 0.04, 0.15, 0.03, 0.012), TEAM, { y: 0.02, z: 0.055 });
  for (const y of [-0.063, 0.103]) s.add(sh, rbox(2 * W + 0.05, 0.025, 0.028, 0.01), B.woodDk, { y, z: 0.062 });
  m.add(mg, ell(0.085, 0.085, 0.07, 14, 6, Math.PI / 2), B.bronze, { y: 0.02, z: 0.068, rx: Math.PI / 2 });
  m.add(mg, ell(0.03, 0.03, 0.03, 10, 6), B.bronzeLt, { y: 0.02, z: 0.14 });
  for (const [x, y] of [[-W + 0.02, H0 + 0.03], [W - 0.02, H0 + 0.03], [-W + 0.01, H1 - 0.21], [W - 0.01, H1 - 0.21], [0, H1 + 0.01], [-W + 0.01, 0.02], [W - 0.01, 0.02]] as [number, number][]) {
    m.add(mg, ell(0.033, 0.033, 0.024, 8, 5), B.bronzeLt, { x, y, z: 0.058 });
  }
  s.add(sh, rbox(0.46, 0.06, 0.035, 0.014), B.wood, { y: HL.y - center.y, z: -0.042 });
  s.add(sh, rbox(0.06, 0.9, 0.028, 0.012), B.woodDk, { z: -0.036 });

  // głowa: pełna krótka broda, zawój z pasem gracza i klejnotem
  const g = head(s, { yaw: 0.05, mouth: 'firm', beard: 'short', angry: true }, ISKIN);
  // ciągła masa włosów do karku i szeroka broda (przykrywa cienki pasek żuchwy z head(beard: 'short'))
  hairMass(s, g, B.hair, INK_LT);
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + ((i - 5) / 5) * 1.35, rd = superR(0.292, 0.268, 3.6, a);
    s.add(g, ell(0.064, 0.072, 0.054, 9, 6), i % 3 === 1 ? INK_LT : B.hair, { x: Math.sin(a) * rd, y: -0.155, z: Math.cos(a) * rd });
  }
  beardMass(s, g, B.hair, INK_LT);
  s.add(g, shell((v) => [0.325 + 0.012 * Math.sin(v * Math.PI), 0.31 + 0.012 * Math.sin(v * Math.PI)], 0.145, 0.245, { t: 0.05, N: 36, R: 2, n: 3 }), COTTON);
  s.add(g, shell(() => [0.34, 0.325], 0.18, 0.212, { t: 0.02, N: 36, R: 1, n: 3 }), TEAM);
  s.add(g, ell(0.305, 0.215, 0.29, 24, 9, Math.PI / 2), COTTON, { y: 0.23, grain: 0.03 });
  for (const [tilt, y, col] of [[0.24, 0.29, COTTON_DK], [-0.22, 0.31, COTTON], [0.1, 0.36, COTTON_DK]] as [number, number, number][]) {
    const t = s.grp(g, 0, y, 0);
    t.rotation.z = tilt;
    s.tube(t, rimPts(ovalPts(0.285 - (y - 0.29) * 0.9, 0.27 - (y - 0.29) * 0.9, 2.6, 16), 0).map((p) => V(p.x, 0, p.y)), col,
      { w: 0.045, t: 0.034, closed: true, seg: 28, rad: 6 });
  }
  s.add(g, ell(0.11, 0.075, 0.11, 12, 8), COTTON, { x: -0.03, y: 0.45, z: -0.02 });
  s.tube(g, [V(-0.2, 0.19, -0.27), V(-0.24, 0.0, -0.33), V(-0.21, -0.2, -0.3)], COTTON, { w: 0.07, t: 0.016, seg: 8, rad: 5, nrm: V(0, 0, -1), taper: leaf });
  const gm = metalAt(r, g);
  m.add(gm, rbox(0.11, 0.11, 0.03, 0.014), B.bronzeLt, { y: 0.2, z: 0.338, rz: Math.PI / 4 });
  s.add(g, ell(0.038, 0.05, 0.026, 12, 8), CARNELIAN, { y: 0.2, z: 0.36 });
  for (const q of [-1, 1]) m.add(gm, ell(0.022, 0.034, 0.022, 8, 6), B.bronzeLt, { x: q * 0.342, y: -0.075, z: 0.04 });
  return r;
}

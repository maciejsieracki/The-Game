/**
 * braz-lucznicy-mez.ts — łucznicy MEZOPOTAMSCY epoki BRĄZU (R-WEB-GRAFIKA-BRAZ-20261230-G6):
 *   - „Łucznik akadyjski” / „Akkadian Archer”
 *   - „Łucznik asyryjski” / „Assyrian Archer”
 * Styl avatara Roblox jak w epoce kamienia; klocki w `braz-mez-avatar.ts`.
 *
 * Akadyjczyk (stela Naram-Sina): lekki łucznik — stożkowy hełm z nosalem, długa broda w lokach, włosy w węzeł,
 * tunika z frędzlami i ukośny szal, łuk refleksyjny na wprost, kołczan na plecach.
 * Asyryjczyk (reliefy pałacowe): ciężki łucznik — pancerz z rzędów łusek, wysoki ostrołukowy hełm z łuskowymi
 * nausznikami, wysokie sznurowane buty, długi miecz u biodra, strzał w górę (na mury).
 *
 * KOLOR GRACZA — Akad: szal z frędzlami, frędzle tuniki, kołczan, lotki, opaska hełmu.
 * Asyria: rękawy, dół tuniki z frędzlami, pas, lotki, opaski kołczana i hełmu.
 */
import * as THREE from 'three';
import { V, TEAM, TEAM_DK, rbox, ell, cyl, cone, prism, shell, type Col } from './kamien-roblox-g1';
import {
  M, rig, metalAt, mezToken, leg, arm, fist, head, napeHair, torso, sash, belt, fringe, lathe, onRing, arrow, quiver,
  type Rig, type Skin,
} from './braz-mez-avatar';

const SKIN_AKAD: Skin = { base: 0xc9844e, dk: 0xa66334 };
const SKIN_ASYR: Skin = { base: 0xc07c48, dk: 0x9c5a30 };

interface BowPose {
  /** Azymut strzału (0 = +Z, dodatni w stronę lewej ręki). */
  aim: number;
  /** Kąt uniesienia strzału. */
  elev: number;
  /** Połowa długości łuku i siła refleksu końców. */
  half: number;
  recurve: number;
}

/** Układ strzeleckiego naciągu: ramiona, łuk refleksyjny, cięciwa i strzała na napiętym łuku. */
function drawnBow(r: Rig, skin: Skin, p: BowPose, o: { sleeve: Col; trim: Col; bracer: Col; wood: number }): void {
  const s = r.s;
  const d = V(Math.sin(p.aim), 0, Math.cos(p.aim));
  const chest = V(-Math.cos(p.aim), 0, Math.sin(p.aim));
  const twist = p.aim - Math.PI / 2;
  const aDir0 = d.clone().multiplyScalar(Math.cos(p.elev)).add(V(0, Math.sin(p.elev), 0));
  const bowUp = d.clone().multiplyScalar(-Math.sin(p.elev)).add(V(0, Math.cos(p.elev), 0));
  const rot = (x: number, y: number, z: number): THREE.Vector3 => V(x, y, z).applyAxisAngle(V(0, 1, 0), twist);

  const SL = rot(0.37, 1.23, 0);
  // linia strzału odsunięta na prawo od twarzy (ku `chest`), żeby cięciwa nie przechodziła przez policzek
  const EL = SL.clone().addScaledVector(aDir0, 0.27).addScaledVector(chest, 0.1).add(V(0, 0.01, 0));
  const HL = SL.clone().addScaledVector(aDir0, 0.56).addScaledVector(chest, 0.21).add(V(0, 0.08, 0));
  arm(r, SL, EL, HL, chest.clone(), skin, { sleeve: o.sleeve, trim: o.trim, bracer: o.bracer });
  const fl = s.frame(s.root, HL, HL.clone().add(bowUp), aDir0);
  fist(s, fl, 1, skin);

  const bowPt = (t: number): THREE.Vector3 => HL.clone().addScaledVector(bowUp, t * p.half)
    .addScaledVector(aDir0, -0.3 * t * t + p.recurve * Math.pow(Math.abs(t), 6));
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) pts.push(bowPt(-1 + i / 8));
  s.tube(s.root, pts, o.wood, {
    w: 0.046, t: 0.026, seg: 32, rad: 7, nrm: aDir0,
    taper: (u) => { const t = Math.abs(u * 2 - 1); return t < 0.16 ? 0.8 : 1.04 - 0.55 * Math.pow((t - 0.16) / 0.84, 1.6); },
  });
  s.tube(s.root, [bowPt(-0.14), bowPt(0), bowPt(0.14)], M.strap, { w: 0.045, t: 0.045, seg: 4, rad: 8, nrm: aDir0 });
  for (const t of [-0.55, 0.55]) s.tube(s.root, [bowPt(t - 0.04), bowPt(t + 0.04)], M.sinew, { w: 0.045, t: 0.033, seg: 2, rad: 8, nrm: aDir0 });
  for (const t of [-0.17, 0.17]) s.tube(s.root, [bowPt(t - 0.022), bowPt(t + 0.022)], M.linenLt, { w: 0.046, t: 0.035, seg: 2, rad: 8, nrm: aDir0 });
  for (const t of [-1, 1]) s.tube(s.root, [bowPt(t * 0.9), bowPt(t * 0.98), bowPt(t * 1.03)], M.bone, { w: 0.024, t: 0.02, seg: 4, rad: 6, nrm: aDir0 });

  const SR = rot(-0.37, 1.23, 0);
  const anchor = chest.clone().multiplyScalar(0.375).addScaledVector(d, -0.04).add(V(0, 1.37, 0));
  const ER = SR.clone().addScaledVector(chest, 0.2).addScaledVector(aDir0, -0.17).add(V(0, 0.09, 0));
  const hand = anchor.clone().addScaledVector(aDir0, -0.06);
  arm(r, SR, ER, hand.clone().addScaledVector(aDir0, -0.02), V(0, 1, 0), skin, { sleeve: o.sleeve, trim: o.trim });
  const fr = s.frame(s.root, hand, hand.clone().add(bowUp), aDir0);
  s.add(fr, rbox(0.13, 0.165, 0.13, 0.05, { k: 2 }), skin.base);
  for (let i = 0; i < 3; i++) s.add(fr, rbox(0.125, 0.046, 0.065, 0.022), skin.base, { x: -0.006, y: 0.048 - i * 0.048, z: 0.055 });

  for (const t of [-0.93, 0.93]) s.tube(s.root, [bowPt(t), anchor], M.sinew, { w: 0.0095, seg: 1, rad: 4, nrm: chest });
  const aDir = HL.clone().addScaledVector(bowUp, 0.11).addScaledVector(chest, 0.055).sub(anchor).normalize();
  arrow(r, anchor, anchor.clone().addScaledVector(aDir, anchor.distanceTo(HL) + 0.22), chest);
}

// ── Łucznik akadyjski ───────────────────────────────────────────────────────

function sculptAkad(): Rig {
  const r = rig(173);
  const s = r.s, m = r.m;
  const pose: BowPose = { aim: 0.78, elev: 0.04, half: 0.74, recurve: 0.25 };
  const twist = pose.aim - Math.PI / 2;
  leg(r, { sx: 1, knee: [-0.03, 0.14], ankle: [0.0, 0.25], yaw: 0.45, foot: 'sandals' }, SKIN_AKAD);
  leg(r, { sx: -1, knee: [0.0, -0.09], ankle: [-0.02, -0.22], yaw: -0.75, foot: 'sandals' }, SKIN_AKAD);

  // tunika do kolan z frędzlami, pas, sztylet
  const hips = s.grp(s.root, 0, 0, 0, twist * 0.5);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), M.linenDk, { y: 0.755 });
  s.add(hips, shell((v, th) => [0.35 - 0.04 * v, 0.256 - 0.046 * v, 0.011 * Math.sin(th * 10) * (1 - v)], 0.54, 0.83, { t: 0.026, N: 40, R: 3, n: 4.5 }), M.linen, { grain: 0.05 });
  s.add(hips, shell(() => [0.357, 0.262], 0.545, 0.59, { t: 0.02, N: 40, R: 1, n: 4.5 }), M.linenDk);
  fringe(s, hips, 0.352, 0.258, 0.55, 0.11, TEAM, 34);
  belt(s, hips, 0.318, 0.22);
  const dg = s.grp(hips, 0.2, 0.79, 0.235);
  dg.rotation.z = -0.5;
  const dm = metalAt(r, dg);
  s.add(dg, rbox(0.075, 0.21, 0.05, 0.02), M.leatherDk, { y: -0.1 });
  s.add(dg, rbox(0.045, 0.085, 0.04, 0.016), M.woodLt, { y: 0.055 });
  m.add(dm, rbox(0.1, 0.025, 0.055, 0.01), M.bronze, { y: 0.01 });
  m.add(dm, ell(0.028, 0.022, 0.026, 8, 5), M.bronzeLt, { y: 0.11 });

  // tors w tunice + ukośny szal z frędzlami (kolor gracza) przez lewy bark
  const up = s.grp(s.root, 0, 0, 0, twist);
  const { A, Bz } = torso(s, up, SKIN_AKAD);
  s.add(up, shell((v) => { const y = 0.82 + 0.45 * v; return [A(y) + 0.02, Bz(y) + 0.022]; }, 0.82, 1.27, { t: 0.022, N: 36, R: 3, n: 5 }), M.linen, { grain: 0.05 });
  for (const q of [-1, 1]) {
    s.tube(up, [V(q * 0.19, 1.25, Bz(1.25) + 0.012), V(q * 0.21, 1.335, 0.08), V(q * 0.21, 1.345, -0.08), V(q * 0.19, 1.25, -Bz(1.25) - 0.012)], M.linen,
      { w: 0.09, t: 0.022, seg: 9, rad: 7, c: V(q * 0.19, 1.1, 0) });
  }
  const front = [V(-0.27, 0.88, Bz(0.88) + 0.03), V(-0.06, 1.02, Bz(1.02) + 0.052), V(0.13, 1.19, Bz(1.19) + 0.05), V(0.21, 1.34, 0.1), V(0.22, 1.37, -0.06), V(0.1, 1.2, -Bz(1.2) - 0.045), V(-0.26, 0.9, -Bz(0.9) - 0.03)];
  s.tube(up, front, TEAM, { w: 0.098, t: 0.022, seg: 24, rad: 7, c: V(0, 1.1, 0) });
  s.tube(up, front.slice(0, 4).map((p) => p.clone().add(V(0.035, -0.055, 0.012))), TEAM_DK, { w: 0.026, t: 0.014, seg: 10, rad: 5, nrm: V(0, 0, 1) });
  for (let i = 0; i < 8; i++) {
    const f = i / 7;
    const x = -0.21 + 0.34 * f, y = 0.86 + 0.29 * f, z = Bz(y) + 0.058;
    s.tube(up, [V(x, y, z), V(x + 0.035, y - 0.085, z + 0.012)], TEAM, { w: 0.015, t: 0.01, seg: 1, rad: 4, nrm: V(0, 0, 1), taper: (u) => 1 - 0.5 * u });
  }

  // kołczan przez plecy
  const q = s.grp(up, -0.06, 1.07, -Bz(1.05) - 0.135);
  q.rotation.z = 0.5;
  quiver(s, q, TEAM, M.leatherDk, TEAM, 5);
  s.tube(up, [V(-0.2, 1.335, -0.15), V(-0.19, 1.375, 0.02), V(-0.12, 1.24, Bz(1.24) + 0.04), V(0.06, 1.02, Bz(1.02) + 0.028), V(0.25, 0.89, Bz(0.89) + 0.01)], M.strap,
    { w: 0.024, t: 0.012, seg: 14, rad: 4, c: V(0, 1.05, 0) });

  drawnBow(r, SKIN_AKAD, pose, { sleeve: M.linen, trim: TEAM, bracer: M.leather, wood: M.woodLt });

  // głowa: broda w trzech rzędach loków, węzeł włosów, wysoki stożkowy hełm z nosalem
  const g = head(s, { yaw: pose.aim, mouth: 'calm', beard: 3 }, SKIN_AKAD);
  g.position.addScaledVector(V(-Math.cos(pose.aim), 0, Math.sin(pose.aim)), -0.06);
  napeHair(s, g, false);
  const gm = metalAt(r, g);
  m.add(gm, lathe([[0.32, 0], [0.322, 0.05], [0.29, 0.13], [0.225, 0.22], [0.13, 0.3], [0.05, 0.36], [0.0, 0.385]], 24), M.bronze, { y: 0.135, s: [1, 1, 0.96] });
  m.add(gm, shell(() => [0.33, 0.316], 0.125, 0.165, { t: 0.04, N: 32, R: 1, n: 2.3 }), M.bronzeDk);
  s.add(g, shell(() => [0.326, 0.312], 0.163, 0.212, { t: 0.03, N: 32, R: 1, n: 2.3 }), TEAM);
  m.add(gm, cone(0.034, 0.13, 8), M.bronzeLt, { y: 0.565 });
  m.add(gm, ell(0.042, 0.028, 0.042, 10, 5), M.bronzeLt, { y: 0.505 });
  m.add(gm, rbox(0.052, 0.13, 0.035, 0.014), M.bronzeLt, { y: 0.09, z: 0.308 });
  for (const sx of [-1, 1]) {
    s.add(g, rbox(0.045, 0.2, 0.17, 0.02, { def: (v) => { if (v.y < 0) v.z *= 1 + v.y * 2.4; } }), M.leather, { x: sx * 0.304, y: 0.04, z: -0.02 });
  }
  return r;
}

// ── Łucznik asyryjski ───────────────────────────────────────────────────────

/** Rząd łusek (kształt z zaokrąglonym dołem) na obwodzie a×b na wysokości y. */
function scaleRow(m: Rig['m'], par: THREE.Object3D, a: number, b: number, y: number, n: number, shift: number, col: number): void {
  const geo = prism([[-0.036, 0.042], [0.036, 0.042], [0.036, -0.014], [0, -0.048], [-0.036, -0.014]], 0.02);
  for (let i = 0; i < n; i++) {
    const th = ((i + shift) / n) * Math.PI * 2;
    const p = onRing(a, b, y, th, -0.006);
    const mesh = m.add(par, geo, col, { x: p.x, y: p.y, z: p.z });
    mesh.rotation.set(-0.12, th, 0, 'YXZ');
  }
}

function sculptAsyr(): Rig {
  const r = rig(191);
  const s = r.s, m = r.m;
  const pose: BowPose = { aim: 0.74, elev: 0.52, half: 0.63, recurve: 0.32 };
  const twist = pose.aim - Math.PI / 2;
  leg(r, { sx: 1, knee: [-0.04, 0.15], ankle: [0.0, 0.27], yaw: 0.45, foot: 'boots' }, SKIN_ASYR);
  leg(r, { sx: -1, knee: [0.0, -0.1], ankle: [-0.02, -0.23], yaw: -0.75, foot: 'boots' }, SKIN_ASYR);

  // biodra: tunika z frędzlami (kolor gracza) pod łuskową spódnicą
  const hips = s.grp(s.root, 0, 0, 0, twist * 0.5);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), M.leatherDk, { y: 0.755 });
  s.add(hips, shell((v, th) => [0.345 - 0.03 * v, 0.252 - 0.03 * v, 0.01 * Math.sin(th * 11) * (1 - v)], 0.52, 0.66, { t: 0.026, N: 40, R: 2, n: 4.5 }), TEAM);
  fringe(s, hips, 0.347, 0.254, 0.53, 0.095, TEAM_DK, 34, 0, Math.PI * 2, M.linenLt);
  s.add(hips, shell((v) => [0.352 - 0.03 * v, 0.258 - 0.036 * v], 0.62, 0.85, { t: 0.024, N: 36, R: 2, n: 4.5 }), M.leather);
  const hm = metalAt(r, hips);
  for (let row = 0; row < 3; row++) {
    scaleRow(m, hm, 0.366 - 0.012 * (2 - row), 0.272 - 0.014 * (2 - row), 0.655 + row * 0.07, 26, row % 2 ? 0.5 : 0, row % 2 ? M.bronzeDk : M.bronze);
  }
  sash(s, hips, 0.334, 0.24, 0.13, 0.24, 0.875);

  // długi miecz w pochwie przy lewym biodrze (sterczy w tył i w dół)
  const hilt = V(0.34, 0.86, 0.14);
  const sdir = V(0.12, -0.5, -0.86).normalize();
  const sw = s.frame(hips, hilt, hilt.clone().add(sdir), V(1, 0, 0));
  const swm = metalAt(r, sw);
  s.add(sw, rbox(0.075, 0.66, 0.055, 0.022), M.leatherDk, { y: 0.34 });
  m.add(swm, rbox(0.092, 0.1, 0.072, 0.028), M.bronze, { y: 0.68 });
  for (const q of [-1, 1]) m.add(swm, ell(0.03, 0.03, 0.03, 8, 5), M.bronzeLt, { x: q * 0.05, y: 0.69 });
  m.add(swm, rbox(0.14, 0.04, 0.09, 0.015), M.bronze, { y: 0.01 });
  s.add(sw, cyl(0.03, 0.03, 0.13, 8), M.woodLt, { y: -0.07 });
  m.add(swm, ell(0.045, 0.045, 0.045, 10, 7), M.bronzeLt, { y: -0.15 });

  // tors: skórzany kaftan z pięcioma rzędami łusek
  const up = s.grp(s.root, 0, 0, 0, twist);
  const { A, Bz } = torso(s, up, SKIN_ASYR);
  s.add(up, shell((v) => { const y = 0.82 + 0.45 * v; return [A(y) + 0.02, Bz(y) + 0.022]; }, 0.82, 1.27, { t: 0.022, N: 36, R: 3, n: 5 }), M.leather);
  const um = metalAt(r, up);
  for (let row = 0; row < 5; row++) {
    const y = 0.955 + row * 0.072;
    scaleRow(m, um, A(y) + 0.042, Bz(y) + 0.044, y, 23, row % 2 ? 0.5 : 0, row % 2 ? M.bronzeDk : M.bronze);
  }
  for (const q of [-1, 1]) {
    s.tube(up, [V(q * 0.2, 1.24, Bz(1.24) + 0.03), V(q * 0.22, 1.34, 0.08), V(q * 0.22, 1.345, -0.08), V(q * 0.2, 1.24, -Bz(1.24) - 0.03)], M.leatherDk,
      { w: 0.085, t: 0.026, seg: 9, rad: 7, c: V(q * 0.19, 1.1, 0) });
  }
  // wielki kołczan na plecach
  const q = s.grp(up, -0.07, 1.08, -Bz(1.05) - 0.145);
  q.rotation.z = 0.46;
  quiver(s, q, M.leather, TEAM, TEAM, 7);

  drawnBow(r, SKIN_ASYR, pose, { sleeve: TEAM, trim: TEAM_DK, bracer: M.leatherDk, wood: M.wood });

  // głowa uniesiona ku celowi: długa broda, loki na karku, wysoki ostrołukowy hełm
  const g = head(s, { yaw: pose.aim, mouth: 'firm', beard: 3, angry: true }, SKIN_ASYR);
  g.rotation.order = 'YXZ';
  g.rotation.x = -0.14;
  g.position.addScaledVector(V(-Math.cos(pose.aim), 0, Math.sin(pose.aim)), -0.06);
  napeHair(s, g, true);
  const gm = metalAt(r, g);
  m.add(gm, lathe([[0.322, 0], [0.322, 0.06], [0.3, 0.17], [0.24, 0.29], [0.15, 0.4], [0.065, 0.49], [0.025, 0.57], [0.0, 0.6]], 24), M.bronze, { y: 0.13, s: [1, 1, 0.96] });
  m.add(gm, shell(() => [0.333, 0.318], 0.12, 0.165, { t: 0.04, N: 32, R: 1, n: 2.3 }), M.bronzeLt);
  s.add(g, shell(() => [0.329, 0.314], 0.163, 0.215, { t: 0.03, N: 32, R: 1, n: 2.3 }), TEAM);
  m.add(gm, shell(() => [0.262, 0.252], 0.39, 0.415, { t: 0.03, N: 28, R: 1, n: 2.1 }), M.bronzeDk);
  m.add(gm, ell(0.03, 0.03, 0.03, 8, 6), M.bronzeLt, { y: 0.735 });
  // nauszniki z łusek
  const flap = prism([[-0.03, 0.038], [0.03, 0.038], [0.03, -0.012], [0, -0.042], [-0.03, -0.012]], 0.022);
  for (const sx of [-1, 1]) {
    s.add(g, rbox(0.04, 0.27, 0.2, 0.018), M.leatherDk, { x: sx * 0.3, y: -0.02, z: -0.02 });
    for (let row = 0; row < 3; row++) for (let i = 0; i < 3; i++) {
      m.add(gm, flap, row % 2 ? M.bronzeDk : M.bronze, { x: sx * 0.316, y: 0.075 - row * 0.085, z: -0.09 + i * 0.068, ry: sx * Math.PI / 2 });
    }
  }
  return r;
}

export function buildLucznikAkadBraz(ownerColor_: number): THREE.Group {
  return mezToken('braz-lucznik-akad', sculptAkad, ownerColor_);
}

export function buildLucznikAsyrBraz(ownerColor_: number): THREE.Group {
  return mezToken('braz-lucznik-asyr', sculptAsyr, ownerColor_);
}

/**
 * braz-sumer-jednostki.ts — SUMER, epoka BRĄZU (R-WEB-GRAFIKA-BRAZ-20261230-G6):
 *   - „Włócznik sumeryjski” / „Sumerian Spearman”
 *   - „Gwardia Królewska Sumeru” / „Sumerian Royal Guard” (super-jednostka)
 * Styl avatara Roblox jak w epoce kamienia; klocki w `braz-mez-avatar.ts`.
 *
 * Źródła ikonografii:
 *  - Włócznik: „Stela Sępów” Eannatuma (Lagasz) — mur dużych prostokątnych tarcz z guzami, włócznie
 *    wystawione przed tarczę, hełmy z nakarcznikiem, spódnice z frędzli; twarze ogolone.
 *  - Gwardia: groby królewskie w Ur — złoty hełm-peruka Meskalamduga (kok, uszy), płaszcze z guzami ze
 *    „Sztandaru z Ur”, topór z tuleją, sztylet ze złotą pochwą i rękojeścią z lazurytu.
 *
 * KOLOR GRACZA — Włócznik: pole tarczy, szarfa, pas pod kaunakes, lamówka hełmu, proporczyk.
 * Gwardia: cały płaszcz (plecy i poły), obszycie kaunakes, sztandar super-jednostki na włóczni.
 */
import * as THREE from 'three';
import { V, TEAM, TEAM_DK, rbox, ell, cyl, cone, prism, shell } from './kamien-roblox-g1';
import {
  M, rig, metalAt, mezToken, leg, arm, fist, head, torso, sash, belt, kaunakes, drape, spear, onRing, stitch,
  type Rig, type Skin,
} from './braz-mez-avatar';

const SKIN_SPEAR: Skin = { base: 0xcf8a52, dk: 0xac6a38 };
const SKIN_GUARD: Skin = { base: 0xc98650, dk: 0xa66636 };

// ── Włócznik sumeryjski ─────────────────────────────────────────────────────

function sculptWlocznikSumer(): Rig {
  const r = rig(131);
  const s = r.s, m = r.m;
  leg(r, { sx: 1, knee: [0.0, 0.1], ankle: [0.0, 0.14], yaw: 0.14, foot: 'bare' }, SKIN_SPEAR);
  leg(r, { sx: -1, knee: [-0.02, -0.05], ankle: [-0.03, -0.11], yaw: -0.28, foot: 'bare' }, SKIN_SPEAR);
  for (const [x, z] of [[0.175, 0.14], [-0.205, -0.11]] as [number, number][]) {
    m.add(m.grp(m.root, x, 0, z), shell(() => [0.122, 0.126], 0.17, 0.215, { t: 0.02, N: 24, R: 1, n: 3.6 }), M.copperLt);
  }

  // biodra: kaunakes w trzech rzędach, pod nim pas w kolorze gracza, szarfa
  const hips = s.grp(s.root, 0, 0, 0, -0.03);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), M.fleeceDk, { y: 0.755 });
  s.add(hips, shell(() => [0.338, 0.246], 0.462, 0.53, { t: 0.024, N: 36, R: 1 }), TEAM);
  kaunakes(s, hips, 0.855, 3, 0.112, 0.306, 0.212);
  belt(s, hips, 0.33, 0.236, M.leatherDk, 0.87, 0.085);
  sash(s, hips, 0.338, 0.244, -0.17, 0.3, 0.87);

  // tors: nagi, szeroki pas przez lewy bark z miedzianym krążkiem
  const up = s.grp(s.root);
  const { A, Bz } = torso(s, up, SKIN_SPEAR);
  s.tube(up, [V(-0.25, 0.93, Bz(0.93) * 0.9), V(-0.06, 1.06, Bz(1.06) + 0.012), V(0.14, 1.23, Bz(1.23) + 0.01), V(0.2, 1.345, 0.08), V(0.2, 1.345, -0.1), V(0.05, 1.18, -Bz(1.18) - 0.012), V(-0.25, 0.93, -Bz(0.93) * 0.9)], M.leather,
    { w: 0.068, t: 0.02, seg: 22, rad: 6, c: V(0, 1.1, 0) });
  m.add(metalAt(r, up), cyl(0.085, 0.085, 0.028, 18), M.copper, { x: -0.04, y: 1.085, z: Bz(1.085) + 0.04, rx: Math.PI / 2 });
  m.add(metalAt(r, up), ell(0.035, 0.035, 0.03, 10, 6), M.copperLt, { x: -0.04, y: 1.085, z: Bz(1.085) + 0.055 });
  // pępek i linia klatki — delikatny cień
  s.add(up, rbox(0.03, 0.03, 0.02, 0.01), SKIN_SPEAR.dk, { y: 0.96, z: Bz(0.96) - 0.004, detail: true });
  s.add(up, rbox(A(1.18) * 0.9, 0.018, 0.02, 0.008), SKIN_SPEAR.dk, { y: 1.15, z: Bz(1.15) - 0.006, detail: true });

  // głowa: ogolona, miedziany hełm z okapem, nausznikami i nakarcznikiem
  const g = head(s, { yaw: 0, mouth: 'firm', beard: 0, angry: true }, SKIN_SPEAR);
  const gm = metalAt(r, g);
  m.add(gm, ell(0.318, 0.235, 0.302, 20, 9, Math.PI / 2), M.copper, { y: 0.135 });
  m.add(gm, shell(() => [0.326, 0.31], 0.118, 0.175, { t: 0.04, N: 32, R: 1, n: 3.2 }), M.copperLt);
  s.add(g, shell(() => [0.33, 0.314], 0.172, 0.205, { t: 0.03, N: 32, R: 1, n: 3.2 }), TEAM);
  m.add(gm, cyl(0.03, 0.045, 0.06, 10), M.copperDk, { y: 0.385 });
  m.add(gm, ell(0.04, 0.04, 0.04, 10, 6), M.copperLt, { y: 0.428 });
  m.add(gm, drape(() => [0.318, 0.305], (th) => -0.19 - 0.06 * Math.max(0, -Math.cos(th)), 0.125, Math.PI * 0.6, Math.PI * 1.4, 0.03, 20, 3), M.copper);
  for (const q of [-1, 1]) {
    m.add(gm, rbox(0.052, 0.27, 0.19, 0.024, { def: (v) => { if (v.y < 0) v.z *= 1 + v.y * 2.6; } }), M.copper, { x: q * 0.308, y: 0.0, z: 0.0 });
    m.add(gm, ell(0.012, 0.024, 0.024, 6, 4), M.copperLt, { x: q * 0.34, y: 0.06 });
    s.tube(g, [V(q * 0.31, -0.11, 0.02), V(q * 0.26, -0.235, 0.14), V(q * 0.12, -0.272, 0.23), V(0, -0.276, 0.245)], M.strap,
      { w: 0.022, t: 0.012, seg: 8, rad: 4, c: V(0, -0.1, 0) });
  }

  // prawa ręka: włócznia wystawiona w przód (falanga)
  const S = V(-0.37, 1.23, 0), E = V(-0.56, 0.97, 0.03), H = V(-0.55, 1.2, 0.18);
  arm(r, S, E, H, V(0, 0, 1), SKIN_SPEAR, { cuff: { m, col: M.copperLt } });
  const dir = V(0.02, 0.3, 0.95).normalize();
  const fl = s.frame(s.root, H, H.clone().add(dir), H.clone().sub(E));
  fist(s, fl, 1, SKIN_SPEAR);
  spear(r, fl, 0.98, 0.88, 0.3, M.bronze, M.bronzeLt, 1);
  for (const q of [-1, 1]) {
    s.tube(fl, [V(q * 0.035, 0.96, 0), V(q * 0.1, 0.82, -0.08), V(q * 0.11, 0.67, -0.17)], q > 0 ? TEAM : TEAM_DK,
      { w: 0.045, t: 0.01, seg: 6, rad: 4, nrm: V(q * 0.6, 0, 0.8), taper: (u) => 1 - 0.35 * u });
  }

  // lewa ręka z wielką prostokątną tarczą
  const SL = V(0.37, 1.23, 0), EL = V(0.53, 0.96, 0.03), HL = V(0.4, 0.9, 0.26);
  arm(r, SL, EL, HL, V(0, 0, 1), SKIN_SPEAR);
  fist(s, s.frame(s.root, HL, HL.clone().add(V(0, 1, 0)), HL.clone().sub(EL)), -1, SKIN_SPEAR);
  const sh = s.grp(s.root, 0.35, 0.8, 0.37, 0.2);
  const mg = metalAt(r, sh);
  const W = 0.66, HT = 1.22;
  s.add(sh, rbox(W, HT, 0.05, 0.02), M.woodDk, { grain: 0.08 });
  s.add(sh, rbox(W - 0.09, HT - 0.09, 0.022, 0.008), TEAM, { z: 0.028 });
  for (const q of [-1, 1]) {
    m.add(mg, rbox(W + 0.012, 0.055, 0.045, 0.016), M.bronze, { y: q * (HT / 2 - 0.025), z: 0.028 });
    m.add(mg, rbox(0.055, HT + 0.012, 0.045, 0.016), M.bronze, { x: q * (W / 2 - 0.025), z: 0.028 });
    s.add(sh, rbox(W - 0.1, 0.05, 0.02, 0.008), M.leatherDk, { y: q * 0.19, z: 0.042 });
    for (let i = 0; i < 6; i++) stitch(s, sh, -0.22 + i * 0.088, q * 0.19, 0.055, i % 2 ? 0.8 : -0.8);
  }
  for (const x of [-0.15, 0.15]) for (const y of [-0.39, 0, 0.39]) {
    s.add(sh, cyl(0.088, 0.088, 0.014, 18), M.leatherDk, { x, y, z: 0.043, rx: Math.PI / 2 });
    m.add(mg, ell(0.066, 0.058, 0.066, 14, 5, Math.PI / 2), M.bronze, { x, y, z: 0.048, rx: Math.PI / 2 });
    m.add(mg, ell(0.02, 0.028, 0.02, 8, 4, Math.PI / 2), M.bronzeLt, { x, y, z: 0.098, rx: Math.PI / 2 });
  }
  s.add(sh, rbox(W - 0.12, 0.07, 0.035, 0.012), M.wood, { y: 0.14, z: -0.04 });
  s.add(sh, rbox(0.14, 0.2, 0.05, 0.022), M.leather, { y: 0.1, z: -0.045 });
  return r;
}

// ── Gwardia Królewska Sumeru ────────────────────────────────────────────────

/** Złoty guz płaszcza (krążek + lazurytowy środek) zwrócony w kierunku `n`. */
function stud(r: Rig, par: THREE.Object3D, p: THREE.Vector3, n: THREE.Vector3, rad: number): void {
  const g = r.s.frame(par, p, p.clone().add(n), V(0, 1, 0));
  r.m.add(metalAt(r, g), cyl(rad, rad * 1.12, 0.022, 12), M.gold, { y: 0.008 });
  r.s.add(g, ell(rad * 0.45, 0.014, rad * 0.45, 8, 4), M.lapis, { y: 0.022, detail: true });
}

function sculptGwardiaSumer(): Rig {
  const r = rig(149);
  const s = r.s, m = r.m;
  leg(r, { sx: 1, knee: [0.03, 0.03], ankle: [0.055, 0.05], yaw: 0.22, foot: 'sandals' }, SKIN_GUARD);
  leg(r, { sx: -1, knee: [-0.03, -0.02], ankle: [-0.055, -0.04], yaw: -0.22, foot: 'sandals' }, SKIN_GUARD);

  // kaunakes do kolan, obszycie w kolorze gracza, złoty pas z lazurytem
  const hips = s.grp(s.root);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), M.fleeceDk, { y: 0.755 });
  s.add(hips, shell(() => [0.346, 0.254], 0.405, 0.48, { t: 0.026, N: 36, R: 1 }), TEAM);
  kaunakes(s, hips, 0.86, 3, 0.128, 0.308, 0.214);
  m.add(metalAt(r, hips), shell(() => [0.336, 0.244], 0.835, 0.915, { t: 0.03, N: 36, R: 1 }), M.gold);
  for (let i = -3; i <= 3; i++) {
    const p = onRing(0.336, 0.244, 0.875, i * 0.3, 0.008);
    s.add(hips, ell(0.022, 0.022, 0.014, 8, 5), M.lapis, { x: p.x, y: p.y, z: p.z, ry: i * 0.3 });
  }

  // tors: miedziane napierśniki, złoty krąg z lazurytem, kołnierz z paciorków
  const up = s.grp(s.root);
  const { Bz } = torso(s, up, SKIN_GUARD);
  const um = metalAt(r, up);
  for (const q of [-1, 1]) {
    m.add(um, rbox(0.215, 0.17, 0.06, 0.028, { k: 2 }), M.copper, { x: q * 0.115, y: 1.185, z: Bz(1.185) + 0.012 });
    s.tube(up, [V(q * 0.16, 1.25, Bz(1.25) + 0.02), V(q * 0.2, 1.345, 0.06), V(q * 0.2, 1.345, -0.08), V(q * 0.14, 1.2, -Bz(1.2) - 0.014)], M.leatherDk,
      { w: 0.04, t: 0.016, seg: 10, rad: 5, c: V(q * 0.15, 1.1, 0) });
  }
  m.add(um, cyl(0.1, 0.1, 0.035, 22), M.gold, { y: 1.04, z: Bz(1.04) + 0.028, rx: Math.PI / 2 });
  s.add(up, ell(0.05, 0.05, 0.02, 12, 8), M.lapis, { y: 1.04, z: Bz(1.04) + 0.05 });
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.26;
    s.add(up, ell(0.026, 0.026, 0.022, 8, 5), i % 2 ? M.lapis : M.cream, { x: Math.sin(a) * 0.17, y: 1.325 - 0.05 * Math.cos(a), z: Math.cos(a) * 0.17 + 0.015 });
  }

  // płaszcz w kolorze gracza: płat na plecach, naramienne fałdy, dwie poły z przodu, złote guzy
  const cloakSize = (v: number): [number, number] => [0.5 - 0.19 * v, 0.39 - 0.17 * v];
  s.add(up, drape(cloakSize, 0.14, 1.34, Math.PI * 0.59, Math.PI * 1.41, 0.03, 24, 9, 0.014), TEAM);
  s.add(up, drape((v) => [0.508 - 0.19 * v, 0.398 - 0.17 * v], 0.14, 0.21, Math.PI * 0.59, Math.PI * 1.41, 0.02, 24, 1, 0.014), TEAM_DK);
  for (const [v, list] of [[0.17, [-0.7, -0.24, 0.24, 0.7]], [0.45, [-0.48, 0, 0.48]], [0.72, [-0.5, 0, 0.5]]] as [number, number[]][]) {
    for (const da of list) {
      const th = Math.PI + da;
      const [a, b] = cloakSize(v);
      stud(r, up, onRing(a, b, 0.14 + 1.2 * v, th, 0.006, 4), V(Math.sin(th), 0.15, Math.cos(th)), 0.048);
    }
  }
  for (const q of [-1, 1]) {
    s.add(up, rbox(0.2, 0.08, 0.34, 0.038, { k: 2 }), TEAM, { x: q * 0.235, y: 1.34, z: -0.02, rz: -q * 0.2 });
    const lapel = [V(q * 0.22, 1.35, 0.1), V(q * 0.25, 1.17, 0.215), V(q * 0.29, 0.86, 0.275), V(q * 0.35, 0.5, 0.29), V(q * 0.37, 0.27, 0.27)];
    s.tube(up, lapel, q > 0 ? TEAM : TEAM_DK, { w: 0.082, t: 0.022, seg: 14, rad: 7, nrm: V(q * 0.12, 0, 1), taper: (u) => 0.8 + 0.45 * u });
    for (const [x, y, z] of [[0.25, 1.17, 0.215], [0.29, 0.87, 0.275], [0.342, 0.55, 0.29]] as [number, number, number][]) {
      stud(r, up, V(q * x, y, z + 0.02), V(q * 0.12, 0, 1), 0.036);
    }
  }
  m.add(um, cyl(0.05, 0.05, 0.03, 14), M.goldLt, { x: 0.21, y: 1.29, z: 0.19, rx: Math.PI / 2 - 0.5 });

  // sztylet w złotej pochwie z rękojeścią z lazurytu
  const dg = s.grp(hips, 0.09, 0.78, 0.268);
  dg.rotation.z = -0.5;
  const dm = metalAt(r, dg);
  m.add(dm, prism([[-0.045, 0], [0.045, 0], [0.03, -0.18], [0, -0.26], [-0.03, -0.18]], 0.04), M.gold, { z: -0.01 });
  m.add(dm, rbox(0.12, 0.035, 0.05, 0.014), M.goldLt, { y: 0.015 });
  s.add(dg, rbox(0.05, 0.11, 0.04, 0.018), M.lapis, { y: 0.085 });
  m.add(dm, ell(0.034, 0.026, 0.03, 10, 6), M.goldLt, { y: 0.15 });

  // głowa: ogolona twarz, złoty hełm-peruka Meskalamduga (loki, kok, uszy)
  const g = head(s, { yaw: 0, mouth: 'calm', beard: 0 }, SKIN_GUARD);
  const gm = metalAt(r, g);
  m.add(gm, ell(0.322, 0.245, 0.308, 22, 10, Math.PI / 2), M.gold, { y: 0.128 });
  m.add(gm, drape(() => [0.316, 0.305], (th) => -0.205 - 0.05 * Math.max(0, -Math.cos(th)), 0.14, Math.PI * 0.45, Math.PI * 1.55, 0.032, 30, 5), M.gold);
  m.add(gm, shell(() => [0.328, 0.314], 0.118, 0.158, { t: 0.04, N: 32, R: 1, n: 3.2 }), M.goldDk);
  // żłobione loki: faliste obręcze na czaszy i karku
  for (const [y, rx, rz] of [[0.215, 0.309, 0.296], [0.28, 0.262, 0.251], [0.335, 0.18, 0.173]] as [number, number, number][]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 24; i++) {
      const th = (i / 24) * Math.PI * 2;
      pts.push(V(Math.sin(th) * rx, y + (i % 2 ? 0.018 : -0.012), Math.cos(th) * rz));
    }
    m.tube(gm, pts, M.goldLt, { w: 0.013, t: 0.01, closed: true, seg: 48, rad: 4, c: V(0, y, 0) });
  }
  for (const y of [-0.13, -0.05, 0.04]) {
    for (let i = 0; i < 11; i++) {
      const th = Math.PI * (0.55 + i * 0.09);
      m.add(gm, ell(0.024, 0.022, 0.014, 6, 4), M.goldDk, { x: Math.sin(th) * 0.318, y: y + (i % 2 ? 0.02 : 0), z: Math.cos(th) * 0.307, ry: th, detail: true });
    }
  }
  m.add(gm, ell(0.165, 0.14, 0.12, 16, 10), M.gold, { y: 0.04, z: -0.34 });
  m.add(gm, shell(() => [0.11, 0.095], -0.02, 0.02, { t: 0.02, N: 20, R: 1, n: 2.4 }), M.goldDk, { y: 0.04, z: -0.385, rx: Math.PI / 2 });
  for (const q of [-1, 1]) {
    const ear: THREE.Vector3[] = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ear.push(V(q * 0.34, -0.035 + Math.sin(a) * 0.075, 0.01 + Math.cos(a) * 0.055));
    }
    m.tube(gm, ear, M.goldLt, { w: 0.022, t: 0.02, closed: true, seg: 18, rad: 5, nrm: V(q, 0, 0) });
    s.add(g, ell(0.008, 0.03, 0.022, 8, 5), M.hair, { x: q * 0.336, y: -0.035, z: 0.01 });
    s.tube(g, [V(q * 0.31, -0.19, 0.06), V(q * 0.22, -0.262, 0.17), V(0, -0.28, 0.245)], M.leatherDk,
      { w: 0.018, t: 0.01, seg: 7, rad: 4, c: V(0, -0.1, 0) });
  }
  s.add(g, ell(0.026, 0.026, 0.016, 8, 5), M.lapis, { y: 0.14, z: 0.318 });

  // prawa ręka: wysoka włócznia pionowo, złoty grot, proporczyk
  const S = V(-0.37, 1.23, 0), E = V(-0.6, 0.98, 0.03), H = V(-0.63, 1.07, 0.27);
  arm(r, S, E, H, V(0, 0, 1), SKIN_GUARD, { cuff: { m, col: M.gold } });
  const fl = s.frame(s.root, H, H.clone().add(V(0, 1, 0)), H.clone().sub(E));
  fist(s, fl, 1, SKIN_GUARD);
  // drzewce ponad dłonią skrócone, żeby grot mieścił się w kadrze miniatury (`ui/unitMiniPreview.ts`)
  spear(r, fl, 0.82, 0.9, 0.3, M.gold, M.goldLt, 3);
  // sztandar super-jednostki na drzewcu (na zewnątrz od ciała): płat w kolorze gracza ze złotym
  // sierpem i tarczą księżyca (Nanna z Ur); zastępuje dawny baner `addSuperBanner`
  const flm = metalAt(r, fl);
  m.add(flm, cyl(0.02, 0.02, 0.42, 8), M.goldDk, { x: -0.18, y: 0.8, rz: Math.PI / 2 });
  m.add(flm, ell(0.032, 0.032, 0.032, 8, 6), M.goldLt, { x: -0.39, y: 0.8 });
  s.add(fl, rbox(0.31, 0.39, 0.022, 0.008), TEAM, { x: -0.21, y: 0.6, grain: 0.04 });
  s.add(fl, rbox(0.31, 0.04, 0.028, 0.008), TEAM_DK, { x: -0.21, y: 0.76 });
  for (let i = 0; i < 6; i++) m.add(flm, rbox(0.03, 0.075, 0.016, 0.006), M.gold, { x: -0.34 + i * 0.052, y: 0.37 });
  for (const q of [-1, 1]) {
    m.add(flm, ell(0.042, 0.042, 0.014, 12, 8), M.goldLt, { x: -0.21, y: 0.625, z: q * 0.016 });
    const moon: [number, number][] = [];
    for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; moon.push([Math.cos(a) * 0.1, Math.sin(a) * 0.1]); }
    for (let i = 9; i >= 1; i--) { const a = Math.PI + (i / 10) * Math.PI; moon.push([Math.cos(a) * 0.075, Math.sin(a) * 0.055]); }
    m.add(flm, prism(moon, 0.012), M.gold, { x: -0.21, y: 0.63, z: q * 0.012 - 0.006 });
  }

  // lewa ręka: topór z tuleją (typ z Ur), trzymany nisko
  const SL = V(0.37, 1.23, 0), EL = V(0.6, 0.98, 0.0), HL = V(0.61, 0.88, 0.27);
  arm(r, SL, EL, HL, V(0, 0, 1), SKIN_GUARD, { cuff: { m, col: M.gold } });
  const haft = V(0.12, 0.9, 0.34).normalize();
  const al = s.frame(s.root, HL, HL.clone().add(haft), HL.clone().sub(EL));
  fist(s, al, -1, SKIN_GUARD);
  const am = metalAt(r, al);
  s.add(al, cyl(0.03, 0.036, 0.72, 8), M.woodDk, { y: 0.13 });
  for (let i = 0; i < 4; i++) s.add(al, cyl(0.04, 0.04, 0.03, 8, true), M.strap, { y: -0.14 - i * 0.035, detail: true });
  m.add(am, cyl(0.05, 0.05, 0.17, 10), M.bronzeDk, { y: 0.44 });
  // płaz ostrza obrócony na zewnątrz i ku przodowi, żeby topór czytał się z przodu i z kamery gry
  const axe = metalAt(r, s.grp(al, 0, 0, 0, 1.15));
  m.add(axe, prism([[0.02, 0.37], [0.21, 0.35], [0.27, 0.42], [0.275, 0.5], [0.2, 0.55], [0.02, 0.5]], 0.04), M.bronze, { x: 0.02, ry: -Math.PI / 2 });
  m.add(axe, prism([[0.235, 0.375], [0.27, 0.42], [0.275, 0.5], [0.23, 0.53]], 0.046), M.bronzeLt, { x: 0.023, ry: -Math.PI / 2 });
  m.add(am, cyl(0.025, 0.04, 0.05, 8), M.gold, { y: 0.545 });
  m.add(am, cone(0.035, 0.07, 8), M.goldDk, { y: -0.265, rx: Math.PI });
  return r;
}

export function buildWlocznikSumerBraz(ownerColor_: number): THREE.Group {
  return mezToken('braz-wlocznik-sumer', sculptWlocznikSumer, ownerColor_);
}

export function buildGwardiaSumerBraz(ownerColor_: number): THREE.Group {
  return mezToken('braz-gwardia-sumer', sculptGwardiaSumer, ownerColor_);
}

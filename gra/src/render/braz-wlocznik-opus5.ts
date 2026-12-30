/**
 * braz-wlocznik-opus5.ts — WŁÓCZNIK („Włócznik” / „Spearman”), masowa bazowa piechota epoki BRĄZU,
 * DOSTĘPNA DLA WSZYSTKICH CYWILIZACJI (szeregowiec: bez pancerza, oznak rangi i pióropusza).
 * ---------------------------------------------------------------------------
 * Drop-in:
 *   buildWlocznikBrazOpus5(ownerColor) : THREE.Group
 *   disposeBrazWlocznikOpus5Geometries() : void
 *
 * Styl avatara Roblox jak w jednostkach epoki kamienia (R-WEB-GRAFIKA-BRAZ-20261230-G1); klocki w
 * `braz-roblox-avatar.ts`. Figurka przodem do +Z, stopy na y = 0, lewa ręka = +X (tarcza), prawa = -X.
 * `userData['mats']` / `['perTokenGeos']` jak w serii; 3 meshe (ciało, kolor gracza, brąz), geometrie wspólne.
 *
 * ZGODNOŚĆ HISTORYCZNA (utrzymana z poprzedniej wersji):
 *  - włócznia ok. 2 m (o głowę wyższa od piechura): brązowy grot liściasty na tulejce z dwoma owinięciami
 *    rzemieniem, brązowy tylec do wbicia w ziemię;
 *  - okrągła tarcza z drewna i skóry wołowej (nie ósemkowa), mały brązowy umbo, malowany krąg;
 *  - niski brązowy hełm-czapa bez nosala, grzebienia i pióra;
 *  - prosta lniana tunika bez rękawów na szelkach, skórzany pas, sandały, gołe golenie (bez nagolenników),
 *    mały brązowy nóż u biodra, sznur z paciorkami. Żadnego żelaza.
 *
 * KOLOR GRACZA: krąg na tarczy, szarfa z końcami, lamówka dołu tuniki, wstążka włóczni, opaska pod hełmem.
 */
import * as THREE from 'three';
import {
  V, TEAM, TEAM_DK, rbox, ell, cyl, cone, prism, shell, superR,
} from './kamien-roblox-g1';
import {
  B, arm, leg, head, hair, fist, torso, sash, belt, stitch, leaf, rig, metalAt,
  bakeBraz, buildBrazToken, disposeBraz, type BrazBaked, type BrazRig, type Skin,
} from './braz-roblox-avatar';

const SKIN: Skin = { base: 0xda9a64, dk: 0xbb7c46 };

/** Tarcza z łat skóry wołowej: +z = lico, promień R. Brąz trafia do `mg`. */
function hideShield(r: BrazRig, sh: THREE.Group, mg: THREE.Group, R: number): void {
  const s = r.s, m = r.m;
  s.add(sh, cyl(R - 0.006, R - 0.006, 0.036, 28), B.woodDk, { rx: Math.PI / 2 });
  s.add(sh, cyl(R - 0.035, R - 0.035, 0.02, 28), B.leatherLt, { z: 0.022, rx: Math.PI / 2, grain: 0.1 });
  // łaty sierści na skórze
  for (const [x, y, rx, ry, col] of [[-0.19, 0.15, 0.09, 0.06, 0x6e4522], [0.17, 0.19, 0.07, 0.05, 0xd9b37c], [0.2, -0.14, 0.1, 0.075, 0x6e4522], [-0.15, -0.2, 0.075, 0.055, 0xd9b37c], [-0.27, -0.02, 0.045, 0.07, 0x6e4522]] as [number, number, number, number, number][]) {
    s.add(sh, ell(rx, ry, 0.008, 10, 5), col, { x, y, z: 0.033, rz: x * 3, grain: 0.1 });
  }
  const rim: THREE.Vector3[] = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; rim.push(V(Math.cos(a) * R, Math.sin(a) * R, 0.006)); }
  s.tube(sh, rim, B.wood, { w: 0.038, t: 0.034, closed: true, seg: 40, rad: 6 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    s.add(sh, rbox(0.022, 0.072, 0.018, 0.007), B.sinew, { x: Math.cos(a) * (R - 0.008), y: Math.sin(a) * (R - 0.008), z: 0.042, rz: a + 0.9 });
  }
  // malowany krąg gracza z jasnym pierścieniem
  s.add(sh, cyl(0.21, 0.21, 0.012, 28), B.linenLt, { z: 0.039, rx: Math.PI / 2 });
  s.add(sh, cyl(0.185, 0.185, 0.016, 28), TEAM, { z: 0.043, rx: Math.PI / 2 });
  s.add(sh, cyl(0.098, 0.106, 0.018, 20), B.leatherDk, { z: 0.055, rx: Math.PI / 2 });
  m.add(mg, ell(0.075, 0.066, 0.075, 14, 5, Math.PI / 2), B.bronze, { z: 0.062, rx: Math.PI / 2 });
  m.add(mg, ell(0.022, 0.028, 0.022, 8, 4, Math.PI / 2), B.bronzeLt, { z: 0.122, rx: Math.PI / 2 });
  // tył: drążek chwytu i poduszka
  s.add(sh, rbox(0.56, 0.055, 0.03, 0.012), B.wood, { z: -0.034 });
  s.add(sh, rbox(0.055, 0.5, 0.024, 0.01), B.woodDk, { z: -0.03 });
  s.add(sh, rbox(0.17, 0.2, 0.05, 0.024), B.leather, { y: 0.02, z: -0.045 });
}

function sculptWlocznik(): BrazRig {
  const r = rig(53);
  const s = r.s, m = r.m;
  leg(s, { sx: 1, knee: [0.005, 0.09], ankle: [0.01, 0.13], yaw: 0.16, foot: 'sandals' }, SKIN);
  leg(s, { sx: -1, knee: [-0.01, -0.03], ankle: [-0.02, -0.09], yaw: -0.25, foot: 'sandals' }, SKIN);

  // biodra: dół tuniki do kolan, pas, szarfa, nóż
  const hips = s.grp(s.root, 0, 0, 0, -0.03);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), B.linenDk, { y: 0.755 });
  s.add(hips, shell((v, th) => [0.345 - 0.05 * v, 0.248 - 0.048 * v, 0.012 * Math.sin(th * 11) * (1 - v)], 0.47, 0.82, { t: 0.024, N: 48, R: 4, n: 4.5 }), B.linen, { grain: 0.05 });
  s.add(hips, shell((_v, th) => [0.351, 0.254, 0.012 * Math.sin(th * 11) * 0.8], 0.49, 0.55, { t: 0.02, N: 48, R: 1, n: 4.5 }), TEAM);
  for (const x of [-0.14, 0.14]) for (const q of [1, -1]) {
    s.tube(hips, [V(x * 0.9, 0.78, q * 0.214), V(x * 1.05, 0.57, q * 0.248)], B.linenDk, { w: 0.022, t: 0.008, seg: 3, rad: 4, nrm: V(0, 0, q) });
  }
  belt(s, hips, 0.316, 0.218, true);
  sash(s, hips, 0.322, 0.224, -0.15, 0.25, 0.775);
  // mały brązowy nóż w pochwie
  const k = s.grp(hips, 0.3, 0.77, 0.16, 0.9);
  k.rotation.set(-0.1, 0.9, 0.22);
  s.add(k, rbox(0.085, 0.22, 0.045, 0.02, { mm: [1, 3, 1], def: (v) => { if (v.y < 0) v.x *= 1 + v.y * 4; } }), B.leatherDk, { y: -0.11 });
  s.add(k, rbox(0.048, 0.1, 0.042, 0.018), B.bone, { y: 0.07 });
  const mk = metalAt(r, k);
  m.add(mk, rbox(0.11, 0.028, 0.056, 0.012), B.bronze, { y: 0.015 });
  m.add(mk, ell(0.032, 0.024, 0.032, 8, 5), B.bronzeLt, { y: 0.128 });
  m.add(mk, cone(0.02, 0.04, 6), B.bronze, { y: -0.232, rx: Math.PI });

  // tors: tunika bez rękawów na dwóch szelkach
  const up = s.grp(s.root, 0, 0, 0, 0.04);
  const { A, Bz } = torso(s, up, SKIN);
  s.add(up, shell((v) => { const y = 0.82 + 0.36 * v; return [A(y) + 0.022, Bz(y) + 0.026]; }, 0.82, (th) => 1.175 - 0.03 * Math.pow(Math.abs(Math.sin(th)), 3), { t: 0.02, N: 40, R: 3, n: 5 }), B.linen, { grain: 0.05 });
  s.add(up, shell(() => [A(1.16) + 0.028, Bz(1.16) + 0.032], 1.135, 1.176, { t: 0.012, N: 32, R: 1, n: 5 }), B.linenDk);
  for (const q of [-1, 1]) {
    s.tube(up, [V(q * 0.14, 1.14, Bz(1.14) + 0.022), V(q * 0.195, 1.29, 0.155), V(q * 0.205, 1.342, 0), V(q * 0.17, 1.28, -0.165), V(-q * 0.02, 1.05, -Bz(1.05) - 0.036), V(-q * 0.2, 0.86, -Bz(0.86) - 0.03)], B.linen,
      { w: 0.062, t: 0.018, seg: 18, rad: 6, c: V(0, 1.05, 0) });
    s.add(up, ell(0.035, 0.035, 0.022, 8, 5), B.bone, { x: q * 0.142, y: 1.148, z: Bz(1.15) + 0.04 });
    for (let i = 0; i < 4; i++) stitch(s, up, q * 0.07, 0.9 + i * 0.065, Bz(0.95) + 0.032, q * 0.7, 0, B.linenDk);
  }
  // naszyjnik: sznur z dwoma paciorkami
  s.tube(up, [V(-0.12, 1.33, 0.13), V(-0.075, 1.25, Bz(1.25) + 0.03), V(0, 1.215, Bz(1.22) + 0.038), V(0.075, 1.25, Bz(1.25) + 0.03), V(0.12, 1.33, 0.13)], B.strap,
    { w: 0.012, seg: 16, rad: 4, c: V(0, 1.2, 0) });
  for (const x of [-0.035, 0.035]) s.add(up, ell(0.03, 0.036, 0.028, 8, 6), B.bone, { x, y: 1.214, z: Bz(1.22) + 0.052 });
  // bukłak na rzemieniu na plecach
  s.tube(up, [V(-0.21, 1.34, -0.09), V(-0.06, 1.18, -Bz(1.18) - 0.05), V(0.09, 1.0, -Bz(1.0) - 0.07)], B.leatherDk, { w: 0.028, t: 0.012, seg: 8, rad: 4, nrm: V(0, 0, -1) });
  s.add(up, ell(0.115, 0.14, 0.07, 12, 9), B.leather, { x: 0.12, y: 0.93, z: -Bz(0.93) - 0.1, rz: -0.4, grain: 0.08 });
  s.add(up, cyl(0.032, 0.042, 0.07, 8), B.bone, { x: 0.075, y: 1.07, z: -Bz(1.05) - 0.09, rz: 0.55 });
  for (const y of [0.9, 0.97]) s.add(up, rbox(0.21, 0.022, 0.02, 0.008), B.sinew, { x: 0.12, y, z: -Bz(0.93) - 0.168, rz: -0.4 });

  // PRAWA ręka: włócznia pionowo
  const SR = V(-0.4, 1.215, 0.02);
  const ER = SR.clone().addScaledVector(V(-0.66, -0.75, 0.02).normalize(), 0.28);
  const HR_ = ER.clone().addScaledVector(V(-0.04, 0.26, 0.96).normalize(), 0.32);
  arm(s, SR, ER, HR_, V(0.8, 0.1, 0.6), SKIN, { band: B.leather, bracer: B.leatherDk });
  const sd = V(-0.035, 1, 0.025).normalize();
  const sp = s.frame(s.root, HR_, HR_.clone().add(sd), HR_.clone().sub(ER));
  fist(s, sp, 1, SKIN);
  const y0 = -HR_.y + 0.112, y1 = 2.17 - HR_.y; // grot kończy się ok. 2.45 nad ziemią
  s.tube(sp, [V(0, y0, 0), V(0, y1, 0)], B.woodLt, { w: 0.033, seg: 1, rad: 8, nrm: V(0, 0, 1) });
  for (const y of [-0.18, 0.18]) s.add(sp, cyl(0.04, 0.04, 0.05, 8, true), B.strap, { y });
  for (const y of [y1 - 0.11, y1 - 0.05]) s.add(sp, cyl(0.048, 0.048, 0.042, 10, true), B.leatherDk, { y });
  s.add(sp, cyl(0.046, 0.046, 0.05, 10, true), TEAM, { y: y1 - 0.18 });
  for (const q of [-1, 1]) {
    s.tube(sp, [V(0, y1 - 0.18, 0.04), V(q * 0.07, y1 - 0.29, 0.055), V(q * 0.095, y1 - 0.42, 0.06)], q > 0 ? TEAM : TEAM_DK,
      { w: 0.04, t: 0.008, seg: 6, rad: 4, nrm: V(0, 0, 1), taper: leaf });
  }
  const ms = metalAt(r, sp);
  m.add(ms, cyl(0.04, 0.052, 0.11, 10), B.bronzeDk, { y: y1 + 0.035 });
  m.add(ms, cyl(0.06, 0.06, 0.022, 10), B.bronzeLt, { y: y1 - 0.01 });
  m.add(ms, prism([[-0.03, 0], [0.03, 0], [0.092, 0.085], [0.08, 0.15], [0.045, 0.235], [0, 0.31], [-0.045, 0.235], [-0.08, 0.15], [-0.092, 0.085]], 0.032), B.bronze,
    { y: y1 + 0.08, z: -0.016 });
  for (const q of [-1, 1]) {
    m.tube(ms, [V(0, y1 + 0.085, q * 0.016), V(0, y1 + 0.2, q * 0.019), V(0, y1 + 0.37, q * 0.006)], B.bronzeLt,
      { w: 0.018, t: 0.014, seg: 5, rad: 4, nrm: V(0, 0, q), taper: (u) => 1 - 0.75 * u });
  }
  m.add(ms, cyl(0.04, 0.04, 0.05, 8), B.bronzeDk, { y: y0 + 0.02 });
  m.add(ms, cone(0.038, 0.11, 8), B.bronze, { y: y0 - 0.055, rx: Math.PI });

  // LEWA ręka: tarcza na przedramieniu
  const SL = V(0.4, 1.21, 0.02);
  const EL = SL.clone().addScaledVector(V(0.45, -0.86, 0.2).normalize(), 0.27);
  const HL = EL.clone().addScaledVector(V(0.14, 0.24, 0.96).normalize(), 0.3);
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), SKIN, { band: B.leather, bracer: B.leatherDk });
  const nS = V(0.42, 0.14, 0.9).normalize();
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.91, 0.05, 0.42)), nS);
  fist(s, fl, -1, SKIN);
  const sh = s.grp(s.root);
  sh.position.copy(HL).addScaledVector(nS, 0.17).add(V(0.03, -0.05, 0));
  {
    const x = V(0, 1, 0).cross(nS).normalize();
    sh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, nS.clone().cross(x), nS));
  }
  hideShield(r, sh, metalAt(r, sh), 0.35);

  // głowa: niski brązowy hełm, opaska gracza pod nim, pasek pod brodą
  const g = head(s, { yaw: 0.06, mouth: 'calm' }, SKIN);
  hair(s, g, { top: false, back: 0.32 });
  s.add(g, shell(() => [0.314, 0.298], 0.138, 0.19, { t: 0.03, N: 32, n: 3 }), TEAM);
  const mg = metalAt(r, g);
  m.add(mg, ell(0.318, 0.22, 0.302, 22, 9, Math.PI / 2), B.bronze, { y: 0.19 });
  m.add(mg, shell((v) => [0.342 - 0.012 * v, 0.327 - 0.012 * v], 0.176, 0.222, { t: 0.045, N: 36, n: 3 }), B.bronzeDk);
  m.add(mg, shell(() => [0.318, 0.303], 0.262, 0.284, { t: 0.02, N: 32, R: 1, n: 2.4 }), B.bronzeLt);
  for (let i = 0; i < 10; i++) {
    const th = (i / 10) * Math.PI * 2 + 0.3, rd = superR(0.342, 0.327, 3, th);
    m.add(mg, ell(0.017, 0.017, 0.012, 6, 4), B.bronzeLt, { x: Math.sin(th) * rd, y: 0.2, z: Math.cos(th) * rd, ry: th, detail: true });
  }
  m.add(mg, cyl(0.045, 0.062, 0.045, 12), B.bronzeDk, { y: 0.41 });
  m.add(mg, ell(0.038, 0.036, 0.038, 10, 6), B.bronzeLt, { y: 0.45 });
  for (const q of [-1, 1]) {
    s.tube(g, [V(q * 0.305, 0.15, 0.0), V(q * 0.29, -0.02, 0.05), V(q * 0.262, -0.165, 0.13), V(q * 0.13, -0.255, 0.19), V(0, -0.272, 0.2)], B.strap,
      { w: 0.011, t: 0.008, seg: 12, rad: 4, c: V(0, -0.05, 0) });
  }
  return r;
}

let baked: BrazBaked | null = null;

export function buildWlocznikBrazOpus5(ownerColor_: number): THREE.Group {
  baked ??= bakeBraz(sculptWlocznik);
  const g = buildBrazToken(baked, ownerColor_);
  g.name = 'braz-wlocznik';
  return g;
}

/** Zwolnienie wspólnych geometrii modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeBrazWlocznikOpus5Geometries(): void {
  if (baked) disposeBraz(baked);
  baked = null;
}

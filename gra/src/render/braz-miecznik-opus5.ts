/**
 * braz-miecznik-opus5.ts — MIECZNIK BRĄZOWY („Wojownik z mieczem i tarczą” / „Swordsman”), bazowa piechota
 * epoki BRĄZU, DOSTĘPNA DLA WSZYSTKICH CYWILIZACJI (bez cech narodowych i oznak rangi).
 * ---------------------------------------------------------------------------
 * Drop-in:
 *   buildMiecznikBrazOpus5(ownerColor) : THREE.Group
 *   disposeBrazMiecznikOpus5Geometries() : void
 *
 * Styl avatara Roblox jak w jednostkach epoki kamienia (R-WEB-GRAFIKA-BRAZ-20261230-G1); klocki w
 * `braz-roblox-avatar.ts`. Figurka przodem do +Z, stopy na y = 0, lewa ręka = +X (tarcza), prawa = -X (miecz).
 * `userData['mats']` / `['perTokenGeos']` jak w serii; 3 meshe (ciało, kolor gracza, brąz), geometrie wspólne.
 *
 * ZGODNOŚĆ HISTORYCZNA (utrzymana z poprzedniej wersji):
 *  - miecz KŁUJĄCY typu egejskiego A/B (romb w przekroju, stopniowe zwężenie, bez liściastego wybrzuszenia),
 *    krótki (ok. 60 cm klingi) — liściaste miecze sieczne należą do jednostek kulturowych;
 *  - mały prosty jelec z brązu, trzon z drewna z oplotem, gałka z KOŚCI (nie klejnot);
 *  - tarcza OKRĄGŁA (nie ósemkowa) z drewna i skóry z małym brązowym umbem;
 *  - tunika z niebarwionego lnu, prosty napierśnik ze skóry, sandały, pusta pochwa na lewym biodrze;
 *  - skórzana czapka BEZ brązu („brąz tylko tam, gdzie się bije”), krótka broda.
 *
 * KOLOR GRACZA: pole tarczy, szarfa z końcami, opaska czapki, lamówka rękawów i dołu tuniki.
 */
import * as THREE from 'three';
import {
  Sculpt, V, TEAM, TEAM_DK, rbox, ell, cyl, prism, shell, superR, type Col,
} from './kamien-roblox-g1';
import {
  B, arm, leg, head, hair, fist, torso, sash, stitch, rig, metalAt,
  bakeBraz, buildBrazToken, disposeBraz, type BrazBaked, type BrazRig, type Skin,
} from './braz-roblox-avatar';

const SKIN: Skin = { base: 0xd08c58, dk: 0xb0713c };

/** Frędzle wokół dolnego brzegu tuniki. */
function fringe(s: Sculpt, g: THREE.Object3D, y: number, a: number, b: number, len: number, col: Col, col2: Col): void {
  for (let i = 0; i < 30; i++) {
    const th = (i / 30) * Math.PI * 2 + 0.05;
    const r = superR(a, b, 4.5, th);
    const n = V(Math.sin(th), 0, Math.cos(th));
    const p = n.clone().multiplyScalar(r - 0.012).setY(y);
    s.tube(g, [p, p.clone().addScaledVector(n, 0.012).add(V(0, -len * (0.85 + 0.2 * Math.sin(i * 2.7)), 0))], i % 2 ? col : col2,
      { w: 0.022, t: 0.009, seg: 1, rad: 4, nrm: n });
  }
}

/** Okrągła tarcza w układzie lokalnym: +z = lico, promień R. Brąz trafia do `mg`. */
function roundShield(r: BrazRig, sh: THREE.Group, mg: THREE.Group, R: number): void {
  const s = r.s, m = r.m;
  s.add(sh, cyl(R - 0.008, R - 0.008, 0.036, 28), B.wood, { rx: Math.PI / 2 });
  s.add(sh, cyl(R - 0.03, R - 0.03, 0.02, 28), TEAM, { z: 0.022, rx: Math.PI / 2 });
  s.add(sh, cyl(0.18, 0.18, 0.008, 28), TEAM_DK, { z: 0.033, rx: Math.PI / 2 });
  s.add(sh, cyl(0.155, 0.155, 0.008, 28), TEAM, { z: 0.037, rx: Math.PI / 2 });
  const rim: THREE.Vector3[] = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; rim.push(V(Math.cos(a) * R, Math.sin(a) * R, 0.008)); }
  s.tube(sh, rim, B.leatherDk, { w: 0.04, t: 0.032, closed: true, seg: 40, rad: 6 });
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) / 10) * Math.PI * 2;
    m.add(mg, ell(0.026, 0.026, 0.022, 7, 4, Math.PI / 2), B.bronzeLt, { x: Math.cos(a) * R, y: Math.sin(a) * R, z: 0.036, rx: Math.PI / 2 });
    stitch(s, sh, Math.cos(a + 0.31) * (R - 0.055), Math.sin(a + 0.31) * (R - 0.055), 0.036, a + Math.PI / 2 + 0.31, 0, B.bone);
  }
  s.add(sh, cyl(0.12, 0.13, 0.022, 20), B.leatherDk, { z: 0.046, rx: Math.PI / 2 });
  m.add(mg, ell(0.098, 0.082, 0.098, 16, 6, Math.PI / 2), B.bronze, { z: 0.052, rx: Math.PI / 2 });
  m.add(mg, ell(0.028, 0.042, 0.028, 8, 5, Math.PI / 2), B.bronzeLt, { z: 0.126, rx: Math.PI / 2 });
  for (const y of [-0.18, 0.18]) s.add(sh, rbox(0.5, 0.055, 0.028, 0.011), B.woodDk, { y, z: -0.032 });
  s.tube(sh, [V(0, -0.18, -0.052), V(0, -0.13, -0.137), V(0, 0, -0.166), V(0, 0.13, -0.137), V(0, 0.18, -0.052)], B.leather,
    { w: 0.025, t: 0.021, seg: 12, rad: 6, nrm: V(0, 0, -1) });
}

function sculptMiecznik(): BrazRig {
  const r = rig(41);
  const s = r.s, m = r.m;
  leg(s, { sx: 1, knee: [0.01, 0.15], ankle: [0.015, 0.19], yaw: 0.2, foot: 'sandals' }, SKIN);
  leg(s, { sx: -1, knee: [-0.02, -0.06], ankle: [-0.04, -0.19], yaw: -0.45, foot: 'sandals' }, SKIN);

  const twist = -0.2;
  const rot = (x: number, y: number, z: number): THREE.Vector3 => V(x, y, z).applyAxisAngle(V(0, 1, 0), twist);

  // biodra: dół tuniki z lamówką i frędzlami, pas, szarfa, sakiewka
  const hips = s.grp(s.root, 0, 0, 0, twist * 0.5);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), B.linenDk, { y: 0.755 });
  s.add(hips, shell((v, th) => [0.34 - 0.045 * v, 0.248 - 0.048 * v, 0.008 * Math.sin(th * 9) * (1 - v)], 0.56, 0.82, { t: 0.024, N: 44, R: 3, n: 4.5 }), B.linen, { grain: 0.05 });
  s.add(hips, shell(() => [0.344, 0.252], 0.562, 0.618, { t: 0.02, N: 36, R: 1, n: 4.5 }), TEAM);
  fringe(s, hips, 0.566, 0.344, 0.252, 0.07, B.linen, B.linenDk);
  sash(s, hips, 0.318, 0.222, 0.06, 0.27, 0.805);
  const p = s.grp(hips, -0.255, 0.74, -0.18, -2.3);
  s.add(p, rbox(0.14, 0.15, 0.095, 0.045, { k: 2, def: (v) => { v.x *= 1 - v.y * 1.2; } }), B.leatherDk);
  s.add(p, rbox(0.148, 0.075, 0.11, 0.03), B.leather, { y: 0.05 });
  s.add(p, rbox(0.028, 0.042, 0.022, 0.009), B.bone, { y: 0.01, z: 0.06 });

  // pusta pochwa na lewym biodrze (miecz dobyty)
  const sc = s.frame(s.root, V(0.33, 0.8, -0.09), V(0.44, 0.24, -0.36), V(1, 0, 0.3));
  s.add(sc, rbox(0.07, 0.62, 0.11, 0.028, { mm: [1, 3, 1], def: (v) => { if (v.y > 0) v.z *= 1 - v.y * 0.9; } }), B.leather, { y: 0.33 });
  for (const y of [0.04, 0.2]) s.add(sc, rbox(0.085, 0.045, 0.13, 0.016), B.leatherDk, { y });
  s.add(sc, rbox(0.082, 0.09, 0.075, 0.03), B.bone, { y: 0.65 });
  s.tube(sc, [V(0, 0.06, 0), V(-0.05, -0.02, 0), V(-0.07, -0.05, 0.02)], B.leatherDk, { w: 0.028, t: 0.012, seg: 5, rad: 4, nrm: V(1, 0, 0) });

  // tors: tunika lniana + skórzany napierśnik
  const up = s.grp(s.root, 0, 0, 0, twist);
  const { A, Bz } = torso(s, up, SKIN);
  s.add(up, shell((v) => { const y = 0.82 + 0.45 * v; return [A(y) + 0.02, Bz(y) + 0.022]; }, 0.82, 1.27, { t: 0.018, N: 36, R: 3, n: 5 }), B.linen, { grain: 0.05 });
  // dekolt
  s.tube(up, [V(-0.14, 1.265, Bz(1.25) + 0.004), V(0, 1.215, Bz(1.2) + 0.03), V(0.14, 1.265, Bz(1.25) + 0.004)], B.linenDk, { w: 0.022, t: 0.012, seg: 8, rad: 5, nrm: V(0, 0, 1) });
  // napierśnik: powłoka + dolna listwa + naramienne pasy
  s.add(up, shell((v) => { const y = 0.885 + 0.31 * v; return [A(y) + 0.036, Bz(y) + 0.042, 0.006 * Math.sin(v * Math.PI)]; }, 0.885,
    (th) => 1.17 + 0.03 * Math.pow(Math.abs(Math.sin(th)), 2), { t: 0.02, N: 40, R: 3, n: 4.6 }), B.leather, { grain: 0.08 });
  for (const y of [0.9, 1.165]) s.add(up, shell(() => [A(y) + 0.044, Bz(y) + 0.05], y - 0.016, y + 0.016, { t: 0.016, N: 32, R: 1, n: 4.6 }), B.leatherDk);
  s.add(up, shell(() => [A(0.87) + 0.04, Bz(0.87) + 0.046], 0.852, 0.9, { t: 0.02, N: 32, R: 1, n: 4.6 }), B.leatherDk);
  for (const q of [-1, 1]) {
    s.tube(up, [V(q * 0.17, 1.13, Bz(1.13) + 0.044), V(q * 0.2, 1.28, 0.165), V(q * 0.215, 1.345, 0), V(q * 0.2, 1.28, -0.165), V(q * 0.17, 1.13, -Bz(1.13) - 0.044)], B.leatherLt,
      { w: 0.07, t: 0.022, seg: 12, rad: 7, c: V(q * 0.19, 1.1, 0) });
    for (const z of [1, -1]) m.add(metalAt(r, up), ell(0.03, 0.03, 0.022, 8, 5, Math.PI / 2), B.bronzeLt,
      { x: q * 0.178, y: 1.135, z: z * (Bz(1.13) + 0.062), rx: z * Math.PI / 2 });
  }
  // sznurowanie z przodu
  for (const q of [-1, 1]) s.tube(up, [V(q * 0.045, 0.93, Bz(0.93) + 0.056), V(q * 0.045, 1.13, Bz(1.13) + 0.056)], B.leatherDk, { w: 0.012, t: 0.008, seg: 3, rad: 4, nrm: V(0, 0, 1) });
  for (let i = 0; i < 3; i++) for (const q of [-1, 1]) {
    s.tube(up, [V(-0.045, 0.945 + i * 0.065, Bz(1.0) + 0.06), V(0.045, 0.945 + i * 0.065 + q * 0.045, Bz(1.0) + 0.06)], B.bone, { w: 0.0085, seg: 1, rad: 4, nrm: V(0, 0, 1) });
  }
  // skrzyżowane rzemienie na plecach
  for (const q of [-1, 1]) {
    s.tube(up, [V(q * 0.2, 1.16, -Bz(1.16) - 0.052), V(0, 1.03, -Bz(1.03) - 0.064), V(-q * 0.2, 0.9, -Bz(0.9) - 0.052)], B.leatherDk,
      { w: 0.03, t: 0.012, seg: 8, rad: 4, nrm: V(0, 0, -1) });
  }
  s.add(up, ell(0.05, 0.05, 0.026, 10, 5), B.bone, { y: 1.03, z: -Bz(1.03) - 0.074 });

  // PRAWA ręka: miecz kłujący w gardzie
  const SR = rot(-0.39, 1.215, 0);
  const ER = SR.clone().addScaledVector(V(-0.72, -0.68, 0.08).normalize(), 0.28);
  const HR_ = ER.clone().addScaledVector(V(-0.12, 0.04, 0.99).normalize(), 0.33);
  arm(s, SR, ER, HR_, V(0.8, 0.1, 0.6), SKIN, { sleeve: B.linen, trim: TEAM, bracer: B.leatherDk });
  const sd = V(-0.66, 0.5, 0.56).normalize();
  const sw = s.frame(s.root, HR_, HR_.clone().add(sd), HR_.clone().sub(ER));
  fist(s, sw, 1, SKIN);
  s.add(sw, cyl(0.034, 0.038, 0.27, 9), B.wood, { y: 0 });
  for (const y of [-0.105, 0.112]) s.add(sw, cyl(0.045, 0.045, 0.03, 9, true), B.sinew, { y });
  s.add(sw, ell(0.062, 0.052, 0.062, 10, 7), B.bone, { y: -0.16 });
  const mw = metalAt(r, sw);
  m.add(mw, rbox(0.22, 0.052, 0.09, 0.022), B.bronzeDk, { y: 0.15 });
  m.add(mw, prism([[-0.062, 0], [0.062, 0], [0.07, 0.04], [0.048, 0.16], [0.04, 0.42], [0.028, 0.58], [0, 0.72], [-0.028, 0.58], [-0.04, 0.42], [-0.048, 0.16], [-0.07, 0.04]], 0.03),
    B.bronze, { y: 0.175, z: -0.015 });
  for (const q of [-1, 1]) {
    m.tube(mw, [V(0, 0.19, q * 0.012), V(0, 0.5, q * 0.015), V(0, 0.86, q * 0.006)], B.bronzeLt,
      { w: 0.016, t: 0.014, seg: 6, rad: 4, nrm: V(0, 0, q), taper: (u) => 1 - 0.75 * u });
  }

  // LEWA ręka: okrągła tarcza
  const SL = rot(0.39, 1.21, 0);
  const EL = SL.clone().addScaledVector(V(0.55, -0.82, 0.1).normalize(), 0.27);
  const HL = EL.clone().addScaledVector(V(0.2, 0.04, 0.98).normalize(), 0.33);
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), SKIN, { sleeve: B.linen, trim: TEAM, bracer: B.leatherDk });
  const nS = V(0.36, 0.2, 0.91).normalize();
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.92, 0.05, 0.36)), nS);
  fist(s, fl, -1, SKIN);
  const sh = s.grp(s.root);
  sh.position.copy(HL).addScaledVector(nS, 0.17);
  {
    const x = V(0, 1, 0).cross(nS).normalize();
    sh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, nS.clone().cross(x), nS));
  }
  roundShield(r, sh, metalAt(r, sh), 0.34);

  // głowa: krótka broda, skórzana czapka z opaską w kolorze gracza
  const g = head(s, { yaw: -0.04, beard: 'short', mouth: 'firm', angry: true }, SKIN);
  hair(s, g, { top: false, back: 0.28 });
  s.add(g, ell(0.316, 0.245, 0.3, 20, 8, Math.PI / 2), B.leather, { y: 0.165, grain: 0.07 });
  s.add(g, shell((v) => [0.322, 0.306, 0.006 * Math.sin(v * Math.PI)], 0.142, 0.228, { t: 0.04, N: 32, n: 3 }), TEAM);
  for (const y of [0.146, 0.224]) s.add(g, shell(() => [0.327, 0.311], y - 0.007, y + 0.007, { t: 0.012, N: 24, R: 1, n: 3 }), B.leatherDk);
  for (let i = 0; i < 4; i++) {
    const th = (i / 4) * Math.PI * 2;
    s.tube(g, [V(Math.sin(th) * 0.315, 0.225, Math.cos(th) * 0.3), V(Math.sin(th) * 0.235, 0.35, Math.cos(th) * 0.222), V(0, 0.412, 0)], B.leatherDk,
      { w: 0.022, t: 0.012, seg: 8, rad: 4, c: V(0, 0.16, 0) });
  }
  s.add(g, ell(0.045, 0.04, 0.045, 10, 6), B.bone, { y: 0.418 });
  for (const q of [-1, 1]) {
    s.add(g, rbox(0.05, 0.22, 0.15, 0.024, { def: (v) => { if (v.y < 0) v.z *= 1 + v.y * 2.4; } }), B.leather, { x: q * 0.31, y: 0.05, z: -0.04, rz: q * 0.07 });
    s.tube(g, [V(q * 0.312, -0.055, -0.04), V(q * 0.3, -0.16, 0.0), V(q * 0.255, -0.24, 0.06)], B.strap, { w: 0.012, t: 0.008, seg: 6, rad: 4, c: V(0, -0.1, 0), detail: true });
  }
  return r;
}

let baked: BrazBaked | null = null;

export function buildMiecznikBrazOpus5(ownerColor_: number): THREE.Group {
  baked ??= bakeBraz(sculptMiecznik);
  const g = buildBrazToken(baked, ownerColor_);
  g.name = 'braz-miecznik';
  return g;
}

/** Zwolnienie wspólnych geometrii modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeBrazMiecznikOpus5Geometries(): void {
  if (baked) disposeBraz(baked);
  baked = null;
}

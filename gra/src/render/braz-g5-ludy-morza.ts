/**
 * braz-g5-ludy-morza.ts — LUDY MORZA epoki BRĄZU w stylu avatara Roblox (R-WEB-GRAFIKA-BRAZ-20261230-G5):
 * „Wojownik Sherden”, „Wojownik tyrreński”, „Wojownik szekelesz”. Zastępują `buildSherden`, `buildTyrrhenian`
 * i `buildShekelesh` z `jednostki-p4-melee.ts` (wpięcie bez zmian nazw w `units.ts` → buildNamedUnit).
 *
 * Grupa spójna (morskie barwy tunik, skórzane pancerze), a każdy rozpoznawalny osobno:
 *  - Sherden: hełm z dwoma rogami i dyskiem (reliefy z Medinet Habu), pancerz w poziome pasy, kilt z klinem
 *    i chwostem, długi trójkątny miecz wzniesiony do cięcia, okrągła tarcza z guzami;
 *  - Tyrreńczyk: wysoki szpiczasty hełm z grzebieniem, napierśnik-medalion, topór oburęczny, tarcza na plecach,
 *    pełna broda;
 *  - Szekelesz: czapka z szeroką opaską i frędzlami na karku, napierśnik w odwrócone V, włócznia przy biodrze,
 *    tarcza z umbem, same wąsy.
 * KOLOR GRACZA: Sherden — lico tarczy, chwost, lamówka kiltu i szarfa w pasie; Tyrreńczyk — grzebień, tarcza na plecach, szarfa,
 * chwost topora; Szekelesz — opaska czapki, lico tarczy, lamówka, szarfa.
 */
import * as THREE from 'three';
import { V, TEAM, TEAM_DK, rbox, ell, cyl, cone, prism, shell, superR } from './kamien-roblox-g1';
import {
  C, SHOULDER_L, SHOULDER_R, arm, elbow, leg, head, napeHair, fist, torso, vest, kilt, hem, belt, sash,
  shieldFrame, roundShield, ring, leaf, arcPts, rig, metalAt, bakeRig, buildG5Token, disposeRig,
  type G5Baked, type Rig, type Skin, type TorsoSize,
} from './braz-g5-avatar';

const SKIN: Skin = { base: 0xd59058, dk: 0xb27240 };
const TEAL = 0x2f8272, TEAL_DK = 0x1f5a50;
const SEABLUE = 0x356a8c, SEABLUE_DK = 0x234a66;
const SEAGREEN = 0x4a9060, SEAGREEN_DK = 0x2f6440;

/** Biodra: spodenki i fałdowany kilt z lamówką. Zwraca grupę bioder. */
function seaHips(r: Rig, col: number, dk: number, trim: boolean): THREE.Group {
  const s = r.s;
  const hips = s.grp(s.root, 0, 0, 0, -0.03);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), dk, { y: 0.755 });
  kilt(s, hips, 0.47, 0.82, col);
  if (trim) hem(s, hips, 0.485, TEAM);
  belt(s, hips);
  return hips;
}

/** Nogi w wykroku (wspólne). */
function seaLegs(r: Rig, greaves: boolean): void {
  const legs = [
    leg(r.s, { sx: 1, knee: [0.012, 0.11], ankle: [0.02, 0.15], yaw: 0.14 }, SKIN),
    leg(r.s, { sx: -1, knee: [-0.015, -0.04], ankle: [-0.035, -0.12], yaw: -0.3 }, SKIN),
  ];
  for (const l of legs) {
    if (!greaves) { ring(r.s, l.shin, l.len - 0.23, 0.12, 0.124, 0.045, C.leather); continue; }
    const mg = metalAt(r, l.shin);
    r.m.add(mg, shell(() => [0.124, 0.128], 0.03, l.len - 0.17, { t: 0.018, N: 24, R: 1, n: 3.4 }), C.bronze);
  }
}

// ── Sherden ────────────────────────────────────────────────────────────────

function sherdenHelmet(r: Rig, g: THREE.Group): void {
  const s = r.s;
  const mg = metalAt(r, g);
  const m = r.m;
  m.add(mg, ell(0.325, 0.27, 0.308, 24, 10, Math.PI / 2), C.bronze, { y: 0.14 });
  m.add(mg, shell((v) => [0.345 - 0.012 * v, 0.328 - 0.012 * v], 0.112, 0.175, { t: 0.045, N: 40, n: 3 }), C.bronzeDk);
  for (let i = 0; i < 12; i++) {
    const th = (i / 12) * Math.PI * 2 + 0.26, rd = superR(0.347, 0.33, 3, th);
    m.add(mg, ell(0.02, 0.02, 0.014, 6, 4), C.bronzeLt, { x: Math.sin(th) * rd, y: 0.142, z: Math.cos(th) * rd, ry: th, detail: true });
  }
  // nakarczek i policzki
  m.add(mg, shell((v) => [0.36 - 0.03 * v, 0.345 - 0.03 * v], (th) => (Math.cos(th) < -0.35 ? -0.09 : 0.1), 0.13,
    { t: 0.03, N: 40, R: 2, n: 3 }), C.bronzeDk);
  for (const q of [-1, 1]) {
    m.add(mg, rbox(0.045, 0.22, 0.14, 0.02, { mm: [1, 2, 1], def: (v) => { if (v.y < 0) v.z *= 1 + v.y * 3; } }), C.bronze, { x: q * 0.3, y: 0.02, z: -0.02 });
    // rogi: łuk na zewnątrz i w górę, czubki zawinięte do środka (półksiężyc)
    s.tube(g, [V(q * 0.25, 0.29, 0.02), V(q * 0.45, 0.37, 0.03), V(q * 0.53, 0.54, 0.035), V(q * 0.45, 0.71, 0.04), V(q * 0.31, 0.79, 0.04)],
      C.bone, { w: 0.072, t: 0.07, seg: 16, rad: 8, nrm: V(0, 0, 1), taper: (u) => 1 - 0.9 * u });
    m.add(mg, cyl(0.082, 0.092, 0.07, 10), C.bronzeLt, { x: q * 0.285, y: 0.307, z: 0.022, rz: -q * 1.15 });
  }
  // trzpień z dyskiem słonecznym
  m.add(mg, cyl(0.045, 0.075, 0.07, 10), C.bronzeDk, { y: 0.43 });
  m.add(mg, cyl(0.026, 0.03, 0.2, 8), C.bronze, { y: 0.53 });
  m.add(mg, cyl(0.135, 0.135, 0.04, 24), C.bronze, { y: 0.71, rx: Math.PI / 2 });
  m.add(mg, cyl(0.095, 0.095, 0.052, 20), C.bronzeLt, { y: 0.71, rx: Math.PI / 2 });
  m.add(mg, ell(0.035, 0.035, 0.022, 10, 5), C.bronzeDk, { y: 0.71, z: 0.028 });
  m.add(mg, ell(0.035, 0.035, 0.022, 10, 5), C.bronzeDk, { y: 0.71, z: -0.028 });
}

/** Długi miecz trójkątny w układzie pięści (+y = klinga). */
function longSword(r: Rig, sp: THREE.Group): void {
  const s = r.s, m = r.m;
  s.add(sp, rbox(0.064, 0.25, 0.06, 0.025), C.leatherDk, { y: 0.0 });
  for (const y of [-0.06, 0.02]) s.add(sp, cyl(0.04, 0.04, 0.028, 8, true), C.bone, { y });
  const mg = metalAt(r, sp);
  m.add(mg, ell(0.058, 0.045, 0.048, 10, 6), C.bronzeLt, { y: -0.155 });
  m.add(mg, rbox(0.21, 0.055, 0.085, 0.022), C.bronzeDk, { y: 0.135 });
  m.add(mg, prism([[-0.09, 0], [0.09, 0], [0.06, 0.34], [0.036, 0.68], [0, 0.82], [-0.036, 0.68], [-0.06, 0.34]], 0.028), C.bronzeLt,
    { y: 0.155, z: -0.014 });
  for (const q of [-1, 1]) {
    m.tube(mg, [V(0, 0.17, q * 0.018), V(0, 0.55, q * 0.018), V(0, 0.92, q * 0.006)], 0xffe6ac,
      { w: 0.018, t: 0.012, seg: 8, rad: 4, nrm: V(0, 0, q), taper: (u) => 1 - 0.75 * u });
  }
}

/** Skórzany pancerz w poziome pasy z naramiennikami. */
function bandedCorslet(r: Rig, up: THREE.Group, t: TorsoSize): void {
  const s = r.s;
  for (let i = 0; i < 4; i++) {
    const y = 0.86 + i * 0.094;
    s.add(up, shell((v) => [t.A(y) + 0.036 + 0.01 * (1 - v), t.Bz(y) + 0.042 + 0.01 * (1 - v)], y, y + 0.09,
      { t: 0.028, N: 36, R: 2, n: 4.6 }), i % 2 ? C.leather : C.leatherLt, { grain: 0.06 });
    const mu = metalAt(r, up);
    for (const x of [-0.17, 0.17]) r.m.add(mu, ell(0.018, 0.018, 0.012, 6, 4), C.bronzeLt, { x, y: y + 0.045, z: t.Bz(y) + 0.062, detail: true });
  }
  for (const q of [-1, 1]) {
    s.tube(up, [V(q * 0.15, 1.19, t.Bz(1.19) + 0.05), V(q * 0.2, 1.31, 0.15), V(q * 0.21, 1.355, 0), V(q * 0.19, 1.29, -0.17), V(q * 0.15, 1.19, -t.Bz(1.19) - 0.05)],
      C.leatherDk, { w: 0.07, t: 0.018, seg: 14, rad: 6, c: V(0, 1.1, 0) });
  }
}

function sculptSherden(): Rig {
  const r = rig(307);
  const s = r.s;
  seaLegs(r, false);
  const hips = seaHips(r, TEAL, TEAL_DK, true);
  // trójkątny klin kiltu z chwostem (jak na egipskich reliefach)
  s.add(hips, prism([[-0.17, 0.0], [0.17, 0.0], [0.0, -0.42]], 0.035), TEAL_DK, { y: 0.79, z: 0.25, rx: -0.1 });
  for (const q of [-1, 1]) s.tube(hips, [V(q * 0.17, 0.79, 0.285), V(0, 0.38, 0.328)], C.linen, { w: 0.022, t: 0.01, seg: 4, rad: 4, nrm: V(0, 0, 1) });
  s.add(hips, ell(0.055, 0.045, 0.045, 10, 6), TEAM_DK, { y: 0.37, z: 0.335 });
  for (let i = -2; i <= 2; i++) {
    s.tube(hips, [V(i * 0.014, 0.37, 0.338), V(i * 0.028, 0.29, 0.345), V(i * 0.038, 0.21, 0.335)], i % 2 ? TEAM_DK : TEAM,
      { w: 0.018, t: 0.012, seg: 4, rad: 4, nrm: V(0, 0, 1), taper: (u) => 0.9 - 0.3 * u });
  }
  // szarfa w kolorze gracza dookoła pasa (czytelna także od tyłu), węzeł przy prawym boku
  sash(s, hips, -0.2, 0.26);

  const up = s.grp(s.root, 0, 0, 0, 0.04);
  const t = torso(s, up, SKIN);
  vest(s, up, t, 0.82, 1.3, 0.02, TEAL, 0.04);
  bandedCorslet(r, up, t);

  // PRAWA ręka: miecz wzniesiony nad głowę
  const S = SHOULDER_R(), H = V(-0.71, 1.42, 0.14);
  const E = elbow(S, H, V(-0.6, -1, 0.1));
  arm(s, S, E, H, V(0.2, 0.2, 0.9), SKIN, { sleeve: TEAL, trim: C.linen, bracer: C.leatherDk });
  const sd = V(-0.32, 0.93, -0.16).normalize();
  const sp = s.frame(s.root, H, H.clone().add(sd), V(0, 0, 1));
  fist(s, sp, 1, SKIN);
  longSword(r, sp);

  // LEWA ręka: okrągła tarcza z guzami
  const SL = SHOULDER_L(), HL = V(0.54, 0.95, 0.3);
  const EL = elbow(SL, HL, V(1, -0.5, -0.5));
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), SKIN, { sleeve: TEAL, trim: C.linen, bracer: C.leatherDk });
  const nS = V(0.42, 0.12, 0.9).normalize();
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.9, 0.05, 0.42)), nS);
  fist(s, fl, -1, SKIN);
  const sh = shieldFrame(s, HL.clone().addScaledVector(nS, 0.17).add(V(0.04, -0.03, 0)), nS);
  roundShield(r, sh, 0.37, TEAM, 7);

  const g = head(s, { yaw: 0.05, mouth: 'firm', beard: 'goatee', angry: true }, SKIN);
  napeHair(s, g, C.hair, C.hairLt, 0.24);
  sherdenHelmet(r, g);
  return r;
}

// ── Wojownik tyrreński ─────────────────────────────────────────────────────

/** Promień szpiczastego hełmu na wysokości y (układ głowy). */
const CONE_Y0 = 0.13, CONE_Y1 = 0.66;
const coneK = (y: number): number => {
  const v = Math.min(1, Math.max(0, (y - CONE_Y0) / (CONE_Y1 - CONE_Y0)));
  return 0.06 + 0.94 * Math.pow(1 - v, 0.8);
};

function pointedHelmet(r: Rig, g: THREE.Group): void {
  const s = r.s;
  const mg = metalAt(r, g);
  const m = r.m;
  m.add(mg, shell((v) => { const k = coneK(CONE_Y0 + (CONE_Y1 - CONE_Y0) * v); return [0.33 * k, 0.315 * k]; }, CONE_Y0, CONE_Y1,
    { t: 0.018, N: 36, R: 8, n: 2.6 }), C.bronze);
  m.add(mg, shell(() => [0.35, 0.334], 0.102, 0.162, { t: 0.045, N: 40, n: 3 }), C.bronzeDk);
  m.add(mg, shell(() => { const k = coneK(0.265); return [0.332 * k + 0.006, 0.317 * k + 0.006]; }, 0.25, 0.28, { t: 0.02, N: 32, R: 1, n: 2.6 }), C.bronzeLt);
  m.add(mg, ell(0.055, 0.06, 0.055, 12, 8), C.bronzeLt, { y: 0.69 });
  for (const q of [-1, 1]) {
    m.add(mg, rbox(0.045, 0.2, 0.15, 0.02, { mm: [1, 2, 1], def: (v) => { if (v.y < 0) v.z *= 1 + v.y * 3; } }), C.bronzeDk, { x: q * 0.305, y: 0.015, z: -0.02 });
    m.add(mg, ell(0.03, 0.03, 0.016, 8, 5), C.bronzeLt, { x: q * 0.335, y: 0.06, z: -0.02, ry: Math.PI / 2 });
  }
  // grzebień przód–tył w kolorze gracza: kosmyki włosia na metalowej listwie
  const ridge = (u: number): THREE.Vector3 => {
    const a = -1 + 2 * u; // -1 = tył, +1 = przód
    const y = CONE_Y0 + 0.07 + (CONE_Y1 - CONE_Y0 - 0.06) * (1 - Math.abs(a));
    return V(0, y, a * 0.315 * coneK(y));
  };
  m.tube(mg, arcPts(12, ridge), C.bronzeLt, { w: 0.03, t: 0.022, seg: 20, rad: 5, nrm: V(1, 0, 0) });
  for (let i = 0; i <= 16; i++) {
    const u = i / 16, a = -1 + 2 * u, p = ridge(u);
    const out = V(0, 0.75, a * 0.75 - 0.35).normalize();
    s.tube(g, [p.clone(), p.clone().addScaledVector(out, 0.1), p.clone().addScaledVector(out, 0.19).add(V(0, -0.02, -0.04))],
      i % 2 ? TEAM : TEAM_DK, { w: 0.042, t: 0.026, seg: 4, rad: 5, nrm: V(1, 0, 0), taper: leaf });
  }
}

/** Oburęczny topór: stylisko od `A` (dolny koniec) przez dłonie do głowicy w `B`. */
function twoHandAxe(r: Rig, A: THREE.Vector3, B: THREE.Vector3): void {
  const s = r.s, m = r.m;
  const L = A.distanceTo(B);
  // +y ku głowicy, +x = ostrze (do góry/na zewnątrz)
  const g = s.frame(s.root, A, B, V(0.1, 0.05, 1));
  s.tube(g, [V(0, -0.02, 0), V(0, L + 0.14, 0)], C.woodLt, { w: 0.04, seg: 1, rad: 8, nrm: V(0, 0, 1) });
  for (const y of [0.04, 0.2, L - 0.3]) s.add(g, cyl(0.048, 0.048, 0.06, 8, true), C.leatherDk, { y });
  const mg = metalAt(r, g);
  m.add(mg, cyl(0.062, 0.062, 0.2, 10), C.bronzeDk, { y: L });
  m.add(mg, cyl(0.03, 0.055, 0.07, 8), C.bronzeLt, { y: L + 0.14 });
  // szerokie półksiężycowate ostrze
  m.add(mg, prism([[0.03, -0.07], [0.14, -0.09], [0.24, -0.2], [0.31, -0.1], [0.335, 0.0], [0.31, 0.1], [0.24, 0.2], [0.14, 0.09], [0.03, 0.07]], 0.04),
    C.bronze, { y: L, z: -0.02 });
  m.tube(mg, [V(0.24, L - 0.2, 0), V(0.315, L - 0.1, 0), V(0.34, L, 0), V(0.315, L + 0.1, 0), V(0.24, L + 0.2, 0)], C.bronzeLt,
    { w: 0.016, t: 0.026, seg: 16, rad: 4, nrm: V(0, 0, 1) });
  m.add(mg, rbox(0.13, 0.1, 0.085, 0.022), C.bronzeDk, { x: -0.095, y: L }); // obuch
  for (const q of [-1, 1]) {
    s.tube(g, [V(0, L - 0.12, q * 0.05), V(-0.06, L - 0.27, q * 0.08), V(-0.07, L - 0.45, q * 0.085)], q > 0 ? TEAM : TEAM_DK,
      { w: 0.042, t: 0.012, seg: 6, rad: 4, nrm: V(0, 0, 1), taper: leaf });
  }
  s.add(g, cyl(0.056, 0.056, 0.055, 10, true), TEAM, { y: L - 0.13 });
}

function sculptTyrrenski(): Rig {
  const r = rig(401);
  const s = r.s;
  seaLegs(r, true);
  const hips = seaHips(r, SEABLUE, SEABLUE_DK, true);
  sash(s, hips, 0.15, 0.3);
  const mh = metalAt(r, hips);
  for (const x of [-0.2, -0.07, 0.07]) r.m.add(mh, ell(0.028, 0.028, 0.016, 8, 5), C.bronzeLt, { x, y: 0.815, z: 0.245 });

  const up = s.grp(s.root, 0, 0, 0, 0.02);
  const t = torso(s, up, SKIN);
  vest(s, up, t, 0.82, 1.3, 0.022, SEABLUE, 0.04);
  s.add(up, shell(() => [t.A(1.28) + 0.03, t.Bz(1.28) + 0.036], 1.262, 1.3, { t: 0.02, N: 32, R: 1, n: 5 }), C.linen);
  // skrzyżowane pasy i napierśnik-medalion
  for (const q of [-1, 1]) {
    s.tube(up, [V(-q * 0.2, 1.3, 0.15), V(0, 1.09, t.Bz(1.09) + 0.05), V(q * 0.24, 0.9, t.Bz(0.9) + 0.03)], C.leather,
      { w: 0.038, t: 0.012, seg: 10, rad: 4, nrm: V(0, 0, 1) });
  }
  const mu = metalAt(r, up);
  const pz = t.Bz(1.1) + 0.07;
  r.m.add(mu, cyl(0.17, 0.175, 0.035, 24), C.bronze, { y: 1.1, z: pz, rx: Math.PI / 2 });
  r.m.add(mu, cyl(0.125, 0.13, 0.05, 24), C.bronzeDk, { y: 1.1, z: pz, rx: Math.PI / 2 });
  r.m.add(mu, ell(0.085, 0.085, 0.05, 16, 6, Math.PI / 2), C.bronzeLt, { y: 1.1, z: pz + 0.02, rx: Math.PI / 2 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    r.m.add(mu, ell(0.016, 0.016, 0.012, 6, 4), C.bronzeLt, { x: Math.cos(a) * 0.148, y: 1.1 + Math.sin(a) * 0.148, z: pz + 0.022, detail: true });
  }

  // OBIE RĘCE na toporze: prawa wyżej (za barkiem), lewa niżej przed piersią
  const HR_ = V(-0.6, 1.36, 0.17), HL = V(-0.02, 1.0, 0.45);
  const dir = HR_.clone().sub(HL).normalize();
  const SR = SHOULDER_R(), SL = SHOULDER_L();
  const ER = elbow(SR, HR_, V(-0.5, -1, -0.2));
  const EL = elbow(SL, HL, V(0.8, -0.8, 0));
  arm(s, SR, ER, HR_, V(0.5, 0.2, 0.8), SKIN, { sleeve: SEABLUE, trim: C.linen, bracer: C.leatherDk, band: C.leather });
  arm(s, SL, EL, HL, V(0, 0.4, 0.9), SKIN, { sleeve: SEABLUE, trim: C.linen, bracer: C.leatherDk, band: C.leather });
  for (const [H, E, th] of [[HR_, ER, 1], [HL, EL, -1]] as [THREE.Vector3, THREE.Vector3, number][]) {
    const f = s.frame(s.root, H, H.clone().add(dir), H.clone().sub(E));
    fist(s, f, th, SKIN);
  }
  twoHandAxe(r, HL.clone().addScaledVector(dir, -0.26), HR_.clone().addScaledVector(dir, 0.46));

  // tarcza na plecach (lico do tyłu) z rzemieniem
  const sh = shieldFrame(s, V(0.04, 1.02, -0.3), V(0.1, 0.05, -1));
  roundShield(r, sh, 0.33, TEAM, 8);

  const g = head(s, { yaw: 0.06, mouth: 'firm', beard: 'full', angry: true }, SKIN);
  napeHair(s, g, C.hair, C.hairLt, 0.3);
  pointedHelmet(r, g);
  return r;
}

// ── Wojownik szekelesz ─────────────────────────────────────────────────────

function fringeCap(r: Rig, g: THREE.Group): void {
  const s = r.s;
  // miękka skórzana czapka z szwami
  s.add(g, ell(0.318, 0.27, 0.302, 24, 10, Math.PI / 2), C.leather, { y: 0.16, grain: 0.1 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    s.tube(g, arcPts(8, (u) => { const b = (u - 0.5) * Math.PI * 0.95; return V(Math.cos(a) * Math.sin(b) * 0.322, 0.16 + Math.cos(b) * 0.272, Math.sin(a) * Math.sin(b) * 0.306); }),
      C.leatherDk, { w: 0.013, t: 0.01, seg: 14, rad: 4, c: V(0, 0.1, 0), detail: i % 2 === 1 });
  }
  // szeroka opaska gracza z medalionami
  s.add(g, shell((v) => [0.336, 0.32, 0.008 * Math.sin(v * Math.PI)], 0.13, 0.24, { t: 0.04, N: 40, n: 3 }), TEAM);
  for (const y of [0.133, 0.237]) s.add(g, shell(() => [0.345, 0.329], y - 0.01, y + 0.01, { t: 0.02, N: 32, R: 1, n: 3 }), C.linen);
  const mg = metalAt(r, g);
  for (const th of [0, -0.72, 0.72]) {
    const rd = superR(0.35, 0.334, 3, th);
    r.m.add(mg, ell(0.04, 0.04, 0.02, 10, 6), C.bronzeLt, { x: Math.sin(th) * rd, y: 0.185, z: Math.cos(th) * rd, ry: th });
  }
  // frędzle: od skroni po kark (twarz odsłonięta)
  const n = 25;
  for (let i = 0; i < n; i++) {
    const a = 1.28 + (i / (n - 1)) * (Math.PI * 2 - 2.56);
    const rd = superR(0.335, 0.318, 3, a);
    const back = Math.max(0, -Math.cos(a));
    const L = 0.3 + 0.14 * back + (i % 2) * 0.05;
    const q = (rr: number, y: number): THREE.Vector3 => V(Math.sin(a) * rr, y, Math.cos(a) * rr);
    s.tube(g, [q(rd - 0.005, 0.145), q(rd + 0.04, 0.05), q(rd + 0.052, 0.145 - L)], [C.leatherDk, C.linenDk, C.leatherLt][i % 3]!,
      { w: 0.03, t: 0.016, seg: 5, rad: 4, nrm: V(Math.sin(a), 0, Math.cos(a)), taper: (u) => 1 - 0.35 * u });
    s.add(g, ell(0.022, 0.026, 0.022, 6, 4), i % 3 === 1 ? C.leatherDk : C.linenDk, { x: Math.sin(a) * (rd + 0.052), y: 0.14 - L, z: Math.cos(a) * (rd + 0.052), detail: true });
  }
}

/** Żebrowany napierśnik: skórzana podkładka i pasy w kształcie odwróconego V. */
function ribbedCorslet(r: Rig, up: THREE.Group, t: TorsoSize): void {
  const s = r.s;
  s.add(up, shell((v) => { const y = 0.88 + 0.36 * v; return [t.A(y) + 0.032, t.Bz(y) + 0.038]; }, 0.88, 1.24, { t: 0.026, N: 40, R: 3, n: 4.6 }), C.leatherDk);
  for (const q of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const y = 0.9 + i * 0.09;
      s.tube(up, [V(-0.25, y - 0.015, q * (t.Bz(y) + 0.035)), V(-0.12, y + 0.025, q * (t.Bz(y) + 0.066)), V(0, y + 0.072, q * (t.Bz(y) + 0.07)), V(0.12, y + 0.025, q * (t.Bz(y) + 0.066)), V(0.25, y - 0.015, q * (t.Bz(y) + 0.035))],
        C.linen, { w: 0.022, t: 0.016, seg: 14, rad: 5, nrm: V(0, 0, q) });
    }
  }
  const mu = metalAt(r, up);
  for (const q of [-1, 1]) {
    r.m.add(mu, ell(0.17, 0.11, 0.175, 16, 6, Math.PI / 2), C.bronze, { x: q * 0.39, y: 1.25, rz: -q * 0.4 });
    r.m.add(mu, ell(0.182, 0.055, 0.187, 16, 4, Math.PI / 2), C.bronzeDk, { x: q * 0.41, y: 1.228, rz: -q * 0.48 });
    r.m.add(mu, ell(0.035, 0.028, 0.035, 8, 5), C.bronzeLt, { x: q * 0.437, y: 1.355, z: 0.02 });
    s.tube(up, [V(q * 0.13, 1.23, t.Bz(1.23) + 0.04), V(q * 0.2, 1.345, 0.08), V(q * 0.2, 1.345, -0.08), V(q * 0.13, 1.23, -t.Bz(1.23) - 0.04)], C.leatherDk,
      { w: 0.05, t: 0.016, seg: 10, rad: 5, c: V(0, 1.1, 0) });
  }
}

function sculptSzekelesz(): Rig {
  const r = rig(503);
  const s = r.s, m = r.m;
  seaLegs(r, false);
  const hips = seaHips(r, SEAGREEN, SEAGREEN_DK, true);
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2, rd = superR(0.352, 0.258, 4.5, a);
    s.tube(hips, [V(Math.sin(a) * rd, 0.49, Math.cos(a) * rd), V(Math.sin(a) * (rd + 0.014), 0.385 + (i % 2) * 0.02, Math.cos(a) * (rd + 0.014))],
      i % 2 ? C.linen : SEAGREEN_DK, { w: 0.024, t: 0.01, seg: 1, rad: 4, nrm: V(Math.sin(a), 0, Math.cos(a)), detail: i % 2 === 1 });
  }
  sash(s, hips, 0.14, 0.24);

  const up = s.grp(s.root, 0, 0, 0, 0.04);
  const t = torso(s, up, SKIN);
  vest(s, up, t, 0.82, 1.3, 0.02, SEAGREEN, 0.04);
  ribbedCorslet(r, up, t);

  // PRAWA ręka: włócznia poziomo przy biodrze
  const S = SHOULDER_R(), H = V(-0.6, 0.93, 0.14);
  const E = elbow(S, H, V(-0.7, 0, -1));
  arm(s, S, E, H, V(0.5, 0.6, 0.3), SKIN, { sleeve: SEAGREEN, trim: C.linen, bracer: C.leatherDk });
  const sd = V(0.02, 0.16, 1).normalize();
  const sp = s.frame(s.root, H, H.clone().add(sd), V(0, 1, 0));
  fist(s, sp, 1, SKIN);
  const y0 = -0.66, y1 = 1.04;
  s.tube(sp, [V(0, y0, 0), V(0, y1, 0)], C.woodLt, { w: 0.034, seg: 1, rad: 8, nrm: V(0, 0, 1) });
  for (const y of [-0.16, 0.16]) s.add(sp, cyl(0.042, 0.042, 0.05, 8, true), C.leatherDk, { y });
  s.add(sp, cyl(0.048, 0.048, 0.05, 10, true), TEAM, { y: y1 - 0.06 });
  const ms = metalAt(r, sp);
  m.add(ms, cyl(0.038, 0.05, 0.11, 10), C.bronzeDk, { y: y1 + 0.035 });
  m.add(ms, prism([[-0.03, 0], [0.03, 0], [0.09, 0.09], [0.075, 0.17], [0, 0.33], [-0.075, 0.17], [-0.09, 0.09]], 0.032), C.bronze,
    { y: y1 + 0.08, z: -0.016 });
  for (const q of [-1, 1]) {
    m.tube(ms, [V(0, y1 + 0.085, q * 0.017), V(0, y1 + 0.22, q * 0.019), V(0, y1 + 0.39, q * 0.006)], C.bronzeLt,
      { w: 0.017, t: 0.012, seg: 5, rad: 4, nrm: V(0, 0, q), taper: (u) => 1 - 0.75 * u });
  }
  m.add(ms, cyl(0.04, 0.04, 0.05, 8), C.bronzeDk, { y: y0 + 0.02 });
  m.add(ms, cone(0.038, 0.11, 8), C.bronze, { y: y0 - 0.055, rx: Math.PI });

  // LEWA ręka: tarcza
  const SL = SHOULDER_L(), HL = V(0.52, 0.99, 0.32);
  const EL = elbow(SL, HL, V(1, -0.5, -0.5));
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), SKIN, { sleeve: SEAGREEN, trim: C.linen, bracer: C.leatherDk });
  const nS = V(0.38, 0.12, 0.92).normalize();
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.92, 0.05, 0.38)), nS);
  fist(s, fl, -1, SKIN);
  const sh = shieldFrame(s, HL.clone().addScaledVector(nS, 0.17).add(V(0.02, -0.04, 0)), nS);
  s.add(sh, cyl(0.245, 0.245, 0.012, 28), C.linenLt, { z: 0.034, rx: Math.PI / 2 });
  s.add(sh, cyl(0.19, 0.19, 0.018, 28), C.woodDk, { z: 0.04, rx: Math.PI / 2 });
  roundShield(r, sh, 0.35, TEAM);

  const g = head(s, { yaw: 0.05, mouth: 'calm', beard: 'moustache' }, SKIN);
  napeHair(s, g, C.hair, C.hairLt, 0.2);
  fringeCap(r, g);
  return r;
}

// ── eksport ────────────────────────────────────────────────────────────────

const cache: { sherden: G5Baked | null; tyrrenski: G5Baked | null; szekelesz: G5Baked | null } = {
  sherden: null, tyrrenski: null, szekelesz: null,
};

export function buildSherdenBrazG5(ownerColor_: number): THREE.Group {
  cache.sherden ??= bakeRig(sculptSherden);
  return buildG5Token(cache.sherden, ownerColor_, 'braz-sherden');
}

export function buildTyrrenskiBrazG5(ownerColor_: number): THREE.Group {
  cache.tyrrenski ??= bakeRig(sculptTyrrenski);
  return buildG5Token(cache.tyrrenski, ownerColor_, 'braz-tyrrenski');
}

export function buildSzekeleszBrazG5(ownerColor_: number): THREE.Group {
  cache.szekelesz ??= bakeRig(sculptSzekelesz);
  return buildG5Token(cache.szekelesz, ownerColor_, 'braz-szekelesz');
}

/** Zwolnienie wspólnych geometrii modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeLudyMorzaBrazG5Geometries(): void {
  for (const k of Object.keys(cache) as (keyof typeof cache)[]) {
    const b = cache[k];
    if (b) disposeRig(b);
    cache[k] = null;
  }
}

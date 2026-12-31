/**
 * braz-konnica-opus5.ts — KONNICA (Horseman), epoka BRĄZU
 * units.json: „Konnica" / EN „Horseman", Kultura=null, Tech=Jeździectwo,
 * Typ=Mount, Rola (linia)=Flanka → dostępna dla wszystkich cywilizacji.
 * R-WEB-GRAFIKA-BRAZ-20261230-G2: przebudowa w stylu avatara Roblox
 * (wzorzec: woźnica i woły z F1041) — bryły z kamien-ksztalty-g3.ts (tylko
 * import, plik wspólny bez zmian).
 * ---------------------------------------------------------------------------
 * Drop-in:
 *   buildKonnicaBrazOpus5(ownerColor) : THREE.Group
 *   disposeBrazKonnicaOpus5Geometries() : void
 *
 * Konwencje: PRZODEM do +Z, lewa ręka jeźdźca = +X (wodze), prawa = −X
 * (włócznia), kopyta na y = 0, korzeń w skali 1, kolor w wierzchołkach
 * (żeton = 4 meshe scalone w builderze), geometrie w cache modułu.
 *
 * USTAWIENIE 3/4 (KN_YAW): cała bryła siedzi na wewnętrznej grupie obróconej
 * o 1,02 rad wokół Y (jak w poprzedniej wersji) — koń bokiem-skosem czyta
 * się jako koń, „na wprost" pod kątem 52° jako plama.
 * WYJĄTEK — WIDOK BITWY: tam koń ma iść na wroga. `finish` scala bryłę
 * i grupa obrotu znika, więc kąt jest zapisany w `userData['yaw34']` żetonu,
 * a units.ts `buildUnitModel(..., 'bitwa')` cofa go na dzieciach żetonu.
 *
 * KOLOR GRACZA: (1) czaprak z płachtami na bokach konia, (2) opaska na
 * czapce jeźdźca.
 *
 * ===========================================================================
 * ZGODNOŚĆ HISTORYCZNA — DECYZJE (epoka brązu, ok. 3300–1200 p.n.e.)
 * ===========================================================================
 * K1. BRAK STRZEMION — nogi zwisają swobodnie, stopy poniżej linii brzucha.
 * K2. BRAK SIODŁA ZE SZTYWNYM DRZEWEM — miękki czaprak z popręgiem,
 *     napierśnikiem i pośliśnikiem.
 * K3. UZDA Z BRĄZOWYM WĘDZIDŁEM, wodze w lewej dłoni.
 * K4. Krótka WŁÓCZNIA z brązowym grotem liściastym w tulejce, brązowy
 *     sztylet w skórzanej pochwie.
 * K5. Jeździec na grzbiecie tuż za kłębem (nie „dosiad ośli").
 * K6. KOŃ MAŁY I KRĘPY, krótkonogi, duży łeb.
 * K7. MAŚĆ BUŁANA z ciemnymi punktami i pręgą grzbietową, grzywa stojąca
 *     „w szczotkę".
 * K8. Wełniana tunika do połowy uda, pas skórzany, gołe łydki, sandały,
 *     miękka filcowo-skórzana czapka (pełna kopuła).
 * K9. Żadnych strzemion, ostróg, podków, zbroi, żelaza, pióropusza.
 */

import * as THREE from 'three';
import {
  G3Model, ShapeCache, OWNER, OWNER_DK, arm, ell, elbowIK, face, fist, loft, onTorso, plate, rbox,
  sweep, torso, torus, tube3, tuft, type P3, type Torso,
} from './kamien-ksztalty-g3';

const CACHE = new ShapeCache();

// ── paleta ─────────────────────────────────────────────────────────────────
const KN_COAT       = 0xbb9258;   // sierść bułana (dun)
const KN_COAT_LT    = 0xd9bb8a;   // brzuch
const KN_COAT_DK    = 0x6d4c26;   // „punkty", pęciny, pręga grzbietowa
const KN_MANE       = 0x3a2917;
const KN_HOOF       = 0x2f2418;
const KN_MUZZLE     = 0x8a6a48;
const KN_SKIN       = 0xd59a68;
const KN_SKIN_DK    = 0xab734a;
const KN_WOOL       = 0xcdad74;
const KN_WOOL_DK    = 0x9b7c48;
const KN_LEATHER    = 0x7a5430;
const KN_LEATHER_DK = 0x4a331b;
const KN_FELT       = 0xb08a58;
const KN_WOOD       = 0x8a6438;
const KN_BRONZE     = 0xd0953f;
const KN_BRONZE_DK  = 0x99682a;
const KN_HAIR       = 0x2a1c10;
const KN_SINEW      = 0xe0cfa4;

/** Obrót całej bryły (ustawienie 3/4). */
const KN_YAW = 1.02;
/** Skala jeźdźca (jak woźnica z F1041). */
const RIDER_S = 0.86;
/** Położenie układu jeźdźca: biodro (y=0,86 w układzie figury) na grzbiecie 1,17. */
const RIDER_Y = 1.17 - 0.86 * RIDER_S;
const RIDER_Z = -0.02;

const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** Noga konia: udo/podudzie w maści, dolna część i kopyto ciemne. */
function horseLeg(m: G3Model, o: THREE.Object3D, H: P3, K: P3, F: P3, kneeFwd: number): void {
  const h = v(...H), k = v(...K), f = v(...F);
  m.add(o, tube3(h, h.clone().lerp(k, 0.5).add(v(0, 0, kneeFwd)), k, [0.14, 0.112, 0.09, 0.074, 0.068], 10), KN_COAT);
  m.add(o, ell(0.072, 0.07, 0.076, 9, 6), KN_COAT, k.x, k.y, k.z);
  m.add(o, sweep([[k.x, k.y, k.z], [(k.x + f.x) / 2, (k.y + f.y) / 2, (k.z + f.z) / 2], [f.x, f.y + 0.03, f.z]], { w: 0.062, seg: 8, rad: 8, taper: [1, 0.82, 0.92] }), KN_COAT_DK);
  // pęcina i kopyto
  m.add(o, ell(0.064, 0.045, 0.068, 9, 5), KN_MANE, f.x, f.y + 0.03, f.z);
  const hoofTilt = f.y > 0.15 ? 0.55 : 0;
  m.add(o, rbox(0.14, 0.1, 0.16, 0.04, 3), KN_HOOF, f.x, f.y - 0.035, f.z + 0.014, hoofTilt);
}

/**
 * Szczecina grzywy jako JEDEN wielokąt w płaszczyźnie (z, y) wzdłuż łuku pasa
 * grzywy. Wysokości liczone w lokalnych półgrubościach pasa (z jego taperem):
 * nasada 0,2 i doliny 0,75 leżą wewnątrz pasa, więc pod zębami nie ma
 * prześwitu i żaden ząb nie wisi w powietrzu. Obrót ry = −π/2: X kształtu → +Z.
 */
function maneComb(crest: readonly P3[], t: number, taper: readonly number[]): ReturnType<typeof plate> {
  const curve = new THREE.CatmullRomCurve3(crest.map((p) => v(...p)), false, 'centripetal');
  const at = (u: number, off: number, lean = 0): [number, number] => {
    const p = curve.getPoint(u), tg = curve.getTangent(u);
    const n = v(0, 0.8, -0.6);
    n.addScaledVector(tg, -n.dot(tg)).normalize();
    const x = u * (taper.length - 1), i = Math.min(taper.length - 2, Math.floor(x));
    const half = t * (taper[i]! + (taper[i + 1]! - taper[i]!) * (x - i));
    p.addScaledVector(n, half * off).addScaledVector(tg, -lean);
    return [+p.z.toFixed(4), +p.y.toFixed(4)];
  };
  const TEETH = 13, U0 = 0.02, U1 = 0.98, du = (U1 - U0) / TEETH;
  const pts: [number, number][] = [];
  for (let k = 0; k <= 8; k++) pts.push(at(U0 + (U1 - U0) * (k / 8), 0.2));
  for (let i = TEETH; i >= 1; i--) {
    pts.push(at(U0 + i * du, 0.75));
    pts.push(at(U0 + (i - 0.5) * du, i % 2 ? 1.75 : 1.6, 0.012));
  }
  pts.push(at(U0, 0.75));
  return plate(pts, 0.02, 0.006);
}

/** Koń: beczkowaty tułów, gruba szyja, duży łeb, pełna uzda. Zwraca kółka wędzidła. */
function horse(m: G3Model, o: THREE.Object3D): { bits: THREE.Vector3[] } {
  // tułów
  m.add(o, rbox(0.53, 0.5, 0.98, 0.23, 6), KN_COAT, 0, 0.86, -0.02);
  m.add(o, ell(0.245, 0.27, 0.21, 16, 11), KN_COAT, 0, 0.87, 0.4);
  m.add(o, ell(0.28, 0.27, 0.26, 16, 11), KN_COAT, 0, 0.9, -0.4);
  m.add(o, ell(0.21, 0.13, 0.4, 14, 8), KN_COAT_LT, 0, 0.67, 0);
  m.add(o, ell(0.15, 0.11, 0.17, 12, 8), KN_COAT, 0, 1.08, 0.3);
  // nogi: przednia lewa uniesiona w kroku
  horseLeg(m, o, [0.165, 0.78, 0.38], [0.175, 0.56, 0.62], [0.175, 0.31, 0.5], 0.04);
  horseLeg(m, o, [-0.165, 0.78, 0.38], [-0.175, 0.42, 0.4], [-0.18, 0.085, 0.39], 0.02);
  horseLeg(m, o, [0.17, 0.84, -0.42], [0.185, 0.44, -0.56], [0.185, 0.085, -0.47], 0.1);
  horseLeg(m, o, [-0.17, 0.84, -0.42], [-0.185, 0.44, -0.5], [-0.185, 0.085, -0.38], 0.1);
  // ogon
  m.add(o, sweep([[0, 1.04, -0.6], [0, 0.98, -0.75], [0, 0.7, -0.83], [0, 0.4, -0.8]], { w: 0.085, t: 0.08, seg: 14, rad: 9, taper: [0.5, 0.95, 1.1, 0.35] }), KN_MANE);
  for (const s of [-1, 1]) m.add(o, sweep([[s * 0.02, 0.98, -0.72], [s * 0.075, 0.7, -0.83], [s * 0.05, 0.36, -0.84]], { w: 0.034, seg: 8, rad: 6, taper: [0.8, 1, 0.25] }), KN_COAT_DK);
  // pręga grzbietowa
  m.add(o, sweep([[0, 1.14, 0.32], [0, 1.115, -0.02], [0, 1.172, -0.36], [0, 1.135, -0.56], [0, 1.05, -0.65]], { w: 0.038, t: 0.012, seg: 18, rad: 6, nrm: [0, 1, 0], taper: [0.8, 0.8, 1, 0.9, 0.7] }), KN_COAT_DK);
  // szyja
  m.add(o, sweep([[0, 0.93, 0.42], [0, 1.18, 0.6], [0, 1.38, 0.72], [0, 1.5, 0.79]], { w: 0.15, t: 0.2, seg: 10, rad: 14, taper: [1.18, 0.95, 0.82, 0.78] }), KN_COAT);
  m.add(o, sweep([[0, 0.88, 0.55], [0, 1.08, 0.72], [0, 1.32, 0.83]], { w: 0.09, t: 0.08, seg: 8, rad: 8, taper: [0.6, 1, 0.6] }), KN_COAT_LT);
  // grzywa stojąca „w szczotkę": pas sierści + ciągły ząbkowany grzebień
  const crest: P3[] = [[0, 1.24, 0.34], [0, 1.45, 0.5], [0, 1.64, 0.64], [0, 1.73, 0.76]];
  const maneT = 0.07, maneTaper = [0.55, 1, 1, 0.75];
  m.add(o, sweep(crest, { w: 0.036, t: maneT, seg: 14, rad: 8, nrm: [0, 0.8, -0.6], taper: maneTaper }), KN_MANE);
  m.add(o, maneComb(crest, maneT, maneTaper), KN_MANE, 0, 0, 0, 0, -Math.PI / 2);

  // łeb (pochylony)
  const h = m.group(o, 0, 1.53, 0.85, 0, 0.5);
  m.add(h, rbox(0.27, 0.27, 0.34, 0.11, 5), KN_COAT, 0, 0, 0.02);
  m.add(h, rbox(0.19, 0.19, 0.3, 0.078, 4), KN_COAT, 0, -0.035, 0.22);
  m.add(h, rbox(0.21, 0.18, 0.14, 0.066, 4), KN_MUZZLE, 0, -0.045, 0.37);
  for (const s of [-1, 1] as const) {
    m.add(h, ell(0.028, 0.022, 0.014, 8, 5), KN_HOOF, s * 0.06, -0.015, 0.436);
    m.add(h, ell(0.018, 0.009, 0.01, 6, 4), KN_HOOF, s * 0.04, -0.1, 0.43);
    // oko (patrzy w bok i trochę w przód)
    const e = m.group(h, s * 0.133, 0.052, 0.09, s * 1.15);
    m.cluster(e, [
      [ell(0.05, 0.05, 0.016, 10, 6), 0x1b110a, 0, 0, -0.003],
      [ell(0.038, 0.04, 0.016, 8, 5), 0xfbf6ea, 0, 0, 0.002],
      [ell(0.027, 0.031, 0.012, 8, 4), 0x2a180c, -s * 0.004, -0.003, 0.014],
      [ell(0.009, 0.011, 0.006, 6, 4), 0xffffff, -s * 0.004 + 0.01, 0.011, 0.025],
    ]);
    m.add(e, sweep([[-0.05, 0.035, 0.008], [0, 0.064, 0.022], [0.05, 0.035, 0.008]], { w: 0.015, t: 0.014, seg: 6, rad: 5, nrm: [0, 0, 1] }), KN_COAT_DK);
    // uszy
    const ear = m.group(h, s * 0.095, 0.17, -0.05, 0, -0.45, s * -0.28);
    m.add(ear, ell(0.05, 0.11, 0.034, 9, 7), KN_COAT, 0, 0.04, 0);
    m.add(ear, ell(0.028, 0.072, 0.014, 8, 5), KN_MUZZLE, 0, 0.035, 0.028);
    m.add(ear, ell(0.022, 0.032, 0.022, 7, 5), KN_MANE, 0, 0.135, 0);
  }
  // grzywka między uszami
  for (let i = -1; i <= 1; i++) m.add(h, tuft(0.13, 0.04, 0.55), KN_MANE, i * 0.045, 0.16, 0.06, -1.0, 0, i * 0.35);

  // uzda: nachrapnik, pas policzkowy, nagłówek, czołowy + BRĄZOWE wędzidło
  m.add(h, loft([[-0.022, 0.108, 0.103], [0.022, 0.108, 0.103]], { n: 24, exp: 3.6, t: 0.018 }), KN_LEATHER_DK, 0, -0.04, 0.29, Math.PI / 2);
  for (const s of [-1, 1]) {
    m.add(h, sweep([[s * 0.11, -0.085, 0.29], [s * 0.142, -0.02, 0.14], [s * 0.14, 0.1, -0.03], [s * 0.09, 0.14, -0.06]], { w: 0.017, t: 0.012, seg: 12, rad: 5, nrm: [s, 0, 0] }), KN_LEATHER_DK);
    m.add(h, torus(0.036, 0.011, 6, 14), { metal: KN_BRONZE }, s * 0.115, -0.095, 0.31, 0, Math.PI / 2);
    m.add(h, ell(0.014, 0.018, 0.018, 7, 5), { metal: KN_BRONZE_DK }, s * 0.146, -0.02, 0.14);
  }
  m.add(h, sweep([[-0.138, 0.075, 0.075], [-0.08, 0.135, 0.12], [0, 0.145, 0.135], [0.08, 0.135, 0.12], [0.138, 0.075, 0.075]], { w: 0.018, t: 0.01, seg: 10, rad: 5, nrm: [0, 0.7, 0.7] }), KN_LEATHER_DK);
  m.add(h, sweep([[-0.1, 0.13, -0.05], [0, 0.152, -0.06], [0.1, 0.13, -0.05]], { w: 0.018, t: 0.012, seg: 8, rad: 5, nrm: [0, 1, 0] }), KN_LEATHER_DK);
  m.add(h, ell(0.026, 0.03, 0.012, 8, 6), { metal: KN_BRONZE }, 0, 0.142, 0.145, -0.6);

  // pozycje kółek wędzidła w układzie konia (dla wodzy)
  h.updateMatrix();
  return { bits: [1, -1].map((s) => v(s * 0.118, -0.095, 0.31).applyMatrix4(h.matrix)) };
}

/** Czaprak w kolorze gracza, popręg, napierśnik, pośliśnik (bez strzemion). */
function tack(m: G3Model, o: THREE.Object3D): void {
  const cloth: P3[] = [[-0.3, 0.77, -0.04], [-0.29, 0.98, -0.04], [-0.2, 1.11, -0.04], [0, 1.148, -0.04], [0.2, 1.11, -0.04], [0.29, 0.98, -0.04], [0.3, 0.77, -0.04]];
  m.add(o, sweep(cloth, { w: 0.25, t: 0.017, seg: 22, rad: 10, c: [0, 0.86, -0.04] }), OWNER);
  for (const z of [-0.255, 0.175]) {
    m.add(o, sweep(cloth.map((p) => [p[0] * 1.015, 0.86 + (p[1] - 0.86) * 1.03, z] as P3), { w: 0.026, t: 0.022, seg: 18, rad: 5, c: [0, 0.86, z] }), OWNER_DK);
  }
  for (const s of [-1, 1]) {
    m.add(o, rbox(0.03, 0.036, 0.46, 0.012, 3), OWNER_DK, s * 0.305, 0.775, -0.04);
    for (let i = 0; i < 9; i++) m.add(o, rbox(0.016, 0.07, 0.02, 0.006), KN_SINEW, s * 0.306, 0.725, -0.25 + i * 0.053);
    m.add(o, plate([[-0.06, 0], [0, 0.07], [0.06, 0], [0, -0.07]], 0.012, 0.003), KN_SINEW, s * 0.31, 0.89, -0.04, 0, Math.PI / 2);
    m.add(o, ell(0.012, 0.028, 0.028, 9, 6), { metal: KN_BRONZE }, s * 0.318, 0.89, -0.04);
  }
  // popręg pod brzuchem
  m.add(o, loft([[-0.035, 0.277, 0.262], [0.035, 0.277, 0.262]], { n: 28, exp: 3.4, t: 0.02 }), KN_LEATHER, 0, 0.855, 0.09, Math.PI / 2);
  // napierśnik
  m.add(o, sweep([[-0.27, 1.0, 0.14], [-0.27, 0.9, 0.38], [-0.17, 0.86, 0.57], [0, 0.85, 0.625], [0.17, 0.86, 0.57], [0.27, 0.9, 0.38], [0.27, 1.0, 0.14]], { w: 0.038, t: 0.016, seg: 18, rad: 6, c: [0, 0.9, 0.2] }), KN_LEATHER);
  m.add(o, ell(0.04, 0.04, 0.018, 10, 6), { metal: KN_BRONZE }, 0, 0.855, 0.645);
  for (const s of [-1, 1]) m.add(o, tuft(0.1, 0.03, 0.55), KN_SINEW, s * 0.07, 0.83, 0.63);
  // pośliśnik (do nasady ogona)
  m.add(o, sweep([[0, 1.14, -0.24], [0, 1.195, -0.42], [0, 1.16, -0.56], [0, 1.07, -0.665]], { w: 0.022, t: 0.016, seg: 12, rad: 6, nrm: [0, 1, 0] }), KN_LEATHER);
  for (const s of [-1, 1]) m.add(o, sweep([[0, 1.195, -0.42], [s * 0.16, 1.14, -0.45], [s * 0.285, 0.95, -0.45]], { w: 0.022, t: 0.012, seg: 10, rad: 5, c: [0, 0.9, -0.45] }), KN_LEATHER);
}

/** Sandał: stopa w układzie (kostka w zerze), palce do +Z. */
function sandal(m: G3Model, parent: THREE.Object3D, at: P3, yaw: number): void {
  const f = m.group(parent, at[0], at[1], at[2], yaw, 0.12);
  m.add(f, rbox(0.19, 0.11, 0.27, 0.052, 3), KN_SKIN, 0, -0.04, 0.05);
  for (let i = 0; i < 4; i++) m.add(f, rbox(0.044, 0.05, 0.07, 0.02, 2), KN_SKIN, -0.063 + i * 0.042, -0.065, 0.19 - i * 0.006);
  m.add(f, rbox(0.21, 0.042, 0.32, 0.02, 3), KN_LEATHER_DK, 0, -0.108, 0.06);
  m.add(f, sweep([[-0.1, -0.09, 0.12], [-0.05, 0.015, 0.11], [0.05, 0.015, 0.11], [0.1, -0.09, 0.12]], { w: 0.022, t: 0.01, seg: 8, rad: 5, nrm: [0, 0, 1] }), KN_LEATHER);
  m.add(f, torus(0.085, 0.015, 4, 14), KN_LEATHER, 0, 0.055, 0, Math.PI / 2);
  m.add(f, ell(0.085, 0.08, 0.09, 10, 7), KN_SKIN, 0, 0.012, -0.005);
}

/** Jeździec bez strzemion: tunika, pas, sztylet, czapka, włócznia i wodze. */
function rider(m: G3Model, o: THREE.Object3D, bits: THREE.Vector3[]): void {
  const d = m.group(o, 0, RIDER_Y, RIDER_Z);
  d.scale.setScalar(RIDER_S);
  const skin = KN_SKIN, skinDk = KN_SKIN_DK;
  const T: Torso = [[0.8, 0.255, 0.165], [0.94, 0.26, 0.17], [1.1, 0.295, 0.182], [1.25, 0.322, 0.184], [1.34, 0.31, 0.172], [1.385, 0.26, 0.145]];
  torso(m, d, T, skin, skinDk, 24, false);

  // nogi okraczające konia: udo (z połą tuniki), goła łydka, sandał
  for (const s of [-1, 1]) {
    const H = v(s * 0.15, 0.88, 0.0), K = v(s * 0.45, 0.66, 0.24), A = v(s * 0.47, 0.19, 0.1);
    m.add(d, tube3(H, K, A, [0.13, 0.115, 0.1, 0.098, 0.074], 14), skin);
    m.add(d, sweep([[H.x, H.y, H.z], [(H.x + K.x) / 2, (H.y + K.y) / 2 + 0.012, (H.z + K.z) / 2], [H.x + (K.x - H.x) * 0.72, H.y + (K.y - H.y) * 0.72, H.z + (K.z - H.z) * 0.72]], { w: 0.14, seg: 8, rad: 12, taper: [1, 0.97, 0.9] }), KN_WOOL);
    m.add(d, torus(0.127, 0.016, 4, 18), KN_WOOL_DK, H.x + (K.x - H.x) * 0.72, H.y + (K.y - H.y) * 0.72, H.z + (K.z - H.z) * 0.72,
      Math.atan2(H.y - K.y, Math.hypot(K.x - H.x, K.z - H.z)), Math.atan2(K.x - H.x, K.z - H.z), 0);
    sandal(m, d, [A.x, A.y - 0.005, A.z], s * 0.15);
  }
  m.add(d, rbox(0.46, 0.18, 0.34, 0.08, 4), KN_WOOL, 0, 0.87, 0);

  // tunika wełniana z fałdami i rąbkiem, V-dekolt
  m.add(d, loft([[0.82, 0.285, 0.198], [0.96, 0.288, 0.198], [1.1, 0.318, 0.203], [1.25, 0.346, 0.206], [1.34, 0.332, 0.192], [1.388, 0.235, 0.145]], { n: 32, exp: 3.2, fold: 8, amp: 0.012 }), KN_WOOL);
  for (const s of [-1, 1]) m.add(d, sweep([[s * 0.13, 1.4, 0.135], [s * 0.065, 1.32, 0.203], [0, 1.25, 0.222]], { w: 0.022, t: 0.012, seg: 8, rad: 6, nrm: [0, 0, 1] }), KN_WOOL_DK);
  m.add(d, loft([[1.375, 0.245, 0.152], [1.398, 0.228, 0.14]], { n: 28, exp: 3.2, t: 0.014 }), KN_WOOL_DK);
  // pas z brązową klamrą i koraliki z tyłu
  m.add(d, loft([[0.915, 0.303, 0.214], [0.975, 0.304, 0.215]], { n: 28, exp: 3.2 }), KN_LEATHER);
  m.add(d, rbox(0.1, 0.085, 0.03, 0.012, 3), { metal: KN_BRONZE }, 0, 0.945, 0.226);
  m.add(d, rbox(0.05, 0.04, 0.02, 0.008, 2), KN_LEATHER_DK, 0, 0.945, 0.246);
  m.add(d, sweep([[0.05, 0.94, 0.228], [0.09, 0.85, 0.25], [0.11, 0.76, 0.26]], { w: 0.032, t: 0.012, seg: 6, rad: 5, nrm: [0, 0, 1] }), KN_LEATHER);
  // sztylet przy lewym biodrze
  const dg = m.group(d, 0.31, 0.89, 0.07, 1.2, 0, 0.3);
  m.add(dg, rbox(0.075, 0.26, 0.042, 0.018, 3), KN_LEATHER_DK, 0, -0.12, 0);
  for (const y of [-0.03, -0.17]) m.add(dg, rbox(0.088, 0.024, 0.055, 0.01, 2), { metal: KN_BRONZE_DK }, 0, y, 0);
  m.add(dg, rbox(0.11, 0.03, 0.05, 0.012, 2), { metal: KN_BRONZE }, 0, 0.022, 0);
  m.add(dg, rbox(0.045, 0.1, 0.04, 0.018, 3), KN_WOOD, 0, 0.085, 0);
  m.add(dg, ell(0.034, 0.03, 0.03, 9, 6), { metal: KN_BRONZE }, 0, 0.145, 0);
  // rzemień przez pierś i plecy
  for (const side of [1, -1] as const) {
    const pts: P3[] = [[-0.215, 1.4, side * 0.07]];
    for (let i = 0; i <= 5; i++) pts.push(onTorso(T, -0.2 + 0.4 * (i / 5), 1.355 - 0.39 * (i / 5), side, 0.052));
    m.add(d, sweep(pts, { w: 0.028, t: 0.012, seg: 16, rad: 6, c: [0, 1.15, 0] }), KN_LEATHER_DK);
    m.add(d, ell(0.048, 0.048, 0.02, 10, 6), { metal: KN_BRONZE }, ...onTorso(T, 0, 1.162, side, 0.064));
  }

  // ── głowa: twarz, włosy, broda, filcowa czapka z opaską gracza ──
  const h = m.group(d, 0, 1.715, 0.01);
  m.add(h, rbox(0.61, 0.55, 0.55, 0.18, 6), skin);
  face(m, h, { skin, skinDk, lip: 0xa4553d, iris: 0x4a2a12, line: 0x1c110a, brow: KN_HAIR, eye: 1.08, browW: 0.021, smile: 0.006 }, 0.275);
  m.add(h, rbox(0.625, 0.36, 0.2, 0.09, 4), KN_HAIR, 0, 0.03, -0.215);
  for (const s of [-1, 1]) {
    m.add(h, rbox(0.07, 0.24, 0.28, 0.033, 3), KN_HAIR, s * 0.3, 0.07, -0.09);
    for (let i = 0; i < 4; i++) m.add(h, tuft(0.17, 0.052, 0.6), KN_HAIR, s * (0.29 - i * 0.075), 0.02, -0.285, 0.12);
  }
  // krótka broda i wąs
  m.add(h, sweep([[-0.19, -0.17, 0.235], [-0.11, -0.245, 0.262], [0, -0.265, 0.272], [0.11, -0.245, 0.262], [0.19, -0.17, 0.235]], { w: 0.052, t: 0.038, seg: 14, rad: 8, nrm: [0, 0, 1], taper: [0.45, 1, 1.15, 1, 0.45] }), KN_HAIR);
  m.add(h, sweep([[-0.11, -0.155, 0.285], [0, -0.118, 0.298], [0.11, -0.155, 0.285]], { w: 0.022, t: 0.016, seg: 8, rad: 6, nrm: [0, 0, 1], taper: [0.3, 1, 0.3] }), KN_HAIR);
  // czapka: pełna kopuła
  m.add(h, loft([[0.14, 0.33, 0.302], [0.24, 0.322, 0.294], [0.32, 0.285, 0.258], [0.38, 0.2, 0.18], [0.405, 0.001, 0.001]], { n: 28, exp: 3.2, solid: true }), KN_FELT);
  m.add(h, loft([[0.118, 0.338, 0.31], [0.15, 0.338, 0.31]], { n: 28, exp: 3.2, t: 0.018 }), KN_LEATHER_DK);
  m.add(h, loft([[0.15, 0.342, 0.314], [0.225, 0.337, 0.309]], { n: 28, exp: 3.2 }), OWNER);
  m.add(h, loft([[0.218, 0.343, 0.315], [0.236, 0.341, 0.313]], { n: 28, exp: 3.2, t: 0.012 }), OWNER_DK);
  for (const s of [-1, 1]) m.add(h, sweep([[0, 0.405, 0], [s * 0.19, 0.375, 0], [s * 0.3, 0.28, 0], [s * 0.326, 0.232, 0]], { w: 0.011, t: 0.01, seg: 10, rad: 4, c: [0, 0.1, 0] }), KN_LEATHER_DK);
  m.add(h, sweep([[0, 0.232, 0.31], [0, 0.34, 0.25], [0, 0.405, 0], [0, 0.34, -0.25], [0, 0.232, -0.31]], { w: 0.011, t: 0.01, seg: 14, rad: 4, c: [0, 0.1, 0] }), KN_LEATHER_DK);
  m.add(h, ell(0.035, 0.026, 0.035, 9, 6), { metal: KN_BRONZE }, 0, 0.41, 0);
  m.add(h, rbox(0.1, 0.075, 0.06, 0.025), OWNER, 0, 0.185, -0.32);
  for (const s of [-1, 1]) m.add(h, sweep([[s * 0.02, 0.175, -0.33], [s * 0.075, 0.06, -0.365], [s * 0.11, -0.1, -0.36]], { w: 0.031, t: 0.01, seg: 10, rad: 6, nrm: [0, 0, -1], taper: [0.7, 1, 1.1] }), OWNER);

  // ── ramiona: lewa trzyma wodze, prawa włócznię ──
  const SL = v(0.385, 1.29, 0), SR = v(-0.385, 1.29, 0);
  const HL = v(0.19, 1.11, 0.36);
  const EL = elbowIK(SL, HL, [0.9, -0.5, -0.2], 0.3, 0.28);
  const left = arm(m, d, SL, EL, HL, skin);
  const fl = m.group(d, HL.x - 0.012, HL.y, HL.z + 0.055, 0, 0, Math.PI / 2);
  fist(m, fl, skin, skinDk, 1);

  const grip = v(-0.62, 1.18, 0.27);
  const axis = v(-0.05, 1, 0.16).normalize();
  const HR = grip.clone().add(v(0.02, -0.01, -0.095));
  const ER = elbowIK(SR, HR, [-0.7, -0.5, -0.6], 0.3, 0.28);
  const right = arm(m, d, SR, ER, HR, skin);
  const fr = m.group(d, grip.x, grip.y, grip.z);
  fr.quaternion.setFromUnitVectors(v(0, 1, 0), axis);
  fist(m, fr, skin, skinDk, 1);

  // rękawy i ochraniacze nadgarstków
  for (const [S, E] of [[SL, EL], [SR, ER]] as const) {
    m.add(d, ell(0.133, 0.128, 0.128, 12, 8), KN_WOOL, S.x, S.y + 0.005, S.z);
    m.add(d, sweep([[S.x, S.y, S.z], [(S.x + E.x) / 2, (S.y + E.y) / 2, (S.z + E.z) / 2], [S.x + (E.x - S.x) * 0.7, S.y + (E.y - S.y) * 0.7, S.z + (E.z - S.z) * 0.7]], { w: 0.116, seg: 6, rad: 12, taper: [1.02, 0.98, 0.95] }), KN_WOOL);
  }
  for (const f of [left, right]) m.add(f.fore, loft([[f.len * 0.55, 0.092, 0.092], [f.len * 0.84, 0.084, 0.084]], { n: 20, exp: 2.6 }), KN_LEATHER);

  // ── włócznia (ok. 1,7 m) — w układzie konia ──
  const world = (p: THREE.Vector3): THREE.Vector3 => p.clone().multiplyScalar(RIDER_S).add(v(0, RIDER_Y, RIDER_Z));
  const gw = world(grip);
  const bottom = gw.clone().addScaledVector(axis, -0.66), top = gw.clone().addScaledVector(axis, 0.86);
  m.rod(o, bottom, top, 0.026, 0.022, KN_WOOD, 8);
  m.aim(o, plate([[-0.02, 0], [0.02, 0], [0.066, 0.085], [0, 0.27], [-0.066, 0.085]], 0.024, 0.007), { metal: KN_BRONZE }, top.clone().addScaledVector(axis, 0.04), axis, 1.2);
  m.aim(o, rbox(0.014, 0.19, 0.038, 0.006, 2), { metal: KN_BRONZE_DK }, top.clone().addScaledVector(axis, 0.14), axis, 1.2);
  m.aim(o, ell(0.034, 0.075, 0.034, 9, 7), { metal: KN_BRONZE_DK }, top.clone(), axis);
  for (let i = 0; i < 4; i++) m.aim(o, loft([[-0.011, 0.034, 0.034], [0.011, 0.034, 0.034]], { n: 12, exp: 2, t: 0.012 }), i % 2 ? KN_LEATHER_DK : KN_SINEW, top.clone().addScaledVector(axis, -0.085 - i * 0.026), axis);
  m.aim(o, ell(0.032, 0.045, 0.032, 8, 6), { metal: KN_BRONZE }, bottom.clone(), axis);
  // frędzel rzemienny pod grotem
  for (let i = 0; i < 4; i++) {
    const a = top.clone().addScaledVector(axis, -0.19);
    const b = a.clone().add(v(Math.cos(i * 1.57) * 0.05, -0.13 - (i % 2) * 0.03, Math.sin(i * 1.57) * 0.05));
    m.rod(o, a, b, 0.012, 0.006, i % 2 ? KN_LEATHER : KN_LEATHER_DK, 5);
  }

  // ── wodze: lewa pięść → kółka wędzidła po obu stronach szyi ──
  const hand = world(v(HL.x - 0.012, HL.y, HL.z + 0.055));
  const p3 = (p: THREE.Vector3): P3 => [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)];
  for (const [i, s] of [[0, 1], [1, -1]] as [number, number][]) {
    const bit = bits[i]!;
    m.add(o, sweep([p3(hand), [s * 0.19, 1.37, 0.55], [s * 0.19, 1.34, 0.78], p3(bit)], { w: 0.014, seg: 18, rad: 5 }), KN_LEATHER_DK);
  }
  // wolny koniec wodzy
  m.add(o, sweep([p3(hand), [hand.x + 0.06, hand.y - 0.09, hand.z - 0.02], [hand.x + 0.12, hand.y - 0.2, hand.z - 0.08]], { w: 0.013, seg: 8, rad: 5, taper: [1, 0.9, 0.7] }), KN_LEATHER_DK);
}

export function buildKonnicaBrazOpus5(ownerColor_: number): THREE.Group {
  const m = new G3Model(CACHE, ownerColor_);
  const o = m.group(m.body, 0, 0, 0, KN_YAW);
  const { bits } = horse(m, o);
  tack(m, o);
  rider(m, o, bits);
  const g = m.finish('konnica');
  g.userData['yaw34'] = KN_YAW;   // widok bitwy cofa ten obrót (units.ts buildUnitModel)
  return g;
}

/** Zwolnienie singletonów modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeBrazKonnicaOpus5Geometries(): void {
  CACHE.dispose();
}

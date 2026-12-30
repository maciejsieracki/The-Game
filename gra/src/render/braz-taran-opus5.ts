/**
 * braz-taran-opus5.ts — TARAN OKUTY (Bronze-Shod Ram), machina oblężnicza
 * EPOKI BRĄZU. units.json → „Taran okuty" (Epoka=Brąz, Tech=Brązownictwo,
 * Surowiec=Brąz 3, Rola=Oblężnicza).
 * R-WEB-GRAFIKA-BRAZ-20261230-G2: przebudowa w stylu klockowym z F1041
 * (zaokrąglone bryły, gładkie cieniowanie) — bryły z kamien-ksztalty-g3.ts
 * (tylko import, plik wspólny bez zmian).
 * ---------------------------------------------------------------------------
 * Drop-in:
 *   buildTaranOkutyOpus5(ownerColor) : THREE.Group
 *   disposeBrazTaranOpus5Geometries() : void
 *
 * Konwencje: PRZODEM do +Z, spód kół na y = 0, korzeń w skali 1, kolor w
 * wierzchołkach (żeton = 4 meshe scalone w builderze), geometrie w cache
 * modułu (perTokenGeos puste).
 *
 * KOLOR GRACZA (te same miejsca co w taranie kamiennym): proporzec rufowy,
 * płachta na burcie (+X), 2 oploty na kłodzie.
 *
 * ===========================================================================
 * ZGODNOŚĆ HISTORYCZNA — DECYZJE
 * ===========================================================================
 * Kamień = sanie (kamien-zulu-taran-opus5.ts), Brąz = wóz: koło to czytelny
 * znak postępu epoki.
 * C1. CZTERY KOŁA PEŁNE, TRÓJDZIELNE (dwie spoiny desek na licu), opona ze
 *     skóry surowej, wystająca piasta z brązowym pierścieniem, stałe osie.
 *     Żadnych szprych.
 * C2. GŁOWICA OKUTA BRĄZEM: tępa nasadka, pierścień zaciskowy i cztery
 *     brązowe langiety. Bez baraniego łba (to Asyria/Rzym).
 * C3. PRZENOŚNY DASZEK ZE SKÓR w dwóch odcieniach na kozłach (Beni Hasan,
 *     Państwo Środka), zwisy z przodu i z tyłu.
 * C4. BEZ WIEŻY (Asyria, epoka żelaza).
 * C5. KŁODA ZAWIESZONA na skórzanych kołyskach i linach; węzły wiązane,
 *     brązowe okucia w narożach ramy.
 * C6. KŁODA GŁADKO OCIOSANA (siekiera brązowa).
 * C7. DYSZEL z poprzeczką z przodu, dwa drągi do pchania z tyłu.
 */

import * as THREE from 'three';
import {
  G3Model, ShapeCache, OWNER, OWNER_DK, box, cyl, ell, loft, plate, rbox, sweep, torus,
  type P3,
} from './kamien-ksztalty-g3';

const CACHE = new ShapeCache();

// ── paleta ─────────────────────────────────────────────────────────────────
const BT_WOOD      = 0x94693c;   // belki obrobione
const BT_WOOD_LT   = 0xb08250;   // deski kół
const BT_WOOD_DK   = 0x55381e;   // kalenica, spoiny, piasty
const BT_LOG       = 0x9a7040;   // kłoda ociosana
const BT_LOG_DK    = 0x6a4a28;
const BT_END       = 0xd0a66e;   // czoło (przekrój) drewna
const BT_BRONZE    = 0xc98f3c;
const BT_BRONZE_DK = 0x8a5f28;
const BT_HIDE_A    = 0xb07e50;
const BT_HIDE_B    = 0x865a36;
const BT_HIDE_PATCH = 0xc69a6a;
const BT_LEATHER   = 0x70492a;
const BT_LEATHER_DK = 0x4a2f19;
const BT_ROPE      = 0xc2a46e;
const BT_ROPE_DK   = 0x8f7348;
const BT_CREAM     = 0xe6d6ac;

// ── wymiary wiodące (j.a.) ─────────────────────────────────────────────────
const WHEEL_R = 0.27;                 // tarcza; opona dodaje 0,035
const AXLE_Y = WHEEL_R + 0.035;
const WHEEL_X = 0.56;
const AXLE_Z: readonly number[] = [-0.5, 0.46];
const SILL_Y = 0.46;
const LOG_Y = 0.86;
const LOG_R = 0.165;
const RIDGE_Y = 1.72;
const EAVE_X = 0.6;
const EAVE_Y = 1.02;

const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** Koło pełne trójdzielne: tarcza, opona, 2 spoiny na licu, kołki, piasta. */
function wheel(m: G3Model, x: number, z: number, spin: number): void {
  const side = x > 0 ? 1 : -1;
  const g = m.group(m.body, x, AXLE_Y, z, 0, spin);
  const R = WHEEL_R;
  m.add(g, cyl(R, R, 0.13, 24), BT_WOOD_LT, 0, 0, 0, 0, 0, Math.PI / 2);
  // opona ze skóry surowej i wszycia
  m.add(g, torus(R, 0.035, 6, 22), BT_LEATHER_DK, 0, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.2;
    m.add(g, rbox(0.14, 0.02, 0.03, 0.008, 2), BT_ROPE_DK, 0, Math.sin(a) * (R + 0.02), Math.cos(a) * (R + 0.02), -a);
  }
  // środkowa deska (inny odcień) i dwie spoiny desek na obu licach
  for (const s of [-1, 1]) {
    m.add(g, box(0.008, 0.178, +(2 * Math.sqrt((R - 0.02) ** 2 - 0.09 ** 2)).toFixed(3)), BT_WOOD, s * 0.066, 0, 0);
    for (const y of [-0.092, 0.092]) {
      m.add(g, box(0.012, 0.017, +(2 * Math.sqrt((R - 0.02) ** 2 - y * y)).toFixed(3)), BT_WOOD_DK, s * 0.07, y, 0);
    }
    // kołki spajające deski
    for (const zz of [-0.165, 0.165]) for (const y of [-0.14, 0, 0.14]) {
      m.add(g, ell(0.012, 0.021, 0.021, 7, 4), BT_END, s * 0.069, y, zz * (y === 0 ? 1.15 : 0.82));
    }
  }
  // piasta wystająca na zewnątrz z brązowym pierścieniem
  m.add(g, cyl(0.082, 0.095, 0.11, 14), BT_WOOD_DK, side * 0.11, 0, 0, 0, 0, -side * Math.PI / 2);
  m.add(g, torus(0.084, 0.022, 6, 14), { metal: BT_BRONZE }, side * 0.1, 0, 0, 0, Math.PI / 2);
  m.add(g, cyl(0.04, 0.045, 0.07, 10), BT_END, side * 0.19, 0, 0, 0, 0, Math.PI / 2);
  m.add(g, rbox(0.03, 0.13, 0.028, 0.01, 2), BT_WOOD_DK, side * 0.2, 0, 0, 0.6);
}

/** Wiązanie rzemienne: zwoje wokół belki o osi `axis` i krzyż. */
function lashing(m: G3Model, at: P3, axis: P3, r: number): void {
  const dir = v(...axis).normalize();
  for (const i of [-1, 1]) {
    const ring = m.add(m.body, torus(r, 0.02, 4, 10), i < 0 ? BT_ROPE : BT_ROPE_DK);
    ring.position.set(...at).addScaledVector(dir, i * 0.022);
    ring.quaternion.setFromUnitVectors(v(0, 0, 1), dir);
  }
}

/** Belka obrobiona od A do B (kwadratowa, zaokrąglona) z jasnymi czołami. */
function beam(m: G3Model, A: P3, B: P3, w: number, tint: number, ext = 0.04): void {
  m.limb(m.body, v(...A), v(...B), w, w, tint, ext);
}

/** Okrągła żerdź od A do B z przekrojami na końcach. */
function pole(m: G3Model, A: P3, B: P3, r: number, tint: number, ends = true): void {
  const a = v(...A), b = v(...B);
  m.rod(m.body, a, b, r, r * 0.94, tint, 10);
  if (!ends) return;
  const dir = b.clone().sub(a).normalize();
  for (const [p, s] of [[a, -1], [b, 1]] as [THREE.Vector3, number][]) {
    m.aim(m.body, cyl(r * 0.78, r * 0.78, 0.012, 10), BT_END, p.clone().addScaledVector(dir, s * 0.006), dir);
  }
}

/** Płachta ze skór: trzy zachodzące płaty na stronie dachu. */
function roof(m: G3Model, side: 1 | -1): void {
  const dx = EAVE_X, dy = RIDGE_Y - EAVE_Y;
  const len = Math.hypot(dx, dy);
  const ang = Math.atan2(dx, dy);
  const cx = side * dx / 2, cy = (RIDGE_Y + EAVE_Y) / 2;
  // grupa połaci: oś Y w górę połaci, oś X = na zewnątrz
  const slope = m.group(m.body, cx, cy, -0.04, 0, 0, side * ang);
  const out = side;
  const panels: [number, number][] = [[-0.45, 0], [0, 1], [0.45, 2]];
  for (const [z, k] of panels) {
    const tint = (k + (side > 0 ? 0 : 1)) % 2 ? BT_HIDE_B : BT_HIDE_A;
    const lift = k === 1 ? 0.028 : 0.012;
    const drop = k === 1 ? 0.03 : 0;
    m.add(slope, rbox(0.05, +(len + 0.02 + drop).toFixed(3), 0.49, 0.022, 4), tint, out * lift, -drop / 2, z);
    // łata i szwy
    const patchY = k === 0 ? -0.18 : k === 1 ? 0.2 : -0.04;
    m.add(slope, rbox(0.016, 0.22, 0.17, 0.008, 2), BT_HIDE_PATCH, out * (lift + 0.028), patchY, z + (k - 1) * 0.04);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      m.add(slope, rbox(0.012, 0.014, 0.04, 0.005), BT_CREAM, out * (lift + 0.038), patchY - 0.078 + i * 0.052, z + (k - 1) * 0.04 + s * 0.084, 0.3 * s);
    }
    // obszycie przy okapie: trójkątne strzępy skóry
    for (let i = 0; i < 4; i++) {
      const tri = plate([[-0.06, 0], [0.06, 0], [0.0, -0.1]], 0.03, 0.006);
      m.add(slope, tri, tint === BT_HIDE_A ? BT_HIDE_B : BT_HIDE_A, out * (lift + 0.004), -len / 2 - 0.004 - drop, z - 0.18 + i * 0.12, 0, Math.PI / 2);
    }
    for (let i = 0; i < 5; i++) m.add(slope, ell(0.012, 0.02, 0.02, 6, 4), BT_LEATHER_DK, out * (lift + 0.03), -len / 2 + 0.06, z - 0.2 + i * 0.1);
  }
  // szew łączący płaty
  for (const z of [-0.23, 0.23]) {
    m.add(slope, sweep([[out * 0.052, -len / 2 + 0.04, z], [out * 0.056, 0, z + 0.008], [out * 0.052, len / 2 - 0.05, z]], { w: 0.011, seg: 8, rad: 5 }), BT_LEATHER_DK);
    for (let i = 0; i < 7; i++) m.add(slope, rbox(0.014, 0.012, 0.065, 0.005), BT_CREAM, out * 0.058, -len / 2 + 0.11 + i * 0.122, z, 0.55);
  }
}

export function buildTaranOkutyOpus5(ownerColor_: number): THREE.Group {
  const m = new G3Model(CACHE, ownerColor_);

  // ── koła i osie (C1) ──
  AXLE_Z.forEach((z, i) => {
    m.rod(m.body, v(-WHEEL_X, AXLE_Y, z), v(WHEEL_X, AXLE_Y, z), 0.05, 0.05, BT_WOOD_DK, 12);
    wheel(m, -WHEEL_X, z, i ? 0.35 : -0.2);
    wheel(m, WHEEL_X, z, i ? -0.45 : 0.15);
  });

  // ── rama: podłużnice, poprzeczki, poduszki osi, brązowe okucia (C5) ──
  for (const s of [-1, 1]) {
    m.add(m.body, rbox(0.14, 0.13, 1.56, 0.04, 4), BT_WOOD, s * 0.38, SILL_Y, -0.02);
    for (const z of AXLE_Z) {
      m.add(m.body, rbox(0.17, 0.16, 0.2, 0.045, 3), BT_WOOD_DK, s * 0.38, AXLE_Y + 0.045, z);
      lashing(m, [s * 0.38, SILL_Y, z + 0.14], [0, 0, 1], 0.096);
    }
  }
  for (const z of [-0.74, -0.02, 0.7]) {
    m.add(m.body, rbox(0.92, 0.11, 0.13, 0.035, 3), BT_WOOD, 0, SILL_Y + 0.02, z);
    for (const s of [-1, 1]) m.add(m.body, rbox(0.02, 0.085, 0.1, 0.008, 2), BT_END, s * 0.468, SILL_Y + 0.02, z);
  }
  for (const s of [-1, 1]) for (const z of [-0.76, 0.72]) {
    m.add(m.body, rbox(0.17, 0.05, 0.17, 0.014, 2), { metal: BT_BRONZE }, s * 0.38, SILL_Y + 0.085, z);
    m.add(m.body, rbox(0.17, 0.11, 0.035, 0.012, 2), { metal: BT_BRONZE_DK }, s * 0.38, SILL_Y, z + (z > 0 ? 0.075 : -0.075));
    for (const dx of [-0.05, 0.05]) m.add(m.body, ell(0.018, 0.014, 0.018, 7, 4), { metal: BT_BRONZE_DK }, s * 0.38 + dx, SILL_Y + 0.116, z);
  }

  // ── kozły A, kalenica, łaty (C3) ──
  for (const z of [-0.64, 0.56]) {
    for (const s of [-1, 1]) {
      beam(m, [s * 0.42, SILL_Y + 0.02, z + s * 0.012], [-s * 0.055, RIDGE_Y + 0.05, z + s * 0.012], 0.105, BT_WOOD);
      lashing(m, [s * 0.405, SILL_Y + 0.115, z], [-s * 0.36, 0.93, 0], 0.092);
    }
    lashing(m, [0, RIDGE_Y - 0.055, z], [0, 0, 1], 0.115);
    // zastrzał poprzeczny nad kłodą
    beam(m, [-0.25, 1.3, z], [0.25, 1.3, z], 0.075, BT_WOOD_DK, 0.03);
  }
  pole(m, [0, RIDGE_Y - 0.02, -0.82], [0, RIDGE_Y - 0.02, 0.76], 0.062, BT_WOOD_DK);
  for (const s of [-1, 1]) {
    pole(m, [s * (EAVE_X - 0.08), EAVE_Y + 0.07, -0.7], [s * (EAVE_X - 0.08), EAVE_Y + 0.07, 0.64], 0.034, BT_WOOD_DK);
    for (const z of [-0.64, 0.56]) m.rod(m.body, v(s * 0.24, 1.21, z), v(s * (EAVE_X - 0.08), EAVE_Y + 0.07, z), 0.03, 0.03, BT_WOOD_DK, 8);
    // zastrzały wzdłużne
    beam(m, [s * 0.4, SILL_Y + 0.08, -0.62], [s * 0.33, 1.02, -0.06], 0.06, BT_WOOD, 0.01);
    beam(m, [s * 0.4, SILL_Y + 0.08, 0.54], [s * 0.33, 1.02, -0.02], 0.06, BT_WOOD, 0.01);
  }

  // ── dach ze skór, kalenica z wałkiem skóry i wiązaniami ──
  roof(m, 1);
  roof(m, -1);
  m.add(m.body, cyl(0.066, 0.066, 1.42, 12), BT_LEATHER, 0, RIDGE_Y + 0.05, -0.04, Math.PI / 2);
  for (const z of [-0.75, 0.67]) m.add(m.body, ell(0.068, 0.068, 0.03, 10, 6), BT_LEATHER_DK, 0, RIDGE_Y + 0.05, z);
  for (let i = 0; i < 7; i++) m.add(m.body, torus(0.072, 0.015, 4, 10), BT_ROPE, 0, RIDGE_Y + 0.05, -0.64 + i * 0.2);

  // ── zwis z tyłu (szczyt) i krótki z przodu ──
  const gable = (w: number, y0: number, y1: number, z: number, tint: number): void => {
    const hw = (y: number): number => (RIDGE_Y - y) * (EAVE_X / (RIDGE_Y - EAVE_Y));
    m.add(m.body, plate([[-w, y0], [w, y0], [hw(y1), y1], [0, RIDGE_Y - 0.04], [-hw(y1), y1]], 0.035, 0.012), tint, 0, 0, z);
    for (let i = 0; i < 5; i++) {
      const x = -w + (i + 0.5) * (2 * w / 5);
      m.add(m.body, plate([[-w / 5, 0], [w / 5, 0], [0, -0.09]], 0.03, 0.006), tint === BT_HIDE_A ? BT_HIDE_B : BT_HIDE_A, x, y0, z);
    }
    // ściegi na ZEWNĘTRZNYM licu: płyta sięga ±0,0295 od z (depth/2 + bevel)
    const zSew = z + Math.sign(z) * 0.032;
    for (let i = 0; i < 6; i++) m.add(m.body, rbox(0.012, 0.05, 0.012, 0.004), BT_CREAM, -w * 0.8 + i * w * 0.32, y0 + 0.07, zSew, 0, 0, i % 2 ? 0.6 : -0.6);
  };
  gable(0.36, 1.2, 1.3, -0.73, BT_HIDE_B);
  gable(0.2, 1.42, 1.45, 0.64, BT_HIDE_A);

  // ── KŁODA OCIOSANA (C6) ──
  const LZ0 = -0.92, LZ1 = 0.8;
  m.add(m.body, cyl(LOG_R, LOG_R * 0.97, LZ1 - LZ0, 22), BT_LOG, 0, LOG_Y, (LZ0 + LZ1) / 2, Math.PI / 2);
  // ciosy siekierą: płaskie pasy w dwóch odcieniach
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.25;
    for (const [z, l] of [[-0.6 + (i % 3) * 0.06, 0.34], [0.12 - (i % 2) * 0.05, 0.42]] as [number, number][]) {
      m.add(m.body, rbox(0.05, 0.012, l, 0.006, 2), i % 2 ? BT_LOG_DK : BT_WOOD_LT, Math.cos(a) * LOG_R, LOG_Y + Math.sin(a) * LOG_R, z, 0, 0, a - Math.PI / 2);
    }
  }
  // tylne czoło: słoje
  m.add(m.body, cyl(LOG_R * 0.93, LOG_R * 0.93, 0.02, 22), BT_END, 0, LOG_Y, LZ0 - 0.006, Math.PI / 2);
  for (const r of [0.115, 0.07, 0.028]) m.add(m.body, torus(r, 0.008, 3, 18), BT_LOG_DK, 0, LOG_Y, LZ0 - 0.018);
  // brązowe opaski kłody
  for (const z of [-0.8, -0.1, 0.56]) m.add(m.body, loft([[-0.035, LOG_R + 0.016, LOG_R + 0.016], [0.035, LOG_R + 0.016, LOG_R + 0.016]], { n: 26, exp: 2, t: 0.02 }), { metal: BT_BRONZE_DK }, 0, LOG_Y, z, Math.PI / 2);
  // oploty w kolorze gracza
  for (const z of [-0.45, 0.28]) {
    m.add(m.body, loft([[-0.075, LOG_R + 0.02, LOG_R + 0.02], [0.075, LOG_R + 0.02, LOG_R + 0.02]], { n: 26, exp: 2, t: 0.022 }), OWNER, 0, LOG_Y, z, Math.PI / 2);
    for (const s of [-1, 1]) m.add(m.body, torus(LOG_R + 0.024, 0.014, 4, 20), OWNER_DK, 0, LOG_Y, z + s * 0.078);
  }

  // ── GŁOWICA OKUTA BRĄZEM (C2) ──
  const hz = 0.8;
  m.add(m.body, cyl(0.2, 0.19, 0.3, 24), { metal: BT_BRONZE }, 0, LOG_Y, hz + 0.1, Math.PI / 2);
  m.add(m.body, cyl(0.155, 0.2, 0.15, 24), { metal: BT_BRONZE }, 0, LOG_Y, hz + 0.32, Math.PI / 2);
  m.add(m.body, ell(0.156, 0.156, 0.1, 22, 12), { metal: BT_BRONZE }, 0, LOG_Y, hz + 0.39);
  m.add(m.body, ell(0.066, 0.066, 0.045, 12, 8), { metal: BT_BRONZE_DK }, 0, LOG_Y, hz + 0.48);
  for (const [z, r, th] of [[hz - 0.05, 0.198, 0.034], [hz + 0.08, 0.2, 0.017], [hz + 0.248, 0.197, 0.02]] as [number, number, number][]) {
    m.add(m.body, torus(r, th, 6, 24), { metal: BT_BRONZE_DK }, 0, LOG_Y, z);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    m.add(m.body, ell(0.022, 0.022, 0.022, 7, 5), { metal: BT_BRONZE_DK }, Math.cos(a) * 0.205, LOG_Y + Math.sin(a) * 0.205, hz + 0.16);
  }
  // langiety wstecz po kłodzie (góra, dół, boki)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const rr = LOG_R + 0.012;
    m.add(m.body, rbox(0.085, 0.026, 0.4, 0.012, 3), { metal: BT_BRONZE }, Math.cos(a) * rr, LOG_Y + Math.sin(a) * rr, hz - 0.22, 0, 0, a - Math.PI / 2);
    for (const z of [hz - 0.36, hz - 0.22, hz - 0.11]) m.add(m.body, ell(0.018, 0.018, 0.018, 7, 4), { metal: BT_BRONZE_DK }, Math.cos(a) * (rr + 0.016), LOG_Y + Math.sin(a) * (rr + 0.016), z);
  }

  // ── zawiesie: skórzane kołyski i liny do kalenicy (C5) ──
  for (const z of [-0.26, 0.45]) {
    m.add(m.body, loft([[-0.05, LOG_R + 0.028, LOG_R + 0.028], [0.05, LOG_R + 0.028, LOG_R + 0.028]], { n: 26, exp: 2, t: 0.026 }), BT_LEATHER, 0, LOG_Y, z, Math.PI / 2);
    for (const s of [-1, 1]) {
      const a: P3 = [s * (LOG_R + 0.012), LOG_Y + 0.06, z];
      const b: P3 = [s * 0.035, RIDGE_Y - 0.09, z];
      m.add(m.body, ell(0.034, 0.045, 0.034, 8, 6), { metal: BT_BRONZE }, a[0] + s * 0.02, a[1], a[2]);
      // lina skręcona z dwóch żył
      for (const [off, tint] of [[0.011, BT_ROPE], [-0.011, BT_ROPE_DK]] as [number, number][]) {
        const pts: P3[] = [];
        for (let i = 0; i <= 8; i++) {
          const k = i / 8, tw = k * Math.PI * 5 + (off > 0 ? 0 : Math.PI);
          pts.push([+(a[0] + (b[0] - a[0]) * k + Math.cos(tw) * 0.012).toFixed(3), +(a[1] + (b[1] - a[1]) * k).toFixed(3), +(z + Math.sin(tw) * 0.012).toFixed(3)]);
        }
        m.add(m.body, sweep(pts, { w: 0.016, seg: 16, rad: 5 }), tint);
      }
    }
  }

  // ── płachta na burcie w kolorze gracza (+X) z obszyciem i frędzlami ──
  const px = EAVE_X + 0.035;
  m.add(m.body, rbox(0.035, 0.4, 0.72, 0.015, 4), OWNER, px, EAVE_Y - 0.24, -0.04);
  for (const y of [EAVE_Y - 0.085, EAVE_Y - 0.395]) m.add(m.body, rbox(0.044, 0.045, 0.73, 0.015, 3), OWNER_DK, px, y, -0.04);
  for (let i = 0; i < 12; i++) m.add(m.body, rbox(0.022, 0.09, 0.03, 0.008), BT_CREAM, px, EAVE_Y - 0.485, -0.37 + i * 0.06);
  m.add(m.body, plate([[0, -0.11], [0.1, 0], [0, 0.11], [-0.1, 0]], 0.014, 0.004), BT_CREAM, px + 0.022, EAVE_Y - 0.24, -0.04, 0, Math.PI / 2);
  m.add(m.body, plate([[0, -0.062], [0.056, 0], [0, 0.062], [-0.056, 0]], 0.02, 0.003), { metal: BT_BRONZE }, px + 0.028, EAVE_Y - 0.24, -0.04, 0, Math.PI / 2);
  for (const z of [-0.33, 0.25]) {
    m.add(m.body, sweep([[EAVE_X - 0.03, EAVE_Y + 0.02, z], [px + 0.02, EAVE_Y - 0.04, z], [px + 0.022, EAVE_Y - 0.1, z]], { w: 0.018, t: 0.012, seg: 6, rad: 5, nrm: [0, 0, 1] }), BT_LEATHER_DK);
    m.add(m.body, ell(0.022, 0.022, 0.022, 7, 5), { metal: BT_BRONZE }, px + 0.028, EAVE_Y - 0.1, z);
  }

  // ── DYSZEL z poprzeczką (przód) i DRĄGI DO PCHANIA (tył) — C7 ──
  pole(m, [0, SILL_Y, 0.66], [0, 0.26, 1.24], 0.055, BT_WOOD);
  pole(m, [-0.38, 0.26, 1.22], [0.38, 0.26, 1.22], 0.043, BT_WOOD);
  lashing(m, [0, 0.29, 1.17], [0, -0.32, 0.95], 0.064);
  lashing(m, [0, SILL_Y - 0.01, 0.73], [0, -0.32, 0.95], 0.066);
  for (const s of [-1, 1]) {
    m.add(m.body, torus(0.05, 0.016, 4, 10), BT_ROPE, s * 0.3, 0.26, 1.22, 0, Math.PI / 2);
    pole(m, [s * 0.32, SILL_Y + 0.02, -0.72], [s * 0.37, 0.72, -1.14], 0.042, BT_WOOD);
    lashing(m, [s * 0.325, SILL_Y + 0.05, -0.76], [s * 0.12, 0.5, -0.86], 0.052);
  }
  pole(m, [-0.46, 0.715, -1.13], [0.46, 0.715, -1.13], 0.036, BT_WOOD);

  // ── proporzec na maszcie z tyłu ──
  m.rod(m.body, v(0, RIDGE_Y, -0.72), v(0, 2.4, -0.72), 0.03, 0.022, BT_WOOD, 10);
  m.add(m.body, ell(0.045, 0.06, 0.045, 12, 8), { metal: BT_BRONZE }, 0, 2.44, -0.72);
  pole(m, [-0.02, 2.33, -0.72], [0.48, 2.33, -0.72], 0.018, BT_WOOD_DK, false);
  m.add(m.body, plate([[0.02, 0], [0.45, 0], [0.45, -0.34], [0.235, -0.27], [0.02, -0.34]], 0.022, 0.006), OWNER, 0, 2.32, -0.72);
  m.add(m.body, plate([[0.02, -0.04], [0.45, -0.04], [0.45, -0.075], [0.02, -0.075]], 0.04, 0.003), OWNER_DK, 0, 2.32, -0.72);
  m.add(m.body, plate([[0, -0.07], [0.062, 0], [0, 0.07], [-0.062, 0]], 0.042, 0.004), BT_CREAM, 0.235, 2.16, -0.72);
  m.add(m.body, plate([[0, -0.032], [0.028, 0], [0, 0.032], [-0.028, 0]], 0.056, 0.003), OWNER, 0.235, 2.16, -0.72);
  lashing(m, [0, RIDGE_Y + 0.11, -0.72], [0, 1, 0], 0.035);

  return m.finish('taran');
}

/** Zwolnienie singletonów modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeBrazTaranOpus5Geometries(): void {
  CACHE.dispose();
}

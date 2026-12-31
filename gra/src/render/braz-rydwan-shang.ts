/**
 * braz-rydwan-shang.ts — Rydwan Shang (epoka Brązu, Chińczycy).
 * R-WEB-GRAFIKA-BRAZ-20261230-G4. units.json: ciężki rydwan na 2 konie,
 * załoga TRZECH (woźnica + halabardnik ge + łucznik), platforma dowodzenia.
 *
 * Wzorzec: jamy rydwanów z Anyang (ok. 1200 p.n.e.): DWA duże koła po 18
 * szprych w szerokim rozstawie, brązowe nakładki osi, prostokątna skrzynia
 * z niską barierką ze szczeblami (wejście od tyłu), czarna i czerwona laka,
 * brązowe maski koni, dzwoneczki na jarzmie, halabarda-sztylet ge, hełmy
 * z brązu. Przód = +Z (patrz braz-rydwany-g4-wspolne.ts).
 */
import * as THREE from 'three';
import {
  G3Model, ShapeCache, OWNER, OWNER_DK, box, cyl, ell, loft, onTorso, plate, rbox, sweep, torus,
  type P3, type Torso,
} from './kamien-ksztalty-g3';
import { crew, equid, pennant, r3, reins, spokedWheel, v, wall } from './braz-rydwany-g4-wspolne';

const CACHE = new ShapeCache();

const WOOD = 0x6e4425, WOOD_DK = 0x3a2414, LACQ = 0x221a17, LACQ_RED = 0xa62a1c, GILT = 0xd9a441;
const BRONZE = 0xc0913e, BRONZE_DK = 0x87652c, LEATHER = 0x5e3a22, LEATHER_DK = 0x301e12;
const TUNIC = 0x7c2a22, TUNIC_DK = 0x4e1a16, CLOTH = 0xd9c9a4;
const SKIN = 0xd9a06c, SKIN_DK = 0xac764a, LIP = 0xa4533f, IRIS = 0x2c1a0e, HAIR = 0x130d0a;

const WHEEL_R = 0.46, WHEEL_X = 0.74, AXLE_Z = -0.45, FLOOR = 0.5, HORSE_Z = 0.82, YOKE_Z = 0.99, YOKE_Y = 1.06;
const HX = 0.57, Z0 = -0.88, Z1 = 0.08, RAIL = 0.92;

function car(m: G3Model): void {
  // platforma: rama, deski, plecionka
  m.add(m.body, rbox(1.12, 0.07, 0.94, 0.03, 2), WOOD, 0, FLOOR - 0.04, -0.4);
  for (let i = 0; i < 8; i++) m.add(m.body, box(0.1, 0.012, 0.9), i % 2 ? LEATHER : LEATHER_DK, -0.455 + i * 0.13, FLOOR - 0.001, -0.4);
  m.rod(m.body, v(-WHEEL_X - 0.02, WHEEL_R, AXLE_Z), v(WHEEL_X + 0.02, WHEEL_R, AXLE_Z), 0.042, 0.042, WOOD_DK, 10);
  // niskie poszycie z laki: przód i boki, tył z wejściem pośrodku
  const skirt: [number, number][][] = [
    [[-HX, Z0 + 0.02], [-HX, Z1], [HX, Z1], [HX, Z0 + 0.02]],
    [[-HX, Z0], [-0.2, Z0]],
    [[0.2, Z0], [HX, Z0]],
  ];
  // ścianki budowane odcinkami (ostre narożniki)
  for (const line of skirt) {
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i]!, b = line[i + 1]!;
      m.add(m.body, wall([a, b], FLOOR - 0.04, [FLOOR + 0.2, FLOOR + 0.2], 0.035), LACQ);
      m.add(m.body, wall([a, b], FLOOR + 0.02, [FLOOR + 0.05, FLOOR + 0.05], 0.048), LACQ_RED);
      m.add(m.body, wall([a, b], FLOOR + 0.17, [FLOOR + 0.2, FLOOR + 0.2], 0.048), LACQ_RED);
      m.rod(m.body, v(a[0], RAIL, a[1]), v(b[0], RAIL, b[1]), 0.028, 0.028, LACQ_RED, 8);
      // szczeble
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.round(len / 0.135));
      for (let k = 1; k < n; k++) {
        const x = a[0] + (b[0] - a[0]) * (k / n), z = a[1] + (b[1] - a[1]) * (k / n);
        m.rod(m.body, v(x, FLOOR + 0.18, z), v(x, RAIL, z), 0.014, 0.014, LACQ, 6);
      }
      // słupki narożne z brązowymi głowicami
      for (const p of [a, b]) {
        m.rod(m.body, v(p[0], FLOOR - 0.04, p[1]), v(p[0], RAIL + 0.02, p[1]), 0.032, 0.03, LACQ, 8);
        m.add(m.body, ell(0.038, 0.05, 0.038, 10, 6), { metal: BRONZE }, p[0], RAIL + 0.055, p[1]);
      }
    }
  }
  // meandry złocone na burtach
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const z = -0.74 + i * 0.17;
    m.add(m.body, box(0.012, 0.012, 0.09), { metal: GILT }, s * (HX + 0.024), FLOOR + 0.13, z);
    m.add(m.body, box(0.012, 0.06, 0.012), { metal: GILT }, s * (HX + 0.024), FLOOR + 0.106, z - 0.039);
    m.add(m.body, box(0.012, 0.012, 0.05), { metal: GILT }, s * (HX + 0.024), FLOOR + 0.082, z - 0.014);
  }
  // maska taotie na przodzie
  m.add(m.body, rbox(0.2, 0.16, 0.03, 0.012, 2), { metal: BRONZE }, 0, FLOOR + 0.1, Z1 + 0.03);
  for (const s of [-1, 1]) {
    m.add(m.body, ell(0.028, 0.024, 0.016, 8, 5), LACQ, s * 0.045, FLOOR + 0.12, Z1 + 0.048);
    m.add(m.body, sweep([[s * 0.02, FLOOR + 0.16, Z1 + 0.05], [s * 0.09, FLOOR + 0.2, Z1 + 0.05], [s * 0.125, FLOOR + 0.15, Z1 + 0.045]], { w: 0.016, seg: 5, rad: 4, taper: [1, 0.9, 0.3] }), { metal: BRONZE_DK });
  }
  // płachty gracza: przód (nad maską) i boki
  m.add(m.body, rbox(0.56, 0.2, 0.024, 0.01, 2), OWNER, 0, RAIL - 0.12, Z1 + 0.035);
  m.add(m.body, box(0.58, 0.03, 0.04), OWNER_DK, 0, RAIL - 0.215, Z1 + 0.035);
  for (const s of [-1, 1]) {
    m.add(m.body, rbox(0.024, 0.2, 0.34, 0.01, 2), OWNER, s * (HX + 0.035), RAIL - 0.13, -0.4);
    m.add(m.body, box(0.034, 0.032, 0.35), OWNER_DK, s * (HX + 0.035), RAIL - 0.225, -0.4);
    m.add(m.body, ell(0.016, 0.045, 0.045, 10, 6), { metal: BRONZE }, s * (HX + 0.052), RAIL - 0.12, -0.4);
    // brązowe nakładki końców osi (wei) i kliny
    m.rod(m.body, v(s * (WHEEL_X + 0.02), WHEEL_R, AXLE_Z), v(s * (WHEEL_X + 0.19), WHEEL_R, AXLE_Z), 0.056, 0.034, { metal: BRONZE }, 10);
    m.add(m.body, torus(0.05, 0.012, 4, 14), { metal: BRONZE_DK }, s * (WHEEL_X + 0.1), WHEEL_R, AXLE_Z, 0, Math.PI / 2);
    m.add(m.body, rbox(0.02, 0.12, 0.03, 0.008, 2), { metal: BRONZE_DK }, s * (WHEEL_X + 0.15), WHEEL_R, AXLE_Z, 0.4);
  }
  // prosty dyszel z brązowym okuciem
  m.add(m.body, sweep([[0, FLOOR - 0.09, -0.45], [0, FLOOR - 0.08, 0.14], [0, 0.72, 0.55], [0, YOKE_Y - 0.01, YOKE_Z + 0.03]], { w: 0.042, seg: 12, rad: 6 }), LACQ);
  m.add(m.body, ell(0.05, 0.05, 0.06, 10, 6), { metal: BRONZE }, 0, YOKE_Y - 0.01, YOKE_Z + 0.055);
}

/** Jarzmo z siodełkami V i dzwoneczkami (luan). */
function yoke(m: G3Model): void {
  m.add(m.body, sweep([[-0.45, YOKE_Y + 0.08, YOKE_Z], [-0.27, YOKE_Y, YOKE_Z], [0, YOKE_Y + 0.03, YOKE_Z], [0.27, YOKE_Y, YOKE_Z], [0.45, YOKE_Y + 0.08, YOKE_Z]], { w: 0.036, seg: 12, rad: 5 }), LACQ_RED);
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) m.rod(m.body, v(s * 0.27, YOKE_Y + 0.02, YOKE_Z), v(s * 0.27 + d * 0.13, YOKE_Y - 0.2, YOKE_Z + 0.01), 0.022, 0.014, { metal: BRONZE }, 6);
    m.add(m.body, ell(0.034, 0.034, 0.034, 8, 6), { metal: BRONZE }, s * 0.46, YOKE_Y + 0.09, YOKE_Z);
    for (const x of [0.12, 0.38]) {
      m.add(m.body, cyl(0.004, 0.015, 0.05, 6), { metal: BRONZE_DK }, s * x, YOKE_Y + 0.075, YOKE_Z);
      m.add(m.body, ell(0.034, 0.034, 0.034, 7, 5), { metal: GILT }, s * x, YOKE_Y + 0.125, YOKE_Z);
    }
  }
}

/** Hełm z brązu z grzbietem, klapami i rurką z pióropuszem. */
function helmet(m: G3Model, h: THREE.Group, plume: number): void {
  m.add(h, loft([[0.1, 0.328, 0.298], [0.21, 0.328, 0.296], [0.3, 0.278, 0.25], [0.36, 0.17, 0.154], [0.385, 0.001, 0.001]], { n: 16, exp: 3, solid: true }), { metal: BRONZE });
  m.add(h, sweep([[0, 0.13, 0.305], [0, 0.29, 0.262], [0, 0.39, 0], [0, 0.29, -0.262], [0, 0.13, -0.305]], { w: 0.022, seg: 12, rad: 4 }), { metal: BRONZE_DK });
  for (const s of [-1, 1]) {
    m.add(h, rbox(0.06, 0.36, 0.26, 0.028, 2), { metal: BRONZE }, s * 0.335, -0.06, -0.07);
    m.add(h, torus(0.052, 0.012, 3, 10), { metal: BRONZE_DK }, s * 0.372, -0.02, -0.06, 0, Math.PI / 2);
    m.add(h, ell(0.03, 0.018, 0.012, 8, 5), { metal: BRONZE_DK }, s * 0.1, 0.15, 0.302);
  }
  m.add(h, rbox(0.54, 0.34, 0.065, 0.03, 2), { metal: BRONZE }, 0, -0.04, -0.29);
  m.add(h, cyl(0.02, 0.032, 0.12, 8), { metal: BRONZE_DK }, 0, 0.43, 0);
  m.add(h, sweep([[0, 0.47, 0], [0, 0.49 + plume * 0.6, -0.03], [0, 0.49 + plume * 0.45, -0.2], [0, 0.47, -0.3]], { w: 0.04, t: 0.06, seg: 9, rad: 5, nrm: [0, 0.3, 1], taper: [0.5, 1.1, 0.8, 0.15] }), OWNER);
}

const ARMOR: Torso = [[0.93, 0.295, 0.196], [1.1, 0.322, 0.208], [1.25, 0.35, 0.208], [1.34, 0.337, 0.195], [1.39, 0.262, 0.162]];

/** Pancerz z lakowanej skóry (płytki czerwono-czarne), tunika, pas gracza. */
function armor(m: G3Model, d: THREE.Group): void {
  m.add(d, loft([[0.52, 0.318, 0.25], [0.74, 0.3, 0.222], [0.97, 0.282, 0.19]], { n: 24, exp: 2.8, fold: 8, amp: 0.025 }), TUNIC);
  m.add(d, loft([[0.5, 0.328, 0.26], [0.56, 0.324, 0.256]], { n: 18, exp: 2.8, t: 0.02 }), CLOTH);
  m.add(d, loft([[0.91, 0.02, 0.02], ...ARMOR.map((r) => [r[0], r[1], r[2]] as [number, number, number]), [1.41, 0.02, 0.02]], { n: 16, exp: 3.2, solid: true }), LACQ);
  for (let row = 0; row < 3; row++) {
    const y = 1.03 + row * 0.1;
    for (const side of [1, -1] as const) for (let i = 0; i < 5; i++) {
      m.add(d, rbox(0.094, 0.082, 0.022, 0.008), (row + i) % 2 ? LACQ_RED : TUNIC_DK, ...onTorso(ARMOR, -0.21 + i * 0.105, y, side, 0.008));
    }
  }
  m.add(d, loft([[0.92, 0.312, 0.215], [1.0, 0.31, 0.213]], { n: 16, exp: 3 }), OWNER);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) m.add(d, rbox(0.2, 0.06, 0.33 - k * 0.03, 0.028, 2), k ? LACQ_RED : LACQ, s * (0.4 + k * 0.035), 1.345 - k * 0.062, 0, 0, 0, s * -0.45);
  }
  m.add(d, loft([[1.35, 0.27, 0.19], [1.44, 0.2, 0.16]], { n: 16, exp: 3, t: 0.035 }), LACQ_RED);
}

function driver(m: G3Model): THREE.Vector3 {
  const c = crew(m, {
    x: 0, z: -0.16, floor: FLOOR, s: 0.73,
    skin: SKIN, skinDk: SKIN_DK, lip: LIP, iris: IRIS, brow: HAIR,
    handL: [0.19, 1.16, 0.43], handR: [-0.19, 1.16, 0.43], bare: false,
    dress: (d) => armor(m, d),
    head: (h) => helmet(m, h, 0.22),
  });
  return c.world(v(0, 1.16, 0.47));
}

function archer(m: G3Model): void {
  const grip: P3 = [0.54, 1.45, 0.3];
  const c = crew(m, {
    x: 0.29, z: -0.62, floor: FLOOR, s: 0.74, ry: 0.28,
    skin: SKIN, skinDk: SKIN_DK, lip: LIP, iris: IRIS, brow: HAIR,
    handL: grip, handR: [-0.27, 1.08, 0.26], bare: false,
    axisL: [0, 1, 0], axisR: [0.4, 0.9, 0.1], poleL: [0.6, -0.8, -0.2], poleR: [-0.9, -0.2, -0.4],
    dress: (d) => {
      armor(m, d);
      // kołczan na plecach
      m.add(d, cyl(0.085, 0.065, 0.5, 10), LEATHER, -0.14, 1.16, -0.28, 0, 0, 0.35);
      m.add(d, torus(0.085, 0.014, 3, 10), LACQ_RED, -0.22, 1.37, -0.28, Math.PI / 2, 0.35);
      for (let i = 0; i < 4; i++) {
        const x = -0.29 + i * 0.045, y = 1.56 - Math.abs(i - 1.5) * 0.02;
        m.add(d, cyl(0.009, 0.009, 0.3, 5), CLOTH, x, y - 0.1, -0.29 + (i % 2) * 0.03, 0, 0, 0.35);
        m.add(d, box(0.045, 0.1, 0.012), i % 2 ? OWNER : LACQ_RED, x - 0.035, y + 0.04, -0.29 + (i % 2) * 0.03, 0, 0, 0.35);
      }
    },
    head: (h) => helmet(m, h, 0.22),
  });
  // łuk refleksyjny trzymany pionowo, cięciwa
  const at = (x: number, y: number, z: number): P3 => r3(c.world(v(grip[0] + x, grip[1] + y, grip[2] + z)));
  m.add(m.body, sweep([at(0, -0.56, -0.02), at(0, -0.46, -0.11), at(0, -0.26, 0.04), at(0, -0.07, 0), at(0, 0.07, 0), at(0, 0.26, 0.04), at(0, 0.46, -0.11), at(0, 0.56, -0.02)], { w: 0.028, t: 0.022, seg: 22, rad: 5, taper: [0.45, 0.7, 1, 1.1, 1.1, 1, 0.7, 0.45] }), LACQ_RED);
  m.add(m.body, sweep([at(0, -0.54, -0.04), at(0, 0.54, -0.04)], { w: 0.006, seg: 2, rad: 4, poly: true }), CLOTH);
}

function halberdier(m: G3Model): void {
  const grip: P3 = [-0.55, 1.3, 0.24];
  const c = crew(m, {
    x: -0.29, z: -0.62, floor: FLOOR, s: 0.74, ry: -0.2,
    skin: SKIN, skinDk: SKIN_DK, lip: LIP, iris: IRIS, brow: HAIR,
    handR: grip, handL: [0.27, 1.14, 0.34], bare: false,
    axisR: [0, 1, 0.05], axisL: [1, 0, 0], poleR: [-0.8, -0.5, -0.4], poleL: [0.9, -0.5, -0.2],
    dress: (d) => armor(m, d),
    head: (h) => helmet(m, h, 0.4),
  });
  // halabarda ge: długie drzewce, poprzeczne ostrze-sztylet i grot na szczycie
  const gw = c.world(v(...grip));
  const bottom = v(gw.x, FLOOR + 0.02, gw.z - 0.05), top = v(gw.x, 2.68, gw.z + 0.07);
  m.rod(m.body, bottom, top, 0.026, 0.022, LACQ, 8);
  const dir = top.clone().sub(bottom).normalize();
  const g = m.group(m.body, top.x, top.y - 0.16, top.z - 0.01);
  // ostrze (ku przodowi), trzpień (ku tyłowi) i „broda” wzdłuż drzewca
  m.add(g, plate([[0, -0.045], [0.14, -0.035], [0.31, 0.03], [0.15, 0.052], [0, 0.04]], 0.024, 0.006), { metal: BRONZE }, 0, 0, 0, 0, -Math.PI / 2);
  m.add(g, plate([[0, -0.03], [0.11, -0.04], [0.11, 0.035], [0, 0.03]], 0.026, 0.005), { metal: BRONZE_DK }, 0, 0, 0, 0, Math.PI / 2);
  m.add(g, rbox(0.03, 0.2, 0.05, 0.01, 2), { metal: BRONZE }, 0, -0.09, 0.03);
  m.aim(m.body, cyl(0.001, 0.045, 0.19, 6), { metal: BRONZE }, top.clone().addScaledVector(dir, 0.09), dir);
  m.aim(m.body, cyl(0.03, 0.03, 0.05, 8), { metal: BRONZE_DK }, top.clone().addScaledVector(dir, -0.02), dir);
  m.aim(m.body, cyl(0.02, 0.07, 0.14, 10, true), OWNER, top.clone().addScaledVector(dir, -0.34), dir);
}

export function buildRydwanShangBraz(ownerColor_: number): THREE.Group {
  const m = new G3Model(CACHE, ownerColor_);
  for (const s of [-1, 1]) {
    spokedWheel(m, s * WHEEL_X, AXLE_Z, { R: WHEEL_R, spokes: 18, rim: WOOD, tire: LACQ, spoke: LACQ_RED, hub: LACQ, cap: BRONZE, rw: 0.036, sw: 0.015 }, s * 0.1);
  }
  car(m);
  const rein = driver(m);
  archer(m);
  halberdier(m);
  pennant(m, 0.0, Z0 - 0.02, FLOOR, 2.3, LACQ, BRONZE);
  yoke(m);
  const coats = [
    { x: 0.27, body: 0x4a3024, belly: 0x6b4632, dk: 0x261710, muzzle: 0x6f5040, mane: 0x140c08 },
    { x: -0.27, body: 0x2f2420, belly: 0x4a3830, dk: 0x17100d, muzzle: 0x5a463c, mane: 0x0e0908 },
  ];
  const bits: THREE.Vector3[] = [];
  for (const c of coats) {
    const h = equid(m, { ...c, z: HORSE_Z, s: 1.04, mask: BRONZE, strap: LACQ_RED, metal: BRONZE, step: c.x > 0 ? [0.1, -0.03, -0.05, 0.05] : [-0.02, 0.09, 0.05, -0.05] });
    bits.push(h.bitL, h.bitR);
    // brązowe tarczki (bubbles) na uprzęży
    for (const dz of [-0.24, 0.18]) for (const s of [-1, 1]) m.add(m.body, ell(0.014, 0.034, 0.034, 6, 4), { metal: BRONZE }, c.x + s * 0.19, 0.83, HORSE_Z + dz);
  }
  reins(m, rein, v(0, YOKE_Y + 0.11, YOKE_Z), bits, LEATHER_DK);
  return m.finish('rydwan-shang');
}

/** Zwolnienie singletonów modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeRydwanShangBrazGeometries(): void {
  CACHE.dispose();
}

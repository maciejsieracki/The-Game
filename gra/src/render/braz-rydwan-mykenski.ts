/**
 * braz-rydwan-mykenski.ts — Rydwan mykeński (epoka Brązu, Grecja).
 * R-WEB-GRAFIKA-BRAZ-20261230-G4. units.json: dwa konie, załoga woźnica +
 * wojownik z włócznią.
 *
 * Wzorzec: rydwany z tabliczek w piśmie linearnym B i fresków z Tirynsu
 * i Pylos (LH III): DWA koła po 4 szprychy, „rydwan podwójny” z półokrągłymi
 * skrzydłami z tyłu (rama obciągnięta skórą bydlęcą), grzywy koni w pęczkach,
 * hełmy z kłów dzika, zbroja płytowa z Dendry, tarcza ósemkowa.
 * Przód = +Z (patrz braz-rydwany-g4-wspolne.ts).
 */
import * as THREE from 'three';
import {
  G3Model, ShapeCache, OWNER, OWNER_DK, box, cyl, ell, loft, plate, rbox, sweep, torus, tuft,
  type P3,
} from './kamien-ksztalty-g3';
import { crew, equid, pennant, reins, spear, spokedWheel, v, wall } from './braz-rydwany-g4-wspolne';

const CACHE = new ShapeCache();

const WOOD = 0x84572c, WOOD_DK = 0x4a2d16, CREAM = 0xeadcbc, RED = 0xa53225, HIDE = 0x74492a, HIDE_DK = 0x432a18;
const BRONZE = 0xcd9540, BRONZE_DK = 0x96692a, IVORY = 0xf4ebd2, LEATHER = 0x6e4527, LEATHER_DK = 0x3f2717;
const LINEN = 0xf0e8d4, LINEN_DK = 0xcbbd9a;
const SKIN = 0xc28457, SKIN_DK = 0x925f3b, LIP = 0x984c39, IRIS = 0x3f2614, HAIR = 0x24140a;

const WHEEL_R = 0.36, WHEEL_X = 0.62, AXLE_Z = -0.42, FLOOR = 0.45, HORSE_Z = 0.8, YOKE_Z = 0.97, YOKE_Y = 1.05;

const FRONT: readonly (readonly [number, number])[] = [[-0.46, -0.72], [-0.46, -0.4], [-0.455, -0.14], [-0.38, -0.015], [-0.2, 0.05], [0, 0.07], [0.2, 0.05], [0.38, -0.015], [0.455, -0.14], [0.46, -0.4], [0.46, -0.72]];
const FRONT_TOP: readonly number[] = [0.82, 0.84, 0.95, 1.05, 1.1, 1.12, 1.1, 1.05, 0.95, 0.84, 0.82];

/** Półokrągłe skrzydło tylne (płaszczyzna boczna, x lokalne = ku tyłowi). */
const wing = (r: number): [number, number][] => Array.from({ length: 13 }, (_, i) => {
  const a = -Math.PI / 2 + (i / 12) * Math.PI;
  return [+(Math.cos(a) * r).toFixed(3), +(Math.sin(a) * r).toFixed(3)] as [number, number];
});

function car(m: G3Model): void {
  m.add(m.body, rbox(0.92, 0.06, 0.74, 0.026, 2), WOOD, 0, FLOOR - 0.035, -0.36);
  for (let i = 0; i < 7; i++) m.add(m.body, box(0.09, 0.012, 0.7), i % 2 ? LEATHER : LEATHER_DK, -0.375 + i * 0.125, FLOOR - 0.002, -0.36);
  m.rod(m.body, v(-WHEEL_X - 0.05, WHEEL_R, AXLE_Z), v(WHEEL_X + 0.05, WHEEL_R, AXLE_Z), 0.036, 0.036, WOOD_DK, 10);
  // skrzynia: kremowe płótno/skóra, czerwony pas, rama z giętego drewna
  m.add(m.body, wall(FRONT, FLOOR - 0.03, FRONT_TOP, 0.045), CREAM);
  const out = FRONT.map(([x, z]) => [+(x * 1.05).toFixed(3), +(-0.36 + (z + 0.36) * 1.05).toFixed(3)] as [number, number]);
  m.add(m.body, wall(out, FLOOR - 0.04, out.map(() => FLOOR + 0.07), 0.022), RED);
  m.add(m.body, wall(out, FLOOR + 0.26, out.map(() => FLOOR + 0.3), 0.016), RED);
  m.add(m.body, sweep(FRONT.map(([x, z], i) => [x, FRONT_TOP[i]! + 0.012, z] as P3), { w: 0.036, seg: 24, rad: 5 }), WOOD_DK);
  FRONT.forEach(([x, z], i) => {
    if (i % 2 === 0) m.rod(m.body, v(x * 1.06, FLOOR - 0.04, -0.36 + (z + 0.36) * 1.06), v(x * 1.06, FRONT_TOP[i]!, -0.36 + (z + 0.36) * 1.06), 0.022, 0.02, WOOD, 6);
    if (i % 2) m.add(m.body, ell(0.024, 0.024, 0.024, 8, 5), { metal: BRONZE }, x * 1.03, FRONT_TOP[i]! + 0.04, -0.36 + (z + 0.36) * 1.03);
  });
  // łaty skóry bydlęcej na bokach
  for (const s of [-1, 1]) {
    m.add(m.body, ell(0.012, 0.085, 0.11, 8, 5), HIDE, s * 0.483, 0.66, -0.55);
    m.add(m.body, ell(0.012, 0.055, 0.06, 8, 6), HIDE_DK, s * 0.484, 0.72, -0.24);
    m.add(m.body, ell(0.012, 0.04, 0.045, 8, 5), HIDE, s * 0.484, 0.55, -0.16);
    // skrzydła: półokrąg z tyłu, płótno gracza w środku, brązowa obręcz
    const g = m.group(m.body, s * 0.455, 0.68, -0.72, Math.PI / 2);
    m.add(g, plate(wing(0.25), 0.04, 0.008), CREAM);
    m.add(g, plate(wing(0.185), 0.062, 0.006), OWNER);
    m.add(g, plate(wing(0.085), 0.078, 0.004), OWNER_DK);
    m.add(g, sweep(wing(0.25).map(([x, y]) => [x, y, 0] as P3), { w: 0.03, seg: 16, rad: 5 }), WOOD_DK);
    m.add(g, ell(0.035, 0.035, 0.055, 10, 6), { metal: BRONZE }, 0.05, 0, 0);
    // wysoki pałąk poręczowy od przodu do skrzydła
    m.add(m.body, sweep([[s * 0.4, 1.05, -0.02], [s * 0.47, 1.14, -0.22], [s * 0.485, 1.06, -0.55], [s * 0.47, 0.93, -0.74]], { w: 0.022, seg: 12, rad: 5 }), WOOD_DK);
    m.rod(m.body, v(s * 0.47, 0.82, -0.42), v(s * 0.484, 1.1, -0.42), 0.016, 0.016, WOOD_DK, 6);
  }
  // płótno gracza na przodzie (po łuku)
  const front = out.slice(3, 8);
  m.add(m.body, wall(front, FLOOR + 0.34, front.map(() => FLOOR + 0.6), 0.022), OWNER);
  m.add(m.body, wall(front, FLOOR + 0.34, front.map(() => FLOOR + 0.37), 0.032), OWNER_DK);
  m.add(m.body, torus(0.062, 0.016, 3, 14), { metal: BRONZE }, 0, FLOOR + 0.47, 0.107);
  m.add(m.body, ell(0.038, 0.038, 0.022, 10, 6), { metal: BRONZE_DK }, 0, FLOOR + 0.47, 0.105);
  // dyszel z usztywnieniem
  m.add(m.body, sweep([[0, FLOOR - 0.09, -0.4], [0, FLOOR - 0.08, 0.1], [0, 0.55, 0.4], [0, 0.85, 0.66], [0, YOKE_Y - 0.01, YOKE_Z]], { w: 0.04, seg: 16, rad: 6 }), WOOD);
  m.add(m.body, sweep([[0, 1.11, 0.07], [0, 1.1, 0.42], [0, 0.98, 0.75]], { w: 0.018, seg: 10, rad: 5 }), WOOD_DK);
  for (const [y, z] of [[1.105, 0.24], [1.085, 0.48]] as [number, number][]) m.rod(m.body, v(0, y, z), v(0, y - 0.34, z + 0.02), 0.008, 0.008, LEATHER, 4);
}

/** Hełm z kłów dzika: skórzana czapa, rzędy łukowatych płytek, kita gracza. */
function tuskHelmet(m: G3Model, h: THREE.Group, plumeLen: number): void {
  m.add(h, loft([[0.1, 0.325, 0.296], [0.22, 0.322, 0.292], [0.32, 0.272, 0.245], [0.4, 0.17, 0.155], [0.44, 0.001, 0.001]], { n: 16, exp: 3, solid: true }), LEATHER);
  const rows: [number, number, number, number, number][] = [[0.165, 0.336, 0.306, 20, 0.34], [0.27, 0.312, 0.282, 17, -0.34], [0.36, 0.23, 0.208, 13, 0.34]];
  rows.forEach(([y, a, b, n, tilt]) => {
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2;
      const s = Math.sin(th), c = Math.cos(th);
      const k = Math.pow(Math.pow(Math.abs(s), 3) + Math.pow(Math.abs(c), 3), -1 / 3);
      const mesh = m.add(h, box(0.05, 0.082, 0.022), IVORY, +(s * k * a).toFixed(3), y, +(c * k * b).toFixed(3));
      mesh.rotation.set(y > 0.33 ? -0.55 : -0.16, th, tilt, 'YXZ');
    }
  });
  for (const [y, a, b] of [[0.22, 0.33, 0.3], [0.315, 0.28, 0.254]] as [number, number, number][]) {
    m.add(h, loft([[y - 0.009, a, b], [y + 0.009, a - 0.006, b - 0.006]], { n: 16, exp: 3, t: 0.02 }), LEATHER_DK);
  }
  // policzki i nakarczek
  for (const s of [-1, 1]) {
    m.add(h, rbox(0.055, 0.3, 0.2, 0.025, 2), LEATHER, s * 0.335, -0.06, -0.06);
    for (const y of [0.02, -0.08, -0.17]) m.add(h, rbox(0.022, 0.065, 0.19, 0.01, 2), IVORY, s * 0.366, y, -0.06);
  }
  m.add(h, rbox(0.52, 0.3, 0.07, 0.03, 2), LEATHER, 0, -0.03, -0.29);
  for (const y of [0.03, -0.09]) m.add(h, rbox(0.5, 0.06, 0.03, 0.012, 2), IVORY, 0, y, -0.322);
  // tulejka i kita z końskiego włosia w kolorze gracza
  m.add(h, cyl(0.022, 0.035, 0.09, 8), { metal: BRONZE }, 0, 0.47, 0);
  m.add(h, sweep([[0, 0.5, 0.02], [0, 0.5 + plumeLen * 0.55, -0.08], [0, 0.5 + plumeLen * 0.4, -0.27], [0, 0.5 - plumeLen * 0.25, -0.4]], { w: 0.055, t: 0.075, seg: 10, rad: 6, nrm: [0, 0.3, 1], taper: [0.45, 1, 0.85, 0.2] }), OWNER);
}

function driver(m: G3Model): THREE.Vector3 {
  const c = crew(m, {
    x: 0.2, z: -0.22, floor: FLOOR, s: 0.79,
    skin: SKIN, skinDk: SKIN_DK, lip: LIP, iris: IRIS, brow: HAIR,
    handL: [0.2, 1.17, 0.42], handR: [-0.13, 1.17, 0.42], bare: false,
    dress: (d) => {
      m.add(d, loft([[0.56, 0.305, 0.238], [0.8, 0.29, 0.21], [0.98, 0.285, 0.19], [1.2, 0.342, 0.2], [1.34, 0.33, 0.19], [1.4, 0.2, 0.14]], { n: 18, exp: 3.2, t: 0.03 }), LINEN);
      m.add(d, loft([[0.54, 0.314, 0.247], [0.6, 0.31, 0.243]], { n: 18, exp: 3.2, t: 0.02 }), RED);
      m.add(d, loft([[0.93, 0.298, 0.202], [1.02, 0.298, 0.204]], { n: 16, exp: 3 }), OWNER);
      m.add(d, loft([[1.345, 0.29, 0.182], [1.4, 0.21, 0.15]], { n: 16, exp: 3, t: 0.03 }), RED);
    },
    head: (h) => tuskHelmet(m, h, 0.2),
  });
  return c.world(v(0.03, 1.17, 0.46));
}

/** Zbroja z Dendry: płytowy kirys, wielkie naramienniki, kołnierz, segmentowana spódnica. */
function dendra(m: G3Model, d: THREE.Group): void {
  m.add(d, loft([[0.95, 0.02, 0.02], [0.96, 0.3, 0.2], [1.1, 0.328, 0.214], [1.26, 0.358, 0.214], [1.35, 0.34, 0.196], [1.41, 0.02, 0.02]], { n: 16, exp: 3.2, solid: true }), { metal: BRONZE });
  m.add(d, loft([[1.085, 0.338, 0.224], [1.105, 0.34, 0.226]], { n: 16, exp: 3.2, t: 0.016 }), { metal: BRONZE_DK });
  ([[0.8, 0.99, 0.308, 0.228], [0.66, 0.84, 0.338, 0.26], [0.52, 0.7, 0.366, 0.29]] as [number, number, number, number][]).forEach(([y0, y1, a, b]) => {
    m.add(d, loft([[y0, a, b], [y1, a - 0.035, b - 0.035]], { n: 18, exp: 2.9, t: 0.03 }), { metal: BRONZE });
    m.add(d, loft([[y0 - 0.008, a + 0.008, b + 0.008], [y0 + 0.02, a, b]], { n: 18, exp: 2.9, t: 0.02 }), LEATHER_DK);
  });
  m.add(d, loft([[0.95, 0.318, 0.222], [1.0, 0.316, 0.222]], { n: 16, exp: 3 }), OWNER);
  // wysoki kołnierz-obojczyk: niski z przodu, wysoki z tyłu
  const ring: [number, number][] = Array.from({ length: 17 }, (_, i) => {
    const th = (i / 16) * Math.PI * 2;
    return [+(Math.sin(th) * 0.335).toFixed(3), +(Math.cos(th) * 0.27).toFixed(3)] as [number, number];
  });
  m.add(d, wall(ring, 1.33, ring.map((_, i) => +(1.49 - 0.085 * Math.cos((i / 16) * Math.PI * 2)).toFixed(3)), 0.035), { metal: BRONZE });
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      m.add(d, rbox(0.25 - k * 0.018, 0.075, 0.4 - k * 0.035, 0.035, 2), { metal: k % 2 ? BRONZE_DK : BRONZE }, s * (0.39 + k * 0.035), 1.36 - k * 0.07, 0, 0, 0, s * -0.42);
    }
    m.add(d, ell(0.03, 0.03, 0.02, 8, 5), { metal: IVORY }, s * 0.2, 1.27, 0.228);
  }
  m.add(d, ell(0.075, 0.075, 0.03, 9, 5), { metal: BRONZE_DK }, 0, 1.19, 0.212);
}

function warrior(m: G3Model): void {
  const grip: P3 = [-0.5, 1.28, 0.27];
  const c = crew(m, {
    x: -0.21, z: -0.48, floor: FLOOR, s: 0.82, ry: 0.1,
    skin: SKIN, skinDk: SKIN_DK, lip: LIP, iris: IRIS, brow: HAIR,
    handR: grip, handL: [0.3, 1.14, 0.38], bare: false,
    axisR: [0, 1, 0.08], axisL: [1, 0, 0],
    poleR: [-0.8, -0.5, -0.4], poleL: [0.9, -0.5, -0.2],
    dress: (d) => dendra(m, d),
    head: (h) => {
      tuskHelmet(m, h, 0.34);
      for (let i = -2; i <= 2; i++) m.add(h, tuft(0.12, 0.052, 0.55, 4), HAIR, i * 0.065, -0.23, 0.262 - Math.abs(i) * 0.012, -0.1, 0, i * 0.08);
    },
  });
  const gw = c.world(v(...grip));
  const dir = c.dir(v(0, 1, 0.08));
  spear(m, gw.clone().addScaledVector(dir, -0.82), gw.clone().addScaledVector(dir, 1.02), WOOD, BRONZE, 0.3);
  m.aim(m.body, tuft(0.16, 0.05, 0.7), OWNER, gw.clone().addScaledVector(dir, 0.96), dir);
}

/** Tarcza ósemkowa na zewnątrz prawej burty (+X). */
function figureEightShield(m: G3Model): void {
  const shape: [number, number][] = [
    [0, 0.41], [0.11, 0.385], [0.175, 0.3], [0.18, 0.2], [0.115, 0.075], [0.095, 0], [0.14, -0.08],
    [0.215, -0.2], [0.21, -0.31], [0.13, -0.4], [0, -0.435], [-0.13, -0.4], [-0.21, -0.31], [-0.215, -0.2],
    [-0.14, -0.08], [-0.095, 0], [-0.115, 0.075], [-0.18, 0.2], [-0.175, 0.3], [-0.11, 0.385],
  ];
  const g = m.group(m.body, 0.54, 0.79, -0.3, Math.PI / 2, 0, -0.08);
  m.add(g, plate(shape, 0.042, 0.014), CREAM);
  m.add(g, sweep(shape.map(([x, y]) => [x, y, 0] as P3), { w: 0.026, seg: 24, rad: 5, closed: true }), { metal: BRONZE });
  for (const [x, y, rx, ry] of [[-0.07, 0.27, 0.06, 0.075], [0.08, 0.18, 0.045, 0.05], [0.07, -0.21, 0.085, 0.07], [-0.09, -0.3, 0.06, 0.055], [-0.05, -0.12, 0.035, 0.04]] as [number, number, number, number][]) {
    m.add(g, ell(rx, ry, 0.012, 7, 4), HIDE, x, y, 0.035);
  }
  m.add(g, rbox(0.03, 0.66, 0.02, 0.01, 2), WOOD_DK, 0, -0.01, 0.042);
  m.add(g, ell(0.04, 0.04, 0.03, 10, 6), { metal: BRONZE }, 0, 0, 0.055);
}

export function buildRydwanMykenskiBraz(ownerColor_: number): THREE.Group {
  const m = new G3Model(CACHE, ownerColor_);
  for (const s of [-1, 1]) {
    spokedWheel(m, s * WHEEL_X, AXLE_Z, { R: WHEEL_R, spokes: 4, rim: WOOD, tire: LEATHER_DK, spoke: WOOD, hub: WOOD_DK, cap: BRONZE, rw: 0.042, sw: 0.034 }, s * 0.18 + 0.1);
  }
  car(m);
  const rein = driver(m);
  warrior(m);
  figureEightShield(m);
  pennant(m, -0.42, -0.76, FLOOR, 2.0, WOOD, BRONZE);
  m.add(m.body, sweep([[-0.43, YOKE_Y + 0.07, YOKE_Z], [-0.25, YOKE_Y - 0.01, YOKE_Z], [0, YOKE_Y + 0.02, YOKE_Z], [0.25, YOKE_Y - 0.01, YOKE_Z], [0.43, YOKE_Y + 0.07, YOKE_Z]], { w: 0.038, seg: 12, rad: 5 }), WOOD_DK);
  for (const s of [-1, 1]) m.add(m.body, ell(0.036, 0.036, 0.036, 8, 6), { metal: BRONZE }, s * 0.44, YOKE_Y + 0.078, YOKE_Z);
  const coats = [
    { x: 0.25, body: 0x86491f, belly: 0xa96c3a, dk: 0x542c12, muzzle: 0x2f1d12, mane: 0x1f120a },
    { x: -0.25, body: 0xc4bcae, belly: 0xddd7ca, dk: 0x8d857a, muzzle: 0x6e655c, mane: 0x4e4741 },
  ];
  const bits: THREE.Vector3[] = [];
  for (const c of coats) {
    const h = equid(m, { ...c, z: HORSE_Z, s: 1.02, knots: true, strap: LEATHER_DK, metal: BRONZE, step: c.x > 0 ? [-0.03, 0.1, 0.05, -0.05] : [0.11, -0.02, -0.06, 0.04] });
    bits.push(h.bitL, h.bitR);
    // brązowe tarczki na uzdach
    for (const b of [h.bitL, h.bitR]) m.add(m.body, ell(0.014, 0.032, 0.032, 8, 5), { metal: BRONZE }, b.x, b.y + 0.02, b.z - 0.02);
  }
  reins(m, rein, v(0, YOKE_Y + 0.09, YOKE_Z), bits, LEATHER_DK);
  return m.finish('rydwan-mykenski');
}

/** Zwolnienie singletonów modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeRydwanMykenskiBrazGeometries(): void {
  CACHE.dispose();
}

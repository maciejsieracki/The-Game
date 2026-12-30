/**
 * braz-rydwan-egipski.ts — Rydwan egipski (epoka Brązu, Egipt).
 * R-WEB-GRAFIKA-BRAZ-20261230-G4. units.json: załoga woźnica + łucznik,
 * atak dystansowy 10, 14 strzał, najwyższy ruch w partii.
 *
 * Wzorzec: rydwany Tutanchamona i malowidła tebańskie (Nowe Państwo):
 * lekka skrzynia z giętego drewna z przodem w kształcie litery D i otwartym
 * tyłem, DWA koła po 6 szprych, oś przy samym tyle podłogi, dwa smukłe konie
 * z pióropuszami, kołczan i futerał na łuk przypięte skośnie do burt,
 * pasiaste nakrycia nemes, łuk kompozytowy.
 * Przód = +Z (patrz braz-rydwany-g4-wspolne.ts).
 */
import * as THREE from 'three';
import {
  G3Model, ShapeCache, OWNER, OWNER_DK, box, cyl, ell, loft, onTorso, plate, rbox, sweep, torus,
  type P3, type Torso,
} from './kamien-ksztalty-g3';
import { crew, equid, pennant, r3, reins, spokedWheel, v, wall } from './braz-rydwany-g4-wspolne';

const CACHE = new ShapeCache();

const WOOD = 0x8a5a30, WOOD_DK = 0x4f3018, LINEN = 0xf2e9d2, LINEN_DK = 0xcdbf9c;
const GOLD = 0xe2b23e, GOLD_DK = 0xb4832a, LAPIS = 0x2455a8, RED = 0xab3427;
const BRONZE = 0xc99040, LEATHER = 0x7a4f2b, LEATHER_DK = 0x46291a;
const SKIN = 0xb87446, SKIN_DK = 0x8a5030, LIP = 0x8e4430, IRIS = 0x3c2210, BROW = 0x140c08;

const WHEEL_R = 0.36, WHEEL_X = 0.6, AXLE_Z = -0.6, FLOOR = 0.44, HORSE_Z = 0.78, YOKE_Z = 0.95, YOKE_Y = 1.05;

/** Obrys burty w kształcie litery D (tył otwarty) i wysokości górnej krawędzi. */
const D_PATH: readonly (readonly [number, number])[] = [
  [-0.47, -0.64], [-0.475, -0.42], [-0.45, -0.22], [-0.37, -0.07], [-0.22, 0.025], [0, 0.06],
  [0.22, 0.025], [0.37, -0.07], [0.45, -0.22], [0.475, -0.42], [0.47, -0.64],
];
const D_TOP: readonly number[] = [0.66, 0.76, 0.93, 1.05, 1.11, 1.13, 1.11, 1.05, 0.93, 0.76, 0.66];

function car(m: G3Model): void {
  // podłoga: rama i plecionka z rzemieni
  m.add(m.body, rbox(0.94, 0.055, 0.58, 0.025, 2), WOOD, 0, FLOOR - 0.035, -0.37);
  for (let i = 0; i < 8; i++) m.add(m.body, box(0.05, 0.012, 0.54), i % 2 ? LEATHER : LEATHER_DK, -0.385 + i * 0.11, FLOOR - 0.004, -0.37);
  // burta D: poszycie, pas czerwony i niebieski, złocona listwa
  const out = (k: number): [number, number][] => D_PATH.map(([x, z]) => [+(x * k).toFixed(3), +(-0.37 + (z + 0.37) * k).toFixed(3)]);
  m.add(m.body, wall(D_PATH, FLOOR - 0.03, D_TOP, 0.04), LINEN);
  m.add(m.body, wall(out(1.045), FLOOR - 0.04, D_PATH.map(() => FLOOR + 0.04), 0.022), { metal: GOLD_DK });
  m.add(m.body, wall(out(1.04), FLOOR + 0.05, D_PATH.map(() => FLOOR + 0.11), 0.016), RED);
  m.add(m.body, wall(out(1.04), FLOOR + 0.12, D_PATH.map(() => FLOOR + 0.2), 0.016), LAPIS);
  m.add(m.body, sweep(D_PATH.map(([x, z], i) => [x, D_TOP[i]! + 0.012, z] as P3), { w: 0.034, t: 0.034, seg: 24, rad: 5 }), { metal: GOLD });
  // słupki pod listwą i zygzak złoceń
  D_PATH.forEach(([x, z], i) => {
    if (i % 2) return;
    m.add(m.body, box(0.03, +(D_TOP[i]! - FLOOR).toFixed(3), 0.03), WOOD, +(x * 1.05).toFixed(3), +((D_TOP[i]! + FLOOR) / 2).toFixed(3), +(-0.37 + (z + 0.37) * 1.05).toFixed(3));
    m.add(m.body, ell(0.026, 0.026, 0.026, 8, 5), { metal: GOLD }, x, D_TOP[i]! + 0.045, z);
  });
  // płachta w kolorze gracza na przodzie (po łuku) z frędzlami i tarczą słoneczną
  const front = out(1.075).slice(3, 8);
  m.add(m.body, wall(front, FLOOR + 0.23, front.map(() => FLOOR + 0.55), 0.022), OWNER);
  m.add(m.body, wall(out(1.09).slice(3, 8), FLOOR + 0.23, front.map(() => FLOOR + 0.265), 0.014), OWNER_DK);
  m.add(m.body, cyl(0.085, 0.085, 0.024, 14), { metal: GOLD }, 0, FLOOR + 0.4, 0.1, Math.PI / 2);
  m.add(m.body, torus(0.098, 0.012, 3, 16), RED, 0, FLOOR + 0.4, 0.105);
  for (const s of [-1, 1]) {
    // skrzydła słoneczne po bokach tarczy
    m.add(m.body, plate([[0, -0.015], [0.19, 0.005], [0.2, 0.05], [0, 0.03]].map(([x, y]) => [x! * s, y!] as [number, number]), 0.012, 0.002), { metal: GOLD }, s * 0.09, FLOOR + 0.39, 0.1 - 0.015, 0, s * 0.3);
    // panele gracza na bokach
    m.add(m.body, rbox(0.018, 0.16, 0.2, 0.007, 2), OWNER, s * 0.502, FLOOR + 0.33, -0.36);
    m.add(m.body, rbox(0.02, 0.025, 0.21, 0.006), { metal: GOLD }, s * 0.503, FLOOR + 0.42, -0.36);
  }
  // kołczan po stronie +X, futerał na łuk po −X (skośnie)
  const qa = v(0.545, 0.5, -0.5), qb = v(0.565, 1.02, -0.12);
  const qd = qb.clone().sub(qa).normalize();
  m.rod(m.body, qa, qb, 0.05, 0.065, RED, 12);
  for (const k of [0.05, 0.55, 0.96]) m.aim(m.body, cyl(0.07, 0.07, 0.035, 12, true), { metal: GOLD }, qa.clone().lerp(qb, k), qd);
  for (const [dx, dz, l] of [[-0.02, 0.02, 0.13], [0.015, -0.015, 0.17], [0.035, 0.025, 0.11], [-0.01, -0.03, 0.15]] as [number, number, number][]) {
    const a = qb.clone().add(v(dx, 0, dz)), b = a.clone().addScaledVector(qd, l);
    m.rod(m.body, a, b, 0.008, 0.008, LINEN_DK, 5);
    m.aim(m.body, plate([[0, -0.05], [0.03, -0.02], [0.026, 0.05], [0, 0.03], [-0.026, 0.05], [-0.03, -0.02]], 0.008, 0), OWNER, b, qd);
  }
  const ba = v(-0.535, 0.55, -0.55), bb = v(-0.55, 1.0, -0.1);
  m.add(m.body, sweep([r3(ba), r3(ba.clone().lerp(bb, 0.35).add(v(-0.01, -0.02, 0.03))), r3(bb)], { w: 0.03, t: 0.085, seg: 10, rad: 8, nrm: [0, 0.7, -0.7], taper: [0.6, 1.1, 0.55] }), LAPIS);
  m.aim(m.body, cyl(0.035, 0.035, 0.05, 8), { metal: GOLD }, bb, bb.clone().sub(ba));
  // oś, dyszel wygięty ku jarzmu, wsporniki
  m.rod(m.body, v(-WHEEL_X - 0.05, WHEEL_R, AXLE_Z), v(WHEEL_X + 0.05, WHEEL_R, AXLE_Z), 0.032, 0.032, WOOD_DK, 10);
  m.add(m.body, sweep([[0, FLOOR - 0.08, -0.6], [0, FLOOR - 0.09, 0.05], [0, 0.5, 0.36], [0, 0.82, 0.62], [0, YOKE_Y - 0.02, YOKE_Z]], { w: 0.038, t: 0.038, seg: 16, rad: 6 }), WOOD);
  m.add(m.body, sweep([[0, 1.13, 0.05], [0, 1.1, 0.4], [0, 0.95, 0.72]], { w: 0.014, seg: 10, rad: 5 }), LEATHER);
}

function yoke(m: G3Model): void {
  m.add(m.body, sweep([[-0.42, YOKE_Y + 0.06, YOKE_Z], [-0.25, YOKE_Y - 0.01, YOKE_Z], [0, YOKE_Y + 0.02, YOKE_Z], [0.25, YOKE_Y - 0.01, YOKE_Z], [0.42, YOKE_Y + 0.06, YOKE_Z]], { w: 0.036, seg: 12, rad: 5 }), WOOD);
  for (const s of [-1, 1]) {
    m.add(m.body, ell(0.036, 0.036, 0.036, 8, 6), { metal: GOLD }, s * 0.43, YOKE_Y + 0.068, YOKE_Z);
    m.add(m.body, torus(0.026, 0.008, 3, 8), { metal: GOLD }, s * 0.1, YOKE_Y + 0.055, YOKE_Z, 0, Math.PI / 2);
  }
}

/** Nemes: złocista chusta w niebieskie pasy z opadającymi połami. */
function nemes(m: G3Model, h: THREE.Group): void {
  m.add(h, loft([[0.13, 0.33, 0.3], [0.22, 0.328, 0.296], [0.29, 0.282, 0.254], [0.345, 0.2, 0.18], [0.38, 0.1, 0.09], [0.39, 0.001, 0.001]], { n: 18, exp: 2.6, solid: true }), GOLD);
  m.add(h, loft([[0.2, 0.338, 0.306], [0.232, 0.33, 0.298]], { n: 18, exp: 2.6, t: 0.022 }), LAPIS);
  // pasy od czoła przez czubek na kark
  for (const [x, k] of [[-0.17, 0.82], [0, 1], [0.17, 0.82]] as [number, number][]) {
    m.add(h, sweep([[x, 0.16, 0.296 * k + 0.012], [x, 0.29 * k + 0.012, 0.258 * k], [x, 0.385 * k + 0.012, 0], [x, 0.29 * k + 0.012, -0.258 * k], [x, 0.16, -0.296 * k - 0.012]], { w: 0.03, t: 0.011, seg: 10, rad: 4, nrm: [0, 1, 0] }), LAPIS);
  }
  m.add(h, loft([[0.115, 0.318, 0.29], [0.155, 0.318, 0.29]], { n: 18, exp: 4, t: 0.02 }), { metal: GOLD_DK });
  for (const s of [-1, 1]) {
    m.add(h, rbox(0.07, 0.46, 0.2, 0.028, 2), GOLD, s * 0.35, -0.08, -0.06, 0, 0, s * 0.08);
    for (const y of [0.05, -0.09, -0.23]) m.add(h, box(0.078, 0.045, 0.205), LAPIS, s * (0.35 + (0.05 - y) * 0.08), y, -0.06);
    m.add(h, rbox(0.11, 0.25, 0.045, 0.018, 2), GOLD, s * 0.23, -0.39, 0.165, -0.12);
    for (const y of [-0.33, -0.41, -0.49]) m.add(h, box(0.115, 0.03, 0.05), LAPIS, s * 0.23, y, 0.166 - (y + 0.39) * 0.12, -0.12);
  }
  m.add(h, rbox(0.56, 0.42, 0.075, 0.035, 2), GOLD, 0, -0.08, -0.29);
  for (const y of [0.04, -0.1, -0.22]) m.add(h, box(0.565, 0.042, 0.08), LAPIS, 0, y, -0.292);
}

/** Szendyt z plisami, przednim fartuchem i pasem w kolorze gracza. */
function shendyt(m: G3Model, d: THREE.Group): void {
  m.add(d, loft([[0.56, 0.3, 0.238], [0.76, 0.29, 0.213], [0.975, 0.278, 0.188]], { n: 30, exp: 2.8, fold: 10, amp: 0.03 }), LINEN);
  m.add(d, rbox(0.15, 0.36, 0.028, 0.012, 2), { metal: GOLD }, 0, 0.75, 0.228, -0.08);
  m.add(d, box(0.11, 0.05, 0.012), LAPIS, 0, 0.66, 0.254, -0.08);
  m.add(d, box(0.11, 0.05, 0.012), RED, 0, 0.78, 0.243, -0.08);
  m.add(d, loft([[0.92, 0.29, 0.2], [1.01, 0.29, 0.198]], { n: 16, exp: 3 }), OWNER);
}

/** Szeroki kołnierz usech: pierścienie lazuru, złota i czerwieni. */
function collar(m: G3Model, d: THREE.Group): void {
  m.add(d, loft([[1.27, 0.335, 0.214], [1.34, 0.318, 0.202], [1.42, 0.14, 0.125]], { n: 18, exp: 3, t: 0.04 }), LAPIS);
  m.add(d, loft([[1.262, 0.342, 0.221], [1.29, 0.338, 0.218]], { n: 18, exp: 3, t: 0.02 }), { metal: GOLD });
  m.add(d, loft([[1.34, 0.322, 0.206], [1.362, 0.292, 0.19]], { n: 18, exp: 3, t: 0.02 }), RED);
}

/** Pancerz łuskowy łucznika: kaftan i rzędy brązowych łusek. */
const ARMOR: Torso = [[0.95, 0.29, 0.192], [1.1, 0.322, 0.205], [1.25, 0.35, 0.205], [1.34, 0.337, 0.193], [1.39, 0.262, 0.16]];
function scaleArmor(m: G3Model, d: THREE.Group): void {
  m.add(d, loft([[0.93, 0.02, 0.02], ...ARMOR.map((r) => [r[0], r[1], r[2]] as [number, number, number]), [1.41, 0.02, 0.02]], { n: 16, exp: 3.2, solid: true }), LEATHER);
  for (let row = 0; row < 4; row++) {
    const y = 0.99 + row * 0.075;
    for (const side of [1, -1] as const) {
      for (let i = 0; i < 6; i++) {
        const x = -0.225 + i * 0.09 + (row % 2) * 0.02 - 0.01;
        m.add(d, rbox(0.082, 0.085, 0.022, 0.008), { metal: (row + i) % 2 ? BRONZE : GOLD_DK }, ...onTorso(ARMOR, x, y, side, 0.008));
      }
    }
  }
}

function driver(m: G3Model): THREE.Vector3 {
  const c = crew(m, {
    x: 0.21, z: -0.27, floor: FLOOR, s: 0.8,
    skin: SKIN, skinDk: SKIN_DK, lip: LIP, iris: IRIS, brow: BROW,
    handL: [0.19, 1.13, 0.43], handR: [-0.13, 1.13, 0.43],
    dress: (d) => {
      shendyt(m, d);
      collar(m, d);
      m.add(d, sweep([onTorso(ARMOR, -0.22, 0.98, 1, -0.002), onTorso(ARMOR, 0, 1.13, 1, -0.002), onTorso(ARMOR, 0.2, 1.3, 1, -0.004)], { w: 0.04, t: 0.012, seg: 10, rad: 5, nrm: [0, 0, 1] }), OWNER);
    },
    head: (h) => nemes(m, h),
  });
  return c.world(v(0.03, 1.13, 0.46));
}

function archer(m: G3Model): void {
  const grip: P3 = [0.04, 1.47, 0.53], draw: P3 = [-0.17, 1.55, 0.13];
  const c = crew(m, {
    x: -0.23, z: -0.43, floor: FLOOR, s: 0.8, ry: -0.2,
    skin: SKIN, skinDk: SKIN_DK, lip: LIP, iris: IRIS, brow: BROW,
    handL: grip, handR: draw, bare: false,
    axisL: [0, 1, 0], axisR: [0, 1, 0], poleL: [0.6, -0.8, -0.1], poleR: [-0.9, 0.05, -0.5],
    dress: (d) => {
      shendyt(m, d);
      scaleArmor(m, d);
      collar(m, d);
    },
    head: (h) => nemes(m, h),
  });
  // łuk kompozytowy, cięciwa i strzała (w układzie modelu)
  const at = (x: number, y: number, z: number): P3 => r3(c.world(v(grip[0] + x, grip[1] + y, grip[2] + z)));
  m.add(m.body, sweep([at(0, -0.6, -0.07), at(0, -0.5, -0.12), at(0, -0.3, 0.02), at(0, -0.08, 0), at(0, 0.08, 0), at(0, 0.3, 0.02), at(0, 0.5, -0.12), at(0, 0.6, -0.07)], { w: 0.027, t: 0.022, seg: 22, rad: 5, taper: [0.45, 0.7, 1, 1.15, 1.15, 1, 0.7, 0.45] }), WOOD_DK);
  for (const y of [-0.13, 0.13]) m.add(m.body, torus(0.026, 0.008, 3, 8), { metal: GOLD }, ...at(0, y, 0.008), Math.PI / 2);
  const nock = r3(c.world(v(draw[0] + 0.02, draw[1] - 0.02, draw[2] + 0.04)));
  m.add(m.body, sweep([at(0, -0.58, -0.08), nock, at(0, 0.58, -0.08)], { w: 0.006, seg: 12, rad: 4, poly: true }), LINEN);
  const a = new THREE.Vector3(...nock), b = c.world(v(grip[0] + 0.025, grip[1] + 0.02, grip[2] + 0.19));
  const dir = b.clone().sub(a).normalize();
  m.rod(m.body, a, b, 0.012, 0.012, LINEN_DK, 6);
  m.aim(m.body, cyl(0.001, 0.035, 0.09, 6), { metal: BRONZE }, b.clone().addScaledVector(dir, 0.04), dir);
  m.aim(m.body, plate([[0, -0.01], [0.035, -0.04], [0.035, 0.07], [0, 0.1], [-0.035, 0.07], [-0.035, -0.04]], 0.008, 0), OWNER, a.clone().addScaledVector(dir, 0.08), dir);
}

export function buildRydwanEgipskiBraz(ownerColor_: number): THREE.Group {
  const m = new G3Model(CACHE, ownerColor_);
  for (const s of [-1, 1]) {
    spokedWheel(m, s * WHEEL_X, AXLE_Z, { R: WHEEL_R, spokes: 6, rim: WOOD, tire: LEATHER_DK, spoke: WOOD, hub: WOOD_DK, cap: GOLD, rw: 0.032, sw: 0.026 }, s * 0.3);
  }
  car(m);
  const rein = driver(m);
  archer(m);
  pennant(m, 0.4, -0.66, FLOOR, 1.95, WOOD, GOLD);
  yoke(m);
  const coats = [
    { x: 0.25, body: 0xa8622e, belly: 0xc68a52, dk: 0x6a3a1c, muzzle: 0x4a2a18, mane: 0x3b1f10 },
    { x: -0.25, body: 0x6e3f22, belly: 0x93603a, dk: 0x44240f, muzzle: 0x2e1a10, mane: 0x1c100a },
  ];
  const bits: THREE.Vector3[] = [];
  for (const c of coats) {
    const h = equid(m, { ...c, z: HORSE_Z, s: 1, plume: true, strap: RED, metal: GOLD, step: c.x > 0 ? [0.11, -0.03, -0.06, 0.04] : [-0.02, 0.1, 0.05, -0.05] });
    bits.push(h.bitL, h.bitR);
  }
  reins(m, rein, v(0, YOKE_Y + 0.08, YOKE_Z), bits, LEATHER_DK);
  return m.finish('rydwan-egipski');
}

/** Zwolnienie singletonów modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeRydwanEgipskiBrazGeometries(): void {
  CACHE.dispose();
}

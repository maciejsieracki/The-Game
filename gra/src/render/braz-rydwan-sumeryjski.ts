/**
 * braz-rydwan-sumeryjski.ts — Rydwan sumeryjski (epoka Brązu, Sumer).
 * R-WEB-GRAFIKA-BRAZ-20261230-G4. units.json: ciężki rydwan bojowy o silnym
 * uderzeniu („Specjalna”, droższy i mocniejszy od Rydwanu konnego).
 *
 * Wzorzec: Sztandar z Ur, panel „Wojna” (ok. 2600–2500 p.n.e.): wóz na
 * CZTERECH pełnych kołach z wysokim przodem, kołczan z oszczepami z przodu,
 * zaprzęg CZTERECH onagrów obok siebie, załoga woźnica + wojownik
 * z oszczepem w miedzianych hełmach, płaszcze z guzami i spódnice kaunakes.
 * Od „Rydwanu (woły)” odróżniają go: 4 onagry zamiast 2 wołów, dwóch ludzi
 * w hełmach, spiczasty przód.  Przód = +Z.
 */
import * as THREE from 'three';
import {
  G3Model, ShapeCache, OWNER, OWNER_DK, box, cyl, ell, loft, plate, rbox, sweep, torus, tuft,
  type P3,
} from './kamien-ksztalty-g3';
import { crew, equid, pennant, r3, reins, spear, v, wall } from './braz-rydwany-g4-wspolne';

const CACHE = new ShapeCache();

const WOOD = 0x86592f, WOOD_LT = 0xa97a44, WOOD_DK = 0x4c2f18;
const HIDE = 0x9a6236, HIDE_DK = 0x6b3f20, WICKER = 0xc7a062;
const BRONZE = 0xc58a3c, COPPER = 0xc0703c, LEATHER = 0x74492a, LEATHER_DK = 0x42281a;
const WOOL = 0xe8dcb6, WOOL_DK = 0xc0a672, CLOAK = 0x8d5b36, SPOT = 0x40261a;
const SKIN = 0xc48a57, SKIN_DK = 0x97633a, LIP = 0x99503a, IRIS = 0x42260f, BEARD = 0x1d130c;

const WHEEL_R = 0.27, WHEEL_X = 0.55, FLOOR = 0.4, ONAGER_S = 0.86, ONAGER_Z = 0.8, YOKE_Z = 0.95, YOKE_Y = 0.91;
const AXLES: readonly number[] = [-0.66, -0.08];

/** Pełne koło z trzech desek, łaty z nitami, skórzana obręcz. */
function solidWheel(m: G3Model, x: number, z: number, spin: number): void {
  const side = x > 0 ? 1 : -1;
  const g = m.group(m.body, x, WHEEL_R, z, 0, spin);
  const R = WHEEL_R;
  m.add(g, cyl(R - 0.035, R - 0.035, 0.08, 16), WOOD_LT, 0, 0, 0, 0, 0, Math.PI / 2);
  m.add(g, torus(R - 0.038, 0.038, 4, 18), LEATHER_DK, 0, 0, 0, 0, Math.PI / 2);
  for (const y of [-0.075, 0.075]) m.add(g, box(0.09, 0.014, +(2 * Math.sqrt((R - 0.05) ** 2 - y * y)).toFixed(3)), WOOD_DK, 0, y, 0);
  for (const zz of [-0.115, 0.115]) {
    m.add(g, rbox(0.024, 0.25, 0.048, 0.011, 2), WOOD, side * 0.045, 0, zz);
    for (const y of [-0.095, 0.095]) m.add(g, ell(0.016, 0.016, 0.016, 6, 4), { metal: BRONZE }, side * 0.06, y, zz);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    m.add(g, box(0.022, 0.026, 0.026), { metal: COPPER }, side * 0.042, Math.cos(a) * (R - 0.012), Math.sin(a) * (R - 0.012), a);
  }
  m.add(g, cyl(0.075, 0.075, 0.15, 10), WOOD, side * 0.008, 0, 0, 0, 0, Math.PI / 2);
  m.add(g, torus(0.06, 0.018, 3, 10), { metal: BRONZE }, side * 0.082, 0, 0, 0, Math.PI / 2);
  m.add(g, ell(0.035, 0.04, 0.04, 8, 5), { metal: BRONZE }, side * 0.093, 0, 0);
}

/** Przód (łuk, spiczaste zwieńczenie) — punkty w planie i wysokości. */
const FRONT: readonly (readonly [number, number])[] = [[-0.42, 0.02], [-0.32, 0.07], [-0.17, 0.11], [0, 0.135], [0.17, 0.11], [0.32, 0.07], [0.42, 0.02]];
const FRONT_TOP: readonly number[] = [1.0, 1.07, 1.19, 1.36, 1.19, 1.07, 1.0];

function car(m: G3Model): void {
  // rama, deski, belki
  for (const s of [-1, 1]) m.add(m.body, rbox(0.08, 0.09, 1.0, 0.028, 2), WOOD_DK, s * 0.34, FLOOR - 0.08, -0.37);
  for (let i = 0; i < 6; i++) m.add(m.body, box(0.14, 0.06, 0.92), i % 2 ? WOOD_LT : WOOD, -0.36 + i * 0.144, FLOOR - 0.03, -0.37);
  for (const z of [-0.84, 0.09]) m.add(m.body, rbox(0.9, 0.085, 0.075, 0.026, 2), WOOD, 0, FLOOR - 0.035, z);
  for (const z of AXLES) m.rod(m.body, v(-WHEEL_X - 0.04, WHEEL_R, z), v(WHEEL_X + 0.04, WHEEL_R, z), 0.036, 0.036, WOOD_DK, 10);
  // wysoki przód: skóra na szkielecie, plecione pasy, listwa i guzy
  m.add(m.body, wall(FRONT, FLOOR - 0.04, FRONT_TOP, 0.055), HIDE);
  const out = FRONT.map(([x, z]) => [x, +(z + 0.026).toFixed(3)] as [number, number]);
  for (const y of [0.52, 0.66, 0.8]) m.add(m.body, wall(out, y, out.map(() => y + 0.035), 0.012), y === 0.66 ? WICKER : HIDE_DK);
  m.add(m.body, sweep(FRONT.map(([x, z], i) => [x, FRONT_TOP[i]! + 0.012, z] as P3), { w: 0.034, seg: 18, rad: 5 }), { metal: BRONZE });
  FRONT.forEach(([x, z], i) => {
    m.add(m.body, ell(0.03, 0.03, 0.03, 8, 5), { metal: COPPER }, x, FRONT_TOP[i]! + 0.045, z);
    if (i % 3 === 0) m.rod(m.body, v(x, FLOOR - 0.04, z), v(x, FRONT_TOP[i]! + 0.02, z), 0.03, 0.026, WOOD_DK, 7);
  });
  // chusta w kolorze gracza zwisająca z przodu, z frędzlami
  const mid = out.slice(2, 5).map(([x, z]) => [x * 1.25, z + 0.012] as [number, number]);
  m.add(m.body, wall(mid, 0.84, [1.16, 1.28, 1.16], 0.02), OWNER);
  m.add(m.body, wall(mid, 0.855, [0.885, 0.885, 0.885], 0.032), OWNER_DK);
  for (let i = 0; i < 9; i++) {
    const x = -0.2 + i * 0.05;
    m.add(m.body, rbox(0.022, 0.08, 0.016, 0.006), WOOL, x, 0.8, 0.178 - Math.abs(x) * 0.13);
  }
  m.add(m.body, plate([[0, -0.075], [0.06, 0], [0, 0.075], [-0.06, 0]], 0.016, 0.004), { metal: BRONZE }, 0, 1.04, 0.183);
  // niskie burty z desek, płachty gracza
  for (const s of [-1, 1]) {
    const side: [number, number][] = [[s * 0.43, -0.82], [s * 0.43, -0.45], [s * 0.43, -0.12], [s * 0.425, 0.02]];
    m.add(m.body, wall(side, FLOOR - 0.04, [0.64, 0.66, 0.74, 0.98], 0.045), WOOD);
    m.add(m.body, sweep(side.map(([x, z], i) => [x, [0.66, 0.68, 0.76, 0.99][i]!, z] as P3), { w: 0.03, seg: 9, rad: 5 }), LEATHER);
    m.add(m.body, rbox(0.022, 0.2, 0.42, 0.009, 2), OWNER, s * 0.465, 0.52, -0.42);
    for (const z of [-0.6, -0.24]) m.add(m.body, box(0.028, 0.205, 0.028), OWNER_DK, s * 0.467, 0.52, z);
    m.add(m.body, ell(0.018, 0.05, 0.05, 8, 5), { metal: COPPER }, s * 0.48, 0.53, -0.42);
    for (let i = 0; i < 8; i++) m.add(m.body, box(0.016, 0.06, 0.024), WOOL, s * 0.466, 0.39, -0.6 + i * 0.052);
  }
  // kołczan z oszczepami przy przednim rogu
  const qa = v(0.46, 0.55, 0.11), qb = v(0.49, 1.05, 0.12);
  const qd = qb.clone().sub(qa).normalize();
  m.rod(m.body, qa, qb, 0.064, 0.082, LEATHER, 12);
  for (const k of [0.05, 0.5, 0.96]) m.aim(m.body, cyl(0.087, 0.087, 0.042, 12, true), LEATHER_DK, qa.clone().lerp(qb, k), qd);
  for (const [dx, dz, l] of [[-0.035, 0.01, 0.42], [0.02, -0.02, 0.52], [0.035, 0.035, 0.36]] as [number, number, number][]) {
    const base = qb.clone().add(v(dx, 0, dz));
    spear(m, base.clone().addScaledVector(qd, -0.18), base.clone().addScaledVector(qd, l), WOOD_LT, BRONZE, 0.17);
  }
  // dyszel: z podłogi łukiem w górę do jarzma
  m.add(m.body, sweep([[0, FLOOR - 0.08, 0.06], [0, 0.45, 0.34], [0, 0.78, 0.66], [0, YOKE_Y + 0.01, YOKE_Z]], { w: 0.042, seg: 14, rad: 6 }), WOOD);
}

/** Miedziany hełm sumeryjski: kopuła, czubek, nakarczek i policzki. */
function helmet(m: G3Model, h: THREE.Group): void {
  m.add(h, loft([[0.1, 0.33, 0.298], [0.21, 0.33, 0.298], [0.29, 0.285, 0.258], [0.355, 0.18, 0.162], [0.385, 0.05, 0.05], [0.39, 0.001, 0.001]], { n: 18, exp: 3, solid: true }), { metal: COPPER });
  m.add(h, cyl(0.004, 0.05, 0.11, 8), { metal: BRONZE }, 0, 0.43, 0);
  m.add(h, loft([[0.095, 0.338, 0.306], [0.14, 0.338, 0.306]], { n: 18, exp: 3.4, t: 0.02 }), { metal: BRONZE });
  for (const s of [-1, 1]) {
    m.add(h, rbox(0.055, 0.34, 0.24, 0.025, 2), { metal: COPPER }, s * 0.33, -0.05, -0.08);
    m.add(h, ell(0.014, 0.014, 0.014, 6, 4), { metal: BRONZE }, s * 0.362, 0.02, -0.03);
    m.add(h, sweep([[s * 0.31, -0.2, 0.03], [s * 0.21, -0.3, 0.19], [0, -0.335, 0.25]], { w: 0.014, t: 0.008, seg: 5, rad: 4 }), LEATHER_DK);
  }
  m.add(h, rbox(0.52, 0.34, 0.065, 0.03, 2), { metal: COPPER }, 0, -0.04, -0.29);
}

/** Kaunakes: spódnica z trzech rzędów strzępków runa + pas w kolorze gracza. */
function kaunakes(m: G3Model, d: THREE.Group): void {
  m.add(d, loft([[0.5, 0.33, 0.258], [0.72, 0.312, 0.232], [0.96, 0.283, 0.19]], { n: 16, exp: 2.8 }), WOOL_DK);
  const at = (th: number, y: number): P3 => {
    const k2 = (y - 0.5) / 0.46;
    const a = 0.342 - 0.055 * k2, b = 0.27 - 0.075 * k2;
    const s = Math.sin(th), c = Math.cos(th);
    const k = Math.pow(Math.pow(Math.abs(s), 2.8) + Math.pow(Math.abs(c), 2.8), -1 / 2.8);
    return [+(s * k * a).toFixed(3), y, +(c * k * b).toFixed(3)];
  };
  ([[0.65, 12], [0.8, 11], [0.93, 10]] as [number, number][]).forEach(([y, n], t) => {
    for (let i = 0; i < n; i++) {
      const th = ((i + (t % 2) * 0.5) / n) * Math.PI * 2;
      const mesh = m.add(d, tuft(0.18, 0.085, 0.45, 4), t % 2 ? WOOL_DK : WOOL, ...at(th, y));
      mesh.rotation.set(-0.18, th, ((i * 7) % 5 - 2) * 0.04, 'YXZ');
    }
  });
  m.add(d, loft([[0.93, 0.296, 0.202], [1.02, 0.292, 0.2]], { n: 16, exp: 3 }), OWNER);
}

/** Płaszcz wojskowy z okrągłymi łatami (Sztandar z Ur), spięty na piersi. */
function cloak(m: G3Model, d: THREE.Group): void {
  const path: [number, number][] = [[-0.34, 0.1], [-0.37, -0.08], [-0.26, -0.23], [0, -0.265], [0.26, -0.23], [0.37, -0.08], [0.34, 0.1]];
  m.add(d, wall(path, 0.62, [1.34, 1.38, 1.4, 1.4, 1.4, 1.38, 1.34], 0.035), CLOAK);
  m.add(d, wall(path, 0.6, path.map(() => 0.65), 0.05), OWNER);
  for (const [x, y] of [[-0.16, 1.22], [0.06, 1.26], [0.2, 1.1], [-0.05, 1.07], [-0.22, 0.93], [0.09, 0.91], [-0.08, 0.77], [0.22, 0.78]] as [number, number][]) {
    m.add(d, ell(0.035, 0.035, 0.012, 6, 4), SPOT, x, y, -0.286 + Math.abs(x) * 0.12);
  }
  for (const s of [-1, 1]) for (const [y, z] of [[1.16, -0.04], [0.98, 0.03], [0.8, -0.07]] as [number, number][]) {
    m.add(d, ell(0.012, 0.035, 0.035, 6, 4), SPOT, s * 0.386, y, z);
  }
  // frędzle u dołu płaszcza
  for (let i = 0; i < 9; i++) {
    const x = -0.28 + i * 0.07;
    m.add(d, box(0.026, 0.075, 0.016), WOOL_DK, x, 0.565, -0.262 + Math.abs(x) * 0.16);
  }
  m.add(d, sweep([[-0.33, 1.34, 0.11], [-0.14, 1.3, 0.215], [0, 1.27, 0.225], [0.14, 1.3, 0.215], [0.33, 1.34, 0.11]], { w: 0.036, t: 0.018, seg: 9, rad: 4, nrm: [0, 0, 1] }), CLOAK);
  m.add(d, ell(0.045, 0.045, 0.025, 10, 6), { metal: BRONZE }, 0, 1.27, 0.245);
}

function driver(m: G3Model): THREE.Vector3 {
  const c = crew(m, {
    x: 0.08, z: -0.16, floor: FLOOR, s: 0.78,
    skin: SKIN, skinDk: SKIN_DK, lip: LIP, iris: IRIS, brow: BEARD,
    handL: [0.2, 1.22, 0.42], handR: [-0.16, 1.22, 0.42],
    dress: (d) => { kaunakes(m, d); cloak(m, d); },
    head: (h) => helmet(m, h),
  });
  return c.world(v(0.02, 1.22, 0.46));
}

function javelineer(m: G3Model): void {
  const grip: P3 = [-0.46, 1.72, 0.14];
  const c = crew(m, {
    x: -0.13, z: -0.6, floor: FLOOR, s: 0.82, ry: 0.22,
    skin: SKIN, skinDk: SKIN_DK, lip: LIP, iris: IRIS, brow: BEARD,
    handR: grip, handL: [0.4, 0.98, 0.2],
    axisR: [0.02, 0.28, 0.96], axisL: [0.2, 0.9, 0.35],
    poleR: [-0.8, -0.35, -0.5], poleL: [0.9, -0.3, -0.4],
    dress: (d) => { kaunakes(m, d); cloak(m, d); },
    head: (h) => {
      helmet(m, h);
      m.add(h, rbox(0.38, 0.17, 0.11, 0.05, 2), BEARD, 0, -0.27, 0.235);
      for (let i = -2; i <= 2; i++) m.add(h, tuft(0.15, 0.052, 0.55, 4), BEARD, i * 0.068, -0.3, 0.255 - Math.abs(i) * 0.014, -0.1, 0, i * 0.08);
      m.add(h, sweep([[-0.12, -0.165, 0.28], [0, -0.128, 0.305], [0.12, -0.165, 0.28]], { w: 0.022, seg: 10, rad: 5, taper: [0.3, 1, 0.3] }), BEARD);
    },
  });
  const gw = c.world(v(...grip));
  const dir = c.dir(v(0.02, 0.28, 0.96));
  spear(m, gw.clone().addScaledVector(dir, -0.7), gw.clone().addScaledVector(dir, 0.72), WOOD_LT, BRONZE);
}

export function buildRydwanSumeryjskiBraz(ownerColor_: number): THREE.Group {
  const m = new G3Model(CACHE, ownerColor_);
  AXLES.forEach((z, i) => {
    solidWheel(m, -WHEEL_X, z, i ? 0.5 : -0.3);
    solidWheel(m, WHEEL_X, z, i ? -0.55 : 0.25);
  });
  car(m);
  const rein = driver(m);
  javelineer(m);
  pennant(m, -0.37, -0.82, FLOOR - 0.05, 1.98, WOOD_LT, BRONZE);

  // jarzmo na dwóch środkowych onagrach, orczyki dla zewnętrznych
  m.add(m.body, sweep([[-0.34, YOKE_Y + 0.02, YOKE_Z], [-0.17, YOKE_Y - 0.03, YOKE_Z], [0, YOKE_Y + 0.02, YOKE_Z], [0.17, YOKE_Y - 0.03, YOKE_Z], [0.34, YOKE_Y + 0.02, YOKE_Z]], { w: 0.036, seg: 14, rad: 5 }), WOOD_DK);
  for (const s of [-1, 1]) {
    m.add(m.body, sweep([[s * 0.05, 0.5, 0.2], [s * 0.34, 0.62, 0.55], [s * 0.5, 0.7, 1.0]], { w: 0.012, seg: 7, rad: 4 }), LEATHER_DK);
    m.add(m.body, ell(0.04, 0.04, 0.04, 8, 6), { metal: BRONZE }, s * 0.345, YOKE_Y + 0.028, YOKE_Z);
  }
  const coats = [
    { x: 0.17, body: 0xa68a66, belly: 0xe2d4b8, dk: 0x6c5438, muzzle: 0xeadfc8, mane: 0x3f2d1f },
    { x: -0.17, body: 0x8f7a62, belly: 0xd8c9ae, dk: 0x58442f, muzzle: 0xe0d4bc, mane: 0x32241a },
    { x: 0.5, body: 0xb59770, belly: 0xe8dbc0, dk: 0x775e40, muzzle: 0xefe5d0, mane: 0x4a3626 },
    { x: -0.5, body: 0x9c8062, belly: 0xdccdb0, dk: 0x634d34, muzzle: 0xe4d8c0, mane: 0x38291c },
  ];
  const bits: THREE.Vector3[] = [];
  coats.forEach((c, i) => {
    const h = equid(m, {
      ...c, z: ONAGER_Z + (i > 1 ? -0.04 : 0), s: ONAGER_S, onager: true, strap: LEATHER_DK, metal: COPPER,
      step: i % 2 ? [-0.02, 0.09, 0.04, -0.05] : [0.1, -0.03, -0.06, 0.04],
    });
    bits.push(i % 2 ? h.bitL : h.bitR);
  });
  const ring = v(0, YOKE_Y + 0.11, YOKE_Z);
  m.add(m.body, torus(0.038, 0.012, 3, 10), { metal: BRONZE }, ring.x, ring.y - 0.015, ring.z, 0, Math.PI / 2);
  reins(m, rein, ring, bits, LEATHER_DK);
  // druga wodza do wędzideł wewnętrznych — linka łącząca łby
  m.add(m.body, sweep([r3(bits[2]!), r3(bits[0]!.clone().lerp(bits[1]!, 0.5).add(v(0, -0.07, 0))), r3(bits[3]!)], { w: 0.009, seg: 10, rad: 3 }), LEATHER);
  return m.finish('rydwan-sumeryjski');
}

/** Zwolnienie singletonów modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeRydwanSumeryjskiBrazGeometries(): void {
  CACHE.dispose();
}

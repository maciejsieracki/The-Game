/**
 * braz-g9-wieza.ts — WIEŻA OBLĘŻNICZA, epoka brązu
 * (R-WEB-GRAFIKA-BRAZ-20261230-G9). Klockowa drewniana wieża na czterech
 * pełnych kołach trójdzielnych: przód obity mokrymi skórami i płachtą gracza,
 * boki z desek z okienkami, tył otwarty z drabiną, górny pomost z blankami,
 * uchylony pomost zrzutowy z hakami, załoga na szczycie i dwóch pchaczy.
 * Opis: katalog runu, opisy-jednostek.md. Przód = +Z.
 */
import * as THREE from 'three';
import { G3Model, OWNER, OWNER_DK, ShapeCache, box, cyl, ell, rbox, sweep, torus, type P3, type Tint } from './kamien-ksztalty-g3';
import { bronzeHelm, hairBand, man, quadLoft, rope, shield, v, type Quad } from './braz-g9-wspolne';

const CACHE = new ShapeCache();

const BEAM = 0x6e4522;
const BEAM_D = 0x4c2e16;
const PLANK = 0xa9743c;
const PLANK_B = 0x93622f;
const PLANK_C = 0xbc8a4c;
const HIDES = [0x9a6438, 0x7c4a2a, 0xb07a48] as const;
const LACE = 0xe4d2a8;
const ROPE = 0xc9ae7c;
const DARK = 0x2a1a0e;
const BRONZE = { metal: 0xc98f35 } as const;
const BRONZE_LT = { metal: 0xe2b25a } as const;

const Y0 = 0.46;      // spód korpusu
const YTOP = 1.85;    // pomost górny
const r = (n: number): number => +n.toFixed(3);
/** Półszerokość (X) i półgłębokość (Z) korpusu na wysokości y. */
const wx = (y: number): number => 0.52 - 0.12 * ((y - Y0) / (YTOP - Y0));
const wz = (y: number): number => 0.47 - 0.11 * ((y - Y0) / (YTOP - Y0));

function wheel(m: G3Model, side: 1 | -1, z: number, spin: number): void {
  const R = 0.25;
  const g = m.group(m.body, side * 0.66, R, z, 0, spin);
  m.add(g, cyl(R - 0.02, R - 0.02, 0.11, 16), PLANK_B, 0, 0, 0, 0, 0, Math.PI / 2);
  m.add(g, torus(R - 0.028, 0.028, 5, 20), DARK, 0, 0, 0, 0, Math.PI / 2);
  // deski tarczy: spoiny i poprzeczne listwy
  for (const dz of [-0.075, 0.075]) m.add(g, box(0.008, 0.4, 0.012), BEAM_D, side * 0.058, 0, dz);
  for (const dy of [-0.11, 0.11]) m.add(g, rbox(0.035, 0.06, 0.34, 0.012, 2), BEAM, side * 0.065, dy, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    m.add(g, box(0.03, 0.035, 0.035), BRONZE_LT, side * 0.052, Math.cos(a) * (R - 0.05), Math.sin(a) * (R - 0.05), a);
  }
  m.add(g, cyl(0.082, 0.082, 0.09, 10), BEAM_D, side * 0.085, 0, 0, 0, 0, Math.PI / 2);
  m.add(g, cyl(0.045, 0.058, 0.055, 10), BRONZE, side * 0.14, 0, 0, 0, 0, -side * Math.PI / 2);
  m.add(g, box(0.02, 0.11, 0.025), BRONZE_LT, side * 0.17, 0, 0, 0.7);
}

function chassis(m: G3Model): void {
  for (const z of [-0.45, 0.45]) {
    for (const side of [-1, 1] as const) wheel(m, side, z, z > 0 ? 0.25 : -0.4);
    m.rod(m.body, v(-0.7, 0.25, z), v(0.7, 0.25, z), 0.05, 0.05, BEAM_D, 8);
    m.add(m.body, rbox(1.06, 0.11, 0.13, 0.03, 3), BEAM, 0, 0.34, z);
  }
  for (const sx of [-0.47, 0.47]) m.add(m.body, rbox(0.13, 0.12, 1.3, 0.035, 3), BEAM, sx, 0.43, 0);
  for (const z of [-0.62, 0.62]) m.add(m.body, rbox(1.08, 0.09, 0.09, 0.025, 3), BEAM_D, 0, 0.43, z);
}

/** Pomost z desek na wysokości y. */
function floor(m: G3Model, y: number, ax: number, az: number): void {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const x = -ax + ((i + 0.5) * 2 * ax) / n;
    m.add(m.body, box(r((2 * ax) / n - 0.012), 0.05, r(2 * az)), i % 2 ? PLANK : PLANK_C, x, y, 0);
  }
}

function frame(m: G3Model): void {
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      m.rod(m.body, v(sx * wx(Y0), 0.42, sz * wz(Y0)), v(sx * wx(YTOP), YTOP + 0.02, sz * wz(YTOP)), 0.062, 0.05, BEAM, 8);
    }
  }
  for (const y of [0.52, 0.98, 1.42]) {
    const ax = wx(y), az = wz(y);
    for (const sz of [-1, 1]) m.add(m.body, rbox(r(2 * ax + 0.2), 0.085, 0.085, 0.022, 3), BEAM_D, 0, y, sz * az);
    for (const sx of [-1, 1]) m.add(m.body, rbox(0.085, 0.085, r(2 * az + 0.2), 0.022, 3), BEAM_D, sx * ax, y - 0.004, 0);
    // wiązania lin w narożach
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.add(m.body, torus(0.072, 0.016, 4, 10), ROPE, sx * ax, y - 0.07, sz * az, Math.PI / 2);
  }
  floor(m, 0.52, wx(0.52) - 0.03, wz(0.52) - 0.03);
  floor(m, 0.98, wx(0.98) - 0.03, wz(0.98) - 0.03);
  floor(m, 1.42, wx(1.42) - 0.03, wz(1.42) - 0.03);
}

/** Przód: łaty z mokrych skór w trzech rzędach, zszyte i przybite. */
function hides(m: G3Model): void {
  const rows: readonly (readonly [number, number, readonly number[]])[] = [
    [0.5, 0.98, [-1, -0.34, 0.4, 1]],
    [0.96, 1.43, [-1, 0.06, 1]],
    [1.41, 1.83, [-1, -0.42, 0.28, 1]],
  ];
  let k = 0;
  for (const [y0, y1, cuts] of rows) {
    for (let i = 0; i + 1 < cuts.length; i++) {
      const tone = HIDES[(k++) % 3]!;
      const a = cuts[i]!, b = cuts[i + 1]!;
      const sag = (i % 2 ? 0.035 : -0.02);
      const quad = (y: number, dy: number): Quad => {
        const half = wx(y) + 0.015, z = wz(y) + 0.04;
        return [[r(a * half), r(y + dy), r(z)], [r(b * half - 0.008), r(y - dy), r(z)], [r(b * half - 0.008), r(y - dy), r(z + 0.045)], [r(a * half), r(y + dy), r(z + 0.045)]];
      };
      m.add(m.body, quadLoft([quad(y0 + 0.012, sag), quad(y1, sag * 0.4)]), tone);
      // szew pionowy
      for (let j = 0; j < 4; j++) {
        const y = y0 + 0.07 + j * ((y1 - y0 - 0.12) / 3);
        const x = a * (wx(y) + 0.015);
        if (a > -1) m.add(m.body, box(0.085, 0.022, 0.014), LACE, x, y, wz(y) + 0.09, 0, 0, j % 2 ? 0.45 : -0.45);
      }
    }
    // brązowe gwoździe wzdłuż belek
    for (let j = -2; j <= 2; j++) m.add(m.body, ell(0.024, 0.024, 0.016, 6, 4), BRONZE_LT, (j / 2.3) * wx(y0), y0 + 0.055, wz(y0) + 0.092);
  }
}

/** Boki: pionowe deski z okienkiem strzelniczym na drugiej kondygnacji. */
function sides(m: G3Model): void {
  for (const side of [-1, 1] as const) {
    const plank = (y0: number, y1: number, f0: number, f1: number, tint: Tint): void => {
      const quad = (y: number): Quad => {
        const x = wx(y) - 0.02, d = wz(y) - 0.03;
        return [[r(side * x), r(y), r(f0 * d)], [r(side * x), r(y), r(f1 * d)], [r(side * (x + 0.045)), r(y), r(f1 * d)], [r(side * (x + 0.045)), r(y), r(f0 * d)]];
      };
      m.add(m.body, quadLoft([quad(y0), quad(y1)]), tint);
    };
    const cols: readonly [number, number][] = [[-0.98, -0.61], [-0.57, -0.22], [-0.18, 0.18], [0.22, 0.57], [0.61, 0.98]];
    cols.forEach(([a, b], i) => {
      const tint = [PLANK, PLANK_B, PLANK_C][i % 3]!;
      if (i === 2) {
        plank(0.56, 1.06, a, b, tint);
        plank(1.34, 1.81, a, b, tint);
      } else {
        plank(0.56, i % 2 ? 1.81 : 1.77, a, b, tint);
      }
    });
    // rama okienka i szczeliny strzelnicze
    for (const y of [1.075, 1.33]) m.add(m.body, rbox(0.07, 0.045, 0.25, 0.012, 2), BEAM_D, side * (wx(y) + 0.02), y, 0);
    for (const y of [0.76, 1.6]) {
      for (const dz of [-0.19, 0.19]) m.add(m.body, box(0.02, 0.14, 0.038), DARK, side * (wx(y) + 0.028), y, dz);
    }
  }
}

/** Tył otwarty: drabina przez kondygnacje i krzyżulce. */
function back(m: G3Model): void {
  const z = (y: number): number => -(wz(y) + 0.085);
  for (const sx of [-0.14, 0.14]) m.rod(m.body, v(sx, 0.03, -0.84), v(sx, YTOP + 0.06, z(YTOP)), 0.028, 0.028, PLANK_C, 6);
  for (let i = 1; i <= 9; i++) {
    const t = i / 10;
    const y = 0.03 + (YTOP + 0.03) * t;
    m.rod(m.body, v(-0.14, y, -0.84 + (z(YTOP) + 0.84) * t), v(0.14, y, -0.84 + (z(YTOP) + 0.84) * t), 0.017, 0.017, PLANK, 5);
  }
  for (const [ya, yb] of [[0.55, 0.96], [1.01, 1.4], [1.45, 1.8]] as const) {
    for (const sx of [-1, 1]) {
      m.rod(m.body, v(sx * (wx(ya) - 0.03), ya, -wz(ya) + 0.02), v(sx * 0.2, yb, -wz(yb) + 0.02), 0.028, 0.028, BEAM, 6);
    }
  }
  // drąg do pchania na dwóch ramionach
  for (const sx of [-0.4, 0.4]) m.rod(m.body, v(sx, 0.46, -0.55), v(sx, 0.62, -0.86), 0.036, 0.036, BEAM, 6);
  m.rod(m.body, v(-0.55, 0.63, -0.87), v(0.55, 0.63, -0.87), 0.036, 0.036, BEAM_D, 8);
}

/** Górny pomost z machikułami i parapetem z blankami. */
function battlement(m: G3Model): void {
  const ax = 0.49, az = 0.45;
  floor(m, YTOP, ax, az);
  for (const sz of [-1, 1]) m.add(m.body, rbox(2 * ax + 0.04, 0.09, 0.075, 0.022, 3), BEAM, 0, YTOP - 0.02, sz * az);
  for (const sx of [-1, 1]) m.add(m.body, rbox(0.075, 0.09, 2 * az + 0.04, 0.022, 3), BEAM, sx * ax, YTOP - 0.025, 0);
  for (const sx of [-1, 1]) {
    for (const dz of [-0.22, 0.22]) {
      m.rod(m.body, v(sx * (wx(1.68) + 0.02), 1.66, dz), v(sx * (ax - 0.01), YTOP - 0.06, dz), 0.028, 0.028, BEAM_D, 5);
    }
    // ściana boczna parapetu + zęby
    m.add(m.body, rbox(0.06, 0.16, 2 * az, 0.015, 2), PLANK, sx * (ax - 0.01), YTOP + 0.11, 0);
    for (const dz of [-0.36, -0.12, 0.12, 0.36]) {
      m.add(m.body, rbox(0.075, 0.11, 0.13, 0.02, 3), PLANK_C, sx * (ax - 0.01), YTOP + 0.24, dz);
    }
    // narożniki przód/tył (środek zostaje dla pomostu i drabiny)
    for (const sz of [-1, 1]) {
      m.add(m.body, rbox(0.14, 0.16, 0.06, 0.015, 2), PLANK_B, sx * (ax - 0.08), YTOP + 0.11, sz * (az - 0.01));
      m.add(m.body, rbox(0.12, 0.11, 0.075, 0.02, 3), PLANK_C, sx * (ax - 0.08), YTOP + 0.24, sz * (az - 0.01));
    }
  }
}

/** Pomost zrzutowy: uchylony o ok. 40° od pionu, liny do słupków, haki. */
// (lico przednie z pasem gracza i okuciami — to je widać na mapie)
function bridge(m: G3Model): void {
  const tilt = 0.72, len = 0.56;
  const hinge: P3 = [0, YTOP + 0.06, 0.45];
  const g = m.group(m.body, hinge[0], hinge[1], hinge[2], 0, tilt);
  for (let i = 0; i < 4; i++) m.add(g, rbox(0.135, len, 0.04, 0.012, 2), i % 2 ? PLANK_B : PLANK_C, -0.21 + i * 0.14, len / 2, 0);
  for (let j = 0; j < 4; j++) m.add(g, box(0.57, 0.032, 0.022), BEAM_D, 0, 0.08 + j * 0.13, -0.03);
  m.add(g, box(0.57, 0.11, 0.016), OWNER, 0, len * 0.55, 0.026);
  for (const y of [0.09, len - 0.08]) {
    m.add(g, box(0.57, 0.045, 0.016), BRONZE, 0, y, 0.026);
    for (const x of [-0.21, -0.07, 0.07, 0.21]) m.add(g, ell(0.018, 0.018, 0.012, 6, 4), BRONZE_LT, x, y, 0.036);
  }
  for (const sx of [-0.29, 0.29]) {
    m.add(g, rbox(0.035, len + 0.02, 0.07, 0.012, 2), BEAM, sx, len / 2, 0);
    // hak z brązu
    m.add(g, sweep([[sx, len, 0], [sx, len + 0.09, 0.02], [sx, len + 0.07, 0.11], [sx, len + 0.01, 0.12]], { w: 0.022, t: 0.022, seg: 8, rad: 5, taper: [1.2, 1, 0.8, 0.3] }), BRONZE_LT);
  }
  m.rod(m.body, v(-0.34, hinge[1], hinge[2]), v(0.34, hinge[1], hinge[2]), 0.03, 0.03, BRONZE, 8);
  const tipY = hinge[1] + Math.cos(tilt) * (len - 0.03), tipZ = hinge[2] + Math.sin(tilt) * (len - 0.03);
  for (const sx of [-1, 1]) {
    m.rod(m.body, v(sx * 0.4, YTOP, -0.2), v(sx * 0.38, YTOP + 0.56, -0.22), 0.034, 0.028, BEAM, 6);
    m.add(m.body, ell(0.042, 0.042, 0.042, 8, 5), BRONZE_LT, sx * 0.38, YTOP + 0.58, -0.22);
    rope(m, [r(sx * 0.31), r(tipY), r(tipZ)], [r(sx * 0.37), r(YTOP + 0.52), -0.22], 0.012, ROPE);
  }
}

/** Płachta gracza na przodzie, tarcze na bokach, proporzec. */
function colours(m: G3Model): void {
  const quad = (y: number, half: number, off: number): Quad => {
    const z = wz(y) + off;
    return [[r(-half), r(y), r(z)], [r(half), r(y), r(z)], [r(half), r(y), r(z + 0.028)], [r(-half), r(y), r(z + 0.028)]];
  };
  const cloth = [1.02, 1.2, 1.4, 1.58, 1.74].map((y, i) => quad(y, 0.27, 0.096 + (i % 2) * 0.012));
  m.add(m.body, quadLoft(cloth), OWNER);
  // strzępiasty dół (trzy języki)
  for (const x of [-0.18, 0, 0.18]) {
    m.add(m.body, box(0.12, 0.12, 0.024), x === 0 ? OWNER : OWNER_DK, x, 0.97, wz(0.97) + 0.112, 0, 0, Math.PI / 4);
  }
  for (const sx of [-0.27, 0.27]) {
    m.add(m.body, quadLoft([1.0, 1.38, 1.76].map((y) => {
      const z = wz(y) + 0.108;
      return [[r(sx - 0.022), y, r(z)], [r(sx + 0.022), y, r(z)], [r(sx + 0.022), y, r(z + 0.03)], [r(sx - 0.022), y, r(z + 0.03)]] as Quad;
    })), LACE);
  }
  m.rod(m.body, v(-0.33, 1.76, wz(1.76) + 0.12), v(0.33, 1.76, wz(1.76) + 0.12), 0.028, 0.028, BEAM_D, 6);
  // godło: słońce z brązu
  const z = wz(1.38) + 0.15;
  m.add(m.body, cyl(0.085, 0.085, 0.022, 12), BRONZE_LT, 0, 1.38, z, Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    m.add(m.body, box(0.028, 0.075, 0.018), BRONZE_LT, Math.sin(a) * 0.14, 1.38 + Math.cos(a) * 0.14, z, 0, 0, -a);
  }
  for (const side of [-1, 1] as const) {
    shield(m, m.body, side * (wx(1.55) + 0.075), 1.56, -0.19, side * Math.PI / 2, 0.14, OWNER, LACE);
    shield(m, m.body, side * (wx(1.55) + 0.075), 1.56, 0.19, side * Math.PI / 2, 0.14, 0xe4d2a8, OWNER);
    shield(m, m.body, side * (wx(0.78) + 0.048), 0.78, 0, side * Math.PI / 2, 0.14, 0x9a5a30, OWNER);
    shield(m, m.body, side * 0.53, YTOP + 0.11, 0, side * Math.PI / 2, 0.12, OWNER, 0xd2a56a);
  }
  // proporzec
  const px = -0.3, pz = -0.34;
  m.rod(m.body, v(px, YTOP, pz), v(px, 2.62, pz), 0.02, 0.016, BEAM, 6);
  m.add(m.body, ell(0.028, 0.038, 0.028, 8, 5), BRONZE_LT, px, 2.64, pz);
  const flag: Quad[] = [0, 1, 2, 3, 4].map((i) => {
    const t = i / 4, x = r(px + t * 0.44), zz = r(pz + Math.sin(t * Math.PI * 1.7) * 0.045);
    const lo = 2.38 + 0.07 * t;
    return [[x, r(lo), r(zz + 0.01)], [x, r(2.6 - 0.02 * t), r(zz + 0.01)], [x, r(2.6 - 0.02 * t), r(zz - 0.01)], [x, r(lo), r(zz - 0.01)]];
  });
  m.add(m.body, quadLoft(flag), OWNER);
}

function crew(m: G3Model): void {
  // łucznik na szczycie: lewa ręka trzyma łuk, prawa naciąga cięciwę przy policzku
  const bowX = 0.19, bowY = 2.39, bowZ = 0.3;
  man(m, {
    x: 0.19, y: 1.87, z: 0.02, s: 0.36, fullFace: true,
    handL: [bowX, bowY, bowZ], handR: [bowX - 0.05, bowY, 0.04],
    tunic: 0xe7d9b4, sash: OWNER, headwear: bronzeHelm(m, false),
  });
  m.add(m.body, sweep([[bowX, bowY + 0.27, bowZ - 0.11], [bowX, bowY + 0.17, bowZ + 0.015], [bowX, bowY, bowZ], [bowX, bowY - 0.17, bowZ + 0.015], [bowX, bowY - 0.27, bowZ - 0.11]], { w: 0.018, t: 0.022, seg: 12, rad: 5, nrm: [0, 0, 1], taper: [0.5, 1, 1.2, 1, 0.5] }), BEAM);
  for (const sy of [-1, 1]) rope(m, [bowX, bowY + sy * 0.27, bowZ - 0.11], [bowX - 0.03, bowY, 0.06], 0.004, LACE);
  rope(m, [bowX - 0.03, bowY, 0.06], [bowX, bowY, bowZ + 0.17], 0.008, PLANK_C);
  m.add(m.body, cyl(0.002, 0.026, 0.07, 6), BRONZE_LT, bowX, bowY, bowZ + 0.2, Math.PI / 2);
  // włócznik przy pomoście
  man(m, {
    x: -0.2, y: 1.87, z: 0.08, s: 0.36, fullFace: true,
    handL: [-0.04, 2.19, 0.22], handR: [-0.38, 2.18, 0.2],
    tunic: OWNER, sash: 0xe2b25a, headwear: bronzeHelm(m, true),
  });
  shield(m, m.body, -0.04, 2.18, 0.28, 0.25, 0.14, 0xe4d2a8, OWNER);
  rope(m, [-0.4, 1.9, 0.19], [-0.4, 2.58, 0.23], 0.014, BEAM);
  m.add(m.body, cyl(0.002, 0.035, 0.12, 6), BRONZE_LT, -0.4, 2.64, 0.232);
  // strzelec w prawym okienku (głowa i ramiona)
  for (const side of [-1, 1] as const) {
    const g = m.group(m.body, side * 0.33, 1.17, 0, side * Math.PI / 2);
    g.scale.setScalar(0.34);
    m.add(g, rbox(0.62, 0.3, 0.34, 0.1, 3), OWNER, 0, -0.34, 0);
    m.add(g, rbox(0.58, 0.54, 0.52, 0.17, 4), 0xd89a62, 0, 0.06, 0);
    for (const sx of [-1, 1]) {
      m.cluster(g, [
        [ell(0.07, 0.06, 0.02, 8, 5), 0xfbf6ea, 0, 0, 0],
        [ell(0.035, 0.042, 0.016, 6, 4), 0x1b110b, 0, 0, 0.014],
      ], sx * 0.125, 0.04, 0.262);
    }
    bronzeHelm(m, false)(g);
  }
  // dwóch pchaczy z tyłu, stopy na ziemi
  for (const [x, hair, tunic] of [[-0.34, 0x2a1a0e, 0xb9824a], [0.34, 0x4a2a12, 0xe7d9b4]] as const) {
    man(m, {
      x, y: 0, z: -1.14, s: 0.47, lean: 0.34,
      handL: [x + 0.13, 0.64, -0.9], handR: [x - 0.13, 0.64, -0.9],
      tunic, headwear: hairBand(m, hair),
    });
  }
}

export function buildWiezaOblezniczaBrazG9(ownerColor: number): THREE.Group {
  const m = new G3Model(CACHE, ownerColor);
  chassis(m);
  frame(m);
  hides(m);
  sides(m);
  back(m);
  battlement(m);
  bridge(m);
  colours(m);
  crew(m);
  // całość o 9% mniejsza: tabliczka jednostki zostaje czytelna, a z kamery gry
  // wieża nie jest wyższa od Katapulty (H8 w zelazo-katapulta-real-render-test)
  m.body.scale.multiplyScalar(0.91);
  return m.finish('g9-wieza');
}

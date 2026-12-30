/**
 * braz-g9-galera.ts — GALERA, epoka brązu (R-WEB-GRAFIKA-BRAZ-20261230-G9).
 * Długa łódź wiosłowa mykeńsko-egejska w klockowym stylu F1041: kadłub z klepek,
 * trójzębny taran z brązu, oko apotropaiczne, aplustre i wiosło sterowe,
 * wydęty żagiel, po 6 wioseł z wioślarzami na burtę, tarcze, sternik,
 * bębniarz i wojownik na dziobie. Opis: katalog runu, opisy-jednostek.md.
 *
 * PRZÓD (dziób) = +Z — zwrot, który widok bitwy zakłada dla każdej jednostki
 * (`dirYaw`). Poprzedni model miał dziób na −Z i w bitwie płynął rufą naprzód.
 */
import * as THREE from 'three';
import { G3Model, OWNER, OWNER_DK, ShapeCache, box, cyl, ell, rbox, sweep, type P3, type Shape, type Tint } from './kamien-ksztalty-g3';
import { alignY, bronzeHelm, hairBand, man, quadLoft, r3, rope, shield, v, type Quad } from './braz-g9-wspolne';

const CACHE = new ShapeCache();

export type GaleraPoza = 'plyniecie' | 'atak';

const PITCH = 0x3a2416;   // smołowane dno
const PLANK = 0xa9743c;
const PLANK_D = 0x8c5c2c;
const WALE = 0x5a3319;
const RAIL = 0xd2a56a;
const DECK_A = 0xc09254;
const DECK_B = 0xad8046;
const WOOD = 0x74481f;
const LINEN = 0xeee2c2;
const LINEN_D = 0xdccca4;
const ROPE = 0xc9ae7c;
const FOAM = 0xeef8fc;
const BRONZE = { metal: 0xc98f35 } as const;
const BRONZE_LT = { metal: 0xe2b25a } as const;

// ── linie kadłuba ─────────────────────────────────────────────────────────
const Z_END = 1.45;
const uOf = (z: number): number => Math.min(1, Math.abs(z) / Z_END);
const beam = (z: number): number => Math.max(0.13, 1 - Math.pow(uOf(z), 2.6));
/** [półszerokość, wysokość] linii 0..4: stępka, obło, śródburcie, listwa, nadburcie. */
function line(k: number, z: number): [number, number] {
  const u = uOf(z), f = beam(z), u3 = u * u * u, u4 = u3 * u;
  const table: [number, number][] = [
    [0.13 * f, 0.07 + 0.30 * u4],
    [0.32 * f, 0.19 + 0.29 * u4],
    [0.39 * f, 0.32 + 0.28 * u3],
    [0.42 * f, 0.45 + 0.28 * u3],
    [0.43 * f, 0.62 + 0.30 * u3],
  ];
  return table[k]!;
}

const ZS = [-1.45, -1.3, -1.1, -0.85, -0.55, -0.2, 0.2, 0.55, 0.85, 1.1, 1.3, 1.45];

/** Wysunięcie klepek 0..3 poza linie kadłuba. */
const STRAKE_OUT = [0, 0.004, 0.008, 0.01] as const;

/**
 * Półszerokość zewnętrznego lica klepek w punkcie (y, z). Klepki to bryły z
 * przekrojów w `ZS`, więc między stacjami linie kadłuba idą prosto.
 */
function shellAt(y: number, z: number): number {
  const i = Math.max(0, Math.min(ZS.length - 2, ZS.findIndex((s) => s >= z) - 1));
  const z0 = ZS[i]!, z1 = ZS[i + 1]!, t = (z - z0) / (z1 - z0);
  const at = (k: number): [number, number] => {
    const [xa, ya] = line(k, z0), [xb, yb] = line(k, z1);
    return [xa + (xb - xa) * t, ya + (yb - ya) * t];
  };
  let k = 0;
  while (k < 3 && y > at(k + 1)[1]) k++;
  const [xa, ya] = at(k), [xb, yb] = at(k + 1);
  return xa + (xb - xa) * Math.max(0, Math.min(1, (y - ya) / (yb - ya))) + STRAKE_OUT[k]!;
}

/** Krawędź pokładu chowa się w grubości klepki (0,05) — bez szpary i bez przebić. */
const DECK_INSET = 0.018;

/** Deska pokładu / platforma od `za` do `zb` w obrysie kadłuba (zwęża się z nim). */
function deckSlab(za: number, zb: number, y0: number, y1: number): Shape {
  const zs = [za, ...ZS.filter((z) => z > za && z < zb), zb];
  const half = (y: number, z: number): number => Math.floor((shellAt(y, z) - DECK_INSET) * 1000) / 1000;
  return quadLoft(zs.map((z) => {
    const a = half(y0, z), b = half(y1, z), r = +z.toFixed(3);
    return [[a, y0, r], [-a, y0, r], [-b, y1, r], [b, y1, r]] as Quad;
  }));
}

/** Klepka między liniami `a` i `b` na burcie `side`, wysunięta o `out`, grubości `t`. */
function strake(m: G3Model, side: 1 | -1, a: number, b: number, tint: Tint, out = 0, t = 0.05): void {
  const rows: Quad[] = ZS.map((z) => {
    const [xa, ya] = line(a, z), [xb, yb] = line(b, z);
    return [
      [side * (xa + out), ya, z], [side * (xb + out), yb, z],
      [side * Math.max(0.005, xb + out - t), yb, z], [side * Math.max(0.005, xa + out - t), ya, z],
    ].map((p) => p.map((n) => +n.toFixed(3)) as unknown as P3) as unknown as Quad;
  });
  m.add(m.body, quadLoft(rows), tint).name = 'g9:poszycie';
}

/** Listwa wzdłuż linii `k` (odbojnica, reling). */
function moulding(m: G3Model, side: 1 | -1, k: number, h: number, w: number, tint: Tint): void {
  const rows: Quad[] = ZS.map((z) => {
    const [x, y] = line(k, z);
    const r = (n: number): number => +n.toFixed(3);
    return [
      [r(side * (x + w * 0.6)), r(y - h / 2), z], [r(side * (x + w * 0.6)), r(y + h / 2), z],
      [r(side * Math.max(0.005, x - w * 0.4)), r(y + h / 2), z], [r(side * Math.max(0.005, x - w * 0.4)), r(y - h / 2), z],
    ];
  });
  m.add(m.body, quadLoft(rows), tint);
}

function hull(m: G3Model): void {
  // dno
  m.add(m.body, quadLoft(ZS.map((z) => {
    const [x, y] = line(0, z);
    return [[+x.toFixed(3), +y.toFixed(3), z], [+(-x).toFixed(3), +y.toFixed(3), z], [+(-x).toFixed(3), +(y - 0.045).toFixed(3), z], [+x.toFixed(3), +(y - 0.045).toFixed(3), z]] as Quad;
  })), PITCH);
  for (const side of [-1, 1] as const) {
    ([PITCH, PLANK_D, PLANK, OWNER] as const).forEach((tint, k) => strake(m, side, k, k + 1, tint, STRAKE_OUT[k]));
    moulding(m, side, 1, 0.022, 0.022, WALE);
    moulding(m, side, 3, 0.052, 0.05, WALE);
    moulding(m, side, 4, 0.05, 0.085, RAIL);
    // kołki klepek na odbojnicy
    for (let z = -1.0; z <= 1.01; z += 0.25) {
      const [x, y] = line(3, z);
      m.add(m.body, box(0.02, 0.03, 0.03), RAIL, side * (x + 0.034), y, z);
    }
  }
  // pokład: osobne deski na przemian
  for (let i = 0; i < 14; i++) {
    const z = -1.17 + i * 0.18;
    m.add(m.body, deckSlab(z - 0.0825, z + 0.0825, 0.36, 0.41), i % 2 ? DECK_A : DECK_B).name = 'g9:poklad';
  }
  // platformy dziobowa i rufowa
  for (const [z, d] of [[1.09, 0.4], [-1.1, 0.42]] as const) {
    const [x] = line(3, z);
    m.add(m.body, deckSlab(z - d / 2, z + d / 2, 0.62, 0.7), DECK_A).name = 'g9:platforma';
    // próg na krawędzi od śródokręcia
    const edge = z - Math.sign(z) * (d / 2 - 0.02);
    m.add(m.body, deckSlab(edge - 0.02, edge + 0.02, 0.69, 0.72), WALE).name = 'g9:platforma';
    for (const sx of [-1, 1]) m.add(m.body, box(0.04, 0.27, 0.04), WOOD, sx * x * 0.7, 0.52, z - Math.sign(z) * d * 0.4);
  }
}

function bow(m: G3Model): void {
  // dziobnica: wygięta w górę i cofnięta na czubku
  m.add(m.body, sweep([[0, 0.14, 1.34], [0, 0.45, 1.5], [0, 0.85, 1.56], [0, 1.12, 1.5], [0, 1.2, 1.37]], { w: 0.06, t: 0.08, seg: 12, rad: 7, nrm: [0, 0, 1], taper: [1.1, 1.15, 1, 0.85, 0.7] }), PLANK_D);
  m.add(m.body, ell(0.075, 0.065, 0.085, 10, 7), BRONZE_LT, 0, 1.21, 1.35);
  m.add(m.body, rbox(0.15, 0.06, 0.17, 0.02, 2), BRONZE, 0, 0.93, 1.555, -0.05);
  // oko apotropaiczne na obu burtach dziobu
  for (const side of [-1, 1] as const) {
    const z = 1.08;
    const [x] = line(3, z);
    const eye = m.group(m.body, side * (x + 0.035), 0.55, z, side * (Math.PI / 2 - 0.46));
    m.add(eye, ell(0.155, 0.1, 0.018, 12, 7), WALE, 0, 0, -0.004);
    m.add(eye, ell(0.13, 0.082, 0.022, 12, 7), 0xfbf6ea, 0, 0, 0.004);
    m.add(eye, ell(0.062, 0.062, 0.016, 10, 6), 0x2a6fc0, side * -0.012, 0, 0.024);
    m.add(eye, ell(0.03, 0.03, 0.012, 8, 5), 0x0d0a08, side * -0.012, 0, 0.037);
    m.add(eye, ell(0.012, 0.012, 0.006, 6, 4), 0xffffff, side * -0.012 + 0.02, 0.018, 0.047);
    m.add(eye, sweep([[-0.16, 0.08, 0], [0, 0.135, 0.02], [0.16, 0.085, 0]], { w: 0.022, t: 0.018, seg: 6, rad: 5, nrm: [0, 0, 1] }), BRONZE);
  }
  // taran trójzębny przy linii wody
  m.add(m.body, rbox(0.2, 0.17, 0.3, 0.05, 3), BRONZE, 0, 0.17, 1.43);
  for (const sx of [-1, 1]) for (const zz of [1.35, 1.5]) m.add(m.body, ell(0.02, 0.022, 0.022, 6, 4), BRONZE_LT, sx * 0.102, 0.2, zz);
  for (const [px, py, len] of [[0, 0.21, 0.36], [-0.065, 0.12, 0.29], [0.065, 0.12, 0.29]] as const) {
    m.add(m.body, cyl(0.014, 0.042, len, 6), BRONZE_LT, px, py, 1.55 + len / 2, Math.PI / 2);
  }
  // spieniona woda
  for (const sx of [-1, 1]) {
    m.add(m.body, ell(0.11, 0.05, 0.13, 8, 5), FOAM, sx * 0.19, 0.035, 1.47);
    m.add(m.body, ell(0.08, 0.04, 0.16, 8, 5), FOAM, sx * 0.3, 0.02, 1.25, 0, sx * -0.4);
    m.add(m.body, ell(0.07, 0.03, 0.2, 8, 5), FOAM, sx * 0.16, 0.015, -1.5, 0, sx * 0.25);
  }
}

function stern(m: G3Model): void {
  // tylnica i aplustre: trzy deski rozchodzące się wachlarzem w płaszczyźnie burty
  m.add(m.body, sweep([[0, 0.6, -1.38], [0, 0.86, -1.54], [0, 1.06, -1.6]], { w: 0.085, t: 0.06, seg: 6, rad: 7, nrm: [0, 0, 1], taper: [1.15, 1.05, 0.95] }), PLANK_D);
  const fans: readonly (readonly [P3, P3, P3, Tint])[] = [
    // środkowa deska zawija się NAD głową sternika
    [[0, 1.36, -1.63], [0, 1.62, -1.52], [0, 1.66, -1.33], PLANK],
    [[0.035, 1.24, -1.72], [0.05, 1.4, -1.71], [0.06, 1.45, -1.55], PLANK_D],
    [[-0.035, 1.12, -1.76], [-0.05, 1.21, -1.84], [-0.06, 1.33, -1.83], PLANK_D],
  ];
  for (const [a, b, c, tint] of fans) {
    m.add(m.body, sweep([[0, 1.02, -1.59], a, b], { w: 0.062, t: 0.036, seg: 8, rad: 6, nrm: [1, 0, 0], taper: [1, 0.95, 0.85] }), tint);
    // barwiony koniec: ciągnie łuk deski i zwęża się w szpic
    const tip: P3 = [c[0], c[1] + (c[1] - b[1]) * 0.45 - 0.05, c[2] + (c[2] - b[2]) * 0.55 + 0.02];
    m.add(m.body, sweep([b, c, tip], { w: 0.062, t: 0.042, seg: 7, rad: 6, nrm: [1, 0, 0], taper: [0.98, 0.72, 0.12] }), OWNER);
  }
  for (const sx of [-1, 1]) {
    m.add(m.body, cyl(0.085, 0.085, 0.02, 10), BRONZE, sx * 0.075, 1.03, -1.59, 0, 0, Math.PI / 2);
    m.add(m.body, ell(0.022, 0.032, 0.032, 6, 4), BRONZE_LT, sx * 0.09, 1.03, -1.59);
  }
  // wiosło sterowe na prawej burcie (−X przy zwrocie ku +Z)
  rope(m, [-0.24, 1.02, -1.02], [-0.5, 0.2, -1.48], 0.03, WOOD);
  const blade = m.add(m.body, rbox(0.05, 0.4, 0.17, 0.022, 3), PLANK_D, -0.555, 0.04, -1.55);
  alignY(blade, v(0.26, 0.82, 0.46));
  m.rod(m.body, v(-0.35, 0.98, -1.05), v(-0.1, 0.98, -1.05), 0.022, 0.022, WOOD, 6);
}

const SAIL_Z = 0.12;
function mastAndSail(m: G3Model, atak: boolean): void {
  const bulge = atak ? 0.3 : 0.2;
  m.rod(m.body, v(0, 0.38, SAIL_Z), v(0, 2.14, SAIL_Z), 0.05, 0.035, WOOD, 8);
  m.add(m.body, rbox(0.16, 0.12, 0.16, 0.035, 3), WALE, 0, 0.46, SAIL_Z);
  m.add(m.body, rbox(0.11, 0.1, 0.11, 0.035, 3), BRONZE, 0, 2.13, SAIL_Z);
  m.rod(m.body, v(-0.66, 1.99, SAIL_Z + 0.04), v(0.66, 1.99, SAIL_Z + 0.04), 0.03, 0.03, WOOD, 7);

  // płat żagla: 7 pionowych brytów (lniane / gracza), wydęte ku dziobowi
  const belly = (x: number, y: number): number => {
    const tx = x / 0.6, ty = (y - 1.52) / 0.56;
    return +(SAIL_Z + 0.06 + bulge * Math.max(0, 1 - tx * tx * 0.75) * Math.max(0.15, 1 - ty * ty * 0.8)).toFixed(3);
  };
  const colours: readonly Tint[] = [OWNER, LINEN, LINEN_D, LINEN, LINEN_D, LINEN, OWNER];
  const W = 1.14 / colours.length;
  colours.forEach((tint, i) => {
    const x0 = +(-0.57 + i * W).toFixed(3), x1 = +(-0.57 + (i + 1) * W).toFixed(3);
    const rows: Quad[] = [0, 1, 2, 3, 4, 5, 6].map((j) => {
      const y = +(1.06 + (j / 6) * 0.92).toFixed(3);
      // dolny lik lekko łukowy
      const lift = j === 0 ? 0.05 : 0;
      const ya = +(y + lift * Math.pow(x0 / 0.57, 2)).toFixed(3), yb = +(y + lift * Math.pow(x1 / 0.57, 2)).toFixed(3);
      return [[x0, ya, belly(x0, y)], [x1, yb, belly(x1, y)], [x1, yb, +(belly(x1, y) - 0.024).toFixed(3)], [x0, ya, +(belly(x0, y) - 0.024).toFixed(3)]];
    });
    m.add(m.body, quadLoft(rows), tint);
  });
  // pas w kolorze gracza + słońce z brązu (z przodu i z tyłu żagla)
  const band: Quad[] = [-0.33, -0.22, -0.11, 0, 0.11, 0.22, 0.33].map((x) => [
    [x, 1.76, +(belly(x, 1.76) + 0.008).toFixed(3)], [x, 1.86, +(belly(x, 1.86) + 0.008).toFixed(3)],
    [x, 1.86, +(belly(x, 1.86) - 0.036).toFixed(3)], [x, 1.76, +(belly(x, 1.76) - 0.036).toFixed(3)],
  ]);
  m.add(m.body, quadLoft(band), OWNER_DK);
  for (const dz of [0.012, -0.036]) {
    const z = belly(0, 1.45) + dz;
    m.add(m.body, cyl(0.19, 0.19, 0.016, 16), OWNER, 0, 1.45, z, Math.PI / 2);
    m.add(m.body, cyl(0.085, 0.085, 0.026, 12), BRONZE_LT, 0, 1.45, z, Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      m.add(m.body, box(0.03, 0.09, 0.024), BRONZE_LT, Math.sin(a) * 0.135, 1.45 + Math.cos(a) * 0.135, z, 0, 0, -a);
    }
  }
  // olinowanie
  rope(m, [0, 2.12, SAIL_Z], [0, 1.18, 1.46], 0.009, ROPE);
  // sztag rufowy kończy się w środkowej desce aplustre — przechodzi nad głową sternika
  rope(m, [0, 2.12, SAIL_Z], [0, 1.62, -1.47], 0.009, ROPE);
  for (const sx of [-1, 1]) {
    rope(m, [0, 2.06, SAIL_Z - 0.02], [sx * 0.4, 0.63, SAIL_Z - 0.2], 0.008, ROPE);
    rope(m, [sx * 0.55, 1.1, +belly(sx * 0.55, 1.1).toFixed(3)], [sx * 0.39, 0.66, -0.4], 0.008, ROPE);
  }
  // proporzec gracza na topie
  m.rod(m.body, v(0, 2.14, SAIL_Z), v(0, 2.4, SAIL_Z), 0.016, 0.014, WOOD, 5);
  const flag: Quad[] = [0, 1, 2, 3, 4].map((i) => {
    const t = i / 4, z = +(SAIL_Z + t * 0.42).toFixed(3), x = +(Math.sin(t * Math.PI * 1.6) * 0.05).toFixed(3);
    const h = 0.085 * (1 - t * 0.85);
    return [[x + 0.008, +(2.3 - h).toFixed(3), z], [x + 0.008, +(2.3 + h).toFixed(3), z], [x - 0.008, +(2.3 + h).toFixed(3), z], [x - 0.008, +(2.3 - h).toFixed(3), z]];
  });
  m.add(m.body, quadLoft(flag), OWNER);
}

const OAR_Z = [-0.72, -0.45, -0.18, 0.09, 0.36, 0.63] as const;

function oarsAndRowers(m: G3Model, atak: boolean): void {
  const sweepZ = atak ? -0.32 : -0.06;
  const hairs = [0x2a1a0e, 0x4a2a12, 0x1c130c];
  for (const side of [-1, 1] as const) {
    OAR_Z.forEach((z, i) => {
      const lock: P3 = [side * (line(4, z)[0] + 0.02), 0.63, z + 0.02];
      const tip = v(side * 1.04, 0.1, z + sweepZ);
      const grip = v(side * 0.23, 0.79, +(z + 0.02 - sweepZ * 0.34).toFixed(3));
      m.rod(m.body, grip, v(...(lock as [number, number, number])), 0.022, 0.022, WOOD, 5);
      m.rod(m.body, v(...(lock as [number, number, number])), tip, 0.022, 0.02, PLANK_D, 5);
      const dir = tip.clone().sub(v(...(lock as [number, number, number]))).normalize();
      const blade = m.add(m.body, rbox(0.03, 0.3, 0.115, 0.012, 2), RAIL, tip.x, tip.y, tip.z);
      alignY(blade, dir);
      m.add(m.body, box(0.05, 0.05, 0.05), WALE, lock[0], lock[1], lock[2]);
      if (i % 2 === 0) m.add(m.body, ell(0.075, 0.028, 0.075, 7, 4), FOAM, side * 1.09, 0.025, z + sweepZ - 0.02);
      // wioślarz twarzą ku rufie (jak przy prawdziwym wiosłowaniu), obie dłonie na drzewcu
      const along = v(...(lock as [number, number, number])).sub(grip).normalize();
      const inner = r3(grip.clone().addScaledVector(along, 0.01)), outer = r3(grip.clone().addScaledVector(along, 0.12));
      const k = i + (side > 0 ? 1 : 0);
      man(m, {
        x: side * 0.21, y: 0.42, z: +(z + 0.17).toFixed(3), ry: Math.PI, s: 0.39, head: 0.84, seated: true,
        lean: atak ? -0.2 : 0.14,
        // po obrocie o 180° lewa dłoń leży po stronie −X świata
        handL: side > 0 ? inner : outer, handR: side > 0 ? outer : inner,
        tunic: k % 2 ? 0xe7d9b4 : 0xb9824a,
        headwear: hairBand(m, k % 2 ? 0xe0cfa4 : hairs[(k / 2) % 3]!),
      });
    });
  }
}

function shields(m: G3Model): void {
  for (const side of [-1, 1] as const) {
    [-0.585, -0.315, -0.045, 0.225, 0.495].forEach((z, i) => {
      const [x, y] = line(3, z);
      shield(m, m.body, side * (x + 0.065), y + 0.055, z, side * Math.PI / 2, 0.13, i % 2 ? 0x9a5a30 : OWNER, i % 2 ? OWNER : RAIL);
    });
  }
}

function officers(m: G3Model, atak: boolean): void {
  // sternik na rufie — prawa dłoń na rumplu
  man(m, {
    x: -0.02, y: 0.69, z: -1.14, s: 0.43, fullFace: true,
    stance: 0.7, handL: [0.14, 1.06, -0.99], handR: [-0.2, 0.99, -1.05],
    tunic: OWNER, sash: 0xe2b25a, headwear: hairBand(m, 0x8a8078),
  });
  // bębniarz na ławce przed platformą rufową — twarzą do wioślarzy (ku +Z)
  const rh = atak ? 1.08 : 0.94;
  m.add(m.body, box(0.26, 0.19, 0.16), WALE, 0, 0.5, -0.86);
  man(m, {
    x: 0, y: 0.58, z: -0.87, s: 0.4, seated: true,
    handL: [0.11, 0.91, -0.69], handR: [-0.11, rh, -0.7],
    tunic: 0x8c3a28, headwear: hairBand(m, 0x24160c),
  });
  m.add(m.body, cyl(0.035, 0.06, 0.2, 6), WOOD, 0, 0.5, -0.65);
  m.add(m.body, cyl(0.11, 0.09, 0.19, 12), 0xa4552c, 0, 0.69, -0.65);
  m.add(m.body, cyl(0.115, 0.115, 0.022, 12), 0xeadcb8, 0, 0.795, -0.65);
  m.add(m.body, cyl(0.116, 0.116, 0.028, 12, true), OWNER, 0, 0.7, -0.65);
  for (const [sx, hy] of [[1, 0.91], [-1, rh]] as const) {
    rope(m, [sx * 0.11, hy, -0.69], [sx * 0.04, hy - 0.08, -0.62], 0.015, RAIL);
  }
  // wojownik na dziobie: włócznia w prawej, tarcza w lewej; stoi obok osi (+X),
  // bo środkiem, na wysokości jego głowy, idzie sztag dziobowy. Dziób zwęża się,
  // więc stopy ma zsunięte ku osi i blisko siebie, na tylnej części platformy.
  // W ataku wysuwa się o 0,06 (dalej od głów wioślarzy) i jeszcze zsuwa stopy.
  const dz = atak ? 0.06 : 0;
  man(m, {
    x: 0.17, y: 0.69, z: 0.97 + dz, s: 0.44, stance: 0.45, stride: 0.4, footShift: atak ? -0.13 : -0.08, fullFace: true,
    handL: [0.235, 1.13, 1.1 + dz], handR: [-0.05, 1.12, 1.08 + dz],
    tunic: 0xe7d9b4, sash: OWNER, headwear: bronzeHelm(m, true),
  });
  shield(m, m.body, 0.235, 1.11, 1.17 + dz, 0.3, 0.18, OWNER, 0x9a5a30);
  rope(m, [-0.05, 0.72, 1.01 + dz], [-0.05, 1.75, 1.15 + dz], 0.018, WOOD);
  m.add(m.body, cyl(0.002, 0.045, 0.16, 6), BRONZE_LT, -0.05, 1.83, 1.159 + dz, 0.135);
  m.add(m.body, cyl(0.026, 0.026, 0.05, 6), BRONZE, -0.05, 1.74, 1.148 + dz, 0.135);
}

/**
 * Token galery. `poza`:
 *  - 'plyniecie' (domyślna) — pióra w wodzie w połowie pociągnięcia;
 *  - 'atak' — wiosła w zamachu ku rufie, żagiel pełniejszy.
 */
export function buildGaleraBrazG9(ownerColor: number, poza: GaleraPoza = 'plyniecie'): THREE.Group {
  const m = new G3Model(CACHE, ownerColor);
  const atak = poza === 'atak';
  hull(m);
  bow(m);
  stern(m);
  mastAndSail(m, atak);
  oarsAndRowers(m, atak);
  shields(m);
  officers(m, atak);
  return m.finish(`g9-galera-${poza}`);
}

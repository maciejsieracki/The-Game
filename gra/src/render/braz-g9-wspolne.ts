/**
 * braz-g9-wspolne.ts — wspólne klocki Galery i Wieży oblężniczej
 * (R-WEB-GRAFIKA-BRAZ-20261230-G9): bryła z przekrojów (klepki, żagiel,
 * pomost), mała postać załogi i tarcza. Styl avatara Roblox jak F1041,
 * warsztat kamien-ksztalty-g3.ts (tylko import, plik epoki kamienia bez zmian).
 *
 * Układ autorski (j.a.; 1 j.a. = 0,30·HEX_R): PRZÓD = +Z, Y w górę, podstawa
 * na y = 0. Korzeń modelu bez obrotu — widok bitwy nadpisuje `rotation.y`.
 */
import * as THREE from 'three';
import {
  G3Model, OWNER, OWNER_DK, box, cyl, ell, elbowIK, face, rbox, sweep,
  type P3, type Shape, type Tint,
} from './kamien-ksztalty-g3';

export const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
export const r3 = (p: THREE.Vector3): P3 => [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)];
const UP = new THREE.Vector3(0, 1, 0);

/** Czworokątny przekrój: rogi w kolejności obiegu. */
export type Quad = readonly [P3, P3, P3, P3];

/**
 * Bryła przez kolejne czworokątne przekroje (klepka kadłuba, płat żagla,
 * belka wygięta). Ściany mają osobne wierzchołki (ostre krawędzie „klocka"),
 * wzdłuż przekrojów cieniowanie gładkie.
 */
export function quadLoft(rows: readonly Quad[]): Shape {
  return {
    key: `ql:${JSON.stringify(rows)}`,
    make: () => {
      const n = rows.length;
      const pos: number[] = [], idx: number[] = [];
      const push = (p: P3): number => { pos.push(p[0], p[1], p[2]); return pos.length / 3 - 1; };
      for (let k = 0; k < 4; k++) {
        const ids = rows.map((q) => [push(q[k]!), push(q[(k + 1) % 4]!)] as const);
        for (let i = 0; i < n - 1; i++) {
          const a = ids[i]![0], b = ids[i]![1], c = ids[i + 1]![0], d = ids[i + 1]![1];
          idx.push(a, c, b, b, c, d);
        }
      }
      const first = rows[0]!.map(push), last = rows[n - 1]!.map(push);
      idx.push(first[0]!, first[1]!, first[2]!, first[0]!, first[2]!, first[3]!);
      idx.push(last[0]!, last[2]!, last[1]!, last[0]!, last[3]!, last[2]!);
      // nawinięcie na zewnątrz (znak objętości)
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
      let vol = 0;
      for (let i = 0; i < idx.length; i += 3) {
        a.fromArray(pos, idx[i]! * 3); b.fromArray(pos, idx[i + 1]! * 3); c.fromArray(pos, idx[i + 2]! * 3);
        vol += a.dot(b.cross(c));
      }
      if (vol < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]!; idx[i + 1] = idx[i + 2]!; idx[i + 2] = t; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1));
      g.computeVertexNormals();
      return g;
    },
  };
}

/** Lina / cienkie drzewce między punktami. */
export function rope(m: G3Model, a: P3, b: P3, r: number, tint: Tint, parent: THREE.Object3D = m.body): void {
  m.rod(parent, v(...(a as [number, number, number])), v(...(b as [number, number, number])), r, r, tint, 4);
}

/** Okrągła tarcza ze skóry/drewna z obręczą, umbem i nitami; lico ku +Z grupy. */
export function shield(m: G3Model, parent: THREE.Object3D, x: number, y: number, z: number, yaw: number, r: number, field: Tint, rim: Tint): void {
  const g = m.group(parent, x, y, z, yaw);
  m.add(g, cyl(r, r, 0.045, 10), field, 0, 0, 0, Math.PI / 2);
  m.add(g, cyl(r * 1.08, r * 1.08, 0.028, 10, true), rim, 0, 0, 0.004, Math.PI / 2);
  m.add(g, ell(r * 0.3, r * 0.3, r * 0.2, 8, 5), { metal: 0xcf9234 }, 0, 0, 0.028);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    m.add(g, box(r * 0.11, r * 0.11, 0.012), { metal: 0xd9a84c }, Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66, 0.026);
  }
}

// ── załoga ────────────────────────────────────────────────────────────────
export interface Man {
  /** punkt siedzenia / stóp w układzie modelu */
  x: number; y: number; z: number;
  ry?: number;
  /** skala postaci (1 = 2,0 j.a. wzrostu) */
  s: number;
  seated?: boolean;
  /** rozstaw stóp stojącej postaci (1 = domyślny, mniej = węziej) */
  stance?: number;
  /** wykrok stojącej postaci (1 = domyślny, mniej = stopy bliżej siebie wzdłuż) */
  stride?: number;
  /** przesunięcie obu stóp w bok względem bioder (układ postaci) */
  footShift?: number;
  /** skala samej głowy (wioślarze w szeregu mają mniejsze, żeby było widać tułów) */
  head?: number;
  /** pochylenie tułowia do przodu (rad) */
  lean?: number;
  /** dłonie w układzie MODELU */
  handL: P3; handR: P3;
  skin?: number;
  tunic: Tint;
  sash?: Tint;
  /** pełna twarz z warsztatu (postacie pierwszoplanowe); inaczej lekka */
  fullFace?: boolean;
  /** nakrycie głowy / włosy (układ głowy, środek = środek głowy) */
  headwear?: (h: THREE.Group) => void;
}

export interface ManPoints { handL: THREE.Vector3; handR: THREE.Vector3 }

const SKIN = 0xd89a62;
const SKIN_DK = 0xa86a40;
const LINE = 0x1b110b;

/**
 * Mała postać załogi. Lokalnie: biodra na wysokości 0 (siedząca) albo 0,86
 * (stojąca), przód +Z. Ramiona są prowadzone IK do podanych punktów modelu.
 */
export function man(m: G3Model, o: Man): ManPoints {
  const skin = o.skin ?? SKIN;
  const d = m.group(m.body, o.x, o.y, o.z, o.ry ?? 0);
  d.scale.setScalar(o.s);
  const hip = o.seated ? 0.1 : 0.86;
  if (o.seated) {
    for (const sx of [-1, 1]) {
      m.add(d, rbox(0.22, 0.2, 0.52, 0.08, 2), o.tunic, sx * 0.14, 0.12, 0.22).name = 'g9:noga-siedzaca';
      m.add(d, rbox(0.19, 0.42, 0.2, 0.08, 2), skin, sx * 0.14, -0.04, 0.46, 0.5).name = 'g9:noga-siedzaca';
    }
  } else {
    const k = o.stance ?? 1;
    for (const [sx, step] of [[1, 0.14], [-1, -0.16]] as const) {
      const fx = sx * 0.17 * k + (o.footShift ?? 0), fz = step * (o.stride ?? 1);
      const g = m.frame(d, v(fx, 0.1, fz), v(sx * 0.14 * k, hip, 0));
      m.add(g.g, rbox(0.22, +(g.len + 0.06).toFixed(3), 0.23, 0.08, 2), skin, 0, g.len / 2, 0).name = 'g9:noga-stojaca';
      m.add(g.g, rbox(0.232, 0.05, 0.242, 0.02, 2), 0x5a361e, 0, 0.1, 0).name = 'g9:noga-stojaca';
      m.add(d, rbox(0.24, 0.13, 0.34, 0.05, 2), 0x6b4424, fx, 0.065, fz + 0.05).name = 'g9:noga-stojaca';
    }
  }
  // tułów (z pochyleniem) + biodra; postacie drugoplanowe mają rzadsze zaokrąglenia
  const n = o.fullFace ? 3 : 2;
  const up = m.group(d, 0, hip, 0, 0, o.lean ?? 0);
  m.add(up, rbox(0.56, 0.3, 0.34, 0.1, 2), o.tunic, 0, 0.02, 0);
  m.add(up, rbox(0.6, 0.46, 0.36, 0.13, n), o.tunic, 0, 0.32, 0);
  m.add(up, rbox(0.625, 0.09, 0.39, 0.03, 2), o.sash ?? OWNER, 0, 0.09, 0);
  m.add(up, rbox(0.3, 0.06, 0.26, 0.02, 2), skin, 0, 0.55, 0.01);
  const h = m.group(up, 0, 0.84 - 0.27 * (1 - (o.head ?? 1)), 0.01);
  h.scale.setScalar(o.head ?? 1);
  m.add(h, rbox(0.6, 0.55, 0.54, 0.18, n), skin);
  if (o.fullFace) {
    face(m, h, { skin, skinDk: SKIN_DK, lip: 0x8c3a2a, iris: 0x4a2c14, line: LINE, brow: 0x24140a, eye: 1.15, browW: 0.024, smile: 0.004 }, 0.27);
  } else {
    for (const sx of [-1, 1]) {
      m.cluster(h, [
        [ell(0.066, 0.056, 0.02, 8, 5), 0xfbf6ea, 0, 0, 0],
        [ell(0.034, 0.04, 0.016, 6, 4), LINE, -sx * 0.006, -0.002, 0.014],
      ], sx * 0.125, 0.0, 0.272);
      m.add(h, box(0.13, 0.032, 0.02), 0x24140a, sx * 0.13, 0.095, 0.272, 0, 0, -sx * 0.1);
    }
    m.add(h, box(0.14, 0.028, 0.02), 0x6e2c1e, 0, -0.145, 0.272);
  }
  o.headwear?.(h);

  // ramiona: bark → łokieć → dłoń w układzie tułowia
  d.updateMatrixWorld(true);
  m.root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(up.matrixWorld).invert();
  const toLocal = (p: P3): THREE.Vector3 => v(p[0], p[1], p[2]).applyMatrix4(m.body.matrixWorld).applyMatrix4(inv);
  const out: THREE.Vector3[] = [];
  for (const [sx, target] of [[1, o.handL], [-1, o.handR]] as const) {
    const S = v(sx * 0.38, 0.46, 0);
    const H = toLocal(target);
    const reach = H.clone().sub(S);
    const L = Math.max(0.3, reach.length() * 0.52);
    const E = elbowIK(S, H, [sx * 0.9, -0.5, -0.25], L, L);
    m.add(up, ell(0.12, 0.12, 0.12, 6, 4), o.tunic, S.x, S.y, S.z);
    m.add(up, sweep([r3(S), r3(E), r3(H)], { w: 0.105, seg: 6, rad: 6, taper: [1, 0.85, 0.66] }), skin);
    m.add(up, rbox(0.15, 0.15, 0.15, 0.06, 2), skin, H.x, H.y, H.z);
    out.push(v(...(target as [number, number, number])));
  }
  return { handL: out[0]!, handR: out[1]! };
}

/** Krótkie włosy (albo lniana czapka) z opaską w kolorze gracza. */
export function hairBand(m: G3Model, hair: number): (h: THREE.Group) => void {
  return (h) => {
    m.add(h, rbox(0.61, 0.15, 0.55, 0.065, 2), hair, 0, 0.25, -0.015);
    m.add(h, rbox(0.62, 0.4, 0.14, 0.06, 2), hair, 0, 0.03, -0.24);
    m.add(h, rbox(0.66, 0.085, 0.6, 0.025, 2), OWNER, 0, 0.165, 0);
    m.add(h, rbox(0.08, 0.24, 0.05, 0.02, 2), OWNER, 0.07, 0.04, -0.33, 0.3);
  };
}

/** Hełm z brązu z daszkiem, nakarcznikiem i pióropuszem w kolorze gracza. */
export function bronzeHelm(m: G3Model, crest: boolean): (h: THREE.Group) => void {
  const BR = { metal: 0xc98f35 } as const;
  return (h) => {
    m.add(h, rbox(0.66, 0.26, 0.6, 0.12, 4), BR, 0, 0.24, -0.005);
    m.add(h, rbox(0.7, 0.07, 0.64, 0.025, 3), { metal: 0xe0b055 }, 0, 0.14, 0);
    m.add(h, rbox(0.62, 0.34, 0.14, 0.06, 2), BR, 0, -0.04, -0.27);
    for (const sx of [-1, 1]) m.add(h, rbox(0.09, 0.3, 0.2, 0.035, 2), BR, sx * 0.31, -0.02, 0.06);
    if (crest) {
      m.add(h, rbox(0.1, 0.1, 0.34, 0.04, 2), { metal: 0xe0b055 }, 0, 0.4, -0.02);
      m.add(h, rbox(0.09, 0.2, 0.52, 0.045, 3), OWNER, 0, 0.53, -0.06);
      m.add(h, rbox(0.085, 0.24, 0.14, 0.05, 2), OWNER_DK, 0, 0.36, -0.37, 0.5);
    }
  };
}

/** Kieruje mesh osią Y wzdłuż `dir` (np. pióro wiosła). */
export function alignY(mesh: THREE.Object3D, dir: THREE.Vector3): void {
  mesh.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
}

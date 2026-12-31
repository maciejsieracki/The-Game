/**
 * braz-g8-zulu.ts — Zulusi: „Impi” i „uThulwana (Białe Tarcze)”
 * (R-WEB-GRAFIKA-BRAZ-20261230-G8; opisy: dyspozycje/autobot/runs/…-G8/opisy-jednostek.md).
 *
 * Impi = młody pułk: wypad z iklwa, ciemna tarcza z białymi łatami, czarne pióra.
 * uThulwana = żonaci weterani: isicoco, pióro żurawia, biała wielka tarcza, białe ogony, sztandar.
 */
import * as THREE from 'three';
import {
  C, V, TEAM, Sculpt, rbox, ell, cyl, surf, unit, head, hairCap, headBand, headPatch, headPoint, earFlap,
  torso, chestLines, necklace, torsoPoint, torsoZ, garment, torsoRim, leg, arm, cuff, tassels, fist,
  feather, wrap, type Skin, type Col,
} from './braz-g8-avatar';

const ZULU: Skin = { skin: 0x91552f, skinDk: 0x6a3a1f, hair: 0x1c1009, iris: 0x3b1c09 };
const Z = {
  fur: 0x4a2c16, furLt: 0x7d5530, hide: 0x5a2f18, hideDk: 0x2c1a10, calf: 0x8b5a32,
  white: 0xf3eee0, cream: 0xe4d6b4, leopard: 0xd59b3c, crane: 0x8fa3bd, craneDk: 0x566580,
  rust: 0xa5562a,
} as const;

// ── tarcza isihlangu ────────────────────────────────────────────────────────

interface ShieldSpec { a: number; b: number; face: number; rim: number; bulge: number }

/** z lica tarczy w punkcie (x, y). */
const shieldZ = (sp: ShieldSpec, x: number): number => sp.bulge * (1 - Math.min(1, (x / sp.a) ** 2));

/** Punkt na lekko spiczastym owalu: kąt th, promień względny r. */
function ovalPt(sp: ShieldSpec, th: number, r: number): [number, number] {
  const c = Math.cos(th), sn = Math.sin(th);
  return [sp.a * r * Math.sign(c) * Math.pow(Math.abs(c), 1.05), sp.b * r * Math.sign(sn) * Math.pow(Math.abs(sn), 0.92)];
}

/** Łata (nieregularna plama) na licu tarczy. */
function blotch(
  s: Sculpt, g: THREE.Object3D, sp: ShieldSpec, cx: number, cy: number, rx: number, ry: number,
  phase: number, col: Col, lift = 0.006,
): void {
  s.add(g, surf(18, 3, (u, v) => {
    const th = -u * Math.PI * 2;
    const k = v * (1 + 0.22 * Math.sin(3 * th + phase) + 0.12 * Math.sin(5 * th - phase * 2));
    let x = cx + Math.cos(th) * rx * k, y = cy + Math.sin(th) * ry * k;
    // nie wychodź poza tarczę
    const n = Math.hypot(x / (sp.a * 0.93), y / (sp.b * 0.93));
    if (n > 1) { x /= n; y /= n; }
    return V(x, y, shieldZ(sp, x) + lift);
  }), col, { grain: 0.08 });
}

/** Tarcza z drzewcem, łatami, dwoma rzędami rzemieni i kitą. Układ: środek tarczy, +z = lico. */
function shield(s: Sculpt, sh: THREE.Group, sp: ShieldSpec, patches: (p: typeof blotch) => void): void {
  s.add(sh, surf(36, 7, (u, v) => {
    const [x, y] = ovalPt(sp, -u * Math.PI * 2, v);
    return V(x, y, shieldZ(sp, x));
  }), sp.face, { grain: 0.05 });
  s.add(sh, surf(36, 5, (u, v) => {
    const [x, y] = ovalPt(sp, u * Math.PI * 2, v);
    return V(x, y, shieldZ(sp, x) - 0.034);
  }), Z.calf, { grain: 0.09 });
  const rim: THREE.Vector3[] = [];
  for (let i = 0; i < 40; i++) {
    const [x, y] = ovalPt(sp, (i / 40) * Math.PI * 2, 1);
    rim.push(V(x, y, shieldZ(sp, x) - 0.017));
  }
  s.tube(sh, rim, sp.rim, { w: 0.028, t: 0.028, closed: true, seg: 56, rad: 5 });
  patches(blotch);
  // amagabelo: dwa pionowe rzędy przeplecionych pasków w barwie gracza
  for (const x of [-0.075, 0.075]) {
    for (let i = -4; i <= 4; i++) {
      const y = i * sp.b * 0.155;
      s.add(sh, rbox(0.072, 0.056, 0.022, 0.009), TEAM, { x, y, z: shieldZ(sp, x) + 0.014, rz: x > 0 ? 0.12 : -0.12 });
    }
  }
  s.tube(sh, [V(0, -sp.b * 0.9, shieldZ(sp, 0) + 0.008), V(0, sp.b * 0.9, shieldZ(sp, 0) + 0.008)], Z.hideDk,
    { w: 0.014, t: 0.008, seg: 1, rad: 4, nrm: V(0, 0, 1) });
  // umgobo: drzewiec za tarczą, z kitą na górze
  s.tube(sh, [V(0, -sp.b - 0.1, -0.045), V(0, sp.b + 0.14, -0.045)], C.wood, { w: 0.027, seg: 1, rad: 7, nrm: V(0, 0, 1) });
  s.add(sh, ell(0.05, 0.05, 0.05, 8, 6), C.woodDk, { y: -sp.b - 0.11, z: -0.045 });
  const tip = s.grp(sh, 0, sp.b + 0.1, -0.045);
  s.add(tip, ell(0.07, 0.11, 0.07, 10, 7), TEAM, { y: 0.07 });
  tassels(s, tip, 0.03, 0.04, 9, 0.11, 0.03, [TEAM, Z.fur], -1, 0.45);
  // uchwyt z tyłu
  s.tube(sh, [V(0, -0.16, -0.05), V(0, -0.09, -0.12), V(0, 0.09, -0.12), V(0, 0.16, -0.05)], C.leatherDk,
    { w: 0.028, t: 0.018, seg: 10, rad: 5, nrm: V(0, 0, -1) });
}

/** Ustawia grupę tarczy: środek `c`, lico w kierunku `n`, przechył `roll`. */
function shieldGroup(s: Sculpt, c: THREE.Vector3, n: THREE.Vector3, roll: number): THREE.Group {
  const sh = s.grp(s.root, c.x, c.y, c.z);
  const z = n.clone().normalize();
  const x = V(0, 1, 0).cross(z).normalize();
  sh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, z.clone().cross(x), z));
  sh.rotateZ(roll);
  return sh;
}

// ── broń ────────────────────────────────────────────────────────────────────

/** Iklwa w układzie pięści (+y = ku grotowi): krótki gruby drzewiec, szeroki liściasty grot. */
function iklwa(s: Sculpt, g: THREE.Object3D, down: number, up: number): void {
  s.tube(g, [V(0, -down, 0), V(0, up, 0)], C.wood, { w: 0.036, seg: 1, rad: 8, nrm: V(0, 0, 1) });
  s.add(g, ell(0.048, 0.042, 0.048, 8, 6), C.woodDk, { y: -down });
  wrap(s, g, up - 0.09, up, 0.04, 4, C.leatherDk);
  wrap(s, g, -0.15, -0.09, 0.038, 2.5, Z.cream);
  const bl = (u: number): number => (u < 0.3 ? 0.3 + 0.7 * Math.sin((u / 0.3) * Math.PI / 2) : Math.max(0.04, Math.pow(Math.cos(((u - 0.3) / 0.7) * Math.PI / 2), 0.8)));
  s.tube(g, [V(0, up, 0), V(0, up + 0.42, 0)], C.bronze, { w: 0.088, t: 0.024, seg: 14, rad: 8, nrm: V(0, 0, 1), taper: bl });
  s.tube(g, [V(0, up, 0.022), V(0, up + 0.36, 0.012)], C.bronzeLt, { w: 0.012, t: 0.01, seg: 6, rad: 4, nrm: V(0, 0, 1) });
  s.tube(g, [V(0, up, -0.022), V(0, up + 0.36, -0.012)], C.bronzeLt, { w: 0.012, t: 0.01, seg: 6, rad: 4, nrm: V(0, 0, 1) });
  s.add(g, cyl(0.044, 0.04, 0.05, 10), C.bronzeDk, { y: up + 0.015 });
}

/** Knobkerrie (iwisa): pałka z kulistą głowicą. */
function knobkerrie(s: Sculpt, a: THREE.Vector3, b: THREE.Vector3): void {
  s.tube(s.root, [a, b], C.woodDk, { w: 0.026, seg: 1, rad: 7, nrm: V(0, 0, 1) });
  s.add(s.root, ell(0.072, 0.072, 0.072, 12, 9), C.wood, { x: b.x, y: b.y, z: b.z, grain: 0.1 });
}

/** Kita amashoba na kończynie: opaska w barwie gracza + pierścień białych ogonów. */
function shoba(s: Sculpt, par: THREE.Object3D, y: number, d: number, len: number, n: number, dir: number): void {
  cuff(s, par, y - dir * 0.02, 0.066, d + 0.012, TEAM);
  cuff(s, par, y + dir * 0.022, 0.035, d + 0.02, Z.cream);
  tassels(s, par, y + dir * 0.025, d / 2, n, len, 0.032, [Z.white, Z.white, Z.cream], dir, 0.3);
}

// ── Impi ────────────────────────────────────────────────────────────────────

function sculptImpi(): Sculpt {
  const s = new Sculpt(41);
  const shin = (lo: THREE.Group): void => shoba(s, lo, 0.055, 0.22, 0.14, 13, 1);
  leg(s, ZULU, { sx: 1, knee: [0.02, 0.18], ankle: [0.02, 0.22], yaw: 0.12, shinDeco: shin });
  leg(s, ZULU, { sx: -1, knee: [-0.02, -0.09], ankle: [-0.03, -0.24], yaw: -0.45, shinDeco: shin });

  // biodra: umutsha, isinene z ogonków i fartuch w barwie gracza, ibheshu z tyłu
  const hips = s.grp(s.root, 0, 0, 0, 0.05);
  s.add(hips, rbox(0.52, 0.19, 0.32, 0.09), Z.hideDk, { y: 0.755 });
  garment(s, hips, C.leather, 0.775, 0.85, 0.03, 0, 0.06);
  torsoRim(s, hips, 0.812, 0.05, 0.018, TEAM);
  for (let i = 0; i < 15; i++) {
    const th = -1.15 + (2.3 * i) / 14;
    if (Math.abs(th) < 0.3) continue;
    const p0 = torsoPoint(th, 0.8, 0.045), o = V(Math.sin(th), 0, Math.cos(th));
    const len = 0.27 + 0.05 * Math.sin(i * 2.7);
    const p1 = p0.clone().addScaledVector(o, 0.07).add(V(0, -len * 0.5, 0));
    const p2 = p0.clone().addScaledVector(o, 0.085).add(V(0, -len, 0));
    s.tube(hips, [p0, p1, p2], [Z.fur, Z.furLt, Z.cream][i % 3]!,
      { w: 0.038, t: 0.026, seg: 5, rad: 5, nrm: o, taper: (u) => 0.75 + 0.4 * Math.sin(u * Math.PI) - 0.2 * u });
  }
  // fartuch przedni (kolor gracza) z koralikami i frędzlami
  s.add(hips, surf(8, 6, (u, v) => {
    const t = 1 - v, x = (u - 0.5) * (0.21 + 0.08 * t);
    return V(x, 0.8 - 0.32 * t, 0.235 + 0.085 * Math.pow(t, 0.7) - 0.6 * x * x);
  }), TEAM);
  s.add(hips, surf(8, 6, (u, v) => {
    const t = 1 - v, x = (0.5 - u) * (0.21 + 0.08 * t);
    return V(x, 0.8 - 0.32 * t, 0.222 + 0.085 * Math.pow(t, 0.7) - 0.6 * x * x);
  }), C.leatherDk);
  for (const t of [0.22, 0.82]) {
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) / 6 * (0.19 + 0.07 * t);
      s.add(hips, rbox(0.028, 0.034, 0.014, 0.006), i % 2 ? Z.white : C.black,
        { x, y: 0.8 - 0.32 * t, z: 0.238 + 0.085 * Math.pow(t, 0.7) - 0.6 * x * x, detail: i % 2 === 1 });
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.033;
    s.tube(hips, [V(x, 0.485, 0.318 - 0.6 * x * x), V(x * 1.06, 0.41, 0.33 - 0.6 * x * x)], i % 2 ? TEAM : Z.cream,
      { w: 0.012, seg: 2, rad: 4, nrm: V(0, 0, 1), taper: (u) => 1 - 0.4 * u });
  }
  // ibheshu: płat cielęcej skóry z tyłu, obszycie w barwie gracza
  const flapPt = (u: number, v: number, lift: number): THREE.Vector3 => {
    const t = 1 - v, x = (u - 0.5) * (0.42 + 0.18 * t);
    return V(x, 0.83 - (0.4 + 0.03 * Math.sin(u * 12)) * t, -(0.215 + 0.12 * Math.pow(t, 0.8) - 0.45 * x * x + lift));
  };
  s.add(hips, surf(10, 7, (u, v) => flapPt(1 - u, v, 0)), Z.calf, { grain: 0.1 });
  s.add(hips, surf(10, 7, (u, v) => flapPt(u, v, -0.016)), Z.hideDk);
  s.add(hips, surf(10, 2, (u, v) => flapPt(1 - u, 0.04 + v * 0.17, 0.006)), TEAM);
  for (const [u, v, r] of [[0.28, 0.66, 0.05], [0.68, 0.5, 0.065], [0.44, 0.34, 0.035], [0.78, 0.8, 0.035]] as const) {
    const c = flapPt(u, v, 0.008);
    s.add(hips, ell(r, r * 0.75, 0.01, 10, 6), Z.white, { x: c.x, y: c.y, z: c.z, rx: 0.22, detail: r < 0.04 });
  }

  // tors nagi: mięśnie, koralikowy pas przez pierś i plecy, naszyjnik
  const up = s.grp(s.root, 0, 0, 0, 0.12);
  torso(s, up, ZULU);
  chestLines(s, up, ZULU);
  for (const th of [1, -1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const x = -0.2 + 0.43 * t, y = 1.29 - 0.43 * t;
      pts.push(V(x, y, th * torsoZ(x, y, 0.014)));
    }
    s.tube(up, pts, TEAM, { w: 0.028, t: 0.012, seg: 16, rad: 5, nrm: V(0, 0, th) });
    for (let i = 1; i < 8; i++) {
      const p = pts[i]!;
      s.add(up, rbox(0.022, 0.022, 0.014, 0.006), i % 2 ? Z.white : C.black, { x: p.x, y: p.y, z: p.z + th * 0.012, detail: true });
    }
  }
  necklace(s, up, 1.22, 0.1, 9, [Z.white, TEAM, C.black], 0.032, 0.022);

  // prawa ręka: pchnięcie iklwa od dołu
  const SR = V(-0.39, 1.21, 0.02), ER = V(-0.56, 0.97, 0.02), HR_ = V(-0.5, 0.9, 0.34);
  arm(s, ZULU, SR, ER, HR_, V(0.3, 0.4, 0.8), { upperDeco: (u, L) => shoba(s, u, L * 0.5, 0.215, 0.14, 11, 1) });
  const sp = s.frame(s.root, HR_, HR_.clone().add(V(-0.22, 0.7, 0.68)), HR_.clone().sub(ER));
  fist(s, ZULU, sp, 1);
  iklwa(s, sp, 0.3, 0.3);

  // lewa ręka i tarcza młodego pułku (ciemna z białymi łatami)
  const SL = V(0.39, 1.21, -0.02), EL = V(0.56, 0.97, 0.04), HL = V(0.5, 0.98, 0.29);
  arm(s, ZULU, SL, EL, HL, V(-0.5, 0.2, 0.7), { upperDeco: (u, L) => shoba(s, u, L * 0.5, 0.215, 0.14, 11, 1) });
  const nS = V(0.36, 0.03, 0.93).normalize();
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.1, 1, 0)), V(-0.8, 0, 0.6));
  fist(s, ZULU, fl, -1);
  const sh = shieldGroup(s, HL.clone().addScaledVector(nS, 0.17).add(V(0.03, -0.02, 0)), nS, -0.09);
  const spec: ShieldSpec = { a: 0.285, b: 0.55, face: Z.hide, rim: Z.hideDk, bulge: 0.075 };
  shield(s, sh, spec, (p) => {
    p(s, sh, spec, -0.17, 0.26, 0.11, 0.15, 0.4, Z.white);
    p(s, sh, spec, 0.18, 0.1, 0.09, 0.13, 2.2, Z.white);
    p(s, sh, spec, -0.14, -0.18, 0.09, 0.11, 4.1, Z.white);
    p(s, sh, spec, 0.13, -0.33, 0.11, 0.13, 1.3, Z.white);
    p(s, sh, spec, 0.06, 0.43, 0.08, 0.07, 3.0, Z.white);
  });

  // knobkerrie za pasem (prawy bok, skośnie w tył)
  knobkerrie(s, V(-0.3, 0.72, 0.02), V(-0.43, 1.02, -0.3));

  // głowa: okrzyk, futrzana opaska umqele z koralikami, klapki, czarne pióra
  const g = head(s, ZULU, { yaw: 0.14, mouth: 'shout', angry: true, paint: Z.white });
  hairCap(s, g, ZULU.hair, { front: 0.7, side: 0.2, back: -0.5 });
  headBand(s, g, 0.128, 0.222, 0.046, Z.fur);
  headBand(s, g, 0.162, 0.19, 0.06, TEAM);
  for (let i = -3; i <= 3; i++) {
    const p = headPoint(i * 0.22, 0.6, 0.068);
    s.add(g, rbox(0.02, 0.02, 0.012, 0.005), Z.white, { x: p.x, y: 0.176, z: p.z, ry: i * 0.22, detail: true });
  }
  for (const q of [-1, 1] as const) {
    const b = earFlap(s, g, q, 0.14, -0.13, Z.furLt, Z.cream);
    for (let i = -1; i <= 1; i++) {
      s.tube(g, [V(b.x, b.y, b.z + i * 0.035), V(b.x + q * 0.012, b.y - 0.1 + Math.abs(i) * 0.02, b.z + i * 0.045)], i ? Z.white : TEAM,
        { w: 0.02, t: 0.014, seg: 2, rad: 4, nrm: V(q, 0, 0) });
    }
  }
  // isakabuli: pęk czarnych piór opadających w tył
  for (let i = 0; i < 9; i++) {
    const f = (i - 4) / 4;
    const base = headPoint(Math.PI - f * 0.9, 0.85 - 0.12 * Math.abs(f), 0.02);
    const mid = V(base.x * 1.4 + f * 0.09, base.y + 0.23 - 0.09 * Math.abs(f), base.z - 0.14);
    const end = V(base.x * 1.6 + f * 0.17, base.y + 0.04 - 0.2 * Math.abs(f) - (i % 2) * 0.05, base.z - 0.36);
    feather(s, g, base, mid, end, 0.05, i % 3 === 1 ? 0x2a2a3c : C.black, V(f * 0.4, 0.7, -0.6), null);
  }
  for (const q of [-1, 1]) {
    const base = headPoint(q * 1.0, 0.85, 0.035);
    s.add(g, ell(0.055, 0.045, 0.055, 9, 6), C.black, { x: base.x, y: base.y, z: base.z });
    feather(s, g, base, V(q * 0.27, 0.38, 0.02), V(q * 0.37, 0.43, -0.19), 0.055, C.black, V(q, 0.5, 0.4), null);
  }
  return s;
}

// ── uThulwana ───────────────────────────────────────────────────────────────

function sculptUThulwana(): Sculpt {
  const s = new Sculpt(53);
  const shin = (lo: THREE.Group): void => shoba(s, lo, 0.04, 0.235, 0.2, 13, 1);
  leg(s, ZULU, { sx: 1, knee: [0.015, 0.05], ankle: [0.025, 0.08], yaw: 0.2, shinDeco: shin });
  leg(s, ZULU, { sx: -1, knee: [-0.015, -0.03], ankle: [-0.03, -0.06], yaw: -0.24, shinDeco: shin });

  // biodra: gęsta spódniczka z ogonków, lamparci płat z tyłu
  const hips = s.grp(s.root);
  s.add(hips, rbox(0.54, 0.2, 0.33, 0.095), Z.hideDk, { y: 0.755 });
  garment(s, hips, Z.leopard, 0.77, 0.86, 0.032, 0, 0.14);
  torsoRim(s, hips, 0.815, 0.055, 0.02, TEAM);
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 22; i++) {
      const th = ((i + r * 0.5) / 22) * Math.PI * 2;
      const o = V(Math.sin(th), 0, Math.cos(th));
      const p0 = torsoPoint(th, 0.8 - r * 0.015, 0.05 - r * 0.02);
      const len = (r ? 0.36 : 0.26) + 0.04 * Math.sin(i * 3.1);
      const p1 = p0.clone().addScaledVector(o, 0.06).add(V(0, -len * 0.5, 0));
      const p2 = p0.clone().addScaledVector(o, 0.075).add(V(0, -len, 0));
      s.tube(hips, [p0, p1, p2], r ? [Z.fur, Z.furLt][i % 2]! : [Z.white, Z.cream, Z.white, Z.furLt][i % 4]!,
        { w: 0.038, t: 0.024, seg: 4, rad: 4, nrm: o, taper: (u) => 0.7 + 0.45 * Math.sin(u * Math.PI) - 0.25 * u, detail: r === 1 && i % 2 === 1 });
    }
  }
  const flapPt = (u: number, v: number, lift: number): THREE.Vector3 => {
    const t = 1 - v, x = (u - 0.5) * (0.3 + 0.14 * t);
    return V(x, 0.83 - 0.5 * t, -(0.27 + 0.12 * Math.pow(t, 0.8) - 0.45 * x * x + lift));
  };
  s.add(hips, surf(8, 8, (u, v) => flapPt(1 - u, v, 0)), Z.leopard, { grain: 0.1 });
  s.add(hips, surf(8, 8, (u, v) => flapPt(u, v, -0.016)), Z.hideDk);
  s.add(hips, surf(8, 2, (u, v) => flapPt(1 - u, v * 0.14, 0.006)), TEAM);
  for (const [u, v] of [[0.25, 0.8], [0.55, 0.72], [0.8, 0.84], [0.35, 0.55], [0.7, 0.48], [0.2, 0.32], [0.5, 0.3], [0.78, 0.22]] as const) {
    const c = flapPt(u, v, 0.008);
    s.add(hips, ell(0.026, 0.022, 0.008, 8, 5), C.black, { x: c.x, y: c.y, z: c.z, rx: 0.2 });
    s.add(hips, ell(0.011, 0.01, 0.008, 6, 4), Z.rust, { x: c.x, y: c.y, z: c.z - 0.005, rx: 0.2, detail: true });
  }

  // tors: kołnierz z białych ogonów na piersi i plecach, naszyjnik iziqu
  const up = s.grp(s.root);
  torso(s, up, ZULU);
  chestLines(s, up, ZULU);
  for (let i = 0; i < 26; i++) {
    const th = (i / 26) * Math.PI * 2;
    const o = V(Math.sin(th), 0, Math.cos(th));
    const side = Math.abs(Math.sin(th));
    const len = 0.19 - 0.07 * side + 0.025 * Math.sin(i * 2.9);
    const p0 = torsoPoint(th, 1.31, -0.04), p1 = torsoPoint(th, 1.31 - len * 0.45, 0.04), p2 = torsoPoint(th, 1.31 - len, 0.055);
    s.tube(up, [p0, p1.addScaledVector(o, 0.008), p2], [Z.white, Z.white, Z.cream][i % 3]!,
      { w: 0.038, t: 0.024, seg: 4, rad: 5, nrm: o, taper: (u) => 0.85 + 0.3 * Math.sin(u * Math.PI) - 0.45 * u });
  }
  torsoRim(s, up, 1.315, 0.02, 0.028, TEAM);
  necklace(s, up, 1.01, 0.17, 15, [C.wood, C.woodDk, C.wood], 0.036, 0.03);
  // rzemień sztandaru przez plecy i pierś
  for (const th of [1, -1]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6, x = -0.21 + 0.44 * t, y = 1.16 - 0.3 * t;
      pts.push(V(x, y, th * torsoZ(x, y, 0.012)));
    }
    s.tube(up, pts, C.leatherDk, { w: 0.022, t: 0.012, seg: 12, rad: 5, nrm: V(0, 0, th) });
  }

  // sztandar na plecach: proporzec w barwie gracza, biały ogon na grocie
  const pole = s.grp(s.root, -0.17, 0, -0.27);
  s.tube(pole, [V(0, 0.8, 0), V(-0.04, 2.3, -0.03)], C.woodDk, { w: 0.022, seg: 1, rad: 7, nrm: V(0, 0, 1) });
  // uchwyt drzewca na rzemieniu (styk z plecami)
  s.add(pole, rbox(0.085, 0.075, 0.11, 0.022), C.leatherDk, { x: -0.006, y: 1.13, z: 0.035 });
  const flag = s.grp(pole, -0.04, 2.1, -0.028);
  const flagPt = (u: number, v: number, lift: number): THREE.Vector3 =>
    V(-u * 0.38, (v - 0.5) * (0.3 - 0.16 * u) - 0.04 * u * u, 0.03 * Math.sin(u * 5) + lift);
  s.add(flag, surf(10, 3, (u, v) => flagPt(1 - u, v, 0.008)), TEAM);
  s.add(flag, surf(10, 3, (u, v) => flagPt(u, v, -0.008)), TEAM);
  s.add(flag, surf(10, 1, (u, v) => flagPt(1 - u, 0.43 + v * 0.14, 0.013)), Z.white);
  s.add(flag, surf(10, 1, (u, v) => flagPt(u, 0.43 + v * 0.14, -0.013)), Z.white);
  s.add(pole, ell(0.055, 0.075, 0.055, 10, 7), Z.white, { x: -0.04, y: 2.32, z: -0.03 });
  const tail = s.grp(pole, -0.04, 2.31, -0.03);
  tassels(s, tail, 0, 0.035, 8, 0.12, 0.03, [Z.white, Z.cream], -1, 0.5);

  // prawa ręka: iklwa pionowo
  const SR = V(-0.39, 1.21, 0), ER = V(-0.56, 0.96, 0.04), HR_ = V(-0.57, 0.98, 0.34);
  const armDeco = {
    upperDeco: (u: THREE.Group, L: number): void => shoba(s, u, L * 0.38, 0.22, 0.2, 12, 1),
    foreDeco: (f: THREE.Group, L: number): void => shoba(s, f, L - 0.19, 0.185, 0.09, 11, 1),
  };
  arm(s, ZULU, SR, ER, HR_, V(0.2, 0.9, 0.1), armDeco);
  const sp = s.frame(s.root, HR_, HR_.clone().add(V(-0.06, 1, 0.04)), HR_.clone().sub(ER));
  fist(s, ZULU, sp, 1);
  iklwa(s, sp, 0.52, 0.38);
  knobkerrie(s, V(-0.32, 0.7, 0.04), V(-0.45, 0.99, -0.22));

  // lewa ręka i wielka BIAŁA tarcza
  const SL = V(0.39, 1.21, -0.02), EL = V(0.57, 0.97, 0.02), HL = V(0.52, 0.96, 0.27);
  arm(s, ZULU, SL, EL, HL, V(-0.5, 0.2, 0.7), armDeco);
  const nS = V(0.32, 0.02, 0.95).normalize();
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.05, 1, 0)), V(-0.8, 0, 0.6));
  fist(s, ZULU, fl, -1);
  const sh = shieldGroup(s, HL.clone().addScaledVector(nS, 0.17).add(V(0.07, -0.02, 0)), nS, -0.04);
  const spec: ShieldSpec = { a: 0.31, b: 0.66, face: Z.white, rim: Z.calf, bulge: 0.085 };
  shield(s, sh, spec, (p) => {
    p(s, sh, spec, -0.21, 0.36, 0.07, 0.11, 1.1, Z.rust);
    p(s, sh, spec, 0.2, -0.3, 0.075, 0.13, 3.4, Z.rust);
    p(s, sh, spec, -0.19, -0.4, 0.05, 0.06, 5.0, Z.rust);
  });

  // głowa: isicoco, lamparcia opaska z klapkami, pióro żurawia, białe strusie pęki, broda
  const g = head(s, ZULU, { yaw: 0.08, mouth: 'stern', angry: false });
  hairCap(s, g, ZULU.hair, { front: 0.72, side: 0.15, back: -0.52, off: 0.014 });
  // krótka broda po linii żuchwy + wąsy
  const jaw: THREE.Vector3[] = [];
  for (let i = -6; i <= 6; i++) {
    const th = (i / 6) * 1.35;
    jaw.push(headPoint(th, -0.66 + 0.2 * Math.pow(Math.abs(i / 6), 1.6), 0.012));
  }
  s.tube(g, jaw, ZULU.hair, { w: 0.052, t: 0.032, seg: 24, rad: 6, c: V(0, -0.05, 0), taper: (u) => 0.45 + 0.55 * Math.sin(u * Math.PI) });
  for (const q of [-1, 1]) {
    s.tube(g, [V(q * 0.005, -0.108, 0.266), V(q * 0.062, -0.114, 0.272), V(q * 0.108, -0.168, 0.256)], ZULU.hair,
      { w: 0.019, t: 0.015, seg: 6, rad: 5, nrm: V(0, 0, 1), taper: (u) => 1 - 0.7 * u });
  }
  const ring: THREE.Vector3[] = [];
  for (let i = 0; i < 28; i++) ring.push(headPoint((i / 28) * Math.PI * 2, 0.98, 0.04));
  s.tube(g, ring, C.black, { w: 0.042, t: 0.036, closed: true, seg: 40, rad: 7, c: V(0, 0.18, 0) });
  headBand(s, g, 0.122, 0.21, 0.044, Z.leopard);
  for (let i = 0; i < 16; i++) {
    const th = (i / 16) * Math.PI * 2 + 0.12;
    headPatch(s, g, th, 0.166 + (i % 2 ? 0.018 : -0.018), 0.05, 0.016, 0.052, C.black);
  }
  headBand(s, g, 0.112, 0.134, 0.052, TEAM);
  for (const q of [-1, 1] as const) {
    const b = earFlap(s, g, q, 0.13, -0.14, Z.leopard, TEAM);
    for (const [dy, dt] of [[0.06, -0.09], [0.0, 0.09], [-0.07, -0.02]] as const) headPatch(s, g, q * 1.45 + dt, dy, 0.05, 0.018, 0.052, C.black);
    for (let i = -1; i <= 1; i++) {
      s.tube(g, [V(b.x, b.y, b.z + i * 0.032), V(b.x + q * 0.012, b.y - 0.1, b.z + i * 0.045)], Z.white,
        { w: 0.022, t: 0.016, seg: 2, rad: 4, nrm: V(q, 0, 0) });
    }
    // białe strusie pęki
    const base = headPoint(q * 1.2, 0.72, 0.04);
    s.add(g, ell(0.07, 0.085, 0.07, 10, 7), Z.white, { x: base.x, y: base.y + 0.03, z: base.z, grain: 0.06 });
    for (let i = 0; i < 4; i++) {
      feather(s, g, base, V(base.x * 1.25, base.y + 0.19 - i * 0.02, base.z - i * 0.06), V(base.x * 1.55, base.y + 0.12 - i * 0.05, base.z - 0.04 - i * 0.09), 0.05, i % 2 ? Z.cream : Z.white, V(q, 0.3, 0.3), null);
    }
  }
  const cb = headPoint(0, 0.62, 0.05);
  s.add(g, rbox(0.07, 0.07, 0.04, 0.018), C.bronze, { x: 0, y: 0.19, z: cb.z + 0.006 });
  feather(s, g, V(0, 0.22, cb.z), V(0.01, 0.55, cb.z - 0.01), V(0.02, 0.77, cb.z - 0.24), 0.056, Z.crane, V(0, 0.25, 1), Z.craneDk);
  feather(s, g, V(0, 0.22, cb.z - 0.004), V(0.01, 0.55, cb.z - 0.014), V(0.02, 0.77, cb.z - 0.244), 0.04, Z.craneDk, V(1, 0, 0), null);
  return s;
}

export function buildImpiBrazG8(ownerColor: number): THREE.Group {
  return unit('braz-impi', sculptImpi, ownerColor);
}

export function buildUThulwanaBrazG8(ownerColor: number): THREE.Group {
  return unit('braz-uthulwana', sculptUThulwana, ownerColor);
}

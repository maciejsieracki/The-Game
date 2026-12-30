/**
 * braz-procarz-opus5.ts — PROCARZ („Procarz” / „Slinger”), bazowa jednostka dystansowa epoki BRĄZU,
 * DOSTĘPNA DLA WSZYSTKICH CYWILIZACJI: uzbrojony pasterz, nie zawodowy żołnierz.
 * ---------------------------------------------------------------------------
 * Drop-in:
 *   buildProcarzBrazOpus5(ownerColor) : THREE.Group
 *   disposeBrazProcarzOpus5Geometries() : void
 *
 * Styl avatara Roblox jak w jednostkach epoki kamienia (R-WEB-GRAFIKA-BRAZ-20261230-G1); klocki w
 * `braz-roblox-avatar.ts`. Figurka przodem do +Z, stopy na y = 0, lewa ręka = +X, prawa = -X.
 * `userData['mats']` / `['perTokenGeos']` jak w serii; 2 meshe (ciało, kolor gracza), geometrie wspólne.
 *
 * ZGODNOŚĆ HISTORYCZNA (utrzymana z poprzedniej wersji):
 *  - ZERO METALU w całym modelu (proca to broń biedaka);
 *  - nagi tors, niebarwiona przepaska z postrzępionym dołem, bose stopy, bez hełmu i tarczy;
 *  - gliniane pociski w kształcie migdała (bez ołowiu), skórzana torba na rzemieniu przez pierś z kościanym
 *    kołkiem, bukłak z tykwy, kościana piszczałka pasterska;
 *  - proca w PIONOWEJ pętli nad głową (odróżnia go od Procarza Huaracoc, który kręci procą w poziomie);
 *  - zapasowa proca zawiązana wokół głowy jak opaska.
 *
 * KOLOR GRACZA: proca-opaska na czole, szarfa z końcami, klapka torby, sznurki na nadgarstku.
 */
import * as THREE from 'three';
import {
  Sculpt, V, TEAM, TEAM_DK, rbox, ell, cyl, prism, superR,
} from './kamien-roblox-g1';
import {
  B, arm, leg, head, hair, headband, fist, torso, sash, stitch, rig, ring,
  bakeBraz, buildBrazToken, disposeBraz, type BrazBaked, type BrazRig, type Skin,
} from './braz-roblox-avatar';

const SKIN: Skin = { base: 0xcd844c, dk: 0xab6834 };
const HIDE = 0xb89258, HIDE_DK = 0x8a6a3a;

/** Gliniany pocisk migdałowy (oba końce ostre). */
function almond(s: Sculpt, g: THREE.Object3D, x: number, y: number, z: number, ry: number, k = 1): void {
  s.add(g, rbox(0.13 * k, 0.078 * k, 0.078 * k, 0.038 * k, {
    k: 2, mm: [3, 1, 1], def: (v) => { const u = Math.min(1, Math.abs(v.x) / (0.065 * k)); v.y *= 1 - 0.55 * u * u; v.z *= 1 - 0.55 * u * u; },
  }), B.clay, { x, y, z, ry, grain: 0.08 });
  s.add(g, ell(0.022 * k, 0.012 * k, 0.012 * k, 6, 4), B.clayLt, { x, y: y + 0.035 * k, z, ry, detail: true });
}

function sculptProcarz(): BrazRig {
  const r = rig(67);
  const s = r.s;
  leg(s, { sx: 1, knee: [0.035, 0.14], ankle: [0.08, 0.23], yaw: 0.28, foot: 'bare' }, SKIN);
  leg(s, { sx: -1, knee: [-0.035, -0.07], ankle: [-0.08, -0.21], yaw: -0.55, foot: 'bare' }, SKIN);

  const twist = -0.24;
  const rot = (x: number, y: number, z: number): THREE.Vector3 => V(x, y, z).applyAxisAngle(V(0, 1, 0), twist);

  // biodra: przepaska z niebarwionej skóry z postrzępionym dołem + szarfa gracza
  const hips = s.grp(s.root, 0, 0, 0, twist * 0.5);
  s.add(hips, rbox(0.49, 0.2, 0.3, 0.09), HIDE_DK, { y: 0.755 });
  for (let i = 0; i < 17; i++) {
    const th = (i / 17) * Math.PI * 2 + 0.08;
    const rd = superR(0.285, 0.192, 4, th);
    const w = 0.058;
    const h = 0.2 * (1 + 0.22 * Math.sin(i * 2.4) + 0.14 * Math.sin(i * 5.1));
    const flap = s.grp(hips, Math.sin(th) * rd, 0.79, Math.cos(th) * rd, th);
    const m = s.add(flap, prism([[-w, 0.02], [w, 0.02], [w * 0.9, -h * 0.7], [w * 0.3, -h], [-w * 0.05, -h * 0.68], [-w * 0.45, -h * 0.94], [-w * 0.9, -h * 0.72]], 0.022),
      i % 2 ? HIDE : HIDE_DK);
    m.rotation.x = -0.24;
    m.position.z = -0.012;
  }
  // płat przepaski z przodu
  const flap = s.add(hips, rbox(0.21, 0.29, 0.03, 0.014, { mm: [4, 3, 1], def: (v) => { const t = 0.5 - v.y / 0.29; v.z += 0.075 * t; if (t > 0.6) v.y -= 0.028 * Math.sin(v.x * 90); } }), B.linenDk, { y: 0.66, z: 0.213 });
  for (let i = -2; i <= 2; i++) stitch(s, flap, i * 0.038, -0.075, 0.064, i % 2 ? 0.6 : -0.6, 0, B.strap);
  sash(s, hips, 0.3, 0.208, 0.1, 0.26, 0.82);

  // bukłak z tykwy na prawym biodrze
  const gd = s.grp(hips, -0.33, 0.66, 0.05);
  s.add(gd, ell(0.105, 0.11, 0.105, 12, 9), B.gourd, { grain: 0.09 });
  s.add(gd, ell(0.06, 0.065, 0.06, 10, 7), B.gourd, { y: 0.125, grain: 0.09 });
  s.add(gd, cyl(0.022, 0.028, 0.055, 8), B.woodDk, { y: 0.2 });
  s.add(gd, cyl(0.048, 0.048, 0.028, 10, true), B.strap, { y: 0.088 });
  s.tube(gd, [V(0, 0.09, 0), V(0.02, 0.16, 0.02), V(0.035, 0.2, 0)], B.strap, { w: 0.012, seg: 5, rad: 4, nrm: V(0, 0, 1) });

  // torba z pociskami na lewym biodrze (klapka w kolorze gracza)
  const bag = s.grp(hips, 0.35, 0.665, 0.07, 0.85);
  s.add(bag, rbox(0.26, 0.25, 0.15, 0.065, { k: 2, def: (v) => { v.x *= 1 - v.y * 0.6; } }), B.leather, { grain: 0.07 });
  s.add(bag, rbox(0.21, 0.035, 0.11, 0.015), B.leatherDk, { y: 0.128 });
  almond(s, bag, -0.055, 0.158, 0.005, 0.4, 0.9);
  almond(s, bag, 0.045, 0.165, -0.015, -0.5, 0.9);
  almond(s, bag, 0.005, 0.152, 0.045, 0.1, 0.85);
  s.add(bag, rbox(0.27, 0.135, 0.035, 0.016, { def: (v) => { if (v.y < 0) v.x *= 1 + v.y * 2.2; } }), TEAM, { y: 0.025, z: 0.078 });
  s.add(bag, cyl(0.014, 0.014, 0.075, 6), B.bone, { y: -0.035, z: 0.102, rz: Math.PI / 2 - 0.2 });
  for (let i = 0; i < 4; i++) stitch(s, bag, -0.075 + i * 0.05, -0.088, 0.08, i % 2 ? 0.6 : -0.6);
  // zapasowa proca zwinięta przy pasie z tyłu
  const coil: THREE.Vector3[] = [];
  for (let i = 0; i <= 18; i++) { const a = (i / 7) * Math.PI * 2; coil.push(V(Math.sin(a) * (0.075 - i * 0.0012), Math.cos(a) * (0.075 - i * 0.0012), i * 0.0018)); }
  s.tube(s.grp(hips, -0.1, 0.7, -0.245), coil, B.sinew, { w: 0.012, t: 0.009, seg: 30, rad: 4, nrm: V(0, 0, -1) });

  // tors: nagi, z zarysem mięśni
  const up = s.grp(s.root, 0, 0, 0, twist);
  const { A, Bz } = torso(s, up, SKIN, 0.93);
  for (const q of [-1, 1]) {
    s.add(up, ell(0.118, 0.07, 0.03, 12, 8), SKIN.base, { x: q * 0.108, y: 1.165, z: Bz(1.17) - 0.017 });
    s.add(up, ell(0.015, 0.015, 0.008, 6, 4), SKIN.dk, { x: q * 0.14, y: 1.145, z: Bz(1.17) + 0.019, detail: true });
    s.tube(up, [V(q * 0.02, 1.095, Bz(1.1) - 0.004), V(q * 0.11, 1.085, Bz(1.09) + 0.004), V(q * 0.2, 1.125, Bz(1.12) - 0.02)], SKIN.dk, { w: 0.008, t: 0.006, seg: 6, rad: 4, nrm: V(0, 0, 1), detail: true });
  }
  s.tube(up, [V(0, 1.09, Bz(1.09) + 0.001), V(0, 0.95, Bz(0.95) + 0.001)], SKIN.dk, { w: 0.006, t: 0.005, seg: 3, rad: 4, nrm: V(0, 0, 1), detail: true });
  s.add(up, ell(0.015, 0.018, 0.008, 6, 4), SKIN.dk, { y: 0.91, z: Bz(0.91) + 0.001 });
  // rzemień torby przez prawy bark (przód i plecy)
  s.tube(up, [V(A(0.84) - 0.005, 0.84, 0.05), V(0.13, 0.99, Bz(1.0) + 0.028), V(-0.06, 1.13, Bz(1.13) + 0.034), V(-0.17, 1.27, Bz(1.27) + 0.012), V(-0.2, 1.345, 0), V(-0.17, 1.26, -Bz(1.26) - 0.014), V(0, 1.08, -Bz(1.08) - 0.024), V(0.17, 0.92, -Bz(0.92) - 0.02), V(A(0.84) - 0.005, 0.84, -0.05)], B.leatherDk,
    { w: 0.036, t: 0.012, seg: 28, rad: 5, c: V(0, 1.05, 0) });
  // piszczałka pasterska na sznurku
  s.tube(up, [V(-0.09, 1.34, 0.14), V(-0.03, 1.22, Bz(1.22) + 0.036), V(0.02, 1.14, Bz(1.14) + 0.046), V(0.075, 1.25, Bz(1.25) + 0.034), V(0.11, 1.34, 0.13)], B.strap,
    { w: 0.009, seg: 14, rad: 4, c: V(0, 1.2, 0) });
  const fl0 = s.grp(up, 0.022, 1.108, Bz(1.11) + 0.058);
  fl0.rotation.z = 0.55;
  s.add(fl0, cyl(0.028, 0.032, 0.2, 9), B.bone, { rz: Math.PI / 2 });
  for (const x of [-0.035, 0.012, 0.055]) s.add(fl0, ell(0.009, 0.009, 0.006, 6, 4), B.strap, { x, z: 0.029 });
  s.add(fl0, cyl(0.035, 0.035, 0.022, 9, true), B.leather, { x: -0.072, rz: Math.PI / 2 });

  // PRAWA ręka: proca w pionowej pętli nad głową
  const SR = rot(-0.37, 1.22, 0);
  const ER = SR.clone().addScaledVector(V(-0.86, 0.36, -0.02).normalize(), 0.28);
  const HR_ = ER.clone().addScaledVector(V(-0.08, 0.96, 0.24).normalize(), 0.33);
  const fR = arm(s, SR, ER, HR_, V(0.7, 0.1, 0.7), SKIN, { bracer: B.leather });
  const lR = ER.distanceTo(HR_);
  ring(s, fR, lR - 0.035, 0.104, 0.109, 0.028, TEAM);
  ring(s, fR, lR - 0.07, 0.104, 0.109, 0.024, TEAM_DK);
  const top = V(HR_.x + 0.2, 2.5, HR_.z + 0.12); // sakiewka procy
  const dir = top.clone().sub(HR_).normalize();
  const fr = s.frame(s.root, HR_, HR_.clone().add(dir), HR_.clone().sub(ER));
  fist(s, fr, 1, SKIN);
  const L = HR_.distanceTo(top);
  for (const q of [-1, 1]) {
    s.tube(fr, [V(q * 0.012, 0.06, 0), V(q * 0.105, L * 0.36, q * 0.012), V(q * 0.165, L * 0.68, 0), V(q * 0.11, L - 0.015, 0)], q > 0 ? B.sinew : B.linenDk,
      { w: 0.02, t: 0.018, seg: 14, rad: 5, nrm: V(0, 0, 1) });
  }
  // sakiewka z pociskiem
  s.tube(fr, [V(-0.12, L - 0.02, 0), V(-0.06, L - 0.062, 0), V(0, L - 0.075, 0), V(0.06, L - 0.062, 0), V(0.12, L - 0.02, 0)], B.leather,
    { w: 0.064, t: 0.02, seg: 12, rad: 7, nrm: V(0, 1, 0), taper: (u) => 0.45 + 0.65 * Math.sin(u * Math.PI) });
  almond(s, fr, 0, L - 0.012, 0, 0, 1.35);
  // wolny koniec pod pięścią z węzłem
  s.tube(s.root, [HR_.clone().add(V(0, -0.08, 0.02)), HR_.clone().add(V(-0.1, -0.21, 0.08)), HR_.clone().add(V(-0.09, -0.36, 0.1))], B.sinew,
    { w: 0.015, t: 0.012, seg: 7, rad: 4, nrm: V(0, 0, 1) });
  s.add(s.root, ell(0.026, 0.032, 0.026, 8, 5), B.sinew, { x: HR_.x - 0.09, y: HR_.y - 0.375, z: HR_.z + 0.1 });

  // LEWA ręka: otwarta dłoń z zapasem pocisków
  const SL = rot(0.37, 1.21, 0);
  const EL = SL.clone().addScaledVector(V(0.55, -0.78, 0.18).normalize(), 0.28);
  const HL = EL.clone().addScaledVector(V(0.1, 0.22, 0.97).normalize(), 0.3);
  const fL = arm(s, SL, EL, HL, V(0, 1, 0), SKIN, { bracer: B.leather });
  // nadgarstek: sznurek w kolorze gracza
  ring(s, fL, EL.distanceTo(HL) - 0.09, 0.122, 0.127, 0.032, TEAM);
  const palm = s.grp(s.root, HL.x, HL.y, HL.z, 0.14);
  palm.rotation.x = -0.18;
  s.add(palm, rbox(0.2, 0.08, 0.18, 0.035), SKIN.base, { z: 0.02 });
  for (let i = 0; i < 4; i++) {
    s.add(palm, rbox(0.044, 0.06, 0.12, 0.022), SKIN.base, { x: -0.072 + i * 0.048, y: 0.005, z: 0.14 });
    s.add(palm, rbox(0.044, 0.06, 0.05, 0.02), SKIN.base, { x: -0.072 + i * 0.048, y: 0.042, z: 0.185 });
  }
  s.add(palm, rbox(0.058, 0.065, 0.125, 0.027), SKIN.base, { x: -0.117, y: 0.03, z: 0.06, ry: -0.5 });
  almond(s, palm, -0.045, 0.075, 0.04, 0.6);
  almond(s, palm, 0.055, 0.075, 0.075, -0.4);
  almond(s, palm, 0.005, 0.128, 0.065, 0.1);

  // głowa: potargane włosy, zapasowa proca jako opaska
  const g = head(s, { yaw: 0.14, mouth: 'grin' }, SKIN);
  hair(s, g, { top: true, back: 0.31, tousled: true });
  headband(s, g, 0.142, TEAM, true, B.sinew);
  // węzełki plecionki na opasce
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.36, rd = superR(0.317, 0.3, 3.6, a);
    s.add(g, rbox(0.022, 0.068, 0.016, 0.008), TEAM_DK, { x: Math.sin(a) * rd, y: 0.142 + 0.02 * Math.cos(a), z: Math.cos(a) * rd, ry: a, rz: 0.55, detail: true });
  }
  return r;
}

let baked: BrazBaked | null = null;

export function buildProcarzBrazOpus5(ownerColor_: number): THREE.Group {
  baked ??= bakeBraz(sculptProcarz);
  const g = buildBrazToken(baked, ownerColor_);
  g.name = 'braz-procarz';
  return g;
}

/** Zwolnienie wspólnych geometrii modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeBrazProcarzOpus5Geometries(): void {
  if (baked) disposeBraz(baked);
  baked = null;
}

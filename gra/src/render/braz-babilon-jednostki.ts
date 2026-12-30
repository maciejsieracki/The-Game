/**
 * braz-babilon-jednostki.ts — BABILONIA, epoka BRĄZU (R-WEB-GRAFIKA-BRAZ-20261230-G6):
 *   - „Gwardia Ishtar” / „Ishtar Guard” (elita świątynno-pałacowa)
 *   - „Wojownik babiloński” / „Babylonian Warrior” (epoka Hammurabiego, khopesz)
 * Styl avatara Roblox jak w epoce kamienia; klocki w `braz-mez-avatar.ts`.
 *
 * Motywy: lazuryt i złoto Bramy Isztar, rozety i ośmioramienna gwiazda bogini, lwy Isztar; dla piechura —
 * udrapowana szata z odkrytym ramieniem, czapka z grubym wałkiem jak u Hammurabiego (węzeł włosów na karku), „blanki” murów Babilonu,
 * pleciona tarcza i sierpowaty khopesz.
 *
 * KOLOR GRACZA — Gwardia: gwiazda i wewnętrzna obręcz tarczy (na lazurytowym polu), szarfa, kita na grzebieniu.
 * Wojownik: środek tarczy, szal z frędzlami przez lewy bark, szarfa, opaska czapki.
 */
import * as THREE from 'three';
import { V, TEAM, TEAM_DK, rbox, ell, cyl, prism, shell, type Sculpt } from './kamien-roblox-g1';
import {
  M, rig, metalAt, mezToken, leg, arm, fist, head, napeHair, torso, sash, belt, fringe, drape, lathe, spear, onRing,
  type Rig, type Skin,
} from './braz-mez-avatar';

const SKIN_ISHTAR: Skin = { base: 0xc8844e, dk: 0xa56234 };
const SKIN_BAB: Skin = { base: 0xbf7a46, dk: 0x9b582e };

/** Wielokąt gwiazdy o `n` ramionach (ramiona na przemian R i r). */
function star(n: number, R: number, r: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 + Math.PI / 2;
    const d = i % 2 ? r : R;
    pts.push([Math.cos(a) * d, Math.sin(a) * d]);
  }
  return pts;
}

/** Głowa lwa (pysk, grzywa, uszy, oczy) zwrócona w +Z układu `g` (rzeźba metalu) — `s` dostaje ciemne detale. */
function lionHead(s: Sculpt, m: Sculpt, g: THREE.Object3D, gm: THREE.Object3D, k: number): void {
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    m.add(gm, ell(0.038 * k, 0.038 * k, 0.03 * k, 7, 5), M.goldDk, { x: Math.cos(a) * 0.085 * k, y: Math.sin(a) * 0.085 * k, z: -0.01 * k, detail: true });
  }
  m.add(gm, ell(0.085 * k, 0.08 * k, 0.06 * k, 12, 8), M.gold, { z: 0.012 * k });
  m.add(gm, rbox(0.072 * k, 0.05 * k, 0.05 * k, 0.018 * k), M.goldLt, { y: -0.026 * k, z: 0.068 * k });
  for (const q of [-1, 1]) {
    m.add(gm, ell(0.024 * k, 0.026 * k, 0.018 * k, 6, 4), M.gold, { x: q * 0.058 * k, y: 0.072 * k, z: 0.012 * k });
    s.add(g, ell(0.012 * k, 0.012 * k, 0.008 * k, 6, 4), M.lapisDk, { x: q * 0.033 * k, y: 0.016 * k, z: 0.072 * k });
  }
  s.add(g, rbox(0.028 * k, 0.018 * k, 0.012 * k, 0.005 * k), M.pupil, { y: -0.012 * k, z: 0.096 * k, detail: true });
  s.add(g, rbox(0.05 * k, 0.008 * k, 0.012 * k, 0.003 * k), M.pupil, { y: -0.042 * k, z: 0.092 * k, detail: true });
}

// ── Gwardia Ishtar ──────────────────────────────────────────────────────────

function sculptIshtar(): Rig {
  const r = rig(211);
  const s = r.s, m = r.m;
  leg(r, { sx: 1, knee: [-0.01, 0.12], ankle: [0.02, 0.19], yaw: 0.2, foot: 'sandals' }, SKIN_ISHTAR);
  leg(r, { sx: -1, knee: [-0.02, -0.07], ankle: [-0.04, -0.17], yaw: -0.5, foot: 'sandals' }, SKIN_ISHTAR);

  // lazurytowa szata do kolan, złote frędzle, rozety Isztar, pas z lwią klamrą
  const hips = s.grp(s.root, 0, 0, 0, -0.08);
  const hm = metalAt(r, hips);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), M.lapisDk, { y: 0.755 });
  s.add(hips, shell((v, th) => [0.358 - 0.048 * v, 0.262 - 0.05 * v, 0.01 * Math.sin(th * 12) * (1 - v)], 0.5, 0.85, { t: 0.026, N: 48, R: 3, n: 4.5 }), M.lapis);
  m.add(hm, shell(() => [0.366, 0.27], 0.5, 0.545, { t: 0.022, N: 40, R: 1, n: 4.5 }), M.gold);
  fringe(m, hm, 0.362, 0.266, 0.51, 0.095, M.gold, 36, 0, Math.PI * 2, undefined, true);
  for (const th of [-2.4, -1.45, -0.62, 0, 0.62, 1.45, 2.4, Math.PI]) {
    const p = onRing(0.342, 0.246, 0.645, th, 0.004);
    const g = s.grp(hips, p.x, p.y, p.z, th);
    const gm = metalAt(r, g);
    m.add(gm, prism(star(8, 0.058, 0.026), 0.016), M.gold);
    m.add(gm, ell(0.02, 0.02, 0.014, 8, 5), M.goldLt, { z: 0.018 });
  }
  m.add(hm, shell((v) => [0.33, 0.232, 0.006 * Math.sin(v * Math.PI)], 0.815, 0.91, { t: 0.03, N: 36, R: 1 }), M.gold);
  sash(s, hips, 0.337, 0.238, -0.19, 0.33, 0.8);
  const bk = s.grp(hips, 0, 0.862, 0.24);
  lionHead(s, m, bk, metalAt(r, bk), 0.82);

  // tors: lazurytowa tunika, złocony łuskowy napierśnik, lwie naramienniki
  const up = s.grp(s.root, 0, 0, 0, -0.08);
  const um = metalAt(r, up);
  const { A, Bz } = torso(s, up, SKIN_ISHTAR);
  s.add(up, shell((v) => { const y = 0.82 + 0.46 * v; return [A(y) + 0.022, Bz(y) + 0.024]; }, 0.82, 1.28, { t: 0.024, N: 36, R: 3, n: 5 }), M.lapis);
  const scale = prism([[-0.034, 0.04], [0.034, 0.04], [0.034, -0.012], [0, -0.046], [-0.034, -0.012]], 0.02);
  for (let row = 0; row < 4; row++) {
    const y = 0.98 + row * 0.07;
    const n = 23;
    for (let i = 0; i < n; i++) {
      const th = ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
      const p = onRing(A(y) + 0.044, Bz(y) + 0.046, y, th, -0.006, 5);
      const mesh = m.add(um, scale, row % 2 ? M.goldDk : M.gold, { x: p.x, y: p.y, z: p.z });
      mesh.rotation.set(-0.12, th, 0, 'YXZ');
    }
  }
  m.add(um, shell(() => [0.19, 0.17], 1.268, 1.325, { t: 0.04, N: 32, R: 1, n: 2.6 }), M.goldLt);
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.3;
    s.add(up, ell(0.022, 0.022, 0.016, 8, 5), M.lapisLt, { x: Math.sin(a) * 0.19, y: 1.297, z: Math.cos(a) * 0.173, ry: a });
  }
  for (const q of [-1, 1]) {
    m.add(um, rbox(0.21, 0.07, 0.3, 0.033, { k: 2 }), M.gold, { x: q * 0.275, y: 1.335, z: -0.01, rz: -q * 0.28 });
    const lg = s.grp(up, q * 0.37, 1.3, 0.11, q * 0.55);
    lionHead(s, m, lg, metalAt(r, lg), 1.0);
  }

  // prawa ręka: włócznia uniesiona do pchnięcia z góry
  const S = V(-0.37, 1.23, 0), E = V(-0.66, 1.43, -0.07), H = V(-0.55, 1.72, 0.09);
  arm(r, S, E, H, V(0, 0, 1), SKIN_ISHTAR, { sleeve: M.lapis, trim: M.cream, cuff: { m, col: M.gold } });
  const dir = V(0.07, -0.17, 0.98).normalize();
  const fl = s.frame(s.root, H, H.clone().add(dir), H.clone().sub(E));
  fist(s, fl, 1, SKIN_ISHTAR);
  spear(r, fl, 0.92, 0.82, 0.32, M.bronzeLt, M.gold, 2);

  // lewa ręka: tarcza w złotej obręczy z ośmioramienną gwiazdą Isztar
  const SL = V(0.37, 1.23, 0), EL = V(0.56, 0.97, 0.03), HL = V(0.45, 0.93, 0.25);
  arm(r, SL, EL, HL, V(0, 0, 1), SKIN_ISHTAR, { sleeve: M.lapis, trim: M.cream, bracer: M.leatherDk });
  fist(s, s.frame(s.root, HL, HL.clone().add(V(0, 1, 0)), HL.clone().sub(EL)), -1, SKIN_ISHTAR);
  const sh = s.grp(s.root, 0.41, 0.9, 0.355, 0.26);
  sh.rotation.x = -0.08;
  const mg = metalAt(r, sh);
  const R = 0.41;
  s.add(sh, cyl(R - 0.01, R - 0.01, 0.036, 32), M.woodDk, { rx: Math.PI / 2 });
  // pole z glazury lazurytowej (jak Brama Isztar) — daje kontrast gwieździe w każdym kolorze gracza
  s.add(sh, cyl(R - 0.03, R - 0.015, 0.03, 32), M.lapisDk, { z: 0.022, rx: Math.PI / 2 });
  const rim: THREE.Vector3[] = [], inner: THREE.Vector3[] = [];
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    rim.push(V(Math.cos(a) * R, Math.sin(a) * R, 0.022));
    inner.push(V(Math.cos(a) * (R - 0.068), Math.sin(a) * (R - 0.068), 0.038));
  }
  m.tube(mg, rim, M.gold, { w: 0.04, t: 0.034, closed: true, seg: 40, rad: 6 });
  s.tube(sh, inner, TEAM, { w: 0.028, t: 0.018, closed: true, seg: 40, rad: 5 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    m.add(mg, ell(0.022, 0.022, 0.018, 7, 5), M.goldLt, { x: Math.cos(a) * R, y: Math.sin(a) * R, z: 0.058 });
  }
  s.add(sh, prism(star(8, R - 0.085, 0.12), 0.022), TEAM, { z: 0.034 });
  m.add(mg, prism(star(8, 0.15, 0.085), 0.012), M.goldLt, { z: 0.054, rz: Math.PI / 8 });
  m.add(mg, cyl(0.098, 0.105, 0.02, 24), M.gold, { z: 0.068, rx: Math.PI / 2 });
  const boss = s.grp(sh, 0, 0, 0.09);
  lionHead(s, m, boss, metalAt(r, boss), 0.78);
  s.add(sh, rbox(0.55, 0.055, 0.03, 0.012), M.wood, { z: -0.034 });
  s.add(sh, rbox(0.17, 0.2, 0.05, 0.022), M.leather, { z: -0.045 });

  // głowa: kręcona broda, złoty hełm z lazurytowym grzebieniem i kitą gracza
  const g = head(s, { yaw: -0.04, mouth: 'firm', beard: 3, angry: true }, SKIN_ISHTAR);
  const gm = metalAt(r, g);
  napeHair(s, g, true);
  m.add(gm, lathe([[0.322, 0], [0.32, 0.07], [0.28, 0.17], [0.19, 0.255], [0.07, 0.31], [0.0, 0.32]], 26), M.gold, { y: 0.13, s: [1, 1, 0.96] });
  m.add(gm, shell(() => [0.334, 0.318], 0.12, 0.18, { t: 0.04, N: 32, R: 1, n: 2.4 }), M.goldDk);
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.34;
    s.add(g, ell(0.022, 0.022, 0.014, 8, 5), M.lapisLt, { x: Math.sin(a) * 0.331, y: 0.15, z: Math.cos(a) * 0.316, ry: a });
  }
  m.add(gm, drape(() => [0.32, 0.306], -0.14, 0.14, Math.PI * 0.62, Math.PI * 1.38, 0.028, 20, 3), M.goldDk);
  m.add(gm, rbox(0.075, 0.075, 0.55, 0.025), M.gold, { y: 0.44, z: -0.03 });
  for (let i = 0; i < 11; i++) {
    const z = 0.24 - i * 0.055;
    const h = 0.14 + 0.1 * Math.sin((i / 10) * Math.PI);
    s.add(g, rbox(0.082, h, 0.064, 0.026), i % 2 ? M.lapisLt : M.lapis, { y: 0.47 + h / 2 - 0.012 * Math.abs(i - 5), z, rx: -0.04 * (i - 3) });
  }
  for (const [x, col] of [[-0.035, TEAM_DK], [0.035, TEAM], [0, TEAM]] as const) {
    s.tube(g, [V(x, 0.56, -0.29), V(x * 2.2, 0.47, -0.45), V(x * 3, 0.24, -0.49), V(x * 3.4, 0.03, -0.47)], col,
      { w: 0.045, t: 0.026, seg: 10, rad: 5, nrm: V(0, 0.2, -1), taper: (u) => 1 - 0.6 * u });
  }
  return r;
}

// ── Wojownik babiloński ─────────────────────────────────────────────────────

function sculptBabilon(): Rig {
  const r = rig(227);
  const s = r.s, m = r.m;
  leg(r, { sx: 1, knee: [0.0, 0.14], ankle: [0.03, 0.23], yaw: 0.25, foot: 'sandals' }, SKIN_BAB);
  leg(r, { sx: -1, knee: [-0.03, -0.09], ankle: [-0.06, -0.21], yaw: -0.6, foot: 'sandals' }, SKIN_BAB);

  // szata udrapowana w pasie: ceglana wełna z kremowymi „blankami” i frędzlami
  const hips = s.grp(s.root, 0, 0, 0, -0.06);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), M.brickDk, { y: 0.755 });
  s.add(hips, shell((v, th) => [0.355 - 0.047 * v, 0.262 - 0.05 * v, 0.012 * Math.sin(th * 9) * (1 - v)], 0.48, 0.85, { t: 0.026, N: 48, R: 3, n: 4.5 }), M.brick, { grain: 0.06 });
  s.add(hips, shell(() => [0.364, 0.271], 0.5, 0.555, { t: 0.022, N: 40, R: 1, n: 4.5 }), M.cream);
  for (let i = 0; i < 18; i++) {
    const th = (i / 18) * Math.PI * 2;
    const p = onRing(0.357, 0.263, 0.577, th, 0.006);
    s.add(hips, rbox(0.066, 0.042, 0.02, 0.006), M.cream, { x: p.x, y: p.y, z: p.z, ry: th });
    const p2 = onRing(0.353, 0.259, 0.61, th, 0.006);
    s.add(hips, rbox(0.03, 0.03, 0.018, 0.005), M.cream, { x: p2.x, y: p2.y, z: p2.z, ry: th });
  }
  fringe(s, hips, 0.359, 0.265, 0.49, 0.085, M.cream, 36);
  belt(s, hips, 0.325, 0.226, M.leatherDk, 0.835, 0.095);
  sash(s, hips, 0.332, 0.232, -0.17, 0.24, 0.835);

  // tors: prawe ramię i pierś odkryte, szata przez lewy bark
  const up = s.grp(s.root, 0, 0, 0, -0.06);
  const { A, Bz } = torso(s, up, SKIN_BAB);
  const top = (th: number): number => Math.min(1.31, Math.max(0.9, 1.09 + 0.27 * Math.sin(th)));
  s.add(up, drape((v, th) => {
    const y = 0.83 + (top(th) - 0.83) * v;
    return [A(y) + 0.024, Bz(y) + 0.026];
  }, 0.83, top, 0, Math.PI * 2, 0.022, 48, 6), M.brick, { grain: 0.06 });
  const edge: THREE.Vector3[] = [];
  for (let i = 0; i < 32; i++) {
    const th = (i / 32) * Math.PI * 2;
    const y = top(th);
    edge.push(onRing(A(y) + 0.028, Bz(y) + 0.03, y, th, 0, 4));
  }
  s.tube(up, edge, M.cream, { w: 0.022, t: 0.016, closed: true, seg: 48, rad: 5, c: V(0, 1.0, 0) });
  // brak włosów na torsie — tylko cień mostka po odkrytej stronie
  s.add(up, rbox(A(1.18) * 0.62, 0.018, 0.02, 0.008), SKIN_BAB.dk, { x: -0.1, y: 1.16, z: Bz(1.16) - 0.006, detail: true });

  // szal gracza z frędzlami: z pleców przez lewy bark w dół przodu
  const shawl = [V(0.12, 0.93, -Bz(0.93) - 0.038), V(0.19, 1.2, -Bz(1.2) - 0.04), V(0.215, 1.37, -0.03), V(0.205, 1.34, 0.13), V(0.17, 1.12, Bz(1.12) + 0.058), V(0.14, 0.88, 0.256), V(0.15, 0.68, 0.3)];
  s.tube(up, shawl, TEAM, { w: 0.098, t: 0.022, seg: 22, rad: 7, c: V(0, 1.0, 0) });
  s.tube(up, shawl.slice(3).map((p) => p.clone().add(V(0, 0, 0.022))), TEAM_DK, { w: 0.018, t: 0.008, seg: 10, rad: 4, nrm: V(0, 0, 1) });
  for (let i = 0; i < 6; i++) {
    const x = 0.075 + i * 0.03;
    s.tube(up, [V(x, 0.69, 0.3), V(x + 0.004, 0.57, 0.318)], i % 2 ? TEAM : TEAM_DK, { w: 0.016, t: 0.01, seg: 1, rad: 4, nrm: V(0, 0, 1), taper: (u) => 1 - 0.5 * u });
  }
  // rzemień przez pierś
  s.tube(up, [V(0.22, 1.29, 0.1), V(0.02, 1.13, Bz(1.13) + 0.036), V(-0.26, 0.93, Bz(0.93) + 0.01)], M.leatherDk,
    { w: 0.03, t: 0.014, seg: 10, rad: 5, nrm: V(0, 0, 1) });

  // prawa ręka: khopesz wzniesiony nad głową (dłoń na wysokości, przy której sierp mieści się w kadrze miniatury)
  const S = V(-0.37, 1.23, 0), E = V(-0.66, 1.40, -0.03), H = V(-0.63, 1.62, 0.12);
  arm(r, S, E, H, V(0, 0, 1), SKIN_BAB, { bracer: M.leather, cuff: undefined });
  const dir = V(-0.2, 0.93, -0.3).normalize();
  // płaz klingi obrócony ku przodowi (sierp czytelny z przodu i z kamery gry)
  const kl = s.frame(s.root, H, H.clone().add(dir), V(-0.82, 0, 0.57));
  fist(s, kl, 1, SKIN_BAB);
  const km = metalAt(r, kl);
  s.add(kl, cyl(0.032, 0.036, 0.3, 8), M.woodDk, { y: -0.01 });
  for (let i = 0; i < 4; i++) s.add(kl, cyl(0.042, 0.042, 0.022, 8, true), M.sinew, { y: -0.1 - i * 0.03, detail: true });
  m.add(km, ell(0.05, 0.04, 0.05, 10, 6), M.bronzeDk, { y: -0.18 });
  m.add(km, rbox(0.07, 0.055, 0.13, 0.018), M.bronzeDk, { y: 0.14 });
  // klinga w płaszczyźnie (przód, góra): x wielokąta → +Z (ry = −90°), grubość wyśrodkowana
  const blade: [number, number][] = [[-0.035, 0.15], [0.035, 0.15], [0.04, 0.28], [0.12, 0.34], [0.185, 0.43], [0.21, 0.525], [0.18, 0.62], [0.11, 0.69], [0.01, 0.72], [-0.06, 0.695], [0.02, 0.655], [0.08, 0.59], [0.098, 0.515], [0.075, 0.435], [0.01, 0.375], [-0.038, 0.3]];
  m.add(km, prism(blade, 0.042), M.bronze, { x: 0.021, ry: -Math.PI / 2 });
  const rimPts = blade.slice(1, 10).map(([z, y]) => V(0, y, z));
  m.tube(km, rimPts, M.bronzeLt, { w: 0.027, t: 0.014, seg: 20, rad: 4, nrm: V(1, 0, 0) });

  // lewa ręka: pleciona tarcza
  const SL = V(0.37, 1.23, 0), EL = V(0.57, 0.95, 0.02), HL = V(0.46, 0.91, 0.23);
  arm(r, SL, EL, HL, V(0, 0, 1), SKIN_BAB, { bracer: M.leather });
  fist(s, s.frame(s.root, HL, HL.clone().add(V(0, 1, 0)), HL.clone().sub(EL)), -1, SKIN_BAB);
  const sh = s.grp(s.root, 0.45, 0.86, 0.33, 0.32);
  sh.rotation.x = -0.1;
  const mg = metalAt(r, sh);
  const R = 0.37;
  s.add(sh, cyl(R - 0.02, R - 0.02, 0.028, 28), M.wickerDk, { rx: Math.PI / 2 });
  for (let k = 0; k < 4; k++) {
    const rr = 0.2 + k * 0.043;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      pts.push(V(Math.cos(a) * rr, Math.sin(a) * rr, 0.022 + (i % 2 === k % 2 ? 0.012 : 0)));
    }
    s.tube(sh, pts, k % 2 ? M.wickerDk : M.wicker, { w: 0.025, t: 0.018, closed: true, seg: 36, rad: 5 });
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    s.add(sh, rbox(0.18, 0.02, 0.018, 0.007), M.woodDk, { x: Math.cos(a) * 0.26, y: Math.sin(a) * 0.26, z: 0.048, rz: a, detail: true });
  }
  const rim: THREE.Vector3[] = [];
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; rim.push(V(Math.cos(a) * R, Math.sin(a) * R, 0.016)); }
  s.tube(sh, rim, M.leatherDk, { w: 0.042, t: 0.038, closed: true, seg: 44, rad: 6 });
  s.add(sh, cyl(0.19, 0.19, 0.022, 28), M.cream, { z: 0.046, rx: Math.PI / 2 });
  s.add(sh, cyl(0.165, 0.165, 0.028, 28), TEAM, { z: 0.052, rx: Math.PI / 2 });
  m.add(mg, ell(0.078, 0.064, 0.078, 14, 5, Math.PI / 2), M.bronze, { z: 0.064, rx: Math.PI / 2 });
  m.add(mg, ell(0.024, 0.032, 0.024, 8, 4, Math.PI / 2), M.bronzeLt, { z: 0.122, rx: Math.PI / 2 });
  s.add(sh, rbox(0.5, 0.055, 0.03, 0.012), M.wood, { z: -0.03 });
  s.add(sh, rbox(0.16, 0.19, 0.05, 0.022), M.leather, { z: -0.042 });

  // głowa: krótka broda w lokach, czapka z grubym wałkiem (jak u Hammurabiego)
  const g = head(s, { yaw: 0.05, mouth: 'firm', beard: 2, angry: true }, SKIN_BAB);
  const gm = metalAt(r, g);
  napeHair(s, g, false);
  m.add(gm, ell(0.312, 0.235, 0.298, 22, 9, Math.PI / 2), M.bronze, { y: 0.155 });
  const brim: THREE.Vector3[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    brim.push(V(Math.sin(a) * 0.318, 0.172 + 0.012 * Math.cos(a), Math.cos(a) * 0.303));
  }
  m.tube(gm, brim, M.bronzeLt, { w: 0.06, t: 0.05, closed: true, seg: 40, rad: 8, c: V(0, 0.17, 0) });
  s.add(g, shell(() => [0.316, 0.301], 0.232, 0.275, { t: 0.04, N: 32, R: 1, n: 2.2 }), TEAM);
  m.add(gm, ell(0.042, 0.03, 0.042, 10, 6), M.bronzeLt, { y: 0.39 });
  return r;
}

export function buildGwardiaIshtarBraz(ownerColor_: number): THREE.Group {
  return mezToken('braz-gwardia-ishtar', sculptIshtar, ownerColor_);
}

export function buildWojownikBabilonskiBraz(ownerColor_: number): THREE.Group {
  return mezToken('braz-wojownik-babilon', sculptBabilon, ownerColor_);
}

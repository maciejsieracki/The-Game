/**
 * braz-g5-egipt.ts — EGIPT epoki BRĄZU w stylu avatara Roblox (R-WEB-GRAFIKA-BRAZ-20261230-G5):
 * „Wojownik z khopesh” i „Medżaj (Gwardia Faraona)”. Zastępują `buildKhopeshWarrior` z
 * `jednostki-p4-melee.ts` i ciało `buildMedjay` z `units.ts`.
 *
 * KHOPESH: niebieska korona khepresh (zachowana — para z „Wojownikiem z żelaznym khopesh”), kohl, kołnierz
 * usekh, skrzyżowane pasy z łuskami, plisowany kilt z fartuchem, khopesh jako jeden sierpowaty kształt,
 * tarcza egipska (łuk u góry, płaski dół). KOLOR GRACZA: fartuch, szarfa, pas tarczy, wstawki kołnierza.
 *
 * MEDŻAJ: wg `units.json` to ŁUCZNIK („Podstawowa broń to łuk”; w zwarciu krótkie włócznie, pałki, sztylety) —
 * łuk w lewej, krótka włócznia w prawej, kołczan na plecach, pałka i sztylet za pasem, lamparcia skóra, złoto,
 * dwa strusie pióra. KOLOR GRACZA: fartuch, lamówka, klejnot diademy, czubki piór, lotki strzał, kołnierz.
 */
import * as THREE from 'three';
import { V, TEAM, TEAM_DK, rbox, ell, cyl, cone, prism, shell, superR, type Col } from './kamien-roblox-g1';
import {
  C, SHOULDER_L, SHOULDER_R, arm, elbow, leg, head, fist, torso, vest, kilt, hem, belt, sash,
  slab, patch, shieldFrame, ring, arcPts, rig, metalAt, bakeRig, buildG5Token, disposeRig,
  type G5Baked, type Rig, type Skin, type Surf, type TorsoSize,
} from './braz-g5-avatar';

const SKIN_EG: Skin = { base: 0xc77f48, dk: 0xa56434 };
const SKIN_NB: Skin = { base: 0x8a5232, dk: 0x673a20 };
const BLUE = 0x2b5fb8, BLUE_DK = 0x1d438a, TURQ = 0x2fb4a8;

/** Szeroki kołnierz usekh: koncentryczne pasy na piersi, barkach i plecach. */
function usekh(r: Rig, up: THREE.Group, t: TorsoSize, gold: boolean): void {
  const s = r.s;
  const mu = metalAt(r, up);
  const bands: [number, number, number | 'gold' | 'team'][] = gold
    ? [[0.135, 1.34, 'gold'], [0.19, 1.3, 'team'], [0.235, 1.258, 'gold'], [0.28, 1.213, TURQ], [0.315, 1.172, 'gold']]
    : [[0.135, 1.34, 'gold'], [0.19, 1.3, TURQ], [0.235, 1.258, 'team'], [0.28, 1.213, 'gold']];
  for (const [rx, y, col] of bands) {
    const pts = arcPts(24, (u) => {
      const a = u * Math.PI * 2, front = Math.cos(a) > 0;
      const x = Math.sin(a) * rx;
      const zMax = (front ? t.Bz(y) + 0.062 : t.Bz(y) + 0.052);
      return V(x, y + (1 - Math.abs(Math.cos(a))) * (1.36 - y) * 0.85, Math.cos(a) * zMax);
    }).slice(0, 24);
    const o = { w: 0.032, t: 0.016, closed: true, seg: 44, rad: 5, c: V(0, 1.0, 0) };
    if (col === 'gold') r.m.tube(mu, pts, C.gold, o);
    else s.tube(up, pts, col === 'team' ? TEAM : col, o);
  }
}

/** Kilt z trapezowym fartuchem w kolorze gracza. */
function shendyt(r: Rig, hips: THREE.Group, y0: number, goldTrim: boolean): void {
  const s = r.s;
  kilt(s, hips, y0, 0.82, C.linen, 0.009, 0.335, 0.24, 19);
  hem(s, hips, y0 + 0.01, C.linenDk, 0.009, 0.339, 0.244, 19, 0.025);
  const bottom = y0 - 0.045;
  const h = 0.79 - bottom;
  s.add(hips, prism([[-0.085, 0], [0.085, 0], [0.135, -h], [-0.135, -h]], 0.032), TEAM, { y: 0.79, z: 0.232, rx: -0.07 });
  const zb = 0.232 + 0.037 + h * 0.07;
  const trim = [V(-0.138, bottom + 0.01, zb), V(0.138, bottom + 0.01, zb)];
  if (goldTrim) {
    const mh = metalAt(r, hips);
    r.m.tube(mh, trim, C.gold, { w: 0.022, t: 0.012, seg: 1, rad: 5, nrm: V(0, 0, 1) });
    for (const q of [-1, 1]) r.m.tube(mh, [V(q * 0.087, 0.79, 0.266), V(q * 0.138, bottom, zb)], C.gold, { w: 0.014, t: 0.01, seg: 1, rad: 5, nrm: V(0, 0, 1) });
    r.m.add(mh, ell(0.035, 0.035, 0.018, 10, 6), C.goldLt, { y: 0.68, z: 0.276 });
  } else {
    s.tube(hips, trim, C.linenLt, { w: 0.022, t: 0.012, seg: 1, rad: 5, nrm: V(0, 0, 1) });
    for (const x of [-0.05, 0, 0.05]) s.add(hips, rbox(0.018, h * 0.8, 0.01, 0.004), TEAM_DK, { x, y: 0.79 - h * 0.5, z: 0.232 + 0.036 + h * 0.035, rx: -0.07 });
  }
}

// ── khopesh ────────────────────────────────────────────────────────────────

/** Khopesh w układzie pięści: trzon wzdłuż +y, sierp wypukły ku +x, czubek zawinięty do tyłu. */
function khopeshBlade(r: Rig, sp: THREE.Group): void {
  const s = r.s, m = r.m;
  s.add(sp, rbox(0.064, 0.24, 0.06, 0.025), C.woodDk, { y: 0.0 });
  for (const y of [-0.05, 0.0, 0.05]) s.add(sp, cyl(0.04, 0.04, 0.018, 8, true), C.linenDk, { y });
  const mg = metalAt(r, sp);
  m.add(mg, ell(0.05, 0.036, 0.045, 10, 6), C.bronzeLt, { y: -0.14 });
  m.add(mg, rbox(0.11, 0.05, 0.072, 0.018), C.bronzeDk, { y: 0.13 });
  const outline: [number, number][] = [
    [-0.032, 0.14], [0.032, 0.14], [0.032, 0.36], [0.085, 0.375], [0.098, 0.43], [0.19, 0.49], [0.235, 0.6],
    [0.215, 0.72], [0.135, 0.815], [0.01, 0.855], [-0.105, 0.835], [-0.135, 0.79], [-0.02, 0.78], [0.055, 0.735],
    [0.098, 0.655], [0.095, 0.575], [0.05, 0.5], [-0.012, 0.45], [-0.032, 0.39],
  ];
  m.add(mg, prism(outline, 0.034), C.bronze, { z: -0.017 });
  // jasne ostrze po wypukłej stronie i grzbiet
  m.tube(mg, [V(0.093, 0.43, 0), V(0.19, 0.49, 0), V(0.235, 0.6, 0), V(0.215, 0.72, 0), V(0.135, 0.815, 0), V(0.01, 0.855, 0), V(-0.115, 0.83, 0)],
    C.bronzeLt, { w: 0.018, t: 0.024, seg: 24, rad: 4, nrm: V(0, 0, 1) });
  for (const q of [-1, 1]) {
    m.tube(mg, [V(0, 0.16, q * 0.02), V(0, 0.38, q * 0.02), V(0.1, 0.53, q * 0.02), V(0.15, 0.65, q * 0.02), V(0.07, 0.77, q * 0.02), V(-0.06, 0.805, q * 0.018)],
      C.bronzeDk, { w: 0.012, t: 0.007, seg: 18, rad: 4, nrm: V(0, 0, q) });
  }
}

/** Tarcza egipska: płaski dół, zaokrąglony wierzch. */
const EG_Y0 = -0.4, EG_Y1 = 0.42, EG_W = 0.27;
const egHalf = (y: number): number => {
  const c = EG_Y1 - EG_W;
  return y <= c ? EG_W * (0.9 + 0.1 * Math.min(1, (y - EG_Y0) / 0.3)) : Math.max(0.012, Math.sqrt(Math.max(0, EG_W * EG_W - (y - c) * (y - c))));
};
const egSurf: Surf = (u, y) => V(u * egHalf(y), y, 0.085 * (1 - u * u) * Math.min(1, egHalf(y) / 0.2));

function egyptShield(r: Rig, sh: THREE.Group): void {
  const s = r.s;
  s.add(sh, slab(egSurf, EG_Y0, EG_Y1, 0.045, 10, 24), C.linen);
  const spots: [number, number, number, number, number][] = [
    [-0.11, -0.23, 0.09, 0.08, 0x4a2a16], [0.11, -0.3, 0.075, 0.06, 0x8a5428], [0.12, 0.19, 0.08, 0.09, 0x4a2a16],
    [-0.12, 0.23, 0.065, 0.06, 0x8a5428], [0.0, 0.33, 0.06, 0.035, 0x4a2a16], [-0.04, -0.33, 0.05, 0.04, 0x8a5428],
  ];
  spots.forEach(([x, y, rx, ry, col], i) => s.add(sh, patch(egSurf, egHalf, x, y, rx, ry, 0.028, i * 2.1), col, { grain: 0.12 }));
  const rim: THREE.Vector3[] = [];
  const n = 20;
  for (let i = 0; i <= n; i++) rim.push(egSurf(1, EG_Y0 + 0.012 + (EG_Y1 - EG_Y0 - 0.02) * (i / n)));
  for (let i = n; i >= 0; i--) rim.push(egSurf(-1, EG_Y0 + 0.012 + (EG_Y1 - EG_Y0 - 0.02) * (i / n)));
  for (let i = 1; i < 6; i++) rim.push(egSurf(-1 + i / 3, EG_Y0 + 0.012));
  s.tube(sh, rim, C.woodDk, { w: 0.03, t: 0.032, closed: true, seg: 70, rad: 5, nrm: V(0, 0, 1) });
  s.tube(sh, arcPts(8, (u) => { const p = egSurf(u * 1.9 - 0.95, -0.02); p.z += 0.03; return p; }), TEAM,
    { w: 0.072, t: 0.016, seg: 14, rad: 6, nrm: V(0, 0, 1) });
  const mg = metalAt(r, sh);
  const z = egSurf(0, -0.02).z + 0.045;
  r.m.add(mg, cyl(0.08, 0.087, 0.03, 18), C.bronzeDk, { y: -0.02, z, rx: Math.PI / 2 });
  r.m.add(mg, ell(0.06, 0.055, 0.06, 12, 5, Math.PI / 2), C.bronzeLt, { y: -0.02, z: z + 0.012, rx: Math.PI / 2 });
  s.add(sh, rbox(0.4, 0.055, 0.035, 0.012), C.wood, { z: 0.035 });
}

/** Niebieska korona wojenna (khepresh) z opaską, krążkami i ureuszem. */
function khepresh(r: Rig, g: THREE.Group): void {
  const s = r.s, m = r.m;
  // bryła: nad czołem niska, ku tyłowi wznosi się i rozszerza; dwa płaty po bokach
  const shape = (v: THREE.Vector3): void => {
    const up = (v.y + 0.2) / 0.4;                  // 0 = dół, 1 = góra
    const back = 0.5 - v.z / 0.56;                 // 0 = przód, 1 = tył
    v.x *= 1 + 0.3 * Math.sin(up * Math.PI * 0.85); // baniaste boki
    v.y += up * (0.27 * back - 0.08);
    v.z -= up * 0.05;
  };
  const crown = rbox(0.6, 0.4, 0.56, 0.19, { k: 3, mm: [2, 2, 2], def: shape });
  s.add(g, crown, BLUE, { y: 0.34, z: -0.02 });
  // czepiec pod koroną: powłoka tuż nad głową od opaski w górę — bez pasa skóry między opaską a koroną
  s.add(g, rbox(0.59, 0.55, 0.54, 0.175, { k: 3, def: (v) => { v.y = Math.max(v.y, 0.17); } }), BLUE);
  // faktyczna powierzchnia korony (po zaokrągleniu i `shape`): punkt i normalna w kierunku od rdzenia bryły
  const hull = new THREE.Mesh(crown);
  const ray = new THREE.Raycaster();
  const onCrown = (x: number, y: number, z: number): THREE.Intersection => {
    // rdzeń zaokrąglonej bryły = półwymiary minus promień 0.19
    const core = V(THREE.MathUtils.clamp(x, -0.11, 0.11), THREE.MathUtils.clamp(y, -0.01, 0.01), THREE.MathUtils.clamp(z, -0.09, 0.09));
    const out = V(x, y, z).sub(core).setLength(0.3).add(core);
    shape(core);
    shape(out);
    ray.set(out, core.sub(out).normalize());
    return ray.intersectObject(hull)[0]!;
  };
  // środkowe żebro korony
  s.tube(g, ([[-0.05, 0.285], [0.05, 0.285], [0.13, 0.26], [0.19, 0.2], [0.21, 0.1], [0.21, 0], [0.21, -0.1], [0.18, -0.19], [0.12, -0.26], [0.05, -0.285]] as [number, number][])
    .map(([y, z]) => { const h = onCrown(0, y, z); return h.point.clone().addScaledVector(h.face!.normal, 0.006).add(V(0, 0.34, -0.02)); }),
    BLUE_DK, { w: 0.026, t: 0.014, seg: 24, rad: 4, c: V(0, 0.34, 0) });
  s.add(g, shell(() => [0.318, 0.3], 0.135, 0.19, { t: 0.04, N: 40, n: 3.4 }), BLUE_DK);
  const mg = metalAt(r, g);
  m.add(mg, shell(() => [0.33, 0.312], 0.13, 0.17, { t: 0.03, N: 40, R: 1, n: 3.4 }), C.gold);
  // złote krążki rozsiane po całej koronie (przód, boki, tył) — kładzione na faktycznej powierzchni bryły
  const disc = (x: number, y: number, z: number): void => {
    const h = onCrown(x, y, z);
    const d = m.add(mg, ell(0.02, 0.02, 0.009, 6, 3), C.gold, { x: h.point.x, y: h.point.y + 0.34, z: h.point.z - 0.02, detail: true });
    d.quaternion.setFromUnitVectors(V(0, 0, 1), h.face!.normal);
  };
  for (const [x, y] of [[-0.09, -0.07], [0.09, -0.07], [-0.14, 0.02], [0.14, 0.02], [-0.07, 0.07], [0.07, 0.07]] as [number, number][]) {
    disc(x, y, 0.284);
    disc(x, y, -0.284);
  }
  for (const q of [-1, 1]) for (const [y, z] of [[-0.07, 0.11], [-0.07, -0.09], [0.04, 0.02], [0.08, -0.13], [0.06, 0.13]] as [number, number][]) {
    disc(q * 0.302, y, z);
  }
  (hull.material as THREE.Material).dispose();
  // ureusz: kobra z rozdętym kapturem
  m.tube(mg, [V(0, 0.15, 0.315), V(0, 0.23, 0.33), V(0, 0.295, 0.31), V(0, 0.33, 0.355)], C.goldLt,
    { w: 0.022, t: 0.02, seg: 10, rad: 6, nrm: V(1, 0, 0) });
  m.add(mg, ell(0.048, 0.055, 0.018, 10, 6), C.gold, { y: 0.262, z: 0.33 });
  m.add(mg, ell(0.024, 0.02, 0.032, 8, 5), C.goldLt, { y: 0.336, z: 0.358 });
  // dwie wstęgi na karku
  for (const q of [-1, 1]) {
    s.tube(g, [V(q * 0.1, 0.16, -0.305), V(q * 0.13, -0.04, -0.34), V(q * 0.15, -0.22, -0.33), V(q * 0.19, -0.36, -0.31)], BLUE_DK,
      { w: 0.052, t: 0.012, seg: 9, rad: 5, nrm: V(0, 0.1, -1), taper: (u) => 0.8 + 0.4 * u });
  }
}

function sculptKhopesh(): Rig {
  const r = rig(601);
  const s = r.s;
  const skin = SKIN_EG;
  leg(s, { sx: 1, knee: [0.01, 0.11], ankle: [0.02, 0.16], yaw: 0.12 }, skin);
  leg(s, { sx: -1, knee: [-0.015, -0.04], ankle: [-0.035, -0.12], yaw: -0.3 }, skin);

  const hips = s.grp(s.root, 0, 0, 0, -0.03);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), C.linenDk, { y: 0.755 });
  shendyt(r, hips, 0.47, false);
  belt(s, hips, C.leather, C.leatherLt);
  sash(s, hips, -0.16, 0.3);
  const mh = metalAt(r, hips);
  r.m.add(mh, rbox(0.12, 0.09, 0.035, 0.016), C.gold, { y: 0.815, z: 0.252 });

  const up = s.grp(s.root, 0, 0, 0, 0.03);
  const t = torso(s, up, skin);
  // skrzyżowane skórzane pasy z brązowymi łuskami i dolny gorset łuskowy
  for (let row = 0; row < 2; row++) {
    const y = 0.905 + row * 0.082;
    const mu = metalAt(r, up);
    const n = 30;
    for (let i = 0; i < n; i++) {
      const a = ((i + row * 0.5) / n) * Math.PI * 2;
      const rd = superR(t.A(y) + 0.012, t.Bz(y) + 0.016, 4.6, a);
      // zwykły box (12 trójkątów) — łuska jest za mała na zaokrąglenia
      r.m.add(mu, new THREE.BoxGeometry(0.052, 0.095, 0.022), (i + row) % 3 === 0 ? C.bronzeLt : C.bronze,
        { x: Math.sin(a) * rd, y, z: Math.cos(a) * rd, ry: a });
    }
  }
  vest(s, up, t, 0.82, 1.02, 0.008, C.linenDk);
  for (const q of [-1, 1]) for (const f of [-1, 1]) {
    s.tube(up, [V(-q * 0.2, 1.33, f * 0.12), V(0, 1.14, f * (t.Bz(1.14) + 0.032 + q * 0.004)), V(q * 0.25, 1.01, f * (t.Bz(1.01) + 0.028))], C.leather,
      { w: 0.042, t: 0.012, seg: 10, rad: 4, nrm: V(0, 0, f) });
  }
  usekh(r, up, t, false);

  // PRAWA ręka: khopesh z zamachu nad barkiem, sierp wypukły ku przodowi
  const S = SHOULDER_R(), H = V(-0.68, 1.34, 0.24);
  const E = elbow(S, H, V(-0.6, -1, -0.1));
  arm(s, S, E, H, V(0.3, 0.2, 0.9), skin, { bracer: C.leatherDk, gold: r });
  const sd = V(-0.24, 0.96, -0.1).normalize();
  // +x układu broni (wypukłość sierpu) ku -X/przodowi, lico klingi ku kamerze
  const sp = s.frame(s.root, H, H.clone().add(sd), V(0.55, 0, -0.84));
  fist(s, sp, 1, skin);
  khopeshBlade(r, sp);

  // LEWA ręka: tarcza egipska
  const SL = SHOULDER_L(), HL = V(0.52, 0.95, 0.29);
  const EL = elbow(SL, HL, V(1, -0.5, -0.5));
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), skin, { bracer: C.leatherDk, gold: r });
  const nS = V(0.48, 0.08, 0.87).normalize();
  const fl = s.frame(s.root, HL, HL.clone().add(V(-0.87, 0.05, 0.48)), nS);
  fist(s, fl, -1, skin);
  const sh = shieldFrame(s, HL.clone().addScaledVector(nS, 0.08).add(V(0.07, -0.05, 0)), nS);
  egyptShield(r, sh);

  const g = head(s, { yaw: 0.06, mouth: 'firm', kohl: true, hairCol: C.hairDk }, skin);
  for (const q of [-1, 1]) s.add(g, ell(0.045, 0.07, 0.04, 10, 7), skin.base, { x: q * 0.292, y: -0.02 });
  // krótkie włosy: równy czepiec na potylicy, tuż nad powierzchnią głowy (bez przebijania narożnikami)
  s.add(g, rbox(0.586, 0.546, 0.536, 0.173, { k: 3, def: (v) => { v.y = Math.max(v.y, -0.11); v.z = Math.min(v.z, -0.03); } }), C.hairDk);
  khepresh(r, g);
  return r;
}

// ── Medżaj ─────────────────────────────────────────────────────────────────

/** Lamparcia skóra przez lewy bark: płaszcz na torsie, łeb na barku, łapy i ogon. */
function leopardPelt(r: Rig, up: THREE.Group, t: TorsoSize): void {
  const s = r.s;
  const PELT = 0xe0a63e, SPOT = 0x2a1a0a, BELLY = 0xf4e2b4;
  const spot = (x: number, y: number, z: number, ry: number, k: number): void => {
    const g = s.grp(up, x, y, z, ry);
    s.add(g, ell(0.026 * k, 0.022 * k, 0.008, 8, 4), SPOT, {});
    s.add(g, ell(0.012 * k, 0.01 * k, 0.009, 6, 3), 0xa86a20, { detail: true });
  };
  // pas skóry z lewego barku na prawe biodro (przód i tył)
  for (const f of [-1, 1]) {
    const pts = [V(0.3, 1.34, f * 0.13), V(0.15, 1.2, f * (t.Bz(1.2) + 0.055)), V(-0.05, 1.03, f * (t.Bz(1.03) + 0.052)), V(-0.24, 0.89, f * (t.Bz(0.89) + 0.035))];
    s.tube(up, pts, PELT, { w: 0.13, t: 0.022, seg: 14, rad: 8, nrm: V(0, 0, f), taper: (u) => 1 - 0.3 * u });
    const spots: [number, number, number][] = [[0.22, 1.25, 1], [0.1, 1.2, 0.8], [0.14, 1.09, 1], [0.01, 1.13, 0.9], [0.02, 0.99, 1], [-0.1, 1.04, 0.8], [-0.12, 0.93, 1], [-0.2, 0.91, 0.8]];
    for (const [x, y, k] of spots) spot(x, y, f * (t.Bz(y) + 0.08), 0, k);
  }
  s.tube(up, [V(0.28, 1.32, 0.15), V(0.33, 1.37, 0), V(0.28, 1.32, -0.15)], PELT, { w: 0.11, t: 0.035, seg: 8, rad: 8, c: V(0.1, 1.0, 0) });
  // łeb lamparta na barku (nad bicepsem)
  const hg = s.grp(up, 0.43, 1.3, 0.11);
  hg.rotation.set(0.12, 0.4, -0.3);
  s.add(hg, ell(0.125, 0.105, 0.115, 14, 10), PELT);
  s.add(hg, ell(0.07, 0.048, 0.062, 10, 7), BELLY, { y: -0.028, z: 0.092 });
  s.add(hg, ell(0.026, 0.018, 0.018, 8, 5), SPOT, { y: -0.004, z: 0.155 });
  for (const q of [-1, 1]) {
    s.add(hg, cone(0.04, 0.07, 4), PELT, { x: q * 0.082, y: 0.1, rz: -q * 0.35 });
    s.add(hg, ell(0.022, 0.012, 0.012, 6, 4), SPOT, { x: q * 0.046, y: 0.024, z: 0.11 });
    s.add(hg, ell(0.016, 0.014, 0.01, 6, 4), SPOT, { x: q * 0.085, y: -0.035, z: 0.095, detail: true });
  }
  for (const [x, y] of [[0, 0.075], [-0.06, 0.052], [0.065, 0.05]] as [number, number][]) s.add(hg, ell(0.016, 0.014, 0.01, 6, 4), SPOT, { x, y, z: 0.082 });
  // łapy i ogon
  for (const [x, z] of [[0.32, 0.2], [0.35, -0.19]] as [number, number][]) {
    s.tube(up, [V(x - 0.03, 1.29, z * 0.85), V(x, 1.13, z * 1.15), V(x - 0.02, 1.0, z * 1.18)], PELT, { w: 0.05, t: 0.026, seg: 8, rad: 6, nrm: V(0, 0, Math.sign(z)) });
    s.add(up, rbox(0.09, 0.07, 0.055, 0.025), BELLY, { x: x - 0.022, y: 0.975, z: z * 1.18 });
  }
  s.tube(up, [V(-0.22, 0.9, -0.21), V(-0.3, 0.68, -0.34), V(-0.25, 0.46, -0.34), V(-0.33, 0.3, -0.4)], PELT, { w: 0.048, seg: 14, rad: 7, nrm: V(0, 0, -1), taper: (u) => 1 - 0.3 * u });
  for (const [x, y, z] of [[-0.276, 0.73, -0.368], [-0.272, 0.52, -0.388], [-0.31, 0.34, -0.428]] as [number, number, number][]) {
    s.add(up, ell(0.038, 0.03, 0.022, 8, 4), SPOT, { x, y, z });
  }
}

/** Głowa gwardzisty: krótkie kręcone włosy, złota diadema, dwa strusie pióra, kolczyki. */
function guardHead(r: Rig, g: THREE.Group): void {
  const s = r.s, m = r.m;
  const HAIR = 0x1a100a, HAIR_LT = 0x2e1d12;
  s.add(g, ell(0.318, 0.235, 0.3, 22, 10, Math.PI / 2), HAIR, { y: 0.1 });
  s.add(g, rbox(0.576, 0.34, 0.3, 0.14, { k: 2 }), HAIR, { y: 0.03, z: -0.118 });
  // loki
  for (let row = 0; row < 5; row++) {
    const el = 0.16 + row * 0.3, n = Math.max(5, 19 - row * 3);
    for (let i = 0; i < n; i++) {
      const a = ((i + (row % 2) * 0.5) / n) * Math.PI * 2;
      s.add(g, ell(0.054, 0.05, 0.054, 6, 3), (i + row) % 4 === 0 ? HAIR_LT : HAIR,
        { x: Math.sin(a) * 0.3 * Math.cos(el), y: 0.12 + 0.23 * Math.sin(el), z: Math.cos(a) * 0.284 * Math.cos(el), detail: row === 0 });
    }
  }
  for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) {
    const a = Math.PI + ((i - 4 + (row % 2) * 0.5) / 4) * 1.35, y = 0.05 - row * 0.085, rd = superR(0.29, 0.27, 3.6, a);
    s.add(g, ell(0.054, 0.051, 0.05, 6, 3), (i + row) % 4 === 0 ? HAIR_LT : HAIR, { x: Math.sin(a) * rd, y, z: Math.cos(a) * rd, detail: row === 2 });
  }
  const mg = metalAt(r, g);
  m.add(mg, shell(() => [0.34, 0.322], 0.14, 0.215, { t: 0.035, N: 40, n: 3 }), C.gold);
  for (const y of [0.146, 0.209]) m.add(mg, shell(() => [0.347, 0.329], y - 0.008, y + 0.008, { t: 0.02, N: 32, R: 1, n: 3 }), C.goldLt);
  m.add(mg, ell(0.06, 0.055, 0.026, 12, 8), C.goldLt, { y: 0.178, z: 0.325 });
  s.add(g, ell(0.036, 0.034, 0.024, 10, 7), TEAM, { y: 0.178, z: 0.342 });
  // dwa strusie pióra: stosina i gęste, miękkie promienie (czubki zwisają do tyłu, w kolorze gracza)
  for (const q of [-1, 1]) {
    const spine = new THREE.CatmullRomCurve3([V(q * 0.09, 0.2, 0.27), V(q * 0.16, 0.47, 0.23), V(q * 0.25, 0.68, 0.11), V(q * 0.34, 0.74, -0.08), V(q * 0.4, 0.66, -0.2)]);
    const vane = (t0: number, t1: number, col: Col): void => {
      s.tube(g, arcPts(8, (u) => spine.getPoint(t0 + (t1 - t0) * u)), col,
        { w: 0.072, t: 0.014, seg: 10, rad: 6, nrm: V(0, 0.2, 1), taper: (u) => 0.35 + 0.75 * Math.sin((t0 + (t1 - t0) * u) * Math.PI * 0.82 + 0.3) });
    };
    vane(0.06, 0.73, 0xf4eedc);
    vane(0.72, 1, q > 0 ? TEAM : TEAM_DK);
    s.tube(g, spine.getPoints(16).map((p) => p.add(V(0, 0, 0.022))), 0xc8b890, { w: 0.011, t: 0.011, seg: 14, rad: 4, nrm: V(0, 0, 1) });
    const N = 13;
    for (let i = 1; i <= N; i++) {
      const u = i / N, p = spine.getPoint(u), tg = spine.getTangent(u);
      const side = tg.clone().cross(V(0, 0.15, 1)).normalize();
      const len = 0.055 + 0.065 * Math.sin(u * Math.PI * 0.8 + 0.35);
      const col = u > 0.72 ? (i % 2 ? TEAM : TEAM_DK) : i % 2 ? 0xf8f2e2 : 0xe6dcc2;
      for (const k of [-1, 1]) {
        const tip = p.clone().addScaledVector(side, k * len).addScaledVector(tg, 0.055).add(V(0, -0.028, 0));
        const mid = p.clone().addScaledVector(side, k * len * 0.6).addScaledVector(tg, 0.05);
        s.tube(g, [p, mid, tip], col, { w: 0.042, t: 0.012, seg: 2, rad: 3, nrm: V(0, 0.2, 1), taper: (t) => 1 - 0.55 * t });
      }
    }
    m.add(mg, cyl(0.03, 0.034, 0.08, 8), C.gold, { x: q * 0.095, y: 0.235, z: 0.3, rz: -q * 0.2 });
    // kolczyki-obręcze
    const ex = q * 0.318;
    m.tube(mg, arcPts(12, (u) => V(ex, -0.12 + Math.cos(u * Math.PI * 2) * 0.072, 0.0 + Math.sin(u * Math.PI * 2) * 0.072)).slice(0, 12), C.gold,
      { w: 0.017, t: 0.017, closed: true, seg: 18, rad: 5, c: V(ex, -0.12, 0) });
    s.add(g, ell(0.04, 0.065, 0.04, 8, 6), SKIN_NB.base, { x: q * 0.29, y: -0.015 });
  }
}

/** Łuk refleksyjny (+y = góra) z chwytem w początku układu; cięciwa ku -z. */
function compositeBow(r: Rig, g: THREE.Group): void {
  const s = r.s, m = r.m;
  const WOOD = 0x8a4a20;
  for (const q of [-1, 1]) {
    s.tube(g, [V(0, q * 0.07, 0), V(0, q * 0.28, 0.13), V(0, q * 0.55, 0.11), V(0, q * 0.76, -0.04), V(0, q * 0.87, -0.04), V(0, q * 0.97, 0.035)], WOOD,
      { w: 0.038, t: 0.032, seg: 22, rad: 6, nrm: V(0, 0, 1), taper: (u) => 1.1 - 0.55 * u });
  }
  s.add(g, rbox(0.085, 0.22, 0.085, 0.032), C.leatherDk, {});
  const mg = metalAt(r, g);
  for (const q of [-1, 1]) {
    m.add(mg, cyl(0.052, 0.052, 0.035, 8, true), C.gold, { y: q * 0.135, z: 0.04, rx: q * 0.45 });
    m.add(mg, cyl(0.045, 0.045, 0.035, 8, true), C.gold, { y: q * 0.55, z: 0.11, rx: -q * 0.35 });
    m.add(mg, ell(0.028, 0.035, 0.028, 8, 6), C.goldLt, { y: q * 0.975, z: 0.04 });
  }
  s.tube(g, [V(0, -0.96, 0.025), V(0, 0.96, 0.025)], 0xf4ecd4, { w: 0.009, seg: 1, rad: 4, nrm: V(0, 0, 1) });
}

function sculptMedzaj(): Rig {
  const r = rig(701);
  const s = r.s, m = r.m;
  const skin = SKIN_NB;
  const legs = [
    leg(s, { sx: 1, knee: [0.008, 0.07], ankle: [0.015, 0.1], yaw: 0.2 }, skin),
    leg(s, { sx: -1, knee: [-0.012, -0.02], ankle: [-0.03, -0.07], yaw: -0.24 }, skin),
  ];
  for (const l of legs) {
    const mg = metalAt(r, l.shin);
    m.add(mg, shell(() => [0.126, 0.13], l.len - 0.055, l.len + 0.01, { t: 0.02, N: 24, R: 1, n: 3.4 }), C.gold);
  }

  const hips = s.grp(s.root, 0, 0, 0, -0.02);
  s.add(hips, rbox(0.52, 0.2, 0.31, 0.09), C.linenDk, { y: 0.755 });
  shendyt(r, hips, 0.42, true);
  belt(s, hips, C.leatherDk, C.leatherLt, 0.82, 0.1);
  const mh = metalAt(r, hips);
  for (const y of [0.772, 0.868]) m.add(mh, shell(() => [0.33, 0.236], y - 0.012, y + 0.012, { t: 0.016, N: 40, R: 1 }), C.gold);
  m.add(mh, ell(0.075, 0.062, 0.028, 14, 8), C.goldLt, { y: 0.82, z: 0.252 });
  s.add(hips, ell(0.036, 0.032, 0.02, 10, 7), TEAM, { y: 0.82, z: 0.276 });
  // sztylet (prawy bok z przodu)
  const dk = s.grp(hips, -0.25, 0.82, 0.22);
  dk.rotation.set(-0.12, 0, -0.42);
  s.add(dk, rbox(0.085, 0.24, 0.042, 0.018, { mm: [1, 3, 1], def: (v) => { if (v.y < 0) v.x *= 1 + v.y * 3.4; } }), C.leatherDk, { y: -0.12 });
  s.add(dk, rbox(0.05, 0.11, 0.045, 0.018), C.bone, { y: 0.07 });
  const mdk = metalAt(r, dk);
  m.add(mdk, rbox(0.11, 0.028, 0.056, 0.012), C.gold, { y: 0.01 });
  m.add(mdk, ell(0.036, 0.028, 0.034, 8, 5), C.goldLt, { y: 0.135 });
  // pałka gruszkowata (lewy bok z tyłu)
  const mc = s.grp(hips, 0.32, 0.82, -0.19);
  mc.rotation.set(0.35, 0, 0.3);
  s.tube(mc, [V(0, 0.08, 0), V(0, -0.32, 0)], C.wood, { w: 0.028, seg: 1, rad: 7, nrm: V(0, 0, 1) });
  s.add(mc, ell(0.075, 0.095, 0.075, 12, 9), 0xd9d2c0, { y: 0.155, grain: 0.1 });

  const up = s.grp(s.root, 0, 0, 0, 0.02);
  const t = torso(s, up, skin);
  leopardPelt(r, up, t);
  usekh(r, up, t, true);

  // kołczan na plecach: skos znad prawego barku, lotki w kolorze gracza
  const q = s.grp(up, -0.1, 1.05, -0.29);
  q.rotation.set(-0.12, 0, 0.5);
  s.add(q, cyl(0.12, 0.092, 0.62, 12), C.leather, { grain: 0.08 });
  const mq = metalAt(r, q);
  for (const y of [-0.27, 0.0, 0.29]) m.add(mq, cyl(0.126 - (y < 0 ? 0.022 : y === 0 ? 0.01 : 0), 0.122 - (y < 0 ? 0.022 : y === 0 ? 0.01 : 0), 0.04, 12, true), C.gold, { y });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, x = Math.cos(a) * 0.062, z = Math.sin(a) * 0.055, h = 0.46 + (i % 3) * 0.045;
    s.add(q, cyl(0.012, 0.012, h - 0.24, 4), C.woodLt, { x, y: (h + 0.24) / 2, z });
    for (const ry of [0, Math.PI / 2]) s.add(q, prism([[0, -0.08], [0.045, -0.045], [0.045, 0.05], [0, 0.085], [-0.045, 0.05], [-0.045, -0.045]], 0.008), i % 2 ? TEAM : TEAM_DK,
      { x, y: h, z, ry });
  }
  s.tube(up, [V(-0.3, 1.28, -0.1), V(-0.21, 1.34, 0.04), V(-0.08, 1.2, t.Bz(1.2) + 0.06), V(0.22, 0.9, t.Bz(0.9) + 0.05)], C.leatherDk,
    { w: 0.028, t: 0.01, seg: 14, rad: 4, c: V(0, 1.05, 0) });

  // PRAWA ręka: krótka włócznia, drzewce na ziemi (postawa warty)
  const S = SHOULDER_R(), H = V(-0.6, 0.98, 0.24);
  const E = elbow(S, H, V(-1, -0.2, -0.6));
  arm(s, S, E, H, V(0.8, 0.1, 0.6), skin, { gold: r });
  const sd = V(-0.05, 1, 0.02).normalize();
  const sp = s.frame(s.root, H, H.clone().add(sd), H.clone().sub(E));
  fist(s, sp, 1, skin);
  const y0 = -H.y + 0.06, y1 = 0.6;
  s.tube(sp, [V(0, y0, 0), V(0, y1, 0)], C.woodLt, { w: 0.03, seg: 1, rad: 8, nrm: V(0, 0, 1) });
  s.add(sp, cyl(0.042, 0.042, 0.05, 10, true), TEAM, { y: y1 - 0.09 });
  const ms = metalAt(r, sp);
  m.add(ms, cyl(0.036, 0.046, 0.09, 10), C.gold, { y: y1 + 0.02 });
  m.add(ms, prism([[-0.028, 0], [0.028, 0], [0.078, 0.085], [0.064, 0.16], [0, 0.29], [-0.064, 0.16], [-0.078, 0.085]], 0.028), C.bronze,
    { y: y1 + 0.055, z: -0.014 });
  for (const f of [-1, 1]) {
    m.tube(ms, [V(0, y1 + 0.06, f * 0.015), V(0, y1 + 0.2, f * 0.017), V(0, y1 + 0.33, f * 0.006)], C.bronzeLt,
      { w: 0.015, t: 0.011, seg: 5, rad: 4, nrm: V(0, 0, f), taper: (u) => 1 - 0.75 * u });
  }
  m.add(ms, cone(0.032, 0.08, 8), C.gold, { y: y0 - 0.03, rx: Math.PI });

  // LEWA ręka: łuk trzymany przed sobą
  const SL = SHOULDER_L(), HL = V(0.62, 1.06, 0.34);
  const EL = elbow(SL, HL, V(1, -0.8, -0.3));
  arm(s, SL, EL, HL, V(-0.6, 0.2, 0.6), skin, { bracer: C.leather, gold: r });
  const bd = V(0.08, 1, 0.04).normalize();
  // lico łuku (+z) lekko na zewnątrz i w przód, żeby wygięcia były widoczne z przodu
  const bow = s.frame(s.root, HL, HL.clone().add(bd), V(0.62, 0, 0.78));
  fist(s, bow, -1, skin);
  compositeBow(r, bow);

  const g = head(s, { yaw: 0.05, mouth: 'firm', hairCol: C.hairDk }, skin);
  guardHead(r, g);
  ring(s, up, 1.388, 0.128, 0.134, 0.022, C.leatherDk, true);
  return r;
}

// ── eksport ────────────────────────────────────────────────────────────────

const cache: { khopesh: G5Baked | null; medzaj: G5Baked | null } = { khopesh: null, medzaj: null };

export function buildKhopeshBrazG5(ownerColor_: number): THREE.Group {
  cache.khopesh ??= bakeRig(sculptKhopesh);
  return buildG5Token(cache.khopesh, ownerColor_, 'braz-khopesh');
}

export function buildMedzajBrazG5(ownerColor_: number): THREE.Group {
  cache.medzaj ??= bakeRig(sculptMedzaj);
  return buildG5Token(cache.medzaj, ownerColor_, 'braz-medzaj');
}

/** Zwolnienie wspólnych geometrii modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeEgiptBrazG5Geometries(): void {
  for (const k of Object.keys(cache) as (keyof typeof cache)[]) {
    const b = cache[k];
    if (b) disposeRig(b);
    cache[k] = null;
  }
}

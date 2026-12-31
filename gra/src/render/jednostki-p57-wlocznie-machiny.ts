/**
 * jednostki-p57-wlocznie-machiny.ts — PACZKA 5+7/8: MACHINA (Taran)
 * ---------------------------------------------------------------------------
 * Zamiennik 1:1 dla starego tokenu z gra-robocza/srcKopiaMaster/render/units.ts:
 *   buildBatteringRam(ownerColor)     -> units.ts:3747 (dispatch :1168 + fallback :5830), KAMIEN
 * Gra uzywa dzis nowszego tarana (kamien-zulu-taran-opus5.ts); ten model
 * czytaja juz tylko skrypty podgladu w gra/tools.
 *
 * Pozostale modele dawnej paczki mieszkaja gdzie indziej:
 *   Impi                -> braz-g8-zulu.ts (R-WEB-GRAFIKA-BRAZ G8),
 *   wlocznik sumeryjski -> braz-sumer-jednostki.ts (R-WEB-GRAFIKA-BRAZ G6),
 *   wieza obleznicza    -> braz-g9-wieza.ts (R-WEB-GRAFIKA-BRAZ G9).
 *
 * Interfejs i konwencje BEZ ZMIAN (rodzina hastati-falangita.ts):
 *   - token PRZODEM do +Z, podstawa na y = 0,
 *   - group.userData['mats'] i ['perTokenGeos'] jak w units.ts,
 *   - geometrie wspolne = singletony modulu (perTokenGeos puste).
 *
 * TARAN (kamien, machina) — prymitywny, W ROZPEDZIE (kloda wychylona +Z,
 *   liny pochylone). Gruba kloda z KAMIENNYM lbem (4-katny ostroslup sciety)
 *   na rzemieniach, koziol z belek (nogi A + kalenica) na PELNYCH DREWNIANYCH
 *   KRAZKACH, dach ze SKOR (patchwork 2 odcienie) na 4 zerdziach, zwis skory
 *   z tylu. Kolor gracza: proporczyk na kalenicy + tarczka na burcie.
 *
 * Gabaryty machiny vs stary (token bez skalowania w dispatchu):
 *   taran  stary ~0.31x0.39x0.42 -> nowy ~0.33x0.45x0.44 (+8..15%).
 * Budzet: taran ~600 tri (machiny <=700).
 */

import * as THREE from 'three';
import { HEX_R } from './hexutil';

type MatFactory = (color: number, metalness?: number, roughness?: number,
                   transparent?: boolean, opacity?: number) => THREE.MeshStandardMaterial;

function makeMats(): { mats: THREE.Material[]; mat: MatFactory } {
  const mats: THREE.Material[] = [];
  const mat: MatFactory = (color, metalness = 0.1, roughness = 0.7, transparent = false, opacity = 1.0) => {
    const m = new THREE.MeshStandardMaterial({ color, metalness, roughness, transparent, opacity });
    mats.push(m);
    return m;
  };
  return { mats, mat };
}

// ── kolory tarana (paleta units.ts + skory/kamien) ──────────────────────────
const WM_WOOD       = 0x7a5c3a;
const WM_WOOD_DK    = 0x4a3018;
const WM_PLANKS     = 0x8a6840;
const WM_LEATHER    = 0x6b4a28;
const WM_STONE      = 0x8a8e94;   // kamienny leb taranu
const WM_ROPE       = 0x9a8060;

// ── geometrie machin: cache po wymiarach (singletony wspolne miedzy tokenami) ─
const wmBoxCache = new Map<string, THREE.BoxGeometry>();
function wmBox(w: number, h: number, d: number): THREE.BoxGeometry {
  const k = w + '|' + h + '|' + d;
  let g = wmBoxCache.get(k);
  if (!g) { g = new THREE.BoxGeometry(w * HEX_R, h * HEX_R, d * HEX_R); wmBoxCache.set(k, g); }
  return g;
}
const wmCylCache = new Map<string, THREE.CylinderGeometry>();
function wmCyl(rt: number, rb: number, h: number, seg: number, open = false): THREE.CylinderGeometry {
  const k = rt + '|' + rb + '|' + h + '|' + seg + '|' + (open ? 1 : 0);
  let g = wmCylCache.get(k);
  if (!g) { g = new THREE.CylinderGeometry(rt * HEX_R, rb * HEX_R, h * HEX_R, seg, 1, open); wmCylCache.set(k, g); }
  return g;
}

// ---------------------------------------------------------------------------
// TARAN (KAMIEN, machina) — ~600 tri, POZA: W ROZPEDZIE
// Prymitywny koziol belkowy na PELNYCH DREWNIANYCH KRAZKACH; gruba kloda
// z KAMIENNYM lbem (4-katny ostroslup sciety) na rzemieniach, WYCHYLONA ku
// +Z (liny pochylone); dach ze skor (patchwork 2 odcienie) na 4 zerdziach,
// zwis skory z tylu. KOLOR GRACZA: proporczyk na kalenicy + tarczka na
// prawej burcie. Front = +Z, podstawa kol na y = 0.
// ---------------------------------------------------------------------------
export function buildBatteringRam(ownerColor_: number): THREE.Group {
  const group = new THREE.Group();
  const { mats, mat } = makeMats();

  const mWood   = mat(WM_WOOD,    0.06, 0.82);
  const mDkWood = mat(WM_WOOD_DK, 0.04, 0.88);
  const mPlank  = mat(WM_PLANKS,  0.05, 0.80);
  const mHideA  = mat(0x9a6a42,   0.04, 0.92);   // skora jasna
  const mHideB  = mat(0x7a5232,   0.04, 0.92);   // skora ciemna
  const mLeath  = mat(WM_LEATHER, 0.05, 0.88);
  const mStone  = mat(WM_STONE,   0.08, 0.85);
  const mRope   = mat(WM_ROPE,    0.04, 0.90);
  const mOwner  = mat(ownerColor_, 0.12, 0.70);

  // pelne drewniane KRAZKI (4) + piasty + osie
  for (const wz of [-0.115, 0.115]) {
    for (const wx of [-0.150, 0.150]) {
      const w = new THREE.Mesh(wmCyl(0.056, 0.056, 0.032, 8), mPlank);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx * HEX_R, 0.056 * HEX_R, wz * HEX_R);
      group.add(w);
      const hub = new THREE.Mesh(wmBox(0.022, 0.022, 0.022), mDkWood);
      hub.position.set(Math.sign(wx) * 0.168 * HEX_R, 0.056 * HEX_R, wz * HEX_R);
      group.add(hub);
    }
    const axle = new THREE.Mesh(wmBox(0.340, 0.026, 0.026), mDkWood);
    axle.position.set(0, 0.056 * HEX_R, wz * HEX_R);
    group.add(axle);
  }

  // rama: 2 belki wzdluzne + 2 poprzeczki
  for (const sx of [-0.115, 0.115]) {
    const beam = new THREE.Mesh(wmBox(0.036, 0.032, 0.360), mWood);
    beam.position.set(sx * HEX_R, 0.092 * HEX_R, 0);
    group.add(beam);
  }
  for (const sz of [-0.148, 0.148]) {
    const cross = new THREE.Mesh(wmBox(0.266, 0.028, 0.036), mWood);
    cross.position.set(0, 0.092 * HEX_R, sz * HEX_R);
    group.add(cross);
  }

  // koziol: 2 pary nog A + kalenica nosna
  for (const sz of [-0.120, 0.120]) {
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(wmBox(0.028, 0.250, 0.028), mDkWood);
      leg.rotation.z = -s * 0.46;
      leg.position.set(s * 0.054 * HEX_R, 0.204 * HEX_R, sz * HEX_R);
      group.add(leg);
    }
  }
  const ridge = new THREE.Mesh(wmBox(0.034, 0.034, 0.340), mWood);
  ridge.position.set(0, 0.322 * HEX_R, 0);
  group.add(ridge);

  // KLODA W ROZPEDZIE (wychylona ku +Z) + rzemienie + KAMIENNY LEB
  const ram = new THREE.Mesh(wmCyl(0.032, 0.032, 0.280, 8), mDkWood);
  ram.rotation.x = Math.PI / 2;
  ram.position.set(0, 0.212 * HEX_R, 0.035 * HEX_R);
  group.add(ram);
  for (const rz of [-0.020, 0.125]) {
    const strap = new THREE.Mesh(wmCyl(0.037, 0.037, 0.018, 6, true), mLeath);
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, 0.212 * HEX_R, rz * HEX_R);
    group.add(strap);
  }
  const head = new THREE.Mesh(wmCyl(0.026, 0.056, 0.095, 4), mStone);
  head.rotation.x = Math.PI / 2;
  head.rotation.y = Math.PI / 4;
  head.position.set(0, 0.212 * HEX_R, 0.2105 * HEX_R);
  group.add(head);

  // liny zawieszenia (4, pochylone — kloda w wychyle)
  for (const zt of [-0.075, 0.0, 0.075, 0.150]) {
    const rope = new THREE.Mesh(wmBox(0.012, 0.088, 0.012), mRope);
    rope.rotation.x = 0.40;
    rope.position.set(0, 0.283 * HEX_R, (zt + 0.017) * HEX_R);
    group.add(rope);
  }

  // 4 zerdzie + dach ze skor (patchwork 2x2) + kalenica + zwis z tylu
  for (const sx of [-0.132, 0.132]) {
    for (const sz of [-0.140, 0.140]) {
      const pole = new THREE.Mesh(wmBox(0.024, 0.270, 0.024), mWood);
      pole.position.set(sx * HEX_R, 0.227 * HEX_R, sz * HEX_R);
      group.add(pole);
    }
  }
  for (const s of [-1, 1]) {
    for (const sz of [-0.090, 0.090]) {
      const hide = (s * sz > 0) ? mHideA : mHideB;   // szachownica odcieni
      const roof = new THREE.Mesh(wmBox(0.190, 0.016, 0.180), hide);
      roof.rotation.z = -s * 0.466;
      roof.position.set(s * 0.0825 * HEX_R, 0.4035 * HEX_R, sz * HEX_R);
      group.add(roof);
    }
  }
  const roofRidge = new THREE.Mesh(wmBox(0.036, 0.030, 0.370), mDkWood);
  roofRidge.position.set(0, 0.448 * HEX_R, 0);
  group.add(roofRidge);
  const drape = new THREE.Mesh(wmBox(0.200, 0.055, 0.014), mHideB);
  drape.rotation.x = 0.15;
  drape.position.set(0, 0.335 * HEX_R, -0.185 * HEX_R);
  group.add(drape);

  // KOLOR GRACZA: proporczyk na kalenicy + tarczka na prawej burcie
  const mast = new THREE.Mesh(wmBox(0.012, 0.110, 0.012), mWood);
  mast.position.set(0, 0.503 * HEX_R, -0.170 * HEX_R);
  group.add(mast);
  const flag = new THREE.Mesh(wmBox(0.070, 0.045, 0.008), mOwner);
  flag.position.set(0.041 * HEX_R, 0.532 * HEX_R, -0.170 * HEX_R);
  group.add(flag);
  const buckler = new THREE.Mesh(wmCyl(0.040, 0.040, 0.012, 6), mOwner);
  buckler.rotation.z = Math.PI / 2;
  buckler.position.set(0.146 * HEX_R, 0.300 * HEX_R, 0.020 * HEX_R);
  group.add(buckler);

  group.userData['mats'] = mats;
  group.userData['perTokenGeos'] = [];
  return group;
}

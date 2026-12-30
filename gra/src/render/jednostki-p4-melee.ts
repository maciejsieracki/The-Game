/**
 * jednostki-p4-melee.ts — HALABARDNIK SHANG (Chiny, epoka BRAZU)
 * ---------------------------------------------------------------------------
 * Plik zawieral paczke 4/8 „MELEE SPECIALS”. Sherden, Tyrrenski, Szekelesz,
 * Mykenski i Khopesh dostaly nowe modele (R-WEB-GRAFIKA-BRAZ-20261230-G5:
 * braz-g5-ludy-morza.ts, braz-g5-mykenski.ts, braz-g5-egipt.ts); tu zostal
 * tylko Shang — bez zmian.
 * Konwencje: figurka PRZODEM do +Z, stopy na y = 0, LEWA reka = +X, PRAWA = -X,
 * group.userData['mats'] i ['perTokenGeos'] jak w units.ts, geometrie wspolne
 * = singletony modulu.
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

// ── kolory serii (paleta units.ts + morskie barwy Ludow Morza) ──────────────
const MS_SKIN      = 0xe0ac69;
const MS_BRONZE    = 0xcf9234;
const MS_BRONZE_LT = 0xd0a050;
const MS_WOOD      = 0x7a5c3a;
const MS_LEATHER   = 0x6b4a28;
const MS_LACQUER   = 0xa8252a;   // laka chinska (Shang)
const MS_DARK      = 0x20180f;

// ── wymiary sylwetki (identyczne z rodzina NI_* wzorca) ─────────────────────
const MS_HIP_Y     = 0.208 * HEX_R;
const MS_TORSO_W   = 0.180 * HEX_R;
const MS_TORSO_H   = 0.205 * HEX_R;
const MS_TORSO_D   = 0.100 * HEX_R;
const MS_TORSO_BOT = 0.240 * HEX_R;
const MS_TORSO_CTR = MS_TORSO_BOT + MS_TORSO_H * 0.5;
const MS_TORSO_TOP = MS_TORSO_BOT + MS_TORSO_H;
const MS_NECK_H    = 0.028 * HEX_R;
const MS_HEAD_S    = 0.128 * HEX_R;
const MS_HEAD_CTR  = MS_TORSO_TOP + MS_NECK_H + MS_HEAD_S * 0.5;
const MS_HEAD_TOP  = MS_TORSO_TOP + MS_NECK_H + MS_HEAD_S;
const MS_SHLD_X    = MS_TORSO_W * 0.5 + 0.030 * HEX_R;
const MS_SHLD_Y    = MS_TORSO_TOP - 0.024 * HEX_R;
const MS_HIP_X     = 0.052 * HEX_R;
const MS_THIGH_L   = 0.104 * HEX_R;
const MS_SHIN_L    = 0.096 * HEX_R;
const MS_UPARM_L   = 0.100 * HEX_R;
const MS_FOREARM_L = 0.092 * HEX_R;

// ── geometrie-singletony ────────────────────────────────────────────────────
let gMSTorso:   THREE.BoxGeometry | null = null;
let gMSNeck:    THREE.BoxGeometry | null = null;
let gMSHead:    THREE.BoxGeometry | null = null;
let gMSThigh:   THREE.BoxGeometry | null = null;
let gMSShin:    THREE.BoxGeometry | null = null;
let gMSFoot:    THREE.BoxGeometry | null = null;
let gMSUpArm:   THREE.BoxGeometry | null = null;
let gMSForearm: THREE.BoxGeometry | null = null;
let gMSFist:    THREE.BoxGeometry | null = null;
let gMSSkirt:   THREE.BoxGeometry | null = null;
let gMSBelt:    THREE.BoxGeometry | null = null;
let gMSBandT:   THREE.BoxGeometry | null = null;   // pas pancerza (tors)
let gMSBowl:    THREE.CylinderGeometry | null = null;  // misa helmu (8-kat)
let gMSPole:    THREE.BoxGeometry | null = null;
let gMSGeBlade: THREE.BoxGeometry | null = null;
let gMSGeTassel:THREE.BoxGeometry | null = null;
let gMSGeCap:   THREE.ConeGeometry | null = null;
let gMSSpike:   THREE.BoxGeometry | null = null;
let gMSCheek:   THREE.BoxGeometry | null = null;
let gMSMask:    THREE.BoxGeometry | null = null;
let gMSEye:     THREE.BoxGeometry | null = null;
let gMSFlap:    THREE.BoxGeometry | null = null;

function getGMSTorso():   THREE.BoxGeometry { return (gMSTorso   ||= new THREE.BoxGeometry(MS_TORSO_W, MS_TORSO_H, MS_TORSO_D)); }
function getGMSNeck():    THREE.BoxGeometry { return (gMSNeck    ||= new THREE.BoxGeometry(0.042 * HEX_R, MS_NECK_H * 1.6, 0.042 * HEX_R)); }
function getGMSHead():    THREE.BoxGeometry { return (gMSHead    ||= new THREE.BoxGeometry(MS_HEAD_S, MS_HEAD_S, MS_HEAD_S)); }
function getGMSThigh():   THREE.BoxGeometry { return (gMSThigh   ||= new THREE.BoxGeometry(0.056 * HEX_R, MS_THIGH_L, 0.060 * HEX_R)); }
function getGMSShin():    THREE.BoxGeometry { return (gMSShin    ||= new THREE.BoxGeometry(0.038 * HEX_R, MS_SHIN_L, 0.042 * HEX_R)); }
function getGMSFoot():    THREE.BoxGeometry { return (gMSFoot    ||= new THREE.BoxGeometry(0.044 * HEX_R, 0.026 * HEX_R, 0.078 * HEX_R)); }
function getGMSUpArm():   THREE.BoxGeometry { return (gMSUpArm   ||= new THREE.BoxGeometry(0.054 * HEX_R, MS_UPARM_L, 0.054 * HEX_R)); }
function getGMSForearm(): THREE.BoxGeometry { return (gMSForearm ||= new THREE.BoxGeometry(0.040 * HEX_R, MS_FOREARM_L, 0.040 * HEX_R)); }
function getGMSFist():    THREE.BoxGeometry { return (gMSFist    ||= new THREE.BoxGeometry(0.046 * HEX_R, 0.046 * HEX_R, 0.048 * HEX_R)); }
function getGMSSkirt():   THREE.BoxGeometry { return (gMSSkirt   ||= new THREE.BoxGeometry(0.196 * HEX_R, 0.070 * HEX_R, 0.118 * HEX_R)); }
function getGMSBelt():    THREE.BoxGeometry { return (gMSBelt    ||= new THREE.BoxGeometry(0.190 * HEX_R, 0.034 * HEX_R, 0.112 * HEX_R)); }
function getGMSBandT():   THREE.BoxGeometry { return (gMSBandT   ||= new THREE.BoxGeometry(0.192 * HEX_R, 0.024 * HEX_R, 0.114 * HEX_R)); }
function getGMSBowl():    THREE.CylinderGeometry { return (gMSBowl ||= new THREE.CylinderGeometry(0.062 * HEX_R, 0.092 * HEX_R, 0.100 * HEX_R, 8, 1)); }
function getGMSPole():    THREE.BoxGeometry { return (gMSPole    ||= new THREE.BoxGeometry(0.018 * HEX_R, 0.660 * HEX_R, 0.018 * HEX_R)); }
function getGMSGeBlade(): THREE.BoxGeometry { return (gMSGeBlade ||= new THREE.BoxGeometry(0.018 * HEX_R, 0.032 * HEX_R, 0.130 * HEX_R)); }
function getGMSGeTassel():THREE.BoxGeometry { return (gMSGeTassel||= new THREE.BoxGeometry(0.030 * HEX_R, 0.052 * HEX_R, 0.014 * HEX_R)); }
function getGMSGeCap():   THREE.ConeGeometry{ return (gMSGeCap   ||= new THREE.ConeGeometry(0.016 * HEX_R, 0.040 * HEX_R, 4)); }
function getGMSSpike():   THREE.BoxGeometry { return (gMSSpike   ||= new THREE.BoxGeometry(0.014 * HEX_R, 0.055 * HEX_R, 0.014 * HEX_R)); }
function getGMSCheek():   THREE.BoxGeometry { return (gMSCheek   ||= new THREE.BoxGeometry(0.018 * HEX_R, 0.050 * HEX_R, 0.042 * HEX_R)); }
function getGMSMask():    THREE.BoxGeometry { return (gMSMask    ||= new THREE.BoxGeometry(0.108 * HEX_R, 0.054 * HEX_R, 0.016 * HEX_R)); }
function getGMSEye():     THREE.BoxGeometry { return (gMSEye     ||= new THREE.BoxGeometry(0.026 * HEX_R, 0.017 * HEX_R, 0.008 * HEX_R)); }
function getGMSFlap():    THREE.BoxGeometry { return (gMSFlap    ||= new THREE.BoxGeometry(0.150 * HEX_R, 0.050 * HEX_R, 0.038 * HEX_R)); }

// ── anatomia lancuchowa (kopia konwencji niSeg/niBuildLeg/niBuildArm) ──────
function msDirDown(theta: number): THREE.Vector3 {
  return new THREE.Vector3(0, -Math.cos(theta), Math.sin(theta));
}
function msSeg(
  group: THREE.Group, geo: THREE.BufferGeometry, mtl: THREE.MeshStandardMaterial,
  P: THREE.Vector3, theta: number, len: number,
): THREE.Vector3 {
  const dir = msDirDown(theta);
  const mesh = new THREE.Mesh(geo, mtl);
  mesh.rotation.x = Math.PI - theta;
  mesh.position.copy(P.clone().addScaledVector(dir, len * 0.5));
  group.add(mesh);
  return P.clone().addScaledVector(dir, len);
}
function msBuildLeg(
  group: THREE.Group, sx: number, thU: number, thL: number,
  mThigh: THREE.MeshStandardMaterial, mShin: THREE.MeshStandardMaterial,
  mFoot: THREE.MeshStandardMaterial, hipY: number = MS_HIP_Y,
): void {
  let P = new THREE.Vector3(sx, hipY, 0);
  P = msSeg(group, getGMSThigh(), mThigh, P, thU, MS_THIGH_L);
  P.z -= 0.004 * HEX_R;  P.y += 0.008 * HEX_R;
  P = msSeg(group, getGMSShin(), mShin, P, thL, MS_SHIN_L);
  const foot = new THREE.Mesh(getGMSFoot(), mFoot);
  foot.position.set(sx, 0.013 * HEX_R, P.z + 0.016 * HEX_R);
  group.add(foot);
}
function msBuildArm(
  group: THREE.Group, sx: number, thU: number, thF: number,
  mUp: THREE.MeshStandardMaterial, mFore: THREE.MeshStandardMaterial,
  mFist: THREE.MeshStandardMaterial | null,
): { wrist: THREE.Vector3; axis: THREE.Vector3 } {
  let P = new THREE.Vector3(sx, MS_SHLD_Y, 0);
  P = msSeg(group, getGMSUpArm(), mUp, P, thU, MS_UPARM_L);
  P.y += 0.010 * HEX_R;
  const wrist = msSeg(group, getGMSForearm(), mFore, P, thF, MS_FOREARM_L);
  if (mFist !== null) {
    const fist = new THREE.Mesh(getGMSFist(), mFist);
    fist.rotation.x = Math.PI - thF;
    fist.position.copy(wrist.clone().addScaledVector(msDirDown(thF), 0.014 * HEX_R));
    group.add(fist);
  }
  return { wrist, axis: msDirDown(thF) };
}
function msBuildCore(
  group: THREE.Group, mat: MatFactory, mTorso: THREE.MeshStandardMaterial,
): void {
  const torso = new THREE.Mesh(getGMSTorso(), mTorso);
  torso.position.set(0, MS_TORSO_CTR, 0);
  group.add(torso);
  const mSkin = mat(MS_SKIN, 0.05, 0.80);
  const neck = new THREE.Mesh(getGMSNeck(), mSkin);
  neck.position.set(0, MS_TORSO_TOP + MS_NECK_H * 0.5, 0);
  group.add(neck);
  const head = new THREE.Mesh(getGMSHead(), mSkin);
  head.position.set(0, MS_HEAD_CTR, 0);
  group.add(head);
}


/**
 * Drzewce dwureczne PRZEZ OBA NADGARSTKI: grupa w srodku odcinka miedzy
 * dlonmi, os +Y = kierunek od dolnej dloni (B) do gornej (A). Zwraca grupe
 * (dodac do figurki) i polowe rozstawu dloni d2 (do pozycjonowania glowicy).
 */
function msPoleBetween(A: THREE.Vector3, B: THREE.Vector3): { W: THREE.Group; d2: number } {
  const dir = new THREE.Vector3().subVectors(A, B);
  const d2 = dir.length() * 0.5;
  dir.normalize();
  const W = new THREE.Group();
  W.position.copy(A.clone().add(B).multiplyScalar(0.5));
  W.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  return { W, d2 };
}


// ---------------------------------------------------------------------------
// HALABARDNIK SHANG (Chiny, Braz) — CIOS HALABARDA GE W DOL (dwurecznie)
// Brazowy helm z MASKA TAOTIE (plyta + ciemne oczy) + kolnierz karku kolor
// gracza; lakowany czerwony kaftan lamelowy (pasy brazowe); halabarda GE:
// drzewce przez oba nadgarstki, KLINGA POPRZECZNA przy szczycie + kita gracza
// + brazowy grot szczytowy. Bez tarczy (jak stary).
// ---------------------------------------------------------------------------
export function buildShangHalberdier(ownerColor_: number): THREE.Group {
  const group = new THREE.Group();
  const { mats, mat } = makeMats();
  const mLac    = mat(MS_LACQUER,   0.10, 0.55);
  const mBronze = mat(MS_BRONZE,    0.42, 0.45);
  const mBronzL = mat(MS_BRONZE_LT, 0.52, 0.38);
  const mOwner  = mat(ownerColor_,  0.14, 0.64);
  const mWood   = mat(MS_WOOD,      0.05, 0.85);
  const mLeath  = mat(MS_LEATHER,   0.06, 0.82);
  const mSkin   = mat(MS_SKIN,      0.05, 0.80);
  const mDark   = mat(MS_DARK,      0.05, 0.90);

  const HIP_Y = MS_HIP_Y - 0.014 * HEX_R;
  msBuildCore(group, mat, mLac);                      // kaftan lakowy
  const skirt = new THREE.Mesh(getGMSSkirt(), mLac);
  skirt.position.set(0, MS_TORSO_BOT - 0.018 * HEX_R, 0);
  group.add(skirt);
  const belt = new THREE.Mesh(getGMSBelt(), mLeath);
  belt.position.set(0, 0.252 * HEX_R, 0);
  group.add(belt);
  for (const dy of [0.058, 0.0, -0.058]) {            // pasy lamelowe brazowe
    const b = new THREE.Mesh(getGMSBandT(), mBronzL);
    b.position.set(0, MS_TORSO_CTR + dy * HEX_R, 0);
    group.add(b);
  }

  // nogi: lakowane spodnie, sandaly
  msBuildLeg(group,  MS_HIP_X,  0.60,  0.36, mLac, mLac, mLeath, HIP_Y);
  msBuildLeg(group, -MS_HIP_X, -0.54, -0.22, mLac, mLac, mLeath, HIP_Y);

  // HELM TAOTIE: brazowa misa + plyta maski + 2 ciemne oczy + kolnierz gracza
  const bowl = new THREE.Mesh(getGMSBowl(), mBronze);
  bowl.position.set(0, MS_HEAD_CTR + 0.030 * HEX_R, 0);
  group.add(bowl);
  const mask = new THREE.Mesh(getGMSMask(), mBronzL);
  mask.position.set(0, MS_HEAD_CTR + 0.030 * HEX_R, 0.072 * HEX_R);
  group.add(mask);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(getGMSEye(), mDark);
    eye.position.set(sx * 0.028 * HEX_R, MS_HEAD_CTR + 0.034 * HEX_R, 0.084 * HEX_R);
    group.add(eye);
  }
  const brow = new THREE.Mesh(getGMSEye(), mDark);           // brew taotie (zwoj)
  brow.scale.set(2.6, 0.8, 1.0);
  brow.position.set(0, MS_HEAD_CTR + 0.052 * HEX_R, 0.084 * HEX_R);
  group.add(brow);
  for (const sx of [-1, 1]) {                                // policzki brazowe
    const ck = new THREE.Mesh(getGMSCheek(), mBronze);
    ck.position.set(sx * (MS_HEAD_S * 0.5 + 0.004 * HEX_R), MS_HEAD_CTR - 0.014 * HEX_R, 0.014 * HEX_R);
    group.add(ck);
  }
  const spike = new THREE.Mesh(getGMSSpike(), mBronzL);
  spike.position.set(0, MS_HEAD_TOP + 0.048 * HEX_R, 0);
  group.add(spike);
  const flap = new THREE.Mesh(getGMSFlap(), mOwner);  // kolnierz karku gracza
  flap.position.set(0, MS_HEAD_CTR - 0.034 * HEX_R, -MS_HEAD_S * 0.5 - 0.008 * HEX_R);
  group.add(flap);

  // OBIE RECE NA DRZEWCU GE — cios w dol (przedni koniec ku wrogowi)
  const armR = msBuildArm(group, -MS_SHLD_X, -2.20, 2.60, mLac, mSkin, mLeath); // gorna dlon (tyl)
  const armL = msBuildArm(group,  MS_SHLD_X,  0.50, 1.30, mLac, mSkin, mLeath); // dolna dlon (przod)
  const { W, d2 } = msPoleBetween(armR.wrist, armL.wrist);   // +Y = ku gornej dloni
  const pole = new THREE.Mesh(getGMSPole(), mWood);
  pole.position.y = -0.060 * HEX_R;                   // drzewce dluzsze ku wrogowi
  W.add(pole);
  const ge = new THREE.Mesh(getGMSGeBlade(), mBronzL);       // KLINGA POPRZECZNA
  ge.position.set(0, -(d2 + 0.130 * HEX_R), 0.052 * HEX_R);
  W.add(ge);
  const tassel = new THREE.Mesh(getGMSGeTassel(), mOwner);   // kita gracza pod klinga
  tassel.position.set(0, -(d2 + 0.088 * HEX_R), 0.030 * HEX_R);
  W.add(tassel);
  const cap = new THREE.Mesh(getGMSGeCap(), mBronze);        // grot szczytowy
  cap.rotation.x = Math.PI;                            // czubkiem ku wrogowi (-Y)
  cap.position.set(0, -(d2 + 0.185 * HEX_R), 0);
  W.add(cap);
  group.add(W);

  group.userData['mats'] = mats;
  group.userData['perTokenGeos'] = [];
  return group;
}

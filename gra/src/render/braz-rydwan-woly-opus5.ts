/**
 * R-WEB-GRAFIKA-KAMIEN-20261230-G3: przebudowa w stylu avatara Roblox
 * (bryły z kamien-ksztalty-g3.ts, kolor w wierzchołkach → 4 materiały i 4
 * meshe scalone już w builderze; woźnica jako cała postać).
 *
 * braz-rydwan-woly-opus5.ts — RYDWAN NA WOŁACH (Ox-Drawn Battle Cart),
 * wczesny, ciężki pojazd bojowy późnej EPOKI KAMIENIA (units.json: „Rydwan (woły)",
 * Epoka=Kamień, Kultura=null → dostępny dla WSZYSTKICH cywilizacji,
 * Tech=Koło, Rola (linia)=Flanka).
 * ---------------------------------------------------------------------------
 * Drop-in zgodne z rodziną builderów:
 *   buildRydwanWolyBrazOpus5(ownerColor) : THREE.Group
 *   disposeBrazRydwanWolyOpus5Geometries()
 *
 * Konwencje serii:
 *   - token PRZODEM do +Z (kierunek jazdy — tam patrzą woły), spód kół i
 *     kopyt na y = 0 grupy, korzeń w skali 1 (skalę nadpisuje UnitRenderer),
 *   - MeshStandardMaterial, group.userData['mats'] + ['perTokenGeos'],
 *   - geometrie wspólne = singletony modułu (perTokenGeos puste),
 *   - HEX_R = 1.0 z hexutil.ts,
 *   - kolor gracza w kilku miejscach: derki obu wołów, płachty na burtach i
 *     przodzie, proporzec rufowy, przepaska i pas woźnicy.
 *
 * ===========================================================================
 * ZGODNOŚĆ HISTORYCZNA — decyzje i uzasadnienia
 * ===========================================================================
 * WZORZEC: Sztandar z Ur (ok. 2600–2500 p.n.e., Muzeum Brytyjskie), panel
 * „Wojna" — cztery przedstawienia sumeryjskiego czteroKOŁOWEGO wozu bojowego
 * ciągniętego przez zaprzęg zwierząt w jarzmie karkowym. To NIE jest lekki
 * rydwan konny późnej epoki Brązu (ten jest w grze osobną jednostką — patrz
 * „Rydwan konny"/„Rydwan egipski"/„Rydwan mykeński" w units.ts, budowane
 * przez buildHorse ze szprychowymi końmi). Ten wóz jest wcześniejszy,
 * cięższy i wolniejszy — dokładnie zgodnie z danymi jednostki („wczesny
 * rydwan na wołach", Ruch=3 vs Ruch=4 „Rydwanu konnego").
 *
 * R1. KOŁA — CZTERY, PEŁNE, TRÓJDZIELNE (jak w Taranie okutym, pkt C1 tamtego
 *     pliku) — ŻADNYCH szprych. Szprychy to technologia ok. 2000 p.n.e.,
 *     wynaleziona WŁAŚNIE dla lekkich rydwanów konnych — dać je temu pojazdowi
 *     byłoby odwróceniem chronologii, którą progresja epok ma pokazywać.
 *     Wybrano CZTERY koła (nie dwa) świadomie: Sztandar z Ur jednoznacznie
 *     pokazuje ciężki „battle car" na 4 kołach — to definiująca cecha
 *     ikonografii, która odróżnia ten wóz od późniejszych, lekkich rydwanów
 *     2-kołowych w tej samej grze. Dwa koła + wysoka skrzynia wyglądałyby
 *     jak zwykły rydwan koński bez konia — nieczytelne. Koła mają
 *     spoiny, łaty z brązowymi nitami, obręcz i piastę.
 * R2. ZAPRZĘG — WOŁY (nie onagry, nie konie). Dane jednostki („Rydwan
 *     (woły)") rozstrzygają wprost. Zwierzęta KRĘPE i NISKONOGIE (krótsze
 *     nogi, głębszy, szerszy tułów niż koń z kon-nowy-model.ts), Z ROGAMI
 *     (2 zakrzywione — wół, nie koń), OPUSZCZONY ŁEB pod jarzmem
 *     (a nie dumnie wygięta szyja konia bojowego) — mają czytać się jako
 *     powolne i ciężkie, kontrastując z lekkością przyszłych rydwanów
 *     konnych. DWA woły w zaprzęgu (nie cztery, mimo że część reliefów
 *     z Ur pokazuje większe zaprzęgi) — decyzja budżetowa: dwa dobrze
 *     wymodelowane zwierzęta czytelniej niż cztery uproszczone, a para w
 *     jarzmie jest w pełni poświadczonym wariantem zaprzęgu bydła w
 *     starożytnym Bliskim Wschodzie.
 * R3. JARZMO KARKOWE (yoke), NIE CHOMĄTO. Prosta poprzeczka drewniana
 *     leżąca NA KARKACH obu wołów (za głową, przed kłębem), przypięta do
 *     dyszla i dociśnięta rzemiennymi paskami zaciskowymi na szyi — dokładnie
 *     metoda zaprzęgania bydła/wołów przed wynalezieniem chomąta
 *     (średniowiecze, poza zakresem tej epoki). Żadnego pasa piersiowego
 *     w stylu końskiej uprzęży rydwanowej z units.ts (breast/girth) — to
 *     byłby anachroniczny detal skopiowany z konia.
 * R4. SKRZYNIA Z DESEK I PLECIONKI (wiklina), WYSOKI PRZÓD. Podłoga na
 *     ramie osadzonej nad osiami, niskie boczne i tylne obrzeże (osłania
 *     nogi), WYSOKI przedni panel osłaniający załogę od pasa w dół (poziom
 *     bioder stojącego woźnicy) — powyżej panelu widoczny cały tors i głowa,
 *     zgodnie z proporcją figur na Sztandarze z Ur, gdzie skrzynia sięga
 *     mniej więcej do pasa. Przód i burty to prawdziwa plecionka: witki
 *     przeplatane przez paliki, obrzeże obszyte rzemieniem.
 * R5. KOŁCZAN Z OSZCZEPAMI PRZYPIĘTY Z PRZODU SKRZYNI — charakterystyczny
 *     detal ze Sztandaru z Ur: pojemnik na zapasowe oszczepy przymocowany
 *     rzemieniami na zewnątrz lewej burty przy przednim rogu (nad kołem —
 *     między przednim panelem a zadami wołów nie ma na niego miejsca),
 *     oszczepy sterczą do góry, w zasięgu wolnej strony woźnicy.
 * R6. ZAŁOGA — JEDNA POSTAĆ, świadomie (patrz uwaga we wskazówkach zadania:
 *     „jeśli dwie figury nie zmieszczą się w budżecie, zrób samego
 *     woźnicę"). Tu decyduje jednak PRZEDE WSZYSTKIM ZGODNOŚĆ HISTORYCZNA,
 *     nie tylko budżet: na Sztandarze z Ur KAŻDY z czterech wozów bojowych
 *     ma DOKŁADNIE JEDNEGO człowieka na pokładzie — woźnicę, który jedną
 *     ręką trzyma lejce, a drugą oszczep gotowy do rzutu (to on jest tu
 *     jednocześnie „woźnicą z lejcami" i „wojownikiem z oszczepem" z
 *     wytycznych — połączeni w jedną, poświadczoną źródłem postać, zamiast
 *     doklejać drugą figurę, które źródło nie potwierdza). Ciasna skrzynia
 *     na 4-kołowym wozie bojowym w ogóle nie mieści dwóch dorosłych mężczyzn
 *     stojących ramię w ramię — dwie figury byłyby przeciwne ikonografii,
 *     nie tylko budżetowi.
 *     Woźnica jest CAŁĄ postacią (nogi i stopy na deskach) — z boku i od
 *     tyłu widać go poza panelem (dawny sam tors wisiał w powietrzu).
 *     GOLONA GŁOWA, bez włosów — sumeryjska moda wojskowa
 *     Okresu Wczesnodynastycznego (patrz też ogolone głowy żołnierzy na
 *     dolnym panelu Sztandaru z Ur). KAUNAKES — spódniczka z postrzępionej
 *     wełny/skóry warstwami — jedyny strój, zero zbroi (protoplasta późniejszej
 *     zbroi łuskowej jeszcze nie istnieje w tym okresie).
 * R7. BRĄZ OSZCZĘDNIE: groty oszczepów (kołczan i dłoń woźnicy) oraz drobne
 *     okucia (piasty i nity kół, dyszel, jarzmo, gałka masztu, medaliony) —
 *     reszta drewno/skóra/plecionka.
 * R8. CZEGO ŚWIADOMIE NIE MA: żadnych szprych, żadnych koni, żadnego
 *     chomąta, żadnych kos przy kołach (to perska legenda z epoki Żelaza —
 *     anachronizm w dwie strony: ani technika, ani epoka), żadnych oznaczeń
 *     rangi/insygniów (proporzec na rufie to slot KOLORU GRACZA — wymóg gry,
 *     nie insygnium dowódcy — dokładnie ta sama konwencja co w Taranie
 *     okutym), żadnego żelaza.
 *
 * ===========================================================================
 * BUDŻET I WYMIARY — zmierzone harnessem, patrz raport
 * dyspozycje/autobot/runs/R-WEB-GRAFIKA-KAMIEN-20261230-G3 (limit 30 tys. tri).
 * ===========================================================================
 */

import * as THREE from 'three';
import {
  G3Model, ShapeCache, OWNER, OWNER_DK, arm, box, cyl, ell, elbowIK, face, fist, leg, loft, onTorso, plate,
  rbox, shavedDome, sweep, torso, torus, tube3, tuft, type P3, type Torso,
} from './kamien-ksztalty-g3';

const CACHE = new ShapeCache();

// ── paleta ─────────────────────────────────────────────────────────────────
const RW_WOOD        = 0x8a5e34;   // rama, oś, dyszel
const RW_WOOD_LT     = 0xab7c46;   // deski podłogi i tarcz kół
const RW_WOOD_DK     = 0x52331a;   // spoiny desek koła / cień
const RW_WICKER      = 0xcba261;   // witki plecionki (poziome)
const RW_WICKER_DK   = 0x9a763f;   // paliki plecionki
const RW_BRONZE      = 0xd0953f;   // BRĄZ — piasty, okucia, groty
const RW_BRONZE_DK   = 0x99682a;
const RW_LEATHER     = 0x76502a;   // rzemienie, kołczan, lejce
const RW_LEATHER_DK  = 0x44291a;
const RW_SKIN        = 0xc88c58;   // karnacja woźnicy
const RW_SKIN_DK     = 0x9c6638;
const RW_STUBBLE     = 0xa87247;
const RW_KAUNAKES    = 0xe6dab4;
const RW_KAUNAKES_DK = 0xbfa470;
const RW_BROW        = 0x1e130b;
const RW_EYE         = 0x15100b;
const RW_HORN        = 0xf0e5c6;
const RW_HORN_DK     = 0x6d5a3e;
const RW_HOOF        = 0x2f241b;

interface OxCoat { body: number; belly: number; dk: number; muzzle: number; inner: number }
const OX_LEFT: OxCoat  = { body: 0x97603a, belly: 0xba8a5c, dk: 0x633b21, muzzle: 0xdcbf9a, inner: 0xc98d78 };
const OX_RIGHT: OxCoat = { body: 0xc3a477, belly: 0xdfc9a2, dk: 0x8d6f49, muzzle: 0xeddcbc, inner: 0xc98d78 };

// ── wymiary (j.a.; 1 j.a. = 0,30·HEX_R) ────────────────────────────────────
const WHEEL_R = 0.265;
const WHEEL_X = 0.53;
const AXLE_Z: readonly number[] = [-0.64, -0.09];
const FLOOR_TOP = 0.39;
const OX_X = 0.37;
const YOKE_Z = 1.13;
const YOKE_Y = 1.0;
const DRIVER_S = 0.86;
const DRIVER_Z = -0.34;

const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** Pełne koło trójdzielne (3 deski + łaty), obręcz, piasta z brązowym pierścieniem. */
function wheel(m: G3Model, x: number, z: number, spin: number): void {
  const side = x > 0 ? 1 : -1;
  const g = m.group(m.body, x, WHEEL_R, z, 0, spin);
  const R = WHEEL_R;
  m.add(g, cyl(R - 0.035, R - 0.035, 0.075, 20), RW_WOOD_LT, 0, 0, 0, 0, 0, Math.PI / 2);
  // obręcz (garbowana skóra) + czopy
  m.add(g, torus(R - 0.038, 0.038, 4, 20), RW_LEATHER_DK, 0, 0, 0, 0, Math.PI / 2);
  // spoiny trzech desek (oba lica)
  for (const s of [-1, 1]) for (const y of [-0.075, 0.075]) {
    m.add(g, box(0.012, 0.013, +(2 * Math.sqrt((R - 0.05) ** 2 - y * y)).toFixed(3)), RW_WOOD_DK, s * 0.037, y, 0);
  }
  // łaty spinające deski z brązowymi nitami (lico zewnętrzne)
  for (const zz of [-0.115, 0.115]) {
    m.add(g, rbox(0.024, 0.25, 0.045, 0.011, 2), RW_WOOD, side * 0.043, 0, zz);
    for (const y of [-0.095, 0.095]) m.add(g, ell(0.014, 0.014, 0.014, 5, 3), { metal: RW_BRONZE_DK }, side * 0.058, y, zz);
  }
  m.add(g, cyl(0.072, 0.072, 0.15, 12), RW_WOOD, side * 0.006, 0, 0, 0, 0, Math.PI / 2);
  m.add(g, torus(0.058, 0.017, 4, 14), { metal: RW_BRONZE }, side * 0.078, 0, 0, 0, Math.PI / 2);
  m.add(g, ell(0.03, 0.04, 0.04, 10, 6), { metal: RW_BRONZE }, side * 0.09, 0, 0);
  m.add(g, rbox(0.022, 0.1, 0.024, 0.008, 2), RW_WOOD_DK, side * 0.105, 0, 0, 0.5);
}

/** Ściana z plecionki: paliki + witki przeplatane (raz przed, raz za palikiem). */
function wicker(m: G3Model, stakes: readonly THREE.Vector3[], normal: THREE.Vector3, heights: readonly number[], rows: number): void {
  const n = stakes.length;
  stakes.forEach((p, i) => {
    m.rod(m.body, p, v(p.x, heights[i]! + 0.035, p.z), 0.024, 0.02, RW_WICKER_DK, 6);
    m.add(m.body, ell(0.027, 0.022, 0.027, 6, 4), RW_WOOD, p.x, heights[i]! + 0.04, p.z);
  });
  for (let r = 0; r < rows; r++) {
    const k = (r + 0.6) / rows;
    const pts: P3[] = [];
    for (let i = 0; i < n; i++) {
      const p = stakes[i]!;
      const sgn = (i + r) % 2 ? 1 : -1;
      const y = p.y + (heights[i]! - p.y) * k * 0.97;
      pts.push([+(p.x + normal.x * sgn * 0.024).toFixed(3), +y.toFixed(3), +(p.z + normal.z * sgn * 0.024).toFixed(3)]);
    }
    m.add(m.body, sweep(pts, { w: 0.033, t: 0.014, seg: (n - 1) * 2, rad: 4, nrm: [normal.x, 0, normal.z] }), r % 2 ? RW_WICKER : 0xbd9353);
  }
  // obrzeże
  const rim: P3[] = stakes.map((p, i) => [p.x, +(heights[i]! + 0.012).toFixed(3), p.z] as P3);
  m.add(m.body, sweep(rim, { w: 0.036, t: 0.036, seg: (n - 1) * 3, rad: 6 }), RW_LEATHER);
}

/** Oszczep: drzewce + brązowy grot w kształcie liścia + oplot. */
function javelin(m: G3Model, bottom: THREE.Vector3, top: THREE.Vector3): void {
  const dir = top.clone().sub(bottom).normalize();
  m.rod(m.body, bottom, top, 0.022, 0.019, RW_WOOD_LT, 7);
  m.aim(m.body, plate([[-0.018, 0], [0.018, 0], [0.055, 0.07], [0, 0.22], [-0.055, 0.07]], 0.022, 0.006), { metal: RW_BRONZE }, top, dir);
  m.aim(m.body, cyl(0.028, 0.028, 0.06, 8), RW_LEATHER_DK, top.clone().addScaledVector(dir, -0.02), dir);
  m.aim(m.body, cyl(0.026, 0.026, 0.035, 8), RW_LEATHER, bottom.clone().addScaledVector(dir, 0.03), dir);
}

/**
 * Kołczan z 3 zapasowymi oszczepami: na zewnątrz lewej burty przy przednim
 * rogu, nad przednim kołem (dno nad oponą, obręcze poza plecionką), na dwóch
 * rzemieniach.
 */
function quiver(m: G3Model): void {
  const qb = v(0.545, 0.575, -0.005), qt = v(0.565, 1.035, 0.005);
  const qdir = qt.clone().sub(qb).normalize();
  m.rod(m.body, qb, qt, 0.064, 0.08, RW_LEATHER, 12);
  for (const k of [0.04, 0.5, 0.97]) m.aim(m.body, cyl(0.086, 0.086, 0.045, 12, true), RW_LEATHER_DK, qb.clone().lerp(qt, k), qdir);
  for (const y of [0.69, 0.84]) m.add(m.body, rbox(0.075, 0.028, 0.05, 0.01, 2), RW_LEATHER_DK, 0.454, y, 0);
  for (const [dx, dz, l] of [[-0.035, 0.015, 0.5], [0.02, -0.01, 0.6], [0.035, 0.035, 0.43]] as [number, number, number][]) {
    const base = qt.clone().add(v(dx, 0, dz));
    javelin(m, base.clone().addScaledVector(qdir, -0.2), base.clone().addScaledVector(qdir, l));
  }
}

/** Wół pociągowy: krępy, niskie nogi, łeb opuszczony, krótkie rogi. */
function ox(m: G3Model, x: number, coat: OxCoat, tailSide: number): void {
  const o = m.group(m.body, x, 0, 0);
  // tułów, kłąb, brzuch, zad
  m.add(o, rbox(0.45, 0.48, 0.8, 0.21, 4), coat.body, 0, 0.66, 0.68);
  m.add(o, ell(0.2, 0.17, 0.22), coat.body, 0, 0.85, 0.9);
  m.add(o, ell(0.205, 0.15, 0.32), coat.belly, 0, 0.55, 0.66);
  m.add(o, ell(0.16, 0.14, 0.13, 10, 6), coat.body, 0, 0.77, 0.36);
  // nogi i racice
  for (const [lx, lz, step] of [[-0.13, 0.91, 0.06], [0.13, 0.91, -0.02], [-0.13, 0.44, -0.04], [0.13, 0.44, 0.05]] as [number, number, number][]) {
    m.add(o, tube3(v(lx, 0.62, lz), v(lx * 1.04, 0.31, lz + step * 0.4 + (lz < 0.6 ? -0.035 : 0.01)), v(lx * 1.06, 0.08, lz + step), [0.125, 0.092, 0.064, 0.058, 0.055], 8), coat.body);
    m.add(o, rbox(0.14, 0.11, 0.155, 0.045, 2), RW_HOOF, lx * 1.06, 0.055, lz + step + 0.012);
    m.add(o, box(0.012, 0.07, 0.02), 0x120d09, lx * 1.06, 0.045, lz + step + 0.09);
  }
  // ogon z chwostem
  m.add(o, sweep([[0, 0.84, 0.3], [tailSide * 0.06, 0.7, 0.215], [tailSide * 0.09, 0.45, 0.22], [tailSide * 0.1, 0.33, 0.23]], { w: 0.033, seg: 10, rad: 6, taper: [1.2, 0.9, 0.7, 0.6] }), coat.body);
  m.add(o, ell(0.052, 0.1, 0.052, 8, 6), coat.dk, tailSide * 0.1, 0.27, 0.23);
  // kark (opuszczony) i podgardle
  m.add(o, sweep([[0, 0.76, 0.94], [0, 0.755, 1.14], [0, 0.72, 1.32]], { w: 0.165, t: 0.175, seg: 6, rad: 12, taper: [1.1, 0.98, 0.9] }), coat.body);
  m.add(o, sweep([[0, 0.62, 0.98], [0, 0.55, 1.15], [0, 0.6, 1.31]], { w: 0.04, t: 0.1, seg: 8, rad: 8, nrm: [0, 1, 0], taper: [0.8, 1, 0.5] }), coat.belly);
  // łeb
  const h = m.group(o, 0, 0.72, 1.39, 0, 0.3);
  m.add(h, rbox(0.33, 0.31, 0.27, 0.115, 4), coat.body, 0, 0, 0);
  m.add(h, rbox(0.255, 0.18, 0.2, 0.08, 3), coat.muzzle, 0, -0.115, 0.14);
  for (const s of [-1, 1] as const) {
    m.add(h, ell(0.03, 0.022, 0.012, 8, 5), coat.dk, s * 0.065, -0.085, 0.24, -0.2);
    // oczy z błyskiem i powieką
    m.cluster(h, [
      [ell(0.048, 0.052, 0.018, 8, 4), 0xfbf6ea, 0, 0, 0],
      [ell(0.03, 0.036, 0.012, 7, 4), RW_EYE, -s * 0.003, -0.005, 0.015],
      [ell(0.01, 0.012, 0.006, 6, 4), 0xffffff, -s * 0.003 + 0.012, 0.012, 0.026],
    ], s * 0.095, 0.035, 0.131);
    m.add(h, sweep([[s * 0.038, 0.074, 0.14], [s * 0.095, 0.1, 0.153], [s * 0.15, 0.074, 0.13]], { w: 0.017, t: 0.015, seg: 6, rad: 5, nrm: [0, 0, 1] }), coat.dk);
    // uszy
    m.add(h, ell(0.115, 0.055, 0.032, 8, 5), coat.body, s * 0.245, 0.03, -0.045, 0, s * 0.25, s * -0.22);
    m.add(h, ell(0.078, 0.032, 0.014, 8, 5), coat.inner, s * 0.253, 0.028, -0.014, 0, s * 0.25, s * -0.22);
    // rogi
    m.add(h, sweep([[s * 0.09, 0.13, -0.02], [s * 0.21, 0.19, -0.02], [s * 0.26, 0.29, 0.03], [s * 0.235, 0.36, 0.1]], { w: 0.05, seg: 8, rad: 7, taper: [1.1, 0.92, 0.66, 0.16] }), RW_HORN);
    m.add(h, ell(0.014, 0.022, 0.014, 6, 4), RW_HORN_DK, s * 0.234, 0.362, 0.103, 0.7);
  }
  // czupryna i kantar
  for (let i = -1; i <= 1; i++) m.add(h, tuft(0.11, 0.038, 0.55), coat.dk, i * 0.045, 0.175, 0.105, -0.35, 0, i * 0.3);
  m.add(h, loft([[-0.022, 0.136, 0.108], [0.022, 0.136, 0.108]], { n: 16, exp: 3.4, t: 0.016 }), RW_LEATHER, 0, -0.105, 0.14, Math.PI / 2 - 0.35);
  for (const s of [-1, 1]) m.add(h, sweep([[s * 0.135, -0.09, 0.14], [s * 0.172, 0.02, 0.04], [s * 0.165, 0.11, -0.07]], { w: 0.016, t: 0.01, seg: 6, rad: 5, nrm: [s, 0, 0] }), RW_LEATHER);
  // derka w kolorze gracza z frędzlami
  m.add(o, loft([[-0.17, 0.234, 0.246], [0.17, 0.234, 0.246]], { n: 24, exp: 3.6, t: 0.03 }), OWNER, 0, 0.665, 0.62, Math.PI / 2);
  for (const z of [0.47, 0.77]) m.add(o, loft([[-0.02, 0.24, 0.252], [0.02, 0.24, 0.252]], { n: 18, exp: 3.6, t: 0.02 }), OWNER_DK, 0, 0.665, z, Math.PI / 2);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) m.add(o, rbox(0.014, 0.07, 0.022, 0.006), RW_KAUNAKES, s * 0.236, 0.555 - 0.02, 0.49 + i * 0.052);
  // obroża jarzmowa (kabłąk pod szyją)
  m.add(o, sweep([[-0.19, YOKE_Y, YOKE_Z], [-0.19, 0.76, YOKE_Z], [-0.11, 0.56, YOKE_Z], [0, 0.52, YOKE_Z], [0.11, 0.56, YOKE_Z], [0.19, 0.76, YOKE_Z], [0.19, YOKE_Y, YOKE_Z]], { w: 0.03, seg: 16, rad: 6 }), RW_WOOD);
  for (const s of [-1, 1]) m.add(o, ell(0.034, 0.03, 0.034, 8, 5), { metal: RW_BRONZE }, s * 0.19, YOKE_Y + 0.055, YOKE_Z);
}

/** Woźnica: cała postać stojąca w skrzyni (lejce w lewej, oszczep w prawej). */
function driver(m: G3Model): { rein: THREE.Vector3 } {
  const d = m.group(m.body, 0, FLOOR_TOP, DRIVER_Z);
  d.scale.setScalar(DRIVER_S);
  const skin = RW_SKIN, skinDk = RW_SKIN_DK;
  // nogi w rozkroku, bose stopy na deskach, rzemienie na kostkach
  for (const [s, fz] of [[1, 0.1], [-1, -0.1]] as [number, number][]) {
    leg(m, d, [s * 0.14, 0.86, 0], [s * 0.19, 0.5, fz * 0.8], [s * 0.23, 0.13, fz], s * 0.3, skin, skinDk, false);
    m.add(d, torus(0.092, 0.018, 4, 14), RW_LEATHER, s * 0.22, 0.21, fz * 0.95, Math.PI / 2);
  }
  const T: Torso = [[0.8, 0.265, 0.17], [0.94, 0.27, 0.178], [1.1, 0.305, 0.19], [1.25, 0.335, 0.19], [1.34, 0.322, 0.178], [1.385, 0.268, 0.148]];
  torso(m, d, T, skin, skinDk, 20, false);
  // kaunakes: 3 rzędy strzępków runa
  m.add(d, rbox(0.5, 0.18, 0.32, 0.08, 2), RW_KAUNAKES_DK, 0, 0.85, 0);
  m.add(d, loft([[0.48, 0.345, 0.27], [0.7, 0.32, 0.245], [0.96, 0.285, 0.19]], { n: 24, exp: 2.8 }), RW_KAUNAKES_DK);
  const onSkirt = (th: number, y: number): P3 => {
    const k2 = (y - 0.48) / 0.48;
    const a = 0.357 - 0.06 * k2, b = 0.282 - 0.078 * k2;
    const s = Math.sin(th), c = Math.cos(th);
    const k = Math.pow(Math.pow(Math.abs(s), 2.8) + Math.pow(Math.abs(c), 2.8), -1 / 2.8);
    return [s * k * a, y, c * k * b];
  };
  [[0.625, 13], [0.775, 12], [0.93, 11]].forEach(([y, n], t) => {
    for (let i = 0; i < n!; i++) {
      const th = ((i + (t % 2) * 0.5) / n!) * Math.PI * 2;
      const mesh = m.add(d, tuft(0.2, 0.088, 0.45), t % 2 ? RW_KAUNAKES_DK : RW_KAUNAKES, ...onSkirt(th, y!));
      mesh.rotation.set(-0.18, th, ((i * 7) % 5 - 2) * 0.04, 'YXZ');
    }
  });
  // pas w kolorze gracza z węzłem i końcami z tyłu
  m.add(d, loft([[0.915, 0.318, 0.225], [0.965, 0.32, 0.228], [1.02, 0.292, 0.205]], { n: 24, exp: 3 }), OWNER);
  m.add(d, rbox(0.11, 0.09, 0.055, 0.025), OWNER, 0.04, 0.965, -0.235);
  for (const s of [-1, 1]) m.add(d, sweep([[0.04 + s * 0.025, 0.94, -0.245], [0.04 + s * 0.07, 0.8, -0.305], [0.04 + s * 0.09, 0.66, -0.33]], { w: 0.033, t: 0.013, rad: 6, nrm: [0, 0, -1], taper: [0.8, 1, 1.1] }), OWNER);
  // skórzane pasy na krzyż (przód i tył)
  for (const side of [1, -1] as const) for (const s of [-1, 1]) {
    const pts: P3[] = [];
    for (let i = 0; i <= 5; i++) pts.push(onTorso(T, s * (0.2 - 0.38 * (i / 5)), 1.345 - 0.36 * (i / 5), side, 0.03));
    pts.unshift([s * 0.215, 1.4, side * 0.07]);
    m.add(d, sweep(pts, { w: 0.026, t: 0.012, seg: 10, rad: 4, c: [0, 1.15, 0] }), RW_LEATHER_DK);
  }
  for (const side of [1, -1] as const) m.add(d, ell(0.055, 0.055, 0.022, 9, 5), { metal: RW_BRONZE }, ...onTorso(T, 0.01, 1.172, side, 0.045));
  // głowa: ogolona, mocne brwi, przepaska gracza
  const h = m.group(d, 0, 1.715, 0.01);
  m.add(h, rbox(0.61, 0.55, 0.55, 0.18, 5), skin);
  face(m, h, { skin, skinDk, lip: 0x9c4f38, iris: 0x4a2a12, line: RW_EYE, brow: RW_BROW, eye: 1.12, browW: 0.022, smile: 0.006 }, 0.275);
  shavedDome(m, h, RW_STUBBLE, 16);
  m.add(h, loft([[0.12, 0.322, 0.292], [0.2, 0.317, 0.287]], { n: 28, exp: 4 }), OWNER);
  m.add(h, rbox(0.1, 0.078, 0.06, 0.025), OWNER, 0, 0.158, -0.315);
  for (const s of [-1, 1]) m.add(h, sweep([[s * 0.02, 0.152, -0.32], [s * 0.07, 0.05, -0.355], [s * 0.11, -0.12, -0.34]], { w: 0.031, t: 0.01, seg: 8, rad: 6, nrm: [0, 0, -1], taper: [0.7, 1, 1.1] }), OWNER);

  // ramiona: lewa trzyma lejce przed panelem, prawa wznosi oszczep
  const SL = v(0.39, 1.29, 0), SR = v(-0.39, 1.29, 0);
  const HL = v(0.27, 1.17, 0.36);
  const EL = elbowIK(SL, HL, [0.8, -0.6, -0.1], 0.3, 0.28);
  const left = arm(m, d, SL, EL, HL, skin);
  const fl = m.group(d, HL.x, HL.y - 0.004, HL.z + 0.07, 0, 0, Math.PI / 2);
  fist(m, fl, skin, skinDk, 1);
  m.add(left.fore, loft([[left.len * 0.3, 0.095, 0.095], [left.len * 0.78, 0.084, 0.084]], { n: 20, exp: 2.6 }), RW_LEATHER);
  // pięść wysunięta przed bark, łokieć w tył i w bok, przedramię niemal poziomo:
  // drzewce (w górę i w dół od chwytu) omija całe ramię, dotyka go tylko pięść
  const grip = v(-0.6, 1.2, 0.32);
  const axis = v(-0.05, 1, 0.24).normalize();
  const HR = grip.clone().add(v(0.02, -0.01, -0.1));
  const ER = elbowIK(SR, HR, [-0.6, -0.5, -0.7], 0.3, 0.28);
  const right = arm(m, d, SR, ER, HR, skin);
  const fr = m.group(d, grip.x, grip.y, grip.z);
  fr.quaternion.setFromUnitVectors(v(0, 1, 0), axis);
  fist(m, fr, skin, skinDk, 1);
  m.add(right.fore, torus(0.09, 0.015, 4, 14), RW_LEATHER, 0, right.len * 0.66, 0, Math.PI / 2);

  const world = (p: THREE.Vector3): THREE.Vector3 => p.clone().multiplyScalar(DRIVER_S).add(v(0, FLOOR_TOP, DRIVER_Z));
  const gw = world(grip);
  javelin(m, gw.clone().addScaledVector(axis, -0.62), gw.clone().addScaledVector(axis, 0.66));
  return { rein: world(v(HL.x, HL.y, HL.z + 0.07)) };
}

export function buildRydwanWolyBrazOpus5(ownerColor_: number): THREE.Group {
  const m = new G3Model(CACHE, ownerColor_);

  // ── koła i osie ──
  AXLE_Z.forEach((z, i) => {
    m.rod(m.body, v(-WHEEL_X, WHEEL_R, z), v(WHEEL_X, WHEEL_R, z), 0.038, 0.038, RW_WOOD_DK, 10);
    wheel(m, -WHEEL_X, z, i ? 0.5 : -0.3);
    wheel(m, WHEEL_X, z, i ? -0.55 : 0.25);
  });

  // ── rama i podłoga z desek ──
  for (const s of [-1, 1]) m.add(m.body, rbox(0.08, 0.09, 0.98, 0.028, 2), RW_WOOD_DK, s * 0.33, FLOOR_TOP - 0.08, -0.38);
  for (let i = 0; i < 6; i++) m.add(m.body, box(0.132, 0.06, 0.94), i % 2 ? RW_WOOD_LT : RW_WOOD, -0.345 + i * 0.138, FLOOR_TOP - 0.03, -0.38);
  for (const z of [-0.845, 0.085]) m.add(m.body, rbox(0.86, 0.085, 0.075, 0.026, 2), RW_WOOD, 0, FLOOR_TOP - 0.035, z);
  for (const s of [-1, 1]) for (const z of [-0.845, 0.085]) m.add(m.body, ell(0.022, 0.022, 0.022, 8, 5), { metal: RW_BRONZE }, s * 0.38, FLOOR_TOP - 0.035, z + (z > 0 ? 0.042 : -0.042));

  // ── wysoki przód z plecionki ──
  const front: THREE.Vector3[] = [];
  for (let i = 0; i < 7; i++) front.push(v(-0.39 + i * 0.13, FLOOR_TOP - 0.02, 0.08 + 0.025 * (1 - ((i - 3) / 3) ** 2)));
  wicker(m, front, v(0, 0, 1), front.map((_, i) => 0.95 + 0.13 * (1 - ((i - 3) / 3) ** 2)), 6);
  // ── niskie burty i tył otwarty ──
  for (const s of [-1, 1]) {
    const side: THREE.Vector3[] = [];
    for (let i = 0; i < 6; i++) side.push(v(s * 0.4, FLOOR_TOP - 0.02, -0.8 + i * 0.165));
    wicker(m, side, v(1, 0, 0), side.map((_, i) => 0.62 + (i > 3 ? (i - 3) * 0.12 : 0)), 3);
    // płachty w kolorze gracza na burtach
    m.add(m.body, rbox(0.028, 0.21, 0.4, 0.012, 2), OWNER, s * 0.445, 0.515, -0.4);
    for (const z of [-0.575, -0.225]) m.add(m.body, rbox(0.012, 0.215, 0.03, 0.005), OWNER_DK, s * 0.462, 0.515, z);
    m.add(m.body, ell(0.014, 0.045, 0.045, 10, 6), { metal: RW_BRONZE }, s * 0.462, 0.53, -0.4);
    for (let i = 0; i < 7; i++) m.add(m.body, rbox(0.016, 0.065, 0.026, 0.006), RW_KAUNAKES, s * 0.447, 0.385, -0.57 + i * 0.056);
  }
  // płachta gracza przewieszona przez przód
  m.add(m.body, rbox(0.42, 0.25, 0.03, 0.012, 3), OWNER, 0, 0.91, 0.15);
  m.add(m.body, rbox(0.43, 0.055, 0.075, 0.024, 3), OWNER, 0, 1.085, 0.115);
  m.add(m.body, rbox(0.425, 0.035, 0.014, 0.006), OWNER_DK, 0, 0.835, 0.168);
  m.add(m.body, plate([[0, -0.07], [0.062, 0], [0, 0.07], [-0.062, 0]], 0.014, 0.004), { metal: RW_BRONZE }, 0, 0.945, 0.17);
  for (let i = 0; i < 9; i++) m.add(m.body, rbox(0.022, 0.07, 0.016, 0.006), RW_KAUNAKES, -0.184 + i * 0.046, 0.755, 0.155);

  quiver(m);

  // ── proporzec na tylnym maszcie ──
  m.rod(m.body, v(0.37, FLOOR_TOP - 0.05, -0.83), v(0.39, 1.92, -0.87), 0.028, 0.02, RW_WOOD_LT, 8);
  m.add(m.body, ell(0.038, 0.05, 0.038, 10, 7), { metal: RW_BRONZE }, 0.391, 1.95, -0.871);
  m.add(m.body, plate([[0, 0], [0.5, -0.07], [0.36, -0.17], [0.5, -0.28], [0, -0.34]], 0.022, 0.004), OWNER, 0.39, 1.87, -0.872, 0, Math.PI / 2);
  m.add(m.body, plate([[0, -0.14], [0.3, -0.155], [0.3, -0.19], [0, -0.21]], 0.034, 0.003), OWNER_DK, 0.39, 1.87, -0.872, 0, Math.PI / 2);
  for (const y of [1.54, 1.86]) m.add(m.body, torus(0.029, 0.011, 4, 10), RW_LEATHER_DK, 0.388, y, -0.868, Math.PI / 2);

  // ── woźnica ──
  const { rein } = driver(m);

  // ── dyszel i jarzmo karkowe ──
  const poleA = v(0, FLOOR_TOP - 0.06, 0.08), poleB = v(0, YOKE_Y - 0.02, YOKE_Z + 0.04);
  m.rod(m.body, poleA, poleB, 0.05, 0.042, RW_WOOD, 10);
  m.aim(m.body, cyl(0.05, 0.054, 0.09, 10), { metal: RW_BRONZE }, poleB, poleB.clone().sub(poleA));
  m.add(m.body, sweep([[-0.66, YOKE_Y - 0.03, YOKE_Z], [-OX_X, YOKE_Y + 0.02, YOKE_Z], [0, YOKE_Y - 0.01, YOKE_Z], [OX_X, YOKE_Y + 0.02, YOKE_Z], [0.66, YOKE_Y - 0.03, YOKE_Z]], { w: 0.052, seg: 16, rad: 7, taper: [0.75, 1.1, 0.95, 1.1, 0.75] }), RW_WOOD_DK);
  for (const s of [-1, 1]) m.add(m.body, ell(0.04, 0.046, 0.046, 8, 6), { metal: RW_BRONZE }, s * 0.665, YOKE_Y - 0.032, YOKE_Z);
  for (let i = -1; i <= 1; i++) m.add(m.body, torus(0.058, 0.016, 4, 12), RW_LEATHER, i * 0.03, YOKE_Y - 0.01, YOKE_Z, 0, Math.PI / 2);

  // ── woły ──
  ox(m, OX_X, OX_LEFT, 1);
  ox(m, -OX_X, OX_RIGHT, -1);

  // ── lejce: pięść woźnicy → kółko na jarzmie → kantary obu wołów ──
  // od kółka po wewnętrznej stronie łbów: przed rogami i uszami, obok oka,
  // do bocznego paska kantara tuż nad pyskiem (nic nie przenika)
  const ring: P3 = [0, YOKE_Y + 0.085, YOKE_Z];
  m.add(m.body, torus(0.038, 0.012, 5, 14), { metal: RW_BRONZE }, ring[0], ring[1] - 0.01, ring[2], 0, Math.PI / 2);
  const rp: P3 = [+rein.x.toFixed(3), +rein.y.toFixed(3), +rein.z.toFixed(3)];
  m.add(m.body, sweep([rp, [0.14, 1.16, 0.42], ring], { w: 0.014, seg: 8, rad: 4 }), RW_LEATHER_DK);
  for (const s of [-1, 1]) {
    m.add(m.body, sweep([ring, [s * 0.062, 1.04, 1.245], [s * 0.163, 0.778, 1.429], [s * 0.221, 0.639, 1.476]], { w: 0.012, seg: 8, rad: 4 }), RW_LEATHER_DK);
  }
  return m.finish('rydwan');
}

/** Zwolnienie singletonów modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeBrazRydwanWolyOpus5Geometries(): void {
  CACHE.dispose();
}

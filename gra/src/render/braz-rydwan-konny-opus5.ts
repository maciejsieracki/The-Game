/**
 * braz-rydwan-konny-opus5.ts — RYDWAN KONNY (War Chariot), LEKKI DWUKOŁOWY
 * RYDWAN BOJOWY EPOKI BRĄZU (units.json: „Rydwan konny"/„War Chariot",
 * Epoka=Brąz, Kultura=null → dostępny dla WSZYSTKICH cywilizacji,
 * Tech=Jeździectwo, Rola (linia)=Flanka, Ruch=4, Atak dystansowy=0).
 * ---------------------------------------------------------------------------
 * R-WEB-GRAFIKA-BRAZ-20261230-G3: przebudowa w stylu avatara Roblox, tym
 * samym co jednostki epoki Kamienia (bryły z `kamien-ksztalty-g3.ts`, koń,
 * koło i załogant z `braz-rydwan-czesci.ts`). Kolor w wierzchołkach, 4 meshe
 * scalone już w builderze. Opis jednostki:
 * dyspozycje/autobot/runs/R-WEB-GRAFIKA-BRAZ-20261230-G3/opisy-jednostek.md.
 *
 * Drop-in zgodne z rodziną builderów:
 *   buildRydwanKonnyBrazOpus5(ownerColor) : THREE.Group
 *   disposeBrazRydwanKonnyOpus5Geometries()
 *
 * Konwencje serii: token PRZODEM do +Z, spód kół i kopyt na y = 0, korzeń
 * w skali 1, userData['mats'] + ['perTokenGeos'] (geometrie = cache modułu).
 * Kolor gracza: płachta na burcie, czapraki koni, tunika wojownika, pas
 * i opaska woźnicy, tarcza, proporzec.
 *
 * ===========================================================================
 * ZGODNOŚĆ HISTORYCZNA — decyzje i uzasadnienia
 * ===========================================================================
 * WZORZEC: lekki, dwukołowy rydwan bojowy Bliskiego Wschodu i Egiptu okresu
 * ok. 1700–1200 p.n.e. — typ powstały po upowszechnieniu koła szprychowego
 * i udomowieniu konia zaprzęgowego, rozpowszechniony od Mitanni i Hetytów
 * po Egipt Nowego Państwa i Grecję mykeńską. To jednostka UNIWERSALNA
 * (Kultura=null), więc model CELOWO trzyma wspólny mianownik całego basenu
 * wschodniośródziemnomorskiego, a wszystkie detale rozpoznawalne jako
 * „egipskie", „hetyckie", „mykeńskie" czy „chińskie" zostają zarezerwowane
 * dla dedykowanych rydwanów kulturowych (Egipski / Mykeński / Shang /
 * Kapadokijski / Celtycki).
 *
 * K1. KOŁA — DWA, SZPRYCHOWE, CZTEROSZPRYCHOWE. To definiująca różnica wobec
 *     wcześniejszego „Rydwanu (woły)" z tej samej epoki, który ma CZTERY koła
 *     PEŁNE (Sztandar z Ur). Koło szprychowe (ok. 2000 p.n.e., stepy
 *     Sintaszta–Pietrowka, w Bliskim Wschodzie od ok. 1700 p.n.e.) zostało
 *     wynalezione WŁAŚNIE po to, żeby zbudować lekki pojazd konny — użycie go
 *     tutaj i tylko tutaj pokazuje graczowi postęp techniczny w obrębie epoki.
 *     Liczba szprych: CZTERY — wariant poświadczony wprost zachowanymi
 *     rydwanami z grobowca Tutanchamona i licznymi reliefami XVIII dynastii
 *     oraz ikonografią anatolijską; sześcioszprychowe koła to głównie
 *     późniejszy, ramessydzki standard, a przy skali żetonu (promień koła
 *     0.42 j.a. ≈ 0.126·HEX_R) sześć szprych zlewa się w plamę — cztery czytają się
 *     jednoznacznie jako „szprychy, nie tarcza". Obręcz z giętego drewna
 *     (felga) + osobna opona z surowej skóry naciąganej na mokro — tak
 *     wykańczano felgi przed obręczami żelaznymi (epoka Żelaza, poza zakresem).
 * K2. OŚ PRZESUNIĘTA NA SAM TYŁ PLATFORMY. Najbardziej charakterystyczna cecha
 *     konstrukcyjna lekkiego rydwanu Późnego Brązu: oś nie pod środkiem
 *     skrzyni (jak w ciężkim wozie na wołach), lecz przy tylnej krawędzi
 *     podłogi. Przenosi to ciężar załogi na zaprzęg, skraca ramię bezwładności
 *     i pozwala zawracać niemal w miejscu — powód, dla którego ta jednostka
 *     ma Ruch=4 wobec Ruchu=3 rydwanu na wołach. Modelowane dosłownie:
 *     AXLE_Z leży w tylnej części podłogi (0.22 od tyłu, 0.61 od przodu).
 * K3. SKRZYNIA LEKKA: RAMA Z GIĘTEGO DREWNA OBCIĄGNIĘTA SKÓRĄ/PLECIONKĄ,
 *     OTWARTA Z TYŁU. Żadnej litej deski, żadnej burty do piersi — burta
 *     do PASA (D-kształtny obrys: pełny panel z przodu, dwa krótkie boki,
 *     tył całkiem otwarty, żeby załoga mogła wskoczyć i wyskoczyć w biegu).
 *     Podłoga plecionkowa/rzemienna, tu uproszczona do panelu z dwiema
 *     poprzeczkami. Górna krawędź burty ma osobny gięty poręcz (handrail) —
 *     realny element, którego woźnica trzymał się przy zawracaniu.
 * K4. ZAPRZĘG — DWA KONIE, JARZMO GRZBIETOWE Z SIODEŁKAMI JARZMOWYMI.
 *     Konie zaprzęgano jarzmem opartym na KŁĘBIE, a nie chomątem (chomąto to
 *     średniowiecze) i nie pasem piersiowym dławiącym tchawicę. Poprzeczka
 *     jarzma leży w poprzek karków, a na niej dwa „siodełka jarzmowe" —
 *     drewniane widełki obejmujące kłąb, unieruchomione popręgiem pod brzuchem
 *     i paskiem napierśnym. To rozwiązanie egipsko-anatolijskie, ale wspólne
 *     dla całego Bliskiego Wschodu, więc kulturowo neutralne. DWA konie (nie
 *     cztery) — para w jarzmie to standard Późnego Brązu; czterokonne zaprzęgi
 *     to dopiero epoka Żelaza / rydwany paradne.
 * K5. DYSZEL DŁUGI, POPROWADZONY POD PODŁOGĄ DO OSI. Dyszel nie zaczyna się
 *     na przedniej ścianie skrzyni — biegnie od osi POD podłogą i dopiero
 *     przed skrzynią wznosi się łukiem do jarzma. Dzięki temu naprężenie
 *     zaprzęgu idzie prosto w oś, a nie rozrywa nadwozie. Modelowane dwoma
 *     segmentami (poziomy pod podłogą + wznoszący się do jarzma).
 * K6. ZAŁOGA DWUOSOBOWA: WOŹNICA + WOJOWNIK Z WŁÓCZNIĄ. Kanoniczna obsada
 *     lekkiego rydwanu Późnego Brązu to dwie osoby (trzyosobowa — z osobnym
 *     tarczownikiem — jest specyficznie hetycka i chińska, więc zostaje
 *     rydwanom kulturowym). Wojownik dostaje WŁÓCZNIĘ i małą okrągłą tarczę,
 *     NIE ŁUK: dane jednostki mówią „Atak dystansowy = 0, Ilość pocisków = —",
 *     a rydwan-łucznik istnieje w grze jako osobna jednostka („Rydwan
 *     egipski", Atak dystansowy 6, Pociski 14). Model musi zgadzać się
 *     z mechaniką — inaczej gracz widzi łucznika, który nie strzela.
 * K7. STRÓJ NEUTRALNY KULTUROWO: lniana przepaska woźnicy, prosta tunika
 *     i skórzana czapka wojownika — najmniejszy wspólny mianownik ubioru
 *     wojownika Brązu od Egiptu po Lewant. ŚWIADOMIE BEZ: nemesu i pióropusza
 *     (Egipt), hełmu z kłów dzika i tarczy „ósemkowej" (Mykeny), spiczastej
 *     czapki i długiego płaszcza (Hetyci), laki i halabardy ge (Shang).
 * K8. BRĄZ OSZCZĘDNIE — zgodnie z nazwą epoki, nie z fantazją: grot włóczni,
 *     pierścienie piast, zawleczki osi (lynchpin), okucie czoła dyszla przy
 *     jarzmie, wędzidła. Reszta to drewno, skóra, plecionka i len.
 * K9. CZEGO ŚWIADOMIE NIE MA: kół pełnych (to poprzednia jednostka), kos przy
 *     piastach (perska legenda epoki Żelaza), chomąta i strzemion (oba
 *     poepokowe), siodła (rydwan to pojazd, jeździec nie siedzi na koniu),
 *     żelaza w jakiejkolwiek postaci, łuku i kołczanu na strzały (patrz K6; przy
 *     burcie jest tylko futerał na zapasowe włócznie), godeł
 *     rangowych — kolor gracza jest slotem wymaganym przez grę,
 *     a nie „insygniami dowódcy".
 * ===========================================================================
 */


import * as THREE from 'three';
import {
  G3Model, ShapeCache, OWNER, OWNER_DK, box, cyl, ell, loft, onTorso, plate, rbox, sweep, torus,
  type P3,
} from './kamien-ksztalty-g3';
import {
  BRONZE, BRONZE_DK, LEATHER, LEATHER_DK, LINEN, LINEN_DK, CREW_TORSO, baldric, belt, crewman, dOutline, dRail,
  dWall, hair, horse, rein, spear, spokedWheel, v3, type HorseCoat,
} from './braz-rydwan-czesci';

const CACHE = new ShapeCache();

// ── paleta ─────────────────────────────────────────────────────────────────
const RK_WOOD     = 0xa9763f;
const RK_WOOD_LT  = 0xc89556;
const RK_WOOD_DK  = 0x6b4522;
const RK_HIDE     = 0xd9bd8a;
const RK_SKIN     = 0xcf9460;
const RK_SKIN_DK  = 0xa06a3e;
const RK_HAIR     = 0x3a2210;
const RK_CAP      = 0x8a5630;

const COAT_BAY: HorseCoat = { body: 0xa9642f, belly: 0xc4844a, mane: 0x24150c, muzzle: 0x5a3720, sock: 0x3a2414 };
const COAT_DUN: HorseCoat = { body: 0xd9a862, belly: 0xecca90, mane: 0x7a4a1e, muzzle: 0xf0dcb8, sock: 0xf3e8d0 };

// ── wymiary (j.a.; 1 j.a. = 0,30·HEX_R) ────────────────────────────────────
const WHEEL_R = 0.42;
const WHEEL_X = 0.68;
const AXLE_Z = -0.5;
const FLOOR_TOP = 0.52;
const RAIL_Y = 0.97;
const HW = 0.49;
const HORSE_X = 0.3;
const HORSE_Z = 0.88;
const CREW_S = 0.72;

/** Skrzynia: podłoga z desek, gięta burta ze skóry, poręcz; tył otwarty (K3). */
function chassis(m: G3Model): void {
  const floor = dOutline(HW + 0.015, -0.72, 0.11).map(([x, z]) => [x, -z] as const);
  m.add(m.body, plate(floor, 0.075, 0.008), RK_WOOD_DK, 0, FLOOR_TOP - 0.048, 0, -Math.PI / 2);
  for (let i = 0; i < 6; i++) m.add(m.body, box(0.145, 0.02, 0.7), i % 2 ? RK_WOOD_LT : RK_WOOD, -0.375 + i * 0.15, FLOOR_TOP - 0.008, -0.35);
  m.add(m.body, rbox(1.0, 0.09, 0.075, 0.028, 2), RK_WOOD, 0, FLOOR_TOP - 0.05, -0.72);

  dWall(m, RK_HIDE, HW, -0.5, 0.12, FLOOR_TOP - 0.01, RAIL_Y - 0.02, 0.055);
  // płachta w kolorze gracza z obszyciem i brązowym guzem
  dWall(m, OWNER, HW + 0.012, -0.36, 0.134, 0.6, 0.87, 0.02);
  for (const y of [0.6, 0.87]) dRail(m, OWNER_DK, HW + 0.012, -0.36, 0.134, y, 0.017);
  m.add(m.body, ell(0.08, 0.08, 0.035, 14, 8), { metal: BRONZE }, 0, 0.735, 0.14);
  m.add(m.body, torus(0.095, 0.017, 4, 18), { metal: BRONZE_DK }, 0, 0.735, 0.138);
  // poręcz gięta i dolna listwa
  dRail(m, RK_WOOD, HW - 0.012, -0.52, 0.105, RAIL_Y, 0.04);
  dRail(m, RK_WOOD_DK, HW + 0.002, -0.5, 0.12, FLOOR_TOP, 0.03);
  for (const s of [-1, 1]) {
    m.rod(m.body, v3(s * (HW - 0.02), FLOOR_TOP - 0.03, -0.5), v3(s * (HW - 0.012), RAIL_Y + 0.05, -0.52), 0.038, 0.034, RK_WOOD, 8);
    m.add(m.body, ell(0.045, 0.045, 0.045, 10, 7), { metal: BRONZE }, s * (HW - 0.012), RAIL_Y + 0.07, -0.52);
  }
}

/** Kołczan z dwiema zapasowymi włóczniami (lewa burta) i proporzec na maszcie. */
function fittings(m: G3Model): void {
  const qb = v3(0.56, 0.62, -0.08), qt = v3(0.6, 1.02, 0.04);
  const dir = qt.clone().sub(qb).normalize();
  m.rod(m.body, qb, qt, 0.06, 0.078, LEATHER, 12);
  for (const k of [0.06, 0.95]) m.aim(m.body, cyl(0.083, 0.083, 0.045, 12, true), LEATHER_DK, qb.clone().lerp(qt, k), dir);
  for (const [dx, l] of [[-0.03, 0.42], [0.035, 0.33]] as [number, number][]) {
    const base = qt.clone().add(v3(dx, 0, 0));
    spear(m, base.clone().addScaledVector(dir, -0.18), base.clone().addScaledVector(dir, l), RK_WOOD_LT, 0.65);
  }
  // proporzec (slot koloru gracza)
  m.rod(m.body, v3(0.43, FLOOR_TOP - 0.05, -0.68), v3(0.47, 2.05, -0.76), 0.028, 0.02, RK_WOOD, 8);
  m.add(m.body, ell(0.04, 0.052, 0.04, 10, 7), { metal: BRONZE }, 0.471, 2.08, -0.761);
  m.add(m.body, plate([[0, 0], [0.48, -0.08], [0.33, -0.17], [0.48, -0.27], [0, -0.33]], 0.024, 0.005), OWNER, 0.469, 2.0, -0.77, 0, Math.PI / 2);
}

/** Woźnica: nagi tors, szelki, lniana przepaska, pas i opaska gracza, lejce. */
function driver(m: G3Model, bits: readonly [THREE.Vector3, THREE.Vector3], ring: THREE.Vector3): void {
  const c = crewman(m, { x: 0.27, floor: FLOOR_TOP, z: -0.19, scale: CREW_S, skin: RK_SKIN, skinDk: RK_SKIN_DK, iris: 0x4a2a12, brow: RK_HAIR });
  m.add(c.g, loft([[0.5, 0.345, 0.27], [0.72, 0.318, 0.24], [0.97, 0.284, 0.196]], { n: 24, exp: 2.8, fold: 12, amp: 0.035 }), LINEN);
  m.add(c.g, loft([[0.5, 0.352, 0.278], [0.56, 0.346, 0.27]], { n: 24, exp: 2.8, fold: 12, amp: 0.035 }), LINEN_DK);
  belt(m, c.g, OWNER);
  m.add(c.g, rbox(0.11, 0.24, 0.04, 0.018, 2), OWNER, 0.05, 0.82, 0.26, -0.14);
  for (const s of [1, -1] as const) baldric(m, c.g, LEATHER_DK, s, 0.028);
  m.add(c.g, ell(0.055, 0.055, 0.022, 10, 6), { metal: BRONZE }, ...onTorso(CREW_TORSO, 0.005, 1.165, 1, 0.045));
  hair(m, c.head, RK_HAIR);
  m.add(c.head, loft([[0.118, 0.324, 0.295], [0.205, 0.318, 0.29]], { n: 28, exp: 4 }), OWNER);
  m.add(c.head, rbox(0.1, 0.08, 0.06, 0.025), OWNER, 0, 0.158, -0.33);
  for (const s of [-1, 1]) m.add(c.head, sweep([[s * 0.02, 0.152, -0.335], [s * 0.07, 0.04, -0.37], [s * 0.11, -0.13, -0.36]], { w: 0.033, t: 0.011, seg: 8, rad: 6, nrm: [0, 0, -1], taper: [0.7, 1, 1.1] }), OWNER);
  // obie pięści wysunięte przed burtę, lejce przez kółko jarzma do wędzideł
  ([1, -1] as const).forEach((s) => {
    const grip = v3(s * 0.19, 1.07, 0.43);
    const fore = c.hand(s, grip, v3(0, 1, 0.1), [s * 0.8, -0.6, -0.2]);
    m.add(fore, torus(0.092, 0.018, 4, 14), LEATHER, 0, 0.19, 0, Math.PI / 2);
    const from = c.world(grip.clone().add(v3(0, 0.02, 0.07)));
    const via = ring.clone().add(v3(s * 0.07, 0.07, 0));
    rein(m, from, via, 0.02);
    rein(m, via, bits[s > 0 ? 0 : 1], 0.02);
  });
}

/** Wojownik: tunika gracza, skórzana czapka, broda, włócznia i okrągła tarcza. */
function warrior(m: G3Model): void {
  const c = crewman(m, { x: -0.27, floor: FLOOR_TOP, z: -0.38, scale: CREW_S, skin: RK_SKIN, skinDk: RK_SKIN_DK, iris: 0x2e2012, brow: RK_HAIR, dressed: true });
  const tunic: [number, number, number][] = [[0.55, 0.342, 0.262], [0.8, 0.292, 0.2], [0.95, 0.288, 0.2], [1.1, 0.325, 0.212], [1.25, 0.355, 0.212], [1.34, 0.342, 0.198], [1.4, 0.22, 0.14], [1.41, 0.02, 0.02]];
  m.add(c.g, loft(tunic, { n: 24, exp: 3, solid: true }), OWNER);
  m.add(c.g, loft([[0.55, 0.35, 0.27], [0.615, 0.336, 0.257]], { n: 24, exp: 3, solid: true }), OWNER_DK);
  belt(m, c.g, LEATHER_DK);
  m.add(c.g, rbox(0.1, 0.075, 0.025, 0.012, 2), { metal: BRONZE }, 0, 0.965, 0.232);
  // skórzana czapka z brązowym otokiem
  m.add(c.head, loft([[0.14, 0.33, 0.3], [0.23, 0.326, 0.296], [0.3, 0.285, 0.258], [0.355, 0.2, 0.18], [0.385, 0.001, 0.001]], { n: 24, exp: 3, solid: true }), RK_CAP);
  m.add(c.head, loft([[0.135, 0.345, 0.315], [0.185, 0.343, 0.313]], { n: 28, exp: 4 }), { metal: BRONZE });
  m.add(c.head, ell(0.05, 0.065, 0.05, 10, 7), { metal: BRONZE }, 0, 0.395, 0);
  m.add(c.head, rbox(0.58, 0.36, 0.13, 0.055, 3), RK_HAIR, 0, -0.03, -0.262);
  // krótka broda i wąs
  m.add(c.head, rbox(0.4, 0.13, 0.1, 0.048, 3), RK_HAIR, 0, -0.245, 0.245);
  for (const s of [-1, 1]) {
    m.add(c.head, rbox(0.09, 0.22, 0.13, 0.04, 2), RK_HAIR, s * 0.27, -0.16, 0.19);
    m.add(c.head, sweep([[s * 0.012, -0.118, 0.308], [s * 0.075, -0.132, 0.3], [s * 0.12, -0.19, 0.278]], { w: 0.022, t: 0.016, seg: 6, rad: 5, nrm: [0, 0, 1], taper: [0.9, 1, 0.45] }), RK_HAIR);
  }

  // prawa (zewnętrzna) ręka: włócznia prawie pionowo
  const grip = v3(-0.57, 1.17, 0.24);
  const axis = v3(-0.07, 1, 0.1).normalize();
  const foreR = c.hand(-1, grip, axis, [-0.7, -0.6, -0.4]);
  m.add(foreR, torus(0.092, 0.018, 4, 14), { metal: BRONZE }, 0, 0.19, 0, Math.PI / 2);
  const gw = c.world(grip);
  spear(m, gw.clone().addScaledVector(axis, -0.55), gw.clone().addScaledVector(axis, 0.82), RK_WOOD_DK);

  // lewa ręka: okrągła tarcza przed piersią, nad burtą
  const hand = v3(-0.03, 1.04, 0.36);
  c.hand(1, hand, v3(1, 0.15, 0), [0.8, -0.6, 0]);
  const at = c.world(hand.clone().add(v3(-0.03, 0.04, 0.11)));
  const g = m.group(m.body, at.x, at.y, at.z, -0.22);
  m.add(g, cyl(0.245, 0.245, 0.055, 20), LEATHER, 0, 0, 0, Math.PI / 2);
  m.add(g, torus(0.243, 0.028, 4, 22), { metal: BRONZE_DK }, 0, 0, 0.018);
  m.add(g, cyl(0.21, 0.21, 0.02, 20), OWNER, 0, 0, 0.033, Math.PI / 2);
  m.add(g, torus(0.125, 0.016, 3, 16), OWNER_DK, 0, 0, 0.045);
  m.add(g, ell(0.07, 0.07, 0.045, 10, 6), { metal: BRONZE }, 0, 0, 0.048);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    m.add(g, ell(0.022, 0.022, 0.016, 6, 4), { metal: BRONZE }, Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0.048);
  }
}

export function buildRydwanKonnyBrazOpus5(ownerColor_: number): THREE.Group {
  const m = new G3Model(CACHE, ownerColor_);

  // ── dwa koła szprychowe, oś pod tylną częścią podłogi (K1, K2) ──
  m.rod(m.body, v3(-WHEEL_X, WHEEL_R, AXLE_Z), v3(WHEEL_X, WHEEL_R, AXLE_Z), 0.04, 0.04, RK_WOOD_DK, 10);
  for (const s of [-1, 1]) spokedWheel(m, s * WHEEL_X, AXLE_Z, s * 0.2, { r: WHEEL_R, spokes: 4, wood: RK_WOOD, woodDk: RK_WOOD_DK });

  chassis(m);
  fittings(m);

  // ── dyszel: pod podłogą od osi, potem w górę do jarzma (K5) ──
  const yokeY = 1.11, yokeZ = HORSE_Z + 0.2;
  const under = v3(0, FLOOR_TOP - 0.11, 0.14), end = v3(0, yokeY - 0.03, yokeZ + 0.02);
  m.rod(m.body, v3(0, WHEEL_R, AXLE_Z), under, 0.042, 0.042, RK_WOOD_DK, 10);
  m.add(m.body, sweep([[0, FLOOR_TOP - 0.11, 0.14], [0, 0.6, 0.55], [0, 0.95, 0.9], [0, yokeY - 0.03, yokeZ + 0.02]], { w: 0.043, seg: 14, rad: 8 }), RK_WOOD_DK);
  m.aim(m.body, cyl(0.052, 0.056, 0.1, 12), { metal: BRONZE }, end, v3(0, 0.3, 1));
  // jarzmo na kłębach
  const yoke: P3[] = [[-0.47, yokeY - 0.02, yokeZ], [-HORSE_X, yokeY + 0.03, yokeZ], [0, yokeY - 0.01, yokeZ], [HORSE_X, yokeY + 0.03, yokeZ], [0.47, yokeY - 0.02, yokeZ]];
  m.add(m.body, sweep(yoke, { w: 0.042, seg: 16, rad: 7, taper: [0.75, 1.1, 0.95, 1.1, 0.75] }), RK_WOOD);
  for (const s of [-1, 1]) m.add(m.body, ell(0.036, 0.042, 0.042, 8, 6), { metal: BRONZE }, s * 0.475, yokeY - 0.022, yokeZ);
  const ring = v3(0, yokeY + 0.02, yokeZ);
  m.add(m.body, torus(0.045, 0.013, 5, 14), { metal: BRONZE }, ring.x, ring.y + 0.05, ring.z);

  // ── para koni (K4) ──
  const left = horse(m, { x: HORSE_X, z: HORSE_Z, coat: COAT_BAY, lift: 1, tail: 1 });
  const right = horse(m, { x: -HORSE_X, z: HORSE_Z, coat: COAT_DUN, lift: 0, tail: -1 });

  // ── załoga (K6) ──
  driver(m, [left.bitR, right.bitL], ring);
  warrior(m);
  return m.finish('rydwan-konny');
}

/** Zwolnienie singletonów modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeBrazRydwanKonnyOpus5Geometries(): void {
  CACHE.dispose();
}

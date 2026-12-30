/**
 * braz-rydwan-kapadokijski-opus5.ts — RYDWAN KAPADOCKI / KAPADOKIJSKI
 * (Cappadocian Chariot), jednostka UNIKALNA HETYTÓW epoki BRĄZU
 * (units.json: „Rydwan Kapadokijski" / „Cappadocian Chariot", Epoka=„Brąz;Żelazo",
 * Kultura=Hetyci, Nacja=Hetyci, Tech=Jeździectwo, Klasa=Specjalna,
 * Typ=Mount, „W zamian za"/„Zastąp specjalnie" — jednostka narodowa).
 * ---------------------------------------------------------------------------
 * R-WEB-GRAFIKA-BRAZ-20261230-G3: przebudowa w stylu avatara Roblox, tym
 * samym co jednostki epoki Kamienia (bryły z `kamien-ksztalty-g3.ts`, koń,
 * koło i załogant z `braz-rydwan-czesci.ts`). Kolor w wierzchołkach, 4 meshe
 * scalone już w builderze. Opis jednostki:
 * dyspozycje/autobot/runs/R-WEB-GRAFIKA-BRAZ-20261230-G3/opisy-jednostek.md.
 *
 * Drop-in zgodne z rodziną builderów `braz-*-opus5.ts`:
 *   buildRydwanKapadokijskiOpus5(ownerColor) : THREE.Group
 *   disposeBrazRydwanKapadokijskiOpus5Geometries() : void
 *
 * Konwencje serii: token PRZODEM do +Z, spód kół i kopyt na y = 0, korzeń
 * w skali 1, userData['mats'] + ['perTokenGeos'] (geometrie = cache modułu).
 *
 * KOLOR GRACZA: (1) POLE TARCZY ósemkowej tarczownika — ten sam nośnik co
 * w `buildPiechotaHetycka` (p8a), więc oddziały hetyckie czytają się jako
 * jedna linia; (2) skośna szarfa na torsie KAŻDEGO z trzech członków załogi;
 * (3) malowany pas na przednim panelu skrzyni; (4) pióropusze i czapraki koni.
 *
 * ===========================================================================
 * ZGODNOŚĆ HISTORYCZNA — DECYZJE I UZASADNIENIA
 * ===========================================================================
 * RAMA: państwo Hetytów (Ḫatti), stolica Ḫattuša w KAPADOCJI (środkowa
 * Anatolia) — stąd nazwa jednostki. Horyzont: późna epoka Brązu, XIV–XIII w.
 * p.n.e., kulminacja pod Kadesz (ok. 1274 p.n.e.), gdzie rydwan hetycki jest
 * NAJLEPIEJ UDOKUMENTOWANY — paradoksalnie przez reliefy EGIPSKIE (Abu Simbel,
 * Ramesseum, Luksor), bo to Egipcjanie utrwalili wygląd wroga.
 *
 * K1. ★ ZAŁOGA TRZYOSOBOWA — GŁÓWNY, DEFINIUJĄCY WYRÓŻNIK JEDNOSTKI.
 *     Reliefy Kadesz konsekwentnie pokazują rydwany hetyckie z TRZEMA ludźmi
 *     na platformie, podczas gdy egipskie mają DWÓCH (woźnica + łucznik),
 *     a mykeńskie/egejskie również dwóch. Skład hetyckiej trójki:
 *       (a) WOŹNICA (środek) — obie ręce na lejcach, bez broni w rękach,
 *       (b) WOJOWNIK (lewa strona, −X) — WŁÓCZNIA do pchnięcia, nie łuk,
 *       (c) TARCZOWNIK (prawa strona, +X) — duża tarcza ósemkowa trzymana
 *           WYSUNIĘTA DO PRZODU, osłaniająca pozostałą dwójkę.
 *     To nie jest kosmetyka, tylko inna DOKTRYNA: egipski rydwan to lekka
 *     ruchoma platforma strzelecka (ostrzał z dystansu, ucieczka przed
 *     kontaktem), hetycki — cięższy pojazd szturmowy, który dowozi
 *     włócznika do zwarcia; trzeci człowiek z tarczą jest potrzebny dokładnie
 *     dlatego, że pojazd wchodzi w kontakt. Dlatego w modelu włócznik trzyma
 *     WŁÓCZNIĘ, a nie łuk (łuk = rozpoznawalny atrybut rydwanu egipskiego,
 *     patrz buildEgyptianChariot w units.ts) — i dlatego tarcza jest wysunięta
 *     PRZED załogę, a nie zawieszona na burcie jak ozdoba.
 *     Zgodne z danymi jednostki w units.json: Atak wręcz 7 / Uderzenie 7,
 *     Atak dystansowy = 0 (rydwan hetycki NIE strzela), Ludność 2 (jedyny
 *     rydwan Brązu o koszcie 2 ludności — trzyosobowa załoga wprost).
 * K2. ★ OŚ POŚRODKU PLATFORMY (nie pod tylną krawędzią). Drugi rzeczywiście
 *     udokumentowany wyróżnik konstrukcyjny: egipski rydwan ma oś cofniętą
 *     pod sam TYŁ skrzyni (maksymalna zwrotność, minimalny ciężar na karkach
 *     koni), rydwan hetycki na reliefach ma oś PRZESUNIĘTĄ KU ŚRODKOWI —
 *     bo musi unieść trzeciego człowieka i jego tarczę. W modelu:
 *     AXLE_Z == BOX_ZC (oś dokładnie w geometrycznym środku podłogi),
 *     co przy oglądzie z boku widać jako koło „pod środkiem", nie „pod rufą".
 * K3. ★ SZERSZA PLATFORMA. 1,54 × 0,84 j.a. — skrzynia WYRAŹNIE SZERSZA NIŻ
 *     GŁĘBOKA i półtora raza szersza od skrzyni „Rydwanu konnego" (0,98), bo
 *     ma pomieścić trzech ludzi ramię w ramię.
 * K4. KOŁA SZPRYCHOWE, SZEŚĆ SZPRYCH, obręcz z surowej skóry na drewnianym
 *     dzwonie. Szprycha to technologia ok. 2000 p.n.e., wynaleziona właśnie
 *     dla lekkiego rydwanu konnego — jest tu jak najbardziej na miejscu
 *     (świadomy kontrast z „Rydwanem (woły)", braz-rydwan-woly-opus5.ts,
 *     który ma koła PEŁNE, bo jest o tysiąc lat wcześniejszy). Sześć szprych,
 *     nie cztery: reliefy Kadesz pokazują koła wielo-szprychowe, a sześć jest
 *     standardem późnej epoki Brązu na Bliskim Wschodzie.
 * K5. ZAPRZĘG: DWA KONIE (nie woły, nie onagry) pod JARZMEM z SIODEŁKAMI
 *     JARZMOWYMI (yoke saddles) opartymi na kłębie, plus PAS PIERSIOWY
 *     i POPRĘG. To poświadczona uprząż rydwanowa epoki Brązu. Świadomie
 *     BRAK CHOMĄTA (średniowiecze) i BRAK STRZEMION (późna starożytność) —
 *     oba byłyby anachronizmem. Konie mają DUMNIE WYGIĘTĄ SZYJĘ i wysoko
 *     niesiony łeb — czytelny kontrast z opuszczonym pod jarzmem łbem wołu
 *     z rydwanu wołowego. Hetyci byli zresztą znani z hodowli i tresury koni
 *     rydwanowych — zachował się hetycki traktat treningowy Kikkuliego
 *     (tabliczki z Ḫattušy), najstarszy znany podręcznik przygotowania koni.
 * K6. STRÓJ I UZBROJENIE ZAŁOGI — spójne z `buildPiechotaHetycka`
 *     (jednostki-p8a-bliskiwschod.ts), żeby cała armia hetycka wyglądała jak
 *     jedna armia: kremowa lniana tunika anatolijska + SZEROKI ciemny pas,
 *     BRĄZOWY HEŁM STOŻKOWY z nausznikami i OPADAJĄCYM KU KARKOWI
 *     pióropuszem, długie włosy bez bród, TARCZA ÓSEMKOWA (dwa loby) o polu w kolorze gracza.
 *     Woźnica bez pióropusza (praktyczny — nie walczy, tylko powozi).
 * K7. BRĄZ OSZCZĘDNIE I TYLKO TAM, GDZIE MIAŁ SENS: grot i stopka włóczni,
 *     hełmy, okucia piast, listwa wieńcząca przedni panel, okucie dyszla przy
 *     jarzmie, wędzidła. Reszta to drewno, skóra, plecionka i len.
 *     ŻADNEGO ŻELAZA — mimo że Hetytom przypisuje się wczesną metalurgię
 *     żelaza, w XIV–XIII w. p.n.e. żelazo było u nich materiałem rzadkim
 *     i prestiżowym (dary dyplomatyczne, przedmioty ceremonialne), a nie
 *     tworzywem uzbrojenia masowego. Rydwan bojowy = brąz.
 * K8. CZEGO ŚWIADOMIE NIE MA: łuku i kołczanu (to atrybut rydwanu
 *     EGIPSKIEGO — patrz K1), kos przy piastach (perska legenda epoki
 *     Żelaza — anachronizm w dwie strony), chomąta, strzemion, żelaza,
 *     insygniów rangi (proporzec/szarfa to slot KOLORU GRACZA — wymóg gry,
 *     nie oznaczenie dowódcy), czwartego konia (reliefy Kadesz pokazują
 *     zaprzęg dwukonny).
 *
 * ===========================================================================
 */


import * as THREE from 'three';
import {
  G3Model, ShapeCache, OWNER, OWNER_DK, box, cyl, ell, loft, plate, rbox, sweep, torus, type P3,
} from './kamien-ksztalty-g3';
import {
  BRONZE, BRONZE_DK, LEATHER, LEATHER_DK, LINEN_DK, baldric, belt, crewman, dOutline, dRail, dWall, hair,
  horse, rein, spear, spokedWheel, v3, type Crew, type HorseCoat,
} from './braz-rydwan-czesci';

const CACHE = new ShapeCache();

// ── PALETA ─────────────────────────────────────────────────────────────────
const CK_WOOD     = 0x8a623a;
const CK_WOOD_LT  = 0xae8150;
const CK_WOOD_DK  = 0x533620;
const CK_WICKER   = 0xc29a5c;
const CK_WICKER_2 = 0x9c7840;
const CK_LINEN    = 0xece3c6;
const CK_SKIN     = 0xc98a55;
const CK_SKIN_DK  = 0x9a623a;
const CK_HAIR     = 0x241610;

const COAT_GREY: HorseCoat = { body: 0xd9d3c6, belly: 0xece8de, mane: 0x6d6660, muzzle: 0x8d8078, sock: 0xbdb5a8 };
const COAT_DARK: HorseCoat = { body: 0x6e4026, belly: 0x8a5634, mane: 0x190f0a, muzzle: 0x3a2618, sock: 0xe8ddc8 };

// ── WYMIARY WIODĄCE (j.a.; 1 j.a. = 0,30·HEX_R) ────────────────────────────
const WHEEL_R   = 0.39;
const WHEEL_X   = 0.93;
const BOX_ZC    = -0.2;
const AXLE_Z    = BOX_ZC;                 // ← K2: oś pośrodku, nie pod rufą
const BOX_BACK  = BOX_ZC - 0.42;
const BOX_FRONT = BOX_ZC + 0.42;
const HW        = 0.77;                   // ← szerokość na TRZECH ludzi (K3)
const FLOOR_TOP = 0.49;
const RAIL_Y    = 0.96;
const HORSE_X   = 0.32;
const HORSE_Z   = 0.98;
const CREW_S    = 0.7;

/** Szeroka platforma: deski, burta z plecionki, brązowa listwa, pas gracza. */
function chassis(m: G3Model): void {
  const floor = dOutline(HW + 0.015, BOX_BACK, BOX_FRONT).map(([x, z]) => [x, -z] as const);
  m.add(m.body, plate(floor, 0.075, 0.008), CK_WOOD_DK, 0, FLOOR_TOP - 0.048, 0, -Math.PI / 2);
  for (let i = 0; i < 9; i++) m.add(m.body, box(0.15, 0.02, 0.7), i % 2 ? CK_WOOD_LT : CK_WOOD, -0.624 + i * 0.156, FLOOR_TOP - 0.008, BOX_ZC - 0.02);
  m.add(m.body, rbox(1.56, 0.09, 0.075, 0.028, 2), CK_WOOD, 0, FLOOR_TOP - 0.05, BOX_BACK);

  dWall(m, CK_WICKER, HW, BOX_ZC - 0.2, BOX_FRONT + 0.01, FLOOR_TOP - 0.01, RAIL_Y - 0.02, 0.055);
  // sploty plecionki: listwy po obrysie
  for (const y of [0.57, 0.65, 0.85]) dRail(m, CK_WICKER_2, HW + 0.002, BOX_ZC - 0.2, BOX_FRONT + 0.012, y, 0.017);
  // ← KOLOR GRACZA: pas na burcie
  dWall(m, OWNER, HW + 0.012, BOX_ZC - 0.2, BOX_FRONT + 0.024, 0.69, 0.81, 0.02);
  // brązowe ćwieki na pasie
  for (const x of [-0.45, -0.22, 0, 0.22, 0.45]) m.add(m.body, ell(0.033, 0.033, 0.02, 8, 5), { metal: BRONZE }, x, 0.75, BOX_FRONT + 0.028);
  // listwa wieńcząca (K7) i dolna belka
  dRail(m, { metal: BRONZE }, HW - 0.012, BOX_ZC - 0.22, BOX_FRONT, RAIL_Y, 0.038);
  dRail(m, CK_WOOD_DK, HW + 0.002, BOX_ZC - 0.2, BOX_FRONT + 0.012, FLOOR_TOP, 0.03);
  for (const s of [-1, 1]) {
    m.rod(m.body, v3(s * (HW - 0.02), FLOOR_TOP - 0.03, BOX_ZC - 0.2), v3(s * (HW - 0.012), RAIL_Y + 0.05, BOX_ZC - 0.22), 0.04, 0.036, CK_WOOD, 8);
    m.add(m.body, ell(0.048, 0.048, 0.048, 10, 6), { metal: BRONZE }, s * (HW - 0.012), RAIL_Y + 0.075, BOX_ZC - 0.22);
  }
}

/** Hetyta: długa lniana tunika, szeroki pas, szarfa gracza, hełm stożkowy, długie włosy. */
function hittite(m: G3Model, x: number, z: number, plume: boolean, iris: number): Crew {
  const c = crewman(m, { x, floor: FLOOR_TOP, z, scale: CREW_S, skin: CK_SKIN, skinDk: CK_SKIN_DK, iris, brow: CK_HAIR, dressed: true });
  const tunic: [number, number, number][] = [[0.5, 0.345, 0.268], [0.78, 0.3, 0.212], [0.95, 0.288, 0.2], [1.1, 0.322, 0.21], [1.25, 0.352, 0.21], [1.34, 0.338, 0.196], [1.4, 0.2, 0.135], [1.41, 0.02, 0.02]];
  m.add(c.g, loft(tunic, { n: 20, exp: 3, solid: true }), CK_LINEN);
  m.add(c.g, loft([[0.5, 0.353, 0.276], [0.565, 0.34, 0.262]], { n: 20, exp: 3, solid: true }), LINEN_DK);
  belt(m, c.g, LEATHER_DK);
  m.add(c.g, rbox(0.12, 0.085, 0.03, 0.014, 2), { metal: BRONZE }, 0, 0.965, 0.236);
  baldric(m, c.g, OWNER, 1, 0.055);                                  // ← KOLOR GRACZA

  // włosy opadające na kark + brązowy hełm stożkowy z nausznikami (K6)
  hair(m, c.head, CK_HAIR, true, false);
  m.add(c.head, loft([[0.13, 0.338, 0.31], [0.24, 0.322, 0.294], [0.36, 0.236, 0.216], [0.49, 0.13, 0.12], [0.62, 0.03, 0.03], [0.64, 0.001, 0.001]], { n: 18, exp: 2.4, solid: true }), { metal: BRONZE });
  m.add(c.head, loft([[0.122, 0.355, 0.328], [0.18, 0.352, 0.325], [0.184, 0.31, 0.285]], { n: 22, exp: 3.2, solid: true }), { metal: BRONZE_DK });
  m.add(c.head, ell(0.048, 0.055, 0.048, 8, 6), { metal: BRONZE }, 0, 0.645, 0);
  for (const s of [-1, 1]) m.add(c.head, rbox(0.06, 0.25, 0.19, 0.028, 2), { metal: BRONZE_DK }, s * 0.335, -0.015, 0.03, 0.08);
  if (plume) {                                                       // pióropusz opada ku karkowi
    m.add(c.head, sweep([[0, 0.65, 0], [0, 0.72, -0.14], [0, 0.56, -0.33], [0, 0.26, -0.41], [0, -0.02, -0.4]],
      { w: 0.075, t: 0.055, seg: 9, rad: 6, nrm: [0, 0, -1], taper: [0.45, 1, 1.15, 0.9, 0.3] }), OWNER);
  }
  return c;
}

/** (a) WOŹNICA — środek, bez pióropusza, obie pięści na lejcach. */
function driver(m: G3Model, bits: readonly [THREE.Vector3, THREE.Vector3], ring: THREE.Vector3): void {
  const c = hittite(m, 0, BOX_ZC + 0.14, false, 0x4a2a12);
  ([1, -1] as const).forEach((s) => {
    const grip = v3(s * 0.17, 1.06, 0.42);
    const fore = c.hand(s, grip, v3(0, 1, 0.1), [s * 0.8, -0.6, -0.2]);
    m.add(fore, torus(0.092, 0.018, 3, 12), LEATHER, 0, 0.19, 0, Math.PI / 2);
    const from = c.world(grip.clone().add(v3(0, 0.02, 0.07)));
    const via = ring.clone().add(v3(s * 0.08, 0.07, 0));
    rein(m, from, via, 0.02);
    rein(m, via, bits[s > 0 ? 0 : 1], 0.02);
  });
}

/** (b) WŁÓCZNIK (−X): włócznia prawie pionowo z odchyłem na zewnątrz (K1). */
function spearman(m: G3Model): void {
  const c = hittite(m, -0.5, BOX_ZC - 0.04, true, 0x2e2012);
  const grip = v3(-0.55, 1.2, 0.24);
  const axis = v3(-0.17, 1, -0.05).normalize();
  c.hand(-1, grip, axis, [-0.6, -0.7, -0.4]);
  const gw = c.world(grip);
  spear(m, gw.clone().addScaledVector(axis, -0.62), gw.clone().addScaledVector(axis, 1.12), CK_WOOD, 1.1);
  // druga ręka trzyma uchwyt wystający z poręczy ku załodze (sama poręcz jest
  // poza zasięgiem ręki: 0,30 + 0,29 od barku)
  const foot = v3(-0.416, RAIL_Y, BOX_FRONT - 0.02), tip = v3(-0.416, 1.27, BOX_ZC + 0.2);
  m.rod(m.body, foot, tip, 0.024, 0.022, CK_WOOD_DK, 6);
  const hold = v3(0.12, 1.0, 0.417);
  c.hand(1, hold, tip.clone().sub(foot), [0.4, -0.3, 1]);
}

/** (c) TARCZOWNIK (+X) z wielką tarczą ósemkową wysuniętą przed burtę (K1). */
function shieldBearer(m: G3Model): void {
  const c = hittite(m, 0.5, BOX_ZC - 0.02, true, 0x3a2414);

  const at = v3(0.77, 1.16, BOX_FRONT - 0.04);
  const yaw = 0.42;
  const g = m.group(m.body, at.x, at.y, at.z, yaw);
  /** obrys ósemki: dwa loby z przewężeniem */
  const eight = (k: number): [number, number][] => {
    const half: [number, number][] = [[0.0, -0.5], [0.17, -0.47], [0.265, -0.36], [0.27, -0.23], [0.205, -0.1], [0.14, 0], [0.19, 0.09], [0.24, 0.21], [0.22, 0.35], [0.13, 0.44], [0, 0.47]];
    const right = half.map(([x, y]) => [+(x * k).toFixed(3), +(y * k).toFixed(3)] as [number, number]);
    return [...right, ...right.slice(1, -1).reverse().map(([x, y]) => [-x, y] as [number, number])];
  };
  m.add(g, plate(eight(1.02), 0.05, 0.012), LEATHER, 0, 0, 0);
  m.add(g, plate(eight(0.83), 0.022, 0.006), OWNER, 0, 0, 0.042);    // ← KOLOR GRACZA
  m.add(g, rbox(0.055, 0.82, 0.035, 0.016, 2), CK_WOOD_DK, 0, -0.01, 0.062);
  m.add(g, ell(0.062, 0.062, 0.04, 10, 6), { metal: BRONZE }, 0, 0, 0.082);
  for (const y of [-0.3, 0.27]) m.add(g, ell(0.035, 0.035, 0.026, 8, 5), { metal: BRONZE }, 0, y, 0.08);
  for (const [x, y] of [[-0.17, -0.3], [0.17, -0.3], [-0.15, 0.27], [0.15, 0.27]] as [number, number][]) {
    m.add(g, ell(0.02, 0.02, 0.016, 6, 4), { metal: BRONZE_DK }, x, y, 0.058);
  }
  // obie pięści na poprzecznym uchwycie za tarczą (tarcza trzymana oburącz)
  const hold = v3(0.19, 1.0, 0.36);
  const second = v3(0, 1.0, 0.36);
  c.hand(1, hold, v3(1, 0, 0), [0.9, -0.5, -0.2]);
  c.hand(-1, second, v3(1, 0, 0), [-0.2, -0.2, 1]);
  m.rod(m.body, c.world(second.clone().add(v3(-0.1, 0, 0))), c.world(hold), 0.022, 0.022, LEATHER_DK, 6);
  m.rod(m.body, c.world(hold), v3(at.x - 0.03, at.y - 0.02, at.z - 0.03), 0.022, 0.022, LEATHER_DK, 6);
}

// ===========================================================================
// RYDWAN KAPADOKIJSKI — dwa koła 6-szprychowe z osią POŚRODKU platformy
// (K2/K4), szeroka skrzynia (K3), para koni pod jarzmem (K5) i TRZYOSOBOWA
// ZAŁOGA: woźnica + włócznik + tarczownik z tarczą ósemkową (K1).
// ===========================================================================
export function buildRydwanKapadokijskiOpus5(ownerColor_: number): THREE.Group {
  const m = new G3Model(CACHE, ownerColor_);

  m.rod(m.body, v3(-WHEEL_X, WHEEL_R, AXLE_Z), v3(WHEEL_X, WHEEL_R, AXLE_Z), 0.042, 0.042, CK_WOOD_DK, 10);
  for (const s of [-1, 1]) spokedWheel(m, s * WHEEL_X, AXLE_Z, s * 0.3, { r: WHEEL_R, spokes: 6, wood: CK_WOOD, woodDk: CK_WOOD_DK });

  chassis(m);

  // ── dyszel + jarzmo z siodełkami (K5) ──
  const yokeY = 1.11, yokeZ = HORSE_Z + 0.2;
  m.add(m.body, sweep([[0, FLOOR_TOP - 0.1, AXLE_Z], [0, FLOOR_TOP - 0.1, BOX_FRONT], [0, 0.66, 0.66], [0, 0.98, 1.0], [0, yokeY - 0.03, yokeZ + 0.02]], { w: 0.044, seg: 16, rad: 7 }), CK_WOOD_DK);
  m.aim(m.body, cyl(0.052, 0.056, 0.1, 10), { metal: BRONZE }, v3(0, yokeY - 0.03, yokeZ + 0.02), v3(0, 0.3, 1));
  const yoke: P3[] = [[-0.5, yokeY - 0.02, yokeZ], [-HORSE_X, yokeY + 0.03, yokeZ], [0, yokeY - 0.01, yokeZ], [HORSE_X, yokeY + 0.03, yokeZ], [0.5, yokeY - 0.02, yokeZ]];
  m.add(m.body, sweep(yoke, { w: 0.044, seg: 16, rad: 7, taper: [0.75, 1.1, 0.95, 1.1, 0.75] }), CK_WOOD);
  for (const s of [-1, 1]) m.add(m.body, ell(0.038, 0.044, 0.044, 8, 6), { metal: BRONZE }, s * 0.505, yokeY - 0.022, yokeZ);
  const ring = v3(0, yokeY + 0.02, yokeZ);
  m.add(m.body, torus(0.045, 0.013, 4, 12), { metal: BRONZE }, ring.x, ring.y + 0.05, ring.z);

  // ── para koni (K5) ──
  const left = horse(m, { x: HORSE_X, z: HORSE_Z, coat: COAT_GREY, lift: 1, tail: 1 });
  const right = horse(m, { x: -HORSE_X, z: HORSE_Z, coat: COAT_DARK, lift: 0, tail: -1 });

  // ── ZAŁOGA TRZYOSOBOWA (K1) ──
  driver(m, [left.bitR, right.bitL], ring);
  spearman(m);
  shieldBearer(m);
  // futerał na zapasowe włócznie za burtą −X
  m.rod(m.body, v3(-0.82, 0.58, -0.02), v3(-0.83, 0.98, 0.14), 0.05, 0.068, LEATHER, 10);
  for (const dx of [-0.02, 0.03]) spear(m, v3(-0.82 + dx, 0.84, 0.08), v3(-0.84 + dx * 2, 1.27, 0.25), CK_WOOD_LT, 0.6);

  // znaczniki przyciemnione w kolorze gracza na końcach pasa burty
  for (const s of [-1, 1]) m.add(m.body, rbox(0.03, 0.16, 0.06, 0.012, 2), OWNER_DK, s * (HW + 0.012), 0.75, BOX_ZC - 0.17);
  return m.finish('rydwan-kapadokijski');
}

/** Zwolnienie singletonów modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeBrazRydwanKapadokijskiOpus5Geometries(): void {
  CACHE.dispose();
}

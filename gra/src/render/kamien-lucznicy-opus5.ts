/**
 * kamien-lucznicy-opus5.ts — cywilizacyjni ŁUCZNICY EPOKI KAMIENIA
 * (podpięte: units.ts buildEgyptianArcher / buildSumerianArcher).
 * R-WEB-GRAFIKA-KAMIEN-20261230-G3: przebudowa w stylu avatara Roblox
 * (wzorzec: wojownik epoki kamienia) — bryły z kamien-ksztalty-g3.ts.
 * ---------------------------------------------------------------------------
 * Drop-in zgodne z builderami z jednostki-p3-dystans.ts:
 *   buildEgyptianArcherOpus5(ownerColor) -> buildEgyptianArcher(ownerColor)
 *   buildSumerianArcherOpus5(ownerColor) -> buildSumerianArcher(ownerColor)
 *
 * Konwencje:
 *   - figurka PRZODEM do +Z, stopy na y = 0, czubek głowy ~0.60*HEX_R
 *     (z piórami / łukiem ~0.71*HEX_R),
 *   - układ prawoskrętny: przód = +Z, góra = +Y  =>  LEWA ręka = +X,
 *   - group.userData['mats'] / ['perTokenGeos'] jak w całej serii; korzeń
 *     w skali 1 (skalę nadpisuje UnitRenderer), skala autorska w grupie
 *     wewnętrznej,
 *   - kolor w wierzchołkach: cały żeton to 3 materiały (mat + 2 kolory
 *     gracza), więc builder oddaje go scalony do 3 meshy (mapa, bitwa i
 *     miniatura karty),
 *   - POZA: naciąg PRZY PIERSI (nie przy policzku — przy dużej głowie
 *     cięciwa i przedramię przecinałyby twarz), cel w lewo-przód, twarz
 *     odsłonięta; broń w pięściach.
 *
 * KOLOR GRACZA: opaska na czole, pas z końcami, (Egipt) fartuszek, pas na
 * kołczanie, lotki strzał.
 *
 * ===========================================================================
 * ZGODNOSC HISTORYCZNA — DECYZJE I UZASADNIENIA
 * ===========================================================================
 * Ramy: w grze OBIE jednostki siedza w EPOCE KAMIENIA (units.json: Epoka =
 * "Kamien", Tech = "Lucznictwo", zasieg 4, atak dystansowy 5 / 4). Modele
 * musza wiec czytac sie jako pre-metalowe: krzemien, kosc, drewno, len, welna,
 * skora. Metal = tylko tam, gdzie nie da sie inaczej — a tu da sie wszedzie.
 *
 * -- LUCZNIK EGIPSKI: Egipt PREDYNASTYCZNY (Naqada II–III, ok. 3500–3000 p.n.e.)
 * 1. LUK DWUWYPUKLY ("double-convex", tzw. luk rogowy) — dwa wypukle ramiona
 *    rozdzielone waska talia rekojesci. To FORMA POSWIADCZONA IKONOGRAFICZNIE
 *    dla predynastycznego i wczesnodynastycznego Egiptu (paleta Mysliwych,
 *    Naqada III; przedstawienia lucznikow z okresu tinickiego i Starego
 *    Panstwa). Wykonany z jednego kawalka drewna (self bow) — modelowany jako
 *    laczony luk drewniany, bez rogu i sciegna.
 *    >>> NIE luk kompozytowy. Luk kompozytowy (refleksyjny, klejony
 *    drewno+rog+sciegno) wchodzi do Egiptu z HYKSOSAMI ok. 1650 p.n.e. —
 *    czyli ok. 1400 lat PO okresie modelowanym i dwie epoki gry za pozno.
 *    Zgodne z polem "Uwagi" w units.json ("luk dwuwypukly (self bow)").
 * 2. STRZALY Z GROTAMI POPRZECZNYMI (transverse / chisel-ended) — plaskie
 *    krzemienne ostrza z SZEROKA KRAWEDZIA TNACA W PRZOD, prostopadla do osi
 *    drzewca. Wyroznik predynastycznego Egiptu (Naqada; setki egzemplarzy z
 *    grobow i osad, tez z Fajum). Modelowane jako plaska plytka + faza tnaca
 *    + oplot sciegnem — sylwetka grotu czytelna nawet z 52°.
 * 3. SHENDYT — krotka lniana przepaska biodrowa, naga gorna czesc ciala, BOSE
 *    STOPY. Sandaly w tym okresie sa rzadkie i elitarne (paleta Narmera nosi
 *    je sandalowy giermek — a wiec przywilej), wiec szeregowy lucznik boso.
 * 4. PIORO W OPASCE — figury lucznikow/mysliwych z palety Mysliwych i z
 *    ikonografii Naqada nosza PIORO (strusie) wetkniete w opaske na wlosach;
 *    ten sam znak nosza pozniej Tjehenu/Libijczycy. To wyroznik epoki i
 *    zarazem czytelny akcent sylwetki. NIE nemes.
 *    >>> ROZNICA WOBEC MODELU OBECNEGO: obecny Lucznik egipski nosi CHUSTE
 *    TYPU NEMES z pasami blekitu. Nemes to nakrycie KROLEWSKIE (i pojawia sie
 *    dopiero w Starym Panstwie, ok. 2600 p.n.e.) — na szeregowym luczniku
 *    predynastycznym jest podwojnie bledne (ranga + o ok. 500–900 lat za
 *    wczesnie). Usuniete swiadomie.
 * 5. KOLNIERZ Z PACIORKOW (muszla, karneol, fajans) zamiast zlotego USECH.
 *    Usech-kolnierz zloty to insygnium dworskie panstwa zjednoczonego; naszyjniki
 *    paciorkowe sa natomiast masowo poswiadczone w grobach Naqada. Zloto z
 *    modelu usuniete — epoka kamienia.
 * 6. NOZ KRZEMIENNY ZA PASEM — krzemienny noz z retusza falista i rekojescia
 *    z kosci/kla (typ Gebel el-Arak, Naqada IIID) to szczytowy wyrob epoki i
 *    naturalny detal wojownika. Krzemien + kosc, zero metalu.
 * 7. KIJ MIOTANY (throwstick) wetkniety za pas — poswiadczony na palecie
 *    Mysliwych obok lukow; drugorzedny detal, ale wzmacnia "lowiecki"
 *    charakter jednostki epoki kamienia.
 * 8. KARNACJA: cieplo-czerwonobrazowa (konwencja egipskiego malarstwa dla
 *    mezczyzn) + obwiedzione GALENA (kohl) oczy — kosmetyk poswiadczony
 *    archeologicznie od Naqada I. Sluzy tez rozroznieniu obu kultur w grze.
 *
 * -- LUCZNIK SUMERYJSKI: Mezopotamia WCZESNODYNASTYCZNA (ok. 2900–2350 p.n.e.)
 * 9. KAUNAKES — kosmykowa spodnica z runa (welna w warstwach kosmykow) do
 *    polowy lydki: najlepiej rozpoznawalny strój sumeryjski (Sztandar z Ur,
 *    figury wotywne z Tell Asmar, stela Ur-Nansze). Modelowana JAKO 4 POZIOMY
 *    z osobnymi kosmykami (a nie 3 gladkie plyty jak dzis) — to jest glowny
 *    zysk sylwetki: strzepiasty, ciezki dol.
 * 10. GLOWA GOLONA, TWARZ OGOLONA. Obie opcje (broda + dlugie wlosy vs glowa
 *    golona) sa poswiadczone, ale nalezA do ROZNYCH kontekstow: brodaci,
 *    dlugowlosi to gownie figury wotywne/bostwa i wladcy pozniejsi, natomiast
 *    PIECHOTA ze Sztandaru z Ur oraz postacie ze steli Ur-Nansze sa golone.
 *    Wybieram wariant "wojskowy" — golona glowa, bez brody. Dodatkowy zysk:
 *    maksymalny kontrast sylwetki z Egipcjaninem (pioro + spiczasta brodka).
 * 11. WIELKIE OCZY I MOCNE BRWI — konwencja plastyki wczesnodynastycznej
 *    (inkrustowane oczy z muszli i lapis-lazuli, Tell Asmar). Czytelne z 52°
 *    i natychmiast "sumeryjskie".
 * 12. BRAK HELMU I BRAK METALU. Miedziane helmy (grob krolewski w Ur, ED III,
 *    ok. 2500 p.n.e.) to wyposazenie ELITY i juz epoka brazu/miedzi — a
 *    jednostka siedzi w grze w EPOCE KAMIENIA. Obecny model ma "stozkowy helm
 *    filcowo-miedziany" w materiale BRAZU (PD_BRONZE) — to czyta sie jako
 *    metal i jest o epoke za wczesnie. Usuniety.
 *    >>> Zamiast tego: golona glowa + welniana przepaska na czole.
 * 13. LUK PROSTY (self bow), krotszy i o plynniejszym luku niz egipski —
 *    zrodla ED nie znaja jeszcze luku kompozytowego (ten wchodzi do
 *    Mezopotamii w epoce akadyjskiej/starobabilonskiej). To samo zastrzezenie
 *    co w pkt 1: units.json w polu "Uwagi" Lucznika sumeryjskiego pisze
 *    "luk kompozytowy" — ANACHRONIZM DANYCH, model go nie realizuje.
 *    Groty LISCIASTE z krzemienia + oplot sciegnem (kontrast z egipskimi
 *    grotami poprzecznymi — dwie kultury poznaje sie nawet po strzale).
 * 14. NARZUTA Z RUNA przez lewe ramie (kaunakes-szal) — element stroju z
 *    ikonografii ED; laczy sylwetke gory z dolem, zeby postac nie byla
 *    "naga do pasa + kudlaty dol". WELNA BARWIONA NA TERAKOTE (decyzja
 *    wlasciciela 2026-07-25, wariant B): barwienie tkanin jest w Mezopotamii
 *    poswiadczone — czerwienie z marzanny i brazy z barwnikow roslinnych —
 *    wiec zmienia sie WYLACZNIE BARWA, nie kroj i nie material. Powod
 *    praktyczny: caly Sumeryjczyk siedzial w gamie bezowo-kremowej i gubil
 *    sie z dystansu. Sam KAUNAKES zostaje w welnie NATURALNEJ.
 * 15. BOSE STOPY — piechota ED przedstawiana jest boso.
 *
 * -- ROZROZNIALNOSC (sens jednostek cywilizacyjnych):
 *    EGIPT: wysoki luk dwuwypukly, biala przepaska shendyt, ciemna czerwono-
 *    brazowa karnacja, pioro nad czolem, spiczasta brodka, kolorowe paciorki,
 *    plaskie szerokie groty.
 *    SUMER: krotszy luk, kudlaty kaunakes do lydki (dominanta sylwetki),
 *    jasniejsza karnacja, golona glowa bez zarostu, runo na ramieniu,
 *    liscias­te groty.
 *
 * Budżet (zmierzony harnessem, po scaleniu): patrz raport
 * dyspozycje/autobot/runs/R-WEB-GRAFIKA-KAMIEN-20261230-G3 (limit 30 tys. tri).
 */

import * as THREE from 'three';
import {
  G3Model, ShapeCache, OWNER, OWNER_DK, arm, ell, elbowIK, face, fist, leg, loft, onTorso, plate, rbox,
  shavedDome, sweep, torso, torus, tuft, vec, type LoftRow, type P3, type Tint, type Torso,
} from './kamien-ksztalty-g3';

const CACHE = new ShapeCache();

// ── paleta ─────────────────────────────────────────────────────────────────
// Egipt: karnacja wg konwencji malarstwa egipskiego (mężczyzna = czerwonobrąz)
const KL_SKIN_EG    = 0xb8713b;
const KL_SKIN_EG_DK = 0x8e5128;
// Sumer: karnacja jaśniejsza (rozróżnialność kultur na mapie)
const KL_SKIN_SU    = 0xdca36c;
const KL_SKIN_SU_DK = 0xb67f4e;
const KL_STUBBLE    = 0xd59e69;   // ogolona czaszka (ledwie cień włosa — ciemniejsza czytała się jak czapka)

const KL_LINEN      = 0xf1e9d4;
const KL_LINEN_DK   = 0xcabd9c;
const KL_FLEECE     = 0xe9dfc2;
const KL_FLEECE_DK  = 0xbfa676;
const KL_FLEECE_BASE= 0xa38a5c;
// Narzuta Sumeru — wełna barwiona (decyzja właściciela 2026-07-25, wariant B).
const KL_WOOL_DYED  = 0x964a2c;
const KL_WOOL_DYED_D= 0x6f321d;
const KL_WOOD_BOW   = 0x94662f;
const KL_WOOD_DK    = 0x5e3f1f;
const KL_WOOD_SHAFT = 0xc09a62;
const KL_LEATHER    = 0x7d5327;
const KL_LEATHER_DK = 0x4a2f17;
const KL_STITCH     = 0xdcc595;
const KL_STRING     = 0xf0e8d2;
const KL_SINEW      = 0xd8c795;
const KL_FLINT      = 0x767e87;
const KL_FLINT_LT   = 0xaab3bc;
const KL_BONE       = 0xe8ddbc;
const KL_HAIR       = 0x241610;
const KL_HAIR_LT    = 0x3b261a;
const KL_KOHL       = 0x150f0b;
const KL_FEATHER    = 0xf4efe1;
const KL_FEATHER_DK = 0x6e5c46;
const KL_BEAD_RED   = 0xb4432a;
const KL_BEAD_TEAL  = 0x2c968b;
const KL_SHELL      = 0xf3ecdc;
const KL_LAPIS      = 0x2b52a3;

// ── wymiary sylwetki (j.a.) ────────────────────────────────────────────────
const HEAD_Y = 1.72;
const TORSO_YAW = -0.32;            // lewy bark w stronę celu
const HEAD_YAW = 0.5;               // twarz za strzałą
const AIM = new THREE.Vector3(0.9, 0, 0.436).normalize();
const NOCK: P3 = [-0.1, 1.25, 0.37];   // nasada strzały (prawa pięść, przed piersią)
const GRIP: P3 = [0.69, 1.16, 0.55];     // majdan łuku (lewa pięść)

const TORSO_EG: Torso = [[0.8, 0.245, 0.155], [0.94, 0.248, 0.158], [1.1, 0.282, 0.172], [1.25, 0.312, 0.178], [1.34, 0.3, 0.168], [1.385, 0.25, 0.14]];
const TORSO_SU: Torso = [[0.8, 0.275, 0.175], [0.94, 0.28, 0.182], [1.1, 0.305, 0.19], [1.25, 0.33, 0.19], [1.34, 0.318, 0.178], [1.385, 0.265, 0.148]];

/** Twarz + głowa (klocek) — zwraca grupę głowy. */
function head(m: G3Model, skin: number): THREE.Group {
  const g = m.group(m.body, 0, HEAD_Y, 0.015, HEAD_YAW, -0.02);
  m.add(g, rbox(0.62, 0.56, 0.56, 0.18, 7), skin);
  return g;
}

/**
 * Ramiona w naciągu: lewa pięść na majdanie, prawa na osadzie strzały.
 * Zwraca grupy przedramion (ozdoby).
 */
function drawArms(m: G3Model, skin: number, skinDk: number): { left: { fore: THREE.Group; len: number }; right: { fore: THREE.Group; len: number }; upL: [THREE.Vector3, THREE.Vector3]; upR: [THREE.Vector3, THREE.Vector3] } {
  const c = Math.cos(TORSO_YAW), s = Math.sin(TORSO_YAW);
  const SL = new THREE.Vector3(0.39 * c, 1.29, -0.39 * s);
  const SR = new THREE.Vector3(-0.39 * c, 1.29, 0.39 * s);
  // lewa: nadgarstek tuż za majdanem, pięść pionowo wokół łęczyska
  const G = vec(GRIP);
  const dirL = G.clone().sub(SL).setY(0).normalize();
  const HL = G.clone().addScaledVector(dirL, -0.075);
  const EL = elbowIK(SL, HL, [0.6, -0.8, 0.1], 0.3, 0.29);
  const left = arm(m, m.body, SL, EL, HL, skin);
  const fl = m.group(m.body, G.x, G.y, G.z, Math.atan2(dirL.x, dirL.z));
  fist(m, fl, skin, skinDk, -1);
  // prawa: pięść przed piersią, łokieć w bok i w górę
  const N = vec(NOCK);
  const handR = N.clone().add(new THREE.Vector3(-0.01, -0.035, -0.005));
  const HR = handR.clone().add(new THREE.Vector3(-0.07, 0, -0.035));
  const ER = elbowIK(SR, HR, [-1, 0.45, -0.25], 0.3, 0.27);
  const right = arm(m, m.body, SR, ER, HR, skin);
  const dirR = handR.clone().sub(ER).setY(0).normalize();
  const fr = m.group(m.body, handR.x, handR.y, handR.z, Math.atan2(dirR.x, dirR.z));
  fist(m, fr, skin, skinDk, 1);
  return { left, right, upL: [SL, EL], upR: [SR, ER] };
}

/** Opaska z paciorków / rzemienia obejmująca odcinek kończyny. */
function band(m: G3Model, A: THREE.Vector3, B: THREE.Vector3, at: number, tint: Tint, R: number, r: number): void {
  const dir = B.clone().sub(A).normalize();
  const mesh = m.add(m.body, torus(R, r, 4, 14), tint);
  mesh.position.copy(A).lerp(B, at);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
}

/** Karwasz łuczniczy na lewym przedramieniu (skóra + obszycia + sznurowanie). */
function bracer(m: G3Model, fore: THREE.Group, len: number): void {
  const a = +(len * 0.22).toFixed(3), b = +(len * 0.86).toFixed(3);
  m.add(fore, loft([[a, 0.096, 0.096], [(a + b) / 2, 0.103, 0.103], [b, 0.095, 0.095]], { n: 24, exp: 2.8 }), KL_LEATHER);
  for (const y of [a + 0.012, b - 0.012]) m.add(fore, loft([[y - 0.012, 0.106, 0.106], [y + 0.012, 0.106, 0.106]], { n: 24, exp: 2.8 }), KL_LEATHER_DK);
  for (let i = 0; i < 3; i++) {
    const y = a + 0.035 + i * (b - a - 0.07) / 2;
    for (const s of [-1, 1]) m.add(fore, rbox(0.085, 0.012, 0.012, 0.005, 2), KL_STITCH, 0, y, 0.101, 0, 0, s * 0.5);
  }
}

/** Łuk: łęczysko po profilu [wysokość, wychylenie ku celowi], owijka, rogi, cięciwa. */
function bow(m: G3Model, profile: readonly (readonly [number, number])[], wMax: number): void {
  const G = vec(GRIP);
  const at = (p: readonly [number, number]): P3 => [
    +(G.x + AIM.x * p[1]).toFixed(3), +(G.y + p[0]).toFixed(3), +(G.z + AIM.z * p[1]).toFixed(3),
  ];
  const pts = profile.map(at);
  const side: P3 = [-AIM.z, 0, AIM.x];
  m.add(m.body, sweep(pts, { w: wMax * 0.82, t: wMax, seg: 32, rad: 7, nrm: side, taper: [0.5, 0.72, 0.92, 1, 1, 1, 0.92, 0.72, 0.5] }), KL_WOOD_BOW);
  // jaśniejsza słój-linia na grzbiecie
  m.add(m.body, sweep(profile.map((p) => at([p[0] * 0.94, p[1] + wMax * 0.72])), { w: wMax * 0.3, t: wMax * 0.3, seg: 24, rad: 4, nrm: side, taper: [0.3, 1, 1, 1, 0.3] }), 0xb98a4c);
  // majdan: owijka skórzana ze zwojami
  for (let i = 0; i < 7; i++) {
    const y = -0.165 + i * 0.055;
    if (Math.abs(y) < 0.1) continue;
    m.add(m.body, torus(wMax * 1.02, 0.014, 5, 14), i % 2 ? KL_LEATHER : KL_LEATHER_DK, G.x + AIM.x * 0.004, G.y + y, G.z + AIM.z * 0.004, Math.PI / 2);
  }
  const tips = [pts[0]!, pts[pts.length - 1]!];
  for (const [i, t] of tips.entries()) {
    const sgn = i === 0 ? -1 : 1;
    m.add(m.body, ell(0.028, 0.045, 0.028, 8, 6), KL_BONE, t[0], t[1], t[2]);
    for (const k of [0.05, 0.078]) m.add(m.body, torus(wMax * 0.62, 0.009, 4, 10), KL_SINEW, t[0] + AIM.x * k * 0.9, t[1] - sgn * k, t[2] + AIM.z * k * 0.9, Math.PI / 2);
    m.rod(m.body, vec(t), vec(NOCK), 0.0085, 0.0085, KL_STRING, 5);
  }
}

/** Lotki (3 chorągiewki koloru gracza) na drzewcu od punktu `at` wzdłuż `dir`. */
function fletching(m: G3Model, parent: THREE.Object3D, at: THREE.Vector3, dir: THREE.Vector3, len: number): void {
  for (let k = 0; k < 3; k++) {
    const vane = plate([[0, 0], [0.052, 0.022], [0.052, len * 0.7], [0.012, len], [0, len]], 0.008, 0.002);
    m.aim(parent, vane, OWNER, at, dir, (k / 3) * Math.PI * 2);
  }
}

/** Strzała na cięciwie: drzewce, oplot, grot ('transverse' | 'leaf'), lotki. */
function nockedArrow(m: G3Model, headKind: 'transverse' | 'leaf'): void {
  const N = vec(NOCK);
  const side = new THREE.Vector3(-AIM.z, 0, AIM.x);
  const rest = vec(GRIP).add(new THREE.Vector3(0, 0.115, 0)).addScaledVector(side, 0.06);
  const dir = rest.clone().sub(N).normalize();
  const end = rest.clone().addScaledVector(dir, 0.2);
  m.rod(m.body, N, end, 0.016, 0.016, KL_WOOD_SHAFT, 6);
  m.aim(m.body, ell(0.022, 0.028, 0.022, 8, 6), KL_WOOD_DK, N, dir);
  for (const k of [-0.035, -0.012]) m.aim(m.body, rbox(0.042, 0.016, 0.042, 0.008, 2), KL_SINEW, end.clone().addScaledVector(dir, k), dir);
  const blade = headKind === 'transverse'
    ? plate([[-0.022, 0], [0.022, 0], [0.066, 0.085], [-0.066, 0.085]], 0.018, 0.004)
    : plate([[-0.018, 0], [0.018, 0], [0.052, 0.06], [0.0, 0.17], [-0.052, 0.06]], 0.018, 0.005);
  m.aim(m.body, blade, KL_FLINT, end, dir, Math.PI / 2);
  if (headKind === 'transverse') {
    m.aim(m.body, plate([[-0.068, 0], [0.068, 0], [0.068, 0.018], [-0.068, 0.018]], 0.01, 0.002), KL_FLINT_LT, end.clone().addScaledVector(dir, 0.082), dir, Math.PI / 2);
  }
  fletching(m, m.body, N.clone().addScaledVector(dir, 0.07), dir, 0.15);
}

/**
 * Kołczan na plecach (w układzie tułowia) + rzemień przez pierś i plecy.
 * `top` = [x, y] górnego końca (lotki muszą ominąć włosy i wstęgi opaski).
 */
function quiver(m: G3Model, up: THREE.Object3D, t: Torso, top: readonly [number, number] = [-0.2, 1.47]): void {
  const dz = t[3]![2] + 0.132;
  const B = new THREE.Vector3(0.16, 0.9, -dz + 0.01);
  const T = new THREE.Vector3(top[0], top[1], -dz - 0.02);
  const dir = T.clone().sub(B).normalize();
  m.rod(up, B, T, 0.082, 0.104, KL_LEATHER, 14);
  m.aim(up, ell(0.084, 0.05, 0.084, 12, 8), KL_LEATHER_DK, B, dir);
  const along = (k: number): THREE.Vector3 => B.clone().lerp(T, k);
  for (const [k, r, tint] of [[0.06, 0.09, KL_LEATHER_DK], [0.42, 0.096, OWNER], [0.54, 0.099, OWNER], [0.98, 0.106, KL_LEATHER_DK]] as [number, number, Tint][]) {
    m.aim(up, loft([[-0.025, r, r], [0.025, r, r]], { n: 20, exp: 2, t: 0.016 }), tint, along(k), dir);
  }
  m.aim(up, loft([[-0.007, 0.1, 0.1], [0.007, 0.1, 0.1]], { n: 20, exp: 2, t: 0.012 }), KL_STITCH, along(0.48), dir);
  // szew i frędzle
  for (let i = 0; i < 6; i++) {
    const p = along(0.12 + i * 0.05);
    m.aim(up, rbox(0.05, 0.01, 0.012, 0.004, 2), KL_STITCH, p.add(new THREE.Vector3(0, 0, -(0.084 + i * 0.001) - 0.004)), dir, i % 2 ? 0.4 : -0.4);
  }
  for (let i = 0; i < 5; i++) {
    const p = along(0.42).add(new THREE.Vector3(-0.06 + i * 0.03, -0.02, -0.092));
    m.rod(up, p, p.clone().add(new THREE.Vector3(0.004 * (i - 2), -0.13 - (i % 2) * 0.03, -0.012)), 0.011, 0.006, i % 2 ? KL_LEATHER : KL_LEATHER_DK, 5);
  }
  for (const [ox, oz, l] of [[-0.05, 0.0, 0.25], [0.0, -0.045, 0.29], [0.05, 0.0, 0.23], [-0.012, 0.04, 0.27], [0.025, -0.02, 0.21]] as [number, number, number][]) {
    const base = T.clone().add(new THREE.Vector3(ox * 0.85, ox * 0.52, oz));
    const tip = base.clone().addScaledVector(dir, l);
    m.rod(up, base.clone().addScaledVector(dir, -0.08), tip, 0.014, 0.014, KL_WOOD_SHAFT, 5);
    fletching(m, up, base.clone().addScaledVector(dir, l - 0.14), dir, 0.13);
    m.aim(up, ell(0.018, 0.022, 0.018, 6, 5), KL_BONE, tip, dir);
  }
  // rzemień: prawy bark → lewe biodro (przód i tył)
  for (const side of [1, -1] as const) {
    const pts: P3[] = [];
    for (let i = 0; i <= 6; i++) {
      const k = i / 6;
      pts.push(onTorso(t, -0.19 + 0.4 * k, 1.355 - 0.385 * k, side, 0.034 - 0.012 * k));
    }
    pts.unshift([-0.205, 1.402, side * 0.075]);
    m.add(up, sweep(pts, { w: 0.03, t: 0.012, seg: 20, rad: 6, c: [0, 1.15, 0] }), KL_LEATHER_DK);
    const toggle = onTorso(t, -0.04, 1.215, side, 0.05);
    m.add(up, rbox(0.075, 0.032, 0.026, 0.012, 3), KL_BONE, ...toggle, 0, 0, -0.77 * side);
  }
}

// ===========================================================================
// ŁUCZNIK EGIPSKI
// ===========================================================================
export function buildEgyptianArcherOpus5(ownerColor_: number): THREE.Group {
  const m = new G3Model(CACHE, ownerColor_);
  const skin = KL_SKIN_EG, skinDk = KL_SKIN_EG_DK;

  // ── nogi (lewa w przód), bose stopy, paciorki na kostkach ──
  const legs: [P3, P3, P3, number][] = [
    [[0.14, 0.86, 0], [0.165, 0.5, 0.12], [0.185, 0.13, 0.15], 0.3],
    [[-0.14, 0.86, 0], [-0.175, 0.5, -0.075], [-0.215, 0.13, -0.19], -0.42],
  ];
  for (const [H, K, A, yaw] of legs) {
    leg(m, m.body, H, K, A, yaw, skin, skinDk);
    band(m, vec(A), vec(K), 0.2, KL_BEAD_RED, 0.09, 0.019);
    band(m, vec(A), vec(K), 0.3, KL_BEAD_TEAL, 0.097, 0.013);
  }

  const up = m.group(m.body, 0, 0, 0, TORSO_YAW);
  torso(m, up, TORSO_EG, skin, skinDk);

  // ── shendyt: plisowany len + zakładka + fartuszek w kolorze gracza ──
  m.add(up, rbox(0.46, 0.17, 0.28, 0.07), KL_LINEN_DK, 0, 0.85, 0);
  m.add(up, loft([[0.55, 0.352, 0.27], [0.68, 0.325, 0.248], [0.82, 0.295, 0.218], [0.95, 0.262, 0.174]], { n: 54, exp: 3, fold: 18, amp: 0.022 }), KL_LINEN);
  m.add(up, loft([[0.545, 0.362, 0.28], [0.585, 0.356, 0.274]], { n: 54, exp: 3, fold: 18, amp: 0.022, t: 0.016 }), KL_LINEN_DK);
  const flap = m.group(up, 0, 0.93, 0.19, 0, -0.245);
  m.add(flap, plate([[-0.14, 0], [0.07, 0], [0.19, -0.36], [-0.02, -0.39]], 0.022, 0.005), KL_LINEN, -0.02, 0, 0.004);
  m.add(flap, sweep([[0.05, 0, 0.022], [0.11, -0.18, 0.022], [0.165, -0.355, 0.022]], { w: 0.013, t: 0.008, rad: 5, nrm: [0, 0, 1] }), KL_LINEN_DK);
  m.add(flap, plate([[-0.085, 0], [0.085, 0], [0.12, -0.35], [-0.12, -0.35]], 0.026, 0.006), OWNER, 0, -0.02, 0.028);
  for (const y of [-0.25, -0.31]) m.add(flap, rbox(0.226, 0.018, 0.012, 0.005, 2), KL_LINEN, 0, y, 0.05);
  for (let i = 0; i < 7; i++) m.add(flap, rbox(0.018, 0.05, 0.014, 0.006, 2), i % 2 ? KL_BEAD_TEAL : KL_LINEN, -0.108 + i * 0.036, -0.39, 0.028);
  // pas w kolorze gracza, węzeł, końce (przód i tył)
  m.add(up, loft([[0.9, 0.292, 0.205], [0.945, 0.296, 0.208], [0.99, 0.278, 0.19]], { n: 32, exp: 3 }), OWNER);
  m.add(up, loft([[0.937, 0.303, 0.215], [0.953, 0.303, 0.215]], { n: 32, exp: 3, t: 0.012 }), OWNER_DK);
  m.add(up, rbox(0.095, 0.075, 0.045, 0.02), KL_BONE, 0, 0.945, 0.225);
  m.add(up, rbox(0.05, 0.035, 0.02, 0.008, 2), KL_BEAD_TEAL, 0, 0.945, 0.252);
  for (const s of [-1, 1] as const) {
    m.add(up, sweep([[s * 0.02, 0.94, -0.215], [s * 0.07, 0.82, -0.255], [s * 0.1, 0.66, -0.29]], { w: 0.032, t: 0.012, rad: 6, nrm: [0, 0, -1], taper: [0.8, 1, 1.2] }), OWNER);
  }
  m.add(up, ell(0.05, 0.045, 0.035, 8, 6), OWNER_DK, 0, 0.945, -0.212);

  // ── nóż krzemienny (lewe biodro) i kij miotany za pasem (tył) ──
  const knife = m.group(up, 0.27, 0.9, 0.195, 0.35, -0.2, 0.2);
  m.add(knife, rbox(0.075, 0.2, 0.038, 0.017), KL_LEATHER_DK, 0, -0.08, 0);
  for (const y of [-0.02, -0.12]) m.add(knife, rbox(0.088, 0.022, 0.048, 0.009, 2), KL_LEATHER, 0, y, 0);
  m.add(knife, ell(0.022, 0.028, 0.022, 8, 6), KL_STITCH, 0, -0.185, 0);
  m.add(knife, rbox(0.046, 0.11, 0.04, 0.018), KL_BONE, 0, 0.075, 0);
  m.add(knife, rbox(0.064, 0.026, 0.05, 0.01, 2), KL_FLINT, 0, 0.022, 0);
  for (const y of [0.06, 0.092]) m.add(knife, rbox(0.052, 0.012, 0.046, 0.005, 2), KL_LEATHER, 0, y, 0);
  m.add(up, sweep([[-0.27, 0.78, -0.215], [-0.16, 0.91, -0.245], [-0.1, 1.02, -0.23], [-0.14, 1.09, -0.212]], { w: 0.03, t: 0.018, seg: 14, rad: 7, nrm: [0, 0, -1], taper: [0.6, 1, 1.15, 0.85] }), KL_WOOD_BOW);

  // ── kołnierz z paciorków (2 rzędy, dookoła szyi) ──
  for (const [row, n, rad] of [[0, 26, 0.024], [1, 30, 0.027]] as [number, number, number][]) {
    for (let i = 0; i < n; i++) {
      const th = ((i + row * 0.5) / n) * Math.PI * 2;
      const front = Math.cos(th);
      const x = Math.sin(th) * (row ? 0.245 : 0.18);
      const y = (row ? 1.315 : 1.368) - Math.max(0, front) * (row ? 0.055 : 0.03);
      const side: 1 | -1 = front >= 0 ? 1 : -1;
      const p: P3 = Math.abs(front) < 0.3 ? [x, y + 0.035, Math.cos(th) * 0.16] : onTorso(TORSO_EG, x, y, side, 0.018);
      const tint = row ? [KL_BEAD_TEAL, KL_BEAD_TEAL, KL_SHELL][i % 3]! : [KL_BEAD_RED, KL_SHELL][i % 2]!;
      m.add(up, ell(rad, rad, rad * 0.75, 6, 4), tint, ...p);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const p = onTorso(TORSO_EG, i * 0.052, 1.245 - (3 - Math.abs(i)) * 0.006, 1, 0.026);
    m.add(up, ell(0.015, 0.033, 0.012, 7, 5), i % 2 ? KL_BEAD_RED : KL_BEAD_TEAL, ...p);
  }

  // niżej i bardziej w bok niż u Sumeryjczyka: egipskie loki sięgają dalej
  quiver(m, up, TORSO_EG, [-0.25, 1.36]);

  // ── głowa: twarz z kohlem, bródka, czarny „bob" z loków, opaska, pióra ──
  const h = head(m, skin);
  face(m, h, { skin, skinDk, lip: 0x9a4a30, iris: 0x3a1d0c, line: KL_KOHL, brow: KL_HAIR, eye: 1.04, browW: 0.016, kohl: true, smile: 0.008 });
  m.add(h, sweep([[0, -0.222, 0.238], [0, -0.285, 0.272], [0, -0.355, 0.285]], { w: 0.06, t: 0.042, seg: 8, rad: 8, nrm: [0, 0, 1], taper: [0.95, 0.85, 0.25] }), KL_HAIR);
  for (const s of [-1, 1]) m.add(h, sweep([[s * 0.013, -0.285, 0.305], [s * 0.022, -0.32, 0.318], [0, -0.352, 0.31]], { w: 0.008, rad: 5, seg: 5 }), KL_HAIR_LT);
  m.add(h, rbox(0.645, 0.25, 0.61, 0.12, 6), KL_HAIR, 0, 0.2, -0.015);
  m.add(h, rbox(0.645, 0.47, 0.25, 0.12, 4), KL_HAIR, 0, 0.02, -0.19);
  for (const s of [-1, 1]) m.add(h, rbox(0.1, 0.42, 0.3, 0.048, 3), KL_HAIR, s * 0.308, 0.0, -0.06);
  const ring = (th: number, a: number, b: number): [number, number] => {
    const s = Math.sin(th), c = Math.cos(th);
    const k = Math.pow(Math.pow(Math.abs(s), 3.6) + Math.pow(Math.abs(c), 3.6), -1 / 3.6);
    return [s * k * a, c * k * b];
  };
  const lock = (pts: P3[], w: number, i: number, taper: number[]): void => {
    m.add(h, sweep(pts, { w, t: w * 0.62, seg: 6, rad: 5, c: [0, 0.02, 0], taper }), i % 3 === 0 ? KL_HAIR_LT : KL_HAIR);
  };
  // pukle na czubku: promieniście od wicherka ku opasce
  for (let i = 0; i < 17; i++) {
    const th = (i / 17) * Math.PI * 2;
    const [x1, z1] = ring(th + 0.12, 0.18, 0.17);
    const [x2, z2] = ring(th + 0.2, 0.31, 0.29);
    lock([[0, 0.335, -0.035], [x1, 0.335 - (i % 2) * 0.008, z1 - 0.02], [x2, 0.245, z2 - 0.015], [x2 * 1.04, 0.19, z2 * 1.04 - 0.015]], 0.058, i, [0.6, 1.1, 1, 0.6]);
  }
  // pukle boczne i z tyłu: do linii żuchwy, z loczkiem na końcu
  for (let i = 0; i < 15; i++) {
    const th = Math.PI * (0.44 + 1.12 * (i / 14));
    const [x, z] = ring(th, 0.338, 0.305);
    const low = -0.215 - (i % 2) * 0.035;
    lock([[x * 0.95, 0.16, z * 0.95 - 0.015], [x * 1.03, 0.0, z * 1.03 - 0.015], [x * 1.04, low + 0.07, z * 1.04 - 0.015], [x * 0.99, low, z * 0.99 - 0.015]], 0.047, i, [0.8, 1.05, 1.05, 0.7]);
    m.add(h, ell(0.046, 0.042, 0.046, 7, 4), i % 2 ? KL_HAIR_LT : KL_HAIR, x * 0.99, low, z * 0.99 - 0.015);
  }
  // grzywka
  for (let i = 0; i < 8; i++) {
    const x = -0.245 + i * 0.07;
    lock([[x * 0.85, 0.3, 0.2], [x, 0.29, 0.285], [x + 0.012, 0.232, 0.302]], 0.042, i, [0.8, 1.1, 0.75]);
  }
  // opaska lniana z pasem gracza, węzeł i dwie wstęgi na potylicy
  m.add(h, loft([[0.125, 0.368, 0.338, -0.022], [0.212, 0.358, 0.328, -0.022]], { n: 44, exp: 3.6 }), OWNER);
  for (const y of [0.133, 0.204]) m.add(h, loft([[y - 0.008, 0.373, 0.343, -0.022], [y + 0.008, 0.372, 0.342, -0.022]], { n: 44, exp: 3.6, t: 0.012 }), KL_LINEN);
  for (let i = -2; i <= 2; i++) m.add(h, ell(0.02, 0.024, 0.012, 7, 5), i % 2 ? KL_BEAD_TEAL : KL_BEAD_RED, i * 0.085, 0.168, 0.318);
  m.add(h, rbox(0.11, 0.085, 0.06, 0.025), OWNER, 0, 0.165, -0.375);
  for (const s of [-1, 1]) m.add(h, sweep([[s * 0.02, 0.16, -0.38], [s * 0.075, 0.05, -0.41], [s * 0.09, -0.1, -0.385], [s * 0.14, -0.21, -0.39]], { w: 0.033, t: 0.01, seg: 12, rad: 6, nrm: [0, 0, -1], taper: [0.7, 1, 1.15] }), OWNER);
  const plume = plate([[0, 0], [0.04, 0.07], [0.085, 0.24], [0.092, 0.4], [0.06, 0.5], [0.005, 0.535], [-0.05, 0.48], [-0.058, 0.36], [-0.04, 0.18], [-0.012, 0.05]], 0.03, 0.009);
  const plumeTip = plate([[0.093, 0.4], [0.062, 0.502], [0.006, 0.54], [-0.052, 0.482], [-0.06, 0.4], [-0.02, 0.44], [0.02, 0.415], [0.055, 0.45]], 0.052, 0.005);
  for (const [x, y, z, rx, rz, s] of [[-0.13, 0.2, -0.24, -0.22, 0.24, 1], [0.08, 0.2, -0.29, -0.42, -0.14, 0.8]] as number[][]) {
    const f = m.group(h, x!, y!, z!, 0, rx!, rz!);
    f.scale.setScalar(s!);
    m.add(f, plume, KL_FEATHER);
    m.add(f, plumeTip, KL_FEATHER_DK);
    m.add(f, sweep([[0, -0.02, 0.026], [0.012, 0.24, 0.028], [0.006, 0.44, 0.03]], { w: 0.008, rad: 5, seg: 8, taper: [1.3, 1, 0.4] }), KL_SINEW);
    for (let i = 0; i < 4; i++) for (const d of [-1, 1]) m.add(f, rbox(0.055, 0.007, 0.006, 0.003, 2), KL_LINEN_DK, d * 0.032 + 0.008, 0.11 + i * 0.075, 0.026, 0, 0, d * 0.7);
  }

  // ── ramiona w naciągu, karwasz, bransolety ──
  const a = drawArms(m, skin, skinDk);
  for (const [S, E] of [a.upL, a.upR]) {
    band(m, S, E, 0.56, KL_BEAD_TEAL, 0.104, 0.019);
    band(m, S, E, 0.67, KL_SHELL, 0.103, 0.012);
  }
  bracer(m, a.left.fore, a.left.len);
  for (const [y, tint] of [[0.6, KL_BEAD_RED], [0.73, KL_BEAD_TEAL]] as [number, number][]) {
    m.add(a.right.fore, torus(0.095, 0.017, 4, 14), tint, 0, a.right.len * y, 0, Math.PI / 2);
  }

  bow(m, [[-0.86, -0.19], [-0.74, -0.09], [-0.57, 0.04], [-0.37, 0.1], [-0.18, 0.035], [0, 0], [0.18, 0.035], [0.37, 0.1], [0.57, 0.04], [0.74, -0.09], [0.86, -0.19]], 0.044);
  nockedArrow(m, 'transverse');
  return m.finish('egipski');
}

// ===========================================================================
// ŁUCZNIK SUMERYJSKI
// ===========================================================================
export function buildSumerianArcherOpus5(ownerColor_: number): THREE.Group {
  const m = new G3Model(CACHE, ownerColor_);
  const skin = KL_SKIN_SU, skinDk = KL_SKIN_SU_DK;

  const legs: [P3, P3, P3, number][] = [
    [[0.14, 0.86, 0], [0.165, 0.5, 0.11], [0.185, 0.13, 0.14], 0.3],
    [[-0.14, 0.86, 0], [-0.175, 0.5, -0.07], [-0.215, 0.13, -0.175], -0.42],
  ];
  for (const [H, K, A, yaw] of legs) {
    leg(m, m.body, H, K, A, yaw, skin, skinDk);
    band(m, vec(A), vec(K), 0.22, KL_LEATHER, 0.093, 0.017);
  }

  const up = m.group(m.body, 0, 0, 0, TORSO_YAW);
  torso(m, up, TORSO_SU, skin, skinDk);

  // ── kaunakes: baza + 4 rzędy strzępków runa (co drugi ciemniejszy) ──
  m.add(up, rbox(0.5, 0.18, 0.32, 0.08), KL_FLEECE_BASE, 0, 0.85, 0);
  const skirt: [number, number, number][] = [[0.34, 0.375, 0.305], [0.55, 0.352, 0.28], [0.76, 0.32, 0.242], [0.96, 0.292, 0.195]];
  m.add(up, loft(skirt.map((r) => [r[0], r[1], r[2]] as LoftRow), { n: 40, exp: 2.8 }), KL_FLEECE_BASE);
  const skirtAt = (y: number): [number, number] => {
    let i = 0;
    while (i < skirt.length - 2 && y > skirt[i + 1]![0]) i++;
    const p = skirt[i]!, q = skirt[i + 1]!;
    const k = Math.min(1, Math.max(0, (y - p[0]) / (q[0] - p[0])));
    return [p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
  };
  const onSkirt = (th: number, y: number, off: number): P3 => {
    const [a, b] = skirtAt(y);
    const s = Math.sin(th), c = Math.cos(th);
    const k = Math.pow(Math.pow(Math.abs(s), 2.8) + Math.pow(Math.abs(c), 2.8), -1 / 2.8);
    return [s * k * (a + off), y, c * k * (b + off)];
  };
  const tiers: [number, number, number][] = [[0.475, 0.205, 22], [0.625, 0.2, 21], [0.775, 0.2, 19], [0.93, 0.2, 18]];
  const tuftA = tuft(0.205, 0.062, 0.45);
  const tuftB = tuft(0.18, 0.054, 0.45);
  tiers.forEach(([y, , n], t) => {
    for (let i = 0; i < n; i++) {
      const th = ((i + (t % 2) * 0.5) / n) * Math.PI * 2;
      const mesh = m.add(up, i % 3 === 1 ? tuftB : tuftA, t % 2 ? KL_FLEECE_DK : KL_FLEECE, ...onSkirt(th, y, 0.012));
      mesh.rotation.set(-0.2 - (i % 2) * 0.05, th, ((i * 7) % 5 - 2) * 0.04, 'YXZ');
    }
  });
  // pas pleciony w kolorze gracza, węzeł, końce z frędzlami (przód i tył)
  m.add(up, loft([[0.915, 0.33, 0.232], [0.965, 0.332, 0.234], [1.02, 0.302, 0.21]], { n: 32, exp: 3 }), OWNER);
  m.add(up, loft([[0.955, 0.341, 0.243], [0.973, 0.341, 0.243]], { n: 32, exp: 3, t: 0.012 }), OWNER_DK);
  for (const [x, z, side] of [[-0.09, 0.245, 1], [0.05, -0.245, -1]] as [number, number, number][]) {
    m.add(up, rbox(0.11, 0.09, 0.055, 0.025), OWNER, x, 0.965, z);
    for (const d of [-1, 1]) {
      m.add(up, sweep([[x + d * 0.025, 0.94, z], [x + d * 0.05, 0.8, z + side * 0.065], [x + d * 0.075, 0.66, z + side * 0.085]], { w: 0.033, t: 0.013, rad: 6, nrm: [0, 0, side], taper: [0.8, 1, 1.1] }), OWNER);
      for (let i = -1; i <= 1; i++) m.rod(up, new THREE.Vector3(x + d * 0.075 + i * 0.022, 0.665, z + side * 0.085), new THREE.Vector3(x + d * 0.08 + i * 0.03, 0.58, z + side * 0.09), 0.009, 0.004, OWNER_DK, 5);
    }
  }

  // ── narzuta z runa barwionego przez lewy bark + frędzle + szpila ──
  const drape: P3[] = [onTorso(TORSO_SU, -0.04, 1.02, 1, 0.034), onTorso(TORSO_SU, 0.11, 1.15, 1, 0.036), onTorso(TORSO_SU, 0.2, 1.3, 1, 0.038), [0.25, 1.425, 0.06], [0.25, 1.425, -0.07], onTorso(TORSO_SU, 0.19, 1.29, -1, 0.04), onTorso(TORSO_SU, 0.1, 1.15, -1, 0.038), onTorso(TORSO_SU, -0.04, 1.02, -1, 0.036)];
  m.add(up, sweep(drape, { w: 0.098, t: 0.024, seg: 28, rad: 8, c: [0.02, 1.16, 0], taper: [0.7, 0.95, 1.1, 1.2, 1.2, 1.1, 0.95, 0.7] }), KL_WOOL_DYED);
  m.add(up, ell(0.15, 0.092, 0.16, 14, 9), KL_WOOL_DYED, 0.385, 1.345, 0);
  for (let i = 0; i < 14; i++) {
    const th = (i / 14) * Math.PI * 2;
    const mesh = m.add(up, tuft(0.115, 0.036, 0.5), i % 2 ? KL_WOOL_DYED_D : KL_WOOL_DYED, 0.385 + Math.sin(th) * 0.138, 1.338, Math.cos(th) * 0.146);
    mesh.rotation.set(-0.12, th, 0, 'YXZ');
  }
  for (const side of [1, -1] as const) {
    for (let i = 0; i < 6; i++) {
      const k = i / 5;
      const x = -0.07 + 0.2 * k, y = 1.0 + 0.27 * k;
      const mesh = m.add(up, tuft(0.1, 0.032, 0.45), KL_WOOL_DYED_D, ...onTorso(TORSO_SU, x, y, side, 0.04));
      mesh.rotation.set(0, side > 0 ? 0 : Math.PI, -0.55 * side);
    }
  }
  const pin = onTorso(TORSO_SU, 0.17, 1.27, 1, 0.075);
  m.add(up, sweep([[pin[0] - 0.09, pin[1] + 0.035, pin[2] - 0.01], [pin[0], pin[1], pin[2] + 0.008], [pin[0] + 0.09, pin[1] - 0.035, pin[2] - 0.02]], { w: 0.018, rad: 6, seg: 8, taper: [0.3, 1, 1.4] }), KL_BONE);
  // sznurek z tarczką muszlową i paciorkami lapisu
  const cord: P3[] = [];
  for (let i = 0; i <= 8; i++) {
    const k = (i / 8) * 2 - 1;
    cord.push(onTorso(TORSO_SU, k * 0.19, 1.24 + 0.135 * k * k, 1, 0.016 + 0.024 * Math.max(0, k)));
  }
  m.add(up, sweep(cord, { w: 0.01, rad: 5, seg: 20 }), KL_LEATHER_DK);
  for (const x of [-0.11, -0.055, 0.055]) m.add(up, ell(0.022, 0.022, 0.018, 8, 6), KL_LAPIS, ...onTorso(TORSO_SU, x, 1.24 + 0.135 * (x / 0.19) * (x / 0.19), 1, 0.026));
  m.add(up, ell(0.052, 0.052, 0.018, 16, 8), KL_SHELL, ...onTorso(TORSO_SU, 0, 1.208, 1, 0.022));
  m.add(up, ell(0.02, 0.02, 0.012, 8, 6), KL_BEAD_RED, ...onTorso(TORSO_SU, 0, 1.208, 1, 0.042));

  quiver(m, up, TORSO_SU);

  // ── głowa: ogolona czaszka, wielkie oczy, zrośnięte brwi, przepaska ──
  const h = head(m, skin);
  face(m, h, { skin, skinDk, lip: 0xa85a40, iris: KL_LAPIS, line: KL_KOHL, brow: 0x1c130d, eye: 1.2, browW: 0.024, joined: true, smile: 0 });
  // krągła, ogolona czaszka (kopuła nad klockiem głowy)
  shavedDome(m, h, KL_STUBBLE);
  m.add(h, loft([[0.122, 0.327, 0.297], [0.205, 0.322, 0.292]], { n: 44, exp: 4 }), OWNER);
  m.add(h, loft([[0.155, 0.333, 0.303], [0.172, 0.332, 0.302]], { n: 44, exp: 4, t: 0.012 }), OWNER_DK);
  m.add(h, rbox(0.105, 0.08, 0.06, 0.025), OWNER, 0, 0.16, -0.32);
  for (const s of [-1, 1]) m.add(h, sweep([[s * 0.02, 0.155, -0.325], [s * 0.07, 0.05, -0.355], [s * 0.085, -0.09, -0.335], [s * 0.125, -0.2, -0.345]], { w: 0.031, t: 0.01, seg: 12, rad: 6, nrm: [0, 0, -1], taper: [0.7, 1, 1.1] }), OWNER);
  for (const s of [-1, 1]) {
    m.add(h, torus(0.028, 0.01, 6, 14), KL_SHELL, s * 0.35, -0.085, 0, 0, Math.PI / 2);
  }

  const a = drawArms(m, skin, skinDk);
  band(m, a.upR[0], a.upR[1], 0.62, KL_LEATHER_DK, 0.103, 0.018);
  bracer(m, a.left.fore, a.left.len);
  for (const y of [0.64, 0.74]) m.add(a.right.fore, torus(0.093, 0.013, 5, 18), KL_LEATHER, 0, a.right.len * y, 0, Math.PI / 2);

  bow(m, [[-0.76, -0.25], [-0.6, -0.135], [-0.38, -0.045], [-0.18, -0.008], [0, 0], [0.18, -0.008], [0.38, -0.045], [0.6, -0.135], [0.76, -0.25]], 0.046);
  nockedArrow(m, 'leaf');
  return m.finish('sumeryjski');
}

/** Zwolnienie singletonów modułu (konwencja disposeUnitGeometries z units.ts). */
export function disposeKamienLucznicyOpus5Geometries(): void {
  CACHE.dispose();
}

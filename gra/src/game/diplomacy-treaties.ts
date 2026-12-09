/**
 * diplomacy-treaties.ts — aktywne traktaty v1.1 (lane CYW).
 * SILNIK trzyma tablicę ActiveDeal[] + save/load; EKO tick płatności osobno.
 */
import { RodzajTraktatu } from '../types/diplomacy';
import type { BasketItem } from './diplomacy-pn-engine';

export type TreatyKind = RodzajTraktatu | 'sojusz_defensywny' | 'sojusz_pelny';

/** Payload trwałej umowy handlowej (dostęp do surowców/złóż). */
export interface HandelDealPayload {
  giveItems?: BasketItem[];
  receiveItems?: BasketItem[];
}

/**
 * HANDEL-SUROWCE-CYKL (2026-07-24) — pojedynczy przepływ surowiec→zapłata CO TURĘ
 * w ramach traktatu UmowaHandlowa (tryb „Wymiana przez X tur", odrębny od
 * jednorazowego transferu w HandelDealPayload/oneShotTrade). ownerId-agnostyczny:
 * sellerOwnerId/buyerOwnerId mogą być gracz (0) LUB dowolne AI w dowolnej
 * kombinacji (gracz→AI, AI→gracz, AI→AI) — silnik (main.ts tickCyclicResourceTradeDeals)
 * nie rozróżnia stron.
 */
export interface HandelSurowiecCyklicznyItem {
  /** Klucz ASCII surowca (cities.ts City.surowce / diplomacy-value-catalog cennik). */
  surowiecKey: string;
  /**
   * Ile SZTUK surowca płynie sprzedawca→kupujący co turę. R-DYP-PAKIET-USUN (2026-08-08):
   * nazwa pola zostaje (zbyt wiele miejsc odwołania), ale wartość to dziś sztuki wprost,
   * nie krotność diplomacyHandelSurowcePakietWielkosc().
   */
  pakietyPerTura: number;
  /**
   * R-WEB-DIPLO-TRADE-PRICE-ERA-MULT-Q1 r4 (obrona, zarzut Evaluatora 1): epoka UMOWY zamrożona
   * przy zawarciu (wyższa z epok stron, jak w buildHandelSurowiecCykliczny). Późniejszy awans
   * gracza/AI NIE zmienia bloku tej umowy (inaczej 10 szt. z Kamienia byłyby po awansie
   * trwale obcinane do 0). Brak pola = zapis sprzed r4: epoka liczona z pary właścicieli.
   */
  epokaUmowy?: 1 | 2 | 3;
  /** Dawca surowca (traci zapas z magazynu miast). */
  sellerOwnerId: number;
  /** Biorca surowca (zyskuje zapas), płaci zaplataPerTura sprzedawcy. */
  buyerOwnerId: number;
  /** Forma zapłaty biorcy → dawcy (brak = wymiana bez zapłaty, np. barter surowiec-za-surowiec). */
  zaplataTyp?: 'zloto' | 'praca';
  zaplataPerTura?: number;
  /**
   * N6/atomowość (WIARYGODNOSC-SPECYFIKACJA.md §2, C-HANDEL-1/2/3) — kolejne tury
   * Z RZĘDU, w których SPRZEDAWCA (sellerOwnerId) nie miał zapasu na pełną dostawę
   * tej pozycji. Reset do 0 po każdej udanej dostawie; przy osiągnięciu progu
   * (DIPLOMACY_PARAMS.wiarygodnoscN6ProgTurZRzedu) nalicza się kara N6 dawcy i licznik
   * wraca do 0 (może się powtórzyć).
   */
  sellerNiedostarczylTuryZRzedu?: number;
  /**
   * N6/atomowość — kolejne tury Z RZĘDU, w których KUPUJĄCY (buyerOwnerId) nie miał
   * środków na zapłatę MIMO że sprzedawca był gotów dostarczyć (dostawa i tak NIE
   * następuje — atomowość, C-HANDEL-3). Nie dotyczy barteru (tam liczy się wyłącznie
   * `sellerNiedostarczylTuryZRzedu` obu sprzężonych pozycji).
   */
  buyerNieZaplacilTuryZRzedu?: number;
  /**
   * R-WEB-DIPLO-ACTIVE-TREATIES-RESOURCE-DEALS-Q1 — wynik OSTATNIEJ tury rozliczenia tej
   * pozycji (tylko do wyświetlania w kolumnie „Aktywne traktaty"; nie wpływa na zasady
   * ani liczby). `ok` = dostawa (i zapłata) doszła do skutku; `powod` (gdy !ok) = kto
   * zawinił: sprzedawca (brak surowca), kupujący (brak środków na zapłatę) albo partner
   * barteru (atomowość — druga pozycja pary nie miała zapasu).
   */
  ostatniaDostawa?: {
    tura: number;
    ok: boolean;
    powod?: 'sprzedawca' | 'kupujacy' | 'partner';
  };
}

/**
 * R-DYPLO-WSPOLNA-WALKA-BARB-KARENCJA-Q1 (GOAL 2) — okres karencji PO wygaśnięciu lub
 * jednostronnym usunięciu traktatu WspolnaWalkaBarbarzyncy: para nadal ma prawo
 * przemarszu wojskowego (bez kary Zaufania) przez `BARBARIAN_COOPERATION_TURNS`
 * (`diplomacy-barbarian-cooperation.ts`) tur, choć współpraca bojowa już nie działa.
 *
 * ŚWIADOMIE osobna, ZEWNĘTRZNA struktura, NIE pole na `ActiveDeal`/`activeDeals` —
 * traktat w tym oknie już NIE ISTNIEJE jako umowa (dispatch GOAL 2 wprost to dopuszcza).
 * Rozważona i ODRZUCONA alternatywa: zostawić w `activeDeals` „kikut" traktatu z
 * przedłużonym `wygasaTura`. Powody odrzucenia (patrz raport rundy 1):
 * (1) złamałoby istniejący, chroniony test `diplomacy-barbarian-cooperation-test.cjs`
 * (`expireTreaties(deal, 3).length === 0` — asercja, że umowa naprawdę znika z
 * `activeDeals` na granicy tury 3, GOAL 4 zabrania nawet zmiany LICZBY); (2) `main.ts`
 * (`activeTreatiesForPair`) buduje panel „Aktywne traktaty" WPROST z `activeDeals` —
 * kikut pokazywałby się tam jako wciąż w pełni aktywny, klikalny traktat (przycisk
 * „Zerwij" zadziałałby na nim PONOWNIE, drugi raz naliczając karę zerwania).
 *
 * Klucz pary jest KANONICZNY (`pairKey`, jak `ActiveDeal.strony`) — kolejność argumentów
 * przy zapisie/odczycie nie ma znaczenia.
 */
export interface BarbarianCooperationGraceEntry {
  strony: [number, number];
  /** Ostatnia tura karencji WŁĄCZNIE — od tej tury+1 kara wraca do naliczania normalnie. */
  graceUntilTurn: number;
}

export type BarbarianCooperationGraceState = readonly BarbarianCooperationGraceEntry[];

/**
 * Zapisuje/odświeża wpis karencji dla pary (a,b) do `graceUntilTurn` włącznie. Wywołujący
 * (dziś main.ts — WYMAGA wpięcia w `runDiplomacyTurnTick`/`breakTreatyVoluntarily`, poza
 * allowlistą tej rundy, patrz raport) sam wylicza `graceUntilTurn` — ta funkcja NIE zna
 * `BARBARIAN_COOPERATION_TURNS` celowo (uniknięcie importu cyklicznego z
 * `diplomacy-barbarian-cooperation.ts`, które importuje STĄD `hasBarbarianCooperationTreaty`).
 */
export function recordBarbarianCooperationGrace(
  state: BarbarianCooperationGraceState,
  a: number,
  b: number,
  graceUntilTurn: number,
): BarbarianCooperationGraceEntry[] {
  const [p0, p1] = pairKey(a, b);
  const without = state.filter(e => !(e.strony[0] === p0 && e.strony[1] === p1));
  return [...without, { strony: [p0, p1], graceUntilTurn }];
}

/** Analogon `expireTreaties` dla stanu karencji — usuwa wpisy, których okno minęło. */
export function pruneExpiredBarbarianCooperationGrace(
  state: BarbarianCooperationGraceState,
  turn: number,
): BarbarianCooperationGraceEntry[] {
  return state.filter(e => e.graceUntilTurn >= turn);
}

/** Czy para (a,b) jest DZIŚ (w turze `turn`) w oknie karencji po WspolnaWalkaBarbarzyncy. */
export function isBarbarianCooperationGraceActive(
  state: BarbarianCooperationGraceState,
  a: number,
  b: number,
  turn: number,
): boolean {
  const [p0, p1] = pairKey(a, b);
  return state.some(e => e.strony[0] === p0 && e.strony[1] === p1 && e.graceUntilTurn >= turn);
}

/** Aktywny traktat między dwoma ownerId (gra używa number). */
export interface ActiveDeal {
  id: string;
  rodzaj: TreatyKind;
  /** [mniejszy ownerId, większy ownerId] — para kanoniczna */
  strony: [number, number];
  wygasaTura: number | null;
  /**
   * FAZA 2 (Makieta DYPLOMACJA v1.1, KROK 3 pkt 2+3) — tura zawarcia, do wyliczenia
   * „od ilu tur" w banerze statusu formalnego i w kolumnie Aktywne traktaty.
   * Opcjonalne — legacy save'y i sojusze zawierane poza `buildDeal` mogą go nie mieć.
   */
  zawartaTura?: number;
  /** T1A: trybut / wasal — kwota co turę ze skarbca płatnika */
  ekonomia?: {
    payerOwnerId: number;
    receiverOwnerId: number;
    pieniadzePerTura?: number;
  };
  /** T3A: handel jednorazowy — już rozliczony po akceptacji */
  handelJednorazowy?: boolean;
  /** Trwała wymiana dostępu do surowców/złóż (UmowaHandlowa). */
  handelPayload?: HandelDealPayload;
  /**
   * HANDEL-SUROWCE-CYKL: przepływy surowiec→zapłata CO TURĘ, aktywne dopóki deal
   * nie wygaśnie (wygasaTura) / nie zostanie zerwany wojną (BREAK_ON_WAR już
   * obejmuje UmowaHandlowa). SILNIK (main.ts tickCyclicResourceTradeDeals) tika
   * po expireTreaties w runDiplomacyTurnTick — po wygaśnięciu deal znika z
   * activeDeals razem z tym polem (brak osobnego cleanupu).
   */
  handelSurowiecCykliczny?: HandelSurowiecCyklicznyItem[];
  /**
   * WIARYGODNOSC-SPECYFIKACJA.md §3 tabela B (P3 finisz) — true od PIERWSZEGO
   * niedostarczenia (czyjejkolwiek winy, sprzedawca LUB kupujący) w tym dealu;
   * P3 ("100% dostaw AŻ DO KOŃCA") wymaga, żeby to pole pozostało falsy przez
   * całe życie umowy. Dotyczy WYŁĄCZNIE dealów z handelSurowiecCykliczny.
   */
  handelCyklicznyKiedykolwiekNiedostarczono?: boolean;
  /** R-DYPLO-WSPOLNA-WALKA-BARB-PRZEMARSZ-Q1: zakres wspólnej walki z barbarzyńcami. */
  wspolnaWalkaBarbarzyncy?: boolean;
}

export type AllianceEvent =
  | { type: 'attacked'; victimOwnerId: number; aggressorOwnerId: number }
  | { type: 'declared_war'; declarerOwnerId: number; targetOwnerId: number };

export interface AllianceObligation {
  /** Sojusznicy, którzy muszą wypowiedzieć wojnę temu ownerId. */
  mustDeclareWarOn: number;
  /** ownerIds zobowiązani do wojny (bez declarera/atkującego). */
  obligatedAllies: number[];
  /** Jeśli któryś sojusznik nie dołączy — zrywamy te traktaty. */
  treatyIdsToBreakOnRefusal: string[];
  /**
   * ALLY1B (Q114=B): true, gdy obowiązek wynika z sojuszu PEŁNEGO (sojusz_pelny). Dla sojuszy
   * pełnych wejście sojusznika do wojny jest automatyczne (bez heurystyki odmowy N4);
   * sojusz obronny (false/brak) zachowuje dotychczasowe zasady.
   */
  sojuszPelny?: boolean;
}

function pairKey(a: number, b: number): [number, number] {
  return a < b ? [a, b] : [b, a];
}

function sideOf(deal: ActiveDeal, ownerId: number): boolean {
  return deal.strony[0] === ownerId || deal.strony[1] === ownerId;
}

function allyOf(deal: ActiveDeal, ownerId: number): number | null {
  if (deal.strony[0] === ownerId) return deal.strony[1];
  if (deal.strony[1] === ownerId) return deal.strony[0];
  return null;
}

export function isAllianceKind(rodzaj: TreatyKind): boolean {
  return (
    rodzaj === RodzajTraktatu.SojuszWojskowy
    || rodzaj === 'sojusz_defensywny'
    || rodzaj === 'sojusz_pelny'
  );
}

/** Normalizuje legacy sojusz_wojskowy → pełny. */
export function normalizeTreatyKind(rodzaj: TreatyKind): TreatyKind {
  if (rodzaj === RodzajTraktatu.SojuszWojskowy) return 'sojusz_pelny';
  return rodzaj;
}

/** Czy deal niesie trwałą wymianę surowców (koszyk / cykliczna) — nie szlaki. */
export function dealHasExchangePayload(deal: ActiveDeal): boolean {
  const hp = deal.handelPayload;
  if ((hp?.giveItems?.length ?? 0) > 0 || (hp?.receiveItems?.length ?? 0) > 0) return true;
  return (deal.handelSurowiecCykliczny?.length ?? 0) > 0;
}

/** HANDEL-SPLIT-Q1=B: migracja legacy `umowa_handlowa` → szlaki lub wymiana. */
export function migrateLegacyHandelRodzaj(deal: ActiveDeal): TreatyKind {
  const k = normalizeTreatyKind(deal.rodzaj);
  if (k !== RodzajTraktatu.UmowaHandlowa) return k;
  return dealHasExchangePayload(deal) ? RodzajTraktatu.UmowaWymiany : RodzajTraktatu.UmowaSzlakow;
}

/** Po save/load — normalizuje legacy rodzaje traktatów (v1.1 migracja). */
export function hydrateActiveDeals(deals: readonly ActiveDeal[]): ActiveDeal[] {
  return deals.map(d => ({
    ...d,
    rodzaj: migrateLegacyHandelRodzaj(d),
    strony: pairKey(d.strony[0], d.strony[1]),
  }));
}

/** Aktywny traktat szlaków (szlaki handlowe, +1 Zaufanie/turę). */
export function hasSzlakowTreaty(state: ActiveDeal[], a: number, b: number): boolean {
  return dealsForPair(state, a, b).some(d => normalizeTreatyKind(d.rodzaj) === RodzajTraktatu.UmowaSzlakow);
}

/** Aktywna umowa wymiany surowców (koszyk / cykliczna). */
export function hasWymianaTreaty(state: ActiveDeal[], a: number, b: number): boolean {
  return dealsForPair(state, a, b).some(d => normalizeTreatyKind(d.rodzaj) === RodzajTraktatu.UmowaWymiany);
}

/**
 * T2: przy wypowiedzeniu wojny A→B łączy zobowiązania pełnego sojuszu (sojusznicy A)
 * i defensywnego (sojusznicy B). SILNIK woła zamiast samego `declared_war`.
 */
export function allianceObligationsForWarDeclaration(
  state: ActiveDeal[],
  declarerOwnerId: number,
  targetOwnerId: number,
): AllianceObligation[] {
  return [
    ...allianceObligations(state, {
      type: 'declared_war',
      declarerOwnerId,
      targetOwnerId,
    }),
    ...allianceObligations(state, {
      type: 'attacked',
      victimOwnerId: targetOwnerId,
      aggressorOwnerId: declarerOwnerId,
    }),
  ];
}

/**
 * D-WIAR-KASKADA-Q1=B: sojusznik ofiary wchodzący w obronę musi wypowiedzieć wojnę
 * agresorowi (`mustDeclareWarOn === attackerId`). Taki wymuszony join nie nalicza N2
 * (−18/−25 W) za zerwanie NAP/sojuszu z agresorem — traktaty nadal się zrywają.
 */
export function isDefensiveAllianceWarObligation(
  mustDeclareWarOn: number,
  attackerId: number,
): boolean {
  return mustDeclareWarOn === attackerId;
}

export function addTreaty(state: ActiveDeal[], deal: ActiveDeal): ActiveDeal[] {
  const k = normalizeTreatyKind(deal.rodzaj);
  const next: ActiveDeal = { ...deal, rodzaj: k, strony: pairKey(deal.strony[0], deal.strony[1]) };
  const withoutSame = state.filter(d => d.id !== next.id);
  return [...withoutSame, next];
}

export function removeTreaty(state: ActiveDeal[], id: string): ActiveDeal[] {
  return state.filter(d => d.id !== id);
}

export function expireTreaties(state: ActiveDeal[], turn: number): ActiveDeal[] {
  return state.filter(d => d.wygasaTura === null || d.wygasaTura > turn);
}

export function hasTreaty(
  state: ActiveDeal[],
  a: number,
  b: number,
  rodzaj?: TreatyKind,
): boolean {
  const [p0, p1] = pairKey(a, b);
  return state.some(d => {
    if (d.strony[0] !== p0 || d.strony[1] !== p1) return false;
    if (rodzaj === undefined) return true;
    return normalizeTreatyKind(d.rodzaj) === normalizeTreatyKind(rodzaj);
  });
}

/**
 * T2 Maciej 2026-06-30: defensywny vs pełny + zryw gdy sojusznik nie wchodzi do wojny.
 */
export function allianceObligations(
  state: ActiveDeal[],
  event: AllianceEvent,
): AllianceObligation[] {
  const out: AllianceObligation[] = [];

  for (const deal of state) {
    if (!isAllianceKind(deal.rodzaj)) continue;
    const kind = normalizeTreatyKind(deal.rodzaj);

    if (event.type === 'attacked') {
      const { victimOwnerId, aggressorOwnerId } = event;
      if (!sideOf(deal, victimOwnerId)) continue;
      if (kind !== 'sojusz_defensywny' && kind !== 'sojusz_pelny') continue;
      const ally = allyOf(deal, victimOwnerId);
      if (ally === null) continue;
      out.push({
        mustDeclareWarOn: aggressorOwnerId,
        obligatedAllies: [ally],
        treatyIdsToBreakOnRefusal: [deal.id],
        sojuszPelny: kind === 'sojusz_pelny',
      });
    }

    if (event.type === 'declared_war') {
      const { declarerOwnerId, targetOwnerId } = event;
      if (!sideOf(deal, declarerOwnerId)) continue;
      if (kind !== 'sojusz_pelny') continue;
      const ally = allyOf(deal, declarerOwnerId);
      if (ally === null) continue;
      out.push({
        mustDeclareWarOn: targetOwnerId,
        obligatedAllies: [ally],
        treatyIdsToBreakOnRefusal: [deal.id],
        sojuszPelny: true,
      });
    }
  }

  return out;
}

/** Sojusznicy, którzy faktycznie wypowiedzieli wojnę — reszta łamie traktat. */
export function treatiesBrokenByRefusal(
  obligations: AllianceObligation[],
  joinedWarOwnerIds: readonly number[],
): string[] {
  const joined = new Set(joinedWarOwnerIds);
  const broken = new Set<string>();
  for (const ob of obligations) {
    for (const ally of ob.obligatedAllies) {
      if (!joined.has(ally)) {
        for (const tid of ob.treatyIdsToBreakOnRefusal) broken.add(tid);
      }
    }
  }
  return [...broken];
}

export function dealsForPair(state: ActiveDeal[], a: number, b: number): ActiveDeal[] {
  const [p0, p1] = pairKey(a, b);
  return state.filter(d => d.strony[0] === p0 && d.strony[1] === p1);
}

/** Formalny rodzaj sojuszu między parą (wojskowy > obronny). */
export function allianceFormalKindBetween(
  state: ActiveDeal[],
  a: number,
  b: number,
): 'wojskowy' | 'obronny' | null {
  const pair = dealsForPair(state, a, b);
  if (pair.some(d => normalizeTreatyKind(d.rodzaj) === 'sojusz_pelny')) return 'wojskowy';
  if (pair.some(d => normalizeTreatyKind(d.rodzaj) === 'sojusz_defensywny')) return 'obronny';
  return null;
}

/**
 * ALLYCLEAN (odp. 7A, 2026-11-26): status relacji pary = „sojusz” bez żadnej umowy sojuszu
 * między nimi w `state` to status nieaktualny — po zniknięciu umowy relacja wraca do pokoju.
 * Czysta funkcja; wywołuje ją main.ts (reconcileAllianceStatusAfterDeals) po każdej ścieżce
 * usunięcia traktatu.
 */
export function isStaleAllianceStatus(
  state: readonly ActiveDeal[],
  a: number,
  b: number,
  status: string,
  exempt = false,
): boolean {
  if (status !== 'sojusz') return false;
  // exempt = para bez umowy z założenia (major AI ↔ same-civ city-state, MP-DIPLO-Q1=A):
  // jej status „sojusz” jest utrzymywany przez maintainAiMajorSameCivRelation, nie przez umowę.
  if (exempt) return false;
  return !dealsForPair(state as ActiveDeal[], a, b)
    .some(d => isAllianceKind(normalizeTreatyKind(d.rodzaj)));
}

/**
 * ALLYCLEAN: pary (a,b) z owners (a<b), których status „sojusz” jest nieaktualny i trzeba je
 * przestawić na „pokoj”. Czysta funkcja — main.ts (reconcileAllianceStatusAfterDeals) tylko
 * stosuje wynik. `isExempt` wyłącza pary bez umowy z założenia (same-civ major ↔ MP).
 */
export function alliancePairsToReset(
  state: readonly ActiveDeal[],
  owners: readonly number[],
  getStatus: (a: number, b: number) => string,
  isExempt: (a: number, b: number) => boolean = () => false,
): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < owners.length; i++) {
    const a = owners[i];
    if (a === undefined) continue;
    for (const b of owners.slice(i + 1)) {
      if (isStaleAllianceStatus(state, a, b, getStatus(a, b), isExempt(a, b))) out.push([a, b]);
    }
  }
  return out;
}

/** Traktaty zerwane przez wypowiedzenie wojny / atak (NAP, sojusze, granice). */
const BREAK_ON_WAR: ReadonlySet<TreatyKind> = new Set([
  RodzajTraktatu.PaktNieagresji,
  RodzajTraktatu.SojuszWojskowy,
  'sojusz_defensywny',
  'sojusz_pelny',
  RodzajTraktatu.OtwartGranice,
  RodzajTraktatu.PrawoWojskowePrzemarszu,
  RodzajTraktatu.WspolnaWalkaBarbarzyncy,
  RodzajTraktatu.UmowaHandlowa,
  RodzajTraktatu.UmowaSzlakow,
  RodzajTraktatu.UmowaWymiany,
]);

/** Czy para ma aktywną umowę wspólnej walki z barbarzyńcami. */
export function hasBarbarianCooperationTreaty(
  state: readonly ActiveDeal[],
  a: number,
  b: number,
): boolean {
  return dealsForPair([...state], a, b).some(d =>
    normalizeTreatyKind(d.rodzaj) === RodzajTraktatu.WspolnaWalkaBarbarzyncy
      || d.wspolnaWalkaBarbarzyncy === true,
  );
}

export function treatiesBrokenByWar(
  state: ActiveDeal[],
  a: number,
  b: number,
): string[] {
  const pair = dealsForPair(state, a, b);
  return pair.filter(d => BREAK_ON_WAR.has(normalizeTreatyKind(d.rodzaj))).map(d => d.id);
}

export function removeTreatiesById(state: ActiveDeal[], ids: readonly string[]): ActiveDeal[] {
  if (!ids.length) return state;
  const drop = new Set(ids);
  return state.filter(d => !drop.has(d.id));
}

/** Aktywne trybuty/wasale z ekonomią per-tura (T1A — tick w EKO). */
export function tributeDeals(state: ActiveDeal[]): ActiveDeal[] {
  return state.filter(
    d => d.ekonomia?.pieniadzePerTura != null && d.ekonomia.pieniadzePerTura > 0,
  );
}

/** Wzajemnie wykluczające tiery per-turowego Zaufania (Maciej 2026-07-21). */
export type PokojTrustTier = 'sojusz' | 'nap' | 'pokoj';

/** Sojusz > NAP > pokojowy kontakt (wymaga braku wojny + kontaktu dla tieru pokoj). */
export function resolvePokojTrustTier(
  state: readonly ActiveDeal[],
  ownerA: number,
  ownerB: number,
  opts: { contactEstablished: boolean; atWar: boolean },
): PokojTrustTier | undefined {
  if (opts.atWar) return undefined;
  const [p0, p1] = pairKey(ownerA, ownerB);
  const pairDeals = state.filter(d => d.strony[0] === p0 && d.strony[1] === p1);
  if (pairDeals.some(d => isAllianceKind(normalizeTreatyKind(d.rodzaj)))) {
    return 'sojusz';
  }
  if (pairDeals.some(d => normalizeTreatyKind(d.rodzaj) === RodzajTraktatu.PaktNieagresji)) {
    return 'nap';
  }
  if (opts.contactEstablished) return 'pokoj';
  return undefined;
}

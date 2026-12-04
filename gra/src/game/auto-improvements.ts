/**
 * auto-improvements.ts
 * Wspólny picker auto-ulepszeń terenu (gracz + AI).
 * Kwalifikacja heksów = buildImprovementQualifier (map/improvement-build.ts).
 * PURE — bez DOM, bez THREE.
 *
 * STAN ZASAD (R-WEB-STALE-RULES-CLEANUP-Q1, 2026-11-01; rejestr decyzji właściciela
 * `dyspozycje/DECYZJE-WLASCICIELA-20261031-AUTOULEPSZENIA-FORTY.md`) — komentarze poniżej, które
 * mówią inaczej, są historią:
 *  • #24: % budżetu Pracy = TWARDY SUFIT TYLKO DLA GRACZA (bez mnożników/bonusów/wyjątków; koszt ponad
 *    budżet = nie budujemy, Praca się kumuluje); AI i państwa-miasta: 100% puli. ODWOŁUJE #5 (trzoda/
 *    irygacja „poza limitem %”);
 *  • #10: AI bez limitu 1 budowa/miasto; limit etapu „max 3 na etap” zdjęty (S3-2=C);
 *    2026-11-03 (R-WEB-AUTO-IMPROVE-REMOVE-ITEM-CAP-Q1): parametr limitu liczby sztuk USUNIĘTY z pickera całkowicie;
 *  • #25: niedobór bez limitu liczby ulepszeń brakującego surowca („1 na 10 obywateli” nieaktualne dla
 *    K2/K3); tartak/obóz nigdy na heksie rzeka+las; #8: tartak tylko przy niedoborze drewna;
 *  • #12: centrum miasta = zwykły heks (nie jest już wyłączone z automatu);
 *  • #11/#13: niedobór otwiera TYLKO ulepszenia brakującego surowca; drogi na końcu.
 */

import type { GameMap } from '../types/map';
import { Nakladka, TerenBazowy } from '../types/hex';
import type { ImprovementKey } from '../render/improvements';
import type { TerritoryNode } from '../map/territory';
import { axialDistance, cityTerritoryRadius, territoryOwnerAt } from '../map/territory';
import {
  buildImprovementQualifier,
  hexHasDepositReserve,
  isFarmBaseTerrain,
  type ImprovementBuildState,
  isHexNearRiver,
} from '../map/improvement-build';
import { hexKeysWithinRadius } from './okolica';
import { planRoadNetwork } from './road-network-plan';
import aiTerritoryRaceParamsJson from '../../data/ai-territory-race-params.json';

/**
 * R-WEB-AI-TERRITORY-RACE-FORTS-IMPL-Q1 (decyzje wlasciciela 2026-11-19, AI only): parametry wyscigu o teren.
 * Wartosci w gra/data/ai-territory-race-params.json; cofniecie do stanu sprzed tematu: 1 / 1 / 0 (brak udzialu).
 */
export const AI_TERRITORY_RACE = {
  fortMinNoweHeksy: aiTerritoryRaceParamsJson.fortMinNoweHeksy,
  posterunekMinNoweHeksy: aiTerritoryRaceParamsJson.posterunekMinNoweHeksy,
  fortyUdzialPuliPracy: aiTerritoryRaceParamsJson.fortyUdzialPuliPracy,
  fortyOknoOd: aiTerritoryRaceParamsJson.fortyOknoOd,
  fortyOknoDo: aiTerritoryRaceParamsJson.fortyOknoDo,
} as const;

/** Okno tur (włącznie), w którym forty/posterunki AI mają osobny udział puli Pracy. */
export function aiTerritoryRaceWindowActive(turn: number): boolean {
  return turn >= AI_TERRITORY_RACE.fortyOknoOd && turn <= AI_TERRITORY_RACE.fortyOknoDo;
}
import { getImprovementMeta, isImprovementTechUnlocked } from './improvement-tech';
import { isImprovementAllowedForCiv, hexHasHorseDeposit } from './terrain-improvements';
import type { UlepszeniaFocus } from './cities';
import { DEFAULT_ULEPSZENIA_FOCUS } from './cities';
import { isFreshwaterReservedHex } from '../map/freshwater';

/** Minimalny kształt miasta dla pickera (gracz + AI). */
export interface AutoImprovementCity {
  id: string;
  ownerId: number;
  q: number;
  r: number;
  population: number;
  ulepszeniaFocus?: UlepszeniaFocus;
}

export interface AutoImprovementPick {
  ownerId: number;
  cityId: string;
  q: number;
  r: number;
  key: ImprovementKey;
  kosztPraca: number;
}

/**
 * Kolejność priorytetów AI / profil Zrównoważone (determinizm A=B).
 *
 * `tartak` PRZED `oboz_lowiecki` — kolejność z R-ULEPSZENIA-OBOZ-LOWIECKI-WYMAGA-TARTAKU-Q1
 * (2026-09-03). Gate tartaku zniesiony 2026-12-04 (R-WEB-OBOZ-LOWIECKI-ANY-FOREST-WITHIN-BORDERS-Q1):
 * obóz nie wymaga już tartaku na heksie, więc kolejność nie jest już wymagana; ZOSTAJE bez zmian
 * (zmiana kolejności zmieniałaby wybór ulepszeń AI poza zakresem tematu). Reszta listy bez zmian.
 */
export const AI_IMPROVEMENT_PRIORITY: readonly ImprovementKey[] = [
  'farma', 'bydlo', 'owce', 'lama', 'tarasy', 'tartak', 'oboz_lowiecki', 'lodzie_rybackie',
  // Strategic transition: build bronze inputs first (copper + tin), then iron.
  // Recruitment stock deficits still move the exact mine/converter forward when needed.
  'irygacja', 'kopalnia_miedzi', 'kopalnia_cyny', 'kopalnia_zelaza', 'kamieniolom', 'glinianka', 'stadnina',
  'warzelnia_soli', 'posterunek', 'droga', 'droga_brukowana', 'fort',
  'wyrab',
];

/**
 * R-ULEPSZENIA-OBOZ-LOWIECKI-WYMAGA-TARTAKU-Q1 (runda 2 — naprawa regresu znalezionego przez
 * Final Control w rundzie 1; wymóg tartaku od 2026-12-04 zniesiony, kolejność zostaje): `tartak` PRZED `oboz_lowiecki`, ten sam wzorzec reorderu co w
 * `AI_IMPROVEMENT_PRIORITY` wyżej. Bez tego pod profilem „Żywność" automat próbował od razu
 * `oboz_lowiecki`, zawsze przegrywał gate wymagający wcześniejszego tartaku na TYM SAMYM
 * heksie (bo tartak nigdy nie jest w tej liście w ogóle), i CICHO przestawał budować obozy
 * pod tym profilem na zawsze (0/18 zamiast 18/18 w symulacji Final Control).
 * Stan obecny: gate tartaku w `qualifies()` został zniesiony 2026-12-04 (R-WEB-OBOZ-LOWIECKI-
 * ANY-FOREST-WITHIN-BORDERS-Q1); kolejność tej listy została zachowana bez zmian.
 */
export const ULEPSZENIA_FOCUS_ZYWNOSC: readonly ImprovementKey[] = [
  'farma', 'bydlo', 'owce', 'lama', 'tarasy', 'lodzie_rybackie', 'irygacja',
];

/**
 * R-WEB-AUTOIMPROVE-STAGES-Q1 R3, ABC-A=C (właściciel 2026-10-31, K1 gracz „Żywność”): z profilu „Żywność”
 * ZNIKAJĄ `tartak` i `oboz_lowiecki` — K1 to wyłącznie farma/trzoda/irygacja/wycinka (wg etapów), zero tartaków
 * i obozów. Stała służy jako filtr bezpieczeństwa także dla ścieżek z `priorityOverride` (etap E6).
 */
const FOREST_BUILDING_KEYS: ReadonlySet<ImprovementKey> = new Set<ImprovementKey>(['tartak', 'oboz_lowiecki']);

/**
 * R3, ABC-B=B (K2/K3, jedna wspólna logika): lista „samej żywności” przy braku niedoboru = żywność K1 +
 * `oboz_lowiecki`. Tartak NIE jest żywnością i powstaje wyłącznie przy niedoborze drewna (krok „brakujący
 * surowiec”); obóz łowiecki `qualifies()` dopuszcza każdy las (bez wymogu tartaku od 2026-12-04),
 * a sam obóz nie powoduje budowy tartaku.
 */
const ULEPSZENIA_FOOD_ONLY_ZROWNOWAZONE: readonly ImprovementKey[] = [
  ...ULEPSZENIA_FOCUS_ZYWNOSC, 'oboz_lowiecki',
];

/**
 * R-ULEPSZENIA-OBOZ-LOWIECKI-WYMAGA-TARTAKU-Q1 (runda 3 — naprawa regresu znalezionego
 * przez Evaluatora rundy 2, potwierdzonego niezależnie przez Obronę rundy 2): CELOWO
 * nie `new Set(ULEPSZENIA_FOCUS_ZYWNOSC)` wprost — `tartak` jest tu ODJĘTY, mimo że
 * jest w `ULEPSZENIA_FOCUS_ZYWNOSC` (kolejność budowy, komentarz przy tej stałej wyżej).
 * Powód rozdziału: ten Set ma DRUGIEGO konsumenta poza kolejnością budowy — `main.ts`
 * (`syncImprovementDecorForHex`/`forestKeptUnderImprovement`, ~12071-12078) ma jawny,
 * zamknięty kontrakt z tematu R-ULEPSZENIA-OBOZ-LOWIECKI-LAS-ZNIKA-I-TEREN-Q1 (Final
 * Control PASS 2026-09-02): „droga/fort/posterunek/tartak/glinianka NIE są ulepszeniami
 * żywnościowymi i spłaszczają wzgórze jak dotąd". Runda 2 dopisała `tartak` do
 * `ULEPSZENIA_FOCUS_ZYWNOSC`, żeby naprawić INNY defekt (profil „Żywność" nigdy nie
 * budował `oboz_lowiecki` — wtedy gate `qualifies()` wymagał wcześniej zbudowanego `tartak`
 * na TYM SAMYM heksie; gate zniesiony 2026-12-04) — ale przez `new Set(...)` bez filtra ta zmiana PRZY OKAZJI
 * przesunęła też `tartak` do zbioru „żywnościowych" dla kontraktu widoczności lasu,
 * łamiąc go (żywy dowód: `tools/oboz-lowiecki-las-znika-render-test.cjs`, sekcja G,
 * 26/27 zamiast 27/27 na cfbff71d). Rozdzielenie dwóch znaczeń tego Setu naprawia
 * kontrakt lasu bez cofania naprawy rundy 2.
 *
 * UWAGA — weryfikacja żywa konsumenta `foodOnly` (`hexPhasePriority` niżej, ~linia 682)
 * DAŁA WYNIK PRZECIWNY do założenia dispatchu rundy 3 („dodanie tartak tam jest
 * niezależnie pożądane, zostaw jak jest"): symulacja `pickAutoImprovements`
 * (`demandDriven: true`, profil `zrownowazone`, brak deficytu → foodOnly aktywne,
 * 3 ziarna × 40 tur) daje PRZED tą zmianą tartak=123/oboz_lowiecki=123 w parach 1:1,
 * a PO tej zmianie (ten sam Set, bez filtra na konsumenta) tartak=0/oboz_lowiecki=0 —
 * dokładnie wzorzec cichego regresu z rundy 1/2 tego tematu, tym razem po stronie
 * AI CYWILIZACJI profilu zrównoważonego pod popytem. Przyczyna: `hexPhasePriority`
 * (linia 682) czyta TEN SAM eksport `ULEPSZENIA_ZYWNOSCIOWE`, więc odjęcie `tartak`
 * tu odejmuje go RÓWNIEŻ tam — te dwa znaczenia (kontrakt dekoru lasu vs. gate
 * `foodOnly`) są z tego miejsca strukturalnie nierozdzielne, bo allowlista rundy 3
 * zezwala WYŁĄCZNIE na zmianę tej definicji, nie linii 682 ani main.ts. Zgłoszone
 * jawnie w raporcie rundy 3 jako BLOKADA do decyzji Evaluatora/właściciela — NIE
 * naprawione w tej rundzie, bo naprawa (rozdzielenie konsumentów) wymaga poszerzenia
 * allowlisty poza tę definicję.
 */
export const ULEPSZENIA_ZYWNOSCIOWE: ReadonlySet<ImprovementKey> =
  new Set<ImprovementKey>(ULEPSZENIA_FOOD_ONLY_ZROWNOWAZONE);

const ULEPSZENIA_FOCUS_SUROWCE: readonly ImprovementKey[] = [
  'tartak', 'kamieniolom', 'glinianka', 'kopalnia_miedzi', 'kopalnia_zelaza', 'kopalnia_cyny',
  'stadnina', 'warzelnia_soli',
];

const ULEPSZENIA_FOCUS_INFRASTRUKTURA: readonly ImprovementKey[] = [
  'posterunek', 'droga', 'droga_brukowana', 'fort',
];

const ULEPSZENIA_FOCUS_ZROWNOWAZONE: readonly ImprovementKey[] = AI_IMPROVEMENT_PRIORITY;

/**
 * R-AI-WYRAB-PRZY-RZECE-FARMY-Q1 (runda 3, WARIANT W-B — decyzja właściciela 2026-08-27:
 * „domykaj tylko to, co daje plon"): ulepszenia o ZEROWEJ delcie `tileYield`
 * (żywność 0 / praca 0 / handel 0 / drewno 0 na KAŻDYM terenie, z rzeką i bez, pod lasem
 * i bez — zmierzone niezależnie przez Operatora i Evaluatora rundy 2,
 * `tools/ai2-strategia-plony-measure.cjs`).
 *
 * Te ulepszenia WYCHODZĄ z sekwencji domykania heksa (FAZA 1 w `pickAutoImprovements`) —
 * nie blokują uznania heksa za domknięty. NIE znikają z gry: budowane są osobno,
 * według potrzeb OBRONNYCH (FAZA 0 niżej — heksy na granicy zasięgu miasta), a dla
 * AI CYWILIZACJI dodatkowo przez niezależną od tego pickera ścieżkę ekspansyjną
 * `planExpansionFortBuilding` w `game/ai.ts` (posterunek przy własnej jednostce poza
 * zasięgiem zakładania).
 *
 * POWÓD: w wariancie W-A (runda 2) `posterunek` + `fort` zjadały 193 z 600 rozkazów
 * AI CYWILIZACJI (5 ziaren × 40 tur) i były bezpośrednią przyczyną spadku plonu
 * żywności o 16,8 % (3522 → 2929/turę).
 *
 * Zbiór jest pinowany bramką tematu (`tools/ai2-heks-po-heksie-test.cjs`, test H):
 * test liczy deltę `tileYield` dla KAŻDEGO klucza z `AI_IMPROVEMENT_PRIORITY` i wymaga,
 * żeby ten zbiór był DOKŁADNIE zbiorem kluczy o zerowej delcie — więc zmiana danych
 * plonów bez aktualizacji tej stałej czerwieni bramkę.
 */
export const ZERO_YIELD_IMPROVEMENTS: ReadonlySet<ImprovementKey> = new Set<ImprovementKey>([
  'posterunek', 'fort',
]);

/**
 * Dzielnik „1 na 10 obywateli" (dawne ECHO właściciela 2026-08-27: „jeden tartak i obóz; ale tylko
 * jeden na każde dziesięć obywateli wystarcza") — STAN AKTUALNY (właściciel 2026-10-31: „Te ustalenia
 * są już kompletnie nieaktualne"):
 *  • ZLIKWIDOWANE (właściciel 2026-11-03): pułap ulepszeń ZEROPLONOWYCH (posterunek/fort) `defenseCap =
 *    ceil(pop / 10)` — FAZA 0 ogranicza już tylko budżet Pracy i reguły położenia.
 *  • NIEAKTUALNE (zostaje wyłącznie dla profili „surowce"/„infrastruktura" i wywołań bez `demandDriven`):
 *    „minimum leśne" miasta (`ceil(pop / 10)` tartaków i obozów) jako warunek wyrębu poza rzeką
 *    (`lesneMin`). W K2 (gracz „Zrównoważone") i K3 (AI cywilizacji, państwa-miasta) NIE obowiązuje:
 *    tartak powstaje tylko przy niedoborze drewna, bez limitu liczby, a wycinka idzie wg E2/E5.
 */
export const JEDEN_NA_ILU_OBYWATELI = 10;

/** TEMAT #8: próg zachowania lasu przy wyrębie (>= N heksów lasu w promieniu miasta). */
export const WYRAB_MIN_FOREST_IN_RADIUS = 3;

/**
 * R-WEB-AUTOIMPROVE-RIVER-FOREST-CLEAR-NO-CITIZEN-Q1 (decyzja właściciela ABC odp. B + dopisek, 2026-11-05: „Wycinamy,
 * niezależnie czy jest obywatel, czy go nie ma, a później system sam przydzieli tam obywatela, bo przy rzece zawsze produkcja
 * jest najwyższa”): maksymalna liczba wycinek lasu PRZY RZECE na heksach BEZ obywatela, które JEDNO miasto może zaplanować w
 * jednym przebiegu pickera (≈ jedna tura). Wycinki na polach Z obywatelem nie podlegają limitowi. Wycinka bez obywatela biegnie
 * WYŁĄCZNIE w osobnym, OSTATNIM kroku `pickAutoImprovements` (flaga `riverClearNoCitizenPass`) z budżetu, który zostaje po
 * wszystkich innych krokach, i tylko gdy żaden wcześniejszy cel nie czeka na Pracę — dzięki temu nie zagłodzi innych ulepszeń
 * (zmierzone: wpięta w etapy E-x blokowała ścieżkę zapasową i etapy niższe — kamieniolom/irygacja/kopalnie AI spadały 40–100%).
 */
export const RIVER_CLEAR_NO_CITIZEN_MAX_PER_CITY = 2;
/**
 * Podłoga puli Pracy dla wycinki rzecznej bez obywatela: wycinka bierze WYŁĄCZNIE z nadwyżki PONAD tę wartość (≈ dwa typowe
 * ulepszenia po 20–30 Pracy), więc nigdy nie zjada bufora, z którego później idą ulepszenia niedoborowe (kamieniołom, kopalnie,
 * tartak). Zmierzone (Q1 r1, Chromium, endTurn): bez podłogi AI wydawało na ~300 wycinek ≈ 750 Pracy w 30 turach, a kamieniołom
 * AI spadał 116→7 / 74→0 (niedobór kamienia pojawia się ok. tury 22, a pula była już wyjedzona).
 */
export const RIVER_CLEAR_NO_CITIZEN_POOL_FLOOR = 60;
export const AI_RIVER_CLEAR_NO_CITIZEN_MAX_PER_CITY = 1;
export const AI_RIVER_CLEAR_NO_CITIZEN_POOL_FLOOR = 60;

/** R-AUTO-V2-Q4=B: minimalna rezerwa Pracy państwa po auto-ulepszeniu (placeholder do strojenia). */
export const AUTO_ULEPSZENIA_PRACA_RESERVE = 30;

/**
 * R-AI-WYRAB-PRZY-RZECE-FARMY-Q1 (runda 4, ZASADA 1 — budowanie napędzane popytem).
 *
 * ECHO właściciela 2026-08-27: „AI powinno budować mniej więcej wszystkie ulepszenia poza
 * żywnością, tylko w miarę potrzeby, czyli surowcowe, wtedy kiedy brakuje surowców, a nie
 * budować na zapas […]. W innych wypadkach powinna być tylko i wyłącznie inwestycja
 * w żywność."
 *
 * `deficitKeys` to `resourceDeficitKeys` silnika (`detectOwnerResourceNeeds` →
 * `main.ts::resourceDeficitKeysForOwner`). Klucz `zywnosc` jest z tego testu WYŁĄCZONY
 * ŚWIADOMIE: niedobór żywności nie jest „sygnałem do wybudowania pozostałych ulepszeń" —
 * w domyślnym trybie i tak buduje się wyłącznie żywność, więc brak żywności nie może
 * otwierać budowy surowców i infrastruktury (byłoby to odwrócenie reguły właściciela).
 * `detectOwnerResourceNeeds` dopisuje `zywnosc` do `deficitKeys`, gdy zapas żywności
 * państwa spada poniżej progu — bez tego filtru każde głodujące państwo budowałoby
 * „na zapas" wszystko.
 */
export function hasNonFoodResourceDeficit(deficitKeys?: readonly string[]): boolean {
  if (!deficitKeys?.length) return false;
  return deficitKeys.some(k => k !== 'zywnosc');
}

/**
 * R-AI-WYRAB-PRZY-RZECE-FARMY-Q1 (runda 4, ZASADA 3 — przekierowanie nadwyżki).
 * Diagnostyka jednego wywołania pickera, wypełniana W MIEJSCU, gdy wołający poda obiekt
 * w `PickAutoImprovementsOpts.surplusReport`. Nie zmienia ani jednego picku — służy
 * wyłącznie temu, żeby wołający (AI CYWILIZACJI: `main.ts`, AI GRACZA: `main.ts`) wiedział,
 * że budżet ulepszeń nie ma dziś czego kupić.
 */
export interface AutoImprovementSurplusReport {
  /** Czy w tym wywołaniu Zasada 1 była w ogóle aktywna (demandDriven + profil zrównoważony). */
  demandActive: boolean;
  /** Czy trwa niedobór surowca innego niż żywność (`hasNonFoodResourceDeficit`). */
  deficitActive: boolean;
  /** Czy jakikolwiek heks dopuszczony przez Zasadę 2 kwalifikował JAKIEKOLWIEK ulepszenie. */
  anyCandidate: boolean;
  /** ZASADA 3: brak niedoboru ORAZ brak kandydatów „przy obywatelach" = nadwyżka budżetu. */
  surplus: boolean;
  /**
   * R-WEB-AUTO-IMPROVE-Q3-RIVER-BALANCED-DEFENSECAP-WARNING-Q1: klucze heksów (`q,r`) z promienia miast, które odpadły WYŁĄCZNIE
   * przez filtr „Tylko pola z obywatelami” (bez obywatela, nie-złoże), a które kwalifikowałyby jakieś ulepszenie profilu.
   * Wypełniane tylko gdy nic nie znaleziono (`!anyCandidate`). Zasila `unspentBudgetWarning`.
   */
  filterWaitingKeys: Set<string>;
}

/** Świeży, pusty raport nadwyżki (wołający przekazuje go do pickera i czyta po powrocie). */
export function freshSurplusReport(): AutoImprovementSurplusReport {
  return { demandActive: false, deficitActive: false, anyCandidate: false, surplus: false, filterWaitingKeys: new Set<string>() };
}

/** Ostrzeżenie UI o niewydanym budżecie przez filtr „Tylko pola z obywatelami” (jeden stały element, nie toast). */
export interface UnspentBudgetWarning {
  /** Ile pól (heksów) czeka na ulepszenie, a odpada przez filtr. */
  waitingHexes: number;
}

/**
 * R-WEB-AUTO-IMPROVE-Q3-RIVER-BALANCED-DEFENSECAP-WARNING-Q1 (decyzja właściciela 2026-11-03): czy pokazać stały wskaźnik „Budżet niewydany”.
 * Warunek (jak `surplusReport`): brak kandydatów przy obywatelach, brak niedoboru surowca, filtr włączony, pula powyżej rezerwy+progu
 * (`poolAboveReserve`: picker w ogóle ruszył) i co najmniej jedno pole czeka za filtrem. Czysta funkcja — stan liczony od nowa co turę,
 * więc wskaźnik znika sam, gdy warunek ustąpi.
 */
export function unspentBudgetWarning(
  report: AutoImprovementSurplusReport | null | undefined,
  ctx: { onlyWorkedOn: boolean; poolAboveReserve: boolean },
): UnspentBudgetWarning | null {
  if (!report || !ctx.onlyWorkedOn || !ctx.poolAboveReserve) return null;
  if (report.anyCandidate || report.deficitActive) return null;
  const n = report.filterWaitingKeys.size;
  return n > 0 ? { waitingHexes: n } : null;
}

/** Zwraca listę typów ulepszeń wg profilu focus. */
export function prioritiesForUlepszeniaFocus(
  focus: UlepszeniaFocus,
  skipWyrab = false,
): readonly ImprovementKey[] {
  let list: readonly ImprovementKey[];
  switch (focus) {
    case 'zywnosc':
      list = ULEPSZENIA_FOCUS_ZYWNOSC;
      break;
    case 'surowce':
      list = ULEPSZENIA_FOCUS_SUROWCE;
      break;
    case 'infrastruktura':
      list = ULEPSZENIA_FOCUS_INFRASTRUKTURA;
      break;
    case 'zrownowazone':
    default:
      list = ULEPSZENIA_FOCUS_ZROWNOWAZONE;
      break;
  }
  if (skipWyrab) {
    return list.filter(k => k !== 'wyrab');
  }
  return list;
}

export interface PickAutoImprovementsOpts {
  cities: readonly AutoImprovementCity[];
  /**
   * R-WEB-AUTOIMPROVE-LIVE-HOOKS-Q1: OPCJONALNY log diagnostyczny decyzji wycinki (powod wyboru/odrzucenia lasu).
   * Domyslnie brak = zero kosztu (picker nie liczy niczego dodatkowego). Zastepuje go globalna flaga
   * `globalThis.__civAutoImproveDebug` (wypisuje `console.debug`). Callback jest TYLKO obserwatorem: nie zmienia wynikow.
   */
  onDecision?: (e: AutoImproveDecisionEvent) => void;
  ownerId: number;
  map: GameMap;
  territoryNodes?: readonly TerritoryNode[];
  placedImprovements?: ReadonlyMap<string, string | readonly string[]>;
  pracaAvailable: number;
  unlockedTechs: ReadonlySet<string>;
  /** Profil per miasto (domyślnie city.ulepszeniaFocus ?? zrownowazone). */
  getFocus?: (city: AutoImprovementCity) => UlepszeniaFocus;
  /**
   * Heksy z obywatelami miasta (klucze `q,r`) — źródło reguły „żywność tylko przy obywatelach” (`FOOD_IMPROVEMENT_KEYS`).
   * Reguła jest ZAWSZE aktywna (R-WEB-AUTOIMPROVE-SIMPLE-FOOD-RULE-NO-TOGGLES-Q1); dawny `getOnlyWorked` (przycisk) usunięty.
   */
  getWorkedHexKeys?: (city: AutoImprovementCity) => ReadonlySet<string>;
  /**
   * R-AUTO-PRACA-BUDZET-PROCENT-Q1=B (runda 2, naprawa FAIL Evaluatora): stały % (0–100)
   * budżetu Pracy DLA CAŁEGO TEGO WYWOŁANIA (gdy brak getPracaBudgetPercent) — JEDEN, WSPÓLNY
   * budżet dla WSZYSTKICH miast razem, nie osobny budżet na każde miasto. Łączny wydatek
   * automatu na wszystkie miasta w tym wywołaniu jest ograniczony do `pct% × pula` (pula = stan
   * puli Pracy NA KONIEC TURY, po całej ekonomii/upkeepie, przed wydatkiem auto-managera — patrz
   * `globalPracaPulaAtEntry` w pickAutoImprovements), NIEZALEŻNIE od liczby miast N (runda 1 tego
   * miała błąd: liczyła `pct% × pula` OSOBNO dla każdego miasta, więc N miast mogło razem wydać
   * do N×pct% puli — Evaluator złapał 98,7% wydane przy nominalnych 33% i 4 miastach). Domyślnie
   * 100 — BRAK ograniczenia % (jedyne ograniczenia to sama pula i flat-rezerwa), żeby wywołania
   * nieświadome tego mechanizmu (np. AI) nie zostały
   * niespodziewanie przycięte. Ten % to sposób gracza na "zostaw mi część Pracy"
   * (`UlepszeniaEmpirePolicy.pracaAutoPercent` w cities.ts, świeża polityka startuje od
   * DEFAULT_ULEPSZENIA_PRACA_PERCENT=33%, NIE od tego domyślnego parametru funkcji) — koncept,
   * który dla AI nie ma odpowiednika (AI nie ma "gracza", dla którego miałoby zostawiać Pracę).
   * ZASTĘPUJE dawny `maxPerCity` (limit sztuk) jako mechanizm WYBORU GRACZA; AI nie ma
   * własnego throttle liczby sztuk (limit usunięty całkowicie, decyzja #10 + 2026-11-03).
   * / EN: flat % (0-100) of the Work budget for THIS ENTIRE CALL (when no
   * getPracaBudgetPercent) — ONE SHARED budget across ALL cities together, not a separate
   * budget per city. Total spend across every city in this call is capped at `pct% × pool`
   * (pool = the Work pool's state AT TURN END, after the whole turn's economy/upkeep, before the
   * auto-manager's spend — see `globalPracaPulaAtEntry` in pickAutoImprovements), regardless of
   * city count N (round 1 bug: computed `pct% × pool` SEPARATELY per city, so N cities could
   * together spend up to N×pct% of the pool — the Evaluator caught 98.7% spent at a nominal 33%
   * with 4 cities). Defaults to 100 — NO % restriction (the only limits are the pool itself and
   * the flat reserve), so callers unaware of this mechanism (e.g. AI)
   * aren't unexpectedly capped. This % is the player's way to "leave me some Work"
   * (`UlepszeniaEmpirePolicy.pracaAutoPercent` in cities.ts, a fresh policy starts at
   * DEFAULT_ULEPSZENIA_PRACA_PERCENT=33%, NOT this function parameter's default) — a concept
   * that has no AI equivalent (AI has no "player" to leave Work for). REPLACES the old
   * `maxPerCity` (item-count cap) as the PLAYER'S choice mechanism; AI has no item-count
   * throttle of its own (the cap was removed entirely, decision #10 + 2026-11-03).
   *
   * R-AUTO-PRACA-BUDZET-PROCENT-Q3=B (2026-08-14, decyzja właściciela): to jest RÓWNIEŻ
   * źródło NADRZĘDNEGO pułapu całego imperium (`imperiumBudgetCap` niżej), liczonego RAZ z TEJ
   * wartości (polityki imperium przekazanej przez wołającego), NIGDY z per-miasto override
   * zwróconego przez `getPracaBudgetPercent`. Wołający MUSI tu przekazać wartość polityki
   * imperium (nie zostawiać domyślnych 100), jeśli chce, żeby per-miasto override
   * (`getPracaBudgetPercent`) nie mógł przebić pułapu całej cywilizacji — patrz komentarz przy
   * `getPracaBudgetPercent` niżej.
   * / EN: this is ALSO the source of the OVERARCHING empire-wide cap (`imperiumBudgetCap` below),
   * computed ONCE from THIS value (the empire policy passed by the caller), NEVER from a
   * per-city override returned by `getPracaBudgetPercent`. The caller MUST pass the empire
   * policy value here (not leave the default 100) if a per-city override
   * (`getPracaBudgetPercent`) should not be able to exceed the whole civilization's cap — see
   * the `getPracaBudgetPercent` comment below.
   */
  pracaBudgetPercent?: number;
  /**
   * Nadrzędny, absolutny budżet ulepszeń wyliczony z całej puli imperium.
   * Gdy podany, zastępuje procentowy pułap imperium; per-miasto override nadal
   * liczy się od pełnej puli wejściowej i nie może go przebić.
   */
  improvementBudgetCap?: number;
  /**
   * R-AUTO-PRACA-BUDZET-PROCENT-Q1=B: % (0–100) PER MIASTO — nadpisuje `pracaBudgetPercent` dla
   * TEGO miasta (np. override gracza w panelu miasta, `city.ulepszeniaPracaPercent`). UWAGA: to
   * NIE tworzy dodatkowego budżetu obok wspólnej puli — % tego miasta jest jego WŁASNYM pułapem
   * na WSPÓLNY, dzielony licznik wydatków (`globalSpent` w pickAutoImprovements), nie osobną
   * kopertą. Przy jednakowym % dla wszystkich miast (typowy przypadek — brak override) to i tak
   * daje dokładnie jeden wspólny budżet `pct% × pula`.
   *
   * R-AUTO-PRACA-BUDZET-PROCENT-Q3=B (2026-08-14): override tego miasta NIE może przebić
   * `imperiumBudgetCap` (policzonego z `pracaBudgetPercent` — polityki imperium, patrz wyżej).
   * „Autopraca działa z budżetu całej cywilizacji, a nie z budżetu miasta" (słowa właściciela) —
   * kolejność wydatku ustala WYŁĄCZNIE `id` miasta, NIE override. Override ma realny skutek tylko
   * gdy jest NIŻSZY niż polityka imperium (zaciska pułap TEGO miasta poniżej wspólnego limitu);
   * gdy jest WYŻSZY, nie daje ani pierwszeństwa, ani większego udziału — nigdy nie przebija sumy
   * całego wywołania ponad `pracaBudgetPercent% × pula`. Efektywny pułap TEGO miasta w pętli
   * niżej to `min(cityBudgetCap, imperiumBudgetCap)` — patrz `effectiveCityCap`.
   * / EN: % (0-100) PER CITY — overrides `pracaBudgetPercent` for THIS city (e.g. a player
   * override in the city panel, `city.ulepszeniaPracaPercent`). NOTE: this does NOT create an
   * extra budget alongside the shared pool — this city's % is its OWN ceiling on the SHARED,
   * cross-city spend counter (`globalSpent` in pickAutoImprovements), not a separate envelope.
   * With the same % for every city (the typical case — no override) this still yields exactly
   * one shared budget of `pct% × pool`.
   *
   * R-AUTO-PRACA-BUDZET-PROCENT-Q3=B (2026-08-14): this city's override can NEVER exceed
   * `imperiumBudgetCap` (computed from `pracaBudgetPercent` — the empire policy, see above).
   * "Auto-work runs off the whole civilization's budget, not the city's" (owner's words) — spend
   * order is decided ONLY by the city's `id`, NOT by the override. The override has a real effect
   * only when it's LOWER than the empire policy (it clamps this city's cap below the shared
   * limit); when it's HIGHER, it grants neither priority nor a bigger share — it never breaches
   * the whole call's total above `pracaBudgetPercent% × pool`. This city's effective cap in the
   * loop below is `min(cityBudgetCap, imperiumBudgetCap)` — see `effectiveCityCap`.
   */
  getPracaBudgetPercent?: (city: AutoImprovementCity) => number;
  pracaSurplusThreshold?: number;
  /**
   * Tylko wołający testowi/legacy: wyłącza `wyrab` na liście profilu. Produkcja (gracz i AI) tego NIE ustawia — od
   * R-WEB-AUTOIMPROVE-SIMPLE-FOOD-RULE-NO-TOGGLES-Q1 (właściciel 2026-11-04) automat ZAWSZE może wycinać las pod farmę
   * (przełącznik „Wolno wycinać las” i `getSkipWyrab` usunięte).
   */
  skipWyrab?: boolean;
  /**
   * ZASADA 1 (runda 4): włącza budowanie napędzane popytem. Domyślnie `false`, żeby
   * wołający nieświadomi tej reguły (narzędzia, testy legacy) zachowali dzisiejsze
   * zachowanie. Działa TYLKO na profilu `zrownowazone` — trzy pozostałe profile automatu
   * gracza („żywność", „surowce", „infrastruktura") są jawnym wyborem gracza wbrew
   * domyślnemu zachowaniu i NIE są ruszane (granica §14 dispatchu rundy 4).
   */
  demandDriven?: boolean;
  /** ZASADA 1: `resourceDeficitKeys` właściciela na tę turę (patrz `hasNonFoodResourceDeficit`). */
  resourceDeficitKeys?: readonly string[];
  /** ZASADA 3: obiekt diagnostyczny wypełniany w miejscu; `undefined` = nie licz nic ekstra. */
  surplusReport?: AutoImprovementSurplusReport;
  civArchetype?: string;
  playerEra?: number;
  isImprovementAllowedForCiv?: (key: ImprovementKey, civArchetype?: string) => boolean;
  /** Nadpisanie kolejności (np. AI deficit boost). */
  priorityOverride?: readonly ImprovementKey[];
  /** Food mode: gate all selected cities through empire-wide preparation/farm/livestock/late-food stages. */
  foodImprovementStages?: boolean | ((city: AutoImprovementCity) => boolean);
  /** Internal stage-0 gate: only clear forest on river hexes, never off-river forest. */
  riverForestClearingOnly?: boolean;
  /**
   * R-WEB-AUTOIMPROVE-PRIORITY-Q1 (R5): heksy, na których wycinka JUŻ trwa (wieloturowa wycinka
   * gracza: `hexClearingStates`) albo została już zaplanowana w tym samym wywołaniu. Picker traktuje je
   * jak `scheduledWyrabHexes` — bez tego etap wycinki emitował rozkaz na heks w toku co turę,
   * wykonanie go odrzucało (`hexClearingStates.has`), a rozkaz (niepusty) zajmował całe wywołanie
   * i blokował farmy/trzodę/irygację (zmierzone: main.ts exec-wycinka-in-progress).
   */
  clearingHexKeys?: ReadonlySet<string>;
  /**
   * Internal (R4, korekta dróg właściciela 2026-10-31): przebieg „drogi” K2/K3 — jedyny, w którym profil
   * zrównoważony pod popytem (`demandDriven`) może postawić `droga`/`droga_brukowana`. Ustawia go WYŁĄCZNIE
   * `pickAutoImprovements`, gdy etapy żywności E1–E6 i ścieżka zapasowa nie mają nic do zrobienia ORAZ nie
   * ma aktywnego niedoboru z możliwym do zbudowania ulepszeniem (najniższy priorytet).
   */
  roadsPass?: boolean;
  /**
   * Internal (R-WEB-AI-ROADS-CITY-LINKS-ONLY-Q1): pamiec planu sieci drogowej wspolna dla WSZYSTKICH przebiegow jednego
   * wywolania `pickAutoImprovements` (plan liczony leniwie, raz na wywolanie = raz na ture na wlasciciela). Tworzy ja
   * wylacznie `pickAutoImprovements`; wolajacy jej nie podaja.
   */
  roadPlanMemo?: { cities: readonly AutoImprovementCity[]; plan?: ReadonlySet<string> };
  /**
   * R-WEB-AUTO-FORT-CLAIM-Q1 (E-FORT): limit miast właściciela jest WYCZERPANY (`canFoundCity` nie pozwoli założyć
   * kolejnego miasta). Gdy `true` (i `demandDriven`, profil „zrównoważone” = K2/K3), po etapach żywności i kroku
   * niedoboru, a PRZED drogami, picker może postawić fort/posterunek na cennym heksie (złoże/góry) na granicy
   * dostępnej budowy. Domyślnie brak/`false` = krok E-FORT wyłączony (zero zmian dla wołających nieświadomych).
   * Wylicza go wołający (`isCityLimitExhausted`): gracz — main.ts, AI — `planCityImprovements` w ai.ts.
   */
  cityLimitExhausted?: boolean;
  /** Player-only infrastructure order: finish planned city links before claiming frontier territory with forts. */
  playerInfrastructureRoadsFirst?: boolean;
  /**
   * R-WEB-AI-TERRITORY-RACE-FORTS-IMPL-Q1 (AI only): ustawia WYŁĄCZNIE `planCityImprovements` (ai.ts) dla AI z
   * wyczerpanym limitem miast. Brak = ścieżka gracza i zachowanie sprzed tematu (próg 1, bez udziału puli).
   * `threatFronts` = liczba frontów zagrożenia (countThreatFronts); > 0 → udział fortów = 0 („wojsko pierwsze”).
   */
  aiTerritoryRace?: { turn: number; threatFronts: number };
  /** Internal (E-FORT): przebieg „forty” — ustawia go WYŁĄCZNIE `pickAutoImprovements`. */
  fortClaimPass?: boolean;
  /**
   * Internal (R-WEB-AUTOIMPROVE-RIVER-FOREST-CLEAR-NO-CITIZEN-Q1): OSTATNI przebieg — wycinka lasu przy rzece na heksach BEZ
   * obywatela (wyjątek od reguły obywateli, `hexAllowsKey`). Ustawia go WYŁĄCZNIE `pickAutoImprovements`.
   */
  riverClearNoCitizenPass?: boolean;
  /** Nadpisanie limitu wycinek rzecznych bez obywatela na miasto (domyślnie `RIVER_CLEAR_NO_CITIZEN_MAX_PER_CITY`; AI: patrz `AI_RIVER_CLEAR_NO_CITIZEN_*`). */
  riverClearNoCitizenMaxPerCity?: number;
  /** Nadpisanie podłogi puli Pracy dla tego kroku (domyślnie `RIVER_CLEAR_NO_CITIZEN_POOL_FLOOR`). */
  riverClearNoCitizenPoolFloor?: number;
  /** Internal stage E1: only river hexes are candidates (farm on river first, everywhere). */
  riverHexesOnly?: boolean;
  /** Internal stage E5: the river stages E1-E4 are exhausted — off-river clearing is not blocked by river hexes. */
  offRiverClearing?: boolean;
  /** Internal (stages): irrigation only on a hex that already has a farm (owner order: clear→farm→livestock→irrigation). */
  irrigationNeedsFarm?: boolean;
}

/**
 * Planuje auto-ulepszenia: JEDEN wspólny budżet Pracy dla CAŁEGO wywołania (wszystkich miast
 * razem) = `pracaBudgetPercent`% (domyślnie 100 — bez ograniczenia) ze SKUMULOWANEJ puli Pracy
 * `pracaAvailable` — czyli stanu puli Pracy NA KONIEC TURY, po całej ekonomii/upkeepie, przed
 * wydatkiem auto-managera, zamrożonego w `globalPracaPulaAtEntry` w momencie wejścia do tej
 * funkcji (NIE od przyrostu tej tury — R-AUTO-PRACA-BUDZET-PROCENT-Q1=B). Miasta czerpią z TEJ
 * SAMEJ wspólnej puli PO KOLEI (kolejność = po id, patrz `orderedCities` niżej) — łączny wydatek
 * wszystkich miast razem nigdy nie przekracza `pct% × globalPracaPulaAtEntry`, NIEZALEŻNIE od
 * liczby miast N (naprawa rundy 2: przed nią każde miasto liczyło `pct%` OSOBNO od PEŁNEJ puli,
 * więc N miast mogło razem wydać do N×pct%). Kolejność miast wpływa WYŁĄCZNIE na to, KTÓRE
 * konkretne ulepszenia się zmieszczą w budżecie (pierwsze miasto w kolejności ma pierwszeństwo do
 * wspólnej puli) — NIE na łączną wydaną sumę, która jest deterministyczna niezależnie od
 * kolejności (patrz test 12 w auto-improvements-test.cjs). Limitu LICZBY sztuk na miasto nie ma
 * (usunięty całkowicie: decyzja #10, ABC-D=B 2026-10-31 + 2026-11-03). Decyzja #24 (2026-10-31): % jest TWARDYM SUFITEM
 * TYLKO DLA GRACZA (bez wyjątków); AI i państwa-miasta wołają z 100% puli. Flat-
 * rezerwa `pracaSurplusThreshold` (np. AUTO_ULEPSZENIA_PRACA_RESERVE) to DODATKOWY dolny próg
 * bezpieczeństwa na CAŁEJ puli imperium — auto-manager nigdy nie schodzi poniżej niej, niezależnie
 * od %/liczby miast.
 * R-AUTO-PRACA-BUDZET-PROCENT-Q3=B (2026-08-14): per-miasto override (`getPracaBudgetPercent`)
 * NIGDY nie przebija `pracaBudgetPercent`% × `globalPracaPulaAtEntry` (nadrzędny pułap imperium,
 * `imperiumBudgetCap`) — nawet jeśli override JEDNEGO miasta jest wyższy niż polityka imperium
 * (np. override 80% przy polityce 20%), łączny wydatek CAŁEGO wywołania nadal nie przekracza 20%
 * puli. Kolejność wydatku ustala WYŁĄCZNIE `id` miasta (patrz `orderedCities` niżej) — override
 * NIE daje pierwszeństwa ani większego udziału, gdy jest WYŻSZY niż polityka imperium (efektywny
 * pułap tego miasta to `min(cityBudgetCap, imperiumBudgetCap)`, a `imperiumBudgetCap` jest wspólny
 * dla wszystkich miast — patrz `effectiveCityCap` niżej). Override ma realny skutek tylko gdy jest
 * NIŻSZY niż polityka imperium — wtedy zaciska pułap TEGO miasta poniżej wspólnego limitu
 * (właściciel: „Autopraca działa z budżetu całej cywilizacji, a nie z budżetu miasta").
 * Determinizm: miasta po id, heksy po (q,r), typy wg profilu.
 */
const FOOD_LIVESTOCK_STAGE_KEYS: readonly ImprovementKey[] = [
  'bydlo', 'owce', 'lama',
];

interface FoodStageDef {
  /** Etap właściciela (E1…E6) — tylko opis do diagnostyki. */
  id: string;
  keys: readonly ImprovementKey[];
  /** E1: kandydaci tylko na heksach z rzeką. */
  riverHexesOnly?: boolean;
  /** E2: wycinka wyłącznie lasu na heksie rzeki. */
  riverForestClearingOnly?: boolean;
  /** E5: rzeki zagospodarowane (E1-E4 puste) — wycinka poza rzeką nie jest blokowana przez heksy rzeki. */
  offRiverClearing?: boolean;
}

/**
 * WIĄŻĄCA SPECYFIKACJA WŁAŚCICIELA (2026-10-31), globalnie po etapach, nie heks po heksie:
 *   E1 farma na heksach z rzeką BEZ lasu — pierwszy priorytet, wszędzie;
 *   E2 wycinka lasu na heksach przy rzece (potem farma na wyciętym heksie = E1 w kolejnej turze);
 *   E3 hodowla (bydło/owce/lama) — rzeka = PRIORYTET kolejności (picker: `onRiverHex`: na rzece albo sąsiadująco idzie pierwsza), od Q2 (2026-11-08) także POZA rzeką
 *      na polu obywatela (bydło poza rzeką dopiero na farmie); MIEŚCI SIĘ w limicie % puli
 *      (decyzja #24: dawny wyjątek Q2=B / #5 „poza limitem %” ODWOŁANY — budżet gracza jest twardym sufitem);
 *   E4 irygacja (+tarasy) — jak E3, bez wyjątku od limitu % (koszt ponad budżet = nie budujemy w tej turze,
 *      pula Pracy się kumuluje, procent liczony od skumulowanej puli);
 *   E5 poza rzeką: wycinka + farmy (D3). ABC-3=B (właściciel 2026-10-31): BEZ minimum leśnego
 *      (`lesneMinSpelnione`) i BEZ progu `WYRAB_MIN_FOREST_IN_RADIUS`; tartak/obóz NIE są częścią tego
 *      etapu (nie stawiamy ich na każdym lesie kosztem wycinki); heks z tartakiem/obozem NIE idzie pod
 *      topór (strażnik per heks zostaje);
 *   E6 pozostałe ulepszenia żywnościowe (obóz łowiecki — na dowolnym lesie w granicach, bez tartaku od 2026-12-04; w K2/K3 BEZ limitu
 *      liczby (dawne `ceil(pop/10)` nieaktualne) i nigdy na heksie rzeka+las (D-R5-2, wszystkie profile
 *      automatu); łodzie rybackie, warzelnia soli).
 * Etap niższy rusza dopiero, gdy wyższy nie ma NIC do zrobienia w zasięgu miasta (z uwzględnieniem
 * technologii i `onlyWorked`): etap, któremu brakuje technologii, NIE jest celem (D4), natomiast etap
 * z celem czekającym na samą Pracę/limit wstrzymuje niższe (kolejność nie jest omijana; to czysta
 * akumulacja puli — nic nie przekracza procentu).
 */
const FOOD_STAGES: readonly FoodStageDef[] = [
  { id: 'E1', keys: ['farma'], riverHexesOnly: true },
  { id: 'E2', keys: ['wyrab'], riverForestClearingOnly: true },
  { id: 'E3', keys: FOOD_LIVESTOCK_STAGE_KEYS },
  { id: 'E4', keys: ['irygacja', 'tarasy'] },
  { id: 'E5', keys: ['wyrab', 'farma'], offRiverClearing: true },
  { id: 'E6', keys: ['oboz_lowiecki', 'lodzie_rybackie', 'warzelnia_soli'] },
];

/** D3: ulepszenia, których wykonanie na heksie rzeki oznacza „zagospodarowaną rzekę” (wycinkę liczy `riverKrok0Ok`). */
const RIVER_DEVELOPMENT_KEYS: readonly ImprovementKey[] = ['farma', 'bydlo', 'owce', 'lama', 'irygacja', 'tarasy'];

/**
 * P-AI-011 / R-WEB-AUTOIMPROVE-STAGES-Q1: ulepszenie terenu pod brakujący surowiec. JEDNA tablica dla
 * K2 (gracz „zrównoważone”) i K3 (AI cywilizacji) — `ai.ts` re-eksportuje ją jako `AI_IMPROVEMENT_FOR_DEFICIT`.
 */
export const IMPROVEMENT_FOR_DEFICIT: Readonly<Record<string, readonly ImprovementKey[]>> = {
  drewno: ['tartak', 'wyrab'],
  kamien: ['kamieniolom'],
  glina: ['glinianka'],
  ruda: ['kopalnia_miedzi'],
  ruda_zelaza: ['kopalnia_zelaza'],
  ruda_cyny: ['kopalnia_cyny'],
  // R4 (właściciel 2026-10-31: „niedobór ma tylko otwierać ulepszenia brakującego surowca”): dopisane
  // sól → warzelnia i koń → stadnina (klucze magazynu `sol`/`kon`, terrain-improvements.ts:284). Bez nich
  // nowa zasada (lista = żywność + WYŁĄCZNIE brakujący surowiec) nigdy nie postawiłaby warzelni/stadniny.
  sol: ['warzelnia_soli'],
  kon: ['stadnina'],
};

/**
 * R-WEB-AUTOIMPROVE-SIMPLE-FOOD-RULE-NO-TOGGLES-Q1 (decyzja właściciela 2026-11-04, ABC A + A; ZASTĘPUJE przełącznik
 * „Tylko pola z obywatelami” z R-WEB-AI-FOOD-ONLY-WORKED-HEXES-Q1): ulepszenia ŻYWNOŚCIOWE (farma, irygacja, tarasy,
 * bydło/owce/lama, łodzie rybackie, warzelnia soli oraz wycinka pod farmę) buduje się ZAWSZE TYLKO na heksie z obywatelem
 * (albo na heksie centrum miasta, który daje plony bez obywatela) — bez przycisku, bez wyjątków (ani rzeka/wyrąb, ani złoże
 * na heksie, ani przebieg „brakujący surowiec”). JEDYNY WYJĄTEK (dopisek właściciela 2026-11-04): OBÓZ ŁOWIECKI stoi tam,
 * gdzie jest las (z reguły razem z tartakiem), więc NIE wymaga obywatela i NIE należy do tego zbioru. Pozostałe (surowcowe)
 * ulepszenia — kopalnie, kamieniołom, tartak, stadnina, forty, drogi… — stawia się tam, gdzie wolno, BEZ reguły obywateli.
 * Dotyczy automatu gracza (każdy profil) i AI (jedna funkcja — `hexAllowsKey` w pickerze).
 */
export const FOOD_IMPROVEMENT_KEYS: ReadonlySet<ImprovementKey> = new Set<ImprovementKey>([
  'farma', 'irygacja', 'tarasy', 'bydlo', 'owce', 'lama', 'lodzie_rybackie', 'warzelnia_soli', 'wyrab',
]);

/** Klucze dróg (terrain-improvements.json: `droga`, `droga_brukowana`) — najniższy priorytet K2/K3. */
export const ROAD_KEYS: readonly ImprovementKey[] = ['droga', 'droga_brukowana'];
const ROAD_KEY_SET: ReadonlySet<ImprovementKey> = new Set<ImprovementKey>(ROAD_KEYS);

/**
 * Ulepszenia produkujące BRAKUJĄCE surowce (kolejność = kolejność niedoborów, największa luka pierwsza).
 * Pusta lista = niedobór dotyczy wyłącznie surowców bez ulepszenia terenu (np. złoto, stal) albo żywności.
 */
export function deficitImprovementKeys(deficitKeys?: readonly string[]): ImprovementKey[] {
  const out: ImprovementKey[] = [];
  for (const key of deficitKeys ?? []) {
    // `wyrab` (drewno) NIE jest krokiem „brakujący surowiec”: wycinka ma własną ścieżkę etapową
    // (E2 przy rzece, E5 poza rzeką — decyzje D1/D3/ABC-3) i nie wolno jej uruchamiać na wszystkich lasach
    // z powodu niedoboru drewna.
    for (const imp of IMPROVEMENT_FOR_DEFICIT[key] ?? []) if (imp !== 'wyrab' && !out.includes(imp)) out.push(imp);
  }
  return out;
}

/**
 * R-WEB-AUTO-FORT-CLAIM-Q1: czy limit zakładania miast właściciela jest wyczerpany. ZAŁOŻENIE: ten sam wzór co
 * `canFoundCity` (cities.ts: `base + (era-1)*5`, era >= 1, liczą się miasta z `countsTowardCityFoundingLimit` =
 * `foundedByOwner !== false`) — cities.ts jest poza allowlistą tematu, więc wzór jest TU powielony i przypięty
 * testem parytetu z realnym `canFoundCity` (tools/auto-fort-claim-test.cjs, sekcja P).
 */
export function isCityLimitExhausted(
  ownerCities: readonly { foundedByOwner?: boolean }[],
  cityLimitBase: number | undefined,
  ownerEra: number | undefined,
): boolean {
  if (cityLimitBase === undefined || !Number.isFinite(cityLimitBase)) return false;
  const limit = cityLimitBase + (Math.max(1, ownerEra ?? 1) - 1) * 5;
  const founded = ownerCities.filter(c => c.foundedByOwner !== false).length;
  return founded >= limit;
}

/** Minimalny przyrost NOWYCH heksów terytorium, by fort/posterunek w ogóle był kandydatem (ZAŁOŻENIE: dosłownie „>=1”). */
export const FORT_CLAIM_MIN_NEW_HEXES = 1;

/** Klucze E-FORT: fort (r=5) preferowany, posterunek (r=3) gdy fort niedostępny (tech/cywilizacja). */
const FORT_CLAIM_KEYS: readonly ImprovementKey[] = ['fort', 'posterunek'];

interface FortClaimArgs {
  opts: PickAutoImprovementsOpts;
  cities: readonly AutoImprovementCity[];
  workingPlaced: Map<string, string[]>;
  qualifies: (key: ImprovementKey, q: number, r: number) => boolean;
  unlockedTechs: ReadonlySet<string>;
  civGate: (key: ImprovementKey, civ?: string) => boolean;
  pracaLeft: number;
  reserve: number;
  imperiumBudgetCap: number;
  globalPracaPulaAtEntry: number;
  pracaBudgetPercent: number;
  getPracaBudgetPercent?: (city: AutoImprovementCity) => number;
}

/**
 * E-FORT (R-WEB-AUTO-FORT-CLAIM-Q1, decyzje właściciela 2026-10-31): gdy limit miast wyczerpany, fort/posterunek
 * zabezpiecza CENNY teren (złoże albo góry) NA GRANICY dostępnej budowy, tak by jego twarde terytorium dało
 * MAKSIMUM nowych heksów. „Granica dostępnej budowy” = najdalszy heks własnego terytorium, na którym kwalifikator
 * (`qualifies`) jeszcze pozwala postawić fort (własne terytorium; heksy obce odpadają same). Skan idzie wokół
 * WSZYSTKICH własnych węzłów (miasta + własne forty/posterunki z `territoryNodes`), żeby granica mogła rosnąć.
 * Wybór: najwięcej NOWYCH heksów (lądowych, dziś bez właściciela wg `territoryOwnerAt`), remis → dalej od najbliższego
 * własnego węzła, potem (q,r). Reguła „jeden fort na obszar”: promień kandydata nie może zachodzić na promień
 * ŻADNEGO istniejącego/zaplanowanego fortu lub posterunku (dowolnego właściciela; z miastami zachodzić MOŻE —
 * zysk liczy tylko heksy wolne). Budżet: te same pułapy co reszta pickera (sufit % gracza, AI 100%, rezerwa).
 * Jeden pick na miasto na wywołanie; kolejne w tej turze widzą wcześniejsze (brak nakładania).
 * Filtr `onlyWorked` (Zasada 2) tu NIE obowiązuje: cenny teren na granicy z definicji nie jest pracowany.
 */
function pickFortClaims(a: FortClaimArgs): AutoImprovementPick[] {
  // Koszt wg epoki WŁAŚCICIELA (ta sama definicja co koszt budowy): `playerEra` = epoka właściciela pickera.
  const fortOwnerEra = a.opts.playerEra ?? 1;
  const { opts, workingPlaced, qualifies } = a;
  const { map, ownerId } = opts;
  const territoryNodes = opts.territoryNodes ?? [];
  const picks: AutoImprovementPick[] = [];
  const radiusOf = (key: ImprovementKey): number => cityTerritoryRadius(
    { q: 0, r: 0, pop: 0, level: 1, isFort: key === 'fort', isOutpost: key === 'posterunek' },
  );
  // Okręgi fortów/posterunków: z węzłów terytorium + z warstw (wpisy bez węzła, np. postawione w tym wywołaniu).
  const fortCircles: { q: number; r: number; rad: number }[] = [];
  for (const n of territoryNodes) {
    if (n.isFort || n.isOutpost) fortCircles.push({ q: n.q, r: n.r, rad: cityTerritoryRadius(n) });
  }
  for (const [hk, layers] of workingPlaced) {
    const [qs, rs] = hk.split(',');
    for (const l of layers) {
      if (l === 'fort' || l === 'posterunek') {
        const q = Number(qs); const r = Number(rs);
        if (!fortCircles.some(f => f.q === q && f.r === r)) fortCircles.push({ q, r, rad: radiusOf(l) });
      }
    }
  }
  const cityHexes = new Set<string>();
  for (const n of territoryNodes) if (!n.isFort && !n.isOutpost) cityHexes.add(`${n.q},${n.r}`);
  const ownNodes: { q: number; r: number; rad: number }[] = territoryNodes
    .filter(n => n.ownerId === ownerId)
    .map(n => ({ q: n.q, r: n.r, rad: cityTerritoryRadius(n) }));
  for (const c of a.cities) {
    if (!ownNodes.some(n => n.q === c.q && n.r === c.r)) {
      ownNodes.push({ q: c.q, r: c.r, rad: cityTerritoryRadius({ q: c.q, r: c.r, pop: c.population, level: 1 }) });
    }
  }
  let pracaLeft = a.pracaLeft;
  let globalSpent = 0;
  const nodesNow: TerritoryNode[] = [...territoryNodes];
  const keys = FORT_CLAIM_KEYS.filter(k => !!getImprovementMeta(k, fortOwnerEra)
    && isImprovementTechUnlocked(k, a.unlockedTechs) && a.civGate(k, opts.civArchetype));
  const sink = resolveDecisionSink(opts.onDecision);
  if (keys.length === 0) {
    sink?.({ cityId: a.cities[0]?.id ?? '', scope: 'fort', reason: 'e-fort: brak odblokowanego klucza (tech/cywilizacja)', detail: { klucze: FORT_CLAIM_KEYS } });
    return picks;
  }
  // R-WEB-AI-TERRITORY-RACE-FORTS-IMPL-Q1: przy zagrożeniu wojsko pierwsze — udział fortów AI = 0.
  const race = opts.aiTerritoryRace;
  // Udział puli Pracy AI na forty/posterunki: tylko w oknie tur; poza oknem bez osobnego udziału (jak przed tematem).
  const raceWindow = race !== undefined && aiTerritoryRaceWindowActive(race.turn);
  if (raceWindow && race.threatFronts > 0) {
    sink?.({ cityId: a.cities[0]?.id ?? '', scope: 'fort', reason: 'e-fort: zagrozenie (wojsko pierwsze), udzial fortow = 0', detail: { threatFronts: race.threatFronts } });
    return picks;
  }
  const shareCap = raceWindow
    ? AI_TERRITORY_RACE.fortyUdzialPuliPracy * a.globalPracaPulaAtEntry
    : Number.POSITIVE_INFINITY;
  const orderedCities = [...a.cities].sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));
  for (const city of orderedCities) {
    if (pracaLeft <= a.reserve) break;
    const cityPercent = Math.max(0, Math.min(100, a.getPracaBudgetPercent?.(city) ?? a.pracaBudgetPercent));
    const effectiveCityCap = Math.min((cityPercent / 100) * a.globalPracaPulaAtEntry, a.imperiumBudgetCap);
    type Best = { q: number; r: number; key: ImprovementKey; gain: number; dist: number; kosztPraca: number };
    let best: Best | null = null;
    const seen = new Set<string>();
    // R-WEB-AUTO-FORT-DIAG-Q1: liczniki odrzuceń (tylko do logu; nie wpływają na wynik).
    const rej = { heksowSkan: 0, cenne: 0, nakladanieOkregu: 0, qualifiesNie: 0, zyskZero: 0, kandydaci: 0 };
    for (const node of ownNodes) {
      for (const hk of hexKeysWithinRadius(node.q, node.r, node.rad, map)) {
        if (seen.has(hk)) continue;
        seen.add(hk);
        rej.heksowSkan++;
        const hex = map.hexes[hk];
        if (!hex) continue;
        // CENNY teren: góry albo złoże (`hexHasDepositReserve`: złoże/nakładka złożowa; sam Las i Brak nie).
        if (!(hex.terenBazowy === TerenBazowy.Gory || hexHasDepositReserve(hex))) continue;
        if (cityHexes.has(hk)) continue;
        rej.cenne++;
        const [qs, rs] = hk.split(',');
        const q = Number(qs); const r = Number(rs);
        if ((workingPlaced.get(hk) ?? []).some(k => k === 'fort' || k === 'posterunek')) continue;
        for (const key of keys) {
          const meta = getImprovementMeta(key, fortOwnerEra);
          if (!meta) continue;
          const rad = radiusOf(key);
          // „Jeden fort na obszar, bez nakładania zasięgów”: okręgi fortów/posterunków rozłączne.
          if (fortCircles.some(f => axialDistance(q, r, f.q, f.r) <= rad + f.rad)) { rej.nakladanieOkregu++; continue; }
          if (!qualifies(key, q, r)) { rej.qualifiesNie++; continue; }
          let gain = 0;
          for (const nk of hexKeysWithinRadius(q, r, rad, map)) {
            const nh = map.hexes[nk];
            if (!nh || nh.terenBazowy === TerenBazowy.Morze || nh.terenBazowy === TerenBazowy.PlytkieMorze) continue;
            const [nqs, nrs] = nk.split(',');
            if (territoryOwnerAt(Number(nqs), Number(nrs), nodesNow) === null) gain++;
          }
          const minNowe = race
            ? (key === 'fort' ? AI_TERRITORY_RACE.fortMinNoweHeksy : AI_TERRITORY_RACE.posterunekMinNoweHeksy)
            : FORT_CLAIM_MIN_NEW_HEXES;
          if (gain < minNowe) { rej.zyskZero++; continue; }
          rej.kandydaci++;
          let dist = Infinity;
          for (const n of ownNodes) dist = Math.min(dist, axialDistance(q, r, n.q, n.r));
          const better = best === null
            || gain > best.gain
            || (gain === best.gain && dist > best.dist)
            || (gain === best.gain && dist === best.dist && (q < best.q || (q === best.q && r < best.r)));
          if (better) best = { q, r, key, gain, dist, kosztPraca: meta.kosztPraca };
          break; // pierwszy dostępny klucz (fort przed posterunkiem): fort daje zawsze >= zysk posterunku
        }
      }
    }
    const fortReason = (reason: string): void => {
      sink?.({
        cityId: city.id, scope: 'fort', reason,
        detail: {
          ...rej, wezlow: ownNodes.length, kluczeDostepne: keys, pracaLeft, rezerwa: a.reserve, limitMiasta: effectiveCityCap,
          wydane: globalSpent, best: best && { q: best.q, r: best.r, key: best.key, gain: best.gain, koszt: best.kosztPraca },
        },
      });
    };
    if (best === null) { fortReason('e-fort: brak kandydata'); continue; }
    if (best.kosztPraca > pracaLeft) { fortReason('e-fort: koszt > pula Pracy'); continue; }
    if (pracaLeft - best.kosztPraca < a.reserve) { fortReason('e-fort: rezerwa Pracy'); continue; }
    if (globalSpent + best.kosztPraca > effectiveCityCap) { fortReason('e-fort: sufit % budzetu'); continue; }
    if (globalSpent + best.kosztPraca > shareCap) { fortReason('e-fort: udzial puli Pracy (forty AI, okno tur)'); continue; }
    fortReason('e-fort: wybrany');
    picks.push({ ownerId, cityId: city.id, q: best.q, r: best.r, key: best.key, kosztPraca: best.kosztPraca });
    pracaLeft -= best.kosztPraca;
    globalSpent += best.kosztPraca;
    const hk = `${best.q},${best.r}`;
    workingPlaced.set(hk, [...(workingPlaced.get(hk) ?? []), best.key]);
    fortCircles.push({ q: best.q, r: best.r, rad: radiusOf(best.key) });
    ownNodes.push({ q: best.q, r: best.r, rad: radiusOf(best.key) });
    nodesNow.push({
      q: best.q, r: best.r, pop: 0, level: 1, ownerId,
      isFort: best.key === 'fort', isOutpost: best.key === 'posterunek',
    });
  }
  return picks;
}

/** Promień twardego terytorium fortu (5) / posterunku (3) — jak `radiusOf` w `pickFortClaims`. */
function fortKeyRadius(key: ImprovementKey): number {
  return cityTerritoryRadius({ q: 0, r: 0, pop: 0, level: 1, isFort: key === 'fort', isOutpost: key === 'posterunek' });
}

function isFoodStageCity(opts: PickAutoImprovementsOpts, city: AutoImprovementCity): boolean {
  if (typeof opts.foodImprovementStages === 'function') return opts.foodImprovementStages(city);
  return opts.foodImprovementStages === true;
}

/**
 * Niedobory, na które istnieje ulepszenie terenu (K2/K3). Niedobór surowca bez ulepszenia (złoto, stal…)
 * lub żywności NIE jest sygnałem do budowy czegokolwiek w automacie ulepszeń — „niedobór ma wpływać
 * tylko wtedy, gdy realnie występuje” (właściciel 2026-10-31).
 */
export function actionableDeficitKeys(deficitKeys?: readonly string[]): string[] {
  return (deficitKeys ?? []).filter(k => deficitImprovementKeys([k]).length > 0);
}

/**
 * Food automation is a civilization-wide sequence, not a per-hex stack order (E1…E6 above).
 * A stage that emits any orders owns the whole call; later stages wait for the next turn. This keeps
 * the AI per-city throttle intact while ensuring one city cannot start livestock
 * while another still has an eligible farm plot.
 *
 * KONTEKSTY (właściciel 2026-10-31; każdy test i raport podaje, którego dotyczy):
 *  K1 gracz „Żywność” (`getFocus`==='zywnosc'): wyłącznie etapy E1…E6, BEZ odwołań do niedoborów;
 *  K2 gracz „zrównoważone” i K3 AI cywilizacji: TA SAMA logika (ten kod). Co turę: (1) jeśli brakuje
 *     surowca, dla którego istnieje ulepszenie terenu (`IMPROVEMENT_FOR_DEFICIT`) — ono idzie NA PRZÓD,
 *     (2) potem etapy żywnościowe z pozostałego budżetu, (3) gdy niedobór zniknie, pierwszy krok
 *     znika razem z nim (zero histerezy — stan liczony od nowa w każdym wywołaniu).
 */
export function pickAutoImprovements(opts: PickAutoImprovementsOpts): AutoImprovementPick[] {
  const picks = pickAutoImprovementsStaged({ ...opts, roadPlanMemo: { cities: opts.cities } });
  return picks;
}

/**
 * R-WEB-AI-ROADS-CITY-LINKS-ONLY-Q1: heksy dozwolone pod `droga`/`droga_brukowana` = plan sieci MIEDZY miastami wlasciciela
 * (`planRoadNetwork`: MST po dlugosci sciezki). Sciezki biegna tylko po wlasnym terytorium w zasiegu budowy miast
 * (promien terytorium + 1, jak lista kandydatow pickera). Liczone leniwie, RAZ na wywolanie (pamiec w `roadPlanMemo`).
 */
function roadPlanHexes(
  memo: NonNullable<PickAutoImprovementsOpts['roadPlanMemo']>,
  ownerId: number,
  map: GameMap,
  territoryNodes: readonly TerritoryNode[],
  placed: ReadonlyMap<string, readonly string[] | string> | undefined,
): ReadonlySet<string> {
  if (memo.plan) return memo.plan;
  const own = memo.cities.filter(c => c.ownerId === ownerId);
  const roadKeys = new Set<string>();
  if (placed) {
    for (const [hk, v] of placed) {
      const layers = Array.isArray(v) ? v : [v];
      if (layers.some(l => ROAD_KEY_SET.has(l as ImprovementKey))) roadKeys.add(hk);
    }
  }
  // Cache MIEDZY turami (wydajnosc AI): plan zalezy tylko od miast wlasciciela, wezlow terytorium i liczby juz postawionych drog
  // (kazda nowa droga odswieza plan). Klucz tani (string), plan na obiekt mapy — nowa mapa/gra = swiezy cache.
  const sig = `${own.map(c => `${c.id}:${c.q},${c.r},${c.population}`).sort().join(';')}#${territoryNodes
    .map(n => `${n.q},${n.r},${n.ownerId},${n.pop},${n.isFort ? 'f' : ''}${n.isOutpost ? 'o' : ''}`).join(';')}#${roadKeys.size}`;
  let perMap = ROAD_PLAN_CACHE.get(map);
  if (!perMap) { perMap = new Map(); ROAD_PLAN_CACHE.set(map, perMap); }
  const hit = perMap.get(ownerId);
  if (hit && hit.sig === sig) { memo.plan = hit.plan; return hit.plan; }
  const reach = new Set<string>();
  for (const c of own) {
    const rad = cityTerritoryRadius({ q: c.q, r: c.r, pop: c.population, level: 1 }) + 1;
    for (const k of hexKeysWithinRadius(c.q, c.r, rad, map)) {
      if (reach.has(k)) continue;
      const [qs, rs] = k.split(',');
      if (territoryOwnerAt(Number(qs), Number(rs), territoryNodes) === ownerId) reach.add(k);
    }
  }
  const plan = planRoadNetwork(own, map, {
    isTraversable: (q, r) => reach.has(`${q},${r}`),
    extraRoadKeys: roadKeys,
  });
  // R-WEB-ROADS-REACH-CITY-HEX-REGRESSION-Q2 (zgloszenie wlasciciela 2026-11-16): plan `planRoadNetwork` nie zawiera heksow miast
  // (miasto = wezel), wiec droga konczyla sie na heksie SASIADUJACYM z miastem — bez `droga` na heksie miasta renderer nie rysuje
  // ramienia do centrum (maska drogi, road-network.ts). Miasto z krawedzia w planie dostaje heks miasta jako element sieci
  // (ten sam kandydat co kazdy heks planu, reguly kosztu/limitow bez zmian). Miasto bez krawedzi (wyspa, brak sciezki) — bez zmian.
  const linked = new Set(plan.edges.flatMap(e => [e.a, e.b]));
  const cityHexes = own.filter(c => linked.has(c.id)).map(c => `${c.q},${c.r}`);
  memo.plan = new Set([...plan.hexes, ...cityHexes]);
  perMap.set(ownerId, { sig, plan: memo.plan });
  return memo.plan;
}

/** Cache planow drog: obiekt mapy -> wlasciciel -> {podpis wejscia, plan}. */
const ROAD_PLAN_CACHE = new WeakMap<GameMap, Map<number, { sig: string; plan: ReadonlySet<string> }>>();

function fortClaimNewHexes(pick: AutoImprovementPick, nodes: readonly TerritoryNode[], map: GameMap): number {
  const radius = fortKeyRadius(pick.key);
  let gain = 0;
  for (const hk of hexKeysWithinRadius(pick.q, pick.r, radius, map)) {
    const hex = map.hexes[hk];
    if (!hex || hex.terenBazowy === TerenBazowy.Morze || hex.terenBazowy === TerenBazowy.PlytkieMorze) continue;
    const comma = hk.indexOf(',');
    if (comma <= 0) continue;
    const q = Number(hk.slice(0, comma));
    const r = Number(hk.slice(comma + 1));
    if (!Number.isFinite(q) || !Number.isFinite(r)) continue;
    if (territoryOwnerAt(q, r, nodes) === null) gain++;
  }
  return gain;
}

function pickAutoImprovementsStaged(opts: PickAutoImprovementsOpts): AutoImprovementPick[] {
  // The player's explicit Infrastructure profile has a distinct, narrow order: complete the
  // existing own-city road plan (including a legal road waiting for Work) before considering
  // the existing frontier-claim selector. Other profiles and AI retain their established paths.
  const infrastructureCities = opts.playerInfrastructureRoadsFirst
    ? opts.cities.filter(city => (opts.getFocus?.(city) ?? city.ulepszeniaFocus ?? DEFAULT_ULEPSZENIA_FOCUS) === 'infrastruktura')
    : [];
  const stagedCities = opts.cities.filter(city => isFoodStageCity(opts, city));
  if ((stagedCities.length === 0 && infrastructureCities.length === 0) || !opts.territoryNodes) {
    return pickAutoImprovementsSinglePass(opts);
  }
  const otherCities = opts.cities.filter(city => !isFoodStageCity(opts, city));
  const clearingSeed = new Set<string>(opts.clearingHexKeys ?? []);
  const totalBudget = Number.isFinite(opts.improvementBudgetCap)
    ? Math.max(0, opts.improvementBudgetCap as number)
    : Math.floor(Math.max(0, opts.pracaAvailable)
      * Math.max(0, Math.min(100, opts.pracaBudgetPercent ?? 100)) / 100);
  // Stan po wcześniejszych przebiegach TEGO wywołania — kolejne przebiegi nie mogą postawić duplikatu
  // warstwy ani drugi raz zaplanować wycinki tego samego heksu.
  const mergedPlaced = new Map<string, string[]>();
  if (opts.placedImprovements) {
    for (const [hk, v] of opts.placedImprovements) mergedPlaced.set(hk, Array.isArray(v) ? [...v] : [v]);
  }
  const record = (picks: readonly AutoImprovementPick[]): void => {
    for (const pick of picks) {
      const hk = `${pick.q},${pick.r}`;
      if (pick.key === 'wyrab') clearingSeed.add(hk);
      else mergedPlaced.set(hk, [...(mergedPlaced.get(hk) ?? []), pick.key]);
    }
  };
  const sum = (picks: readonly AutoImprovementPick[]): number => picks.reduce((n, p) => n + p.kosztPraca, 0);
  /** Opcje przebiegu po wydatku `spent` (wspólna koperta imperium, pula pomniejszona o wydane). */
  const actionable = actionableDeficitKeys(opts.resourceDeficitKeys);
  const after = (spent: number, extra: Partial<PickAutoImprovementsOpts>): PickAutoImprovementsOpts => ({
    ...opts,
    resourceDeficitKeys: actionable,
    placedImprovements: mergedPlaced,
    pracaAvailable: Math.max(0, opts.pracaAvailable - spent),
    improvementBudgetCap: Math.max(0, totalBudget - spent),
    clearingHexKeys: clearingSeed,
    foodImprovementStages: false,
    ...extra,
  });

  // R-WEB-AUTOIMPROVE-PASTURE-IRRIGATION-NOT-BUILT-Q2 (diagnoza na realnym przepływie, zgłoszenie właściciela 2026-11-08):
  // SONDA „etap czeka na Pracę” (budżet nieograniczony) NIE MOŻE liczyć miast, które w rzeczywistym przebiegu nigdy nie wydadzą
  // ani grosza (efektywny % puli miasta = 0). Dawna sonda zerowała `getPracaBudgetPercent`, więc jedno miasto z suwakiem 0%
  // „miało cel” w E1/E2 (farma/wycinka), przebieg rzeczywisty go nie budował, a `earlierStageIsPending` wstrzymywał WSZYSTKIE
  // niższe etapy WSZYSTKICH miast (E3 trzoda, E4 irygacja, E5…) — wiecznie, przy dowolnie dużej puli (zmierzone: 30 tur,
  // pula 2,5k→3,7k, 0 picków). Czekanie ma sens tylko na budżet, który może dorosnąć (kumulacja puli), nie na budżet 0.
  const cityMayBuild = (c: AutoImprovementCity): boolean =>
    Math.max(0, Math.min(100, opts.getPracaBudgetPercent?.(c) ?? opts.pracaBudgetPercent ?? 100)) > 0;
  const unlimitedBudgetProbe = (o: PickAutoImprovementsOpts): PickAutoImprovementsOpts => ({
    ...o,
    cities: o.cities.filter(cityMayBuild),
    pracaAvailable: Number.MAX_SAFE_INTEGER,
    improvementBudgetCap: Number.MAX_SAFE_INTEGER,
    pracaBudgetPercent: 100,
    getPracaBudgetPercent: undefined,
    pracaSurplusThreshold: 0,
    surplusReport: undefined,
  });

  if (infrastructureCities.length > 0) {
    const roadOpts: PickAutoImprovementsOpts = {
      ...opts,
      cities: infrastructureCities,
      priorityOverride: ROAD_KEYS,
      roadsPass: true,
      fortClaimPass: false,
      surplusReport: undefined,
    };
    const roads = pickAutoImprovementsSinglePass(roadOpts);
    record(roads);
    let combined = [...roads];
    let spent = sum(roads);

    // Infrastructure owns the road/fort ordering, not the whole empire turn. Cities on
    // other profiles must keep progressing while an infrastructure road is being built
    // or is waiting for Work.
    const nonInfrastructureCities = opts.cities.filter(city => !infrastructureCities.includes(city));
    if (nonInfrastructureCities.length > 0) {
      const otherPicks = pickAutoImprovementsStaged({
        ...after(spent, {
          cities: nonInfrastructureCities,
          playerInfrastructureRoadsFirst: false,
        }),
      });
      record(otherPicks);
      combined = [...combined, ...otherPicks];
      spent += sum(otherPicks);
    }

    // Keep the original stage boundary: any road order advances only this stage;
    // frontier forts are considered on a later call after the network is complete.
    if (roads.length > 0) return combined;

    // A valid city-link segment still owns this stage when its cost exceeds today's pool.
    const roadPending = pickAutoImprovementsSinglePass(unlimitedBudgetProbe(roadOpts)).length > 0;
    if (roadPending || opts.cityLimitExhausted !== true) return combined;
    const frontierCandidates = infrastructureCities.flatMap(city => pickAutoImprovementsSinglePass({
      ...after(spent, {}),
      cities: [city],
      priorityOverride: undefined,
      roadsPass: false,
      fortClaimPass: true,
      surplusReport: undefined,
    }));
    // The existing selector still chooses each city's best legal claim. Compare those marginal gains
    // across the player's Infrastructure cities and return one fortification; the next end turn
    // recalculates against territory expanded by this pick.
    const nodes = opts.territoryNodes ?? [];
    let best: AutoImprovementPick | null = null;
    let bestGain = 0;
    for (const pick of frontierCandidates) {
      const gain = fortClaimNewHexes(pick, nodes, opts.map);
      if (gain > bestGain || (gain === bestGain && best !== null && (pick.q < best.q || (pick.q === best.q && pick.r < best.r)))) {
        best = pick;
        bestGain = gain;
      }
    }
    return best ? [...combined, best] : combined;
  }

  // KROK 1 (K2/K3): brakujący surowiec — jego ulepszenie NA PRZÓD. K1 („zywnosc”) tu nie wchodzi.
  const deficitKeys = opts.demandDriven === true ? deficitImprovementKeys(opts.resourceDeficitKeys) : [];
  const deficitCities = deficitKeys.length === 0 ? [] : stagedCities.filter(
    c => (opts.getFocus?.(c) ?? c.ulepszeniaFocus ?? DEFAULT_ULEPSZENIA_FOCUS) === 'zrownowazone',
  );
  let deficitPicks: AutoImprovementPick[] = [];
  if (deficitCities.length > 0) {
    deficitPicks = pickAutoImprovementsSinglePass(after(0, {
      cities: deficitCities,
      priorityOverride: deficitKeys,
      riverForestClearingOnly: false,
      riverHexesOnly: false,
      offRiverClearing: false,
    }));
    record(deficitPicks);
  }
  const deficitSpent = sum(deficitPicks);
  // KROK 0 (R-WEB-AUTOIMPROVE-RIVER-FOREST-FIRST-PRIORITY-Q1, zgłoszenie właściciela 2026-11-05): wycinka lasu
  // PRZY RZECE na polu obywatela (farma możliwa — `wyrabMaSens`) to PIERWSZY krok etapowy żywności: przed E1–E6
  // (farma na rzece bez lasu, trzoda, irygacja, poza rzeką). Niedobór (KROK 1) zostaje przed nią — jego
  // ulepszenie brakującego surowca jest wcześniejszą decyzją właściciela (R4) i kontraktem S3-1 (tartak na
  // niedobór drewna). Ten sam picker i te same bramki co etap E2 (tech, `hexAllowsKey`, budżet puli).
  // ZAŁOŻENIE: nie ustawia `earlierStageIsPending` — wycinka nie blokuje niższych etapów budżetem; jeśli budżet
  // nie wystarcza, wycinka po prostu nie wchodzi w tej turze.
  // ZAŁOŻENIE (dispatch b, „nie odbiera ostatniego lasu tartakowi”): gdy niedobór już stawia ulepszenie w tej turze
  // (tartak na lesie), wycinka rzeczna czeka — inaczej tanie wyręby (2.5 Pracy) zajmują leśne heksy, na których
  // niedobór-tartak miał stanąć w kolejnych turach (kontrakt S3-1, `autoimprove-stages-q1-test.cjs` (s6)).
  const riverClearPicks: AutoImprovementPick[] = stagedCities.length === 0 || deficitPicks.length > 0 ? [] : pickAutoImprovementsSinglePass(after(deficitSpent, {
    cities: stagedCities,
    priorityOverride: ['wyrab'],
    riverForestClearingOnly: true,
    riverHexesOnly: false,
    offRiverClearing: false,
    irrigationNeedsFarm: true,
  }));
  record(riverClearPicks);
  const riverClearSpent = sum(riverClearPicks);
  // Brak limitu liczby sztuk na miasto (decyzja właściciela 2026-11-03): wszystkie miasta etapowe biorą udział w etapach.
  const foodCities = stagedCities;

  // KROK 2: etapy żywnościowe E1…E6.
  //
  // R-WEB-AUTOIMPROVE-PASTURE-IRRIGATION-NOT-BUILT-Q2 (runda 2, BISECT na wyniku wieloturowego przepływu): COMMIT-SPRAWCA
  // cf236dafc (2026-10-29, „Stage food improvements across civilization”). Pętla poniżej kończyła się na PIERWSZYM etapie,
  // który miał jakiekolwiek picki w tej turze (`break`), a „etap wyczerpany” oceniała z odczytu PRZED budową tej tury. W
  // rozwijającej się cywilizacji (obywatele przybywają / zmieniają pola co turę) etap E1 (farma) ma kandydata KAŻDEJ tury —
  // choćby jeden nowy heks — więc E3 (trzoda) i E4 (irygacja) nigdy nie dostawały tury, mimo że Praca leżała niewydana
  // (zmierzone na HEAD r1: 23 z 24 tur wzrostu bez ani jednej trzody; trzoda startuje dopiero, gdy wzrost ustanie).
  // Wersja sprzed cf236dafc (92d124b72) budowała farmy, trzodę i irygację w tych samych turach.
  // Teraz: po zbudowaniu picków etapu (zapis do `mergedPlaced`) sprawdzamy, czy etap ma JESZCZE cel przy nieograniczonym
  // budżecie. Brak celu = etap wyczerpany → przechodzimy do następnego etapu w TEJ SAMEJ turze z resztą budżetu (zgodnie ze
  // specyfikacją właściciela: kolejność farmy → trzoda → irygacja, przejście gdy etap „wyczerpany”, nie gdy zabraknie puli).
  // Jest cel (picki ucięte budżetem) = etap czeka na Pracę → niższe etapy wstrzymane (kolejność nie jest omijana).
  let stagedPicks: AutoImprovementPick[] = [];
  let stagedSpent = 0;
  let earlierStageIsPending = false;
  for (const stage of foodCities.length === 0 ? [] : FOOD_STAGES) {
    const stageExtra: Partial<PickAutoImprovementsOpts> = {
      cities: foodCities,
      priorityOverride: stage.keys,
      riverForestClearingOnly: stage.riverForestClearingOnly === true,
      riverHexesOnly: stage.riverHexesOnly === true,
      offRiverClearing: stage.offRiverClearing === true,
      irrigationNeedsFarm: true,
    };
    const stageOpts = after(riverClearSpent + deficitSpent + stagedSpent, stageExtra);
    const stagePicks = pickAutoImprovementsSinglePass(stageOpts);
    if (stagePicks.length > 0) {
      stagedPicks = [...stagedPicks, ...stagePicks];
      record(stagePicks);
      stagedSpent += sum(stagePicks);
      // Czy etap ma jeszcze cel PO tych pickach (nieograniczony budżet)? Tak → budżet go ucina → czeka na Pracę.
      const leftover = pickAutoImprovementsSinglePass(unlimitedBudgetProbe(
        after(riverClearSpent + deficitSpent + stagedSpent, stageExtra),
      ));
      if (leftover.length > 0) {
        earlierStageIsPending = true;
        break;
      }
      // Tura, w której niedobór surowca właśnie postawił ulepszenie (tartak/kamieniołom…), zachowuje DAWNĄ kolejność „jeden etap
      // na turę”: niedobór ma pierwszeństwo przed wycinką (kontrakt S3-1: lasu pod tartak nie ścina E5 w tej samej turze).
      if (deficitPicks.length > 0) break;
      // Tura, w której etap rozpoczął WYCINKĘ (E2/E5), kończy etapy: wycięty heks staje się kandydatem na farmę (E1) dopiero w
      // kolejnych turach, a rejestr #1 właściciela wymaga „farmy na wyciętych polach PRZED pierwszą trzodą” (E2 < E3).
      if (riverClearPicks.length > 0 || stagePicks.some(p => p.key === 'wyrab')) break; // KROK 0 (wycinka rzeczna) też otwiera wycinkę w tej turze
      continue; // etap wyczerpany tymi pickami — niższy etap w tej samej turze, z resztą budżetu
    }

    // Do not skip a stage just because its valid targets are currently blocked by the Work
    // budget: probe eligibility with an unlimited temporary budget; if a target exists but
    // cannot be built now, later food stages must wait instead of bypassing the chosen priority.
    // ABC-5=A (właściciel): technologia NIE jest powodem czekania — etap bez odblokowanego typu
    // nie ma celu w zasięgu miasta, więc nie blokuje etapów niższych.
    const probePicks = pickAutoImprovementsSinglePass(unlimitedBudgetProbe(stageOpts));
    if (probePicks.length > 0) {
      earlierStageIsPending = true;
      break;
    }
  }
  const stageSpent = riverClearSpent + deficitSpent + stagedSpent;

  // Preserve ordinary forestry fallback only after no food stage has any eligible
  // target. In particular, never let this fallback cut a non-river forest while a
  // farm/livestock/irrigation phase is waiting on the Work budget.
  // R4: dla K2/K3 (`demandDriven`) lista tej sciezki to NADAL tylko zywnosc + ulepszenie brakujacego
  // surowca (picker zawęza `basePriority` — niedobor NIE otwiera reszty listy).
  let fallbackPicks: AutoImprovementPick[] = [];
  let fallbackIsPending = false;
  if (stagedPicks.length === 0 && !earlierStageIsPending && foodCities.length > 0) {
    const fallbackOpts = after(stageSpent, { cities: foodCities });
    fallbackPicks = pickAutoImprovementsSinglePass(fallbackOpts);
    record(fallbackPicks);
    if (fallbackPicks.length === 0) {
      // Jak w etapach: cel czekajacy tylko na Prace wstrzymuje nizszy priorytet (drogi).
      fallbackIsPending = pickAutoImprovementsSinglePass(unlimitedBudgetProbe(fallbackOpts)).length > 0;
    }
  }
  const fallbackSpent = stageSpent + sum(fallbackPicks);

  // KROK 3 (K2/K3, korekta dróg właściciela 2026-10-31): „Drogi powinny być budowane dopiero wtedy, kiedy
  // zaspokoi się wszystkie potrzeby związane z ulepszeniami żywności oraz wszystkie potrzeby związane
  // z surowcami.” Drogi = NAJNIŻSZY priorytet: (1) żaden etap E1–E6 ani ścieżka zapasowa nie ma celu
  // (ani do postawienia teraz, ani czekającego na Pracę), (2) niedobór surowca z możliwym do zbudowania
  // ulepszeniem jest zaspokojony: brak picków kroku 1 w tej turze ORAZ brak celu czekającego na Pracę.
  // ZAŁOŻENIE: niedobór bez ulepszenia terenu (złoto, stal) albo bez miejsca/technologii dla ulepszenia
  // NIE blokuje dróg w nieskończoność — `actionable` odfiltrowuje pierwsze, a probe niżej drugie.
  let roadPicks: AutoImprovementPick[] = [];
  const roadCities = opts.demandDriven === true
    ? foodCities.filter(c => (opts.getFocus?.(c) ?? c.ulepszeniaFocus ?? DEFAULT_ULEPSZENIA_FOCUS) === 'zrownowazone')
    : [];
  const foodAndFallbackDone = riverClearPicks.length === 0 && stagedPicks.length === 0 && !earlierStageIsPending
    && fallbackPicks.length === 0 && !fallbackIsPending
    && deficitPicks.length === 0;
  let deficitPendingMemo: boolean | undefined;
  const deficitIsPendingNow = (): boolean => {
    if (deficitPendingMemo !== undefined) return deficitPendingMemo;
    deficitPendingMemo = deficitCities.length > 0 && pickAutoImprovementsSinglePass(unlimitedBudgetProbe(after(0, {
      cities: deficitCities,
      priorityOverride: deficitKeys,
      riverForestClearingOnly: false,
      riverHexesOnly: false,
      offRiverClearing: false,
    }))).length > 0;
    return deficitPendingMemo;
  };

  // KROK 2b — E-FORT (R-WEB-AUTO-FORT-CLAIM-Q1, właściciel 2026-10-31): fort/posterunek na cennym terenie
  // (złoże/góry) na granicy dostępnej budowy, ale TYLKO gdy limit miast jest wyczerpany (`cityLimitExhausted`),
  // PO żywności (E1–E6 + zapasowa) i PO kroku niedoboru, PRZED drogami (drogi zostają najniższym priorytetem —
  // czekają także na cel fortu czekający na Pracę). K2/K3 (`demandDriven` + „zrównoważone”); K1 i profile
  // „surowce”/„infrastruktura” bez zmian. Budżet: te same pułapy co reszta (gracz sztywny %, AI 100%).
  let fortPicks: AutoImprovementPick[] = [];
  let fortIsPending = false;
  if (
    opts.cityLimitExhausted === true && roadCities.length > 0 && foodAndFallbackDone
    && !deficitIsPendingNow()
  ) {
    const fortOpts = after(fallbackSpent, {
      cities: roadCities,
      fortClaimPass: true,
      surplusReport: undefined,
      riverForestClearingOnly: false,
      riverHexesOnly: false,
      offRiverClearing: false,
    });
    fortPicks = pickAutoImprovementsSinglePass(fortOpts);
    record(fortPicks);
    if (fortPicks.length === 0) {
      fortIsPending = pickAutoImprovementsSinglePass({ ...unlimitedBudgetProbe(fortOpts), surplusReport: fortOpts.surplusReport }).length > 0;
    }
  }
  const fortSpent = fallbackSpent + sum(fortPicks);
  // R-WEB-AUTO-FORT-DIAG-Q1: powod wejscia/pominiecia kroku E-FORT (TYLKO log; wynik pickera bez zmian).
  const fortSink = resolveDecisionSink(opts.onDecision);
  if (fortSink && opts.cityLimitExhausted === true) {
    let gate: string;
    if (roadCities.length === 0) gate = 'brak miasta w profilu zrownowazone / demandDriven=false';
    else if (stagedPicks.length > 0 || earlierStageIsPending) gate = 'zywnosc E1-E6 w toku';
    else if (fallbackPicks.length > 0 || fallbackIsPending) gate = 'sciezka zapasowa w toku';
    else if (deficitPicks.length > 0) gate = 'niedobor: ulepszenie postawione w tej turze';
    else if (deficitIsPendingNow()) gate = 'niedobor: deficit pending (cel czeka na Prace/budzet)';
    else gate = 'wejscie';
    fortSink({
      cityId: roadCities[0]?.id ?? opts.cities[0]?.id ?? '', scope: 'fort', reason: `e-fort bramka: ${gate}`,
      detail: {
        cityLimitExhausted: true, roadCities: roadCities.length, stagedPicks: stagedPicks.length, earlierStageIsPending,
        fallbackPicks: fallbackPicks.length, fallbackIsPending, deficitPicks: deficitPicks.length,
        fortPicks: fortPicks.length, fortIsPending,
      },
    });
  } else if (fortSink) {
    fortSink({ cityId: opts.cities[0]?.id ?? '', scope: 'fort', reason: 'e-fort bramka: limit miast NIE wyczerpany (cityLimitExhausted!==true)', detail: { cityLimitExhausted: opts.cityLimitExhausted ?? null } });
  }

  if (
    roadCities.length > 0
    && foodAndFallbackDone
    && fortPicks.length === 0 && !fortIsPending
  ) {
    const deficitIsPending = deficitIsPendingNow();
    if (!deficitIsPending) {
      roadPicks = pickAutoImprovementsSinglePass(after(fortSpent, {
        cities: roadCities,
        priorityOverride: ROAD_KEYS,
        roadsPass: true,
        surplusReport: undefined,
        riverForestClearingOnly: false,
        riverHexesOnly: false,
        offRiverClearing: false,
      }));
      record(roadPicks);
    }
  }
  const sideSpent = fortSpent + sum(roadPicks);

  // Selected non-food profiles remain active in the same call. Charge their picks
  // against the same empire envelope, after the currently active food phase.
  const normalPicks = otherCities.length === 0 ? [] : pickAutoImprovementsSinglePass(after(sideSpent, { cities: otherCities }));
  record(normalPicks);
  const normalSpent = sideSpent + sum(normalPicks);

  // KROK 7 (R-WEB-AUTOIMPROVE-RIVER-FOREST-CLEAR-NO-CITIZEN-Q1, decyzja właściciela ABC odp. B + dopisek 2026-11-05):
  // wycinka lasu PRZY RZECE także na heksie BEZ obywatela (Łąka/Równina — pod farmę; profil Żywność/Zrównoważony i AI).
  // OSTATNI krok i WYŁĄCZNIE z reszty budżetu: pusty heks bez obywatela niczego nie produkuje, więc odroczenie go nic nie
  // kosztuje, a wpięcie w etapy E-x (zmierzone) przejmowało całą turę etapu i blokowało ścieżkę zapasową/niższe etapy.
  // Warunek braku zagłodzenia: żaden wcześniejszy cel (etap, ścieżka zapasowa, fort, niedobór) nie czeka na Pracę.
  // Limit: `RIVER_CLEAR_NO_CITIZEN_MAX_PER_CITY` na miasto/przebieg. Heks po wycince zostaje czysty do czasu obywatela
  // (farma/irygacja/trzoda nadal tylko z obywatelem — `hexAllowsKey`).
  const noCitizenFloor = opts.riverClearNoCitizenPoolFloor ?? RIVER_CLEAR_NO_CITIZEN_POOL_FLOOR;
  let noCitizenClearPicks: AutoImprovementPick[] = [];
  if (
    stagedCities.length > 0 && !earlierStageIsPending && !fallbackIsPending && !fortIsPending
    && (deficitCities.length === 0 || !deficitIsPendingNow())
  ) {
    noCitizenClearPicks = pickAutoImprovementsSinglePass(after(normalSpent, {
      pracaAvailable: Math.max(0, opts.pracaAvailable - normalSpent - noCitizenFloor),
      improvementBudgetCap: Math.max(0, totalBudget - normalSpent - noCitizenFloor),
      cities: stagedCities,
      priorityOverride: ['wyrab'],
      riverForestClearingOnly: true,
      riverHexesOnly: false,
      offRiverClearing: false,
      irrigationNeedsFarm: true,
      riverClearNoCitizenPass: true,
      surplusReport: undefined,
    }));
    record(noCitizenClearPicks);
  }
  return [...deficitPicks, ...riverClearPicks, ...stagedPicks, ...fallbackPicks, ...fortPicks, ...roadPicks, ...normalPicks, ...noCitizenClearPicks];
}

/** Zdarzenie diagnostyczne pickera (R-WEB-AUTOIMPROVE-LIVE-HOOKS-Q1). */
export interface AutoImproveDecisionEvent {
  cityId: string;
  /** `miasto` = podsumowanie bramek miasta; `las` = decyzja dla heksu lasu (wycinka); `fort` = krok E-FORT (R-WEB-AUTO-FORT-DIAG-Q1). */
  scope: 'miasto' | 'las' | 'fort';
  hex?: string;
  verdict?: 'wybrany' | 'odrzucony';
  reason: string;
  detail?: Record<string, unknown>;
}

/** Sink decyzji: jawny callback albo flaga globalna `__civAutoImproveDebug` (console.debug); inaczej undefined. */
function resolveDecisionSink(
  explicit: ((e: AutoImproveDecisionEvent) => void) | undefined,
): ((e: AutoImproveDecisionEvent) => void) | undefined {
  if (explicit) return explicit;
  const flag = (globalThis as { __civAutoImproveDebug?: unknown }).__civAutoImproveDebug;
  if (!flag) return undefined;
  if (typeof flag === 'function') return flag as (e: AutoImproveDecisionEvent) => void;
  return (e) => { console.debug('[autoImprove]', JSON.stringify(e)); };
}

function pickAutoImprovementsSinglePass(opts: PickAutoImprovementsOpts): AutoImprovementPick[] {
  const {
    cities,
    ownerId,
    map,
    territoryNodes,
    placedImprovements,
    unlockedTechs,
    getFocus = c => c.ulepszeniaFocus ?? DEFAULT_ULEPSZENIA_FOCUS,
    getWorkedHexKeys,
    pracaBudgetPercent = 100,
    getPracaBudgetPercent,
    pracaSurplusThreshold = 0,
    skipWyrab = false,
    demandDriven = false,
    resourceDeficitKeys,
    surplusReport,
    civArchetype,
    playerEra,
    isImprovementAllowedForCiv: civGate = isImprovementAllowedForCiv,
    priorityOverride,
    riverForestClearingOnly = false,
    riverHexesOnly = false,
    offRiverClearing = false,
    clearingHexKeys,
    irrigationNeedsFarm = false,
    roadsPass = false,
    fortClaimPass = false,
    riverClearNoCitizenPass = false,
  } = opts;

  if (cities.length === 0 || !territoryNodes) return [];
  const dbg = resolveDecisionSink(opts.onDecision);
  let passLabel = '';
  let passIsProbe = false;

  // ZASADA 1 (runda 4): stan niedoboru jest WSPÓLNY dla całego wywołania — `resourceDeficitKeys`
  // jest polityką PAŃSTWA (magazyn surowców jest państwowy), nie miasta.
  const deficitActive = hasNonFoodResourceDeficit(resourceDeficitKeys);
  if (surplusReport) surplusReport.deficitActive = deficitActive;
  // R4: ulepszenia BRAKUJĄCYCH surowców (tylko z nich niedobór może coś „otworzyć” w K2/K3).
  const deficitOpenKeys: ReadonlySet<ImprovementKey> = deficitActive
    ? new Set<ImprovementKey>(deficitImprovementKeys(resourceDeficitKeys))
    : new Set<ImprovementKey>();

  let pracaLeft = opts.pracaAvailable;
  const reserve = opts.pracaSurplusThreshold ?? 0;
  if (pracaLeft <= reserve) return [];

  // R-AUTO-PRACA-BUDZET-PROCENT-Q1=B: dostępnaPula = stan puli Pracy NA KONIEC TURY (po całej
  // ekonomii/upkeepie, przed wydatkiem auto-managera) W MOMENCIE WEJŚCIA w ten blok tej tury,
  // zamrożona TU, PRZED jakimkolwiek wydatkiem w tym wywołaniu — kolejne picki (tego i innych
  // miast) nie przesuwają bazy % w dół razem z malejącym pracaLeft.
  // / EN: available pool = the Work pool's state AT TURN END (after the whole turn's
  // economy/upkeep, before the auto-manager's spend), AT THE MOMENT this call runs this turn,
  // frozen HERE, BEFORE any spend in this call — later picks (this city's or another's) don't
  // shift the % base downward together with the shrinking pracaLeft.
  const globalPracaPulaAtEntry = opts.pracaAvailable;

  // R-AUTO-PRACA-BUDZET-PROCENT-Q1=B (runda 2): licznik WSPÓLNY dla CAŁEGO wywołania (wszystkich
  // miast razem) — NIE per-miasto. To jest sedno naprawy: każde miasto sprawdza swój % przeciwko
  // TEMU SAMEMU dzielonemu licznikowi (globalSpent), więc łączny wydatek wszystkich miast razem
  // jest ograniczony do pct%×pula, niezależnie od liczby miast N (dawny błąd: `spentThisCity`
  // resetował się PER MIASTO, więc N miast mogło razem wydać do N×pct%).
  // / EN: SHARED counter for the WHOLE call (all cities together) — NOT per city. This is the
  // core of the fix: every city checks its own % against this SAME shared counter (globalSpent),
  // so the total spend across all cities together is capped at pct%×pool, regardless of city
  // count N (old bug: `spentThisCity` reset PER CITY, so N cities could together spend up to
  // N×pct%).
  let globalSpent = 0;

  // R-AUTO-PRACA-BUDZET-PROCENT-Q3=B (2026-08-14, decyzja właściciela): pułap NADRZĘDNY
  // całego imperium, policzony RAZ z `pracaBudgetPercent` (polityka imperium przekazana przez
  // wołającego), NIGDY z per-miasto override zwróconego przez `getPracaBudgetPercent`. Bez tego
  // pułapu jedno miasto z override wyższym niż polityka imperium (np. 80% vs polityka 20%) mogło
  // wydać całą swoją część ze WSPÓLNEGO licznika `globalSpent`, zanim wspólny pułap w ogóle
  // wszedłby w grę — Evaluator zmierzył 80% CAŁEJ puli imperium wydane przy nominalnych 20%.
  // „Autopraca działa z budżetu całej cywilizacji, a nie z budżetu miasta" (słowa właściciela) —
  // kolejność wydatku ustala WYŁĄCZNIE `id` miasta, NIE override; override zmienia efektywny
  // pułap TEGO miasta (`imperiumBudgetCap` niżej) TYLKO gdy jest NIŻSZY niż polityka imperium —
  // gdy jest WYŻSZY, nie daje ani pierwszeństwa, ani większego udziału.
  // / EN: OVERARCHING empire-wide cap, computed ONCE from `pracaBudgetPercent` (the empire
  // policy passed by the caller), NEVER from a per-city override returned by
  // `getPracaBudgetPercent`. Without this cap, one city with an override higher than the empire
  // policy (e.g. 80% vs a 20% policy) could spend its whole share of the SHARED `globalSpent`
  // counter before the shared cap ever kicked in — the Evaluator measured 80% of the WHOLE
  // empire pool spent at a nominal 20%. "Auto-work runs off the whole civilization's budget, not
  // the city's" (owner's words) — spend order is decided ONLY by the city's `id`, NOT by the
  // override; the override changes this city's effective cap (`imperiumBudgetCap` below) ONLY
  // when it's LOWER than the empire policy — when it's HIGHER, it grants neither priority nor a
  // bigger share.
  const imperiumPercentClamped = Math.max(0, Math.min(100, pracaBudgetPercent));
  const imperiumBudgetCap = Math.max(
    0,
    Math.min(
      globalPracaPulaAtEntry,
      Number.isFinite(opts.improvementBudgetCap)
        ? (opts.improvementBudgetCap as number)
        : (imperiumPercentClamped / 100) * globalPracaPulaAtEntry,
    ),
  );

  const workingPlaced = new Map<string, string[]>();
  if (placedImprovements) {
    for (const [hk, v] of placedImprovements) {
      workingPlaced.set(hk, Array.isArray(v) ? [...v] : [v]);
    }
  }

  // P-STADNINA-KONIE-KOSZT-ROZBUDOWY-Q1 (runda 3, decyzja orkiestratora Zarzut 2): TEN SAM
  // odczyt magazynu 'kon' imperium co main.ts::citySurowceSumForOwner/refreshBuildApi
  // (symetrycznie do gracza) — żeby AI/automat miasta mogło budować stadninę POZA złożem konia
  // gdy magazyn imperium ma >= STADNINA_HORSE_COST (50), zamiast trwale tracić tę zdolność po
  // retirowaniu Modelu B (livestock-unlock.ts, runda 2). `cities` tu to ZAWSZE realne obiekty
  // `City` (game/cities.ts) zawężone przez wołającego do JEDNEGO ownera (main.ts:
  // `autoImpCities` filtrowane po `c.ownerId === hOid`; ai.ts: `myCities`, komentarz tamże:
  // "AutoImprovementCity jest tylko WĘŻSZYM widokiem tego samego obiektu") — `AutoImprovementCity`
  // po prostu nie deklaruje pola `surowce` w swoim (węższym) typie, mimo że ono tam jest w
  // runtime. Sumowanie PO `ownerId === ownerId` (defensywnie, na wypadek gdyby wołający kiedyś
  // przekazał mieszaną listę) — bez zmiany sygnatury `pickAutoImprovements` ani wołających
  // (main.ts/ai.ts), więc naprawa mieści się WYŁĄCZNIE w tym pliku (allowlista rundy 3).
  const horseStockAvailable = cities.reduce((sum, c) => {
    if (c.ownerId !== ownerId) return sum;
    const surowce = (c as unknown as { surowce?: Record<string, number> }).surowce;
    return sum + (surowce?.kon ?? 0);
  }, 0);
  // `tradeRouteKonUnlocked` (Temat #4, trasa handlowa) NIE jest dziś derywowalne z samych
  // `AutoImprovementCity`/`cities` — wymagałoby dowiezienia `tradeRouteResourceGrants` przez
  // wołającego (main.ts/ai.ts, POZA allowlistą tej rundy). Zostaje `false` (bezpieczny domyślny,
  // TAKI SAM jak zachowanie AI PRZED tą rundą — brak regresji, tylko brak jeszcze tej DRUGIEJ,
  // niezależnej ścieżki darmowego dostępu dla automatu; osobny wąski dodatek jeśli właściciel
  // zechce równości również na tym torze).
  const state: ImprovementBuildState = {
    map,
    cityNodes: cities.map(c => ({ q: c.q, r: c.r, pop: c.population, level: 1 })),
    territoryNodes,
    playerOwnerIdNum: ownerId,
    placedImprovements: workingPlaced,
    researchedTechs: unlockedTechs,
    playerCivArchetype: civArchetype,
    playerEra,
    horseStockAvailable,
    tradeRouteKonUnlocked: false,
  };
  // R-WEB-ROAD-PAVED-DIRECT-BUILD-OR-UPGRADE-Q1: auto-ulepszenia NIE stawiają brukowanej od zera
  // (ich koszt to 25, a od zera gracz płaci 40) — zostaje dotychczasowa reguła „najpierw droga”.
  const qualifies = buildImprovementQualifier(state, { direktBruk: false });

  // R-AI-WYRAB-PRZY-RZECE-FARMY-Q1 (runda 2): heksy z rzeką NA heksie — priorytet przy
  // wyborze NASTĘPNEGO heksu w pętli „heks po heksie" niżej. Ta sama definicja co
  // `buildRiverHexSet` w map/improvement-build.ts (tam nieeksportowana, a tego pliku
  // allowlista rundy 2 nie obejmuje): heks należy do rzeki, jeśli leży na którejś ze
  // ścieżek rzek wygenerowanej mapy. Liczone RAZ na wywołanie, nie per miasto.
  const riverHexKeys = new Set<string>();
  for (const path of map.riverPaths ?? []) {
    for (const p of path) riverHexKeys.add(`${p.q},${p.r}`);
  }

  // R-WEB-AUTOIMPROVE-STAGES3-Q1, S3-1 (właściciel 2026-10-31): „DOSTĘP DO WODY” dla tartaku/obozu = heks NA rzece
  // albo SĄSIADUJĄCY z heksem rzeki — TA SAMA definicja co irygacja (`isRiverAdjacent`, map/improvement-build.ts:~940:
  // własny `rzeka.obecna` LUB heks w `riverPaths` LUB sąsiad w `riverPaths`). Jezioro/morze NIE wchodzą do TEJ definicji
  // (`hasRiverAccess` = rzeka-only, priorytety E1–E3); od 2026-11-02 (FRESHWATER-LAKE-Q1) rezerwację tartaku/obozu rozszerza
  // `foodReservedHex` o jezioro i sąsiada z samym `rzeka.obecna`; morze/ocean nigdy. Liczone RAZ na wywołanie.
  const riverNeighborKeys = (hk: string): string[] => {
    const [qs, rs] = hk.split(',');
    const q = Number(qs); const r = Number(rs);
    return [`${q + 1},${r}`, `${q - 1},${r}`, `${q},${r + 1}`, `${q},${r - 1}`, `${q + 1},${r - 1}`, `${q - 1},${r + 1}`];
  };
  // Heks NA rzece (`riverPaths` albo własne `rzeka.obecna`) — pierwszy człon `hasRiverAccess` i klucz sortowania „rzeka przed sąsiadem”.
  const isOnRiver = (hk: string): boolean => riverHexKeys.has(hk) || map.hexes[hk]?.rzeka?.obecna === true;
  const riverAccessMemo = new Map<string, boolean>();
  const hasRiverAccess = (hk: string): boolean => {
    const hit = riverAccessMemo.get(hk);
    if (hit !== undefined) return hit;
    let v = isOnRiver(hk);
    if (!v) v = riverNeighborKeys(hk).some(n => riverHexKeys.has(n));
    riverAccessMemo.set(hk, v);
    return v;
  };
  // R-WEB-AUTOCLEAR-PRIORITY-LIVE-Q1 (zgłoszenie właściciela 2026-11-01, Rodos: „system mógł budować farmę, a robi trzodę”;
  // r2: decyzja orkiestratora ABC-B): heks „Z RZEKĄ” w etapach E1–E3 (farma / wycinka / trzoda) = heks NA rzece
  // (`riverPaths` albo własne `rzeka.obecna`) LUB SĄSIADUJĄCY z rzeką — dokładnie `hasRiverAccess` (jedno źródło definicji,
  // bez duplikacji). Samo `riverPaths` pomijało część rzek (nowa gra, ziarno 778899: 1961 heksów `rzeka.obecna`, 1173 w `riverPaths`),
  // a heks przy rzece dostawał farmę dopiero w E5, za trzodą i irygacją.
  // r3 (zarzut Evaluatora r2 #1): sąsiad z własnym `rzeka.obecna` (rzeka WIDOCZNA na mapie, bez wpisu w `riverPaths`) też liczy się
  // jako „przy rzece” DLA PICKERA FOOD (E1–E3). Celowo NIE zmieniamy `hasRiverAccess` (tartak/obóz, `isRiverAdjacent`/irygacja
  // zostają bez zmian — osobny temat), tylko rozszerzamy `onRiverHex`. Sweep 778899: 11/200 układów wcześniej miało trzodę przed farmą.
  // R-WEB-IRRIGATION-RIVER-DEFINITION-UNIFY-Q1: JEDNA wspólna definicja z `map/improvement-build.ts` (`isHexNearRiver`) — ta sama co ręczna
  // budowa irygacji, kwalifikator i tooltipy (semantyka identyczna z dawnym `hasRiverAccess || sąsiad z rzeka.obecna`). Memo per wywołanie.
  const onRiverMemo = new Map<string, boolean>();
  const onRiverHex = (hk: string): boolean => {
    const hit = onRiverMemo.get(hk);
    if (hit !== undefined) return hit;
    const [qs, rs] = hk.split(',');
    const v = isHexNearRiver(map, Number(qs), Number(rs), riverHexKeys);
    onRiverMemo.set(hk, v);
    return v;
  };

  // R-WEB-FRESHWATER-ACCESS-LAKE-Q1: heks ZAREZERWOWANY pod żywność = słodka woda (rzeka na heksie/sąsiedzie, także sama
  // `rzeka.obecna` sąsiada, albo jezioro — `map/freshwater.ts`). Używany WYŁĄCZNIE do blokady tartaku/obozu; priorytety E1–E3
  // (`onRiverHex`/`hasRiverAccess`) zostają rzeką-only. Memo per wywołanie pickera.
  const foodReservedMemo = new Map<string, boolean>();
  const foodReservedHex = (hk: string): boolean => {
    const hit = foodReservedMemo.get(hk);
    if (hit !== undefined) return hit;
    const [qs, rs] = hk.split(',');
    const v = hasRiverAccess(hk) || isFreshwaterReservedHex(map, Number(qs), Number(rs));
    foodReservedMemo.set(hk, v);
    return v;
  };

  // E-FORT (R-WEB-AUTO-FORT-CLAIM-Q1): osobny przebieg z tymi samymi pułapami budżetu co reszta pickera.
  if (fortClaimPass) {
    return pickFortClaims({
      opts, cities, workingPlaced, qualifies, unlockedTechs, civGate, pracaLeft, reserve,
      imperiumBudgetCap, globalPracaPulaAtEntry, pracaBudgetPercent, getPracaBudgetPercent,
    });
  }

  // R-WEB-AUTO-FORT-DIAG-Q1 (U-3): okręgi WŁASNYCH fortów/posterunków (węzły terytorium właściciela + warstwy bez węzła,
  // np. postawione wcześniej w tym wywołaniu — obcy fort zawsze ma węzeł) dla FAZY 0. Liczone leniwie, raz na przebieg.
  let ownFortCircles: { q: number; r: number; rad: number }[] | null = null;
  const getOwnFortCircles = (): { q: number; r: number; rad: number }[] => {
    if (ownFortCircles) return ownFortCircles;
    const out: { q: number; r: number; rad: number }[] = [];
    const nodeAt = new Set<string>();
    for (const n of territoryNodes ?? []) {
      if (!n.isFort && !n.isOutpost) continue;
      nodeAt.add(`${n.q},${n.r}`);
      if (n.ownerId === ownerId) out.push({ q: n.q, r: n.r, rad: cityTerritoryRadius(n) });
    }
    for (const [hk, layers] of workingPlaced) {
      if (nodeAt.has(hk)) continue;
      const [qs, rs] = hk.split(',');
      for (const l of layers) {
        if (l === 'fort' || l === 'posterunek') out.push({ q: Number(qs), r: Number(rs), rad: fortKeyRadius(l) });
      }
    }
    ownFortCircles = out;
    return out;
  };

  const orderedCities = [...cities].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const picks: AutoImprovementPick[] = [];
  // R5: wycinka w toku / zaplanowana wcześniej w tym wywołaniu liczy się jak już zaplanowana.
  const scheduledWyrabHexes = new Set<string>(clearingHexKeys ?? []);

  for (const city of orderedCities) {
    if (pracaLeft <= reserve) break;

    const focus = getFocus(city);
    // R-WEB-AUTOIMPROVE-SIMPLE-FOOD-RULE-NO-TOGGLES-Q1 (właściciel 2026-11-04): automat ZAWSZE może wycinać las, ale
    // WYŁĄCZNIE pod ulepszenia żywnościowe (farma → irygacja) i tylko na polach z obywatelami (`hexAllowsKey`,
    // `wyrabMaSens`) — dawny przełącznik „Wolno wycinać las” (R4-Q2=C, `getSkipWyrab`) USUNIĘTY. Krok 0 (rzeka) i E5
    // idą tą samą drogą co wcześniej; zabezpieczenia drewna (`lesneMin`, tartak/obóz na heksie) bez zmian.
    const citySkipWyrab = skipWyrab;
    // R3, ABC-A=C: K1 (profil „Żywność”) nigdy nie stawia tartaku ani obozu — także przy `priorityOverride` (E6).
    // R4 (właściciel 2026-10-31, K2 gracz „Zrównoważone” i K3 AI — jedna logika): „Niedobór ma tylko otwierać
    // ulepszenia brakującego surowca, nic więcej.” Pod popytem lista = ŻYWNOŚĆ + ulepszenia WYŁĄCZNIE
    // brakujących surowców (`deficitImprovementKeys`, jedno źródło prawdy: `IMPROVEMENT_FOR_DEFICIT`)
    // + (tylko przebieg `roadsPass`) drogi. Fort/posterunek (FAZA 0) i reszta listy są tu zamknięte zawsze.
    // Profile „Żywność” (K1), „surowce” i „infrastruktura” oraz wywołania bez `demandDriven` — bez zmian.
    const demandActive = demandDriven && focus === 'zrownowazone';
    const basePriority = (priorityOverride ?? prioritiesForUlepszeniaFocus(focus, citySkipWyrab))
      .filter(k => focus !== 'zywnosc' || !FOREST_BUILDING_KEYS.has(k))
      .filter(k => !demandActive
        || k === 'wyrab'
        || ULEPSZENIA_FOOD_ONLY_ZROWNOWAZONE.includes(k)
        || deficitOpenKeys.has(k)
        || (roadsPass && ROAD_KEY_SET.has(k)));
    // R-WEB-AUTOIMPROVE-SIMPLE-FOOD-RULE-NO-TOGGLES-Q1 (właściciel 2026-11-04, ABC A + A): ulepszenia ŻYWNOŚCIOWE
    // (`FOOD_IMPROVEMENT_KEYS`) stoją ZAWSZE tylko na heksie z obywatelem — dla gracza (każdy profil) i AI jednakowo, bez
    // przycisku „Tylko pola z obywatelami”. Heks centrum miasta liczy się jako pracowany (okolica.ts:626 — plony bez obywatela;
    // `workedHexCoordsForCity` go wyklucza, R4 KOREKTA F). Wyjątek: obóz łowiecki (poza zbiorem). Ulepszenia surowcowe i
    // reszta (kopalnie, tartak, stadnina, forty, drogi) NIE podlegają regule obywateli. Bez `getWorkedHexKeys` (wołający
    // testowi bez danych o obywatelach) filtr nie ma z czego skorzystać — heksy nieograniczone, jak dotąd.
    const foodWorkedKeys: ReadonlySet<string> | null = getWorkedHexKeys
      ? new Set<string>([...getWorkedHexKeys(city), `${city.q},${city.r}`])
      : null;

    // ---------------------------------------------------------------------
    // ZASADA 1 (runda 4) — BUDOWANIE NAPĘDZANE POPYTEM.
    // Domyślnie (brak niedoboru) lista typów zawęża się do `ULEPSZENIA_FOCUS_ZYWNOSC`;
    // przy niedoborze wraca pełna lista profilu (a `improvementPriorityForDeficits`
    // w ai.ts przestawia w niej niedobór na przód — te dwa mechanizmy są rozłączne:
    // TAMTEN zmienia KOLEJNOŚĆ, TEN zmienia ZAKRES).
    // Dotyczy WYŁĄCZNIE profilu `zrownowazone` (AI CYWILIZACJI nie ustawia
    // `ulepszeniaFocus`, więc `getFocus` zwraca dla niej DEFAULT_ULEPSZENIA_FOCUS =
    // `zrownowazone`); trzy pozostałe profile automatu gracza są jawnym wyborem gracza
    // i zostają nietknięte (kryterium 5 dispatchu rundy 4).
    // ---------------------------------------------------------------------
    if (surplusReport && demandActive) surplusReport.demandActive = true;
    // cityBudgetCap = pułap TEGO miasta na WSPÓLNY, dzielony licznik globalSpent (nie osobna
    // koperta — patrz komentarz przy globalSpent wyżej). Przy jednakowym % dla wszystkich miast
    // (typowy przypadek) to i tak daje dokładnie jeden wspólny budżet pct%×pula.
    // / EN: cityBudgetCap = THIS city's ceiling on the SHARED globalSpent counter (not a separate
    // envelope — see the globalSpent comment above). With the same % for every city (the typical
    // case) this still yields exactly one shared budget of pct%×pool.
    const cityPercent = Math.max(0, Math.min(100, getPracaBudgetPercent?.(city) ?? pracaBudgetPercent));
    const cityBudgetCap = (cityPercent / 100) * globalPracaPulaAtEntry;
    // R-AUTO-PRACA-BUDZET-PROCENT-Q3=B (2026-08-14): pułap tego miasta na WSPÓLNY licznik
    // globalSpent NIGDY nie może przebić nadrzędnego pułapu imperium (`imperiumBudgetCap`,
    // policzonego z polityki imperium — patrz komentarz przy jego deklaracji). Kolejność wydatku
    // (które miasto pierwsze sięgnie po resztę wspólnej puli) ustala WYŁĄCZNIE `id` miasta
    // (`orderedCities`), NIE override. Override miasta (`cityBudgetCap` wyżej może być wyższy niż
    // `imperiumBudgetCap`, np. 80% vs polityka 20%) w takim wypadku nie daje ani pierwszeństwa,
    // ani większego udziału — `effectiveCityCap` i tak zaciska się do `imperiumBudgetCap`.
    // Override ma realny skutek tylko gdy jest NIŻSZY niż `imperiumBudgetCap` — wtedy to on jest
    // ciaśniejszym pułapem tego miasta.
    // / EN: this city's ceiling on the SHARED globalSpent counter can NEVER exceed the
    // overarching empire cap (`imperiumBudgetCap`, computed from the empire policy — see its
    // declaration comment). Spend order (which city gets first crack at the rest of the shared
    // pool) is decided ONLY by the city's `id` (`orderedCities`), NOT by the override. A city's
    // override (`cityBudgetCap` above may be higher than `imperiumBudgetCap`, e.g. 80% vs a 20%
    // policy) grants neither priority nor a bigger share in that case — `effectiveCityCap` still
    // clamps down to `imperiumBudgetCap`. The override has a real effect only when it's LOWER
    // than `imperiumBudgetCap` — then it becomes this city's tighter cap.
    const effectiveCityCap = Math.min(cityBudgetCap, imperiumBudgetCap);

    const radius = cityTerritoryRadius({ q: city.q, r: city.r, pop: city.population, level: 1 }) + 1;
    let candidateHexes = hexKeysWithinRadius(city.q, city.r, radius, map)
      .map(k => {
        const [qs, rs] = k.split(',');
        return { q: Number(qs), r: Number(rs) };
      })
      .sort((a, b) => (a.q - b.q) || (a.r - b.r));

    // ---------------------------------------------------------------------
    // ZASADA 2 — [ZMIENIONA w R-WEB-AUTOIMPROVE-SIMPLE-FOOD-RULE-NO-TOGGLES-Q1, właściciel 2026-11-04]: filtr „tylko pola z
    // obywatelami” nie jest już przełącznikiem ani regułą całego automatu. Dotyczy WYŁĄCZNIE ulepszeń żywnościowych
    // (`FOOD_IMPROVEMENT_KEYS`, patrz `hexAllowsKey` niżej); złoża i reszta ulepszeń surowcowych nie mają filtra, więc heks
    // bez obywatela nie jest już wycinany z listy kandydatów.
    // ---------------------------------------------------------------------
    // R-WEB-AI-STADNINA-FORT-TERRITORY-SCAN-Q1: ta sama reguła terytorium co budowa gracza (improvement-build.ts):
    // miasto + forty/posterunki WŁASNEGO właściciela. Złoże konia (`hexHasHorseDeposit`, także stare zapisy
    // `zloze==='konie'`) w kole własnego fortu/posterunku, poza pierścieniem miasta, trafia do kandydatów
    // NAJBLIŻSZEGO własnego miasta (remis: mniejsze id). Stadnina nie jest ulepszeniem żywnościowym — filtr
    // obywateli jej nie dotyczy (jak dla złóż w pierścieniu miasta).
    const fortHorseExtra = new Set<string>();
    const inCityRing = new Set(candidateHexes.map(h => `${h.q},${h.r}`));
    for (const n of territoryNodes) {
      if (!(n.isFort || n.isOutpost) || n.ownerId !== ownerId) continue;
      const fr = cityTerritoryRadius(n);
      for (const k of hexKeysWithinRadius(n.q, n.r, fr, map)) {
        if (inCityRing.has(k) || fortHorseExtra.has(k)) continue;
        const hx = map.hexes[k];
        if (!hx || !hexHasHorseDeposit(hx)) continue;
        const [qs, rs] = k.split(',');
        const hq = Number(qs), hr = Number(rs);
        let best: typeof cities[number] | null = null;
        let bd = Infinity;
        for (const c of cities) {
          const d = axialDistance(hq, hr, c.q, c.r);
          if (d < bd || (d === bd && best !== null && c.id < best.id)) { bd = d; best = c; }
        }
        if (best && best.id === city.id) fortHorseExtra.add(k);
      }
    }
    // R-WEB-AI-FOOD-ONLY-WORKED-HEXES-Q1 (decyzja właściciela 2026-11-03/04: „Jeżeli gracz ma zaznaczone, że ulepszenie pod
    // żywność ma być tylko na terenach, gdzie są obywatele, to tak ma być i koniec”): dawne wyjątki rzeczne
    // (R-WEB-AUTOCLEAR-RIVER-FOREST-PRIORITY-Q2 `riverForestPrepHex` — wycinka lasu na rzece oraz R-WEB-AUTO-IMPROVE-Q3
    // `riverClearedFarmHex` — farma na wyciętym heksie rzeki) ZNIESIONE: wycinka i farma na heksie bez obywatela były
    // głównym źródłem ulepszeń „w pustym polu” (pomiar: tools/ai-food-only-worked-hexes-test.cjs, AFW_MEASURE=1).
    // Ulepszenia żywnościowe (`FOOD_IMPROVEMENT_KEYS`) dostają TYLKO heksy z obywatelami — także złoża na heksie i przebieg
    // niedoboru ich nie otwierają. Wyjątek złożowy zostaje dla reszty (kopalnie/kamieniołom/glinianka/stadnina).
    /** Czy na tym heksie wolno postawić TEN klucz, biorąc pod uwagę Zasadę 2. */
    let riverNoCitizenClears = 0; // wycinki rzeczne bez obywatela zaplanowane dla TEGO miasta w tym przebiegu
    // Jedyna definicja wyjątku rzecznego (używana przez bramkę `hexAllowsKey` ORAZ licznik wycinek): ostatni krok,
    // profil Żywność/Zrównoważony, heks BEZ obywatela, las przy rzece na bazie pod farmę (Łąka/Równina).
    const riverNoCitizenMax = opts.riverClearNoCitizenMaxPerCity ?? RIVER_CLEAR_NO_CITIZEN_MAX_PER_CITY;
    const isRiverNoCitizenClearHex = (q: number, r: number): boolean => {
      if (!riverClearNoCitizenPass || !(focus === 'zywnosc' || focus === 'zrownowazone') || !foodWorkedKeys || foodWorkedKeys.has(`${q},${r}`)) return false;
      const hx = map.hexes[`${q},${r}`];
      return !!hx && hx.nakladka === Nakladka.Las && isFarmBaseTerrain(hx.terenBazowy, Nakladka.Brak) && onRiverHex(`${q},${r}`);
    };
    const hexAllowsKey = (q: number, r: number, key: ImprovementKey): boolean => {
      // R-WEB-AI-STADNINA-FORT-TERRITORY-SCAN-Q1: heksy dodane z koła fortu/posterunku (poza pierścieniem miasta) są
      // kandydatami WYŁĄCZNIE dla stadniny — zero zmiany balansu pozostałych ulepszeń.
      if (fortHorseExtra.has(`${q},${r}`)) return key === 'stadnina';
      // R-WEB-AUTOIMPROVE-RIVER-FOREST-CLEAR-NO-CITIZEN-Q1: WYJĄTEK od reguły obywateli TYLKO dla wycinki lasu przy rzece
      // (wspólna definicja `isHexNearRiver` → `onRiverHex`) na bazie pod farmę (Łąka/Równina — nie Wzgórza/Góry), w
      // profilach Żywność i Zrównoważony (gracz) oraz AI (domyślnie Zrównoważony). Heks w zasięgu miasta (lista kandydatów).
      // Limit `RIVER_CLEAR_NO_CITIZEN_MAX_PER_CITY` na miasto. Pozostałe ulepszenia żywnościowe (farma, irygacja, trzoda…)
      // nadal tylko z obywatelem; po wycince heks zostaje czysty do czasu obywatela.
      if (key === 'wyrab' && isRiverNoCitizenClearHex(q, r)) return riverNoCitizenClears < riverNoCitizenMax;
      if (FOOD_IMPROVEMENT_KEYS.has(key)) return !foodWorkedKeys || foodWorkedKeys.has(`${q},${r}`);
      // Obóz łowiecki i wszystkie ulepszenia surowcowe/infrastrukturalne: bez reguły obywateli (patrz wyżej).
      return true;
    };

    // Pełny promień miasta PRZED filtrem Zasady 2. Zasada 2 ogranicza, GDZIE wolno
    // budować — NIE zmienia tego, co miasto ma i czym dysponuje w swoim promieniu.
    // Wszystkie LICZNIKI STANU (zapas lasu przed wyrębem, minimum leśne, pułap ulepszeń
    // obronnych, licznik ulepszeń plonowych) muszą liczyć po tej liście, nie po
    // zawężonej: zliczanie zapasu lasu po samych polach z obywatelami dawało przy małym
    // mieście (pop 2 → 2 pola) „mniej niż 3 heksy lasu", więc próg zachowania lasu
    // zamykał wyrąb na mapie zbudowanej z samego lasu (regres złapany przez
    // `tools/ai-improvements-test.cjs`, test 7).
    const radiusHexes = candidateHexes;
    for (const k of fortHorseExtra) {
      const [qs, rs] = k.split(',');
      candidateHexes.push({ q: Number(qs), r: Number(rs) });
    }
    candidateHexes.sort((a, b) => (a.q - b.q) || (a.r - b.r));

    // R4 KOREKTA F (właściciel 2026-10-31): zniesiony filtr R3 „centrum miasta wyłączone” — heks centrum jest
    // zwykłym kandydatem (patrz `workedKeys` wyżej); tartak nie powstanie, bo centrum nie ma lasu.

    // R-AI-WYRAB-PRZY-RZECE-FARMY-Q1 (runda 2) — ODWRÓCENIE PĘTLI: HEKS-PO-HEKSIE.
    // PRZED: pętla zewnętrzna szła po TYPACH ulepszeń, wewnętrzna po heksach — więc
    // automat stawiał `farma` na wszystkich kwalifikujących się heksach terytorium,
    // potem wracał od początku po `bydlo`, potem po `oboz_lowiecki`… Skutkiem była
    // dosłowna skarga właściciela („robi 15 heksów naraz w sposób niekompleksowo"):
    // zmierzone PRZED przez `decideAITurn` (AI CYWILIZACJI, 5 ziaren × 40 tur):
    // do 31 heksów otwartych równolegle, średnia rozpiętość heksa 23,3 tury,
    // 62,1 obcych heksów tkniętych między pierwszym a ostatnim ulepszeniem heksa.
    // PO: pętla zewnętrzna idzie po HEKSACH — automat bierze jeden heks i stawia na nim
    // wszystko, co się kwalifikuje (w kolejności profilu), dopiero potem przechodzi do
    // następnego. Ta zmiana jest WSPÓLNA dla obu ścieżek wołających ten picker:
    // AI GRACZA (auto-ulepszenia EOT, main.ts) i AI CYWILIZACJI (`planCityImprovements`
    // w ai.ts). [HISTORIA — NIEAKTUALNE: limit
    // limitu 1 sztuki/miasto AI CYWILIZACJI zdjęty decyzją #10 (ABC-D=B, 2026-10-31); wtedy ECHO właściciela
    // brzmiało „Zostaw limit, zmień kolejność".] Teraz AI stawia tyle ulepszeń na miasto na turę, ile
    // pozwala budżet (100% puli), na TYM SAMYM heksie aż do jego domknięcia, zamiast skakać po mapie.
    //
    // KOLEJNOŚĆ HEKSÓW: najpierw heksy z rzeką NA heksie (największy plon żywności —
    // ECHO właściciela „Priorytetem są heksy z rzekami"), potem reszta; w obu grupach
    // deterministycznie po (q,r) — bez `Math.random()`.
    // Tie-break WEWNATRZ obu grup: odleglosc heksowa od centrum miasta (najblizsze
    // najpierw), dopiero potem (q,r) — bez tego kolejnosc byla artefaktem sortowania
    // po wspolrzednych i automat wchodzil w „lewy gorny rog" promienia zamiast w
    // otoczenie miasta. `(q,r)` zostaje jako ostateczny, deterministyczny rozstrzygnik.
    const hexDist = (q: number, r: number) =>
      (Math.abs(q - city.q) + Math.abs(r - city.r) + Math.abs((q - city.q) + (r - city.r))) / 2;
    const orderedHexes = [...candidateHexes]
      // R5 etap E1: farma najpierw na heksach z rzeką (wszędzie), więc kandydaci to tylko rzeka.
      .filter(h => !riverHexesOnly || onRiverHex(`${h.q},${h.r}`))
      .sort((a, b) => {
      // 3 stopnie: heks NA rzece (0) < heks tylko SĄSIADUJĄCY z rzeką (1) < reszta (2). Oba pierwsze to „heks z rzeką” (E1–E3),
      // ale przy równych etapach rzeka właściwa idzie pierwsza (zachowuje dotychczasową kolejność wewnątrz E1/E2).
      const rank = (h: { q: number; r: number }): number => {
        const k = `${h.q},${h.r}`;
        return isOnRiver(k) ? 0 : onRiverHex(k) ? 1 : 2;
      };
      const ar = rank(a);
      const br = rank(b);
      return (ar - br) || (hexDist(a.q, a.r) - hexDist(b.q, b.r)) || (a.q - b.q) || (a.r - b.r);
    });

    // R-AI-WYRAB-PRZY-RZECE-FARMY-Q1 (runda 3, W-B): sekwencja DOMYKANIA heksa obejmuje
    // WYŁĄCZNIE ulepszenia o niezerowej delcie plonu. `wyrab` ma własny, wcześniejszy krok
    // na heksach rzeka+las (niżej w tej samej pętli), a `posterunek`/`fort` (delta 0/0/0/0)
    // wychodzą do osobnej FAZY 0 „obrona" — patrz `ZERO_YIELD_IMPROVEMENTS`.
    //
    // ZASADA 1 (runda 4) nakłada się TU: przy braku niedoboru lista domykania heksa
    // zawęża się do ulepszeń ŻYWNOŚCIOWYCH, a FAZA 0 (obrona: posterunek/fort —
    // infrastruktura) w ogóle nie rusza. To jest różnica między „mniej" a ZERO rozkazów
    // poza żywnością, której wymaga kryterium 2 dispatchu.
    const hexPhasePriority = basePriority.filter(
      k => k !== 'wyrab'
        && !ZERO_YIELD_IMPROVEMENTS.has(k),
    );
    const defensePriority = demandActive
      ? []
      : basePriority.filter(k => ZERO_YIELD_IMPROVEMENTS.has(k));

    let cityBudgetExhausted = false;

    // ---------------------------------------------------------------------
    // FAZA 0 — OBRONA (R-AI-WYRAB-PRZY-RZECE-FARMY-Q1 runda 3, W-B).
    // `posterunek` i `fort` NIE domykają heksa (delta plonu 0/0/0/0), ale nadal mają
    // powstawać „tam, gdzie mają sens obronny" (ECHO właściciela 2026-08-27). Sens obronny
    // = GRANICA zasięgu miasta, więc kandydatami są heksy NAJDALSZE od centrum miasta
    // (odwrotna kolejność niż w FAZIE 1, która idzie od centrum na zewnątrz — dzięki temu
    // obrona i praca na plon nie biją się o te same heksy).
    // [R-WEB-AUTO-IMPROVE-Q3-RIVER-BALANCED-DEFENSECAP-WARNING-Q1, decyzja właściciela 2026-11-03: pułap
    // `defenseCap = max(1, ceil(pop/10))` na klucz i miasto ZLIKWIDOWANY — limitem zostaje budżet Pracy, zwłoka
    // `plonoweWPromieniu >= pop`, reguły położenia posterunku (`qualifies` → `isOutpostPlacementAllowed`) i test inkluzji kół
    // (U-3); jeden pick na klucz na wywołanie zostaje jako rozłożenie w czasie.] Faza idzie PRZED FAZĄ 1, bo w czasach
    // limitu 1 sztuki/miasto (AI CYWILIZACJI; limit zdjęty — decyzja #10) faza ustawiona PO niej nigdy by nie ruszyła —
    // FAZA 1 stawia coś w każdej turze, więc „po wyczerpaniu heksów plonowych" znaczyłoby
    // w praktyce „nigdy" (zmierzone: 600 na 600 rozkazów).
    // ---------------------------------------------------------------------
    // Obrona rusza dopiero, gdy miasto ma w promieniu co najmniej `population` ulepszeń
    // PLONOWYCH — „najpierw wykarm obywateli, potem strażnica". Bez tej zwłoki FAZA 0
    // zabierała (przy dawnym limicie 1 sztuki/miasto, zdjętym decyzją #10) turę 0 i 1, więc PIERWSZE ulepszenie miasta
    // trafiało na heks graniczny zamiast na heks z rzeką — a priorytet rzeki jest
    // wynikiem rundy 2, którego ta runda nie podważa (bramka tematu, test B).
    const plonoweWPromieniu = radiusHexes.reduce((n, { q, r }) => {
      const layers = workingPlaced.get(`${q},${r}`) ?? [];
      return n + layers.filter(k => !ZERO_YIELD_IMPROVEMENTS.has(k as ImprovementKey)).length;
    }, 0);

    if (defensePriority.length > 0 && plonoweWPromieniu >= (city.population || 0)) {
      const zeroStart = picks.length;
      const borderHexes = [...candidateHexes].sort((a, b) =>
        (hexDist(b.q, b.r) - hexDist(a.q, a.r)) || (a.q - b.q) || (a.r - b.r));
      for (const key of defensePriority) {
        if (globalSpent >= effectiveCityCap) break;
        if (pracaLeft <= reserve) break;
        const meta = getImprovementMeta(key, (playerEra ?? 1));
        if (!meta) continue;
        if (!isImprovementTechUnlocked(key, unlockedTechs)) continue;
        if (!civGate(key, civArchetype)) continue;
        for (const { q, r } of borderHexes) {
          if (meta.kosztPraca > pracaLeft) break;
          if (pracaLeft - meta.kosztPraca < reserve) break;
          if (globalSpent + meta.kosztPraca > effectiveCityCap) break;
          const hexKey = `${q},${r}`;
          // KAŻDE ulepszenie obronne na OSOBNYM heksie granicznym. Dwa powody: obronnie
          // — posterunek i fort pilnują wtedy dwóch kierunków zamiast jednego; pomiarowo
          // — heks z JEDNYM ulepszeniem nigdy nie jest „w toku" (E1) ani nie ma rozpiętości
          // (E2), więc obrona nie zanieczyszcza metryk kompleksowości, które mierzą pracę
          // na plon. Zmierzone: wspólny heks obronny podnosił E1 max z 5 do 6 (ziarno 512).
          if ((workingPlaced.get(hexKey) ?? []).some(k => ZERO_YIELD_IMPROVEMENTS.has(k as ImprovementKey))) continue;
          // ZASADA 2: posterunek/fort to nie ulepszenia złożowe — na heksie bez 👤 nie stają.
          if (!hexAllowsKey(q, r, key)) continue;
          if (!qualifies(key, q, r)) continue;
          // U-3 (R-WEB-AUTO-FORT-DIAG-Q1): koło kandydata w CAŁOŚCI wewnątrz koła własnego fortu/posterunku (istniejącego
          // albo zaplanowanego) nie daje ani jednego nowego heksu terytorium — odpada. Inkluzja kół w metryce heksowej:
          // dist(środki) + promień kandydata <= promień istniejącego. Kandydat wystający poza koło (>=1 nowy heks) zostaje.
          if (key === 'fort' || key === 'posterunek') {
            const candRad = fortKeyRadius(key);
            if (getOwnFortCircles().some(f => axialDistance(q, r, f.q, f.r) + candRad <= f.rad)) continue;
          }
          if (surplusReport) surplusReport.anyCandidate = true;
          picks.push({ ownerId, cityId: city.id, q, r, key, kosztPraca: meta.kosztPraca });
          if (key === 'fort' || key === 'posterunek') getOwnFortCircles().push({ q, r, rad: fortKeyRadius(key) });
          pracaLeft -= meta.kosztPraca;
          globalSpent += meta.kosztPraca;
          workingPlaced.set(hexKey, [...(workingPlaced.get(hexKey) ?? []), key]);
          break;
        }
      }
      // U-3 (R-WEB-AUTO-FORT-DIAG-Q1, obrona): kolejnosc wyboru nie moze decydowac. Posterunek zaplanowany PRZED fortem,
      // ktorego koło go w calosci obejmuje, nic nie daje — cofamy go (zwrot Pracy, miejsca w miescie i warstwy).
      const zeroNew = picks.slice(zeroStart).filter(p => p.cityId === city.id && (p.key === 'fort' || p.key === 'posterunek'));
      for (const pk of zeroNew) {
        if (pk.key !== 'posterunek') continue;
        const enclosed = zeroNew.some(o => o !== pk && o.key === 'fort'
          && axialDistance(pk.q, pk.r, o.q, o.r) + fortKeyRadius('posterunek') <= fortKeyRadius('fort'));
        if (!enclosed) continue;
        picks.splice(picks.indexOf(pk), 1);
        pracaLeft += pk.kosztPraca;
        globalSpent -= pk.kosztPraca;
        const hk = `${pk.q},${pk.r}`;
        const left = (workingPlaced.get(hk) ?? []).filter(l => l !== 'posterunek');
        if (left.length > 0) workingPlaced.set(hk, left); else workingPlaced.delete(hk);
        const circles = getOwnFortCircles();
        const ci = circles.findIndex(c => c.q === pk.q && c.r === pk.r && c.rad === fortKeyRadius('posterunek'));
        if (ci >= 0) circles.splice(ci, 1);
      }
    }

    // ---------------------------------------------------------------------
    // R-AI-WYRAB-PRZY-RZECE-FARMY-Q1 (runda 3, część B) — WYRĄB NA HEKSACH RZEKA+LAS.
    // GOAL tematu („AI ma samo wycinać lasy przy rzekach i stawiać tam farmy") był po
    // rundzie 2 STRUKTURALNIE nieosiągalny: `wyrab` żył wyłącznie w FAZIE 2, która rusza
    // tylko gdy FAZA 1 nic nie postawiła — a przy dawnym limicie 1 sztuki/miasto (zdjęty, decyzja #10) FAZA 1 stawiała coś
    // w 600 na 600 rozkazów AI CYWILIZACJI (zmierzone, runda 2, 5 ziaren × 40 tur).
    // Dlatego wyrąb dostaje własny krok NA POCZĄTKU sekwencji heksa — ale WYŁĄCZNIE na
    // heksie, który ma rzekę I nakładkę Las.
    //
    // Bilans jest ŚWIADOMIE ujemny i to jest wiążąca decyzja właściciela (ECHO Q1,
    // 2026-08-27, „wycinać mimo to"): (wyrąb+farma) − (las+farma) = żywność +1, praca −3,
    // handel −2, drewno −15/turę, koszt Pracy +2,5. Liczby pokazano właścicielowi w rundzie 1.
    //
    // KOLEJNOŚĆ „wyrąb PIERWSZY na heksie" jest istotna: wycinka USUWA nakładkę Las, więc
    // gdyby szła po tartaku/obozie łowieckim, skasowałaby je krok po postawieniu
    // (`stripImprovementsWhenForestRemoved`). Po zaplanowaniu wyrębu przechodzimy od razu do
    // NASTĘPNEGO heksa — resztę tego heksa (farma…) domknie kolejne wywołanie, już na mapie
    // bez lasu. Na ścieżce AI CYWILIZACJI silnik commituje wycinkę od razu (main.ts,
    // `cmd.type === 'buildImprovement'`, TEMAT #8), więc następna tura widzi heks bez lasu.
    //
    // Próg zachowania lasu `WYRAB_MIN_FOREST_IN_RADIUS` obowiązuje tak samo jak w FAZIE 2
    // — sprawdzany PRZED każdą wycinką, na bieżącej liczbie lasu w promieniu miasta.
    // ---------------------------------------------------------------------
    //
    // ZASADA 1 (runda 4) a WYRĄB — świadome rozstrzygnięcie Operatora, zgłoszone wprost
    // w raporcie: KROK 0 (wyrąb na heksie rzeka+las) ZOSTAJE także przy braku niedoboru.
    // Po zamknięciu `R-ULEPSZENIA-FARMA-NIE-W-LESIE-Q1` (w `main` od 2026-08-27) farma na
    // zalesionym heksie wymaga wyrębu ZAWSZE — więc ten konkretny wyrąb NIE jest budową
    // „na zapas": jest pierwszym krokiem sekwencji ŻYWNOŚCIOWEJ (wyrąb → farma), którą
    // właściciel zlecił w rundzie 3 i której dispatch rundy 4 wprost nie cofa („Zasada 1
    // zmienia PROGI budowy, nie usuwa mechanizmu wyrębu przy rzece z rundy 3").
    // Wyłączany jest natomiast wyrąb z FAZY 2 (niżej) — tam wyrąb NIE prowadzi do farmy,
    // jest zbieraniem drewna „bo nic pilniejszego", czyli dokładnie budową na zapas.
    const wyrabWlaczony = !citySkipWyrab && basePriority.includes('wyrab');
    let forestLeftInRadius = radiusHexes.reduce((n, { q, r }) => {
      const hk = `${q},${r}`;
      if (scheduledWyrabHexes.has(hk)) return n;
      return map.hexes[hk]?.nakladka === Nakladka.Las ? n + 1 : n;
    }, 0);

    // R-WEB-AUTOIMPROVE-PRIORITY-Q1 (runda 2, zarzut 1 i 3 Obrony): KROK 0 NA HEKSIE RZEKA+LAS
    // (etap E2 właściciela: „najpierw wyciąć, potem farma" — wiążące) NIE zależy od
    // `lesneMinSpelnione` ani od progu `WYRAB_MIN_FOREST_IN_RADIUS`. Zależność od tartaku
    // i obozu, których jeszcze nie ma, była DEADLOCKIEM: tartak/obóz zablokowane na rzece,
    // a wycinka zablokowana brakiem tartaku. Ta sama funkcja steruje bramką tartak/obóz
    // poniżej, więc obie strony zgadzają się co do tego, kiedy wyrąb na rzece dojdzie.
    // Warunki = dokładnie to, co wyrąb na rzece faktycznie wymaga (bez budżetu — budżet
    // jest przejściowy, a bramka nie może blokować tartaku na stałe).
    const wyrabMetaRzeka = getImprovementMeta('wyrab', (playerEra ?? 1));
    // R5 (właściciel 2026-10-31, K1/K2/K3): „wycinka tylko pod farmy” — wyrąb nigdy na zapas. Farma stoi wyłącznie na
    // Łące/Równinie bez lasu (`isFarmBaseTerrain`, improvement-build.ts:387), więc las na Wzgórzach/Górach/innym terenie
    // NIE jest karczowany przez automat żywnościowy (wyrąb tam nie prowadzi do farmy). Profile „surowce”/
    // „infrastruktura” (wyrąb jako zbiór drewna — wybór gracza) bez zmian.
    // R-WEB-AUTOIMPROVE-SIMPLE-FOOD-RULE-NO-TOGGLES-Q1: wycinka WYŁĄCZNIE pod ulepszenia żywnościowe — we WSZYSTKICH profilach
    // (dawniej tylko K1/K2/K3); „NIGDY pod inne ulepszenia” (właściciel 2026-11-04).
    const wyrabTylkoPodFarme = true;
    const wyrabMaSens = (q: number, r: number): boolean => {
      if (!wyrabTylkoPodFarme) return true;
      const hx = map.hexes[`${q},${r}`];
      if (!hx) return false;
      // R-WEB-AUTOIMPROVE-HILLS-CLEAR-REVERT-Q1 (decyzja właściciela ABC 2026-11-05, odp. B „Cofnij”): wycinka WYŁĄCZNIE tam, gdzie
      // po niej powstanie farma (`isFarmBaseTerrain`: Łąka/Równina). Las na Wzgórzach NIE jest wycinany pod żywność (tarasy/owce) —
      // wyjątek Wzgórz z SIMPLE-FOOD-RULE r2 został cofnięty.
      return isFarmBaseTerrain(hx.terenBazowy, Nakladka.Brak);
    };
    const riverKrok0Ok = (q: number, r: number): boolean => {
      const hk = `${q},${r}`;
      if (!wyrabWlaczony || !wyrabMetaRzeka) return false;
      if (!wyrabMaSens(q, r)) return false;
      if (!onRiverHex(hk)) return false;
      if (scheduledWyrabHexes.has(hk)) return false;
      if (map.hexes[hk]?.nakladka !== Nakladka.Las) return false;
      if ((workingPlaced.get(hk) ?? []).some(k => k === 'tartak' || k === 'oboz_lowiecki')) return false;
      if (!hexAllowsKey(q, r, 'wyrab')) return false;
      if (!isImprovementTechUnlocked('wyrab', unlockedTechs) || !civGate('wyrab', civArchetype)) return false;
      return qualifies('wyrab', q, r);
    };

    // „Jeżeli zagospodaruje wszystkie rzeki, to dopiero wtedy zabiera się za inne tereny
    // i wykarczowuje las, i stawia kolejne farmy" (ECHO właściciela 2026-08-27). Dopóki
    // w promieniu miasta został NIEZAGOSPODAROWANY heks z rzeką, wyrąb dotyczy WYŁĄCZNIE
    // heksów z rzeką. Gdy rzek już nie ma czym zagospodarować — a są mapy, gdzie miasta
    // nie mają w promieniu ANI JEDNEGO heksa z rzeką (zmierzone: ziarno 512, wyrąb 0 na
    // 40 tur, bo warunek „rzeka" nie miał gdzie zajść) — wyrąb schodzi na pozostałe lasy.
    // Heks z rzeką liczy się jako niezagospodarowany, gdy ma jeszcze las (jest co wyciąć)
    // albo jest pusty i kwalifikuje jakiekolwiek ulepszenie plonowe.
    // R-WEB-AUTOIMPROVE-PRIORITY-Q1 (R5, D3 właściciela 2026-10-31): „rzeka zagospodarowana” = na KAŻDYM
    // kwalifikującym się heksie rzeki zrobione wszystko, co możliwe wg dostępnych technologii
    // (wycinka, farma, trzoda, irygacja) — bez wiecznego blokowania przez heks, na którym dany typ jest
    // niemożliwy (brak technologii, brak obywatela przy onlyWorked, stoi tartak/obóz, heks nie kwalifikuje się).
    // Dotychczas każdy heks rzeki z lasem liczył się jako „do zagospodarowania” nawet gdy wycinka na nim była
    // niemożliwa (`riverKrok0Ok` fałsz), co blokowało wycinkę poza rzeką na stałe. W przebiegu etapowym
    // (`offRiverClearing`, etap E5) wyższe etapy E1-E4 są już wyczerpane, więc ta bramka nie obowiązuje.
    const rzekiDoZagospodarowania = !offRiverClearing && wyrabWlaczony && candidateHexes.some(({ q, r }) => {
      const hk = `${q},${r}`;
      if (!onRiverHex(hk)) return false;
      if (scheduledWyrabHexes.has(hk)) return false;
      if (map.hexes[hk]?.nakladka === Nakladka.Las && riverKrok0Ok(q, r)) return true;
      // ZASADA 1/2: „czym zagospodarować” liczy się na TEJ SAMEJ, zawężonej liście
      // i z tym samym filtrem heksów, którymi rządzi się FAZA 1 — inaczej wyrąb schodziłby
      // poza rzekę na podstawie kandydatów, których automat i tak nie postawi.
      const placedHere = workingPlaced.get(hk) ?? [];
      return hexPhasePriority.some(k => {
        if (!RIVER_DEVELOPMENT_KEYS.includes(k)) return false;
        if (placedHere.includes(k)) return false;
        if (!isImprovementTechUnlocked(k, unlockedTechs) || !civGate(k, civArchetype)) return false;
        return hexAllowsKey(q, r, k) && qualifies(k, q, r);
      });
    });

    // MINIMUM LEŚNE MIASTA — [NIEAKTUALNE w K2/K3 (`demandActive`): właściciel 2026-10-31 „Te ustalenia są już
    // kompletnie nieaktualne"; `lesneWymagane` jest tam puste. Obowiązuje wyłącznie w profilach „surowce"/
    // „infrastruktura" i wywołaniach bez `demandDriven`.] Dawne ECHO właściciela 2026-08-27: „Każde miasto
    // powinno mieć las wokół siebie, jeden tartak i obóz; ale tylko jeden na każde dziesięć obywateli wystarcza".
    // Wyrąb POZA heksem z rzeką jest zamknięty, dopóki miasto nie ma swojego tartaku
    // i obozu — inaczej wycinka wchodzi na heks przed tartakiem i kasuje las, na którym
    // tartak stoi. Zmierzone bez tego warunku: `tartak` 69 → 0 (regres wyniku rundy 2).
    const lesneMin = Math.max(1, Math.ceil((city.population || 0) / JEDEN_NA_ILU_OBYWATELI));
    // ZASADA 1 (runda 4) — KOREKTA ZAKRESU TEJ BRAMKI, zmierzona: minimum leśne wolno
    // wymagać WYŁĄCZNIE z tych kluczy, które automat W TEJ KONFIGURACJI w ogóle może
    // postawić (`hexPhasePriority`, nie pełna `basePriority`). Przy `foodOnly` `tartak`
    // jest poza listą — wymaganie go dawało DEADLOCK: tartak nigdy nie powstaje, więc
    // `lesneMinSpelnione` nigdy nie jest spełnione, więc wyrąb rundy 3 znika całkowicie
    // (zmierzone: wyrąb 72 → 0 na wszystkich pięciu ziarnach, także przy jawnie włączonym
    // przełączniku R4-Q2 — czyli cichy regres mechanizmu, którego dispatch rundy 4 wprost
    // zabrania: „Zasada 1 zmienia PROGI budowy, nie usuwa mechanizmu wyrębu przy rzece").
    // Gdy `tartak` jest na liście (niedobór / profile nieobjęte Zasadą 1), bramka działa
    // dokładnie jak w rundzie 3.
    // R3, ABC-B=B (K2/K3): tartak powstaje WYŁĄCZNIE przy niedoborze drewna. Bez niego minimum leśne nie
    // jest wymaganiem (inaczej deadlock: tartak nigdy nie powstaje, więc wyrąb poza rzeką nigdy nie rusza).
    const tartakDozwolony = !demandActive || (resourceDeficitKeys ?? []).includes('drewno');
    // R5 (właściciel 2026-10-31): „Te ustalenia są już kompletnie nieaktualne” — w K2/K3 minimum leśne
    // (`ceil(pop/10)`) NIE jest wymaganiem wycinki (wycinka tylko pod farmy, E2/E5; tartak tylko przy niedoborze).
    const lesneWymagane: ImprovementKey[] = (['tartak', 'oboz_lowiecki'] as ImprovementKey[])
      .filter(k => !demandActive && tartakDozwolony && hexPhasePriority.includes(k))
      // ... i tak samo: wymagac wolno tylko tego, co jest ODBLOKOWANE. Bez tego warunku
      // AI bez technologii (`improvementTechs` puste — jedyny bezwarunkowo dostepny typ to
      // `wyrab`) czekaloby w nieskonczonosc na tartak/oboz, ktorych nie wolno mu zbudowac
      // (regres zlapany przez `tools/ai-improvements-test.cjs`, test 7).
      .filter(k => isImprovementTechUnlocked(k, unlockedTechs) && civGate(k, civArchetype));
    // `lesneMinSpelnione` bramkuje KAŻDY wyrąb, także ten na heksie z rzeką: dopóki miasto
    // nie ma swojego tartaku i obozu, topór stoi. Zmierzone (5 ziaren × 40 tur, AI CYWILIZACJI):
    // bez tej bramki tartak 10 i obóz 10, z bramką tartak 23 i obóz 24, kosztem 26 punktów
    // plonu żywności (3203 → 3177) i 14 wyrębów (85 → 71). Wybrano wariant z bramką, żeby nie
    // cofać wyniku rundy 2 („tartak 0 → 69") bardziej, niż wymaga tego decyzja „wycinać mimo to".
    const lesneMinSpelnione = lesneWymagane.every(k => {
      let have = 0;
      for (const { q, r } of radiusHexes) {
        if ((workingPlaced.get(`${q},${r}`) ?? []).includes(k)) have++;
        if (have >= lesneMin) return true;
      }
      return false;
    });
    // ABC-3=B (właściciel 2026-10-31): w etapie E5 (`offRiverClearing`) wycinka poza rzeką NIE zależy od
    // minimum leśnego ani od progu lasu w promieniu. Strażnik per heks (tartak/obóz stoi → heks nie idzie
    // pod topór) zostaje w warunku KROKU 0 poniżej.
    const wolnoKarczowacPozaRzeka = !riverForestClearingOnly
      && !rzekiDoZagospodarowania && (offRiverClearing || lesneMinSpelnione);

    // Bramki rodzaju ulepszenia na heksie, wspólne dla FAZY 1 i SONDY nadwyżki (ZASADA 3):
    //  • R-WEB-AUTOIMPROVE-PRIORITY-Q1 (E3, wiążąca specyfikacja właściciela): hodowla (bydło/owce/lama)
    //    TYLKO na heksach przy rzece — „Innych terenów nie rozpatrujemy” (ta sama funkcja dla gracza i AI);
    //  • etapy: irygacja po farmie na TYM heksie (wycinka→farma→trzoda→irygacja);
    //  • R5 (właściciel 2026-10-31): w K2/K3 BRAK LIMITU liczby tartaków/obozów (dawne `ceil(pop/10)` =
    //    NIEAKTUALNE ECHO 2026-08-27) — ale tartak i obóz NIGDY na heksie z rzeką (rzeka+las jest zarezerwowany
    //    pod wycinkę i farmę/trzodę/irygację); tartak wyłącznie na lesie BEZ rzeki.
    let hillMemoAt = -1;
    let hillMemoVal = false;
    const hillTartakPending = (): boolean => {
      if (hillMemoAt === picks.length) return hillMemoVal;
      let found = false;
      for (const { q, r } of orderedHexes) {
        const hk = `${q},${r}`;
        const hx = map.hexes[hk];
        if (!hx || hx.terenBazowy !== TerenBazowy.Wzgorza || hx.nakladka !== Nakladka.Las) continue;
        if (foodReservedHex(hk)) continue;
        if ((workingPlaced.get(hk) ?? []).includes('tartak')) continue;
        if (scheduledWyrabHexes.has(hk)) continue;
        if (!hexAllowsKey(q, r, 'tartak')) continue;
        if (!qualifies('tartak', q, r)) continue;
        found = true;
        break;
      }
      hillMemoAt = picks.length;
      hillMemoVal = found;
      return found;
    };
    const keyBlockedOnHex = (key: ImprovementKey, hexKey: string): boolean => {
      // R-WEB-AI-ROADS-CITY-LINKS-ONLY-Q1 (zgloszenie wlasciciela 2026-11-05): droga automatu (AI i auto-ulepszenia gracza,
      // KAZDY profil) tylko na heksie planu sieci MIEDZY miastami (MST po sciezkach) — nigdy „wypelnienie” terytorium siatka.
      // Reczna budowa gracza nie przechodzi przez ten picker. Koszty i efekt ruchu drog bez zmian.
      if (ROAD_KEY_SET.has(key)) {
        const memo = opts.roadPlanMemo ?? { cities };
        if (!opts.roadPlanMemo) opts.roadPlanMemo = memo;
        if (!roadPlanHexes(memo, ownerId, map, territoryNodes, workingPlaced).has(hexKey)) return true;
      }
      // R-WEB-AUTOIMPROVE-PASTURE-IRRIGATION-NOT-BUILT-Q2 (właściciel 2026-11-08): rzeka jest PRIORYTETEM (kolejność kandydatów:
      // heks NA rzece < przy rzece < reszta, patrz `orderedHexes`), ale NIE WYMOGIEM dla hodowli. Dane terenu (terrain-improvements.json:
      // bydlo „Łąka, Równina”, owce „Wzgórza”, lama „Wzgórza, Góry”; bez warunku rzeki) dopuszczają trzodę poza rzeką — na polu obywatela
      // (`hexAllowsKey`, reguła „tylko pola obywateli” BEZ ZMIAN). Poza rzeką bydło stoi dopiero na farmie (kolejność żywności: farma → trzoda,
      // jak przy irygacji); owce/lama są „solo” na wzgórzach/górach (tam farmy nie ma), więc bez tego warunku. IRYGACJA zostaje przy rzece:
      // data/terrain-improvements.json `irygacja.warunek` („TYLKO pole sąsiadujące z rzeką lub na rzece”) + `qualifies` (isRiverAdjacent).
      if (key === 'bydlo' && !onRiverHex(hexKey) && !(workingPlaced.get(hexKey) ?? []).includes('farma')) return true;
      if (key === 'irygacja' && irrigationNeedsFarm && !(workingPlaced.get(hexKey) ?? []).includes('farma')) return true;
      // R3, ABC-B=B: w K2/K3 (`demandActive`) tartak tylko przy niedoborze drewna; obóz bez nowego tartaku
      // (obóz łowiecki nie wymaga tartaku na heksie od 2026-12-04; tartak nadal tylko przy niedoborze).
      if (key === 'tartak' && !tartakDozwolony) return true;
      // S3-1 (właściciel 2026-10-31, ZASTĘPUJE D-R5-1 i D-R5-2): tartak i obóz NIGDY na heksie z rzeką ORAZ NIGDY na
      // heksie Z DOSTĘPEM do rzeki (sąsiadującym z rzeką, `hasRiverAccess`) — we WSZYSTKICH profilach AUTOMATU
      // (Żywność/Zrównoważone/Surowce/Infrastruktura, AI, państwa-miasta): te tereny są dla farm i żywności.
      // RĘCZNA budowa gracza nie przechodzi przez ten picker i NIE jest zmieniana.
      // Blokada D-R5-1 (`farmWouldClaimForest`: farma pierwsza na lesie pod farmę) USUNIĘTA — tartak może stać na
      // lesie nadającym się pod farmę, jeśli heks nie ma dostępu do rzeki.
      // R-WEB-FRESHWATER-ACCESS-LAKE-Q1 (właściciel 2026-11-02, DRUGA DECYZJA): „Jeżeli nie ma innego miejsca niż las przy
      // rzece, to też nie dodajemy tartaków przy rzece … Wszystkie miejsca przy rzece i na rzece są przeznaczone na żywność.
      // Koniec.” → ZERO awaryjnego tartaku/obozu: brak fallbacku, brak wyjątku „bo nie ma innego lasu” (to jedyna ścieżka
      // stawiania tartaku/obozu przez automat; FAZA 0 = tylko posterunek/fort, FAZA 2 = tylko wyrąb). `foodReservedHex`
      // = rzeka (riverPaths / własne `rzeka.obecna` na heksie LUB sąsiedzie) albo jezioro (ZAŁOŻENIE do akceptacji).
      // E2 (wycinka + farma na rzece) NIE jest tu ruszana — blokada dotyczy wyłącznie tartaku i obozu.
      if ((key === 'tartak' || key === 'oboz_lowiecki') && foodReservedHex(hexKey)) return true;
      // S3-1(c): PREFERENCJA miejsca tartaku — najpierw WZGÓRZA (las na wzgórzu), dopiero potem pozostałe heksy z lasem
      // bez dostępu do rzeki. Tartak na heksie nie-wzgórzowym czeka, dopóki w zasięgu miasta jest kandydat na wzgórzu
      // (ten sam koszt, te same bramki — czekanie nie grozi zastojem budżetu).
      if (key === 'tartak' && map.hexes[hexKey]?.terenBazowy !== TerenBazowy.Wzgorza && hillTartakPending()) return true;
      return false;
    };

    // R-WEB-AUTOIMPROVE-LIVE-HOOKS-Q1: log diagnostyczny wycinki (TYLKO gdy `dbg`; czyste odczyty, zero skutkow ubocznych,
    // zero wplywu na `picks`). Odzwierciedla bramki KROKU 0 / FAZY 2 w tej samej kolejnosci.
    if (dbg) {
      // Etykieta przebiegu: pickAutoImprovements wola ten sam przebieg wielokrotnie (etapy E1-E5, fallback, sondy `pending`
      // z pracaAvailable=MAX_SAFE_INTEGER) — bez niej zdarzenia z roznych przebiegow wygladaja na sprzeczne.
      passLabel = [
        riverForestClearingOnly ? 'wycinka-rzeka' : '', offRiverClearing ? 'wycinka-poza-rzeka(E5)' : '', riverHexesOnly ? 'tylko-heksy-rzeki' : '',
        priorityOverride ? `priorytety=[${priorityOverride.join(',')}]` : 'priorytety-profilu',
      ].filter(Boolean).join(' ');
      passIsProbe = opts.pracaAvailable >= Number.MAX_SAFE_INTEGER;
      dbg({
        cityId: city.id, scope: 'miasto', reason: 'bramki wycinki',
        detail: {
          etap: passLabel, sonda: passIsProbe,
          focus, demandActive, citySkipWyrab, wyrabWlaczony, wyrabTylkoPodFarme, riverForestClearingOnly, offRiverClearing,
          rzekiDoZagospodarowania, lesneMinSpelnione, wolnoKarczowacPozaRzeka, forestLeftInRadius,
          prog: WYRAB_MIN_FOREST_IN_RADIUS, pracaLeft, globalSpent, effectiveCityCap, foodWorkedFilter: foodWorkedKeys !== null,
          techOk: isImprovementTechUnlocked('wyrab', unlockedTechs), civOk: civGate('wyrab', civArchetype),
          kosztWyrab: wyrabMetaRzeka?.kosztPraca ?? null,
          // Werdykty `las` to REKONSTRUKCJA bramek (nie obserwacja picka): nie licza wydatku budzetu po wczesniejszych heksach.
          rekonstrukcja: true,
        },
      });
      for (const { q, r } of radiusHexes) {
        const hk = `${q},${r}`;
        if (map.hexes[hk]?.nakladka !== Nakladka.Las) continue;
        const onRiv = onRiverHex(hk);
        const detail: Record<string, unknown> = { naRzece: onRiv, rezerwaZywnosc: foodReservedHex(hk), kosztWyrab: wyrabMetaRzeka?.kosztPraca ?? null, etap: passLabel, sonda: passIsProbe };
        const verdict = (v: 'wybrany' | 'odrzucony', reason: string): void => {
          dbg({ cityId: city.id, scope: 'las', hex: hk, verdict: v, reason, detail });
        };
        const placedHere = workingPlaced.get(hk) ?? [];
        if (scheduledWyrabHexes.has(hk)) { verdict('odrzucony', 'wycinka juz zaplanowana/w toku'); continue; }
        if (!wyrabWlaczony) { verdict('odrzucony', citySkipWyrab ? 'wycinka wylaczona' : 'wycinka poza priorytetami tego przebiegu (etap bez wyrab)'); continue; }
        if (!isImprovementTechUnlocked('wyrab', unlockedTechs) || !civGate('wyrab', civArchetype)) { verdict('odrzucony', 'brak tech'); continue; }
        if (!wyrabMaSens(q, r)) { verdict('odrzucony', 'kandydat E2 odpada: teren nie jest baza pod farme (Laka/Rownina) — wycinka tylko pod farme'); continue; }
        if (!hexAllowsKey(q, r, 'wyrab')) { verdict('odrzucony', onRiv && foodWorkedKeys && !foodWorkedKeys.has(hk) ? 'limit wycinek rzecznych bez obywatela na miasto (RIVER_CLEAR_NO_CITIZEN_MAX_PER_CITY) albo teren/profil poza wyjatkiem' : 'kandydat odpada: heks bez obywatela (zywnosc tylko przy obywatelach)'); continue; }
        if (placedHere.some(k => k === 'tartak' || k === 'oboz_lowiecki')) { verdict('odrzucony', 'kandydat odpada: tartak/oboz stoi na heksie'); continue; }
        if (!onRiv) {
          if (riverForestClearingOnly) { verdict('odrzucony', 'etap 0: tylko las przy rzece'); continue; }
          if (rzekiDoZagospodarowania) { verdict('odrzucony', 'kandydat E5 odpada: rzeka niezagospodarowana (E1-E4 maja jeszcze prace)'); continue; }
          if (!offRiverClearing && !lesneMinSpelnione) { verdict('odrzucony', 'minimum lesne (tartak/oboz) niespelnione'); continue; }
          if (!offRiverClearing && forestLeftInRadius < WYRAB_MIN_FOREST_IN_RADIUS) { verdict('odrzucony', 'prog lasu w promieniu miasta'); continue; }
          if (detail.rezerwaZywnosc) detail.uwaga = 'las zarezerwowany pod zywnosc: blokuje tartak/oboz, NIE wycinke';
        }
        const koszt = wyrabMetaRzeka?.kosztPraca ?? Infinity;
        if (koszt > pracaLeft || pracaLeft - koszt < reserve || globalSpent + koszt > effectiveCityCap) { verdict('odrzucony', 'brak limitu puli %'); continue; }
        if (!qualifies('wyrab', q, r)) { verdict('odrzucony', onRiv ? 'kandydat E2 odpada: qualifies(wyrab)=false' : 'kandydat E5 odpada: qualifies(wyrab)=false'); continue; }
        verdict('wybrany', onRiv ? 'E2 wycinka (rzeka+las) spelnia bramki' : 'E5 wycinka poza rzeka spelnia bramki');
      }
    }

    // FAZA 1 — heks po heksie.
    for (const { q, r } of orderedHexes) {
      if (globalSpent >= effectiveCityCap || pracaLeft <= reserve) {
        cityBudgetExhausted = true;
        break;
      }
      const hexKey = `${q},${r}`;

      // KROK 0 heksa: wyrąb, gdy heks ma rzekę I las (bez lesneMin i progu lasu — patrz wyżej),
      // albo wyrąb poza rzeką (dalej z bramkami lesneMin i progu).
      if (
        riverKrok0Ok(q, r)
        || (
          wyrabWlaczony
          && (offRiverClearing || lesneMinSpelnione)
          && wolnoKarczowacPozaRzeka
          && !onRiverHex(hexKey)
          && !scheduledWyrabHexes.has(hexKey)
          && map.hexes[hexKey]?.nakladka === Nakladka.Las
          && wyrabMaSens(q, r)
          && (offRiverClearing || forestLeftInRadius >= WYRAB_MIN_FOREST_IN_RADIUS)
          && !(workingPlaced.get(hexKey) ?? []).some(k => k === 'tartak' || k === 'oboz_lowiecki')
          // ZASADA 2: wyrąb NIE jest ulepszeniem złożowym — poza heksami z obywatelami stoi.
          && hexAllowsKey(q, r, 'wyrab')
        )
      ) {
        const wyrabMeta = getImprovementMeta('wyrab', (playerEra ?? 1));
        if (
          wyrabMeta
          && isImprovementTechUnlocked('wyrab', unlockedTechs)
          && civGate('wyrab', civArchetype)
          && wyrabMeta.kosztPraca <= pracaLeft
          && pracaLeft - wyrabMeta.kosztPraca >= reserve
          && globalSpent + wyrabMeta.kosztPraca <= effectiveCityCap
          && qualifies('wyrab', q, r)
        ) {
          picks.push({ ownerId, cityId: city.id, q, r, key: 'wyrab', kosztPraca: wyrabMeta.kosztPraca });
          if (isRiverNoCitizenClearHex(q, r)) riverNoCitizenClears++;
          pracaLeft -= wyrabMeta.kosztPraca;
          globalSpent += wyrabMeta.kosztPraca;
          scheduledWyrabHexes.add(hexKey);
          forestLeftInRadius--;
          continue; // reszta tego heksa dopiero po faktycznym zniknięciu lasu
        }
      }

      for (const key of hexPhasePriority) {
        if (globalSpent >= effectiveCityCap) {
          cityBudgetExhausted = true;
          break;
        }
        const meta = getImprovementMeta(key, (playerEra ?? 1));
        if (!meta) continue;
        // R-WEB-AUTOIMPROVE-STAGES2-Q1 (właściciel 2026-10-31, budżet sztywno): koszt ponad dostępny budżet
        // (procent × pula) = ta pozycja NIE powstaje w tej turze; pula Pracy się kumuluje (main.ts nie
        // zeruje jej), więc po kilku turach budżet dorasta do kosztu. ŻADNEJ „rezerwacji na najdroższą pozycję"
        // (dawne `reserveBudgetForMostExpensive`, Q2=B/ABC-6=A — ODWOŁANE) i żadnego wyjątku od procentu.
        if (meta.kosztPraca > pracaLeft
          || pracaLeft - meta.kosztPraca < reserve
          || globalSpent + meta.kosztPraca > effectiveCityCap) continue;
        if (!isImprovementTechUnlocked(key, unlockedTechs)) continue;
        if (!civGate(key, civArchetype)) continue;
        // R-AI-WYRAB-PRZY-RZECE-FARMY-Q1 (runda 2): straznik duplikatu warstwy NA TYM heksie.
        // Bez niego `droga` (i kazde inne ulepszenie, ktorego `buildImprovementQualifier` nie
        // czyta z `placedImprovements`, tylko z danych heksa/`roadKeys` — patrz `isRoadQualified`
        // w map/improvement-build.ts i komentarz przy `planCityImprovements` w ai.ts) kwalifikuje
        // sie na tym samym heksie w kolko: zmierzone przed tym straznikiem 37 drog na JEDNYM
        // heksie w 40 turach. Stara petla „po typach" tego nie ujawniala tylko dlatego, ze
        // nigdy nie dochodzila do pozycji `droga` na liscie priorytetow. Ten sam warunek stosuje
        // juz post-factum wolajacy gracz (`prevLayers.includes(pick.key)` w main.ts) — tu jest
        // egzekwowany w samym pickerze, wiec obie sciezki dostaja go tak samo.
        if ((workingPlaced.get(hexKey) ?? []).includes(key)) continue;
        // R-WEB-AUTOIMPROVE-PRIORITY-Q1 (Objaw A, zmierzone: gra/tools/wyrab-rzeka-krok0-test.cjs):
        // KROK 0 wycinki na heksie rzeka+las idzie PRZED tartakiem/obozem na tym heksie.
        // Bez tej bramki tartak+obóz wchodziły na heks rzeki w FAZIE 1 (FOREST_COEXIST),
        // a straznik KROKU 0 („nie ma tartaku/obozu na heksie") blokował wycinkę tam na zawsze.
        // Skutek zmierzony: heks rzeki zostaje lasem, a `rzekiDoZagospodarowania` = true
        // blokuje wycinkę lasów poza rzeką. Heks tylko wstrzymany dla tartak/oboz, gdy KROK 0
        // jest dopuszczony (ta sama reguła co w KROKU 0 minus bramek bez wpływu na kolejność).
        if ((key === 'tartak' || key === 'oboz_lowiecki') && riverKrok0Ok(q, r)) continue;
        // ZASADA 2: heks bez obywateli przechodzi tylko jako ZŁOŻE i tylko dla ulepszenia,
        // które to złoże konsumuje.
        if (!hexAllowsKey(q, r, key)) continue;
        // Wspólne bramki rodzaju ulepszenia na heksie (te same w SONDZIE nadwyżki, ZASADA 3).
        if (keyBlockedOnHex(key, hexKey)) continue;
        if (!qualifies(key, q, r)) continue;

        if (surplusReport) surplusReport.anyCandidate = true;
        picks.push({ ownerId, cityId: city.id, q, r, key, kosztPraca: meta.kosztPraca });
        pracaLeft -= meta.kosztPraca;
        globalSpent += meta.kosztPraca;
        const cur = workingPlaced.get(hexKey) ?? [];
        workingPlaced.set(hexKey, [...cur, key]);
      }
      if (pracaLeft <= reserve) {
        cityBudgetExhausted = true;
        break;
      }
    }

    // FAZA 2 — `wyrab` na starych zasadach (po typie, pierwszy kwalifikujący się heks).
    // Zachowana 1:1 semantyka sprzed odwrócenia pętli, łącznie z progiem zachowania lasu.
    //
    // ZASADA 1 (runda 4): przy braku niedoboru ta faza NIE rusza. Wyrąb tutaj nie prowadzi
    // do żadnej farmy — to zbieranie Drewna „bo nic pilniejszego się nie kwalifikuje",
    // czyli budowa na zapas, której ECHO właściciela zabrania wprost. Wyrąb pod farmę przy
    // rzece żyje w KROKU 0 wyżej i tam zostaje niezależnie od niedoboru.
    if (
      !riverForestClearingOnly
      && !cityBudgetExhausted && !demandActive && !citySkipWyrab && basePriority.includes('wyrab')
    ) {
      const key: ImprovementKey = 'wyrab';
      const meta = getImprovementMeta(key, (playerEra ?? 1));
      const techOk = isImprovementTechUnlocked(key, unlockedTechs) && civGate(key, civArchetype);
      if (meta && techOk && meta.kosztPraca <= pracaLeft && pracaLeft - meta.kosztPraca >= reserve) {
        const forestCount = radiusHexes.reduce((n, { q, r }) => {
          const hk = `${q},${r}`;
          if (scheduledWyrabHexes.has(hk)) return n;
          return map.hexes[hk]?.nakladka === Nakladka.Las ? n + 1 : n;
        }, 0);
        if (forestCount >= WYRAB_MIN_FOREST_IN_RADIUS) {
          while (globalSpent < effectiveCityCap && meta.kosztPraca <= pracaLeft) {
            if (pracaLeft - meta.kosztPraca < reserve) break;
            if (globalSpent + meta.kosztPraca > effectiveCityCap) break;
            let placedOne = false;
            for (const { q, r } of orderedHexes) {
              const hexKey = `${q},${r}`;
              if (scheduledWyrabHexes.has(hexKey)) continue;
              if (!wyrabMaSens(q, r)) continue;
              if (!hexAllowsKey(q, r, key)) continue;
              // RUNDA 4: ten sam straznik co w KROKU 0 — heks z tartakiem albo obozem
              // NIE idzie pod topor (wycinka skasowalaby ulepszenie stojace na lesie,
              // `stripImprovementsWhenForestRemoved`). W rundzie 3 FAZA 2 tego warunku
              // nie miala; przy dawnym limicie 1 sztuki/miasto (zdjety, decyzja #10) prawie nigdy nie ruszala, wiec luka
              // nie ujawniala sie w pomiarze. Bramka tematu (test I) lapie ja teraz wprost.
              if ((workingPlaced.get(hexKey) ?? []).some(k => k === 'tartak' || k === 'oboz_lowiecki')) continue;
              if (!qualifies(key, q, r)) continue;
              picks.push({ ownerId, cityId: city.id, q, r, key, kosztPraca: meta.kosztPraca });
              if (isRiverNoCitizenClearHex(q, r)) riverNoCitizenClears++;
              pracaLeft -= meta.kosztPraca;
              globalSpent += meta.kosztPraca;
              scheduledWyrabHexes.add(hexKey);
              placedOne = true;
              break;
            }
            if (!placedOne) break;
          }
        }
      }
    }

    // ---------------------------------------------------------------------
    // ZASADA 3 (runda 4) — SONDA KANDYDATÓW. Rusza WYŁĄCZNIE, gdy wołający poprosił
    // o raport nadwyżki I nic jeszcze nie znaleziono. „Nic nie postawiono" nie znaczy
    // jeszcze „nie ma czego stawiać" (mógł skończyć się budżet), więc pytanie o istnienie
    // kandydata zadajemy osobno, BEZ testów kosztu — dokładnie tymi samymi bramkami
    // (tech / cywilizacja / Zasada 2 / duplikat warstwy / `qualifies`), którymi rządzi się
    // FAZA 1. Sonda nie dodaje ani jednego picku.
    // ---------------------------------------------------------------------
    if (surplusReport && !surplusReport.anyCandidate) {
      for (const { q, r } of orderedHexes) {
        if (surplusReport.anyCandidate) break;
        const hexKey = `${q},${r}`;
        for (const key of hexPhasePriority) {
          if (!getImprovementMeta(key, (playerEra ?? 1))) continue;
          if (!isImprovementTechUnlocked(key, unlockedTechs)) continue;
          if (!civGate(key, civArchetype)) continue;
          if ((workingPlaced.get(hexKey) ?? []).includes(key)) continue;
          if (!hexAllowsKey(q, r, key)) continue;
          if (keyBlockedOnHex(key, hexKey)) continue;
          if (!qualifies(key, q, r)) continue;
          surplusReport.anyCandidate = true;
          break;
        }
      }
    }
    // Q3 (wskaźnik niewydanego budżetu): gdy nadal brak kandydatów, a filtr „Tylko pola z obywatelami” jest włączony, policz pola promienia,
    // które odpadły WYŁĄCZNIE przez ten filtr (te same bramki co sonda, ale bez `hexAllowsKey`). Nie dodaje picków.
    if (surplusReport && !surplusReport.anyCandidate && foodWorkedKeys) {
      for (const { q, r } of radiusHexes) {
        const hexKey = `${q},${r}`;
        if (surplusReport.filterWaitingKeys.has(hexKey)) continue;
        for (const key of hexPhasePriority) {
          if (hexAllowsKey(q, r, key)) continue; // klucz przechodzi filtr na tym heksie — nie czeka za filtrem
          if (!getImprovementMeta(key, (playerEra ?? 1))) continue;
          if (!isImprovementTechUnlocked(key, unlockedTechs)) continue;
          if (!civGate(key, civArchetype)) continue;
          if ((workingPlaced.get(hexKey) ?? []).includes(key)) continue;
          if (keyBlockedOnHex(key, hexKey)) continue;
          if (!qualifies(key, q, r)) continue;
          surplusReport.filterWaitingKeys.add(hexKey);
          break;
        }
      }
    }
  }

  // ZASADA 3: nadwyżka = Zasada 1 aktywna, ZERO niedoboru surowca i ZERO kandydatów
  // „przy obywatelach". Wtedy budżet ulepszeń nie ma dziś czego kupić i wołający ma
  // podstawę, żeby przesunąć środki (AI CYWILIZACJI) albo powiadomić gracza (AI GRACZA).
  if (surplusReport) {
    surplusReport.surplus = surplusReport.demandActive
      && !surplusReport.deficitActive
      && !surplusReport.anyCandidate;
  }

  return picks;
}

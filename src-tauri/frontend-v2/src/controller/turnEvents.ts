/**
 * controller/turnEvents.ts — lista wydarzeń tury z mostu (`GetTurnEvents`, R-CLAUDE-R3D-D3-WYDARZENIA-TURY-DTO-20261224).
 *
 * Dane liczy Rust (`bridge.rs` `GetTurnEvents` → `BridgeResponse.turnEvents`, `view-model/src/turn_events.rs`). Web lista:
 * `gra/src/main.ts:18843` (`collectTurnEventsUncached`) @ pin `07d2fbd72`. Ten moduł tylko dekoduje i sprawdza odpowiedź;
 * NIE składa listy, nie filtruje jej i nie podłącza HUD ani kamery (to D2).
 *
 * Luki (`gaps`) są jawne: źródło z luką nie ma wpisów w `events`. Pusta lista z lukami NIE jest dowodem braku zdarzeń;
 * sprawdź [`hasTurnEventsGap`] przed czytaniem listy jako kompletnej.
 */
import type { TurnEventBridgeDto, TurnEventKindBridge, TurnEventsBridgeDto } from './bridgeTypes.ts';

/** Luka: dziennik racji automatycznych (web `rationAutoEventLog`, `main.ts:18854`). */
export const GAP_DZIENNIK_RACJI = 'dziennikRacjiAuto';
/** Luka: dziennik wiosek (web `villageEventLog`, `main.ts:18856`). */
export const GAP_DZIENNIK_WIOSEK = 'dziennikWiosek';
/** Luka: dziennik szlaków handlowych (web `tradeRouteEventLog`, `main.ts:18857`). */
export const GAP_DZIENNIK_SZLAKOW = 'dziennikSzlakowHandlowych';
/** Luka: dziennik przemarszów (web `borderMarchEventLog`, `main.ts:18858`). */
export const GAP_DZIENNIK_PRZEMARSZOW = 'dziennikPrzemarszow';
/** Luka: wpis zmiany epoki `era-*` w `warEventLog` (web `main.ts:17343`). */
export const GAP_ZMIANA_EPOKI = 'zmianaEpoki';
/** Luka: wpis „Epoka Ludów Morza” `sea-peoples-epoch-t<tura>` w `warEventLog` (web `main.ts:43122-43130`, kind `enemy`). */
export const GAP_EPOKA_LUDOW_MORZA = 'epokaLudowMorza';
/** Luka: wpis wypowiedzenia wojny `war-*` w `warEventLog` (web `main.ts:10758`). */
export const GAP_WYPOWIEDZENIE_WOJNY = 'wypowiedzenieWojny';
/** Luka: wpisy administratora miasta `city-admin-*` w `warEventLog` (web `main.ts:10160`, `main.ts:47174`). */
export const GAP_ADMINISTRATOR_MIASTA = 'administratorMiasta';
/** Luka: wpis „Doświadczeni wojownicy” w `warEventLog` (web `main.ts:13562`). */
export const GAP_DOSWIADCZENI_WOJOWNICY = 'doswiadczeniWojownicy';
/** Luka: wpis „Trasa wstrzymana” `march-stop-*` w `warEventLog` (web `main.ts:31442`). */
export const GAP_ZATRZYMANIE_MARSZU = 'zatrzymanieMarszu';
/** Luka: wpis „Zbadano” `tech-done-*` w `warEventLog` (web `main.ts:39054`). */
export const GAP_ZBADANA_TECHNOLOGIA = 'zbadanaTechnologia';
/**
 * Luka: odłożone skutki końca tury (web `shouldDeferEotEvents(endTurnInProgress)`, `main.ts:18850`; `eot-hint-*`,
 * `eot-event-defer.ts`). W fazie końca tury web zwraca pustą listę dla pięciu dzienników (w tym `warEventLog`); karty
 * z samego stanu (`revolt-*`, `prod-empty-*`, dyplomacja) są dokładane dalej. Port nie ma tej fazy.
 */
export const GAP_ODLOZONE_EOT = 'odlozoneEot';
/** Luka: karta „KRYTYCZNE” ostrzeżenia buntu `revolt-warn-*` (web `main.ts:18865`). */
export const GAP_OSTRZEZENIE_BUNTU = 'ostrzezenieBuntu';
/** Luka: karta buntu miasta `revolt-*` (web `main.ts:18875`). */
export const GAP_BUNT_MIASTA = 'buntMiasta';
/** Luka: karta pustej kolejki produkcji `prod-empty-*` (web `main.ts:18890`; brak reguły `cityHasActionableProduction`). */
export const GAP_PUSTA_PRODUKCJA = 'pustaProdukcja';
/** Luka: skrzynka dyplomacji `pendingDiplomacyInbox` (web `main.ts:18900`; brak portu tytułu karty, kandydat D3-28). */
export const GAP_SKRZYNKA_DYPLOMACJI = 'skrzynkaDyplomacji';
/** Luka: stół negocjacyjny `negotiationTable` (web `main.ts:18914`; brak portu podsumowania, kandydat D3-28). */
export const GAP_STOL_NEGOCJACYJNY = 'stolNegocjacyjny';
/**
 * Luka: ukrycia kart przyciskiem ✕ (web `handleSidePanelEventDismiss`, `main.ts:26370-26420`; miękkie
 * `dismissedSidePanelEventIds`, `main.ts:18926`). Web usuwa TRWALE z `warEventLog` `war-*`, `elim-cs-*`, `capture-*`,
 * `tech-done-*`, `era-*`, `eot-hint-*`; pozostałe karty ukrywa miękko. Silnik nie zapisuje żadnego ukrycia.
 */
export const GAP_UKRYTE_WPISY = 'ukryteWpisy';
/** Luka: podpowiedzi przydziału farmy i akcja `centerCamera` (web `main.ts:18846`, `farm-assign-hint.ts:234`). */
export const GAP_PODPOWIEDZI_FARMY = 'podpowiedziFarmy';
/** Luka: pola wpisu `blocking`, `origin`, `hex`, `cityId`, `ownerId`, `action`, `important`. */
export const GAP_POLA_WPISU = 'polaWpisu';
/**
 * Luka: wspólny limit 8 wpisów `warEventLog` (web `trimWarEventLog`, `main.ts:10630`). Web liczy do limitu także wpisy bez
 * portu, więc lista z portu może różnić się od webu.
 */
export const GAP_LIMIT_WSPOLNY = 'limitWspolnyDziennika';

/**
 * Wszystkie znane luki w kolejności tabeli raportu; nieznana nazwa albo zła kolejność w odpowiedzi jest błędem.
 * Kopia listy z `KNOWN_TURN_EVENTS_GAPS` w rust-port/view-model/src/turn_events.rs: nazwy i kolejność MUSZĄ być
 * zgodne. Żaden test nie porównuje obu list, więc zmianę po stronie Rust trzeba przenieść tutaj i do `RUST_ALL_GAPS`
 * w turnEvents.test.mjs ręcznie.
 */
export const KNOWN_TURN_EVENTS_GAPS: readonly string[] = [
  GAP_DZIENNIK_RACJI,
  GAP_DZIENNIK_WIOSEK,
  GAP_DZIENNIK_SZLAKOW,
  GAP_DZIENNIK_PRZEMARSZOW,
  GAP_ZMIANA_EPOKI,
  GAP_EPOKA_LUDOW_MORZA,
  GAP_WYPOWIEDZENIE_WOJNY,
  GAP_ADMINISTRATOR_MIASTA,
  GAP_DOSWIADCZENI_WOJOWNICY,
  GAP_ZATRZYMANIE_MARSZU,
  GAP_ZBADANA_TECHNOLOGIA,
  GAP_ODLOZONE_EOT,
  GAP_OSTRZEZENIE_BUNTU,
  GAP_BUNT_MIASTA,
  GAP_PUSTA_PRODUKCJA,
  GAP_SKRZYNKA_DYPLOMACJI,
  GAP_STOL_NEGOCJACYJNY,
  GAP_UKRYTE_WPISY,
  GAP_PODPOWIEDZI_FARMY,
  GAP_POLA_WPISU,
  GAP_LIMIT_WSPOLNY,
];

/** Rodzaje karty z webowego `SidePanelEventKind`; inny rodzaj w odpowiedzi jest błędem. */
export const TURN_EVENT_KINDS: readonly TurnEventKindBridge[] = ['science', 'culture', 'city', 'unit', 'enemy', 'info', 'diplo'];

/** Błąd dekodowania `turnEvents` (kształt, nieskończone liczby, nieznana luka, zła kolejność luk, `negative: false`). */
export class TurnEventsDecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TurnEventsDecodeError';
  }
}

const TURN_EVENTS_KEYS = ['events', 'gaps'] as const;
const EVENT_REQUIRED_KEYS = ['id', 'icon', 'title', 'kind', 'turnCreated'] as const;
const EVENT_OPTIONAL_KEYS = ['subtitle', 'negative'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(obj: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(obj);
  return own.length === keys.length && keys.every(k => Object.prototype.hasOwnProperty.call(obj, k));
}

function nonNegativeSafeInteger(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new TurnEventsDecodeError(`turnEvents: ${where} musi być nieujemną liczbą całkowitą, dostałem ${String(value)}.`);
  }
  return value;
}

function decodeEvent(raw: unknown, index: number): TurnEventBridgeDto {
  const where = `events[${index}]`;
  if (!isRecord(raw)) throw new TurnEventsDecodeError(`turnEvents: ${where} nie jest obiektem.`);
  for (const key of Object.keys(raw)) {
    if (!(EVENT_REQUIRED_KEYS as readonly string[]).includes(key) && !(EVENT_OPTIONAL_KEYS as readonly string[]).includes(key)) {
      throw new TurnEventsDecodeError(`turnEvents: ${where} ma nieznane pole "${key}" (silnik go nie niesie).`);
    }
  }
  for (const key of EVENT_REQUIRED_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(raw, key)) throw new TurnEventsDecodeError(`turnEvents: ${where} nie ma pola ${key}.`);
  }
  const { id, icon, title, kind, turnCreated } = raw;
  if (typeof id !== 'string' || id.length === 0) throw new TurnEventsDecodeError(`turnEvents: ${where}.id musi być niepustym napisem.`);
  if (typeof icon !== 'string') throw new TurnEventsDecodeError(`turnEvents: ${where}.icon musi być napisem.`);
  if (typeof title !== 'string') throw new TurnEventsDecodeError(`turnEvents: ${where}.title musi być napisem (może być pusty).`);
  if (typeof kind !== 'string' || !(TURN_EVENT_KINDS as readonly string[]).includes(kind)) {
    throw new TurnEventsDecodeError(`turnEvents: ${where}.kind "${String(kind)}" nie jest rodzajem karty.`);
  }
  const turn = nonNegativeSafeInteger(turnCreated, `${where}.turnCreated`);

  const event: TurnEventBridgeDto = { id, icon, title, kind: kind as TurnEventKindBridge, turnCreated: turn };
  if (Object.prototype.hasOwnProperty.call(raw, 'subtitle')) {
    const { subtitle } = raw;
    // Rust pomija pusty podtytuł, więc obecny napis jest niepusty.
    if (typeof subtitle !== 'string' || subtitle.length === 0) {
      throw new TurnEventsDecodeError(`turnEvents: ${where}.subtitle musi być niepustym napisem albo brakować.`);
    }
    event.subtitle = subtitle;
  }
  if (Object.prototype.hasOwnProperty.call(raw, 'negative')) {
    // Rust zapisuje wyłącznie `true`; `false` byłoby zerem, którego silnik nie wysyła.
    if (raw.negative !== true) throw new TurnEventsDecodeError(`turnEvents: ${where}.negative to tylko true albo brak pola.`);
    event.negative = true;
  }
  return event;
}

/**
 * Waliduje `turnEvents` odpowiedzi `GetTurnEvents`. Brak pola, nadmiarowe klucze, wpis z polem spoza kontraktu
 * (np. `hex`), zły rodzaj, `negative: false`, nieznana luka, luka podana dwa razy albo poza kolejnością tabeli są błędem.
 */
export function decodeTurnEventsResponse(response: unknown): TurnEventsBridgeDto {
  if (!isRecord(response)) throw new TurnEventsDecodeError('turnEvents: odpowiedź mostu nie jest obiektem.');
  const raw = response.turnEvents;
  if (raw === undefined) {
    throw new TurnEventsDecodeError('turnEvents: odpowiedź mostu nie zawiera pola turnEvents (silnik bez GetTurnEvents?).');
  }
  if (!isRecord(raw) || !hasExactKeys(raw, TURN_EVENTS_KEYS)) {
    throw new TurnEventsDecodeError('turnEvents: pole turnEvents musi mieć dokładnie pola events i gaps.');
  }
  if (!Array.isArray(raw.events)) throw new TurnEventsDecodeError('turnEvents: events musi być tablicą.');
  const events = raw.events.map((event, index) => decodeEvent(event, index));

  const gaps = raw.gaps;
  if (!Array.isArray(gaps) || !gaps.every((g): g is string => typeof g === 'string')) {
    throw new TurnEventsDecodeError('turnEvents: gaps musi być tablicą napisów.');
  }
  let lastKnownIndex = -1;
  for (const gap of gaps) {
    const knownIndex = KNOWN_TURN_EVENTS_GAPS.indexOf(gap);
    if (knownIndex < 0) throw new TurnEventsDecodeError(`turnEvents: nieznana luka "${gap}".`);
    if (gaps.indexOf(gap) !== gaps.lastIndexOf(gap)) throw new TurnEventsDecodeError(`turnEvents: luka "${gap}" podana dwa razy.`);
    if (knownIndex <= lastKnownIndex) throw new TurnEventsDecodeError(`turnEvents: luka "${gap}" poza kolejnością tabeli raportu.`);
    lastKnownIndex = knownIndex;
  }
  return { events, gaps: [...gaps] };
}

/**
 * Czy odpowiedź ma lukę `gap` (źródło nie jest policzone po stronie Rust). Przy `true` brak wpisów z tego źródła
 * NIE oznacza, że zdarzeń nie było: nie wolno tego czytać jak zera.
 */
export function hasTurnEventsGap(turnEvents: TurnEventsBridgeDto, gap: string): boolean {
  return turnEvents.gaps.includes(gap);
}

/**
 * controller/diploList.ts — lista cywilizacji dyplomacji z mostu (`GetDiploList`, R-CLAUDE-R3D-D3-DYPLOMACJA-LISTA-DTO-20261224).
 *
 * Dane liczy Rust (`bridge.rs` `GetDiploList` → `BridgeResponse.diploList`, `view-model/src/diplo_list.rs`). Web lista:
 * `gra/src/main.ts:8365` (`buildPlayerDiploListEntries`) i `gra/src/ui/diploListHud.ts:500` (`diploListEntryFromRelation`)
 * @ pin `07d2fbd72`. Ten moduł DEKODUJE i sprawdza odpowiedź oraz składa z niej wpisy panelu (`diploListEntries`).
 * Tu są tylko funkcje, których nie ma w przeniesionych panelach: `formatDiploCivListLines`
 * (`gra/src/game/diplomacy-display.ts:701`) i `treatyDisplayLabel` (`:358`). Etykieta poziomu (`tierLabel`) jest w
 * `ui/diplomacyPanel.ts`; porządek listy, limit nazw i wiersze relacji w `ui/diploListHud.ts`. Wszystkie teksty dla
 * gracza pochodzą z `t()`. Panel montuje `diploListMount.ts`.
 *
 * Pole, którego silnik nie zna, jest POMINIĘTE w odpowiedzi (np. `respektKierunkowy`), a jego luka jest w `gaps`:
 * linia z takim polem nie zawiera go wcale, nigdy nie pokazuje zera.
 */
import { t } from '../i18n';
import { diploListEntryFromRelation } from '../ui/diploListHud';
import type { DiploListEntry } from '../ui/diploListHud';
import { tierLabel } from '../ui/diplomacyPanel';
import type { DiploCivListLinesDto } from '../viewmodel/types';
import type { DiploListBridgeDto, DiploListEntryBridgeDto, DiploTreatyKindBridge } from './bridgeTypes.ts';

/** Luka: kontakty dyplomatyczne (web `getDiplomaticContacts`, `main.ts:22523`). Port czyta tylko odkryte kontakty. Web trzyma zbiór per człowiek (`main.ts:10024`, `main.ts:10058`); port ma jeden zbiór dla każdego fotela (luka latentna, zob. `diplo_list_view.rs`). */
export const GAP_KONTAKTY = 'kontaktyDyplomatyczne';
/** Luka: respekt w obie strony (web `respekt` / `theirRespekt`, `main.ts:8319-8360`); port trzyma jedną wartość pary. */
export const GAP_RESPEKT_KIERUNKOWY = 'respektKierunkowy';
/** Luka: etykieta kultury (web `civCultureLabelForKey`, `main.ts:8330`). */
export const GAP_ETYKIETA_KULTURY = 'etykietaKultury';
/** Luka: etykieta epoki właściciela (web `epochLabelForOwner`, `main.ts:8333`); kandydat D3-30. */
export const GAP_ETYKIETA_EPOKI = 'etykietaEpoki';
/** Luka: rekruci rozmówcy w jednostkach werbu (web `diploListRecruitUnitsForOwner`, `main.ts:8337`). */
export const GAP_REKRUCI = 'rekruciRozmowcy';
/** Luka: zapasowa paleta koloru (web `civColorHex`, `civ-visual.ts:34`); bez poprawnego koloru pole `kolorHex` jest pominięte. */
export const GAP_KOLOR_ZAPASOWY = 'kolorZapasowy';
/** Luka: barbarzyńcy nie są wykluczani regułą (web `isActiveDiploOwner`, `main.ts:8303`). */
export const GAP_BARBARZYNCY = 'barbarzyncy';
/** Luka: brak zbioru `eliminatedOwners` (web `main.ts:8303`). */
export const GAP_ELIMINACJA = 'eliminacjaWlascicieli';
/** Luka: karta „Twoje państwo” na górze listy (web `buildPlayerDiploSummary`, `main.ts:9440`). */
export const GAP_PODSUMOWANIE_GRACZA = 'podsumowanieGracza';
/** Luka: właściciel bez etykiety (web `ownerDiploLabel`, `main.ts:10500`); taki nie trafia na listę. */
export const GAP_BRAK_ETYKIETY = 'brakEtykietyWlasciciela';
/** Luka: kolejność partnerów wojny (web: kolejność wstawiania mapy relacji; port: po parze). */
export const GAP_KOLEJNOSC_PARTNEROW = 'kolejnoscPartnerow';
/** Luka: flaga miasta-państwa z per-miastowego `startCityState` (web `ownerCityStateOpts().cities`, definicja `main.ts:10388-10393`, wywołanie `main.ts:8334`); port jej nie ma, `isCityState` pominięte. */
export const GAP_FLAGA_MIASTA_STARTOWA = 'flagaMiastaPanstwaStartowa';

/**
 * Wszystkie znane luki w kolejności tabeli raportu. Kopia listy `KNOWN_DIPLO_LIST_GAPS` z
 * rust-port/view-model/src/diplo_list.rs: nazwy i kolejność MUSZĄ być zgodne. Test `diploList.test.mjs` porównuje
 * tę listę z plikiem Rust (odczyt źródła), więc rozjazd wykrywa się sam.
 */
export const KNOWN_DIPLO_LIST_GAPS: readonly string[] = [
  GAP_KONTAKTY,
  GAP_RESPEKT_KIERUNKOWY,
  GAP_ETYKIETA_KULTURY,
  GAP_ETYKIETA_EPOKI,
  GAP_REKRUCI,
  GAP_KOLOR_ZAPASOWY,
  GAP_BARBARZYNCY,
  GAP_ELIMINACJA,
  GAP_PODSUMOWANIE_GRACZA,
  GAP_BRAK_ETYKIETY,
  GAP_KOLEJNOSC_PARTNEROW,
  GAP_FLAGA_MIASTA_STARTOWA,
];

/** Rodzaje traktatów z `DIPLO_LIST_TREATY_KINDS` (wire); etykiety niżej. */
export const DIPLO_TREATY_KINDS: readonly DiploTreatyKindBridge[] = [
  'pakt_nieagresji',
  'sojusz_defensywny',
  'sojusz_pelny',
  'umowa_wymiany',
  'umowa_szlakow',
  'wasalizacja',
  'prawo_wojskowe_przemarszu',
  'otwarte_granice',
  'wspolna_walka_barbarzyncy',
];

/** Najwyższy poziom relacji (web `relationTierDisplay`); granica kontraktu odpowiedzi. */
export const DIPLO_LIST_MAX_TIER = 4;

/** Klucze etykiet traktatów; teksty PL jak web `treatyDisplayLabel`, `gra/src/game/diplomacy-display.ts:358`. */
const TREATY_KEY: Readonly<Record<DiploTreatyKindBridge, string>> = {
  pakt_nieagresji: 'dlist-treaty-nap',
  sojusz_defensywny: 'dlist-treaty-defensive-alliance',
  sojusz_pelny: 'dlist-treaty-full-alliance',
  umowa_wymiany: 'dlist-treaty-exchange',
  umowa_szlakow: 'dlist-treaty-trade-route',
  wasalizacja: 'dlist-treaty-vassalization',
  prawo_wojskowe_przemarszu: 'dlist-treaty-military-march',
  otwarte_granice: 'dlist-treaty-open-borders',
  wspolna_walka_barbarzyncy: 'dlist-treaty-barbarians',
};

/** Etykieta traktatu (web `treatyDisplayLabel`). */
export function treatyDisplayLabel(kind: DiploTreatyKindBridge): string {
  return t(TREATY_KEY[kind]);
}

/** Błąd dekodowania odpowiedzi `GetDiploList` (pole łamie regułę kontraktu). */
export class DiploListDecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DiploListDecodeError';
  }
}

const ENTRY_REQUIRED_KEYS = [
  'ownerId',
  'name',
  'tier',
  'zaufanie',
  'population',
  'armyCount',
  'warPartnerIds',
  'alliancePartnerIds',
  'tradePartnerIds',
] as const;
const ENTRY_OPTIONAL_KEYS = ['isCityState', 'treatyKinds', 'kolorHex'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonNegativeSafeInteger(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new DiploListDecodeError(`diploList: ${where} musi być nieujemną liczbą całkowitą, dostałem ${String(value)}.`);
  }
  return value;
}

function idList(value: unknown, where: string): number[] {
  if (!Array.isArray(value)) throw new DiploListDecodeError(`diploList: ${where} musi być tablicą.`);
  const ids = value.map((id, i) => nonNegativeSafeInteger(id, `${where}[${i}]`));
  if (new Set(ids).size !== ids.length) throw new DiploListDecodeError(`diploList: ${where} zawiera powtórzenie.`);
  return ids;
}

function decodeEntry(raw: unknown, index: number): DiploListEntryBridgeDto {
  const where = `entries[${index}]`;
  if (!isRecord(raw)) throw new DiploListDecodeError(`diploList: ${where} nie jest obiektem.`);
  for (const key of Object.keys(raw)) {
    if (!(ENTRY_REQUIRED_KEYS as readonly string[]).includes(key) && !(ENTRY_OPTIONAL_KEYS as readonly string[]).includes(key)) {
      throw new DiploListDecodeError(`diploList: ${where} ma nieznane pole "${key}" (silnik go nie niesie).`);
    }
  }
  for (const key of ENTRY_REQUIRED_KEYS) {
    if (!(key in raw)) throw new DiploListDecodeError(`diploList: ${where} nie ma pola "${key}".`);
  }
  const name = raw['name'];
  if (typeof name !== 'string' || name.length === 0) throw new DiploListDecodeError(`diploList: ${where}.name musi być niepustym napisem.`);
  const tier = nonNegativeSafeInteger(raw['tier'], `${where}.tier`);
  if (tier > DIPLO_LIST_MAX_TIER) throw new DiploListDecodeError(`diploList: ${where}.tier ponad ${DIPLO_LIST_MAX_TIER}.`);
  const zaufanie = nonNegativeSafeInteger(raw['zaufanie'], `${where}.zaufanie`);
  if (zaufanie > 100) throw new DiploListDecodeError(`diploList: ${where}.zaufanie poza zakresem 0–100.`);
  const entry: DiploListEntryBridgeDto = {
    ownerId: nonNegativeSafeInteger(raw['ownerId'], `${where}.ownerId`),
    name,
    tier: tier as DiploListEntryBridgeDto['tier'],
    zaufanie,
    population: nonNegativeSafeInteger(raw['population'], `${where}.population`),
    armyCount: nonNegativeSafeInteger(raw['armyCount'], `${where}.armyCount`),
    warPartnerIds: idList(raw['warPartnerIds'], `${where}.warPartnerIds`),
    alliancePartnerIds: idList(raw['alliancePartnerIds'], `${where}.alliancePartnerIds`),
    tradePartnerIds: idList(raw['tradePartnerIds'], `${where}.tradePartnerIds`),
  };
  if ('isCityState' in raw) {
    // Rust pomija pole, gdy `false`; `false` w odpowiedzi to błąd kontraktu.
    if (raw['isCityState'] !== true) throw new DiploListDecodeError(`diploList: ${where}.isCityState jest tylko true albo pominięte.`);
    entry.isCityState = true;
  }
  if ('kolorHex' in raw) {
    const kolor = raw['kolorHex'];
    if (typeof kolor !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(kolor)) {
      throw new DiploListDecodeError(`diploList: ${where}.kolorHex musi mieć postać #rrggbb.`);
    }
    entry.kolorHex = kolor;
  }
  if ('treatyKinds' in raw) {
    const kinds = raw['treatyKinds'];
    if (!Array.isArray(kinds) || kinds.length === 0) {
      throw new DiploListDecodeError(`diploList: ${where}.treatyKinds pusta tablica jest pomijana, nie wysyłana.`);
    }
    for (const kind of kinds) {
      if (!(DIPLO_TREATY_KINDS as readonly string[]).includes(kind as string)) {
        throw new DiploListDecodeError(`diploList: ${where}.treatyKinds ma nieznany rodzaj ${String(kind)}.`);
      }
    }
    entry.treatyKinds = kinds as DiploTreatyKindBridge[];
  }
  return entry;
}

/**
 * Dekoduje `BridgeResponse` z `GetDiploList` (klucz `diploList`). Sprawdza kształt, zakresy, unikalność właścicieli
 * i partnerów oraz to, że `gaps` to dokładnie [`KNOWN_DIPLO_LIST_GAPS`] w tej kolejności.
 *
 * @throws DiploListDecodeError gdy odpowiedź łamie kontrakt.
 */
export function decodeDiploListResponse(response: unknown): DiploListBridgeDto {
  if (!isRecord(response) || !('diploList' in response)) {
    throw new DiploListDecodeError('diploList: odpowiedź nie ma pola "diploList".');
  }
  const raw = response['diploList'];
  if (!isRecord(raw)) throw new DiploListDecodeError('diploList: pole "diploList" nie jest obiektem.');
  for (const key of Object.keys(raw)) {
    if (!['viewerOwnerId', 'entries', 'gaps'].includes(key)) {
      throw new DiploListDecodeError(`diploList: nieznane pole "${key}".`);
    }
  }
  const viewerOwnerId = nonNegativeSafeInteger(raw['viewerOwnerId'], 'viewerOwnerId');
  if (!Array.isArray(raw['entries'])) throw new DiploListDecodeError('diploList: entries musi być tablicą.');
  const entries = raw['entries'].map((e, i) => decodeEntry(e, i));
  const seen = new Set<number>();
  for (const entry of entries) {
    if (seen.has(entry.ownerId)) throw new DiploListDecodeError(`diploList: właściciel ${entry.ownerId} jest na liście dwa razy.`);
    seen.add(entry.ownerId);
  }
  const gaps = raw['gaps'];
  if (!Array.isArray(gaps) || gaps.length !== KNOWN_DIPLO_LIST_GAPS.length
    || gaps.some((g, i) => g !== KNOWN_DIPLO_LIST_GAPS[i])) {
    throw new DiploListDecodeError('diploList: gaps musi być dokładnie znaną listą luk w tej kolejności.');
  }
  return { viewerOwnerId, entries, gaps: [...KNOWN_DIPLO_LIST_GAPS] };
}

/** Wejście `formatDiploCivListLines` (web `DiploCivListEntryInput`, `diplomacy-display.ts:684`). Brak pola = brak danych. */
export interface DiploCivListLinesInput {
  cultureLabel?: string;
  epochLabel?: string;
  theirPopulation?: number;
  theirArmyCount?: number;
  theirRespektTowardPlayer?: number;
  ourRespektTowardThem?: number;
  zaufanie?: number;
  relationTierLabel?: string;
}

/**
 * Linie karty obcej cywilizacji (web `formatDiploCivListLines`, `gra/src/game/diplomacy-display.ts:701`). Tę samą
 * kolejność pól, separator „ · ” i zaokrąglenia ma web; pole `undefined` nie daje żadnego fragmentu.
 */
export function formatDiploCivListLines(input: DiploCivListLinesInput): DiploCivListLinesDto {
  const subtitleParts: string[] = [];
  if (input.cultureLabel) subtitleParts.push(input.cultureLabel);
  if (input.epochLabel) subtitleParts.push(input.epochLabel);

  const theirParts: string[] = [];
  if (input.theirPopulation !== undefined) {
    theirParts.push(t('dlist-citizens', { count: String(Math.floor(input.theirPopulation)) }));
  }
  if (input.theirArmyCount !== undefined) {
    theirParts.push(t('dlist-army', { count: String(input.theirArmyCount) }));
  }
  if (input.theirRespektTowardPlayer !== undefined) {
    theirParts.push(t('dlist-their-respect', { value: String(Math.round(input.theirRespektTowardPlayer)) }));
  }

  const ourParts: string[] = [];
  if (input.ourRespektTowardThem !== undefined) {
    ourParts.push(t('dlist-our-respect', { value: String(Math.round(input.ourRespektTowardThem)) }));
  }
  if (input.zaufanie !== undefined) {
    ourParts.push(t('dlist-trust', { value: String(Math.round(input.zaufanie)) }));
  }
  if (input.relationTierLabel) {
    ourParts.push(t('dlist-relation', { tier: input.relationTierLabel }));
  }

  return {
    metaLine: subtitleParts.join(' · '),
    detailLine: theirParts.join(' · '),
    perspectiveLine: ourParts.join(' · '),
  };
}

/** Wejście linii karty z wpisu DTO: liczby z silnika, reszta pominięta (kultura, epoka, respekt, rekruci). */
export function lineInputFromEntry(entry: DiploListEntryBridgeDto): DiploCivListLinesInput {
  return {
    theirPopulation: entry.population,
    theirArmyCount: entry.armyCount,
    zaufanie: entry.zaufanie,
    relationTierLabel: tierLabel(entry.tier),
  };
}

/** Etykiety traktatów wpisu (web `activeTreatyLabelsForPair`), w kolejności odpowiedzi. */
export function treatyLabelsOf(entry: DiploListEntryBridgeDto): string[] {
  return (entry.treatyKinds ?? []).map(kind => treatyDisplayLabel(kind));
}

/**
 * Wpisy panelu z odpowiedzi silnika (web `buildPlayerDiploListEntries`, `main.ts:8365`, z `diploPairPartnerNames`,
 * `:8375`), w kolejności odpowiedzi; sortuje panel. `nameOf` = nazwa właściciela w języku gry. Partner jest zawsze
 * graczem albo innym wpisem listy (silnik podaje tylko widocznych, z etykietą); id spoza listy nie ma nazwy do pokazania.
 */
export function diploListEntries(list: DiploListBridgeDto, nameOf: (entry: DiploListEntryBridgeDto) => string): DiploListEntry[] {
  const names = new Map(list.entries.map(entry => [entry.ownerId, nameOf(entry)]));
  names.set(list.viewerOwnerId, t('dpl-ty'));
  const partners = (ids: readonly number[]): string[] => ids.flatMap(id => names.get(id) ?? []);
  return list.entries.map(entry => diploListEntryFromRelation({
    ownerId: entry.ownerId,
    civ: names.get(entry.ownerId)!,
    tier: entry.tier,
    activeTreaties: treatyLabelsOf(entry),
    isCityState: entry.isCityState,
    kolorHex: entry.kolorHex,
    lines: formatDiploCivListLines(lineInputFromEntry(entry)),
    warPartnerNames: partners(entry.warPartnerIds),
    alliancePartnerNames: partners(entry.alliancePartnerIds),
    dealPartnerNames: partners(entry.tradePartnerIds),
  })!);
}

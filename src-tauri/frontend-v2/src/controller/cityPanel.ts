/**
 * controller/cityPanel.ts — panel miasta z mostu (`GetCityPanel`, R-CLAUDE-R3D-D3-PANEL-MIASTA-DTO-20261223).
 *
 * Dane liczy Rust (`bridge.rs` `GetCityPanel` → `BridgeResponse.cityPanel`, `view-model/src/city_panel.rs`). Web
 * panel miasta: `gra/src/ui/cityPanel.ts:12538` (`showCityPanel`) @ pin `07d2fbd72`. Ten moduł tylko dekoduje
 * i sprawdza odpowiedź; NIE liczy plonów, żywności, zasięgu ani niczego innego. Podłączenie do HUD i kamery
 * należy do D2 i tu nie występuje.
 *
 * Luki (`gaps`) są jawne: pole, którego nie ma w `gaps`, jest policzone po stronie Rust. Pole z luką nie ma wartości
 * i nie wolno go czytać jak zera.
 */
import type { CityPanelBridgeDto } from './bridgeTypes.ts';

/** Luka: kolejka produkcji gracza (D6-29). */
export const GAP_KOLEJKA_PRODUKCJI = 'kolejkaProdukcji';
/** Luka: bilans plonów miasta (Praca, Pieniądz, Nauka, Kultura, Żywność). */
export const GAP_PLONY_BILANS = 'plonyBilans';
/** Luka: bilans żywności netto i wzrost ludności. */
export const GAP_ZYWNOSC_WZROST = 'zywnoscIWzrost';
/** Luka: populacja jest wartością stanu, nie wzrostem na żywo (brak fazy Economy w stanie). */
export const GAP_POPULACJA_W_TURZE = 'populacjaWTurze';
/** Luka: skumulowana kultura miasta. */
export const GAP_KULTURA = 'kultura';
/** Luka: stan religii miasta. */
export const GAP_RELIGIA = 'religia';
/** Luka: budynki miasta (lista `builtBuildingIds`): stan silnika nie ma jeszcze budowy budynków, więc lista jest niepełna. */
export const GAP_BUDYNKI_BUDOWA = 'budynkiBudowa';

/** Wszystkie znane luki; nieznana nazwa w odpowiedzi jest błędem dekodowania. */
export const KNOWN_CITY_PANEL_GAPS: readonly string[] = [
  GAP_KOLEJKA_PRODUKCJI,
  GAP_PLONY_BILANS,
  GAP_ZYWNOSC_WZROST,
  GAP_POPULACJA_W_TURZE,
  GAP_KULTURA,
  GAP_RELIGIA,
  GAP_BUDYNKI_BUDOWA,
];

/** Błąd dekodowania `cityPanel` (kształt, obce id, nieskończone liczby, nieznane luki). */
export class CityPanelDecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CityPanelDecodeError';
  }
}

const CITY_PANEL_KEYS = [
  'cityId',
  'ownerId',
  'name',
  'hex',
  'population',
  'rangeRadius',
  'builtBuildingIds',
  'garrisonCount',
  'gaps',
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(obj: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(obj);
  return own.length === keys.length && keys.every(k => Object.prototype.hasOwnProperty.call(obj, k));
}

function safeId(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new CityPanelDecodeError(`cityPanel: ${where} musi być nieujemną liczbą całkowitą, dostałem ${String(value)}.`);
  }
  return value;
}

function nonNegativeFinite(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new CityPanelDecodeError(`cityPanel: ${where} musi być skończoną liczbą nieujemną, dostałem ${String(value)}.`);
  }
  return value;
}

function decodeHex(raw: unknown): { q: number; r: number } {
  if (!isRecord(raw) || !hasExactKeys(raw, ['q', 'r'])) {
    throw new CityPanelDecodeError('cityPanel: hex musi mieć dokładnie pola q i r.');
  }
  const { q, r } = raw;
  if (typeof q !== 'number' || !Number.isSafeInteger(q)) throw new CityPanelDecodeError('cityPanel: hex.q musi być liczbą całkowitą.');
  if (typeof r !== 'number' || !Number.isSafeInteger(r)) throw new CityPanelDecodeError('cityPanel: hex.r musi być liczbą całkowitą.');
  return { q, r };
}

/**
 * Waliduje `cityPanel` odpowiedzi `GetCityPanel` względem żądanego id miasta. Brak pola, obce id, nadmiarowe klucze,
 * nieskończone lub ujemne liczby, puste id budynku, nieznana albo powtórzona luka są błędem `CityPanelDecodeError`.
 */
export function decodeCityPanelResponse(response: unknown, requestedCityId: number): CityPanelBridgeDto {
  if (!isRecord(response)) throw new CityPanelDecodeError('cityPanel: odpowiedź mostu nie jest obiektem.');
  const raw = response.cityPanel;
  if (raw === undefined) {
    throw new CityPanelDecodeError('cityPanel: odpowiedź mostu nie zawiera pola cityPanel (silnik bez GetCityPanel?).');
  }
  if (!isRecord(raw) || !hasExactKeys(raw, CITY_PANEL_KEYS)) {
    throw new CityPanelDecodeError('cityPanel: pole cityPanel musi mieć dokładnie pola z CityPanelDto.');
  }
  const cityId = safeId(raw.cityId, 'cityId');
  if (cityId !== requestedCityId) {
    throw new CityPanelDecodeError(`cityPanel: odpowiedź dotyczy miasta ${cityId}, żądano ${requestedCityId}.`);
  }
  const ownerId = safeId(raw.ownerId, 'ownerId');
  if (typeof raw.name !== 'string') throw new CityPanelDecodeError('cityPanel: name musi być napisem.');
  const built = raw.builtBuildingIds;
  if (!Array.isArray(built) || !built.every((id): id is string => typeof id === 'string' && id.length > 0)) {
    throw new CityPanelDecodeError('cityPanel: builtBuildingIds musi być tablicą niepustych napisów.');
  }
  const gaps = raw.gaps;
  if (!Array.isArray(gaps) || !gaps.every((g): g is string => typeof g === 'string')) {
    throw new CityPanelDecodeError('cityPanel: gaps musi być tablicą napisów.');
  }
  for (const [index, gap] of gaps.entries()) {
    if (!KNOWN_CITY_PANEL_GAPS.includes(gap)) throw new CityPanelDecodeError(`cityPanel: nieznana luka "${gap}".`);
    if (gaps.indexOf(gap) !== index) throw new CityPanelDecodeError(`cityPanel: luka "${gap}" podana dwa razy.`);
  }
  return {
    cityId,
    ownerId,
    name: raw.name,
    hex: decodeHex(raw.hex),
    population: nonNegativeFinite(raw.population, 'population'),
    rangeRadius: nonNegativeFinite(raw.rangeRadius, 'rangeRadius'),
    builtBuildingIds: [...built],
    garrisonCount: nonNegativeFinite(raw.garrisonCount, 'garrisonCount'),
    gaps: [...gaps],
  };
}

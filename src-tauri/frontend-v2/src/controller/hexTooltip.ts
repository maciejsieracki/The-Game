/**
 * controller/hexTooltip.ts — dane podpowiedzi heksa z mostu (`GetHexTooltip`, R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231).
 *
 * Dane liczy Rust (`bridge.rs` `GetHexTooltip` → `BridgeResponse.hexTooltip`, `engine/src/domain/hex_tooltip_view.rs`).
 * Web: `gra/src/ui/hexContextTooltip.ts:492` (`buildHexContextTooltipHtml`) i `gra/src/main.ts:6788`
 * (`buildHexContextPanelMessage`) @ pin `07d2fbd72`. Ten moduł tylko DEKODUJE i sprawdza odpowiedź; nie składa HTML,
 * nie rysuje podpowiedzi i nie podłącza UI (to D2). Teksty dla gracza są kluczami i18n (`terrainLabelKey`,
 * `deposit.resourceKey`, `builtImprovementKeys`); polskie napisy dokłada `t()` po stronie widoku.
 *
 * Reguła mgły: brak. Web nie filtruje heksów po widoczności, więc odpowiedź nie zależy od stanu mgły.
 * Luki (`gaps`) są jawne: linia z luką nie występuje w obiekcie, nigdy nie pokazuje zera.
 */
import type { HexTooltipBridgeDto, HexTooltipDepositBridgeDto, HexTooltipCityBridgeDto } from './bridgeTypes.ts';

/** Klucze pola `hexTooltip` w kolejności kontraktu (`deny_unknown_fields` po stronie Rust). */
const HEX_TOOLTIP_KEYS = [
  'builtImprovementKeys',
  'city',
  'deposit',
  'forest',
  'gaps',
  'hex',
  'river',
  'terrainLabelKey',
  'tileYield',
] as const;

/** Luki, które silnik zgłasza w `gaps` (zgodne z `GAPS` w `hex_tooltip_view.rs`), w kolejności raportu. */
export const KNOWN_HEX_TOOLTIP_GAPS = [
  'improvementUnlocks',
  'possibleImprovements',
  'workedMagazyn',
  'lamaDeposit',
  'irrigation',
  'cityOwnerLabel',
  'cityStateFlag',
  'hiddenDepositEra',
] as const;

/** Błąd dekodowania odpowiedzi `GetHexTooltip` (pole łamie regułę kontraktu). */
export class HexTooltipDecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HexTooltipDecodeError';
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isSafeInt = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value);

const isNonNegativeInt = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

function decodeDeposit(raw: unknown): HexTooltipDepositBridgeDto | null {
  if (raw === null) return null;
  if (!isRecord(raw) || typeof raw.resourceKey !== 'string' || raw.resourceKey.length === 0 || typeof raw.visible !== 'boolean') {
    throw new HexTooltipDecodeError('hexTooltip: deposit musi mieć resourceKey (napis) i visible (bool).');
  }
  return { resourceKey: raw.resourceKey, visible: raw.visible };
}

function decodeCity(raw: unknown): HexTooltipCityBridgeDto | null {
  if (raw === null) return null;
  if (
    !isRecord(raw) ||
    !isNonNegativeInt(raw.cityId) ||
    !isNonNegativeInt(raw.ownerId) ||
    typeof raw.name !== 'string' ||
    !isNonNegativeInt(raw.population)
  ) {
    throw new HexTooltipDecodeError('hexTooltip: city musi mieć cityId, ownerId, population (liczby >= 0) i name (napis).');
  }
  return { cityId: raw.cityId, ownerId: raw.ownerId, name: raw.name, population: raw.population };
}

/**
 * Dekoduje `BridgeResponse` z `GetHexTooltip` (klucz `hexTooltip`). Sprawdza kształt, typy i unikalność luk
 * oraz kolejność luk zgodną z tabelą raportu. Zwraca kopię danych; nie modyfikuje odpowiedzi.
 *
 * @throws {HexTooltipDecodeError} gdy odpowiedź nie ma pola `hexTooltip` albo pole łamie kontrakt.
 */
export function decodeHexTooltipResponse(response: unknown): HexTooltipBridgeDto {
  if (!isRecord(response)) throw new HexTooltipDecodeError('hexTooltip: odpowiedź mostu nie jest obiektem.');
  const raw = response.hexTooltip;
  if (raw === undefined) {
    throw new HexTooltipDecodeError('hexTooltip: odpowiedź mostu nie zawiera pola hexTooltip (silnik bez GetHexTooltip?).');
  }
  if (!isRecord(raw)) throw new HexTooltipDecodeError('hexTooltip: pole hexTooltip musi być obiektem.');
  const keys = Object.keys(raw).sort();
  if (keys.length !== HEX_TOOLTIP_KEYS.length || !keys.every((k, i) => k === HEX_TOOLTIP_KEYS[i])) {
    throw new HexTooltipDecodeError('hexTooltip: pole hexTooltip ma niezgodny zestaw kluczy.');
  }

  const hex = raw.hex;
  if (!isRecord(hex) || !isSafeInt(hex.q) || !isSafeInt(hex.r)) {
    throw new HexTooltipDecodeError('hexTooltip: hex musi mieć całkowite q i r.');
  }
  if (typeof raw.terrainLabelKey !== 'string' || !raw.terrainLabelKey.startsWith('hctp-')) {
    throw new HexTooltipDecodeError('hexTooltip: terrainLabelKey musi być kluczem i18n hctp-*.');
  }
  if (typeof raw.forest !== 'boolean' || typeof raw.river !== 'boolean') {
    throw new HexTooltipDecodeError('hexTooltip: forest i river muszą być logiczne.');
  }
  const keysBuilt = raw.builtImprovementKeys;
  if (!Array.isArray(keysBuilt) || !keysBuilt.every((k): k is string => typeof k === 'string' && k.length > 0)) {
    throw new HexTooltipDecodeError('hexTooltip: builtImprovementKeys musi być tablicą kluczy (napisów).');
  }
  // Plony: ta sama wartość co w `GetTileYield`. Tu sprawdzany jest tylko kształt (obiekt z polem total);
  // pełnej walidacji plonów ten moduł nie robi.
  const tileYield = raw.tileYield;
  if (!isRecord(tileYield) || !isRecord(tileYield.total)) {
    throw new HexTooltipDecodeError('hexTooltip: tileYield musi mieć pole total.');
  }

  const gaps = raw.gaps;
  if (!Array.isArray(gaps) || !gaps.every((g): g is string => typeof g === 'string')) {
    throw new HexTooltipDecodeError('hexTooltip: gaps musi być tablicą napisów.');
  }
  let lastKnownIndex = -1;
  for (const gap of gaps) {
    const knownIndex = (KNOWN_HEX_TOOLTIP_GAPS as readonly string[]).indexOf(gap);
    if (knownIndex < 0) throw new HexTooltipDecodeError(`hexTooltip: nieznana luka "${gap}".`);
    if (gaps.indexOf(gap) !== gaps.lastIndexOf(gap)) throw new HexTooltipDecodeError(`hexTooltip: luka "${gap}" podana dwa razy.`);
    if (knownIndex <= lastKnownIndex) throw new HexTooltipDecodeError(`hexTooltip: luka "${gap}" poza kolejnością tabeli raportu.`);
    lastKnownIndex = knownIndex;
  }

  return {
    hex: { q: hex.q, r: hex.r },
    terrainLabelKey: raw.terrainLabelKey,
    forest: raw.forest,
    river: raw.river,
    deposit: decodeDeposit(raw.deposit),
    builtImprovementKeys: [...keysBuilt],
    tileYield: tileYield as unknown as HexTooltipBridgeDto['tileYield'],
    city: decodeCity(raw.city),
    gaps: [...gaps],
  };
}

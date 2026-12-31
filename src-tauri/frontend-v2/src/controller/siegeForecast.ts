/**
 * controller/siegeForecast.ts — licznik „za ile tur miasto się podda” (`GetSiegeForecast`, R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231).
 *
 * Dane liczy Rust (`bridge.rs` `GetSiegeForecast` → `BridgeResponse.siegeForecast`, `view-model/src/siege_forecast.rs`,
 * `engine/src/domain/siege_forecast.rs`). Web: `turnsUntilSiegeSurrender` i `siegeSurrenderBadgeText`
 * (`gra/src/game/siege-surrender-forecast.ts:96` i `:147`) @ pin `07d2fbd72`, wywołanie `siegeSurrenderBadgeFor`
 * (`gra/src/main.ts:17539`). Ten moduł dekoduje i sprawdza odpowiedź oraz składa tekst plakietki (odmiana PL jak web).
 * NIE rysuje plakietki i nie podłącza jej do mapy (to D2).
 *
 * Luki (`gaps`) są jawne. `turns: null` to realna odpowiedź weba („poddanie: —”), a nie brak danych.
 */
import type { SiegeForecastBridgeDto } from './bridgeTypes.ts';

/** Luka: liczba garnizonu miasta (web `city.garnizon`); stan playable nie niesie flagi `inGarnizon`. */
export const GAP_GARNIZON_LICZBA = 'garnizonLiczbaMiasta';

/** Wszystkie nazwy luk licznika poddania, w kolejności tabeli raportu (lustro `KNOWN_SIEGE_FORECAST_GAPS` w Rust). */
export const KNOWN_SIEGE_FORECAST_GAPS: readonly string[] = [GAP_GARNIZON_LICZBA];

/** Błąd dekodowania: pole odpowiedzi, które nie spełnia kształtu DTO. */
export class SiegeForecastDecodeError extends Error {
  readonly field: string;
  constructor(field: string, reason: string) {
    super(`siegeForecast.${field}: ${reason}`);
    this.name = 'SiegeForecastDecodeError';
    this.field = field;
  }
}

/**
 * Dekoduje odpowiedź `GetSiegeForecast`. Brak pola `siegeForecast` albo zły kształt to błąd, nie zero.
 * `turns` musi być `null` albo liczbą całkowitą >= 1; `gaps` musi być dokładnie znaną listą.
 */
export function decodeSiegeForecastResponse(response: { siegeForecast?: unknown }): SiegeForecastBridgeDto {
  const raw = response.siegeForecast;
  if (raw === null || typeof raw !== 'object') {
    throw new SiegeForecastDecodeError('siegeForecast', 'brak odpowiedzi get_siege_forecast');
  }
  const dto = raw as Record<string, unknown>;
  if (typeof dto.cityId !== 'number' || !Number.isSafeInteger(dto.cityId) || dto.cityId < 0) {
    throw new SiegeForecastDecodeError('cityId', 'oczekiwano nieujemnej liczby całkowitej');
  }
  if (dto.turns !== null && (typeof dto.turns !== 'number' || !Number.isSafeInteger(dto.turns) || dto.turns < 1)) {
    throw new SiegeForecastDecodeError('turns', 'oczekiwano null albo liczby całkowitej >= 1');
  }
  const gaps = dto.gaps;
  if (!Array.isArray(gaps) || gaps.length !== KNOWN_SIEGE_FORECAST_GAPS.length
    || gaps.some((g, i) => g !== KNOWN_SIEGE_FORECAST_GAPS[i])) {
    throw new SiegeForecastDecodeError('gaps', 'oczekiwano dokładnie znanej listy luk');
  }
  return { cityId: dto.cityId, turns: dto.turns as number | null, gaps: [...KNOWN_SIEGE_FORECAST_GAPS] };
}

/** Odmiana PL liczebnika przy „tur” (jak web `pluralTurPl`, `siege-surrender-forecast.ts`): 1 tura, 2-4 tury, 5+ tur. */
export function pluralTurPl(n: number): string {
  if (n === 1) return 'tura';
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'tury';
  return 'tur';
}

/** Biernik „za N tur”: 1 → „turę” (jak web `turnsAccusativePl`), dalej jak `pluralTurPl`. */
export function turnsAccusativePl(n: number): string {
  if (n === 1) return 'turę';
  return pluralTurPl(n);
}

/** Tekst plakietki (jak web `siegeSurrenderBadgeText`): „poddanie za N tur” albo „poddanie: —” dla `null`. */
export function siegeSurrenderBadgeText(turns: number | null): string {
  if (turns === null) return 'poddanie: —';
  return 'poddanie za ' + turns + ' ' + turnsAccusativePl(turns);
}

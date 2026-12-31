/**
 * controller/siegeForecast.ts — the "turns until the city surrenders" counter (`GetSiegeForecast`, R-CLAUDE-R3D-D3-LICZNIK-PODDANIA-DTO-20261231).
 *
 * Rust computes the data (`bridge.rs` `GetSiegeForecast` → `BridgeResponse.siegeForecast`, `view-model/src/siege_forecast.rs`,
 * `engine/src/domain/siege_forecast.rs`). Web: `turnsUntilSiegeSurrender` and `siegeSurrenderBadgeText`
 * (`gra/src/game/siege-surrender-forecast.ts:96` and `:147`) @ pin `07d2fbd72`, called from `siegeSurrenderBadgeFor`
 * (`gra/src/main.ts:17539`). This module decodes and checks the answer and builds the badge text (Polish plural forms, as on the web).
 * It does NOT draw the badge and does not attach it to the map (that is D2).
 *
 * Gaps (`gaps`) are explicit. `turns: null` is a real web answer (badge `poddanie: —`), not missing data.
 */
import type { SiegeForecastBridgeDto } from './bridgeTypes.ts';

/** Gap: the city's garrison count (web `city.garnizon`); the playable state does not carry the `inGarnizon` flag. */
export const GAP_CITY_GARRISON_COUNT = 'cityGarrisonCount';

/** Gap: `hpFrac` uses the menu difficulty, not the city owner's difficulty (web `effectiveGameDifficultyForOwner`, `main.ts:17548`). */
export const GAP_CITY_OWNER_DIFFICULTY = 'cityOwnerDifficulty';

/** All gap names of the surrender counter, in the report table order (mirror of `KNOWN_SIEGE_FORECAST_GAPS` in Rust). */
export const KNOWN_SIEGE_FORECAST_GAPS: readonly string[] = [GAP_CITY_GARRISON_COUNT, GAP_CITY_OWNER_DIFFICULTY];

/** Decode error: a response field that does not match the DTO shape. */
export class SiegeForecastDecodeError extends Error {
  readonly field: string;
  constructor(field: string, reason: string) {
    super(`siegeForecast.${field}: ${reason}`);
    this.name = 'SiegeForecastDecodeError';
    this.field = field;
  }
}

/**
 * Decodes the `GetSiegeForecast` answer. A missing `siegeForecast` field or a wrong shape is an error, not zero.
 * `turns` must be `null` or an integer >= 1; `gaps` must be exactly the known list.
 */
export function decodeSiegeForecastResponse(response: { siegeForecast?: unknown }): SiegeForecastBridgeDto {
  const raw = response.siegeForecast;
  if (raw === null || typeof raw !== 'object') {
    throw new SiegeForecastDecodeError('siegeForecast', 'missing get_siege_forecast answer');
  }
  const dto = raw as Record<string, unknown>;
  if (typeof dto.cityId !== 'number' || !Number.isSafeInteger(dto.cityId) || dto.cityId < 0) {
    throw new SiegeForecastDecodeError('cityId', 'expected a non-negative integer');
  }
  if (dto.turns !== null && (typeof dto.turns !== 'number' || !Number.isSafeInteger(dto.turns) || dto.turns < 1)) {
    throw new SiegeForecastDecodeError('turns', 'expected null or an integer >= 1');
  }
  const gaps = dto.gaps;
  if (!Array.isArray(gaps) || gaps.length !== KNOWN_SIEGE_FORECAST_GAPS.length
    || gaps.some((g, i) => g !== KNOWN_SIEGE_FORECAST_GAPS[i])) {
    throw new SiegeForecastDecodeError('gaps', 'expected exactly the known gap list');
  }
  return { cityId: dto.cityId, turns: dto.turns as number | null, gaps: [...KNOWN_SIEGE_FORECAST_GAPS] };
}

/** Polish plural of the noun „tur” after a number (as web `pluralTurPl`, `siege-surrender-forecast.ts`): 1 `tura`, 2-4 `tury`, 5+ `tur`. */
export function pluralTurPl(n: number): string {
  if (n === 1) return 'tura';
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'tury';
  return 'tur';
}

/** Accusative form for "for N turns" (web `turnsAccusativePl`): 1 gives `turę` (game UI text), otherwise the same as `pluralTurPl`. */
export function turnsAccusativePl(n: number): string {
  if (n === 1) return 'turę';
  return pluralTurPl(n);
}

/** Badge text (as web `siegeSurrenderBadgeText`): `poddanie za N tur` (game UI text), or `poddanie: —` for `null`. */
export function siegeSurrenderBadgeText(turns: number | null): string {
  if (turns === null) return 'poddanie: —';
  return 'poddanie za ' + turns + ' ' + turnsAccusativePl(turns);
}

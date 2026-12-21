/**
 * controller/fieldPower.ts — Moc pola jednostek z mostu (`GetFieldPower`, R-CLAUDE-FIELD-POWER-DTO-B-20261221).
 *
 * Web (pin `07d2fbd72`, `gra/src/ui/hexContextTooltip.ts:827-857`): linia „Moc pola” tooltipu jednostki to
 * `fieldPower(...)` (`game/unit-power.ts:113`) → „Atak A · Obrona D · Razem T”. W porcie liczy to Rust
 * (`bridge.rs` `GetFieldPower { unit_ids }` → `BridgeResponse.fieldPower`); front tylko wysyła komendę,
 * waliduje odpowiedź w runtime i podaje `FieldPowerDto` do `UnitContextTooltipInput.fieldPower`.
 *
 * Bez logiki gry i bez rzutowań `as unknown as`: odpowiedź to `unknown`, zawężana strażnikami.
 */
import type { FieldPowerDto } from '../viewmodel/types.ts';
import type { EngineCommand, FieldPowerQueryDto, UnitFieldPowerDto } from './bridgeTypes.ts';
import { getFieldPower } from './bridgeTypes.ts';

/** Błąd kontraktu `GetFieldPower` (zła kształt odpowiedzi, brakujące/obce id) — komunikat po polsku. */
export class FieldPowerError extends Error {
  readonly code = 'FIELD_POWER_INVALID';
  constructor(message: string) {
    super(message);
    this.name = 'FieldPowerError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Dokładnie te klucze, bez nadmiarowych (Rust: `deny_unknown_fields`). */
function hasExactKeys(obj: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(obj);
  return own.length === keys.length && keys.every((k) => Object.prototype.hasOwnProperty.call(obj, k));
}

function decodePower(raw: unknown, where: string): FieldPowerDto {
  if (!isRecord(raw) || !hasExactKeys(raw, ['attack', 'defense', 'total'])) {
    throw new FieldPowerError(`fieldPower: ${where} musi mieć dokładnie pola attack, defense, total.`);
  }
  const { attack, defense, total } = raw;
  for (const [name, v] of [['attack', attack], ['defense', defense], ['total', total]] as const) {
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new FieldPowerError(`fieldPower: ${where}.${name} musi być skończoną liczbą, dostałem ${String(v)}.`);
    }
  }
  // Po pętli TS nie zawęża krotki; zawężenie jawne (bez rzutowania).
  if (typeof attack !== 'number' || typeof defense !== 'number' || typeof total !== 'number') {
    throw new FieldPowerError(`fieldPower: ${where} ma nieliczbowe pole.`);
  }
  return { attack, defense, total };
}

/**
 * Waliduje `fieldPower` odpowiedzi względem żądania: jeden wpis na każde żądane id, w kolejności żądania
 * (Rust D-DTO-5), bez nadmiarowych kluczy, wartości skończone. Rozbieżność = `FieldPowerError`.
 */
export function decodeFieldPowerResponse(response: unknown, requestedIds: readonly number[]): FieldPowerQueryDto {
  if (!isRecord(response)) throw new FieldPowerError('fieldPower: odpowiedź mostu nie jest obiektem.');
  const raw = response.fieldPower;
  if (raw === undefined) {
    throw new FieldPowerError('fieldPower: odpowiedź mostu nie zawiera pola fieldPower (silnik bez GetFieldPower?).');
  }
  if (!isRecord(raw) || !hasExactKeys(raw, ['units']) || !Array.isArray(raw.units)) {
    throw new FieldPowerError('fieldPower: pole fieldPower musi mieć dokładnie tablicę units.');
  }
  const rawUnits: unknown[] = raw.units;
  if (rawUnits.length !== requestedIds.length) {
    throw new FieldPowerError(
      `fieldPower: żądano ${requestedIds.length} jednostek, silnik zwrócił ${rawUnits.length}.`,
    );
  }
  const units: UnitFieldPowerDto[] = rawUnits.map((entry, i) => {
    const where = `units[${i}]`;
    if (!isRecord(entry) || !hasExactKeys(entry, ['unitId', 'power'])) {
      throw new FieldPowerError(`fieldPower: ${where} musi mieć dokładnie pola unitId i power.`);
    }
    const unitId = entry.unitId;
    if (typeof unitId !== 'number' || !Number.isSafeInteger(unitId) || unitId < 0) {
      throw new FieldPowerError(`fieldPower: ${where}.unitId musi być nieujemną liczbą całkowitą.`);
    }
    if (unitId !== requestedIds[i]) {
      throw new FieldPowerError(
        `fieldPower: ${where}.unitId=${unitId}, oczekiwano ${String(requestedIds[i])} (kolejność żądania).`,
      );
    }
    return { unitId, power: decodePower(entry.power, `${where}.power`) };
  });
  return { units };
}

export interface FieldPowerDeps {
  /** `controller.send` — jedna koperta `engine_command`. */
  send: (command: EngineCommand) => Promise<unknown>;
}

/**
 * Pyta silnik o Moc pola `unitIds` (jednostka albo członkowie stosu) i zwraca ją w kolejności żądania.
 * Nieznane id odrzuca silnik (`engine_rejected`) — błąd mostu propaguje się bez ponowień i bez cichego zera.
 */
export async function fetchFieldPower(deps: FieldPowerDeps, unitIds: readonly number[]): Promise<FieldPowerQueryDto> {
  const command = getFieldPower(unitIds);
  const response = await deps.send(command);
  return decodeFieldPowerResponse(response, command.unit_ids);
}

/** Moc pola jednej jednostki; brak wpisu = `FieldPowerError` (nie zwracamy zer). */
export function fieldPowerOf(query: FieldPowerQueryDto, unitId: number): FieldPowerDto {
  const entry = query.units.find((u) => u.unitId === unitId);
  if (!entry) throw new FieldPowerError(`fieldPower: brak wpisu dla jednostki ${unitId}.`);
  return entry.power;
}

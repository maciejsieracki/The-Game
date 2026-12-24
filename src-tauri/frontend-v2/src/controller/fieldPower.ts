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
import { LocalizedError } from './localizedError.ts';

/**
 * `GetFieldPower` contract error (wrong response shape, missing or foreign id); texts `err-field-power-*`.
 */
export class FieldPowerError extends LocalizedError {
  readonly code = 'FIELD_POWER_INVALID';
  constructor(message: string, textKey: string, textArgs: Record<string, string | number> = {}) {
    super(message, textKey, textArgs);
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

/**
 * `where` (the path in the response, e.g. `units[0].power`) goes only to `message` (the log). The player text gets the unit
 * number `nr` (from 1) instead; the words ("jednostka nr", "siła pola") live in the locales, because the argument is language-neutral.
 */
function decodePower(raw: unknown, where: string, nr: number): FieldPowerDto {
  if (!isRecord(raw) || !hasExactKeys(raw, ['attack', 'defense', 'total'])) {
    throw new FieldPowerError(`Field power: ${where} must have exactly the fields: attack, defense, total.`, 'err-field-power-fields', { where: String(nr) });
  }
  const { attack, defense, total } = raw;
  for (const [name, v] of [['attack', attack], ['defense', defense], ['total', total]] as const) {
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new FieldPowerError(`Field power: ${where}.${name} must be a finite number, got ${String(v)}.`,
        'err-field-power-finite', { where: String(nr), value: String(v) });
    }
  }
  // Po pętli TS nie zawęża krotki; zawężenie jawne (bez rzutowania).
  if (typeof attack !== 'number' || typeof defense !== 'number' || typeof total !== 'number') {
    throw new FieldPowerError(`Field power: ${where} has a field that is not a number.`, 'err-field-power-not-number', { where: String(nr) });
  }
  return { attack, defense, total };
}

/**
 * Waliduje `fieldPower` odpowiedzi względem żądania: jeden wpis na każde żądane id, w kolejności żądania
 * (Rust D-DTO-5), bez nadmiarowych kluczy, wartości skończone. Rozbieżność = `FieldPowerError`.
 */
export function decodeFieldPowerResponse(response: unknown, requestedIds: readonly number[]): FieldPowerQueryDto {
  if (!isRecord(response)) throw new FieldPowerError('Field power: the engine response is not an object.', 'err-field-power-not-object');
  const raw = response.fieldPower;
  if (raw === undefined) {
    throw new FieldPowerError('Field power: the engine response has no field-power data (an older engine version?).',
      'err-field-power-missing');
  }
  if (!isRecord(raw) || !hasExactKeys(raw, ['units']) || !Array.isArray(raw.units)) {
    throw new FieldPowerError('Field power: the data must have exactly the list of units.', 'err-field-power-units');
  }
  const rawUnits: unknown[] = raw.units;
  if (rawUnits.length !== requestedIds.length) {
    throw new FieldPowerError(
      `Field power: asked for ${requestedIds.length} ${requestedIds.length === 1 ? 'unit' : 'units'}, the engine returned ${rawUnits.length}.`,
      'err-field-power-count', { asked: String(requestedIds.length), askedNum: requestedIds.length, got: String(rawUnits.length) },
    );
  }
  const units: UnitFieldPowerDto[] = rawUnits.map((entry, i) => {
    const where = `units[${i}]`;
    if (!isRecord(entry) || !hasExactKeys(entry, ['unitId', 'power'])) {
      throw new FieldPowerError(`Field power: ${where} must have exactly the fields: unit ID and power.`, 'err-field-power-entry', { where: String(i + 1) });
    }
    const unitId = entry.unitId;
    if (typeof unitId !== 'number' || !Number.isSafeInteger(unitId) || unitId < 0) {
      throw new FieldPowerError(`Field power: ${where}: unit ID must be a non-negative integer.`, 'err-field-power-unit-id', { where: String(i + 1) });
    }
    if (unitId !== requestedIds[i]) {
      throw new FieldPowerError(
        `Field power: ${where}: unit ID = ${unitId}, expected ${String(requestedIds[i])} (request order).`,
        'err-field-power-order', { where: String(i + 1), got: String(unitId), expected: String(requestedIds[i]) },
      );
    }
    return { unitId, power: decodePower(entry.power, `${where}.power`, i + 1) };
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
  if (!entry) {
    throw new FieldPowerError(`Field power: no entry for unit ${unitId}.`, 'err-field-power-no-entry', { id: String(unitId) });
  }
  return entry.power;
}

/**
 * controller/armyList.ts: army list from the bridge (`GetArmyList`, R-CLAUDE-R3D-D3-LISTA-ARMII-DTO-20261231).
 *
 * Rust computes the data (`bridge.rs` `GetArmyList` -> `BridgeResponse.armyList`, `view-model/src/army_list.rs`). Web
 * list: `buildPlayerArmyListEntries`, `gra/src/main.ts:8218` @ pin `07d2fbd72`. This module only decodes and checks the
 * answer: it does NOT build display names (`Army - N units`), does NOT sort like `localeCompare 'pl'`, and does NOT
 * attach the HUD or the camera (that is D2).
 *
 * Gaps (`gaps`) are explicit. A stack without HP, garrison, fortify, sentry, auto-explore or general data gets the same
 * entry as a plain stack; the absence of that data does NOT mean the data does not exist.
 */
import type { ArmyListBridgeDto, ArmyListEntryBridgeDto } from './bridgeTypes.ts';

/** Gap: total HP of the stack (web `hp` / `hpMax`, `main.ts:8240-8249`). */
export const GAP_ZDROWIE_STOSU = 'zdrowieStosu';
/** Gap: unit held in a city garrison (web `inGarnizon`, `main.ts:8252`). */
export const GAP_GARNIZON = 'garnizonJednostki';
/** Gap: unit fortified in the field (web `ufortyfikowanyWPolu`, `main.ts:8253`). */
export const GAP_UFORTYFIKACJA_W_POLU = 'ufortyfikowanyWPolu';
/** Gap: unit on sentry duty (web `sentry`, `main.ts:8254`). */
export const GAP_CZUWANIE = 'czuwanieJednostki';
/** Gap: scout on auto-explore (web `autoExplore`, `main.ts:8255`). */
export const GAP_AUTO_EKSPLORACJA = 'autoEksploracja';
/** Gap: general or commander in the stack (web `generalInGroup`, `main.ts:8243-8246` and `8286-8292`). */
export const GAP_GENERAL_W_STOSIE = 'generalWStosie';
/** Gap: stack grouping by `stackRenderKey` (web `main.ts:8226-8232`); the port groups by hex. */
export const GAP_GRUPOWANIE_STOSU = 'grupowanieStosu';
/** Gap: web order is `localeCompare(..., 'pl')` on the display name (`main.ts:8292`); the port gives bytewise order. */
export const GAP_SORTOWANIE_NAZW = 'sortowanieNazwPl';
/** Gap: unit types other than the warrior (the port has only `Wojownik`). */
export const GAP_TYPY_JEDNOSTEK = 'typyJednostekPozaWojownikiem';

/**
 * All known gaps in the order of the report table. A copy of `KNOWN_ARMY_LIST_GAPS` from
 * rust-port/view-model/src/army_list.rs: names and order MUST match. No test compares both lists automatically, so a
 * change on the Rust side has to be carried over here by hand.
 */
export const KNOWN_ARMY_LIST_GAPS: readonly string[] = [
  GAP_ZDROWIE_STOSU,
  GAP_GARNIZON,
  GAP_UFORTYFIKACJA_W_POLU,
  GAP_CZUWANIE,
  GAP_AUTO_EKSPLORACJA,
  GAP_GENERAL_W_STOSIE,
  GAP_GRUPOWANIE_STOSU,
  GAP_SORTOWANIE_NAZW,
  GAP_TYPY_JEDNOSTEK,
];

/** Error while decoding `armyList` (shape, non-finite numbers, bad stack, unknown gap, gaps out of order). */
export class ArmyListDecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ArmyListDecodeError';
  }
}

const ARMY_LIST_KEYS = ['viewerOwnerId', 'entries', 'gaps'] as const;
const ENTRY_KEYS = ['id', 'unitTypeIds', 'unitCount', 'hexX', 'hexY', 'ruchLeft', 'ruchMax'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(obj: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(obj);
  return own.length === keys.length && keys.every(k => Object.prototype.hasOwnProperty.call(obj, k));
}

function nonNegativeSafeInteger(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new ArmyListDecodeError(`armyList: ${where} must be a non-negative safe integer, got ${String(value)}.`);
  }
  return value;
}

function finiteNonNegative(value: unknown, where: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new ArmyListDecodeError(`armyList: ${where} must be a finite non-negative number, got ${String(value)}.`);
  }
  return value;
}

function decodeEntry(raw: unknown, index: number): ArmyListEntryBridgeDto {
  const where = `entries[${index}]`;
  if (!isRecord(raw) || !hasExactKeys(raw, ENTRY_KEYS)) {
    throw new ArmyListDecodeError(`armyList: ${where} must have exactly the fields ${ENTRY_KEYS.join(', ')}.`);
  }
  const id = nonNegativeSafeInteger(raw.id, `${where}.id`);
  const unitCount = nonNegativeSafeInteger(raw.unitCount, `${where}.unitCount`);
  if (unitCount === 0) throw new ArmyListDecodeError(`armyList: ${where}.unitCount = 0, empty stack.`);
  const hexX = nonNegativeSafeInteger(raw.hexX, `${where}.hexX`);
  const hexY = nonNegativeSafeInteger(raw.hexY, `${where}.hexY`);
  const ruchLeft = finiteNonNegative(raw.ruchLeft, `${where}.ruchLeft`);
  const ruchMax = finiteNonNegative(raw.ruchMax, `${where}.ruchMax`);
  if (ruchLeft > ruchMax) throw new ArmyListDecodeError(`armyList: ${where}.ruchLeft is above ruchMax.`);
  const types = raw.unitTypeIds;
  if (!Array.isArray(types) || types.length === 0 || !types.every(t => typeof t === 'string' && t.length > 0)) {
    throw new ArmyListDecodeError(`armyList: ${where}.unitTypeIds must be a non-empty array of non-empty strings.`);
  }
  if (types.length > unitCount) throw new ArmyListDecodeError(`armyList: ${where}.unitTypeIds is longer than unitCount.`);
  return { id, unitTypeIds: [...(types as string[])], unitCount, hexX, hexY, ruchLeft, ruchMax };
}

/**
 * Validates the `armyList` of a `GetArmyList` answer. A missing field, unknown keys (for example `hp`), a duplicate
 * stack id, an empty stack, movement out of range, an unknown gap, or gaps out of the report-table order are errors.
 * There is no silent zero.
 */
export function decodeArmyListResponse(response: unknown): ArmyListBridgeDto {
  if (!isRecord(response)) throw new ArmyListDecodeError('armyList: the bridge answer is not an object.');
  const raw = response.armyList;
  if (raw === undefined) {
    throw new ArmyListDecodeError('armyList: the bridge answer has no armyList field (engine without GetArmyList?).');
  }
  if (!isRecord(raw) || !hasExactKeys(raw, ARMY_LIST_KEYS)) {
    throw new ArmyListDecodeError('armyList: the armyList field must have exactly viewerOwnerId, entries and gaps.');
  }
  const viewerOwnerId = nonNegativeSafeInteger(raw.viewerOwnerId, 'viewerOwnerId');
  if (!Array.isArray(raw.entries)) throw new ArmyListDecodeError('armyList: entries must be an array.');
  const entries = raw.entries.map((entry, index) => decodeEntry(entry, index));
  const seen = new Set<number>();
  for (const entry of entries) {
    if (seen.has(entry.id)) throw new ArmyListDecodeError(`armyList: unit ${entry.id} is listed twice.`);
    seen.add(entry.id);
  }

  const gaps = raw.gaps;
  if (!Array.isArray(gaps) || !gaps.every((g): g is string => typeof g === 'string')) {
    throw new ArmyListDecodeError('armyList: gaps must be an array of strings.');
  }
  const expected = KNOWN_ARMY_LIST_GAPS;
  if (gaps.length !== expected.length || gaps.some((g, i) => g !== expected[i])) {
    throw new ArmyListDecodeError('armyList: gaps must be exactly the known gap list, in report-table order.');
  }
  return { viewerOwnerId, entries, gaps: [...gaps] };
}

/**
 * controller/hexTooltip.ts — hex tooltip data from the bridge (`GetHexTooltip`, R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231).
 *
 * Rust computes the data (`bridge.rs` `GetHexTooltip` → `BridgeResponse.hexTooltip`, `engine/src/domain/hex_tooltip_view.rs`).
 * Web: `gra/src/ui/hexContextTooltip.ts:492` (`buildHexContextTooltipHtml`) and `gra/src/main.ts:6788`
 * (`buildHexContextPanelMessage`) @ pin `07d2fbd72`. This module only DECODES and checks the response; it does not build
 * HTML, does not draw the tooltip and does not connect the UI (that is D2). Player-facing texts are i18n keys
 * (`terrainLabelKey`, `deposit.resourceKey`, `builtImprovementKeys`); the Polish strings are added by `t()` in the view.
 *
 * Fog rule: none. Web does not filter hexes by visibility, so the answer does not depend on the fog state.
 * Gaps (`gaps`) are explicit: a line with a gap is absent from the object and never shows a zero.
 */
import type { HexTooltipBridgeDto, HexTooltipDepositBridgeDto, HexTooltipCityBridgeDto } from './bridgeTypes.ts';

/** Keys of the `hexTooltip` field in contract order (`deny_unknown_fields` on the Rust side). */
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

/** Gaps that the engine reports in `gaps` (matching `GAPS` in `hex_tooltip_view.rs`), in report order. */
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

/** Error raised when decoding a `GetHexTooltip` response fails (a field breaks the contract). */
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
    throw new HexTooltipDecodeError('hexTooltip: deposit must have resourceKey (string) and visible (boolean).');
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
    throw new HexTooltipDecodeError('hexTooltip: city must have cityId, ownerId, population (numbers >= 0) and name (string).');
  }
  return { cityId: raw.cityId, ownerId: raw.ownerId, name: raw.name, population: raw.population };
}

/**
 * Decodes the `BridgeResponse` of `GetHexTooltip` (key `hexTooltip`). Checks shape, types, gap uniqueness and the gap
 * order matching the report table. Returns a copy of the data; does not modify the response.
 *
 * @throws {HexTooltipDecodeError} when the response has no `hexTooltip` field or the field breaks the contract.
 */
export function decodeHexTooltipResponse(response: unknown): HexTooltipBridgeDto {
  if (!isRecord(response)) throw new HexTooltipDecodeError('hexTooltip: bridge response is not an object.');
  const raw = response.hexTooltip;
  if (raw === undefined) {
    throw new HexTooltipDecodeError('hexTooltip: bridge response has no hexTooltip field (engine without GetHexTooltip?).');
  }
  if (!isRecord(raw)) throw new HexTooltipDecodeError('hexTooltip: the hexTooltip field must be an object.');
  const keys = Object.keys(raw).sort();
  if (keys.length !== HEX_TOOLTIP_KEYS.length || !keys.every((k, i) => k === HEX_TOOLTIP_KEYS[i])) {
    throw new HexTooltipDecodeError('hexTooltip: the hexTooltip field has an unexpected set of keys.');
  }

  const hex = raw.hex;
  if (!isRecord(hex) || !isSafeInt(hex.q) || !isSafeInt(hex.r)) {
    throw new HexTooltipDecodeError('hexTooltip: hex must have integer q and r.');
  }
  if (typeof raw.terrainLabelKey !== 'string' || !raw.terrainLabelKey.startsWith('hctp-')) {
    throw new HexTooltipDecodeError('hexTooltip: terrainLabelKey must be an i18n key hctp-*.');
  }
  if (typeof raw.forest !== 'boolean' || typeof raw.river !== 'boolean') {
    throw new HexTooltipDecodeError('hexTooltip: forest and river must be booleans.');
  }
  const keysBuilt = raw.builtImprovementKeys;
  if (!Array.isArray(keysBuilt) || !keysBuilt.every((k): k is string => typeof k === 'string' && k.length > 0)) {
    throw new HexTooltipDecodeError('hexTooltip: builtImprovementKeys must be an array of keys (strings).');
  }
  // Yields: the same shape (HexYieldDto) as in `GetTileYield`, not always the same values (the forest and river rows
  // are web tooltip constants). Only an object with a total field is checked here, not the yields in full.
  const tileYield = raw.tileYield;
  if (!isRecord(tileYield) || !isRecord(tileYield.total)) {
    throw new HexTooltipDecodeError('hexTooltip: tileYield must have a total field.');
  }

  const gaps = raw.gaps;
  if (!Array.isArray(gaps) || !gaps.every((g): g is string => typeof g === 'string')) {
    throw new HexTooltipDecodeError('hexTooltip: gaps must be an array of strings.');
  }
  let lastKnownIndex = -1;
  for (const gap of gaps) {
    const knownIndex = (KNOWN_HEX_TOOLTIP_GAPS as readonly string[]).indexOf(gap);
    if (knownIndex < 0) throw new HexTooltipDecodeError(`hexTooltip: unknown gap "${gap}".`);
    if (gaps.indexOf(gap) !== gaps.lastIndexOf(gap)) throw new HexTooltipDecodeError(`hexTooltip: gap "${gap}" given twice.`);
    if (knownIndex <= lastKnownIndex) throw new HexTooltipDecodeError(`hexTooltip: gap "${gap}" is out of the report table order.`);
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

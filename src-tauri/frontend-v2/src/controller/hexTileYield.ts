/**
 * controller/hexTileYield.ts: yields of one hex from the bridge (`GetTileYield`,
 * R-CLAUDE-TILE-YIELD-B-20261222).
 *
 * Web (pin `07d2fbd72`, `gra/src/ui/hexContextTooltip.ts`): the tile panel computes `fullTileYield` / `yieldParts`
 * locally. In the port Rust computes them (`terrain-yields.json`, so the web constants `RIVER_BONUS` / `FOREST_BONUS`
 * are deliberately NOT used, R-WEB #133). The front only sends the command and validates the untrusted response.
 * No game logic and no `as unknown as` casts.
 */
import type {
  EngineCommand,
  HexResourceProductionDto,
  HexYieldDeltaDto,
  HexYieldDto,
  HexYieldLineDto,
  HexYieldPartKind,
  HexYieldValuesDto,
} from './bridgeTypes.ts';
import { getTileYield } from './bridgeTypes.ts';
import type { MapCoord } from '../rendering/visibleMap.ts';

/** Contract violation of the `GetTileYield` answer. */
export class TileYieldError extends Error {
  readonly code = 'TILE_YIELD_INVALID';
  constructor(message: string) {
    super(message);
    this.name = 'TileYieldError';
  }
}

export type HexTileYieldState =
  | { status: 'ok'; data: HexYieldDto }
  | { status: 'error'; message: string };

export interface TileYieldDeps {
  /** `controller.send`: one `engine_command` envelope. */
  send: (command: EngineCommand) => Promise<unknown>;
}

type Obj = Record<string, unknown>;

function isRecord(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Exactly these keys (Rust: `deny_unknown_fields`). */
function record(raw: unknown, keys: readonly string[], where: string): Obj {
  if (!isRecord(raw) || Object.keys(raw).length !== keys.length || !keys.every((k) => Object.prototype.hasOwnProperty.call(raw, k))) {
    throw new TileYieldError(`tileYield: ${where} must have exactly the fields ${keys.join(', ')}`);
  }
  return raw;
}

function list(raw: unknown, where: string): unknown[] {
  if (!Array.isArray(raw)) throw new TileYieldError(`tileYield: ${where} must be an array`);
  return raw;
}

function num(raw: unknown, where: string): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) throw new TileYieldError(`tileYield: ${where} must be a finite number`);
  return raw;
}

function str(raw: unknown, where: string): string {
  if (typeof raw !== 'string' || raw === '') throw new TileYieldError(`tileYield: ${where} must be a non-empty string`);
  return raw;
}

function values(raw: unknown): HexYieldValuesDto {
  const o = record(raw, ['food', 'labor', 'tax', 'wood', 'stone', 'clay', 'ore', 'ironOre'], 'total');
  return {
    food: num(o.food, 'total.food'),
    labor: num(o.labor, 'total.labor'),
    tax: num(o.tax, 'total.tax'),
    wood: num(o.wood, 'total.wood'),
    stone: num(o.stone, 'total.stone'),
    clay: num(o.clay, 'total.clay'),
    ore: num(o.ore, 'total.ore'),
    ironOre: num(o.ironOre, 'total.ironOre'),
  };
}

function delta(raw: unknown, where: string): HexYieldDeltaDto {
  const o = record(raw, ['food', 'labor', 'tax'], where);
  return { food: num(o.food, `${where}.food`), labor: num(o.labor, `${where}.labor`), tax: num(o.tax, `${where}.tax`) };
}

const PART_KINDS: readonly HexYieldPartKind[] = ['terrain', 'forest', 'river', 'improvement'];

function part(raw: unknown, index: number): HexYieldLineDto {
  const where = `parts[${index}]`;
  const o = record(raw, ['kind', 'key', 'delta'], where);
  const kind = PART_KINDS.find((k) => k === o.kind);
  if (!kind) throw new TileYieldError(`tileYield: ${where}.kind is unknown: ${String(o.kind)}`);
  const key = kind === 'improvement' ? str(o.key, `${where}.key`) : null;
  if (kind !== 'improvement' && o.key !== null) throw new TileYieldError(`tileYield: ${where}.key must be null`);
  return { kind, key, delta: delta(o.delta, `${where}.delta`) };
}

function production(raw: unknown, index: number): HexResourceProductionDto {
  const where = `production[${index}]`;
  const o = record(raw, ['improvementKey', 'resourceKey', 'amount'], where);
  return {
    improvementKey: str(o.improvementKey, `${where}.improvementKey`),
    resourceKey: str(o.resourceKey, `${where}.resourceKey`),
    amount: num(o.amount, `${where}.amount`),
  };
}

/** Validates `response.tileYield` against the requested hex. */
export function decodeTileYieldResponse(response: unknown, hex: MapCoord): HexYieldDto {
  if (!isRecord(response)) throw new TileYieldError('tileYield: the bridge response is not an object');
  if (response.tileYield === undefined) throw new TileYieldError('tileYield: the bridge response has no tileYield field');
  const o = record(response.tileYield, ['hex', 'era', 'total', 'parts', 'production'], 'tileYield');
  const at = record(o.hex, ['q', 'r'], 'hex');
  if (at.q !== hex.q || at.r !== hex.r) {
    throw new TileYieldError(`tileYield: answer is for hex (${String(at.q)}, ${String(at.r)}), requested (${hex.q}, ${hex.r})`);
  }
  const parts = list(o.parts, 'parts').map(part);
  if (parts[0]?.kind !== 'terrain') throw new TileYieldError('tileYield: the first part must be the base terrain');
  return {
    hex: { q: hex.q, r: hex.r },
    era: num(o.era, 'era'),
    total: values(o.total),
    parts,
    production: list(o.production, 'production').map(production),
  };
}

/** Message of anything thrown by the bridge (Tauri rejects with a plain `{code, message}` object). */
function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (isRecord(error) && typeof error.message === 'string') return error.message;
  return String(error);
}

/** One `get_tile_yield` for `hex`; a failure becomes the `error` state, never an exception or silent zeros. */
export async function loadHexTileYield(deps: TileYieldDeps, hex: MapCoord): Promise<HexTileYieldState> {
  try {
    const response = await deps.send(getTileYield(hex.q, hex.r));
    return { status: 'ok', data: decodeTileYieldResponse(response, hex) };
  } catch (error) {
    return { status: 'error', message: errorMessage(error) };
  }
}

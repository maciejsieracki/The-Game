/**
 * controller/gameEnd.ts — end of game from the bridge (`GetGameEnd`, R-CLAUDE-R3D-D3-KONIEC-GRY-DTO-20261231).
 *
 * The data is computed by Rust (`bridge.rs` `GetGameEnd` → `BridgeResponse.gameEnd`, `view-model/src/game_end.rs`).
 * Web: the screen data of `buildVictoryScreenData` (`gra/src/ui/victoryScreen.ts:79`) and the calls at
 * `main.ts:43488-43494` at pin `07d2fbd72`. This module only decodes and checks the answer. It does NOT draw the screen
 * and does NOT wire the "New game" button (that is D2).
 *
 * A field without data is omitted and its name is in `gaps`. A missing `gameEnd` field means the game still runs.
 */
import type { GameEndBridgeDto, GameEndKindBridge } from './bridgeTypes.ts';

/** Gap: turn in which the outcome was decided (web `stats.turn`). */
export const GAP_GAME_END_TURA = 'tura';
/** Gap: share of the player's Power (web `stats.powerShare`; dominacja only). */
export const GAP_GAME_END_UDZIAL_MOCY = 'udzialMocy';
/** Gap: era label (web `stats.eraLabel`). */
export const GAP_GAME_END_EPOKA = 'epoka';
/** Gap: civilization name (web `stats.civLabel`). */
export const GAP_GAME_END_CYWILIZACJA = 'cywilizacja';

/** Known gaps in the field order of the DTO; a copy of `KNOWN_GAME_END_GAPS` in `view-model/src/game_end.rs`. */
export const KNOWN_GAME_END_GAPS: readonly string[] = [
  GAP_GAME_END_TURA,
  GAP_GAME_END_UDZIAL_MOCY,
  GAP_GAME_END_EPOKA,
  GAP_GAME_END_CYWILIZACJA,
];

/** Kinds of game end (Rust `GameEndKind`). */
export const GAME_END_KINDS: readonly GameEndKindBridge[] = ['dominacja', 'nauka', 'przegrana'];

/** Error while decoding `gameEnd` (shape, share range, unknown gap, gaps that do not match the fields). */
export class GameEndDecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GameEndDecodeError';
  }
}

const GAME_END_KEYS = ['rodzaj', 'gaps'] as const;
const GAME_END_OPTIONAL_KEYS = ['tura', 'udzialMocy', 'epoka', 'cywilizacja'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Decodes `gameEnd` from a bridge answer. `undefined` (no field) means the game still runs. Every departure from the
 * DTO shape is an error, not a silent zero: a present field must have a value, and an absent field must have its gap.
 */
export function decodeGameEnd(raw: unknown): GameEndBridgeDto | null {
  if (raw === undefined) return null;
  if (!isRecord(raw)) throw new GameEndDecodeError('gameEnd: the answer is not an object.');
  for (const key of Object.keys(raw)) {
    if (!(GAME_END_KEYS as readonly string[]).includes(key) && !(GAME_END_OPTIONAL_KEYS as readonly string[]).includes(key)) {
      throw new GameEndDecodeError(`gameEnd: unknown field "${key}" (the engine does not carry it).`);
    }
  }
  const { rodzaj, gaps } = raw;
  if (typeof rodzaj !== 'string' || !(GAME_END_KINDS as readonly string[]).includes(rodzaj)) {
    throw new GameEndDecodeError(`gameEnd: unknown kind ${String(rodzaj)}.`);
  }
  const kind = rodzaj as GameEndKindBridge;
  if (!Array.isArray(gaps) || !gaps.every(g => typeof g === 'string')) {
    throw new GameEndDecodeError('gameEnd: gaps must be a list of strings.');
  }

  const tura = raw.tura;
  if (tura !== undefined && (typeof tura !== 'number' || !Number.isSafeInteger(tura) || tura < 0)) {
    throw new GameEndDecodeError(`gameEnd: tura must be a non-negative integer, got ${String(tura)}.`);
  }
  const udzial = raw.udzialMocy;
  if (udzial !== undefined && (typeof udzial !== 'number' || !Number.isFinite(udzial) || udzial < 0 || udzial > 1)) {
    throw new GameEndDecodeError(`gameEnd: udzialMocy must be a number in 0..1, got ${String(udzial)}.`);
  }
  if (udzial !== undefined && kind !== 'dominacja') {
    throw new GameEndDecodeError('gameEnd: udzialMocy appears only for dominacja.');
  }
  for (const key of ['epoka', 'cywilizacja'] as const) {
    const value = raw[key];
    if (value !== undefined && (typeof value !== 'string' || value.trim().length === 0)) {
      throw new GameEndDecodeError(`gameEnd: ${key} must be a non-empty string.`);
    }
  }

  // Gaps: exactly the absent fields, in table order; udzialMocy is legitimately absent outside dominacja.
  const expected = KNOWN_GAME_END_GAPS.filter(name => {
    if (name === GAP_GAME_END_TURA) return tura === undefined;
    if (name === GAP_GAME_END_UDZIAL_MOCY) return kind === 'dominacja' && udzial === undefined;
    if (name === GAP_GAME_END_EPOKA) return raw.epoka === undefined;
    return raw.cywilizacja === undefined;
  });
  if (gaps.length !== expected.length || gaps.some((g, i) => g !== expected[i])) {
    throw new GameEndDecodeError(`gameEnd: gaps ${JSON.stringify(gaps)} do not match the absent fields ${JSON.stringify(expected)}.`);
  }

  const dto: GameEndBridgeDto = { rodzaj: kind, gaps: [...gaps] as string[] };
  if (tura !== undefined) dto.tura = tura as number;
  if (udzial !== undefined) dto.udzialMocy = udzial as number;
  if (raw.epoka !== undefined) dto.epoka = raw.epoka as string;
  if (raw.cywilizacja !== undefined) dto.cywilizacja = raw.cywilizacja as string;
  return dto;
}

/** `true` when the end of game has a gap in this field (e.g. `hasGameEndGap(dto, GAP_GAME_END_EPOKA)`). */
export function hasGameEndGap(dto: GameEndBridgeDto, gap: string): boolean {
  return dto.gaps.includes(gap);
}

/**
 * controller/powerRanking.ts - decoder for the `GetPowerRanking` answer (R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231).
 *
 * Rust computes the data (`bridge.rs` `GetPowerRanking` -> `BridgeResponse.powerRanking`, `view-model/src/power_ranking.rs`).
 * Web source: `buildPowerOverlayData` (`gra/src/main.ts`, around line 19154) and `buildPowerRankingByOwner` (around
 * line 19245). This module only checks the shape and returns a typed DTO. Label texts are formatted by the UI (D2, out of
 * scope here). A field the engine does not know is left out of the JSON; the gaps must be exactly the known list.
 */

import type { PowerRankingBridgeDto, PowerRankingRowBridgeDto, PowerComponentBridgeDto } from './bridgeTypes.ts';

/** Gaps of the power overlay in report-table order (`KNOWN_POWER_RANKING_GAPS`, `view-model/src/power_ranking.rs`). */
export const KNOWN_POWER_RANKING_GAPS = [
  'mocEfektywna',
  'trybMgly',
  'wiarygodnosc',
  'etykietaRankingu',
  'respektPrzyklad',
  'diagnostykaAi',
] as const;

export class PowerRankingDecodeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PowerRankingDecodeError';
  }
}

const TOP_KEYS = ['viewerOwnerId', 'power', 'components', 'ranking', 'absoluteRank', 'gaps'];
const COMPONENT_KEYS = ['key', 'rawCount', 'weight', 'points', 'military'];
const ROW_KEYS = ['ownerId', 'name', 'power', 'powerMilitary', 'powerEconomic', 'rank', 'isPlayer'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonNegativeSafeInteger(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new PowerRankingDecodeError(`powerRanking: field "${field}" must be a non-negative safe integer.`);
  }
  return value;
}

function finiteNonNegative(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new PowerRankingDecodeError(`powerRanking: field "${field}" must be a finite non-negative number.`);
  }
  return value;
}

function rejectUnknownKeys(raw: Record<string, unknown>, allowed: readonly string[], where: string): void {
  for (const key of Object.keys(raw)) {
    if (!allowed.includes(key)) throw new PowerRankingDecodeError(`${where}: unknown field "${key}".`);
  }
}

function decodeComponent(raw: unknown, index: number): PowerComponentBridgeDto {
  if (!isRecord(raw)) throw new PowerRankingDecodeError(`powerRanking.components[${index}] is not an object.`);
  rejectUnknownKeys(raw, COMPONENT_KEYS, `powerRanking.components[${index}]`);
  if (typeof raw['key'] !== 'string' || raw['key'] === '') {
    throw new PowerRankingDecodeError(`powerRanking.components[${index}]: empty key.`);
  }
  const component: PowerComponentBridgeDto = {
    key: raw['key'],
    rawCount: finiteNonNegative(raw['rawCount'], `components[${index}].rawCount`),
    weight: finiteNonNegative(raw['weight'], `components[${index}].weight`),
    points: finiteNonNegative(raw['points'], `components[${index}].points`),
  };
  if (raw['military'] !== undefined) {
    if (raw['military'] !== true) throw new PowerRankingDecodeError(`powerRanking.components[${index}]: military may only be true.`);
    component.military = true;
  }
  return component;
}

function decodeRow(raw: unknown, index: number): PowerRankingRowBridgeDto {
  if (!isRecord(raw)) throw new PowerRankingDecodeError(`powerRanking.ranking[${index}] is not an object.`);
  rejectUnknownKeys(raw, ROW_KEYS, `powerRanking.ranking[${index}]`);
  const row: PowerRankingRowBridgeDto = {
    ownerId: nonNegativeSafeInteger(raw['ownerId'], `ranking[${index}].ownerId`),
    power: nonNegativeSafeInteger(raw['power'], `ranking[${index}].power`),
    powerMilitary: nonNegativeSafeInteger(raw['powerMilitary'], `ranking[${index}].powerMilitary`),
    powerEconomic: nonNegativeSafeInteger(raw['powerEconomic'], `ranking[${index}].powerEconomic`),
    rank: nonNegativeSafeInteger(raw['rank'], `ranking[${index}].rank`),
  };
  if (raw['name'] !== undefined) {
    if (typeof raw['name'] !== 'string' || raw['name'] === '') {
      throw new PowerRankingDecodeError(`powerRanking.ranking[${index}]: empty name.`);
    }
    row.name = raw['name'];
  }
  if (raw['isPlayer'] !== undefined) {
    if (raw['isPlayer'] !== true) throw new PowerRankingDecodeError(`powerRanking.ranking[${index}]: isPlayer may only be true.`);
    row.isPlayer = true;
  }
  return row;
}

/**
 * Checks and returns the `GetPowerRanking` answer (`response.powerRanking`). Throws `PowerRankingDecodeError` on any
 * deviation from the shape in `view-model/src/power_ranking.rs`: missing field, unknown field, bad number, ranking out of
 * order, absolute rank outside 1..total, or gaps other than the known list.
 */
export function decodePowerRankingResponse(response: unknown): PowerRankingBridgeDto {
  if (!isRecord(response) || !('powerRanking' in response)) {
    throw new PowerRankingDecodeError('powerRanking: the response has no "powerRanking" field.');
  }
  const raw = response['powerRanking'];
  if (!isRecord(raw)) throw new PowerRankingDecodeError('powerRanking: the "powerRanking" field is not an object.');
  rejectUnknownKeys(raw, TOP_KEYS, 'powerRanking');

  const viewerOwnerId = nonNegativeSafeInteger(raw['viewerOwnerId'], 'viewerOwnerId');
  const power = nonNegativeSafeInteger(raw['power'], 'power');
  if (!Array.isArray(raw['components'])) throw new PowerRankingDecodeError('powerRanking: components must be an array.');
  const components = raw['components'].map((c, i) => decodeComponent(c, i));
  if (!Array.isArray(raw['ranking'])) throw new PowerRankingDecodeError('powerRanking: ranking must be an array.');
  const ranking = raw['ranking'].map((r, i) => decodeRow(r, i));

  const seen = new Set<number>();
  ranking.forEach((row, index) => {
    if (seen.has(row.ownerId)) throw new PowerRankingDecodeError(`powerRanking: owner ${row.ownerId} appears twice.`);
    seen.add(row.ownerId);
    if (row.rank !== index + 1) throw new PowerRankingDecodeError(`powerRanking: ranking[${index}] does not have rank ${index + 1}.`);
    if (index > 0 && ranking[index - 1]!.power < row.power) {
      throw new PowerRankingDecodeError('powerRanking: ranking is not sorted by power in descending order.');
    }
  });

  const result: PowerRankingBridgeDto = { viewerOwnerId, power, components, ranking, gaps: [...KNOWN_POWER_RANKING_GAPS] };
  if (raw['absoluteRank'] !== undefined) {
    if (!isRecord(raw['absoluteRank'])) throw new PowerRankingDecodeError('powerRanking: absoluteRank is not an object.');
    rejectUnknownKeys(raw['absoluteRank'], ['rank', 'total'], 'powerRanking.absoluteRank');
    const rank = nonNegativeSafeInteger(raw['absoluteRank']['rank'], 'absoluteRank.rank');
    const total = nonNegativeSafeInteger(raw['absoluteRank']['total'], 'absoluteRank.total');
    if (rank < 1 || rank > Math.max(1, total)) {
      throw new PowerRankingDecodeError('powerRanking: absoluteRank is outside 1..total.');
    }
    result.absoluteRank = { rank, total };
  }

  const gaps = raw['gaps'];
  if (!Array.isArray(gaps) || gaps.length !== KNOWN_POWER_RANKING_GAPS.length
    || gaps.some((g, i) => g !== KNOWN_POWER_RANKING_GAPS[i])) {
    throw new PowerRankingDecodeError('powerRanking: gaps must be exactly the known gap list, in this order.');
  }
  return result;
}

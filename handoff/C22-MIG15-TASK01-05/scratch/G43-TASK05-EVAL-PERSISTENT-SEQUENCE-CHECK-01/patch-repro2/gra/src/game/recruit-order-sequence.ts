export type RecruitOrderSuffix = (gameSeed: number, turn: number, salt: string, seq: number) => string;

export type RecruitOrderBatch =
  | { ok: true; nextSequence: number; receiptIds: string[] }
  | { ok: false; reason: 'INVALID_ORDER_SEQUENCE' | 'INVALID_ORDER_QUANTITY' };

/** Prepare deterministic receipt IDs without mutating persisted order state. */
export function prepareRecruitOrderBatch(
  lastSequence: number | undefined,
  quantity: number,
  gameSeed: number,
  turn: number,
  cityId: string,
  itemId: string,
  commanderId: string,
  makeSuffix: RecruitOrderSuffix,
): RecruitOrderBatch {
  if (!Number.isSafeInteger(quantity) || quantity < 1) return { ok: false, reason: 'INVALID_ORDER_QUANTITY' };
  const prior = lastSequence === undefined ? 0 : lastSequence;
  if (!Number.isSafeInteger(prior) || prior < 0 || !Number.isSafeInteger(prior + quantity)) {
    return { ok: false, reason: 'INVALID_ORDER_SEQUENCE' };
  }
  const receiptIds: string[] = [];
  for (let offset = 1; offset <= quantity; offset++) {
    const sequence = prior + offset;
    const salt = `recruit-order:${cityId}:${itemId}:${commanderId}`;
    receiptIds.push(`rr2_${encodeURIComponent(cityId)}_${sequence}_${makeSuffix(gameSeed, turn, salt, sequence)}`);
  }
  return { ok: true, nextSequence: prior + quantity, receiptIds };
}

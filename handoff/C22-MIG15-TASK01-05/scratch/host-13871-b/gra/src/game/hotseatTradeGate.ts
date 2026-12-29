export type HotseatTradeGate = 'ok' | 'stale-sender' | 'bad-seat-pair' | 'not-contacted' | 'wrong-recipient' | 'invalid-payload' | 'city-not-owned' | 'city-action-forbidden' | 'insufficient-gold';

export interface HotseatBasketLike {
  resourceTradeMode?: string;
  turns?: number;
  giveItems?: readonly { typ?: string; id?: string; ilosc?: number }[];
  receiveItems?: readonly { typ?: string; id?: string; ilosc?: number }[];
}

/** Gate a public hotseat audience launch using explicit active, sender and recipient IDs. */
export function hotseatTradeOpenGate(
  activeOwnerId: number,
  capturedSenderOwnerId: number,
  recipientOwnerId: number,
  humanOwnerIds: readonly number[],
  contactedOwnerIds: readonly number[],
): HotseatTradeGate {
  if (activeOwnerId !== capturedSenderOwnerId) return 'stale-sender';
  if (capturedSenderOwnerId === recipientOwnerId
    || !humanOwnerIds.includes(capturedSenderOwnerId)
    || !humanOwnerIds.includes(recipientOwnerId)) return 'bad-seat-pair';
  if (!contactedOwnerIds.includes(recipientOwnerId)) return 'not-contacted';
  return 'ok';
}

/** Revalidate a submitted hotseat basket at acceptance against current seat, city owners and treasury. */
export function hotseatTradeAcceptGate(args: {
  activeOwnerId: number;
  proposerOwnerId: number;
  responderOwnerId: number;
  authorOwnerId: number;
  awaitingOwnerId: number;
  humanOwnerIds: readonly number[];
  actionId: string;
  payload: HotseatBasketLike;
  ownerOfCity: (cityId: string) => number | undefined;
  treasuryOf: (ownerId: number) => number;
}): HotseatTradeGate {
  const {activeOwnerId, proposerOwnerId, responderOwnerId, authorOwnerId, awaitingOwnerId, humanOwnerIds, actionId, payload} = args;
  if (activeOwnerId !== awaitingOwnerId) return 'wrong-recipient';
  if (proposerOwnerId === responderOwnerId
    || !humanOwnerIds.includes(proposerOwnerId)
    || !humanOwnerIds.includes(responderOwnerId)
    || (authorOwnerId !== proposerOwnerId && authorOwnerId !== responderOwnerId)) return 'bad-seat-pair';
  const giveOwnerId = authorOwnerId;
  if (!payload || (!Array.isArray(payload.giveItems) && !Array.isArray(payload.receiveItems))) return 'invalid-payload';
  const cities = [...(payload.giveItems ?? []), ...(payload.receiveItems ?? [])].filter(it => it.typ === 'miasto');
  if (cities.length && actionId !== 'pokoj' && actionId !== 'wasal') return 'city-action-forbidden';
  if ((payload.receiveItems ?? []).some(it => it.typ === 'miasto')) return 'city-action-forbidden';
  for (const item of payload.giveItems ?? []) {
    if (item.typ === 'miasto' && (!item.id || args.ownerOfCity(item.id) !== giveOwnerId)) return 'city-not-owned';
  }
  const gold = (payload.giveItems ?? []).filter(it => it.typ === 'zloto')
    .reduce((sum, item) => sum + Math.max(0, Number(item.ilosc) || 0), 0);
  const multiplier = payload.resourceTradeMode === 'per_turn' ? Math.max(1, Number(payload.turns) || 1) : 1;
  if (gold * multiplier > Math.max(0, Number(args.treasuryOf(giveOwnerId)) || 0)) return 'insufficient-gold';
  return 'ok';
}

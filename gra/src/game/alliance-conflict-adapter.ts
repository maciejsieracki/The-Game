import {
  allianceConflictSnapshotToken,
  iterateForcedWarChoices,
  iterateOfferChoices,
  validateAllianceConflictChoice,
  type AllianceConflictChoice,
  type ChoiceValidation,
  type ConflictAlliancePartner,
  type ConflictOffer,
  type ConflictWar,
} from './alliance-conflict-core';

export interface RelationStatusView {
  status: string;
}

/** Structural view of F1015 ActiveDeal fields used by this adapter. */
export interface ActiveAllianceDealView {
  rodzaj: string;
  strony: [number, number];
}

/** A direction recorded at the current war's declaration point, never inferred from pair order. */
export interface CurrentWarDirection {
  attackerId: number;
  victimId: number;
  /** Unique episode id. Replace it when peace ends one war and a later war starts. */
  episodeId: string;
}

export interface AllianceConflictOffer extends ConflictOffer {
  /** Stable proposal id/revision, not inferred from owner/kind. */
  offerId: string;
}

export interface AllianceConflictSnapshot {
  ownerId: number;
  activePartners: readonly ConflictAlliancePartner[];
  wars: readonly ConflictWar[];
  offer?: AllianceConflictOffer;
  /** Changes when the active war episode changes, even if its direction repeats. */
  warRevision: string | number;
}

export class MissingCurrentWarDirectionError extends Error {
  constructor(pair: string) {
    super(`active war ${pair} has no authoritative current direction`);
    this.name = 'MissingCurrentWarDirectionError';
  }
}

function assertOwnerId(ownerId: number, label: string): void {
  if (!Number.isSafeInteger(ownerId) || ownerId < 0) {
    throw new TypeError(`${label} must be a non-negative safe integer`);
  }
}

function pairKey(a: number, b: number): string {
  return a < b ? `${a}_${b}` : `${b}_${a}`;
}

function allianceKindFor(
  state: readonly ActiveAllianceDealView[], a: number, b: number,
): ConflictAlliancePartner['kind'] | null {
  const [low, high] = a < b ? [a, b] : [b, a];
  const kinds = state.filter(deal => deal.strony[0] === low && deal.strony[1] === high)
    .map(deal => deal.rodzaj);
  if (kinds.includes('sojusz_wojskowy') || kinds.includes('sojusz_pelny')) return 'sojusz_pelny';
  if (kinds.includes('sojusz_defensywny')) return 'sojusz_defensywny';
  return null;
}

/**
 * Projects the real F1015 activeDeals/relations shapes into the pure core's snapshot.
 * `currentWarDirections` is a caller-maintained active-war ledger: set at declaration,
 * cleared at peace, and replaced at every later declaration. `relations` alone is
 * undirected and cannot safely supply an aggressor.
 */
export function readAllianceConflictSnapshot(
  ownerId: number,
  activeDeals: readonly ActiveAllianceDealView[],
  relations: ReadonlyMap<string, RelationStatusView>,
  currentWarDirections: readonly CurrentWarDirection[],
  offer?: AllianceConflictOffer,
): AllianceConflictSnapshot {
  assertOwnerId(ownerId, 'ownerId');
  if (offer) {
    assertOwnerId(offer.ownerId, 'offer.ownerId');
    if (!offer.offerId.trim()) throw new TypeError('offerId must be non-empty');
  }
  if (offer && offer.ownerId === ownerId) throw new TypeError('cannot offer an alliance to the same owner');
  if (offer && relations.get(pairKey(ownerId, offer.ownerId))?.status === 'wojna') {
    throw new TypeError('cannot construct an alliance offer choice while the parties are at war');
  }

  const partnerIds = new Set<number>();
  for (const deal of activeDeals) {
    if (deal.strony[0] === ownerId) partnerIds.add(deal.strony[1]);
    else if (deal.strony[1] === ownerId) partnerIds.add(deal.strony[0]);
  }
  const activePartners: ConflictAlliancePartner[] = [];
  for (const partnerId of partnerIds) {
    const kind = allianceKindFor(activeDeals, ownerId, partnerId);
    if (kind) activePartners.push({ ownerId: partnerId, kind });
  }
  activePartners.sort((a, b) => a.ownerId - b.ownerId);
  for (const partner of activePartners) {
    if (relations.get(pairKey(ownerId, partner.ownerId))?.status === 'wojna') {
      throw new TypeError(`active alliance ${pairKey(ownerId, partner.ownerId)} conflicts with a direct war`);
    }
  }

  const candidateIds = new Set(activePartners.map(partner => partner.ownerId));
  candidateIds.add(ownerId);
  if (offer) candidateIds.add(offer.ownerId);
  const candidateList = [...candidateIds].sort((a, b) => a - b);

  const directionByPair = new Map<string, CurrentWarDirection>();
  for (const direction of currentWarDirections) {
    assertOwnerId(direction.attackerId, 'attackerId');
    assertOwnerId(direction.victimId, 'victimId');
    if (direction.attackerId === direction.victimId || !direction.episodeId.trim()) {
      throw new TypeError('current war direction must have distinct owners and a non-empty episodeId');
    }
    const key = pairKey(direction.attackerId, direction.victimId);
    if (directionByPair.has(key)) throw new TypeError(`duplicate current war direction: ${key}`);
    directionByPair.set(key, direction);
  }

  const wars: ConflictWar[] = [];
  const revisions: string[] = [];
  for (let i = 0; i < candidateList.length; i++) {
    for (let j = i + 1; j < candidateList.length; j++) {
      const a = candidateList[i]!;
      const b = candidateList[j]!;
      const key = pairKey(a, b);
      const atWar = relations.get(key)?.status === 'wojna';
      const direction = directionByPair.get(key);
      if (atWar && !direction) throw new MissingCurrentWarDirectionError(key);
      if (!atWar && direction) throw new TypeError(`war direction ${key} is stale against current relation status`);
      if (!atWar || !direction) continue;
      wars.push({ attackerId: direction.attackerId, victimId: direction.victimId });
      revisions.push(`${key}@${direction.episodeId}`);
    }
  }

  wars.sort((a, b) => a.attackerId - b.attackerId || a.victimId - b.victimId);
  revisions.sort();
  const normalizedOffer = offer ? { ownerId: offer.ownerId, kind: offer.kind, offerId: offer.offerId } : undefined;
  // This also validates offer kind and rejects offers to an already allied owner.
  allianceConflictSnapshotToken(activePartners, wars, normalizedOffer);
  return {
    ownerId,
    activePartners,
    wars,
    ...(normalizedOffer ? { offer: normalizedOffer } : {}),
    warRevision: revisions.join('|') || 'no-active-war',
  };
}

export function iterateSnapshotChoices(snapshot: AllianceConflictSnapshot): Generator<AllianceConflictChoice> {
  return snapshot.offer
    ? iterateOfferChoices(snapshot.activePartners, snapshot.wars, snapshot.offer)
    : iterateForcedWarChoices(snapshot.activePartners, snapshot.wars);
}

/** Revalidates a selected choice and catches a replaced war episode with same direction. */
export function validateSnapshotChoice(
  choice: AllianceConflictChoice,
  reviewed: AllianceConflictSnapshot,
  current: AllianceConflictSnapshot,
  activeHumanOwnerId: number,
): ChoiceValidation {
  if (reviewed.ownerId !== activeHumanOwnerId || current.ownerId !== activeHumanOwnerId
      || reviewed.warRevision !== current.warRevision
      || JSON.stringify(reviewed.offer ?? null) !== JSON.stringify(current.offer ?? null)) {
    return { valid: false, reason: 'stale' };
  }
  return validateAllianceConflictChoice(choice, current.activePartners, current.wars, current.offer);
}

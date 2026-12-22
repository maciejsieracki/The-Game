/**
 * Pure policy for choosing compatible, active alliances during an ally conflict.
 * This module describes options only: it does not change treaties, declare wars,
 * apply penalties, enforce war limits, or make AI choices.
 */
export type ConflictAllianceKind = 'sojusz_defensywny' | 'sojusz_pelny';

export interface ConflictAlliancePartner {
  ownerId: number;
  /** Already normalized effective formal kind for this owner pair. */
  kind: ConflictAllianceKind;
}

export interface ConflictWar {
  /** The owner that initiated the current war. */
  attackerId: number;
  /** The owner that was attacked. */
  victimId: number;
}

export interface ConflictOffer extends ConflictAlliancePartner {}
export type ConflictChoiceMode = 'forced-war' | 'decline-offer' | 'accept-offer';
export type BreakConsequence = 'none' | 'standard';

export interface WarSupportObligation {
  alliedOwnerId: number;
  enemyOwnerId: number;
  role: 'attacker' | 'defender';
  allianceKind: ConflictAllianceKind;
  /** Defending requires support for either alliance kind; attacking only for full. */
  required: boolean;
}

export interface AllianceConflictChoice {
  mode: ConflictChoiceMode;
  snapshotToken: string;
  retainedOwnerIds: number[];
  droppedOwnerIds: number[];
  obligations: WarSupportObligation[];
  forced: boolean;
  warningRequired: boolean;
  breakConsequence: BreakConsequence;
}

export type ChoiceValidation =
  | { valid: true }
  | { valid: false; reason: 'stale' | 'invalid-choice' };

function assertOwnerId(ownerId: number, label: string): void {
  if (!Number.isSafeInteger(ownerId) || ownerId < 0) {
    throw new TypeError(`${label} must be a non-negative safe integer`);
  }
}

function normalizePartners(partners: readonly ConflictAlliancePartner[]): ConflictAlliancePartner[] {
  const seen = new Set<number>();
  const out = partners.map((partner) => {
    assertOwnerId(partner.ownerId, 'ownerId');
    if (partner.kind !== 'sojusz_pelny' && partner.kind !== 'sojusz_defensywny') {
      throw new TypeError(`unsupported alliance kind: ${String(partner.kind)}`);
    }
    if (seen.has(partner.ownerId)) throw new TypeError(`duplicate alliance owner: ${partner.ownerId}`);
    seen.add(partner.ownerId);
    return { ownerId: partner.ownerId, kind: partner.kind };
  });
  return out.sort((a, b) => a.ownerId - b.ownerId);
}

function normalizeWars(wars: readonly ConflictWar[]): ConflictWar[] {
  const seen = new Set<string>();
  const out = wars.map((war) => {
    assertOwnerId(war.attackerId, 'attackerId');
    assertOwnerId(war.victimId, 'victimId');
    if (war.attackerId === war.victimId) throw new TypeError('an owner cannot be at war with itself');
    const key = pairKey(war.attackerId, war.victimId);
    if (seen.has(key)) throw new TypeError(`duplicate current war pair: ${key}`);
    seen.add(key);
    return { attackerId: war.attackerId, victimId: war.victimId };
  });
  return out.sort((a, b) => a.attackerId - b.attackerId || a.victimId - b.victimId);
}

function pairKey(a: number, b: number): string {
  return a < b ? `${a}:${b}` : `${b}:${a}`;
}

function normalizedOffer(offer?: ConflictOffer): ConflictOffer | undefined {
  if (!offer) return undefined;
  return normalizePartners([offer])[0];
}

/**
 * Stable token for a choice. Callers must recompute it before confirmation;
 * alliance or war changes make an old selection stale.
 */
export function allianceConflictSnapshotToken(
  partners: readonly ConflictAlliancePartner[],
  wars: readonly ConflictWar[],
  offer?: ConflictOffer,
): string {
  const normalizedPartners = normalizePartners(partners);
  const normalizedWarsList = normalizeWars(wars);
  const normalizedOfferValue = normalizedOffer(offer);
  if (normalizedOfferValue && normalizedPartners.some(p => p.ownerId === normalizedOfferValue.ownerId)) {
    throw new TypeError(`offer owner already has an active alliance: ${normalizedOfferValue.ownerId}`);
  }
  return JSON.stringify({ partners: normalizedPartners, wars: normalizedWarsList, offer: normalizedOfferValue ?? null });
}

function conflictAdjacency(
  partners: readonly ConflictAlliancePartner[],
  wars: readonly ConflictWar[],
): Map<number, Set<number>> {
  const owners = new Set(partners.map(p => p.ownerId));
  const adj = new Map<number, Set<number>>(partners.map(p => [p.ownerId, new Set<number>()]));
  for (const war of wars) {
    if (!owners.has(war.attackerId) || !owners.has(war.victimId)) continue;
    adj.get(war.attackerId)!.add(war.victimId);
    adj.get(war.victimId)!.add(war.attackerId);
  }
  return adj;
}

function conflictComponents(
  partners: readonly ConflictAlliancePartner[],
  adj: Map<number, Set<number>>,
): number[][] {
  const unseen = new Set(partners.map(p => p.ownerId));
  const components: number[][] = [];
  while (unseen.size > 0) {
    let start = Number.POSITIVE_INFINITY;
    for (const ownerId of unseen) if (ownerId < start) start = ownerId;
    const stack = [start];
    const component: number[] = [];
    unseen.delete(start);
    while (stack.length > 0) {
      const ownerId = stack.pop()!;
      component.push(ownerId);
      for (const next of adj.get(ownerId) ?? []) {
        if (!unseen.has(next)) continue;
        unseen.delete(next);
        stack.push(next);
      }
    }
    components.push(component.sort((a, b) => a - b));
  }
  return components;
}

function intersection<T>(a: ReadonlySet<T>, b: ReadonlySet<T>): Set<T> {
  const out = new Set<T>();
  for (const value of a) if (b.has(value)) out.add(value);
  return out;
}

/** Bron–Kerbosch on the complement graph yields maximal independent sets. */
function* maximalIndependentSetsForComponent(
  vertices: readonly number[],
  conflictAdj: Map<number, Set<number>>,
): Generator<number[]> {
  const all = new Set(vertices);
  const compatibleAdj = new Map<number, Set<number>>();
  for (const ownerId of vertices) {
    compatibleAdj.set(ownerId, new Set(vertices.filter(other => other !== ownerId && !conflictAdj.get(ownerId)!.has(other))));
  }

  function* bronKerbosch(r: number[], p: Set<number>, x: Set<number>): Generator<number[]> {
    if (p.size === 0 && x.size === 0) {
      yield [...r].sort((a, b) => a - b);
      return;
    }
    const union = [...p, ...x].sort((a, b) => a - b);
    let pivot: number | undefined;
    let best = -1;
    for (const candidate of union) {
      let count = 0;
      for (const ownerId of p) if (compatibleAdj.get(candidate)!.has(ownerId)) count++;
      if (count > best) { best = count; pivot = candidate; }
    }
    const pivotNeighbors = pivot === undefined ? new Set<number>() : compatibleAdj.get(pivot)!;
    const branch = [...p].filter(ownerId => !pivotNeighbors.has(ownerId)).sort((a, b) => a - b);
    for (const ownerId of branch) {
      const neighbors = compatibleAdj.get(ownerId)!;
      yield* bronKerbosch(
        [...r, ownerId],
        intersection(p, neighbors),
        intersection(x, neighbors),
      );
      p.delete(ownerId);
      x.add(ownerId);
    }
  }

  yield* bronKerbosch([], all, new Set<number>());
}

function* maximalCompatibleOwnerSets(
  partners: readonly ConflictAlliancePartner[],
  wars: readonly ConflictWar[],
  requiredOwnerId?: number,
): Generator<number[]> {
  const adj = conflictAdjacency(partners, wars);
  const components = conflictComponents(partners, adj);
  function* combine(index: number, prefix: number[]): Generator<number[]> {
    if (index >= components.length) {
      if (requiredOwnerId === undefined || prefix.includes(requiredOwnerId)) {
        yield prefix.sort((a, b) => a - b);
      }
      return;
    }
    for (const local of maximalIndependentSetsForComponent(components[index]!, adj)) {
      yield* combine(index + 1, [...prefix, ...local]);
    }
  }
  yield* combine(0, []);
}

function supportObligations(
  partners: readonly ConflictAlliancePartner[],
  retainedOwnerIds: readonly number[],
  wars: readonly ConflictWar[],
): WarSupportObligation[] {
  const retained = new Set(retainedOwnerIds);
  const byOwner = new Map(partners.map(partner => [partner.ownerId, partner]));
  const obligations: WarSupportObligation[] = [];
  for (const war of wars) {
    const attacker = byOwner.get(war.attackerId);
    if (attacker && retained.has(attacker.ownerId)) {
      obligations.push({
        alliedOwnerId: attacker.ownerId,
        enemyOwnerId: war.victimId,
        role: 'attacker',
        allianceKind: attacker.kind,
        required: attacker.kind === 'sojusz_pelny',
      });
    }
    const defender = byOwner.get(war.victimId);
    if (defender && retained.has(defender.ownerId)) {
      obligations.push({
        alliedOwnerId: defender.ownerId,
        enemyOwnerId: war.attackerId,
        role: 'defender',
        allianceKind: defender.kind,
        required: true,
      });
    }
  }
  return obligations.sort((a, b) => a.alliedOwnerId - b.alliedOwnerId || a.enemyOwnerId - b.enemyOwnerId);
}

function createChoice(
  mode: ConflictChoiceMode,
  token: string,
  activePartners: readonly ConflictAlliancePartner[],
  resolutionPartners: readonly ConflictAlliancePartner[],
  wars: readonly ConflictWar[],
  retainedOwnerIds: readonly number[],
): AllianceConflictChoice {
  const retained = [...retainedOwnerIds].sort((a, b) => a - b);
  const retainedSet = new Set(retained);
  const dropped = activePartners.map(p => p.ownerId).filter(ownerId => !retainedSet.has(ownerId)).sort((a, b) => a - b);
  const forced = mode === 'forced-war';
  const hasVoluntaryBreak = mode === 'accept-offer' && dropped.length > 0;
  return {
    mode,
    snapshotToken: token,
    retainedOwnerIds: retained,
    droppedOwnerIds: dropped,
    obligations: supportObligations(resolutionPartners, retained, wars),
    forced,
    warningRequired: hasVoluntaryBreak,
    breakConsequence: forced ? 'none' : hasVoluntaryBreak ? 'standard' : 'none',
  };
}

/** Lazily yields every maximal, pairwise compatible set for a mandatory war choice. */
export function* iterateForcedWarChoices(
  activePartners: readonly ConflictAlliancePartner[],
  wars: readonly ConflictWar[],
): Generator<AllianceConflictChoice> {
  const partners = normalizePartners(activePartners);
  const normalizedWarsList = normalizeWars(wars);
  const token = allianceConflictSnapshotToken(partners, normalizedWarsList);
  for (const retained of maximalCompatibleOwnerSets(partners, normalizedWarsList)) {
    yield createChoice('forced-war', token, partners, partners, normalizedWarsList, retained);
  }
}

/**
 * Lazily yields maximal choices for a new offer: first decline options preserving
 * current active alliances, then accepted options that necessarily retain the offered owner.
 * An explicit offer is the only way a former partner can appear again (P11).
 */
export function* iterateOfferChoices(
  activePartners: readonly ConflictAlliancePartner[],
  wars: readonly ConflictWar[],
  offer: ConflictOffer,
): Generator<AllianceConflictChoice> {
  const partners = normalizePartners(activePartners);
  const normalizedWarsList = normalizeWars(wars);
  const offered = normalizedOffer(offer)!;
  if (partners.some(p => p.ownerId === offered.ownerId)) {
    throw new TypeError(`offer owner already has an active alliance: ${offered.ownerId}`);
  }
  const token = allianceConflictSnapshotToken(partners, normalizedWarsList, offered);
  for (const retained of maximalCompatibleOwnerSets(partners, normalizedWarsList)) {
    yield createChoice('decline-offer', token, partners, partners, normalizedWarsList, retained);
  }
  const acceptedPartners = normalizePartners([...partners, offered]);
  for (const retained of maximalCompatibleOwnerSets(acceptedPartners, normalizedWarsList, offered.ownerId)) {
    yield createChoice('accept-offer', token, partners, acceptedPartners, normalizedWarsList, retained);
  }
}

/**
 * Rechecks a saved choice against current alliances, wars, and optional offer.
 * No selection can be applied if any relevant state changed or if it is no longer maximal.
 */
export function validateAllianceConflictChoice(
  choice: AllianceConflictChoice,
  activePartners: readonly ConflictAlliancePartner[],
  wars: readonly ConflictWar[],
  offer?: ConflictOffer,
): ChoiceValidation {
  if (!choice || !['forced-war', 'decline-offer', 'accept-offer'].includes(choice.mode)) {
    return { valid: false, reason: 'invalid-choice' };
  }
  const partners = normalizePartners(activePartners);
  const normalizedWarsList = normalizeWars(wars);
  const normalizedOfferValue = normalizedOffer(offer);
  if ((choice.mode === 'forced-war' && normalizedOfferValue !== undefined)
      || (choice.mode !== 'forced-war' && normalizedOfferValue === undefined)) {
    return { valid: false, reason: 'invalid-choice' };
  }
  if (choice.snapshotToken !== allianceConflictSnapshotToken(partners, normalizedWarsList, normalizedOfferValue)) {
    return { valid: false, reason: 'stale' };
  }
  const resolutionPartners = choice.mode === 'accept-offer'
    ? normalizePartners([...partners, normalizedOfferValue!])
    : partners;
  const allowed = new Set(resolutionPartners.map(p => p.ownerId));
  const retained = choice.retainedOwnerIds;
  if (new Set(retained).size !== retained.length || retained.some(ownerId => !allowed.has(ownerId))) {
    return { valid: false, reason: 'invalid-choice' };
  }
  if (choice.mode === 'accept-offer' && !retained.includes(normalizedOfferValue!.ownerId)) {
    return { valid: false, reason: 'invalid-choice' };
  }
  const retainedSet = new Set(retained);
  const adj = conflictAdjacency(resolutionPartners, normalizedWarsList);
  for (const ownerId of retained) {
    for (const other of adj.get(ownerId) ?? []) if (retainedSet.has(other)) return { valid: false, reason: 'invalid-choice' };
  }
  for (const ownerId of allowed) {
    if (retainedSet.has(ownerId)) continue;
    const conflictsWithRetained = [...(adj.get(ownerId) ?? [])].some(other => retainedSet.has(other));
    if (!conflictsWithRetained) return { valid: false, reason: 'invalid-choice' };
  }
  const canonicalRetained = [...retained].sort((a, b) => a - b);
  if (canonicalRetained.some((ownerId, index) => ownerId !== retained[index])) return { valid: false, reason: 'invalid-choice' };
  const expected = createChoice(choice.mode, choice.snapshotToken, partners, resolutionPartners, normalizedWarsList, canonicalRetained);
  if (JSON.stringify(choice.droppedOwnerIds) !== JSON.stringify(expected.droppedOwnerIds)
      || JSON.stringify(choice.obligations) !== JSON.stringify(expected.obligations)
      || choice.forced !== expected.forced
      || choice.warningRequired !== expected.warningRequired
      || choice.breakConsequence !== expected.breakConsequence) {
    return { valid: false, reason: 'invalid-choice' };
  }
  return { valid: true };
}

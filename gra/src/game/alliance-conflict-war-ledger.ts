export interface AllianceConflictWarDirection {
  attackerId: number;
  victimId: number;
  episodeId: string;
  state: 'active' | 'truce-suspended';
}

export interface AllianceConflictWarMeta {
  allianceConflictWarEpisodeSeq?: number;
  allianceConflictWarDirection?: AllianceConflictWarDirection;
}

export interface ActiveWarDirection {
  attackerId: number;
  victimId: number;
  episodeId: string;
}

function assertOwners(attackerId: number, victimId: number): void {
  if (!Number.isSafeInteger(attackerId) || attackerId < 0
      || !Number.isSafeInteger(victimId) || victimId < 0 || attackerId === victimId) {
    throw new TypeError('war direction requires distinct non-negative safe owner ids');
  }
}

/** Record an explicit declaration as a new episode; never infer direction from a pair key. */
export function recordNewWarEpisode<T extends object & AllianceConflictWarMeta>(
  meta: T,
  gameScope: string,
  turn: number,
  attackerId: number,
  victimId: number,
): T & AllianceConflictWarMeta {
  assertOwners(attackerId, victimId);
  if (!gameScope || !gameScope.trim() || !Number.isSafeInteger(turn) || turn < 0) {
    throw new TypeError('war episode requires a game scope and non-negative safe turn');
  }
  const sequence = (Number.isSafeInteger(meta.allianceConflictWarEpisodeSeq)
    ? meta.allianceConflictWarEpisodeSeq! : 0) + 1;
  const low = Math.min(attackerId, victimId);
  const high = Math.max(attackerId, victimId);
  const episodeId = `${gameScope}:${turn}:${low}_${high}:${sequence}`;
  return {
    ...meta,
    allianceConflictWarEpisodeSeq: sequence,
    allianceConflictWarDirection: { attackerId, victimId, episodeId, state: 'active' },
  };
}

/** Keep direction through a truce; the truce expiry resumes this exact war episode. */
export function suspendWarEpisode<T extends object & AllianceConflictWarMeta>(meta: T): T & AllianceConflictWarMeta {
  const current = meta.allianceConflictWarDirection;
  if (!current || current.state !== 'active') return { ...meta };
  return { ...meta, allianceConflictWarDirection: { ...current, state: 'truce-suspended' } };
}

export function resumeWarEpisode<T extends object & AllianceConflictWarMeta>(meta: T): T & AllianceConflictWarMeta {
  const current = meta.allianceConflictWarDirection;
  if (!current || current.state !== 'truce-suspended') return { ...meta };
  return { ...meta, allianceConflictWarDirection: { ...current, state: 'active' } };
}

/** Ordinary peace ends the episode while retaining its per-pair sequence for future wars. */
export function endWarEpisode<T extends object & AllianceConflictWarMeta>(meta: T): T & AllianceConflictWarMeta {
  return { ...meta, allianceConflictWarDirection: undefined };
}

export function currentWarDirectionsFromPairMeta(
  pairMeta: ReadonlyMap<string, AllianceConflictWarMeta>,
): ActiveWarDirection[] {
  const result: ActiveWarDirection[] = [];
  for (const meta of pairMeta.values()) {
    const direction = meta.allianceConflictWarDirection;
    if (!direction || direction.state !== 'active') continue;
    result.push({
      attackerId: direction.attackerId,
      victimId: direction.victimId,
      episodeId: direction.episodeId,
    });
  }
  return result.sort((a, b) => a.attackerId - b.attackerId || a.victimId - b.victimId);
}

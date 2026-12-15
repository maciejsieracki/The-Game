/** R46 Kreator „Sojusze”. Ustawienie zmienia kolejność decyzji AI, nie reguły legalności. */
export type AllianceDifficulty = 'latwy' | 'normalny' | 'trudny';

export const ALLIANCE_DIFFICULTY_DEFAULT: AllianceDifficulty = 'normalny';

export function normalizeAllianceDifficulty(raw: unknown): AllianceDifficulty {
  return raw === 'latwy' || raw === 'trudny' ? raw : ALLIANCE_DIFFICULTY_DEFAULT;
}

let activeAllianceDifficulty: AllianceDifficulty = ALLIANCE_DIFFICULTY_DEFAULT;

/** Wartość ustawiana przez kreator albo odtwarzana z meta zapisu. */
export function setAllianceDifficulty(raw: unknown): void {
  activeAllianceDifficulty = normalizeAllianceDifficulty(raw);
}

export function getAllianceDifficulty(): AllianceDifficulty {
  return activeAllianceDifficulty;
}

/** Trudny: jeśli dwie cywilizacje AI już mają gracza jako wspólnego wroga, pierwszeństwo ma ich sojusz. */
export function shouldPrioritizeAntiPlayerAlliance(
  mode: AllianceDifficulty,
  proposerEnemies: readonly number[],
  targetEnemies: readonly number[],
  humanOwnerIds: readonly number[],
): boolean {
  if (mode !== 'trudny') return false;
  return humanOwnerIds.some(ownerId => proposerEnemies.includes(ownerId) && targetEnemies.includes(ownerId));
}

/** Easy prioritizes a qualifying human offer but leaves all offers intact when none qualifies. */
export function prioritizeAllianceProposalCommands<T extends { type: string; targetId: string }>(
  mode: AllianceDifficulty,
  commands: readonly T[],
  isHumanTarget: (targetId: string) => boolean,
): T[] {
  if (mode !== 'latwy' || !commands.some(cmd => cmd.type === 'zaproponuj_sojusz' && isHumanTarget(cmd.targetId))) {
    return [...commands];
  }
  return commands.filter(cmd => cmd.type !== 'zaproponuj_sojusz' || isHumanTarget(cmd.targetId));
}

/** Easy preserves this turn's human proposal before the AI-to-AI alliance tick picks a target. */
export function shouldDeferAiAiAllianceForPlayer(mode: AllianceDifficulty, playerProposalPending: boolean): boolean {
  return mode === 'latwy' && playerProposalPending;
}

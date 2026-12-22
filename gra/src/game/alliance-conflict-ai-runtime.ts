import type { AllianceConflictChoice } from './alliance-conflict-core';
import type { ConflictAiChoiceScore } from './alliance-conflict-ai';

export interface AiAllianceConflictCascadeContext {
  /** One forced choice per AI owner and unordered war pair across the cascade. */
  visitedOwnerWarKeys: Set<string>;
}

export interface AiForcedWarCommitDeps {
  isAtWar(ownerId: number, targetId: number): boolean;
  dropPartners(ownerId: number, partnerIds: readonly number[]): void;
  fullAllianceForTarget(ownerId: number, targetId: number, choice: AllianceConflictChoice): boolean;
  applySecondaryObligations(ownerId: number, targetId: number, context: AiAllianceConflictCascadeContext): void;
  declareForcedWar(ownerId: number, targetId: number, fullAlliance: boolean): void;
}

/** Commits one AI choice through injected game operations, including secondary calls. */
export function commitAiForcedWarChoice(
  ownerId: number,
  selected: ConflictAiChoiceScore,
  context: AiAllianceConflictCascadeContext,
  deps: AiForcedWarCommitDeps,
): void {
  deps.dropPartners(ownerId, selected.choice.droppedOwnerIds);
  for (const targetId of selected.requiredTargets) {
    if (deps.isAtWar(ownerId, targetId)) continue;
    deps.applySecondaryObligations(ownerId, targetId, context);
    if (deps.isAtWar(ownerId, targetId)) continue;
    deps.declareForcedWar(ownerId, targetId, deps.fullAllianceForTarget(ownerId, targetId, selected.choice));
  }
}

export interface AiAllianceConflictCascadeDeps<TDecision> {
  resolve(ownerId: number): TDecision | null;
  commit(ownerId: number, decision: TDecision, context: AiAllianceConflictCascadeContext): void;
}

/**
 * Processes each AI owner once per unordered war pair in a cascading group of primary and
 * secondary forced wars. A commit may recursively resolve a different pair for that owner;
 * a repeated owner/pair visit is skipped to stop cycles without dropping later obligations.
 */
export function runAiAllianceConflictCascade<TDecision>(
  ownerIds: readonly number[],
  attackerId: number,
  victimId: number,
  context: AiAllianceConflictCascadeContext,
  deps: AiAllianceConflictCascadeDeps<TDecision>,
): number[] {
  const pairKey = attackerId < victimId ? `${attackerId}:${victimId}` : `${victimId}:${attackerId}`;
  const processed: number[] = [];
  for (const ownerId of [...new Set(ownerIds)].sort((a, b) => a - b)) {
    const visitKey = `${ownerId}@${pairKey}`;
    if (context.visitedOwnerWarKeys.has(visitKey)) continue;
    context.visitedOwnerWarKeys.add(visitKey);
    processed.push(ownerId);
    const decision = deps.resolve(ownerId);
    if (decision !== null) deps.commit(ownerId, decision, context);
  }
  return processed;
}

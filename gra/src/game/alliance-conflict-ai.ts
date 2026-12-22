import type { AllianceConflictChoice } from './alliance-conflict-core';

export type ConflictAiDifficulty = 'easy' | 'normal' | 'hard';

export interface ConflictAiChoiceScore {
  choice: AllianceConflictChoice;
  score: number;
  requiredTargets: number[];
}

/**
 * Picks one maximal forced-war option for an AI owner. The supplied evaluator is the
 * existing alliance-obligation policy (power, trust, role and current wars); difficulty
 * adds only a small, conflict-specific preference for a required war against a human.
 */
export function chooseAiForcedWarChoice(
  choices: Iterable<AllianceConflictChoice>,
  evaluateTarget: (targetId: number, choice: AllianceConflictChoice) => boolean,
  isHumanTarget: (targetId: number) => boolean,
  difficulty: ConflictAiDifficulty,
): ConflictAiChoiceScore | null {
  const humanBias = difficulty === 'hard' ? 0.35 : difficulty === 'normal' ? 0.1 : 0;
  let best: ConflictAiChoiceScore | null = null;
  for (const choice of choices) {
    if (choice.mode !== 'forced-war' || choice.breakConsequence !== 'none') continue;
    const requiredTargets = [...new Set(choice.obligations
      .filter(obligation => obligation.required)
      .map(obligation => obligation.enemyOwnerId))].sort((a, b) => a - b);
    const policyScore = requiredTargets.reduce((total, targetId) =>
      total + (evaluateTarget(targetId, choice) ? 1 : 0), 0);
    // One choice receives at most one human-target bonus, regardless of how many
    // human owners appear in its required obligations.
    const humanTargetBonus = requiredTargets.some(isHumanTarget) ? humanBias : 0;
    const score = policyScore + humanTargetBonus;
    const candidate = { choice, score, requiredTargets };
    if (!best || candidate.score > best.score
        || (candidate.score === best.score && lexicographicBefore(choice.retainedOwnerIds, best.choice.retainedOwnerIds))) {
      best = candidate;
    }
  }
  return best;
}

function lexicographicBefore(a: readonly number[], b: readonly number[]): boolean {
  const length = Math.min(a.length, b.length);
  for (let index = 0; index < length; index++) {
    if (a[index] !== b[index]) return a[index]! < b[index]!;
  }
  return a.length < b.length;
}

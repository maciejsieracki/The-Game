export type NewSharedWarDecision = { accepted: true } | { accepted: false; reason: string };

/** AI consent gate: real willingness and all normal declaration gates must be true. */
export function decideNewSharedWar(input: {
  aiReady: boolean;
  bothPeaceful: boolean;
  allied: boolean;
  bothDeclarationsLegal: boolean;
}): NewSharedWarDecision {
  if (!input.aiReady) return { accepted: false, reason: 'AI nie jest gotowe do wspólnej wojny' };
  if (!input.allied || !input.bothPeaceful || !input.bothDeclarationsLegal) {
    return { accepted: false, reason: 'Warunki nowej wspólnej wojny nie są spełnione' };
  }
  return { accepted: true };
}

/** Execute after AI acceptance. Preflight both sides before either ordinary declaration. */
export function executeNewSharedWar(input: {
  preflightBoth: () => boolean;
  declareAi: () => void;
  aiAtWar: () => boolean;
  playerAtWar: () => boolean;
  declarePlayer: () => boolean;
}): 'blocked-before-start' | 'ai-declaration-failed' | 'player-declaration-failed' | 'completed' {
  if (!input.preflightBoth()) return 'blocked-before-start';
  input.declareAi();
  if (!input.aiAtWar()) return 'ai-declaration-failed';
  if (!input.playerAtWar() && !input.declarePlayer()) return 'player-declaration-failed';
  return input.aiAtWar() && input.playerAtWar() ? 'completed' : 'player-declaration-failed';
}

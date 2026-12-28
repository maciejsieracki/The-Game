/** Global HP pace selected in the new-game wizard. Missing/legacy values retain ×1. */
export type BattleLengthPace = 'krotka' | 'normalna' | 'dluga';

export function battleLengthMultiplier(value: unknown): number {
  if (value === 'normalna') return 2;
  if (value === 'dluga') return 4;
  return 1;
}

/**
 * Globalny mnoznik dodatniego przyrostu ludnosci wybrany w kreatorze.
 * Tempo stosuje sie po dotychczasowych modyfikatorach, tuz przed dodaniem do
 * ulamkowego bufora. Nie zmienia glodu, progow wyzywienia ani limitow populacji.
 */

export const WZROST_LUDNOSCI_PACE = {
  wolny: 0.5,
  normalny: 1.0,
  wysoki: 1.5,
} as const;

export type WzrostLudnosciPace = keyof typeof WZROST_LUDNOSCI_PACE;

/** Old saves lack the V85 marker and used the unchanged 100% growth rate. */
export function resolvePopulationGrowthPaceFromSave(value: unknown): WzrostLudnosciPace {
  return value === 'wolny' || value === 'normalny' || value === 'wysoki'
    ? value
    : 'normalny';
}

/** Old threshold semantics are kept for non-active legacy consumers. */
export const LEGACY_WZROST_LUDNOSCI_THRESHOLD_PACE = {
  wysoki: 1.0,
  normalny: 2.0,
  wolny: 4.0,
} as const;

/** Legacy helper: keep the original food-threshold behavior for old callers. */
export function applyGrowthThresholdPace(
  baseThreshold: number,
  pace: WzrostLudnosciPace | number,
): number {
  const multiplier = typeof pace === 'number'
    ? pace
    : LEGACY_WZROST_LUDNOSCI_THRESHOLD_PACE[pace];
  return Math.max(1, Math.round(baseThreshold * multiplier));
}

/** Skaluje wyłącznie dodatni przyrost po wszystkich wcześniejszych modyfikatorach. */
export function applyPopulationGrowthPace(
  growthPercent: number,
  pace: WzrostLudnosciPace | number,
): number {
  const multiplier = typeof pace === 'number' ? pace : WZROST_LUDNOSCI_PACE[pace];
  if (!Number.isFinite(growthPercent) || growthPercent <= 0) return growthPercent;
  const safeMultiplier = Number.isFinite(multiplier) ? Math.max(0, multiplier) : 1;
  return growthPercent * safeMultiplier;
}

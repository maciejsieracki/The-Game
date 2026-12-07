/**
 * difficulty-cost.ts
 * Asymetria kosztow (budynki, badania) i progu wzrostu ludnosci
 * (koszt jednostek NIE zalezy od trudnosci -- patrz production.ts unitMoneyCost)
 * wg poziomu trudnosci.
 *
 * Dziala ON TOP OF tempa z kreatora (niski/normalny/wysoki budynki/jednostki,
 * szybka/standardowa/dluga badania, wysoki/normalny/wolny wzrost ludnosci).
 * Baza = wybor gracza w kreatorze mapy.
 *
 * Koszty (budynki/badania):
 *   Normalna: gracz i AI + panstwa miast — x1.
 *   Latwa:    gracz x1, AI + panstwa miast x2 wzgledem gracza.
 *   Trudna:   gracz x2, AI + panstwa miast x1 (standard).
 *
 * Prog zywnosci do +1 populacji (wiecej = wolniejszy wzrost):
 *   Normalna: symetria x1.
 *   Latwa:    gracz x1, AI x2 (wiecej zywnosci niz gracz).
 *   Trudna:   gracz x2, AI x0.5 (polowa progu — „tanszy” wzrost).
 *
 * ownerId 0 = gracz; ownerId > 0 = AI rywale i panstwa miast.
 */

import { applyTempoKoszt, type TempoGry } from './tech-tempo';
import {
  LEGACY_WZROST_LUDNOSCI_THRESHOLD_PACE,
  type WzrostLudnosciPace,
} from './population-growth-tempo';
import {
  R_STAWKI_KOSZT_MULT,
  R_STAWKI_FALA2_MULT,
  isResearchEraFala2Extra,
} from './r-stawki-strojenie';

export type GameDifficulty = 'easy' | 'normal' | 'hard';

/**
 * Maciej 2026-07-24 (B-RESEARCH-COST-MODEL): dawniej x2 w kodzie — teraz wchloniete do tech.json.
 * R-STAWKI-STROJENIE 2026-08-03: ×2 kosztów badań (playtest; cofnij → R_STAWKI_KOSZT_MULT=1).
 * Efektywny koszt = JSON × tempo kreatora × GLOBAL × asymetria trudnosci.
 */
export const GLOBAL_RESEARCH_COST_MULT = R_STAWKI_KOSZT_MULT;

/**
 * Gracz ludzki — domyślnie ownerId 0. Wszystko inne (AI, miasta-panstwa) = strona AI.
 * R-HOTSEAT-ETAP6C-ECONOMY-Q1: `humanOwnerIds` parametryzowalny (domyślnie `[0]`, czyli
 * IDENTYCZNE zachowanie jak przed tą zmianą dla każdego wołającego, który go nie poda) —
 * pozwala docelowo podłączyć `humanSeats.humanOwnerIds` zamiast zaszytego literału `0`.
 * Pełne przełączenie WSZYSTKICH wołających (production.ts/cityPanel.ts) na realny
 * `humanSeats.humanOwnerIds` świadomie odłożone (patrz raport tej rundy) — koszty
 * budynków/jednostek/badań i próg wzrostu populacji mają zbyt duży promień rażenia na
 * mechaniczną podmianę w jednej rundzie bez osobnej weryfikacji balansu gry.
 */
export function isPlayerOwner(
  ownerId: number,
  humanOwnerIds: readonly number[] = [0],
): boolean {
  return humanOwnerIds.includes(ownerId);
}

/**
 * Mnoznik trudnosci dla wlasciciela (po tempie kreatora, przed zaokragleniem).
 * Normal: 1 dla wszystkich. Easy: gracz 1, AI 2. Hard: gracz 2, AI 1.
 */
export function getCostMultiplierForOwner(
  ownerId: number,
  difficulty: GameDifficulty,
  humanOwnerIds: readonly number[] = [0],
): number {
  if (difficulty === 'normal') return 1;
  if (difficulty === 'easy') return isPlayerOwner(ownerId, humanOwnerIds) ? 1 : 2;
  return isPlayerOwner(ownerId, humanOwnerIds) ? 2 : 1;
}

/** Koszt po tempie + mnoznik trudnosci (minimum 1). */
export function applyDifficultyCostMultiplier(
  costAfterPace: number,
  ownerId: number,
  difficulty: GameDifficulty,
  humanOwnerIds: readonly number[] = [0],
): number {
  const mult = getCostMultiplierForOwner(ownerId, difficulty, humanOwnerIds);
  return Math.max(1, Math.round(costAfterPace * mult));
}

/** Koszt badania: tempo gry + globalny balans + asymetria trudnosci. */
export function scaledResearchCost(
  baseCost: number,
  tempo: TempoGry,
  ownerId: number,
  difficulty: GameDifficulty,
  epoka?: string | null,
  humanOwnerIds: readonly number[] = [0],
): number {
  const afterTempo = applyTempoKoszt(baseCost, tempo);
  let afterGlobal = Math.max(1, Math.round(afterTempo * GLOBAL_RESEARCH_COST_MULT));
  // R-NADMIAR-POOLS FALA2: Brąz + Żelazo ×2 dodatkowo (łącznie ×4 z FALA1).
  if (isResearchEraFala2Extra(epoka)) {
    afterGlobal = Math.max(1, Math.round(afterGlobal * R_STAWKI_FALA2_MULT));
  }
  return applyDifficultyCostMultiplier(afterGlobal, ownerId, difficulty, humanOwnerIds);
}

/**
 * Mnoznik trudnosci dla progu zywnosci do wzrostu (+1 pop).
 * Hard AI: x0.5 (dwa razy mniej zywnosci niz baza po tempie).
 */
export function getPopulationGrowthDifficultyMultiplier(
  ownerId: number,
  difficulty: GameDifficulty,
  humanOwnerIds: readonly number[] = [0],
): number {
  if (difficulty === 'normal') return 1;
  if (difficulty === 'easy') return isPlayerOwner(ownerId, humanOwnerIds) ? 1 : 2;
  return isPlayerOwner(ownerId, humanOwnerIds) ? 2 : 0.5;
}

/** Tempo kreatora x trudnosc — laczny mnoznik progu wzrostu. */
export function getPopulationGrowthThresholdMultiplier(
  ownerId: number,
  pace: WzrostLudnosciPace | number,
  difficulty: GameDifficulty,
): number {
  const paceMult = typeof pace === 'number' ? pace : LEGACY_WZROST_LUDNOSCI_THRESHOLD_PACE[pace];
  return paceMult * getPopulationGrowthDifficultyMultiplier(ownerId, difficulty);
}

/** Próg 20 + N x wsp. po tempie kreatora i trudnosci (minimum 1). */
export function applyPopulationGrowthThreshold(
  baseThreshold: number,
  ownerId: number,
  pace: WzrostLudnosciPace | number,
  difficulty: GameDifficulty,
): number {
  const mult = getPopulationGrowthThresholdMultiplier(ownerId, pace, difficulty);
  return Math.max(1, Math.round(baseThreshold * mult));
}

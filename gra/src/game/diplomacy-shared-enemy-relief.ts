/**
 * R-WEB-DIPLO-SHARED-ENEMY-ONGOING-WAR-RELIEF-PLAYER-AI-Q1 — ETAP ALLY1D (krok 1: moduł decyzji).
 *
 * Czysta logika (bez stanu gry, bez DOM). Para A↔B, która od kilku tur walczy z TĄ SAMĄ
 * nie-barbarzyńską cywilizacją X, dostaje ULGĘ wymagań sojuszu: próg Zaufania i próg Relacji
 * obniżają się o N pkt na turę wspólnej wojny do sufitu. Progi nigdy nie spadają poniżej
 * `minZaufaniePoUldze` / `minRelacjaPoUldze` (> 0), więc wrogowie, którzy się nie znoszą,
 * nie sprzymierzają się wyłącznie z powodu wspólnego wroga.
 *
 * Wartości z gra/data/diplomacy-shared-enemy-relief-params.json (nie z kodu).
 *
 * Krok 1 nie zmienia zapisu gry: licznik tur wspólnej wojny jest czystą mapą przekazywaną przez
 * wywołującego (`updateSharedEnemyTracker`). Wpięcie w allianceCoreMet i zapis — krok 2.
 */

import reliefJson from '../../data/diplomacy-shared-enemy-relief-params.json';

export interface SharedEnemyReliefParams {
  ulgaZaufaniePerTura: number;
  ulgaZaufanieSufit: number;
  ulgaRelacjaPerTura: number;
  ulgaRelacjaSufit: number;
  minZaufaniePoUldze: number;
  minRelacjaPoUldze: number;
}

export const SHARED_ENEMY_RELIEF_PARAMS: SharedEnemyReliefParams = reliefJson as SharedEnemyReliefParams;

/** Klucz pary + wspólnego wroga: `lo-hi-x<X>`. */
export function sharedEnemyKey(a: number, b: number, x: number): string {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return `${lo}-${hi}-x${x}`;
}

/**
 * Wspólny wróg X dla pary A↔B: X ≠ A, X ≠ B, obie strony w wojnie z X, X kwalifikuje się
 * (nie barbarzyńca, nie rebeliant — rozstrzyga `isEligibleEnemy`). Zwraca najmniejszy taki X
 * albo null (deterministycznie).
 */
export function findCommonEnemyAtWar(
  a: number,
  b: number,
  civIds: readonly number[],
  atWar: (owner: number, other: number) => boolean,
  isEligibleEnemy: (x: number) => boolean,
): number | null {
  const sorted = [...civIds].sort((p, q) => p - q);
  for (const x of sorted) {
    if (x === a || x === b) continue;
    if (!isEligibleEnemy(x)) continue;
    if (atWar(a, x) && atWar(b, x)) return x;
  }
  return null;
}

/**
 * Aktualizuje licznik: dla każdej pary (lo-hi-xX) obecnie w tej samej wojnie zachowuje turę
 * startu, a nowo wykrytą wspólną wojnę zapisuje z bieżącą turą. Wpisy bez wspólnej wojny
 * znikają (ulga kończy się z wojną). Zwraca nową mapę (wejścia nie są modyfikowane).
 */
export function updateSharedEnemyTracker(
  prev: Readonly<Record<string, number>>,
  activeKeys: readonly string[],
  currentTurn: number,
): Record<string, number> {
  const next: Record<string, number> = {};
  for (const key of activeKeys) {
    const known = Object.prototype.hasOwnProperty.call(prev, key) ? prev[key] : undefined;
    next[key] = known !== undefined ? known : currentTurn;
  }
  return next;
}

/** Liczba pełnych tur wspólnej wojny (>= 0). */
export function sharedEnemyTurnsTogether(startTurn: number, currentTurn: number): number {
  return Math.max(0, currentTurn - startTurn);
}

export interface SharedEnemyRelief {
  /** Obniżenie progu Zaufania (>= 0, <= ulgaZaufanieSufit). */
  zaufanie: number;
  /** Obniżenie progu Relacji (>= 0, <= ulgaRelacjaSufit). */
  relacja: number;
}

/** Ulga dla liczby tur wspólnej wojny: liniowo do sufitu. 0 tur = brak ulgi. */
export function sharedEnemyRelief(
  turnsTogether: number,
  params: SharedEnemyReliefParams = SHARED_ENEMY_RELIEF_PARAMS,
): SharedEnemyRelief {
  const t = Math.max(0, Math.floor(turnsTogether));
  return {
    zaufanie: Math.min(params.ulgaZaufanieSufit, t * params.ulgaZaufaniePerTura),
    relacja: Math.min(params.ulgaRelacjaSufit, t * params.ulgaRelacjaPerTura),
  };
}

/**
 * Progi sojuszu po uldze: nie spadają poniżej minimów (> 0). Gdy próg bazowy już jest niższy
 * niż minimum, zostaje bazowy (ulga nie podnosi progu).
 */
export function reliefThresholds(
  baseZaufanie: number,
  baseRelacja: number,
  relief: SharedEnemyRelief,
  params: SharedEnemyReliefParams = SHARED_ENEMY_RELIEF_PARAMS,
): { zaufanie: number; relacja: number } {
  const zaufanie = Math.max(Math.min(baseZaufanie, params.minZaufaniePoUldze), baseZaufanie - relief.zaufanie);
  const relacja = Math.max(Math.min(baseRelacja, params.minRelacjaPoUldze), baseRelacja - relief.relacja);
  return { zaufanie, relacja };
}

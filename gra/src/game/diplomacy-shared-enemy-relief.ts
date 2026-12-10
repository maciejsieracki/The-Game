/**
 * R-WEB-DIPLO-SHARED-ENEMY-ONGOING-WAR-RELIEF-PLAYER-AI-Q1 — ETAP ALLY1D.
 *
 * Para A↔B, która od kilku tur walczy z TĄ SAMĄ nie-barbarzyńską cywilizacją X, dostaje ULGĘ
 * wymagań sojuszu: próg Zaufania i próg Relacji obniżają się o N pkt na turę wspólnej wojny do
 * sufitu. Progi nigdy nie spadają poniżej `minZaufaniePoUldze` / `minRelacjaPoUldze` (> 0), więc
 * wrogowie, którzy się nie znoszą, nie sprzymierzają się wyłącznie z powodu wspólnego wroga.
 *
 * Wartości z gra/data/diplomacy-shared-enemy-relief-params.json (nie z kodu).
 *
 * Licznik tur (`_sharedEnemyWarSince`, klucz `lo-hi-xX` -> tura startu) jest stanem modułu:
 * aktualizowany co turę przez `tickSharedEnemyWar`, zapisywany w save jako `sharedEnemyWarSince`
 * (opcjonalne pole; stare zapisy ładują się z pustym licznikiem).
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
 * Aktualizuje licznik: dla każdego klucza obecnie aktywnego zachowuje turę startu, a nowo
 * wykrytą wspólną wojnę zapisuje z bieżącą turą. Wpisy bez wspólnej wojny znikają (ulga kończy
 * się z wojną). Zwraca nową mapę (wejścia nie są modyfikowane).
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

/** Brak ulgi (zero). */
export const NO_SHARED_ENEMY_RELIEF: SharedEnemyRelief = { zaufanie: 0, relacja: 0 };

/* ------------------------------------------------------------------------------------------ */
/* Stan licznika (moduł) — zapis/odczyt i aktualizacja co turę.                               */
/* ------------------------------------------------------------------------------------------ */

let _sharedEnemyWarSince: Record<string, number> = {};

/** Eksport do zapisu (kopia). */
export function exportSharedEnemyWarSince(): Record<string, number> {
  return { ..._sharedEnemyWarSince };
}

/** Import z zapisu; brak/zły format = pusty licznik (stare zapisy ładują się bez zmian). */
export function importSharedEnemyWarSince(raw: unknown): void {
  const next: Record<string, number> = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof v === 'number' && Number.isFinite(v) && /^-?\d+--?\d+-x-?\d+$/.test(k)) next[k] = v;
    }
  }
  _sharedEnemyWarSince = next;
}

/** Reset stanu (nowa gra / test). Czyści też podpowiedzi „wspólny wróg" (ALLY1D KROK 3). */
export function resetSharedEnemyWarSince(): void {
  _sharedEnemyWarSince = {};
  _sharedEnemyHintShown = new Set<string>();
}

/* ------------------------------------------------------------------------------------------ */
/* ALLY1D KROK 3 — podpowiedź „Cywilizacja Y też walczy z X" (raz na parę gracz–Y i wojnę z X). */
/* ------------------------------------------------------------------------------------------ */

let _sharedEnemyHintShown: Set<string> = new Set<string>();

/** Klucz podpowiedzi: gracz, komputer Y już walczący z X, wspólny wróg X. */
export function sharedEnemyHintKey(player: number, ally: number, x: number): string {
  return `${player}-${ally}-x${x}`;
}

export function wasSharedEnemyHintShown(key: string): boolean {
  return _sharedEnemyHintShown.has(key);
}

export function markSharedEnemyHintShown(key: string): void {
  _sharedEnemyHintShown.add(key);
}

/** Eksport do zapisu (kopia, posortowana — deterministyczny zapis). */
export function exportSharedEnemyHintShown(): string[] {
  return [..._sharedEnemyHintShown].sort();
}

/** Import z zapisu; śmieci (nie-tekst, zły format klucza) są odrzucane. Brak = pusty zbiór. */
export function importSharedEnemyHintShown(raw: unknown): void {
  const next = new Set<string>();
  if (Array.isArray(raw)) {
    for (const v of raw) {
      if (typeof v === 'string' && /^-?\d+-\d+-x-?\d+$/.test(v)) next.add(v);
    }
  }
  _sharedEnemyHintShown = next;
}

/**
 * Co turę: dla każdej pary (a<b) i każdego kwalifikującego się X (nie para, obie strony w wojnie
 * z X) utrzymuje turę startu; wpisy bez wspólnej wojny znikają. `isEligibleEnemy` = nie barbarzyńca,
 * nie rebeliant.
 */
export function tickSharedEnemyWar(
  civIds: readonly number[],
  atWar: (owner: number, other: number) => boolean,
  isEligibleEnemy: (x: number) => boolean,
  currentTurn: number,
): void {
  const active: string[] = [];
  const ids = [...civIds].sort((p, q) => p - q);
  for (const a of ids) {
    for (const b of ids) {
      if (b <= a) continue;
      for (const x of ids) {
        if (x === a || x === b || !isEligibleEnemy(x)) continue;
        if (atWar(a, x) && atWar(b, x)) active.push(sharedEnemyKey(a, b, x));
      }
    }
  }
  _sharedEnemyWarSince = updateSharedEnemyTracker(_sharedEnemyWarSince, active, currentTurn);
}

/**
 * Ulga dla pary A↔B wg bieżącej tury: najdłuższa aktywna wspólna wojna z dowolnym X (wpis z licznika,
 * którego wojna nadal trwa). Brak wspólnej wojny = zerowa ulga.
 */
export function sharedEnemyReliefBetween(
  a: number,
  b: number,
  currentTurn: number,
  atWar: (owner: number, other: number) => boolean,
  params: SharedEnemyReliefParams = SHARED_ENEMY_RELIEF_PARAMS,
): SharedEnemyRelief {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const prefix = `${lo}-${hi}-x`;
  let bestTurns = 0;
  for (const [key, start] of Object.entries(_sharedEnemyWarSince)) {
    if (!key.startsWith(prefix)) continue;
    const x = Number(key.slice(prefix.length));
    if (!atWar(a, x) || !atWar(b, x)) continue;
    bestTurns = Math.max(bestTurns, sharedEnemyTurnsTogether(start, currentTurn));
  }
  return sharedEnemyRelief(bestTurns, params);
}

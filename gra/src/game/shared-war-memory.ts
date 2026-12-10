/**
 * R-WEB-DIPLO-AI-SHARED-WAR-MEMORY-Q1 (Q115=B) — pamięć wspólnej wojny ("towarzysze broni").
 *
 * Czysta logika (bez DOM, bez stanu silnika poza modułowym magazynem do zapisu):
 *  - po zakończeniu epizodu wspólnej wojny para A↔B zapisuje pamięć, jeśli wojna trwała co
 *    najmniej `progDlugiejWojny` tur (krótsza wojna nie zostawia śladu);
 *  - premia do Zaufania pary = min(maks, premia) * 0.5^(upłynięte tury / polokresZaniku), zaokrąglona;
 *  - co turę silnik stosuje tylko RÓŻNICĘ między bieżącą premią a już naliczoną (`applied`),
 *    więc premia nie kumuluje się, a zanik nie wymaga przepisywania wartości bazowej;
 *  - pamięć NIE zmienia progów sojuszu i NIE obchodzi limitów wojen (działa wyłącznie przez Zaufanie).
 *
 * Wartości liczbowe: gra/data/shared-war-memory-params.json.
 */
import memoryParamsJson from '../../data/shared-war-memory-params.json';

export interface SharedWarMemoryParams {
  premia: number;
  polokresZaniku: number;
  maks: number;
  progDlugiejWojny: number;
}

const RAW_PARAMS = memoryParamsJson as SharedWarMemoryParams;

export const SHARED_WAR_MEMORY_PARAMS: SharedWarMemoryParams = {
  premia: RAW_PARAMS.premia,
  polokresZaniku: RAW_PARAMS.polokresZaniku,
  maks: RAW_PARAMS.maks,
  progDlugiejWojny: RAW_PARAMS.progDlugiejWojny,
};

export interface SharedWarMemoryEntry {
  /** Tura zakończenia wspólnej wojny (początek zaniku). */
  endTurn: number;
  /** Premia już naliczona w Zaufaniu pary (do obliczenia różnicy przy kolejnej turze). */
  applied: number;
}

/** Klucz pary nieuporządkowanej `lo-hi` -> wpis. */
export type SharedWarMemoryState = Record<string, SharedWarMemoryEntry>;

export function sharedWarMemoryKey(a: number, b: number): string {
  return `${Math.min(a, b)}-${Math.max(a, b)}`;
}

/** Odczyt pary z klucza `lo-hi` (obsługuje też ujemne identyfikatory); niepoprawny klucz = null. */
export function parseSharedWarMemoryKey(key: string): [number, number] | null {
  const m = /^(-?\d+)-(-?\d+)$/.exec(key);
  if (!m) return null;
  return [Number(m[1]), Number(m[2])];
}

/** Premia (liczba całkowita) po `elapsed` turach od zakończenia wojny. */
export function sharedWarMemoryBonus(elapsed: number, p: SharedWarMemoryParams = SHARED_WAR_MEMORY_PARAMS): number {
  if (!(elapsed >= 0)) return 0;
  const raw = Math.min(p.maks, p.premia) * Math.pow(0.5, elapsed / p.polokresZaniku);
  return Math.round(raw);
}

/**
 * Zapisuje pamięć pary po zakończonej wspólnej wojnie. Wojna krótsza niż `progDlugiejWojny`
 * nie zostawia śladu (stan bez zmian). Ponowne zakończenie nadpisuje wpis najnowszą turą.
 */
export function recordSharedWarMemory(
  state: SharedWarMemoryState,
  a: number,
  b: number,
  endTurn: number,
  durationTurns: number,
  p: SharedWarMemoryParams = SHARED_WAR_MEMORY_PARAMS,
): SharedWarMemoryState {
  if (a === b || durationTurns < p.progDlugiejWojny) return state;
  const key = sharedWarMemoryKey(a, b);
  // Już naliczona premia (applied) zostaje w Zaufaniu, więc musi zostać w wpisie; inaczej
  // kolejna tura naliczyłaby pełną premię ponownie, a zanik nie cofnąłby pierwszej.
  const applied = state[key] ? state[key].applied : 0;
  return { ...state, [key]: { endTurn, applied } };
}

export interface SharedWarMemoryDelta {
  a: number;
  b: number;
  /** Zmiana Zaufania do zastosowania w tej turze (może być ujemna). */
  delta: number;
}

/**
 * Obliczenie tury: dla każdej pary zwraca różnicę premii do zastosowania i aktualizuje `applied`.
 * Pary, których premia spadła do 0, są usuwane; ich różnica = -applied (cofa naliczone).
 */
export function tickSharedWarMemory(
  state: SharedWarMemoryState,
  turn: number,
  p: SharedWarMemoryParams = SHARED_WAR_MEMORY_PARAMS,
): { state: SharedWarMemoryState; deltas: SharedWarMemoryDelta[] } {
  const next: SharedWarMemoryState = {};
  const deltas: SharedWarMemoryDelta[] = [];
  for (const [key, entry] of Object.entries(state)) {
    const parsed = parseSharedWarMemoryKey(key);
    if (!parsed) continue;
    const [a, b] = parsed;
    const target = sharedWarMemoryBonus(turn - entry.endTurn, p);
    const delta = target - entry.applied;
    if (delta !== 0) deltas.push({ a, b, delta });
    if (target > 0) next[key] = { endTurn: entry.endTurn, applied: target };
  }
  return { state: next, deltas };
}

/** Zastosowanie różnicy do Zaufania z clamp 0–100. */
export function applySharedWarMemoryTrust(trust: number, delta: number): number {
  return Math.max(0, Math.min(100, trust + delta));
}

/** Eksport do zapisu: tylko poprawne wpisy. */
export function exportSharedWarMemory(state: SharedWarMemoryState): SharedWarMemoryState {
  const out: SharedWarMemoryState = {};
  for (const [k, v] of Object.entries(state)) {
    if (/^-?\d+--?\d+$/.test(k) && v && typeof v.endTurn === 'number' && typeof v.applied === 'number') {
      out[k] = { endTurn: v.endTurn, applied: v.applied };
    }
  }
  return out;
}

/** Import z zapisu; brak/zły format = pusty stan (stare zapisy bez pola ładują się bez zmian). */
export function importSharedWarMemory(raw: unknown): SharedWarMemoryState {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return exportSharedWarMemory(raw as SharedWarMemoryState);
}

// ---- magazyn modułowy używany przez silnik (czyste funkcje powyżej nie zależą od niego) ----
let _state: SharedWarMemoryState = {};

export function getSharedWarMemoryState(): SharedWarMemoryState {
  return exportSharedWarMemory(_state);
}

export function setSharedWarMemoryState(state: SharedWarMemoryState): void {
  _state = exportSharedWarMemory(state);
}

export function resetSharedWarMemory(): void {
  _state = {};
}

/** Silnik: zapis końca wspólnej wojny pary do magazynu (zwraca true, gdy wpis powstał). */
export function noteSharedWarEnded(a: number, b: number, endTurn: number, durationTurns: number): boolean {
  const before = _state;
  _state = recordSharedWarMemory(_state, a, b, endTurn, durationTurns);
  return _state !== before;
}

/** Silnik: jedna tura zaniku — zwraca różnice Zaufania do zastosowania przez wywołującego. */
export function tickSharedWarMemoryStore(turn: number): SharedWarMemoryDelta[] {
  const res = tickSharedWarMemory(_state, turn);
  _state = res.state;
  return res.deltas;
}

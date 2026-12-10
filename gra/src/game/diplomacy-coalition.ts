// R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1 (ALLY3, Q116=B) — czysta logika koalicji AI przeciw GRACZOWI-liderowi.
//
// Warunki (decyzja właściciela 2026-12-09):
//  (a) gracz jest wyraźnie najsilniejszy wg oceny siły militarnej (compareMilitaryStrength, przewaga 'A' wobec każdej AI);
//  (b) uczestnicy = cywilizacje AI z NISKIM Zaufaniem do gracza (poniżej progZaufaniaKoalicji, domyślnie 10 ze 100)
//      i zerowymi stosunkami; poza nimi: sojusznicy gracza oraz cywilizacje z Zaufaniem >= próg nie wchodzą
//      (decyzja Q128=B, 2026-12-10: zamiast zerowego Zaufania);
//  (c) suma sił uczestników > 80% siły gracza;
//  (d) tylko poziomy Normalny i Trudny;
//  (e) limit uczestników zależy od epoki GRACZA (params: stone ≤2, bronze ≤3, iron ≤4).
// Parametry: data/diplomacy-coalition-params.json (nie w kodzie).
//
// Ten moduł NIE importuje silnika gry; stan (Zaufanie, relacje, sojusze, epoka) podaje wywołujący.
// / EN: Pure coalition-against-leader logic. Parameters from JSON; state is passed in by the caller.

import coalitionParamsJson from '../../data/diplomacy-coalition-params.json';
import {
  compareMilitaryStrength,
  DEFAULT_MILITARY_STRENGTH_PARAMS,
} from './diplomacy-military-strength';

export type CoalitionEra = 'stone' | 'bronze' | 'iron';
export type CoalitionDifficulty = 'easy' | 'normal' | 'hard';

export interface CoalitionParams {
  aktywna: boolean;
  poziomyTrudnosci: CoalitionDifficulty[];
  maxUczestnikowPoEpoce: Record<CoalitionEra, number>;
  progSumySilProc: number;
  ostrzezenieTur: number;
  oknoWojenTur: number;
  /** Minimalna liczba uczestników (koalicja = co najmniej 2 cywilizacje). */
  minUczestnikow: number;
  /** Zaufanie AI → gracz poniżej tego progu kwalifikuje AI do koalicji (i trzyma ją w koalicji). Skala 0–100. */
  progZaufaniaKoalicji: number;
}

export const COALITION_PARAMS: CoalitionParams = coalitionParamsJson as CoalitionParams;

let flagOverride: boolean | null = null;

/** Tylko testy (hak, NIE z UI). null = wróć do wartości z danych. */
export function setCoalitionEnabledForTest(value: boolean | null): void {
  flagOverride = value;
}

export function isCoalitionEnabled(params: CoalitionParams = COALITION_PARAMS): boolean {
  if (flagOverride !== null) return flagOverride;
  return params.aktywna === true;
}

/** Limit uczestników koalicji dla epoki GRACZA. Nieznana epoka → 0 (brak koalicji). */
export function coalitionParticipantLimit(
  era: CoalitionEra,
  params: CoalitionParams = COALITION_PARAMS,
): number {
  const v = params.maxUczestnikowPoEpoce[era];
  return typeof v === 'number' && v > 0 ? v : 0;
}

/** Stan jednej cywilizacji AI wobec gracza (wejście od wywołującego). */
export interface CoalitionCandidate {
  id: number;
  /** Siła militarna wg diplomacy-military-strength (nie Power). */
  sila: number;
  /** Zaufanie AI → gracz. */
  zaufanieDoGracza: number;
  /** Relacja AI ↔ gracz (0 = zerowe stosunki). */
  relacjaDoGracza: number;
  /** Czy cywilizacja jest sojusznikiem gracza. */
  jestSojusznikiemGracza: boolean;
  /** Czy cywilizacja ma pokój/rozejm z graczem. */
  wPokojuZGraczem: boolean;
  /** Czy cywilizacja już prowadzi wojnę z graczem (wpływa tylko na wypowiedzenia, nie na członkostwo). */
  wWojnieZGraczem?: boolean;
}

/** Czy AI spełnia warunki wejścia do koalicji przeciw graczowi (warunek (b)). */
export function isCoalitionCandidate(c: CoalitionCandidate, params: CoalitionParams = COALITION_PARAMS): boolean {
  if (c.jestSojusznikiemGracza) return false;
  if (c.wPokojuZGraczem) return false;
  if (!(c.zaufanieDoGracza < params.progZaufaniaKoalicji)) return false;
  return c.relacjaDoGracza === 0;
}

/** Czy gracz jest wyraźnie najsilniejszy (warunek (a)): przewaga 'A' wobec każdej AI wg progu przewagi. */
export function playerIsClearLeader(playerSila: number, aiSily: ReadonlyArray<number>): boolean {
  if (aiSily.length === 0) return false;
  for (let i = 0; i < aiSily.length; i++) {
    const sila = aiSily[i] ?? 0;
    const cmp = compareMilitaryStrength(
      { id: 'gracz', sila: playerSila, armiaPkt: 0 },
      { id: `ai${i}`, sila, armiaPkt: 0 },
      DEFAULT_MILITARY_STRENGTH_PARAMS,
    );
    if (cmp.przewaga !== 'A') return false;
  }
  return true;
}

export type CoalitionDecisionPowod =
  | 'wylaczona'
  | 'poziom'
  | 'lider'
  | 'brak_uczestnikow'
  | 'suma_sil'
  | 'ok';

export interface CoalitionDecision {
  tworzy: boolean;
  powod: CoalitionDecisionPowod;
  /** Id uczestników (najsilniejsi kandydaci, w limicie epoki). Pusta tablica gdy brak koalicji. */
  uczestnicy: number[];
  /** Suma sił uczestników. */
  sumaSil: number;
}

export interface CoalitionInput {
  difficulty: CoalitionDifficulty;
  era: CoalitionEra;
  playerSila: number;
  candidates: ReadonlyArray<CoalitionCandidate>;
  /** Czy dwaj uczestnicy mogą być razem (brak wojny/blokady pokoju-rozejmu między nimi). Domyślnie tak. */
  pairOk?: (a: number, b: number) => boolean;
}

/** Zachłanny wybór zgodnych par: kolejność wejścia (po sile malejąco) = priorytet. */
function pickCompatible(
  sorted: ReadonlyArray<CoalitionCandidate>,
  limit: number,
  pairOk?: (a: number, b: number) => boolean,
): CoalitionCandidate[] {
  const out: CoalitionCandidate[] = [];
  for (const c of sorted) {
    if (out.length >= limit) break;
    if (pairOk && out.some((o) => !pairOk(o.id, c.id))) continue;
    out.push(c);
  }
  return out;
}

/**
 * Decyzja o utworzeniu koalicji przeciw graczowi (czysta funkcja).
 * Uczestnicy: kandydaci wg (b), posortowani po sile malejąco (przy remisie po id), obcięci do limitu epoki.
 * Koalicja powstaje tylko, gdy suma sił uczestników · 100 > progSumySilProc · siłaGracza (warunek (c)).
 */
export function decideCoalition(
  input: CoalitionInput,
  params: CoalitionParams = COALITION_PARAMS,
): CoalitionDecision {
  const none = (powod: CoalitionDecisionPowod): CoalitionDecision => ({
    tworzy: false,
    powod,
    uczestnicy: [],
    sumaSil: 0,
  });

  if (!isCoalitionEnabled(params)) return none('wylaczona');
  if (!params.poziomyTrudnosci.includes(input.difficulty)) return none('poziom');

  const aiSily = input.candidates.map((c) => c.sila);
  if (!playerIsClearLeader(input.playerSila, aiSily)) return none('lider');

  const limit = coalitionParticipantLimit(input.era, params);
  const sorted = input.candidates
    .filter((c) => isCoalitionCandidate(c, params))
    .slice()
    .sort((a, b) => (b.sila - a.sila) || (a.id - b.id));
  const eligible = pickCompatible(sorted, limit, input.pairOk);
  if (eligible.length < Math.max(1, params.minUczestnikow ?? 1)) return none('brak_uczestnikow');

  const sumaSil = eligible.reduce((acc, c) => acc + (c.sila > 0 ? c.sila : 0), 0);
  const przekracza = sumaSil * 100 > params.progSumySilProc * input.playerSila;
  if (!przekracza) return { tworzy: false, powod: 'suma_sil', uczestnicy: [], sumaSil };

  return { tworzy: true, powod: 'ok', uczestnicy: eligible.map((c) => c.id), sumaSil };
}

/**
 * Rozpad koalicji (warunek (h)): uczestnik przestaje spełniać (b) — pokój/rozejm z graczem
 * albo ustanie warunku zerowego Zaufania / zerowych stosunków.
 */
export function coalitionMemberBreaks(c: CoalitionCandidate, params: CoalitionParams = COALITION_PARAMS): boolean {
  return !isCoalitionCandidate(c, params);
}

/**
 * Czy ostrzeżenie dla gracza powinno pojawić się w tej turze (warunek (g)): kilka tur przed bramką wojen
 * (oknoWojenTur = tura 40, R1). Ostrzeżenie w turach [oknoWojenTur − ostrzezenieTur, oknoWojenTur).
 */
export function coalitionWarningDue(
  turaBiezaca: number,
  params: CoalitionParams = COALITION_PARAMS,
): boolean {
  const pozostalo = params.oknoWojenTur - turaBiezaca;
  return pozostalo <= params.ostrzezenieTur && pozostalo > 0;
}

// ---------------------------------------------------------------------------------------------
// Stan koalicji i tick (K3): czysty plan na turę; silnik wykonuje skutki (ostrzeżenie, sojusz, wojna).
// ---------------------------------------------------------------------------------------------

export interface CoalitionState {
  uczestnicy: number[];
  turaUtworzenia: number;
  /** Tura, od której gracz widzi ostrzeżenie (≥ turaUtworzenia). */
  turaOstrzezenia: number;
  /** Najwcześniejsza tura wypowiedzenia wojny (bramka R1 + zapas ostrzeżenia). */
  turaWojny: number;
  ostrzezono: boolean;
  /** Uczestnicy, którzy już są w wojnie z graczem z tytułu koalicji. */
  wypowiedzieli: number[];
}

export interface CoalitionTickInput {
  turn: number;
  state: CoalitionState | null;
  difficulty: CoalitionDifficulty;
  era: CoalitionEra;
  playerSila: number;
  candidates: ReadonlyArray<CoalitionCandidate>;
  pairOk?: (a: number, b: number) => boolean;
}

export type CoalitionTickEvent = 'brak' | 'utworzona' | 'rozpad';

export interface CoalitionTickPlan {
  state: CoalitionState | null;
  event: CoalitionTickEvent;
  /** Pokaż graczowi ostrzeżenie w tej turze. */
  ostrzez: boolean;
  /** Uczestnicy, którzy w tej turze próbują wypowiedzieć wojnę graczowi (silnik zgłasza sukcesy). */
  wypowiedz: number[];
  /** Pary uczestników do automatycznego sojuszu koalicyjnego (silnik pomija istniejące i blokowane limitem). */
  sojusze: Array<[number, number]>;
}

function allPairs(ids: ReadonlyArray<number>): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) out.push([ids[i]!, ids[j]!]);
  }
  return out;
}

export function planCoalitionTick(
  input: CoalitionTickInput,
  params: CoalitionParams = COALITION_PARAMS,
): CoalitionTickPlan {
  const { turn } = input;
  const empty: CoalitionTickPlan = { state: null, event: 'brak', ostrzez: false, wypowiedz: [], sojusze: [] };

  if (input.state === null) {
    const d = decideCoalition(input, params);
    if (!d.tworzy) return empty;
    const turaWojny = Math.max(turn + params.ostrzezenieTur, params.oknoWojenTur);
    const state: CoalitionState = {
      uczestnicy: d.uczestnicy.slice(),
      turaUtworzenia: turn,
      turaOstrzezenia: Math.max(turn, turaWojny - params.ostrzezenieTur),
      turaWojny,
      ostrzezono: false,
      wypowiedzieli: input.candidates.filter((c) => d.uczestnicy.includes(c.id) && c.wWojnieZGraczem === true).map((c) => c.id),
    };
    return { ...finishTick(state, turn, input), event: 'utworzona' };
  }

  // Trwająca koalicja: rozpad (h) — flaga/poziom wyłączone, uczestnik przestał spełniać (b), za mało uczestników.
  const byId = new Map(input.candidates.map((c) => [c.id, c] as const));
  const dissolve = (): CoalitionTickPlan => ({ ...empty, event: 'rozpad' });
  if (!isCoalitionEnabled(params) || !params.poziomyTrudnosci.includes(input.difficulty)) return dissolve();

  const stillIn = input.state.uczestnicy
    .map((id) => byId.get(id))
    .filter((c): c is CoalitionCandidate => c !== undefined && !coalitionMemberBreaks(c, params));
  const kept = pickCompatible(
    stillIn.slice().sort((a, b) => (b.sila - a.sila) || (a.id - b.id)),
    Math.max(coalitionParticipantLimit(input.era, params), 1),
    input.pairOk,
  );
  if (kept.length < Math.max(2, params.minUczestnikow ?? 2)) return dissolve();

  // Warunki (a) i (c) są sprawdzane także przy trwającej koalicji (nie tylko (b) i (h)):
  // gracz musi nadal być wyraźnie najsilniejszy, a suma sił uczestników nadal > progSumySilProc% siły gracza.
  if (!playerIsClearLeader(input.playerSila, input.candidates.map((c) => c.sila))) return dissolve();
  const sumaKept = kept.reduce((acc, c) => acc + (c.sila > 0 ? c.sila : 0), 0);
  if (!(sumaKept * 100 > params.progSumySilProc * input.playerSila)) return dissolve();

  const ids = kept.map((c) => c.id);
  const wypowiedzieli = Array.from(new Set([
    ...input.state.wypowiedzieli.filter((id) => ids.includes(id)),
    ...kept.filter((c) => c.wWojnieZGraczem === true).map((c) => c.id),
  ]));
  const next: CoalitionState = { ...input.state, uczestnicy: ids, wypowiedzieli };
  return { ...finishTick(next, turn, input), event: 'brak' };
}

function finishTick(state: CoalitionState, turn: number, input: CoalitionTickInput): CoalitionTickPlan {
  let ostrzezono = state.ostrzezono;
  let ostrzez = false;
  if (!ostrzezono && turn >= state.turaOstrzezenia) {
    ostrzezono = true;
    ostrzez = true;
  }
  const wypowiedz = turn >= state.turaWojny
    ? state.uczestnicy.filter((id) => !state.wypowiedzieli.includes(id))
    : [];
  return {
    state: { ...state, ostrzezono },
    event: 'brak',
    ostrzez,
    wypowiedz,
    sojusze: allPairs(state.uczestnicy),
  };
}

/** Zgłoszenie sukcesu wypowiedzenia wojny przez uczestnika (czysta: zwraca nowy stan). */
export function coalitionMarkDeclared(state: CoalitionState, id: number): CoalitionState {
  if (state.wypowiedzieli.includes(id)) return state;
  return { ...state, wypowiedzieli: [...state.wypowiedzieli, id] };
}

// ---- magazyn modułowy używany przez silnik + zapis ----
let _state: CoalitionState | null = null;

export function getCoalitionState(): CoalitionState | null {
  return _state === null ? null : exportCoalitionState(_state);
}

export function setCoalitionState(state: CoalitionState | null): void {
  _state = state === null ? null : exportCoalitionState(state);
}

export function resetCoalition(): void {
  _state = null;
}

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);

/** Eksport/walidacja do zapisu; zły format = null (stare zapisy bez pola ładują się bez koalicji). */
export function exportCoalitionState(raw: unknown): CoalitionState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.uczestnicy) || !r.uczestnicy.every(isInt) || r.uczestnicy.length < 1 || r.uczestnicy.length > 16) return null;
  if (!isInt(r.turaUtworzenia) || !isInt(r.turaOstrzezenia) || !isInt(r.turaWojny)) return null;
  const wyp = Array.isArray(r.wypowiedzieli) ? r.wypowiedzieli.filter(isInt) : [];
  return {
    uczestnicy: (r.uczestnicy as number[]).slice(),
    turaUtworzenia: r.turaUtworzenia,
    turaOstrzezenia: r.turaOstrzezenia,
    turaWojny: r.turaWojny,
    ostrzezono: r.ostrzezono === true,
    wypowiedzieli: wyp,
  };
}

export function importCoalitionState(raw: unknown): CoalitionState | null {
  return exportCoalitionState(raw);
}

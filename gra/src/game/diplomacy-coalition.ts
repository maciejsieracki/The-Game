// R-WEB-DIPLO-AI-COALITION-AGAINST-LEADER-Q1 (ALLY3, Q116=B) — czysta logika koalicji AI przeciw GRACZOWI-liderowi.
//
// Warunki (decyzja właściciela 2026-12-09):
//  (a) gracz jest wyraźnie najsilniejszy wg oceny siły militarnej (compareMilitaryStrength, przewaga 'A' wobec każdej AI);
//  (b) uczestnicy = cywilizacje AI z ZEROWYM Zaufaniem do gracza i zerowymi stosunkami; poza nimi: sojusznicy gracza
//      oraz cywilizacje z Zaufaniem > 0 nie wchodzą;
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
}

/** Czy AI spełnia warunki wejścia do koalicji przeciw graczowi (warunek (b)). */
export function isCoalitionCandidate(c: CoalitionCandidate): boolean {
  if (c.jestSojusznikiemGracza) return false;
  if (c.wPokojuZGraczem) return false;
  if (!(c.zaufanieDoGracza <= 0)) return false;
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
  const eligible = input.candidates
    .filter(isCoalitionCandidate)
    .slice()
    .sort((a, b) => (b.sila - a.sila) || (a.id - b.id))
    .slice(0, limit);
  if (eligible.length === 0) return none('brak_uczestnikow');

  const sumaSil = eligible.reduce((acc, c) => acc + (c.sila > 0 ? c.sila : 0), 0);
  const przekracza = sumaSil * 100 > params.progSumySilProc * input.playerSila;
  if (!przekracza) return { tworzy: false, powod: 'suma_sil', uczestnicy: [], sumaSil };

  return { tworzy: true, powod: 'ok', uczestnicy: eligible.map((c) => c.id), sumaSil };
}

/**
 * Rozpad koalicji (warunek (h)): uczestnik przestaje spełniać (b) — pokój/rozejm z graczem
 * albo ustanie warunku zerowego Zaufania / zerowych stosunków.
 */
export function coalitionMemberBreaks(c: CoalitionCandidate): boolean {
  return !isCoalitionCandidate(c);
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

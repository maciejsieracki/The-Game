import { NO_SHARED_ENEMY_RELIEF, sharedEnemyReliefBetween, type SharedEnemyRelief } from './diplomacy-shared-enemy-relief';
/**
 * R-WEB-DIPLO-AI-ALLIANCES-STAGE1-SHARED-ENEMY-Q1 — ETAP ALLY1A (wspólna wojna przeciw X).
 *
 * Czysta logika (bez stanu gry, bez DOM): kiedy cywilizacja A, będąca w wojnie z X, może
 * zaproponować cywilizacji B „wspólną wojnę przeciw X", czy B to przyjmuje, oraz jaki skutek
 * ma akceptacja (Zaufanie +90 dla pary A↔B raz na epizod, zniesienie wymogu Relacji na sojusz).
 *
 * Decyzje właściciela (dispatch DOPISEK 5/6):
 *  - Q117=A: B przyjmuje PRAWIE ZAWSZE; odmawia tylko przy twardych przeszkodach
 *    (patrz `WspolnaWojnaPowod`). Bez losowości, bez heurystyki gotowości.
 *  - Q118=A: po akceptacji na czas wspólnej wojny wymóg Relacji ≥ progSojuszRelacja jest
 *    ZNIESIONY dla pary (Zaufanie +90 daje sojusz od razu).
 *  - Zwykłe wypowiedzenie wojny X przez B NIE daje premii (tu nie modelujemy wypowiedzenia).
 *  - Bramki R1 (tura ≥ 40 dla wojen zwykłych; wojny epoki Brąz/Żelazo omijają R1) i R2
 *    (Epoka Kamienia: najwyżej 1 wojna naraz na cywilizację AI) NIE są luzowane.
 *
 * Wartości liczbowe pochodzą z gra/data/diplomacy.json (params.wspolnaWojna*), nie z kodu.
 */

import diplomacyJson from '../../data/diplomacy.json';

const JSON_PARAMS = (diplomacyJson as {
  params: {
    wspolnaWojnaZaufanie: number;
    wspolnaWojnaR1MinTura: number;
    wspolnaWojnaR2KamienMaxWojen: number;
    wspolnaWojnaGraczCooldownTur: number;
  };
}).params;

/** Parametry wspólnej wojny — czytane z gra/data/diplomacy.json (params.wspolnaWojna*). */
export const SHARED_WAR_PARAMS = {
  /** Jednorazowy przyrost Zaufania pary A↔B po akceptacji wspólnej wojny (clamp 0–100). */
  wspolnaWojnaZaufanie: JSON_PARAMS.wspolnaWojnaZaufanie,
  /** Próg R1: wojny zwykłe dopiero od tury (włącznie). */
  r1MinTura: JSON_PARAMS.wspolnaWojnaR1MinTura,
  /** Epoka Kamienia: maksymalna liczba wojen naraz na cywilizację AI (R2). */
  r2KamienMaxWojen: JSON_PARAMS.wspolnaWojnaR2KamienMaxWojen,
  /** ALLY1C: minimalna liczba tur między kolejnymi ofertami AI→gracz dla tej samej pary (A, gracz). */
  graczCooldownTur: JSON_PARAMS.wspolnaWojnaGraczCooldownTur,
} as const;

export type WspolnaWojnaPowod =
  | 'ok'
  | 'brak_wojny_A_z_X'            // A nie jest w wojnie z X — nie ma czego proponować
  | 'cel_barbarzyniec'            // X jest barbarzyńcą (to osobny mechanizm WspolnaWalkaBarbarzyncy)
  | 'cel_to_B'                    // X = B — nie można zaproponować wojny przeciw adresatowi
  | 'B_w_wojnie_z_X'              // B już walczy z X — nic do dołączenia
  | 'B_w_wojnie_z_A'              // B walczy z proponującym — odmowa
  | 'blokada_pokoju_B_X'          // B ma pokój/rozejm/NAP/sojusz z X blokujący wojnę
  | 'r1_tura'                     // R1: tura < 40 dla wojny zwykłej
  | 'r2_kamien_limit'             // R2: B w Kamieniu ma już wojnę
  | 'r2_kamien_limit_cel';        // R2: cel X w Kamieniu ma już tyle wojen, ile limit (jak evaluateInterCivWarGate)

export interface SharedWarProposalCtx {
  /** Proponujący A jest w wojnie z X. */
  aAtWarWithX: boolean;
  /** B jest w wojnie z X. */
  bAtWarWithX: boolean;
  /** B jest w wojnie z A. */
  bAtWarWithA: boolean;
  /** Czy X jest barbarzyńcą / rebeliantem. */
  xIsBarbarian: boolean;
  /** Czy X to ten sam podmiot co B. */
  xIsB: boolean;
  /** Pokój, rozejm, NAP lub sojusz między B a X blokujący wypowiedzenie wojny. */
  bXBlockingPact: boolean;
  /** Bieżąca tura. */
  turn: number;
  /** Czy wojna jest wojną epoki (Brąz/Żelazo) — omija R1. */
  eraForcedWar: boolean;
  /** Czy B jest cywilizacją AI w Epoce Kamienia. */
  bIsAiInStoneAge: boolean;
  /** Liczba aktywnych wojen B (przed dołączeniem do X). */
  bActiveWarCount: number;
  /** Czy X jest cywilizacją AI w Epoce Kamienia (R2 dla celu, jak w evaluateInterCivWarGate). Domyślnie false. */
  xIsAiInStoneAge?: boolean;
  /** Liczba aktywnych wojen X (przed wypowiedzeniem B). Domyślnie 0. */
  xActiveWarCount?: number;
}

/** Może A w ogóle złożyć propozycję wspólnej wojny przeciw X wobec B? (warunki wstępne) */
export function canProposeSharedWar(ctx: SharedWarProposalCtx): WspolnaWojnaPowod {
  if (!ctx.aAtWarWithX) return 'brak_wojny_A_z_X';
  if (ctx.xIsBarbarian) return 'cel_barbarzyniec';
  if (ctx.xIsB) return 'cel_to_B';
  return 'ok';
}

/**
 * Decyzja B po propozycji (Q117=A): akceptacja PRAWIE ZAWSZE; odmowa tylko przy twardych
 * przeszkodach. Zwraca 'ok' gdy B przyjmuje (wojna B↔X zostanie zadeklarowana przez
 * standardowy kanał), w przeciwnym razie powód odmowy.
 */
export function evaluateSharedWarAcceptance(ctx: SharedWarProposalCtx): WspolnaWojnaPowod {
  const pre = canProposeSharedWar(ctx);
  if (pre !== 'ok') return pre;
  if (ctx.bAtWarWithX) return 'B_w_wojnie_z_X';
  if (ctx.bAtWarWithA) return 'B_w_wojnie_z_A';
  if (ctx.bXBlockingPact) return 'blokada_pokoju_B_X';
  if (!ctx.eraForcedWar && ctx.turn < SHARED_WAR_PARAMS.r1MinTura) return 'r1_tura';
  if (ctx.bIsAiInStoneAge && ctx.bActiveWarCount >= SHARED_WAR_PARAMS.r2KamienMaxWojen) {
    return 'r2_kamien_limit';
  }
  if (ctx.xIsAiInStoneAge && (ctx.xActiveWarCount ?? 0) >= SHARED_WAR_PARAMS.r2KamienMaxWojen) {
    return 'r2_kamien_limit_cel';
  }
  return 'ok';
}

/**
 * Klucz epizodu wspólnej wojny: para (nieuporządkowana) + cel X + tura akceptacji (początek
 * epizodu). Wspólna wojna może powstać tylko, gdy B nie walczy z X (warunek wstępny), więc każda
 * akceptacja to NOWY epizod i dostaje nową premię; dwukrotne przyznanie w tym samym epizodzie
 * jest blokowane przez zapisany klucz.
 */
export function sharedWarEpisodeKey(a: number, b: number, x: number, startTurn: number): string {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  return `${lo}-${hi}-x${x}-t${startTurn}`;
}

/** Stan epizodów zapisywany w save (opcjonalne pole `sharedWarGranted`). */
let _grantedEpisodes: string[] = [];

/** Eksport do zapisu. */
export function exportSharedWarEpisodes(): string[] {
  return _grantedEpisodes.slice();
}

/** Import z zapisu; brak/zły format = pusty stan (stare zapisy ładują się bez zmian). */
export function importSharedWarEpisodes(raw: unknown): void {
  _grantedEpisodes = Array.isArray(raw) ? raw.filter((k): k is string => typeof k === 'string') : [];
}

/** ALLY1C r3: tura ostatniej oferty „wspólna wojna" AI→gracz, klucz = id komputera A (cooldown na parę
 * A–gracz). Zapisywane w save (opcjonalne pole `sharedWarOfferLastTurn`) — wczytanie nie zeruje cooldownu. */
let _offerLastTurn: Record<string, number> = {};

export function exportSharedWarOfferLastTurn(): Record<string, number> {
  return { ..._offerLastTurn };
}

/** Import z zapisu; brak/zły format = pusty stan (stare zapisy ładują się bez zmian). */
export function importSharedWarOfferLastTurn(raw: unknown): void {
  const next: Record<string, number> = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (/^\d+$/.test(k) && typeof v === 'number' && Number.isFinite(v)) next[k] = v;
    }
  }
  _offerLastTurn = next;
}

export function getSharedWarOfferLastTurn(a: number): number | undefined {
  return _offerLastTurn[String(a)];
}

export function setSharedWarOfferLastTurn(a: number, turn: number): void {
  _offerLastTurn[String(a)] = turn;
}

/** Reset stanu cooldownu (nowa gra / wczytanie) — ten sam moment co resetSharedEnemyWarSince. */
export function resetSharedWarOfferLastTurn(): void {
  _offerLastTurn = {};
}

/** Stan epizodów w pamięci (dla wywołującego, który nie chce globalnego stanu). */
export function getSharedWarEpisodeState(): SharedWarEpisodeState {
  return { granted: _grantedEpisodes };
}

export interface SharedWarEpisodeState {
  /** Klucze epizodów, w których premia już została przyznana. */
  readonly granted: readonly string[];
}

/**
 * Przyznaje jednorazową premię Zaufania za akceptację wspólnej wojny. Idempotentne: drugi
 * wywołany epizod tego samego klucza NIE daje ponownie premii (brak podwójnej premii).
 */
export function grantSharedWarTrust(
  trust: number,
  episodes: SharedWarEpisodeState,
  a: number,
  b: number,
  x: number,
  startTurn: number,
): { trust: number; episodes: SharedWarEpisodeState; granted: boolean } {
  const key = sharedWarEpisodeKey(a, b, x, startTurn);
  if (episodes.granted.includes(key)) {
    return { trust, episodes, granted: false };
  }
  const next = Math.max(0, Math.min(100, trust + SHARED_WAR_PARAMS.wspolnaWojnaZaufanie));
  return { trust: next, episodes: { granted: [...episodes.granted, key] }, granted: true };
}

/**
 * Rdzeń sojuszu na czas wspólnej wojny (Q118=A): Zaufanie ≥ progSojuszZaufanie wymagane nadal,
 * wymóg Relacji ZNIESIONY dla aktywnej wspólnej wojny tej pary.
 */
export function allianceCoreMetDuringSharedWar(
  trust: number,
  progSojuszZaufanie: number,
  sharedWarActive: boolean,
  relation: number,
  progSojuszRelacja: number,
): boolean {
  if (trust < progSojuszZaufanie) return false;
  if (sharedWarActive) return true;
  return relation >= progSojuszRelacja;
}

/**
 * ALLY1A krok A: czy między A i B trwa AKTYWNA wspólna wojna? Źródło prawdy = jawny stan epizodów
 * (klucze `lo-hi-x<X>-t<tura>`, zapisywane w save jako `sharedWarGranted`) + faktyczny stan wojny:
 * epizod trwa, dopóki OBIE strony nadal są w wojnie z tym samym X. Po zakończeniu wojny (pokój /
 * rozejm / eliminacja X) zwykłe progi sojuszu wracają. Nie wymaga nowego pola w save.
 */
export function isSharedWarActiveForPair(
  a: number,
  b: number,
  granted: readonly string[],
  atWar: (owner: number, other: number) => boolean,
): boolean {
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const prefix = `${lo}-${hi}-x`;
  for (const key of granted) {
    if (!key.startsWith(prefix)) continue;
    const m = /^-?\d+--?\d+-x(-?\d+)-t\d+$/.exec(key);
    if (!m) continue;
    const x = Number(m[1]);
    if (atWar(a, x) && atWar(b, x)) return true;
  }
  return false;
}

/**
 * ALLY1A r5 (zarzut 1): usuwa z epizodów te, których wspólna wojna się ZAKOŃCZYŁA (para przestała
 * być w wojnie z X). Bez tego stary klucz po pokoju i późniejszym NIEZALEŻNYM wypowiedzeniu wojny X
 * przez obie strony znosiłby wymóg Relacji bez nowej zaakceptowanej propozycji. Zwraca nową listę
 * (czysta funkcja); wywoływana przy każdej turze (runAiAiSharedWarProposals) i przy zapytaniu o stan.
 */
export function pruneEndedSharedWarEpisodes(
  granted: readonly string[],
  atWar: (owner: number, other: number) => boolean,
): string[] {
  return granted.filter(key => {
    const m = /^(-?\d+)-(-?\d+)-x(-?\d+)-t\d+$/.exec(key);
    if (!m) return false;
    const a = Number(m[1]);
    const b = Number(m[2]);
    const x = Number(m[3]);
    return atWar(a, x) && atWar(b, x);
  });
}

/** Usuwa zakończone epizody z aktualnego stanu (wywoływane przez silnik co turę). */
export function pruneSharedWarEpisodesInPlace(atWar: (owner: number, other: number) => boolean): void {
  const kept = pruneEndedSharedWarEpisodes(_grantedEpisodes, atWar);
  if (_episodeEndedHook) {
    for (const key of _grantedEpisodes) if (!kept.includes(key)) _episodeEndedHook(key);
  }
  _grantedEpisodes = kept;
}

/**
 * R-WEB-DIPLO-AI-SHARED-WAR-MEMORY-Q1: haczyk wołany dla każdego epizodu, który właśnie się
 * zakończył (klucz `lo-hi-x<X>-t<startTura>`). Silnik (main.ts) zapisuje tu pamięć wspólnej wojny.
 */
let _episodeEndedHook: ((key: string) => void) | null = null;

export function setSharedWarEpisodeEndedHook(fn: ((key: string) => void) | null): void {
  _episodeEndedHook = fn;
}

/** Wyciąga turę startu z klucza epizodu (null, gdy klucz niepoprawny). */
export function sharedWarEpisodeStartTurn(key: string): number | null {
  const m = /-t(-?\d+)$/.exec(key);
  return m ? Number(m[1]) : null;
}

/** Dostawca stanu wojny (rejestrowany przez silnik, main.ts); null = brak silnika (testy czystych funkcji). */
let _warProvider: ((owner: number, other: number) => boolean) | null = null;

export function setSharedWarWarProvider(fn: ((owner: number, other: number) => boolean) | null): void {
  _warProvider = fn;
}

/** Czy trwa wspólna wojna pary A–B wg stanu epizodów i dostawcy wojny silnika? */
export function isSharedWarActiveBetween(a: number, b: number): boolean {
  if (!_warProvider) return false;
  pruneSharedWarEpisodesInPlace(_warProvider);
  return isSharedWarActiveForPair(a, b, _grantedEpisodes, _warProvider);
}

/**
 * ALLY1D: ulga wspolnego wroga dla trwajacej wspolnej wojny pary (stan wojny z dostawcy silnika).
 * Brak dostawcy (testy czystych funkcji) = zerowa ulga.
 */
export function sharedEnemyReliefForPair(a: number, b: number, currentTurn: number): SharedEnemyRelief {
  if (!_warProvider) return NO_SHARED_ENEMY_RELIEF;
  return sharedEnemyReliefBetween(a, b, currentTurn, _warProvider);
}

/**
 * ALLY1C: kanał AI→gracz. Czy cywilizacja A może zaproponować GRACZOWI (B) wspólną wojnę przeciw X?
 * Warunki te same co dla AI→AI (`canProposeSharedWar`), plus: gracz nie może już walczyć z X
 * (wtedy nic nie ma do dołączenia) oraz częstość — nie częściej niż raz na `graczCooldownTur` tur
 * dla tej pary. `lastOfferTurn` = tura ostatniej oferty tej pary (undefined = brak oferty).
 */
export function evaluateSharedWarOfferToPlayer(
  ctx: SharedWarProposalCtx,
  lastOfferTurn: number | undefined,
): WspolnaWojnaPowod | 'czestosc_oferty' {
  const pre = canProposeSharedWar(ctx);
  if (pre !== 'ok') return pre;
  if (ctx.bAtWarWithX) return 'B_w_wojnie_z_X';
  if (ctx.bAtWarWithA) return 'B_w_wojnie_z_A';
  // Oferta z tury późniejszej niż bieżąca pochodzi z innej gry (nowa gra zaczyna od tury 1) — nie blokuje.
  if (
    lastOfferTurn !== undefined && lastOfferTurn <= ctx.turn
    && ctx.turn - lastOfferTurn < SHARED_WAR_PARAMS.graczCooldownTur
  ) {
    return 'czestosc_oferty';
  }
  return 'ok';
}

/**
 * ALLY1C (KROK 2, gracz→AI): tekst odmowy dla gracza, gdy cywilizacja A nie zgadza się na wspólną wojnę.
 * `aLabel` = nazwa proponującego (A), `xLabel` = nazwa wspólnego wroga (X). Zero żargonu.
 * Dla 'ok' zwraca pusty napis (brak odmowy).
 */
export function sharedWarRefusalText(reason: WspolnaWojnaPowod | 'czestosc_oferty', aLabel: string, xLabel: string): string {
  switch (reason) {
    case 'ok': return '';
    case 'brak_wojny_A_z_X': return `${aLabel} nie prowadzi już wojny z ${xLabel} — nie ma czego dołączać.`;
    case 'cel_barbarzyniec': return `Wspólnej wojny nie da się ogłosić przeciw barbarzyńcom (${xLabel}).`;
    case 'cel_to_B': return `${aLabel} nie może proponować wojny przeciw tobie.`;
    case 'B_w_wojnie_z_X': return `Już walczysz z ${xLabel} — nic do dołączenia.`;
    case 'B_w_wojnie_z_A': return `${aLabel} walczy z tobą — nie zgodzi się na wspólną wojnę.`;
    case 'blokada_pokoju_B_X': return `Masz z ${xLabel} pokój, rozejm, pakt lub sojusz, który blokuje wypowiedzenie wojny.`;
    case 'r1_tura': return 'Wspólna wojna jest możliwa dopiero od 40. tury.';
    case 'r2_kamien_limit': return 'W Epoce Kamienia możesz prowadzić najwyżej jedną wojnę naraz.';
    case 'r2_kamien_limit_cel': return `${xLabel} prowadzi już najwyższą dozwoloną w Epoce Kamienia liczbę wojen.`;
    case 'czestosc_oferty': return `${aLabel} niedawno proponowało już wspólną wojnę — spróbuj później.`;
    default: return `${aLabel} odmawia wspólnej wojny przeciw ${xLabel}.`;
  }
}

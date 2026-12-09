/**
 * diplomacy-knife-in-back.ts — „Nóż w plecy” (R-WEB-DIPLO-ZERO-TRUST-WEAKER-AI-KNIFE-IN-BACK-Q1).
 *
 * Gdy hamulec zerowego Zaufania dojrzał, a silniejszą stroną pary jest GRACZ (mayDeclare = false),
 * słabsza cywilizacja AI nie atakuje od razu. Może jednak wypowiedzieć wojnę graczowi, gdy gracz
 * prowadzi wojnę z INNĄ cywilizacją (bez barbarzyńców). Dotyczy poziomów trudności z danych
 * oraz epoki AI od progu z danych (domyślnie Epoka Brązu). Bramki R1/R2 sprawdza wywołujący.
 *
 * Czysta funkcja: bez DOM i bez silnika gry. Parametry: data/diplomacy-knife-in-back-params.json.
 * / EN: "Knife in the back" — weaker AI declares on the player at zero trust when the player fights another civ.
 */
import knifeParamsJson from '../../data/diplomacy-knife-in-back-params.json';

export interface KnifeInBackParams {
  /** Reguła włączona (false = zachowanie sprzed tematu). */
  wlaczone: boolean;
  /** Poziomy trudności AI, dla których reguła działa. */
  poziomyTrudnosciAi: readonly string[];
  /** Minimalna epoka AI (2 = Epoka Brązu). */
  epokaMinimalnaAi: number;
}

export interface KnifeInBackInput {
  /** Poziom trudności słabszej AI (effectiveGameDifficultyForOwner). */
  difficulty: string;
  /** Epoka słabszej AI. */
  aiEra: number;
  /** Liczba aktywnych wojen gracza z INNYMI cywilizacjami (bez barbarzyńców, bez tej AI). */
  playerWarsWithOthers: number;
  /** Czy silniejszą stroną pary jest gracz (warunek wejścia reguły). */
  playerStronger: boolean;
  /** Czy licznik zerowego Zaufania dojrzał do progu N tur. */
  counterMature: boolean;
}

export interface KnifeInBackDecision {
  allowed: boolean;
  /** Kod powodu — do testów i logów; tekst dla gracza buduje wywołujący. */
  reason: 'off' | 'not-player-stronger' | 'counter-immature' | 'difficulty' | 'era' | 'no-player-war' | 'ok';
}

export const DEFAULT_KNIFE_IN_BACK_PARAMS: KnifeInBackParams = {
  wlaczone: knifeParamsJson.wlaczone,
  poziomyTrudnosciAi: knifeParamsJson.poziomyTrudnosciAi,
  epokaMinimalnaAi: knifeParamsJson.epokaMinimalnaAi,
};

/** Decyzja: czy słabsza AI może wypowiedzieć wojnę graczowi („nóż w plecy”). */
export function decideKnifeInBack(
  input: KnifeInBackInput,
  params: KnifeInBackParams = DEFAULT_KNIFE_IN_BACK_PARAMS,
): KnifeInBackDecision {
  if (!params.wlaczone) return { allowed: false, reason: 'off' };
  if (!input.playerStronger) return { allowed: false, reason: 'not-player-stronger' };
  if (!input.counterMature) return { allowed: false, reason: 'counter-immature' };
  if (!params.poziomyTrudnosciAi.includes(input.difficulty)) return { allowed: false, reason: 'difficulty' };
  if (input.aiEra < params.epokaMinimalnaAi) return { allowed: false, reason: 'era' };
  if (input.playerWarsWithOthers <= 0) return { allowed: false, reason: 'no-player-war' };
  return { allowed: true, reason: 'ok' };
}

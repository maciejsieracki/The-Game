/**
 * R46 Pomoc w wojnie — wspólna wycena pomocy w konkretnej, już trwającej wojnie.
 * Czyste reguły; main.ts dostarcza faktyczny czas do wymuszonego pokoju dla pary wojennej
 * i nadal odpowiada za bramki legalności wypowiedzenia/dołączenia.
 */

export const WAR_HELP_MAX_TURNS = 40;
export const WAR_HELP_MAX_PN = 300;

/** Wartość pomocy jest taka sama dla strony ofensywnej i obronnej. */
export function warHelpValuePn(remainingTurnsToForcedPeace: number): number {
  const turns = Number.isFinite(remainingTurnsToForcedPeace)
    ? Math.min(WAR_HELP_MAX_TURNS, Math.max(0, remainingTurnsToForcedPeace))
    : 0;
  // Konwencja PW: Math.round, jak w diplomacy-value-catalog.ts.
  return Math.round(WAR_HELP_MAX_PN * turns / WAR_HELP_MAX_TURNS);
}

export type WarHelpBlockReason =
  | 'nie_sojusznik'
  | 'wojna_nieaktywna'
  | 'pomagajacy_juz_walczy_z_celem'
  | 'blokada_wypowiedzenia'
  | 'blokada_pokoju'
  | 'brak_celu';

/**
 * Walidacja semantyczna przed wywołaniem istniejącej bramki deklaracji wojny.
 * Nie zastępuje `isPeaceLockedBetween`, `playerMayDeclareWarOn` ani limitów wojny.
 */
export function warHelpBlockReason(input: {
  hasAlliance: boolean;
  warIsActive: boolean;
  targetOwnerId: number | null | undefined;
  helperOwnerId: number;
  beneficiaryOwnerId: number;
  helperAlreadyAtWarWithTarget: boolean;
  warDeclarationAllowed: boolean;
  peaceLocked: boolean;
}): WarHelpBlockReason | null {
  if (!input.hasAlliance) return 'nie_sojusznik';
  if (typeof input.targetOwnerId !== 'number' || !Number.isInteger(input.targetOwnerId)
    || input.targetOwnerId === input.helperOwnerId
    || input.targetOwnerId === input.beneficiaryOwnerId) return 'brak_celu';
  if (!input.warIsActive) return 'wojna_nieaktywna';
  if (input.helperAlreadyAtWarWithTarget) return 'pomagajacy_juz_walczy_z_celem';
  if (!input.warDeclarationAllowed) return 'blokada_wypowiedzenia';
  if (input.peaceLocked) return 'blokada_pokoju';
  return null;
}

/** Shared proposal gate for either negotiation direction; the payer is always the war beneficiary. */
export function evaluateWarHelpTerms(input: {
  eligibility: Parameters<typeof warHelpBlockReason>[0];
  targetOwnerId: number;
  payerOwnerId: number;
  proposerOwnerId: number;
  givePn: number;
  receivePn: number;
  minimumBenefitPn: number;
  payerOffersItems: boolean;
}): { accepted: boolean; pwBalance: number; reason: string } {
  const block = warHelpBlockReason(input.eligibility);
  if (block || input.targetOwnerId !== input.eligibility.targetOwnerId) {
    return { accepted: false, pwBalance: -1, reason: 'Pomoc w wojnie nie jest już legalna — warunki się zmieniły' };
  }
  if (!Number.isInteger(input.payerOwnerId) || input.payerOwnerId !== input.eligibility.beneficiaryOwnerId) {
    return { accepted: false, pwBalance: -1, reason: 'Nieprawidłowa strona płacąca za pomoc' };
  }
  if (!input.payerOffersItems) {
    return { accepted: false, pwBalance: -1, reason: 'Pomoc wymaga rzeczywistej korzyści w koszyku negocjacji' };
  }
  const paidPn = input.payerOwnerId === input.proposerOwnerId ? input.givePn : input.receivePn;
  const pwBalance = paidPn - input.minimumBenefitPn;
  if (pwBalance < 0) {
    return { accepted: false, pwBalance, reason: `Pomoc wymaga korzyści ≥ ${input.minimumBenefitPn} PW` };
  }
  return { accepted: true, pwBalance, reason: 'Warunki pomocy w wojnie spełnione' };
}

/** Po skutecznym dołączeniu beneficjent ufa dołączającemu na poziomie 100. */
export function trustAfterWarHelp(): 100 {
  return 100;
}

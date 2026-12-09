/**
 * war-declaration-credibility-plan.ts — czysty plan kar Wiarygodności przy deklaracji wojny
 * (wyciągnięty z main.ts chargeWarDeclarationCredibility, ALLY1B r3 — zarzut FC nr 6).
 *
 * Reguła ALLY1B (Q114=B): sojusznik, który wchodzi do wojny z obowiązku SOJUSZU PEŁNEGO, robi to
 * BEZ kary Wiarygodności: brak zdarzeń N2 (zerwanie paktu/sojuszu/rozejmu), brak wpisu
 * `ostatniePrzewinienieWobecNas` (nie otwiera odwetu wobec sojusznika), brak N1 przy pierwszym ataku
 * (n1Zastosowany=true). Zwykłe wypowiedzenie i obowiązek sojuszu obronnego zachowują dotychczasową
 * logikę. Pomoc sojusznikowi (+P5) jest w joinAllyToWar i nie podlega temu planowi.
 */

export type CredibilityN2Event = 'zlamanie_paktu_sojusz' | 'zlamanie_paktu_nap';

export interface DeclarationCredibilityInput {
  /** isCredibilityRetaliation (odwet w oknie — brak wpisu przewinienia i brak N2). */
  retaliation: boolean;
  /** Obowiązek obronny (mustDeclareWarOn === attackerId) — brak N2 za zerwanie traktatu z agresorem. */
  skipN2AllianceDefense: boolean;
  /** ALLY1B: wejście automatyczne z sojuszu pełnego — pełny brak kary. */
  bezKary: boolean;
  hasAlliance: boolean;
  hasNap: boolean;
  /** Okno rozejmu (isTruceWindowBreach). */
  truceBreach: boolean;
}

export interface DeclarationCredibilityPlan {
  /** Zdarzenie N2 za zerwany traktat z celem (null = brak). */
  n2Event: CredibilityN2Event | null;
  /** Dodatkowe zdarzenie N2 za wypowiedzenie w oknie rozejmu. */
  truceBreachEvent: boolean;
  /** Zapisać `ostatniePrzewinienieWobecNas` (wypowiedzenie bez ostrzeżenia). */
  markOffense: boolean;
  /** Wartość początkowa `n1Zastosowany` po deklaracji. */
  n1Zastosowany: boolean;
  /** Zwracana wartość (truceBreach) — zachowanie dotychczasowe. */
  truceBreachResult: boolean;
}

export function planDeclarationCredibility(inp: DeclarationCredibilityInput): DeclarationCredibilityPlan {
  if (inp.bezKary) {
    return {
      n2Event: null,
      truceBreachEvent: false,
      markOffense: false,
      n1Zastosowany: true,
      truceBreachResult: inp.truceBreach,
    };
  }
  const skipN2 = inp.retaliation || inp.skipN2AllianceDefense;
  let n2Event: CredibilityN2Event | null = null;
  let truceBreachEvent = false;
  if (!skipN2) {
    if (inp.hasAlliance) n2Event = 'zlamanie_paktu_sojusz';
    else if (inp.hasNap) n2Event = 'zlamanie_paktu_nap';
    truceBreachEvent = inp.truceBreach;
  }
  return {
    n2Event,
    truceBreachEvent,
    markOffense: !inp.retaliation,
    n1Zastosowany: false,
    truceBreachResult: inp.truceBreach,
  };
}

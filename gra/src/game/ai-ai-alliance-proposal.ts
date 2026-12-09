import type { SharedEnemyRelief } from './diplomacy-shared-enemy-relief';
/**
 * R-WEB-DIPLO-AI-ALLIANCES-STAGE1B-AI-FULL-ALLIANCES-AUTOJOIN-Q1 — CZĘŚĆ 1 (ALLY1B).
 *
 * Ścieżka wykonawcza komendy `zaproponuj_sojusz` AI→AI. Dotąd komenda generowana przez ai.ts
 * (priorytet 5) dla partnera-AI była w pętli komend main.ts pomijana po cichu (żadna gałąź).
 * Ten moduł jest CZYSTĄ decyzją (bez DOM, bez stanu gry): ocenia propozycję tymi samymi regułami
 * co tor sojuszy AI↔AI (E1 evaluateTreatyOffer, rdzeń allianceCoreMet przez `wspolnaWojnaAktywna`),
 * plus bramki stanu (wojna, rozejm, istniejący sojusz, limit sojuszy). Zawarcie traktatu robi
 * main.ts (addTreaty + syncRelationFromDeals), tą samą końcówką co tickAiAiAllianceRequests.
 *
 * Kolejność bramek (stała, deterministyczna):
 *  1. wojna pary → odmowa ('wojna');
 *  2. rozejm pary → odmowa ('rozejm');
 *  3. istniejący sojusz pary → odmowa ('juz_sojusz');
 *  4. limit sojuszy obu stron (wołający liczy przez ai-ai-alliance-limit.ts) → odmowa ('limit_sojuszy');
 *  5. E1 evaluateTreatyOffer (sojusz_pelny / sojusz_defensywny) → akceptacja lub odmowa ('odmowa_e1').
 */
import {
  evaluateTreatyOffer,
  type AiAiTreatyAction,
  type AiAiTreatyEvalResult,
  type AiAiTreatySide,
  type AiAiWarStatus,
} from './ai-ai-treaty-evaluate';

export interface AiAiAllianceProposalInput {
  proposer: AiAiTreatySide;
  target: AiAiTreatySide;
  /** Rodzaj sojuszu z komendy (`allianceKind`); brak = defensywny (bezpieczniejsza wartość). */
  allianceKind?: 'defensywny' | 'pelny';
  relacja: number;
  zaufanie: number;
  /** willingnessAlly celu wobec proponenta (wejście E1, liczy wołający). */
  willingness: number;
  warStatus: AiAiWarStatus;
  hasRozejm: boolean;
  hasAlliance: boolean;
  /** Czy limit sojuszy obu stron pozwala (wołający: aiAiAllianceLimitPozwala). */
  limitPozwala: boolean;
  sharesBorder: boolean;
  hasNap: boolean;
  wspolnaWojnaAktywna?: boolean;
  /** ALLY1D: ulga wspólnego wroga dla trwającej wspólnej wojny pary (0 = brak). */
  enemyRelief?: SharedEnemyRelief;
}

export type AiAiAllianceProposalPowod =
  | 'akceptacja'
  | 'wojna'
  | 'rozejm'
  | 'juz_sojusz'
  | 'limit_sojuszy'
  | 'odmowa_e1';

export interface AiAiAllianceProposalResult {
  accept: boolean;
  powod: AiAiAllianceProposalPowod;
  /** Wynik E1 (tylko gdy bramki stanu przepuściły propozycję). */
  eval: AiAiTreatyEvalResult | null;
}

/** Akcja E1 dla rodzaju sojuszu z komendy. */
export function aiAiAllianceActionFor(kind: 'defensywny' | 'pelny' | undefined): AiAiTreatyAction {
  return kind === 'pelny' ? 'sojusz_pelny' : 'sojusz_defensywny';
}

/** Czysta decyzja o propozycji sojuszu AI→AI (zob. kolejność bramek w nagłówku). */
export function decideAiAiAllianceProposal(inp: AiAiAllianceProposalInput): AiAiAllianceProposalResult {
  if (inp.warStatus === 'wojna') return { accept: false, powod: 'wojna', eval: null };
  if (inp.hasRozejm) return { accept: false, powod: 'rozejm', eval: null };
  if (inp.hasAlliance) return { accept: false, powod: 'juz_sojusz', eval: null };
  if (!inp.limitPozwala) return { accept: false, powod: 'limit_sojuszy', eval: null };
  const ev = evaluateTreatyOffer({
    actionId: aiAiAllianceActionFor(inp.allianceKind),
    proposer: inp.proposer,
    target: inp.target,
    relacja: inp.relacja,
    zaufanie: inp.zaufanie,
    willingness: inp.willingness,
    warStatus: inp.warStatus,
    hasNap: inp.hasNap,
    hasAlliance: inp.hasAlliance,
    sharesBorder: inp.sharesBorder,
    wspolnaWojnaAktywna: inp.wspolnaWojnaAktywna === true,
    enemyRelief: inp.enemyRelief,
  });
  if (ev.accept) return { accept: true, powod: 'akceptacja', eval: ev };
  return { accept: false, powod: 'odmowa_e1', eval: ev };
}

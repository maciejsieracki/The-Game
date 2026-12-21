import { epochGateMet, epochTierGateMet, researchGatesMet, type ResearchBuildingGate } from './webpin/gra/src/game/research';
type LegacyArchetypeMods = unknown;
/**
 * Minimal tech definition shape expected by chooseAIResearch.
 * Compatible with both TechDef (loader.ts) and ResearchTechDef (research.ts).
 */
export interface AITechDef {
  Technologia: string;
  Epoka?: string | null;
  Poziom?: number | null;
  'Wymaga (prereq)'?: string | null;
  'Koszt nauki'?: number | null;
  'Odblokowuje budynek'?: string | null;
}

/**
 * Options for chooseAIResearch.
 * All fields are optional to keep the call site clean.
 */
export interface AIResearchOpts {
  /** Deprecated legacy compatibility input; intentionally ignored. */
  mods?: LegacyArchetypeMods;
  /**
   * Number of cities the AI currently owns (for phase detection).
   * earlyPhase = myCitiesCount < 3 (default 1 = early).
   */
  myCitiesCount?: number;
  /**
   * True when an enemy is within threat range of an AI city.
   * Boosts military techs. Default false.
   */
  underThreat?: boolean;
  /**
   * Already-built building ids across ALL cities (union).
   * Used to deprioritize techs whose buildings are already present.
   */
  allBuiltBuildings?: string[];
  /** Full tech table — required for epoch/tier gating (Zasady 1+2). */
  techData?: readonly AITechDef[];
  /** Building/improvement gates — same contract as gracz (researchGatesMet). */
  researchGate?: ResearchBuildingGate;
}

/**
 * Splits a prereq expression ("Kolo + Brazownictwo", "—", "-", null) into names.
 * Kept local (duplicates research.ts parsePrerequisites) to avoid cross-imports.
 */
function parsePrereqs(wyrazenie: string | null | undefined): string[] {
  if (!wyrazenie) return [];
  const t = wyrazenie.trim();
  if (!t || t === '-' || t === '—' || t === '–' || t.toLowerCase() === 'brak') return [];
  return t.split('+').map(s => s.trim()).filter(s => s.length > 0);
}

/**
 * Scores a tech for AI research priority.
 *
 * Heuristic (Spec-AI §5):
 *   - Base score by strategic need (buildings the tech unlocks + phase/threat)
 *   - Lower cost = slight tie-breaker bonus (prefer cheaper / faster techs)
 *
 * Returns a numeric score; higher = higher priority.
 * Returns -Infinity when the tech should never be chosen (already done, prereqs unmet, etc.).
 */
function scoreTech(
  tech: AITechDef,
  ukonczone: Set<string>,
  opts: AIResearchOpts,
): number {
  // Already researched -- ineligible
  if (ukonczone.has(tech.Technologia)) return -Infinity;

  // Prereqs must all be done
  const prereqs = parsePrereqs(tech['Wymaga (prereq)']);
  if (!prereqs.every(p => ukonczone.has(p))) return -Infinity;

  const techData = opts.techData;
  if (techData) {
    if (!epochGateMet(tech, techData, ukonczone)) return -Infinity;
    if (!epochTierGateMet(tech, techData, ukonczone)) return -Infinity;
  }
  if (opts.researchGate && !researchGatesMet(tech, opts.researchGate)) return -Infinity;

  const earlyPhase    = (opts.myCitiesCount ?? 1) < 3;
  const underThreat   = opts.underThreat ?? false;
  const allBuilt      = new Set(opts.allBuiltBuildings ?? []);
  const unlocks       = (tech['Odblokowuje budynek'] ?? '').toLowerCase();
  const koszt: number = typeof tech['Koszt nauki'] === 'number' && (tech['Koszt nauki'] as number) > 0
    ? (tech['Koszt nauki'] as number)
    : 10 + Math.max(0, (tech.Poziom ?? 1) - 1) * 4;

  let score = 0;

  // --- §5.1 strategic need -------------------------------------------------

  // Spichlerz/Cegielnia unlock: top priority when missing (§5.1 first branch)
  const unlocksGranary = unlocks.includes('spichlerz');
  const unlocksCegielnia = unlocks.includes('cegielnia');
  if (unlocksGranary && !allBuilt.has('spichlerz') && !allBuilt.has('Spichlerz')) score += 120;
  if (unlocksCegielnia && !allBuilt.has('cegielnia') && !allBuilt.has('Cegielnia')) score += 80;

  // Koszary / military buildings: high priority in mid/late or under threat
  const unlocksMilitary =
    unlocks.includes('koszary') ||
    unlocks.includes('jednostki bron') ||
    unlocks.includes('konnica') ||
    unlocks.includes('lucznik') ||
    unlocks.includes('huta');
  if (unlocksMilitary) {
    score += underThreat ? 100 : (earlyPhase ? 40 : 80);
  }

  // Mury (walls): P-AI-008 — major AI pod zagrożeniem nie ciągnie murów (produkcja ani badania).
  if (unlocks.includes('mury') || unlocks.includes('mury_kamienne')) {
    score += 30;
  }

  // Economy buildings (Tartak, Targowisko, Akwedukt, Biblioteka, Swiatynia...)
  const unlocksEconomy =
    unlocks.includes('tartak') ||
    unlocks.includes('targowisko') ||
    unlocks.includes('emporion') ||
    unlocks.includes('akwedukt') ||
    unlocks.includes('biblioteka') ||
    unlocks.includes('studnia') ||
    unlocks.includes('pasterstwo');
  if (unlocksEconomy) score += earlyPhase ? 50 : 70;

  // Expansion (Drogi, Rydwan, Statki/Port) helps settler movement
  const unlocksExpansion =
    unlocks.includes('drogi') ||
    unlocks.includes('rydwan') ||
    unlocks.includes('statki') ||
    unlocks.includes('port');
  if (unlocksExpansion) score += earlyPhase ? 60 : 40;

  // Farmy/Pastwisko: food is early game
  const unlocksFood =
    unlocks.includes('farm') ||
    unlocks.includes('pastwisko') ||
    unlocks.includes('pasterstw');
  if (unlocksFood) score += earlyPhase ? 55 : 25;

  // Pismo -- prereq for Biblioteka, Handel: medium value mid-game
  if (tech.Technologia === 'Pismo') score += earlyPhase ? 20 : 50;

  // Brazownictwo: key enabler (unlocks Huta + advances era)
  if (tech.Technologia === 'Brazownictwo' || tech.Technologia === 'Brązownictwo') {
    score += underThreat ? 90 : (earlyPhase ? 70 : 50);
  }

  // R-WEB-TECH-IRON-GATING-IMPL-Q1 (korekta r2): Hutnictwo żelaza nie wymienia już jednostek epoki Żelaza
  // w „Odblokowuje budynek” (odblokowuje je Sztuka wojenna), więc dawne trafienia 'konnica'/'rydwan' zniknęły
  // i Hutnictwo traciło wagę (+120). Jest kamieniem milowym do Epoki 3 i prereq Obróbki/Sztuki wojennej,
  // więc zachowujemy dokładnie dotychczasową wagę (wojsko + ekspansja), niezależną od tekstu opisu.
  if (tech.Technologia === 'Hutnictwo żelaza') {
    score += (underThreat ? 100 : (earlyPhase ? 40 : 80)) + (earlyPhase ? 60 : 40);
  }

  // Wojskowość: unlocks Koszary (important mid-game)
  if (tech.Technologia === 'Wojskowosc' || tech.Technologia === 'Wojskowość') score += underThreat ? 95 : (earlyPhase ? 35 : 75);

  // Base: any researchable tech gets a small floor so nothing is ignored
  score += 10;

  // --- Tie-breaker: prefer cheaper (faster) techs -------------------------
  score += Math.max(0, 30 - koszt);

  return score;
}

/**
 * Chooses the best technology for an AI player to research next.
 *
 * Pure function -- no side effects, no global state.
 * Compatible with Spec-AI §5 and §9 step 3.
 *
 * @param techData    All tech definitions (data.tech from GameData / tech.json)
 * @param ukonczone   Set of tech names already fully researched by this AI player
 * @param opts        Optional tuning (city count, threat flag, built buildings)
 * @returns           Tech name (Technologia) to start researching, or null when nothing available
 *
 * Engine usage (§9 step 3):
 *   if (aiResearchState.biezace === null) {
 *     const techId = chooseAIResearch(data.tech, new Set(aiResearchState.ukonczone), { mods, myCitiesCount, underThreat, allBuiltBuildings });
 *     if (techId !== null) aiResearchState = startResearch(aiResearchState, techId);
 *   }
 */
export function chooseAIResearch(
  techData: readonly AITechDef[],
  ukonczone: ReadonlySet<string> | string[],
  opts: AIResearchOpts = {},
): string | null {
  const done: Set<string> = ukonczone instanceof Set
    ? (ukonczone as Set<string>)
    : new Set(ukonczone as string[]);

  let bestScore = -Infinity;
  let bestTech: string | null = null;

  for (const tech of techData) {
    const s = scoreTech(tech, done, opts);
    if (s > bestScore) {
      bestScore = s;
      bestTech = tech.Technologia;
    }
  }

  return bestTech;
}


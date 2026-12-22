// Generator wektorow `p6_tura_ai_d_vectors/research_pool.json` (R-CLAUDE-TURA-AI-D-A-20261221).
// WYKONUJE kod weba z pinu 07d2fbd72 (bez zmian w gra/): `researchStep` (playerState.ts:375),
// `chooseAIResearch` (ai.ts:859), `difficultyScienceBonusPerTurn` (ai-difficulty-bonus.ts) oraz logike
// `runAiResearchForOwner` (main.ts:34917-34980) odtworzona doslownie (tylko ta czesc, ktora dotyka stanu
// badan: wybor + pula + researchStep). Dane: gra/data z pinu.
//   git archive 07d2fbd72 gra/src gra/data | tar -x -C webpin
//   (z katalogu tests/, po rozpakowaniu gra/src i gra/data do ./webpin) esbuild p6_tura_ai_d_research_gen.ts --bundle --platform=node --format=cjs --outfile=g.cjs && node g.cjs > p6_tura_ai_d_vectors/research_pool.json
import { researchStep, createPlayerState, type PlayerState } from './webpin/gra/src/game/playerState';
import { chooseAIResearch } from './p6_tura_ai_c_research_extract';
import { availableTechs as availableTechsRes } from './webpin/gra/src/game/playerState';
import { difficultyScienceBonusPerTurn } from './webpin/gra/src/game/ai-difficulty-bonus';
import * as fs from 'fs';
const WEB = __dirname + '/webpin/gra/data/';
const tech = JSON.parse(fs.readFileSync(WEB + 'tech.json', 'utf8')).technologie;
const blds = JSON.parse(fs.readFileSync(WEB + 'buildings.json', 'utf8'));
const aiParams = JSON.parse(fs.readFileSync(WEB + 'ai-params.json', 'utf8'));
const allIds: string[] = blds.map((b: any) => b.id);
const levelOf = (d: string) => (d === 'hard' ? 3 : d === 'easy' ? 1 : 2);
const fallbackNauka = (n: number) => (n === 1 ? 0 : n === 2 ? 1 : 2);
function bonusNauka(level: number): number {
  const e = aiParams[`trudnosc_poziom${level}_bonus_nauka`];
  return difficultyScienceBonusPerTurn(e && typeof e.wartosc === 'number' ? e.wartosc : fallbackNauka(level));
}
const scenarios: any[] = [];
for (const difficulty of ['easy', 'normal', 'hard']) for (const tempo of ['szybka', 'standardowa', 'dluga'])
for (const cities of [1, 3]) for (const income of [0, 6, 25, 90]) for (const gateMode of ['full', 'empty']) {
  const level = levelOf(difficulty);
  const builtIds = new Set<string>(gateMode === 'empty' ? [] : allIds);
  const built: string[] = gateMode === 'empty' ? [] : ['spichlerz', 'cegielnia'];
  let pool = 0;
  let done = new Set<string>();
  let badana: string | null = null;
  const turns: any[] = [];
  for (let t = 1; t <= 70; t++) {
    pool += income + bonusNauka(level);
    // --- runAiResearchForOwner (main.ts:34917) ---
    const gate = { empireBuiltIds: builtIds, buildings: blds, empireImprovementKeys: new Set<string>() } as any;
    const badanaStillValid = badana !== null && !done.has(badana)
      && availableTechsRes(tech as any, done, gate).some((x: any) => x.Technologia === badana);
    if (!badanaStillValid) {
      badana = chooseAIResearch(tech as any, done, { myCitiesCount: cities, allBuiltBuildings: built, techData: tech as any, researchGate: gate });
    }
    const st: PlayerState = {
      ...createPlayerState(), skarbiec: 0, nauka: pool, zbadane: new Set(done), badana, playerResearchTargetId: badana,
      researchQueue: [], era: 1, pieniadzMnoznik: 1, tempoGry: tempo as any, civType: 'grecy', rakietaWystrzelona: false,
    };
    const step = researchStep(st, tech as any, gate, difficulty as any);
    pool = st.nauka; badana = st.badana; done = st.zbadane;
    if (step.completed.length > 0 || t % 10 === 0) turns.push({ t, pool, badana, completed: step.completed.map(c => c.id + ':' + c.koszt + (c.awansEpoki ? ':era' : '')) });
  }
  scenarios.push({ difficulty, tempo, cities, income, gateMode, bonus: bonusNauka(level), turns });
}
console.log(JSON.stringify(scenarios));

// Generator wektorow research.json: kod weba chooseAIResearch/scoreTech (pin 07d2fbd72, ai.ts:677-880, WKLEJONY dosłownie w p6_tura_ai_c_research_extract.ts) + research.ts z pinu; dane = engine/data/tech.json i buildings.json.
// Uruchomienie: git archive 07d2fbd72 gra/src gra/data | tar -x -C webpin; esbuild p6_tura_ai_c_research_gen.ts --bundle --platform=node --format=cjs --outfile=g.cjs; node g.cjs > p6_tura_ai_c_vectors/research.json
import { chooseAIResearch } from './p6_tura_ai_c_research_extract';
import * as fs from 'fs';
const ENG = '/tmp/claude-0/s/652261097068/op-tc-wt/rust-port/engine/data/';
const tech = JSON.parse(fs.readFileSync(ENG + 'tech.json', 'utf8')).technologie;
const blds = JSON.parse(fs.readFileSync(ENG + 'buildings.json', 'utf8'));
const allIds: string[] = blds.map((b: any) => b.id);
const scenarios: any[] = [];
for (const cities of [1, 3]) for (const threat of [false, true]) for (const builtMode of ['none', 'granary']) for (const gateMode of ['off', 'full', 'empty', 'full+impr']) {
  const built = builtMode === 'none' ? [] : ['spichlerz', 'cegielnia'];
  const gate = gateMode === 'off' ? undefined : {
    empireBuiltIds: new Set(gateMode === 'empty' ? [] : allIds),
    buildings: blds,
    empireImprovementKeys: new Set(gateMode === 'full+impr' ? ['tartak', 'kopalnia_miedzi', 'farma', 'kamieniolom', 'kopalnia'] : []),
  };
  const done = new Set<string>(); const seq: string[] = [];
  for (let i = 0; i < 80; i++) {
    const t = chooseAIResearch(tech, done, { myCitiesCount: cities, underThreat: threat, allBuiltBuildings: built, techData: tech, researchGate: gate as any });
    if (t === null) break; seq.push(t); done.add(t);
  }
  scenarios.push({ cities, threat, builtMode, gateMode, seq });
}
console.log(JSON.stringify(scenarios));

// Generator wektorow `p6_tura_ai_c_vectors/resolve.json` (R-CLAUDE-TURA-AI-C-20261221).
// WYKONUJE kod weba `resolveAutoBattleByPower` z pinu 07d2fbd72 (bez zmian w gra/):
//   git archive 07d2fbd72 gra/src gra/data | tar -x -C <katalog>   # kopia pinu poza repo
//   esbuild entry.ts --bundle --platform=node --format=cjs --outfile=entry.cjs && node entry.cjs > resolve.json
// entry.ts:
//   import { resolveAutoBattleByPower } from './<katalog>/gra/src/game/auto-battle-power';
//   const cases = [[mAtk, mDef, rng], ...];   // lista w resolve.json (pola a, d, r)
//   console.log(JSON.stringify(cases.map(([a,d,r]) => { const x = resolveAutoBattleByPower({mAtk:a,mDef:d,rng:()=>r});
//     return {a,d,r,winner:x.winner,ratio:x.ratio,lossAtk:x.lossAtkPct,lossDef:x.lossDefPct,upset:!!x.upset}; })));

const path=require('path');const fs=require('fs');
const root=process.argv[2];const tag=process.argv[3];
const esbuild=require(path.join(root,'gra/node_modules/esbuild'));
const entry=path.join(root,'gra/tools/.gap-entry.ts');
fs.writeFileSync(entry,`export { generateMap } from '../src/map/generator';
export { worstMainRiverCoastMouthGapOnMass, mainRiverCoastMouthMaxGapForDims, maxMouthGapForLandSize, groupLandMassKeys, oceanConnectedWaterKeys } from '../src/map/gen-helpers';`);
const out='/tmp/claude-0/s/280692961569/scratchpad/gap-bundle-'+tag+'.cjs';
esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',target:'node18',outfile:out,logLevel:'silent',resolveExtensions:['.ts','.js','.json']});
globalThis.__RIVDBG=!!process.env.DBG;
const M=require(out);
const [typ,seed,w,h,lf]=[process.argv[4],+process.argv[5],+process.argv[6],+process.argv[7],process.argv[8]?+process.argv[8]:undefined];
const map=M.generateMap(w,h,seed,typ,{mapSizeMenuLabel:'Standardowy',landFraction:lf,worldDensity:{rivers:process.env.TIER||'high',forest:'medium',desert:'medium',relief:'medium'}});
const maxGap=M.mainRiverCoastMouthMaxGapForDims(w,h);
const ocean=M.oceanConnectedWaterKeys(map.hexes,w,h);
const masses=M.groupLandMassKeys(map.hexes).filter(m=>m.length>=8);
const rows=[];
for(const mass of masses){
  const set=new Set(mass);
  const lim=M.maxMouthGapForLandSize(mass.length,w,h);const r=M.worstMainRiverCoastMouthGapOnMass(set,map.hexes,map.riverPaths,map.riverPathKinds,w,h,ocean,lim);r.ok=r.worstGap<=lim;
  let mains=0;
  for(let i=0;i<map.riverPaths.length;i++){if(map.riverPathKinds[i]!=='main')continue;const p=map.riverPaths[i];if(p.length&&set.has(p[0].q+','+p[0].r))mains++;}
  let shorts=0;for(let i=0;i<map.riverPaths.length;i++){if(map.riverPathKinds[i]!=='short')continue;const p=map.riverPaths[i];if(p.length&&p.some(c=>set.has(c.q+','+c.r)))shorts++;}rows.push({size:mass.length,mains,shorts,lim,ok:r.ok,worst:r.worstGap});
}
rows.sort((a,b)=>a.size-b.size);
console.log(tag,'maxGap',maxGap,'masses',rows.length,'bad',rows.filter(r=>!r.ok).length);
for(const r of rows) if(!r.ok) console.log(JSON.stringify(r));
const c={};for(const k of map.riverPathKinds)c[k]=(c[k]||0)+1;console.log('final',JSON.stringify(c));

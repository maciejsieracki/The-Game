const path=require('path');const fs=require('fs');
const root=process.argv[2];
const esbuild=require('/home/user/The-Game/.claude/worktrees/wf_99f20bd3-7a8-1/gra/node_modules/esbuild');
const entry=path.join(root,'gra/.pshape-entry.ts');
fs.writeFileSync(entry,`export { generujSwiat } from './src/map/generator';\nexport { groupLandMassKeys } from './src/map/gen-helpers';\nexport { isWaterTerrain } from './src/units/setup';`);
const out='/tmp/claude-0/s/280692961569/scratchpad/pshape-bundle-'+path.basename(root)+'.cjs';
esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',target:'node18',outfile:out,logLevel:'silent',resolveExtensions:['.ts','.js','.json']});
try{fs.unlinkSync(entry);}catch(e){}
const M=require(out);
const DIRS=[[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]];
const oi=console.info,ow=console.warn;
for(const seed of process.argv.slice(3).map(Number)){
  console.info=()=>{};console.warn=()=>{};
  const map=M.generujSwiat(seed,'standardowy','pangea',{worldDensity:{rivers:'medium',forest:'medium',desert:'medium',relief:'medium'}});
  console.info=oi;console.warn=ow;
  const hexes=map.hexes;const masses=M.groupLandMassKeys(hexes);const land=masses.flat();
  let qMin=1e9,qMax=-1e9,rMin=1e9,rMax=-1e9,coast=0;
  for(const k of land){const [q,r]=k.split(',').map(Number);qMin=Math.min(qMin,q);qMax=Math.max(qMax,q);rMin=Math.min(rMin,r);rMax=Math.max(rMax,r);
    for(const [dq,dr] of DIRS){const nh=hexes[(q+dq)+','+(r+dr)];if(!nh||M.isWaterTerrain(nh.terenBazowy)){coast++;break;}}}
  const bbox=(qMax-qMin+1)*(rMax-rMin+1);
  console.log(path.basename(root),'seed',seed,'masy',masses.length,'bboxFill',(land.length/bbox).toFixed(3),'coast/sqrtA',(coast/Math.sqrt(land.length)).toFixed(3),'land',land.length);
}

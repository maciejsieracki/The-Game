const path=require('path');const fs=require('fs');
const root=process.argv[2];
const esbuild=require('/home/user/The-Game/.claude/worktrees/wf_99f20bd3-7a8-1/gra/node_modules/esbuild');
const entry=path.join(root,'gra/tools/.r3e-entry.ts');
fs.writeFileSync(entry,`export { generujSwiat } from '../src/map/generator';`);
const out='/tmp/claude-0/s/280692961569/scratchpad/r3e-bundle.cjs';
esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',target:'node18',outfile:out,logLevel:'silent',resolveExtensions:['.ts','.js','.json']});
try{fs.unlinkSync(entry);}catch(e){}
const M=require(out);
const oi=console.info,ow=console.warn;
const hexDist=(a,b)=>Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs((a.q+a.r)-(b.q+b.r)));
for(const typ of (process.env.TYPES||'kontynenty,wyspy,pangea').split(',')){for(const seed of (process.env.SEEDS||'42,7,123').split(',').map(Number)){
  console.info=()=>{};console.warn=()=>{};
  const map=M.generujSwiat(seed,'standardowy',typ,{worldDensity:{rivers:'high',forest:'medium',desert:'medium',relief:'medium'}});
  console.info=oi;console.warn=ow;
  const paths=map.riverPaths,kinds=map.riverPathKinds;
  const startsOn=(c,p)=>c.length>0&&p.some(x=>x.q===c[0].q&&x.r===c[0].r);
  let n=0,viol=0;
  paths.forEach((p,i)=>{const k=kinds[i];if((k!=='medium'&&k!=='tributary')||!p.length)return;n++;
    const pk=k==='medium'?'main':'medium';const allowed=new Set([i]);
    paths.forEach((q,j)=>{if(j===i)return;if(kinds[j]===pk&&startsOn(p,q))allowed.add(j);if(k==='medium'&&kinds[j]==='tributary'&&startsOn(q,p))allowed.add(j);});
    const src=p[p.length-1];
    paths.forEach((q,j)=>{if(allowed.has(j))return;const hit=q.find(c=>hexDist(c,src)<=1);if(hit){viol++;console.log('VIOL',typ,seed,k,'idx',i,'len',p.length,'src',src.q+','+src.r,'start',p[0].q+','+p[0].r,'vs',kinds[j],'idx',j,'cell',hit.q+','+hit.r,'len',q.length);}});
  });
  console.log(typ,seed,'branches',n,'viol',viol);
}}

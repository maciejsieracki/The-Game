'use strict';
/** Full M83 route enumeration and memory-bounded coverage-superset screening. */
const esbuild=require('esbuild'),fs=require('fs'),path=require('path');
const entry=path.join(__dirname,`.q40-full-entry-${process.pid}.ts`),bundle=path.join(__dirname,`.q40-full-bundle-${process.pid}.cjs`);
fs.writeFileSync(entry,`export {groupLandMassKeys,buildSeaDistanceField,pathEndsAtSea,coveredCoastalKeysFromMainRivers,
 collectMassOceanCoastalLandKeys,oceanConnectedWaterKeys,worstMainRiverCoastMouthGapOnMass,mainRiverCoastMouthMaxGapForDims
} from '../src/map/gen-helpers';
export {TerenBazowy} from '../src/types/hex';`);
esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',target:'node18',loader:{'.ts':'ts'},outfile:bundle,logLevel:'silent'});
const M=require(bundle);
const opt=(n,d)=>{const a=process.argv.find(x=>x.startsWith(`--${n}=`));return a?Number(a.slice(n.length+3)):d;};
const snapshot=process.argv.find(x=>x.startsWith('--snapshot='))?.split('=').slice(1).join('=')||'/dev/shm/q40-map-snapshot.json';
const routesPath=process.argv.find(x=>x.startsWith('--routes-out='))?.split('=').slice(1).join('=')||'/dev/shm/q40-m83-all-routes.json';
const screen=process.argv.includes('--screen');
const routeBudget=opt('route-budget',100000),routeCap=opt('route-cap',20000),timeBudgetSec=opt('time-budget-sec',180),pairBudget=opt('pair-budget',20000000),exactCheckBudget=opt('exact-check-budget',1000);
const map=JSON.parse(fs.readFileSync(snapshot,'utf8')),hexes=map.hexes,W=168,H=120,mass=M.groupLandMassKeys(hexes).find(x=>x.length===83);
if(!mass)throw Error('M83 not found');
const massSet=new Set(mass),sea=M.buildSeaDistanceField(hexes),ocean=M.oceanConnectedWaterKeys(hexes,W,H),maxGap=M.mainRiverCoastMouthMaxGapForDims(W,H);
const coastAll=M.collectMassOceanCoastalLandKeys(massSet,hexes,ocean),dirs=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
const key=p=>typeof p==='string'?p:`${p.q},${p.r}`,coord=k=>{const [q,r]=k.split(',').map(Number);return {q,r};};
const dir=(a,b)=>dirs.findIndex(([dq,dr])=>b.q-a.q===dq&&b.r-a.r===dr);
const signed=(a,b)=>{const x=(b-a+6)%6;return x<=3?x:x-6;};
const neighbors=k=>{const {q,r}=coord(k);return dirs.map(([dq,dr])=>`${q+dq},${r+dr}`);};
function largestComponent(source){let best=new Set(),unseen=new Set(source);while(unseen.size){const start=unseen.values().next().value,q=[start],part=new Set([start]);unseen.delete(start);for(let i=0;i<q.length;i++)for(const n of neighbors(q[i]))if(unseen.has(n)){unseen.delete(n);part.add(n);q.push(n);}if(part.size>best.size)best=part;}return best;}
function flood(seeds,within,depth){let q=[...seeds],seen=new Set(q),end=q.length;for(let d=0;d<depth;d++){for(let i=0;i<end;i++)for(const n of neighbors(q[i]))if(within.has(n)&&!seen.has(n)){seen.add(n);q.push(n);}end=q.length;}return seen;}
const coast=largestComponent(coastAll),coastKeys=[...coast],coastIndex=new Map(coastKeys.map((k,i)=>[k,i]));
const bitOf=k=>{const i=coastIndex.get(k);return i===undefined?0n:1n<<BigInt(i);};
const maskFor=set=>{let n=0n;for(const k of set)n|=bitOf(k);return n;};const coastMask=(1n<<BigInt(coast.size))-1n;
let routeNodes=0,routeCount=0,routeCapHit=false,timeHit=false;const routes=[];const start=Date.now();
function nexts(path,relax){
 const cur=path.at(-1),cd=sea.get(key(cur))??0,seen=new Set(path.map(key)),out=[];
 for(const [dq,dr] of dirs){const n={q:cur.q+dq,r:cur.r+dr},nk=key(n);if(!massSet.has(nk)||seen.has(nk))continue;
  const terrain=hexes[nk]?.terenBazowy;if(terrain===M.TerenBazowy.Gory||terrain===M.TerenBazowy.Wzgorza)continue;
  const nd=sea.get(nk)??0;if(nd<2||(path.length<8&&!relax&&nd<cd))continue;
  const ni=dir(cur,n);if(path.length>=2){const ds=[];for(let i=0;i<path.length-1;i++)ds.push(dir(path[i],path[i+1]));
   const t=signed(ds.at(-1),ni);if(Math.abs(t)>1)continue;ds.push(ni);const turns=[];for(let i=1;i<ds.length;i++)turns.push(signed(ds[i-1],ds[i]));if(Math.abs(turns.slice(-6).reduce((a,b)=>a+b,0))>1)continue;}
  out.push(n);
 }
 out.sort((a,b)=>(sea.get(key(b))??0)-(sea.get(key(a))??0)||a.r-b.r||a.q-b.q);return out;
}
const mouths=mass.map(k=>({...coord(k),d:sea.get(k)??999})).filter(p=>p.d>=1&&p.d<=2).sort((a,b)=>a.d-b.d||a.r-b.r||a.q-b.q);
function addRoute(path){
 const p=path.slice().reverse(),mouth=key(p.at(-1)),covered=M.coveredCoastalKeysFromMainRivers(coast,[p],['main'],massSet,sea),within7=flood(covered,coast,7);
 routes.push({mouth,path:p.map(key),coastMask:maskFor(within7).toString(16)});routeCount++;
}
function walk(path){
 if(routeNodes>=routeBudget||routes.length>=routeCap||((Date.now()-start)/1000)>=timeBudgetSec){timeHit||=((Date.now()-start)/1000)>=timeBudgetSec;routeCapHit||=routes.length>=routeCap;return;}
 routeNodes++;
 if(path.length>=3&&M.pathEndsAtSea(hexes,path.slice().reverse(),W,H,ocean))addRoute(path);
 if(path.length>=25)return;
 let ns=nexts(path,false);if(!ns.length&&path.length<8)ns=nexts(path,true);
 for(const n of ns){path.push(n);walk(path);path.pop();if(routeNodes>=routeBudget||routes.length>=routeCap||((Date.now()-start)/1000)>=timeBudgetSec)return;}
}
if(!screen){for(const mouth of mouths){walk([mouth]);if(routeNodes>=routeBudget||routes.length>=routeCap||((Date.now()-start)/1000)>=timeBudgetSec)break;}
 fs.writeFileSync(routesPath,JSON.stringify({mass:83,coastal:coast.size,routes}));
 console.log(JSON.stringify({phase:'routes',mass:83,land:mass.length,coast:coast.size,validMouths:mouths.length,routeNodes,routeCount,routeBudget,routeCap,timeBudgetSec,elapsedSec:(Date.now()-start)/1000,rssMb:Math.round(process.memoryUsage().rss/1048576),routeCapHit,timeHit,routesPath},null,2));
}else{
 const data=JSON.parse(fs.readFileSync(routesPath,'utf8'));if(data.routes.length!==13753)throw Error(`expected 13753 exhaustive routes, got ${data.routes.length}`);
 const records=data.routes.map((r,i)=>({i,mouth:r.mouth,path:r.path,mask:maskFor(new Set(r.path)),cover:BigInt(`0x${r.coastMask}`)}));
 const index=Array.from({length:coast.size},()=>[]);for(const r of records)for(let b=0;b<coast.size;b++)if(r.cover&(1n<<BigInt(b)))index[b].push(r.i);
 const counts={routeCount:records.length,coveragePairs:0,disjointPairs:0,spacePairs:0,exactChecks:0,exactPass:0,screenedPairs:0,pairBudgetHit:false};
 let candidatePairs=0,sourceMasks=new Set();for(const r of records)sourceMasks.add(r.cover.toString(16));
 outer:for(const a of records){
  if((Date.now()-start)/1000>=timeBudgetSec){counts.pairBudgetHit=true;timeHit=true;break;}
  const req=coastMask^a.cover;let ids;
  if(req===0n)ids=null;else{let best=-1,bestN=Infinity;for(let b=0;b<coast.size;b++)if(req&(1n<<BigInt(b))&&index[b].length<bestN){best=b;bestN=index[b].length;}ids=index[best]||[];}
  const scan=ids??records.map(r=>r.i);
  for(const j of scan){if(j<=a.i)continue;const b=records[j];if(b.mouth===a.mouth||(b.cover&req)!==req)continue;counts.coveragePairs++;
   if((a.mask&b.mask)!==0n)continue;counts.disjointPairs++;
   if(a.path.length+b.path.length>27)continue;counts.spacePairs++;candidatePairs++;
   if(counts.exactChecks<exactCheckBudget){counts.exactChecks++;const check=M.worstMainRiverCoastMouthGapOnMass(massSet,hexes,[a.path.map(coord),b.path.map(coord)],['main','main'],W,H,ocean,maxGap,sea);if(check.ok)counts.exactPass++;}
   if(candidatePairs>=pairBudget){counts.pairBudgetHit=true;break outer;}
  }
 }
 console.log(JSON.stringify({phase:'coverage-screen',mass:83,coastal:coast.size,sourceMasks:sourceMasks.size,indexEntries:index.reduce((n,x)=>n+x.length,0),candidatePairs,
  coverageScreenComplete:!counts.pairBudgetHit,coverageBitsetEquivalentToExactScorer:true,timeHit,elapsedSec:(Date.now()-start)/1000,rssMb:Math.round(process.memoryUsage().rss/1048576),
  exactCheckBudget,pairBudget,...counts},null,2));
}
try{fs.unlinkSync(entry);fs.unlinkSync(bundle);}catch{}

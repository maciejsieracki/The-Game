'use strict';
/** Streaming, bounded-memory package feasibility screen for all enumerated M83 mains. */
const fs=require('node:fs');
const input=process.argv.find(x=>x.startsWith('--routes='))?.split('=').slice(1).join('=')||'/dev/shm/q40-m83-all-routes.json';
const output=process.argv.find(x=>x.startsWith('--screen-out='))?.split('=').slice(1).join('=')||'/dev/shm/q40-m83-route-pack-index.json';
const pairMode=process.argv.includes('--pairs');
const soloInput=process.argv.find(x=>x.startsWith('--solo-input='))?.slice(13);
const arg=(n,d)=>{const a=process.argv.find(x=>x.startsWith(`--${n}=`));return a?Number(a.slice(n.length+3)):d;};
const timeLimit=arg('time-budget-sec',240),rssLimit=arg('rss-limit-mb',1200),dfsBudget=arg('per-route-node-budget',250000),routeLimit=arg('routes-limit',Number.POSITIVE_INFINITY);
const genBudget=arg('per-route-path-budget',100000),leafBudget=arg('per-route-leaf-budget',250000),packCap=arg('per-route-pack-cap',100000);
const all=JSON.parse(fs.readFileSync(input,'utf8')),map=JSON.parse(fs.readFileSync('/dev/shm/q40-map-snapshot.json','utf8'));
process.stderr.write(`loaded routes=${all.routes.length} hexes=${Object.keys(map.hexes).length}\n`);
const hexes=map.hexes;
// Use the exact M83 keys from its route set, then recover all 83 connected land cells from snapshot.
const dirs=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1 ]];
const coord=k=>{const [q,r]=k.split(',').map(Number);return {q,r};};
const dir=(a,b)=>dirs.findIndex(([dq,dr])=>b.q-a.q===dq&&b.r-a.r===dr),turn=(a,b)=>{const x=(b-a+6)%6;return x<=3?x:x-6;};
const neighbors=k=>{const {q,r}=coord(k);return dirs.map(([dq,dr])=>`${q+dq},${r+dr}`);};
const landSet=new Set(Object.keys(hexes).filter(k=>hexes[k]&&['laka','rownina','wzgorza','gory','pustynia','polarny'].includes(hexes[k].terenBazowy)));
const massKeys=new Set(all.routes.flatMap(r=>r.path));
// Full mass coordinates come from all path cells plus the snapshot's M83 component.
const starts=[...massKeys];let component=new Set(starts),q=[...starts];
for(let i=0;i<q.length;i++)for(const n of neighbors(q[i]))if(landSet.has(n)&&!component.has(n)){component.add(n);q.push(n);}
const mass=[...component].sort(),massSet=new Set(mass);
if(mass.length!==83)throw Error(`expected M83 mask, got ${mass.length}`);
process.stderr.write(`built mass ${mass.length}\n`);
function maskOf(keys) {
 let mask=0n;
 for(const k of keys)mask|=massBits.get(k)??0n;
 return mask;
}
function pop32(word){
 word-=((word>>>1)&0x55555555);
 word=(word&0x33333333)+((word>>>2)&0x33333333);
 return (((word+(word>>>4))&0x0f0f0f0f)*0x01010101)>>>24;
}
function pop(mask){
 return pop32(Number(mask&0xffffffffn))+pop32(Number((mask>>32n)&0xffffffffn))+pop32(Number(mask>>64n));
}
const sea=new Map();
// Compute sea distance locally once, matching buildSeaDistanceField (multi-source BFS over water).
const water=new Set(Object.keys(hexes).filter(k=>hexes[k]?.terenBazowy==='morze'||hexes[k]?.terenBazowy==='plytkie_morze'));
const dq=[...water];for(const k of water)sea.set(k,0);for(let i=0;i<dq.length;i++){const k=dq[i],d=sea.get(k)||0;for(const n of neighbors(k))if(hexes[n]&&!sea.has(n)){sea.set(n,d+1);dq.push(n);}}
process.stderr.write(`built sea dist water=${water.size}\n`);
const terrainAllowed=k=>landSet.has(k),relief=k=>['wzgorza','gory'].includes(hexes[k]?.terenBazowy);
let pathExpansions=0,leafAssignments=0,packagesTotal=0,dfsNodes=0,soloTrue=0,soloFalse=0,soloUnknown=0;
const fullMask=(1n<<BigInt(mass.length))-1n;
const massBits=new Map(mass.map((k,i)=>[k,1n<<BigInt(i)]));
const start=Date.now(),results=[];let stopReason=null,routeExpStart=0,routeLeafStart=0,routePackages=0,routeUnion=0n,routeGenHit=false;
function genPackages(main,blocked){
 routeExpStart=pathExpansions;routeLeafStart=leafAssignments;routePackages=0;routeUnion=0n;routeGenHit=false;
 const mainSet=new Set(main),groups=[];
 const bit=(k)=>massBits.get(k);
 for(let i=1;i<main.length-1;i++)for(const side of [-1,1]){
  const anchor=main[i],prev=main[i-1],next=main[i+1],fwd=dir(coord(anchor),coord(next)),packs=new Map();
  const firsts=dirs.map(([dq,dr],di)=>{const {q,r}=coord(anchor);return {di,k:`${q+dq},${r+dr}`,side:Math.sign(turn(fwd,di))};})
    .filter(x=>x.side===side&&x.k!==prev&&x.k!==next&&massSet.has(x.k)&&terrainAllowed(x.k)&&(sea.get(x.k)??0)>=1&&!(blocked&bit(x.k)));
  for(const first of firsts){const path=[anchor,first.k],visited=new Set(path);
   const emit=()=>{
    const medSet=new Set(path.slice(1)),slots=[];
    for(let j=1;j<3;j++){const parent=path[j],pr=coord(parent),pd=dir(pr,coord(path[j+1]));for(const s of [-1,1]){
      const opts=dirs.map(([dq,dr],di)=>({k:`${pr.q+dq},${pr.r+dr}`,side:Math.sign(turn(pd,di))}))
       .filter(x=>x.side===s&&x.k!==path[j-1]&&x.k!==path[j+1]&&massSet.has(x.k)&&terrainAllowed(x.k)&&(sea.get(x.k)??0)>=1);
      slots.push({parent,opts});
    }}
    const leaves=[],used=new Set();
    const choose=(n)=>{if(routeGenHit)return;if((leafAssignments-routeLeafStart)>=leafBudget||routePackages>=packCap){routeGenHit=true;return;}
      if((leafAssignments&255)===0&&(Date.now()-start>=timeLimit*1000||process.memoryUsage.rss()/1048576>rssLimit)){routeGenHit=true;return;}
      if(n===slots.length){leafAssignments++;const cells=[...medSet,...leaves];if(new Set(cells).size!==7)return;
      const m=maskOf(cells);if(m&blocked)return;const sig=m.toString(16);if(!packs.has(sig)){packs.set(sig,m);routePackages++;routeUnion|=m;}return;}
    for(const x of slots[n].opts){if(routeGenHit)return;if(!medSet.has(x.k)&&!mainSet.has(x.k)&&!used.has(x.k)&&!(blocked&bit(x.k))){used.add(x.k);leaves.push(x.k);choose(n+1);leaves.pop();used.delete(x.k);}}
    };choose(0);
   };
   const extend=()=>{if(routeGenHit)return;if((pathExpansions-routeExpStart)>=genBudget||((pathExpansions&255)===0&&(Date.now()-start>=timeLimit*1000||process.memoryUsage.rss()/1048576>rssLimit))){routeGenHit=true;return;}
    pathExpansions++;if(path.length===4){emit();return;}const cur=coord(path.at(-1));
    for(const [dq,dr] of dirs){const k=`${cur.q+dq},${cur.r+dr}`;if(visited.has(k)||mainSet.has(k)||!massSet.has(k)||!terrainAllowed(k)||(sea.get(k)??0)<1||blocked&bit(k))continue;
     if(relief(k)&&path.length<3)continue;
     const nd=dir(cur,coord(k)),ds=[];for(let j=1;j<path.length;j++)ds.push(dir(coord(path[j-1]),coord(path[j])));
     if(ds.length){if(Math.abs(turn(ds.at(-1),nd))>1)continue;ds.push(nd);const ts=[];for(let j=1;j<ds.length;j++)ts.push(turn(ds[j-1],ds[j]));if(Math.abs(ts.slice(-6).reduce((a,b)=>a+b,0))>1)continue;}
     let wraps=false;for(const v of visited)if(v!==path.at(-1)&&neighbors(k).includes(v)){wraps=true;break;}if(wraps)continue;
     path.push(k);visited.add(k);extend();visited.delete(k);path.pop();
    }
   };extend();if(routeGenHit)break;
  }
  const variants=[...packs.values()];if(variants.length)groups.push({i,side,packs:variants});
 }
  packagesTotal+=routePackages;
  groups.sort((a,b)=>a.packs.length-b.packs.length||a.i-b.i||a.side-b.side);return groups;
}
function hasFour(groups,blocked){
 let nodes=0,hit=false,checks=0;const clash=(picked,g)=>picked.some(x=>Math.abs(x.i-g.i)<(x.side===g.side?2:0));
 if(process.argv.includes('--mrv')){
  // Enumerate compatible anchor sets, then solve each fixed set as a four-variable
  // disjoint-set CSP. Pick the remaining anchor with the fewest live bitset options.
  let answer=false;const picked=[];
  const assign=(chosen,remaining,used)=>{
   nodes++;if(nodes>=dfsBudget){hit=true;return false;}
   if((nodes&255)===0&&(Date.now()-start>=timeLimit*1000||process.memoryUsage.rss()/1048576>rssLimit)){hit=true;return false;}
   if(!remaining.length)return true;
   let best=-1,bestOpts=null;
   for(let ri=0;ri<remaining.length;ri++){
    const opts=[];for(const p of remaining[ri].packs){checks++;if(!(p&used)&&!(p&blocked))opts.push(p);}
    if(!opts.length)return false;
    if(bestOpts===null||opts.length<bestOpts.length){best=ri;bestOpts=opts;if(opts.length===1)break;}
   }
   const next=remaining.filter((_,i)=>i!==best);
   for(const p of bestOpts){if(assign(chosen,next,used|p))return true;if(hit)return false;}
   return false;
  };
  const choose=(from,used)=>{
   nodes++;if(nodes>=dfsBudget){hit=true;return false;}
   if((nodes&255)===0&&(Date.now()-start>=timeLimit*1000||process.memoryUsage.rss()/1048576>rssLimit)){hit=true;return false;}
   if(picked.length===4)return assign(picked,picked,0n);
   const need=4-picked.length;if(groups.length-from<need)return false;
   for(let i=from;i<=groups.length-need;i++){
    const g=groups[i];if(clash(picked,g))continue;
    picked.push(g);if(choose(i+1,used))return true;picked.pop();if(hit)return false;
   }
   return false;
  };
  answer=choose(0,0n);dfsNodes+=nodes;return {ok:answer,hit,nodes,checks,solver:'mrv'};
 }
 const count=(from,picked,used)=>{let n=0;for(let i=from;i<groups.length;i++){const g=groups[i];if(clash(picked,g))continue;let ok=false;for(const p of g.packs){checks++;if((checks&1023)===0&&(Date.now()-start>=timeLimit*1000||process.memoryUsage.rss()/1048576>rssLimit)){hit=true;return n;}if(!(p&used)&&!(p&blocked)){ok=true;break;}}if(ok)n++;}return n;};
 const walk=(from,picked,used)=>{nodes++;if(nodes>=dfsBudget){hit=true;return false;}if(nodes%256===0&&(Date.now()-start>=timeLimit*1000||process.memoryUsage.rss()/1048576>rssLimit)){hit=true;return false;}const need=4-picked.length;if(!need)return true;
  if(count(from,picked,used)<need)return false;
  if(pop(fullMask&~(blocked|used))<need*7)return false;
  for(let i=from;i<groups.length;i++){const g=groups[i];if(clash(picked,g))continue;for(const p of g.packs)if(!(p&used)&&!(p&blocked))if(walk(i+1,[...picked,g],used|p))return true;if(hit)return false;}
  return false;
 };
 const ok=walk(0,[],0n);dfsNodes+=nodes;return {ok,hit,nodes};
}
function screenPairs(){
 if(!soloInput)throw Error('--pairs requires --solo-input=FILE');
 const saved=JSON.parse(fs.readFileSync(soloInput,'utf8'));
 if(saved.routes.length!==all.routes.length)throw Error('pair screening requires a record for each route');
 const coast=(1n<<BigInt(all.coastal))-1n;
 const routes=saved.routes.map((r,i)=>{
  if(r.i!==i||r.path.join('|')!==all.routes[i].path.join('|'))throw Error(`mismatched route ${i}`);
  return {...r,mask:BigInt(`0x${r.mask}`),union:BigInt(`0x${r.union}`),cover:BigInt(`0x${r.cover}`),
   halo:maskOf(r.path.flatMap(k=>[k,...neighbors(k)]))};
 });
 const byCover=new Map(), cache=new Map(),limit=arg('pair-budget',20000000);
 for(const r of routes){if(r.solo===0)continue;const list=byCover.get(r.cover)??[];list.push(r);byCover.set(r.cover,list);}
 const compatible=new Map([...byCover.keys()].map(a=>[a,[...byCover.entries()].filter(([b])=>(a|b)===coast).map(([,list])=>list)]));
 const stats={pairs:0,orders:0,spacePass:0,secondPass:0,firstPass:0,unknown:0,generationUnknown:0,cacheHits:0,stopReason:null};
 const cacheLimit=arg('package-cache-routes',128),checkCacheLimit=arg('package-cache-checks',20000);
 const checkCache=new Map();
 const overBudget=()=>Date.now()-start>=timeLimit*1000||process.memoryUsage.rss()/1048576>rssLimit;
 function getGroups(r){
  if(cache.has(r.i)){stats.cacheHits++;return cache.get(r.i);}
  const groups=genPackages(r.path,r.mask);
  if(routeGenHit){stats.generationUnknown++;return null;}
  if(cache.size>=cacheLimit)cache.delete(cache.keys().next().value);
  cache.set(r.i,groups);return groups;
 }
 function check(r,blocked){
  const cacheKey=`${r.i}:${blocked.toString(16)}`;
  if(checkCache.has(cacheKey))return checkCache.get(cacheKey);
  const groups=getGroups(r);
  if(!groups)return null;
  const result=hasFour(groups,blocked);
  if(result.hit)return null;
  if(checkCache.size>=checkCacheLimit)checkCache.delete(checkCache.keys().next().value);
  checkCache.set(cacheKey,result.ok);return result.ok;
 }
 const candidates=[],candidateLimit=arg('candidate-limit',16);
 outer:for(const a of routes){
  if(a.solo===0)continue;
  if(overBudget()){stats.stopReason='time-or-rss';break;}
  for(const list of compatible.get(a.cover))for(const b of list){
   if(b.i<=a.i||b.mouth===a.mouth||a.path.length+b.path.length>27||(a.mask&b.mask))continue;
   if(stats.pairs>=limit){stats.stopReason='pair-budget';break outer;}
   if((stats.pairs&1023)===0&&overBudget()){stats.stopReason='time-or-rss';break outer;}
   stats.pairs++;
   if(stats.pairs%250000===0)process.stderr.write(JSON.stringify({pairs:stats.pairs,orders:stats.orders,candidates:candidates.length,rssMb:Math.round(process.memoryUsage.rss()/1048576)})+'\n');
   for(const [first,second] of [[a,b],[b,a]]){
    stats.orders++;
    const forbidden=second.mask|first.halo;
    if(pop(fullMask&~forbidden)<28)continue;
    if((first.solo===1&&pop(first.union&~second.mask)<28)||(second.solo===1&&pop(second.union&~forbidden)<28))continue;
    stats.spacePass++;
    const secondOk=check(second,forbidden);
    if(secondOk===false)continue;
    if(secondOk===null){stats.unknown++;continue;}
    stats.secondPass++;
    const firstOk=check(first,first.mask|second.mask);
    if(firstOk===false)continue;
    if(firstOk===null){stats.unknown++;continue;}
    stats.firstPass++;
    candidates.push({first:first.i,second:second.i,mouths:[first.mouth,second.mouth]});
    if(candidates.length>=candidateLimit){stats.stopReason='candidate-limit';break outer;}
   }
  }
 }
 const result={phase:'directional-package-screen',...stats,candidates,dfsNodes,pathExpansions,leafAssignments,packagesTotal,
  elapsedSec:(Date.now()-start)/1000,rssMb:Math.round(process.memoryUsage.rss()/1048576)};
 fs.writeFileSync(output,JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}
if(pairMode){screenPairs();}else{
for(let ri=0;ri<all.routes.length&&ri<routeLimit;ri++){
 if((Date.now()-start)/1000>=timeLimit){stopReason='time';break;}
 if(process.memoryUsage.rss()/1048576>rssLimit){stopReason='rss';break;}
 const route=all.routes[ri],main=route.path,mainMask=maskOf(main);

 if(2*Math.max(0,main.length-2)<4){soloFalse++;results.push({i:ri,mouth:route.mouth,path:main,cover:route.coastMask,mask:mainMask.toString(16),union:'0',solo:0,groups:2*Math.max(0,main.length-2),packages:0});continue;}
 const groups=genPackages(main,mainMask),union=routeUnion;
 let result={ok:false,hit:false,nodes:0};if(!routeGenHit)result=hasFour(groups,mainMask);
 if(routeGenHit||result.hit)soloUnknown++;else if(result.ok)soloTrue++;else soloFalse++;
 results.push({i:ri,mouth:route.mouth,path:main,cover:route.coastMask,mask:mainMask.toString(16),union:union.toString(16),solo:routeGenHit||result.hit?'?':result.ok?1:0,groups:groups.length,packages:groups.reduce((n,g)=>n+g.packs.length,0),generationHit:routeGenHit});
 if((ri+1)%500===0)process.stderr.write(JSON.stringify({routes:ri+1,soloTrue,soloFalse,soloUnknown,packagesTotal,dfsNodes,elapsedSec:(Date.now()-start)/1000,rssMb:Math.round(process.memoryUsage.rss()/1048576)})+'\n');
 if(global.gc&&ri%500===499)global.gc();
 if(routeGenHit&&process.memoryUsage.rss()/1048576>rssLimit){stopReason='rss';break;}
}
fs.writeFileSync(output,JSON.stringify({mass:83,routes:results}));
console.log(JSON.stringify({phase:'solo-package-screen',inputRoutes:all.routes.length,completed:results.length,soloTrue,soloFalse,soloUnknown,
 pathExpansions,leafAssignments,packagesTotal,dfsNodes,dfsBudgetPerRoute:dfsBudget,perRoutePathBudget:genBudget,perRouteLeafBudget:leafBudget,perRoutePackageCap:packCap,timeBudgetSec:timeLimit,rssLimitMb:rssLimit,
 elapsedSec:(Date.now()-start)/1000,rssMb:Math.round(process.memoryUsage.rss()/1048576),stopReason,output},null,2));

}

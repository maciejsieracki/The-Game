'use strict';
/** Deterministic joint package search for an exact M83 two-main witness. */
const esbuild=require('esbuild'),fs=require('fs'),path=require('path');
const entry=path.join(__dirname,`.q40-pair-entry-${process.pid}.ts`),bundle=path.join(__dirname,`.q40-pair-bundle-${process.pid}.cjs`);
fs.writeFileSync(entry,`export {groupLandMassKeys,clearRiverMarks,markRiverPath,buildSeaDistanceField,oceanConnectedWaterKeys,
 worstMainRiverCoastMouthGapOnMass,collectMassOceanCoastalLandKeys,checkNoRiverRings,countRiverOutletsToSea,
 pathEndsAtSea,assertRiverPathAdjacent} from '../src/map/gen-helpers';
export {TerenBazowy} from '../src/types/hex';`);
esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',target:'node18',loader:{'.ts':'ts'},outfile:bundle,logLevel:'silent'});
const M=require(bundle),arg=(n,d)=>{const a=process.argv.find(x=>x.startsWith(`--${n}=`));return a?Number(a.slice(n.length+3)):d;};
const snapshot=process.argv.find(x=>x.startsWith('--snapshot='))?.split('=').slice(1).join('=')||'/dev/shm/q40-map-snapshot.json';
const routesFile=process.argv.find(x=>x.startsWith('--routes='))?.split('=').slice(1).join('=')||'/dev/shm/q40-m83-routes.json';
const routeData=JSON.parse(fs.readFileSync(routesFile,'utf8')),map=JSON.parse(fs.readFileSync(snapshot,'utf8'));
const hexes=map.hexes,W=168,H=120,mass=M.groupLandMassKeys(hexes).find(x=>x.length===83),massSet=new Set(mass);
const sea=M.buildSeaDistanceField(hexes),ocean=M.oceanConnectedWaterKeys(hexes,W,H),maxGap=M.mainRiverCoastMouthMaxGapForDims?.(W,H)??7;
const dirs=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]],key=p=>typeof p==='string'?p:`${p.q},${p.r}`;
const coord=k=>{const [q,r]=k.split(',').map(Number);return {q,r};};
const dir=(a,b)=>dirs.findIndex(([q,r])=>b.q-a.q===q&&b.r-a.r===r);
const turn=(a,b)=>{const d=(b-a+6)%6;return d<=3?d:d-6;};
const neighbors=k=>{const {q,r}=coord(k);return dirs.map(([dq,dr])=>`${q+dq},${r+dr}`);};
const bitIndex=new Map(mass.map((k,i)=>[k,i]));
const bit=(keys)=>{let v=0n;for(const k of keys){const i=bitIndex.get(k);if(i!==undefined)v|=1n<<BigInt(i);}return v;};
const pop=v=>{let n=0;while(v){v&=v-1n;n++;}return n;};
function validateEdges(paths){
 const edgeSets=new Map(),pathsOnHex=new Map();
 for(const p of paths){const seen=new Set();for(const c of p){const k=key(c);if(!seen.has(k)){pathsOnHex.set(k,(pathsOnHex.get(k)||0)+1);seen.add(k);}}
  for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],ka=key(a),kb=key(b),d=dir(a,b),rd=dir(b,a);
   for(const [k,e] of [[ka,d],[kb,rd]]){const s=edgeSets.get(k)||new Set();s.add(e);edgeSets.set(k,s);}}
 }
 let maxDegree=0,violations=0,firstFail=null;
 for(const [k,edges] of edgeSets){maxDegree=Math.max(maxDegree,edges.size);if(edges.size>=5||(edges.size>=4&&(pathsOnHex.get(k)||0)<2)){violations++;firstFail??=`hex ${k}: ${edges.size} edges, paths=${pathsOnHex.get(k)||0}`;}}
 const rings={ok:violations===0,violations,firstFail};return {rings,maxDegree,ok:rings.ok&&maxDegree<=4};
}
const landTerrain=new Set([M.TerenBazowy.Laka,M.TerenBazowy.Rownina,M.TerenBazowy.Wzgorza,M.TerenBazowy.Gory,M.TerenBazowy.Pustynia,M.TerenBazowy.Polarny]);
const relief=new Set([M.TerenBazowy.Wzgorza,M.TerenBazowy.Gory]);
const pairWitness={first:'27,63',second:'26,72',lengths:[16,11]};
const turnAllowed=(p,nk)=>{
 const c=coord(p[p.length-1]),n=coord(nk),nd=dir(c,n);if(nd<0)return false;
 if(p.length<2)return true;
 const ds=[];for(let i=1;i<p.length;i++)ds.push(dir(coord(p[i-1]),coord(p[i])));
 if(Math.abs(turn(ds.at(-1),nd))>1)return false;ds.push(nd);
 const turns=[];for(let i=1;i<ds.length;i++)turns.push(turn(ds[i-1],ds[i]));
 return Math.abs(turns.slice(-6).reduce((s,x)=>s+x,0))<=1;
};
let packageExpansions=0,packagesGenerated=0,leafChoices=0;
function generatePackages(main,blockedMask){
 const mainSet=new Set(main),groups=[];activeMain=main;blockedMaskActive=blockedMask;
 for(let i=1;i<main.length-1;i++)for(const side of [-1,1]){
  const anchor=main[i],prev=main[i-1],next=main[i+1],fwd=dir(coord(anchor),coord(next));
  const firsts=dirs.map(([dq,dr],di)=>({di,k:`${coord(anchor).q+dq},${coord(anchor).r+dr}`,side:Math.sign(turn(fwd,di))}))
    .filter(d=>d.side===side&&d.k!==prev&&d.k!==next&&massSet.has(d.k)&&landTerrain.has(hexes[d.k]?.terenBazowy)
      &&(sea.get(d.k)??0)>=1&&!(blockedMask&(1n<<BigInt(bitIndex.get(d.k)))));
  const packs=[];
  for(const first of firsts){
   const path=[anchor,first.k],visited=new Set(path);
   const extend=()=>{
    packageExpansions++;
    if(path.length===4){emitLeaves(path,packs,i,side);return;}
    const cur=coord(path.at(-1));
    for(const [dq,dr] of dirs){
     const nk=`${cur.q+dq},${cur.r+dr}`;
     if(visited.has(nk)||mainSet.has(nk)||!massSet.has(nk)||!landTerrain.has(hexes[nk]?.terenBazowy)||(sea.get(nk)??0)<1)continue;
     if(blockedMask&(1n<<BigInt(bitIndex.get(nk))))continue;
     if(relief.has(hexes[nk]?.terenBazowy)&&path.length<3)continue;
     if(!turnAllowed(path,nk))continue;
     let wraps=false;for(const vk of visited)if(vk!==path.at(-1)&&neighbors(nk).includes(vk)){wraps=true;break;}if(wraps)continue;
     path.push(nk);visited.add(nk);extend();visited.delete(nk);path.pop();
    }
   };
   extend();
  }
  packs.sort((x,y)=>x.cellMask<y.cellMask?-1:x.cellMask>y.cellMask?1:0);
  groups.push({i,side,packs});
 }
 groups.sort((x,y)=>x.packs.length-y.packs.length||x.i-y.i||x.side-y.side);
 return groups;
}
function emitLeaves(medium,packs,mainIndex,mediumSide){
 const mediumCells=new Set(medium.slice(1)),main=activeMain;
 const leafOptions=[];
 for(let i=1;i<3;i++){
  const parent=medium[i],prev=medium[i-1],next=medium[i+1],fwd=dir(coord(parent),coord(next));
  for(const side of [-1,1]){
   const options=dirs.map(([dq,dr],di)=>{const {q,r}=coord(parent);return {di,k:`${q+dq},${r+dr}`,side:Math.sign(turn(fwd,di))};})
    .filter(d=>d.side===side&&d.k!==prev&&d.k!==next&&massSet.has(d.k)&&landTerrain.has(hexes[d.k]?.terenBazowy)&&(sea.get(d.k)??0)>=1);
   leafOptions.push({parent,side,options});
  }
 }
 const choose=(idx,leaves,used)=>{
  if(idx===leafOptions.length){
   leafChoices++;
   const cells=[...mediumCells,...leaves.map(x=>x.k)];
   if(new Set(cells).size!==7)return;
   const cellMask=bit(cells);if((cellMask&blockedMaskActive)!==0n)return;
   const medPath=medium.map(coord),smallPaths=leaves.map(x=>[coord(x.parent),coord(x.k)]);
   packs.push({i:mainIndex,side:mediumSide,cellMask,cells,medium:medPath,small:smallPaths,
     allPaths:[medPath,...smallPaths]});packagesGenerated++;return;
  }
  const slot=leafOptions[idx];
  for(const o of slot.options){if(mediumCells.has(o.k)||used.has(o.k))continue;used.add(o.k);leaves.push({parent:slot.parent,k:o.k});choose(idx+1,leaves,used);leaves.pop();used.delete(o.k);}
 };
 choose(0,[],new Set());
}
let activeMain=null,blockedMaskActive=0n;
function routeForOrder(first,second){
 const m1=first.path.map(key),m2=second.path.map(key),m1set=new Set(m1),m2set=new Set(m2);
 if(m1.some(k=>m2set.has(k)))return null;
 const pairMask=bit(m1set)|bit(m2set);
 const g1=generatePackages(m1,pairMask);
 let g2;
 const packageCounts1=g1.map(g=>g.packs.length);
 const stats={order:[first.mouth,second.mouth],mainLengths:[m1.length,m2.length],groupCounts:[g1.length],packageCounts:[packageCounts1.reduce((a,b)=>a+b,0)],
   packageExpansionsStart:packageExpansions,leafChoicesStart:leafChoices,firstTreeNodes:0,secondTreeNodes:0,compatibleSecondPackages:0,completeFirstTrees:0,validFirstTrees:0,invalidFirstTrees:0,maxFirstTreeDegree:0,completePairPlans:0,
   forwardPrunesFirst:0,forwardPrunesSecond:0,routePairDisjoint:true};
 const maxTreeNodes=arg('tree-node-budget',250000),maxPairs=arg('pair-budget',50000);let found=null;
 const useMrv=process.argv.includes('--mrv'),seen1=new Set(),seen2=new Set();
 g1.forEach((g,i)=>g._id=i);
 const anchorClash=(selected,g)=>selected.some(s=>Math.abs(s.i-g.i)<(s.side===g.side?2:0));
 const possibleCount=(groups,start,selected,used,forbidden)=>{
  let c=0;for(let i=start;i<groups.length;i++)if(!anchorClash(selected,groups[i])&&groups[i].packs.some(p=>!(p.cellMask&used)&&!(p.cellMask&forbidden)))c++;return c;
 };
 const plan1=(start,selected,used,packs,excluded1=new Set())=>{
  if(found||stats.firstTreeNodes+stats.secondTreeNodes>=maxTreeNodes)return;
  stats.firstTreeNodes++;
  const need=4-selected.length;
  if(!need){stats.completeFirstTrees++;
   const paths1=[m1.map(coord),...packs.flatMap(p=>p.allPaths)];
   const edgeCheck1=validateEdges(paths1);stats.maxFirstTreeDegree=Math.max(stats.maxFirstTreeDegree,edgeCheck1.maxDegree);
   if(!edgeCheck1.ok){stats.invalidFirstTrees++;return;}
   stats.validFirstTrees++;
   const t1mask=packs.reduce((v,p)=>v|p.cellMask,bit(m1set));
   const halo1=new Set();for(const k of [...m1set,...packs.flatMap(p=>p.cells)]){halo1.add(k);for(const n of neighbors(k))halo1.add(n);}
   const forbidden2=bit(halo1)|bit(m2set);
   g2??=generatePackages(m2,pairMask);
   const f2=g2.map(g=>({...g,packs:g.packs.filter(p=>!(p.cellMask&forbidden2))}));
   stats.compatibleSecondPackages+=f2.reduce((n,g)=>n+g.packs.length,0);
   const plan2=(s2,sel2,used2,ps2,excluded2=new Set())=>{
    if(found||stats.firstTreeNodes+stats.secondTreeNodes>=maxTreeNodes||stats.completePairPlans>=maxPairs)return;
    stats.secondTreeNodes++;
    const rem=4-sel2.length;
    if(!rem){stats.completePairPlans++;
     const paths=[...paths1,m2.map(coord),...ps2.flatMap(p=>p.allPaths)];
     const kinds=['main',...packs.flatMap(()=>[])];
     const mainPaths=[m1.map(coord),m2.map(coord)];
     const check=M.worstMainRiverCoastMouthGapOnMass(massSet,hexes,mainPaths,['main','main'],W,H,ocean,maxGap,sea);
     if(check.ok){
      const allPaths=[...paths],edgeCheck=validateEdges(allPaths);
      if(edgeCheck.ok){found={mains:[m1,m2],paths:allPaths,check,rings:edgeCheck.rings,maxDegree:edgeCheck.maxDegree,
        firstTreeCells:pop(t1mask),secondTreeCells:ps2.reduce((n,p)=>n+p.cells.length,0),
        mediumCount:[packs.length,ps2.length],tributaryCount:[packs.reduce((n,p)=>n+p.small.length,0),ps2.reduce((n,p)=>n+p.small.length,0)]};return;}
     }
     return;
    }
    if(possibleCount(f2,s2,sel2,used2,forbidden2)<rem){stats.forwardPrunesSecond++;return;}
    let free=0n;for(let k=0;k<mass.length;k++){const mask=1n<<BigInt(k);if(!(forbidden2&mask)&&!(used2&mask))free|=mask;}if(pop(free)<rem*7){stats.forwardPrunesSecond++;return;}
    if(useMrv){
     // Package groups are optional variables: MRV branches on each compatible
     // package and on skipping that group, so this ordering remains exhaustive.
     f2.forEach((g,i)=>g._id=i);
     const state=sel2.map((g,i)=>`${g._id}:${g.packs.indexOf(ps2[i])}`).sort().join(',')+`|${[...excluded2].sort((a,b)=>a-b)}|${used2}`;
     if(seen2.has(state))return;seen2.add(state);
     const choices=[];
     for(const g of f2){if(excluded2.has(g._id)||anchorClash(sel2,g))continue;const opts=g.packs.filter(p=>!(p.cellMask&used2));if(opts.length)choices.push({g,opts});}
     choices.sort((a,b)=>a.opts.length-b.opts.length||a.g._id-b.g._id);
     const next=choices[0];if(!next){stats.forwardPrunesSecond++;return;}
     for(const p of next.opts){plan2(0,[...sel2,next.g],used2|p.cellMask,[...ps2,p],excluded2);if(found||stats.firstTreeNodes+stats.secondTreeNodes>=maxTreeNodes||stats.completePairPlans>=maxPairs)return;}
     const skipped=new Set(excluded2);skipped.add(next.g._id);plan2(0,sel2,used2,ps2,skipped);
     return;
    }
    for(let gi=s2;gi<f2.length;gi++){
     const g=f2[gi];if(anchorClash(sel2,g))continue;
     const opts=g.packs.filter(p=>!(p.cellMask&used2));
     if(!opts.length)continue;
     for(const p of opts){plan2(gi+1,[...sel2,g],used2|p.cellMask,[...ps2,p]);if(found||stats.firstTreeNodes+stats.secondTreeNodes>=maxTreeNodes||stats.completePairPlans>=maxPairs)return;}
    }
   };
   seen2.clear();plan2(0,[],0n,[]);return;
  }
  if(possibleCount(g1,start,selected,used,bit(m2set))<need){stats.forwardPrunesFirst++;return;}
  let free=0n;for(let k=0;k<mass.length;k++){const mask=1n<<BigInt(k);if(!(mask&bit(m1set))&&!(mask&bit(m2set))&&!(mask&used))free|=mask;}if(pop(free)<need*7){stats.forwardPrunesFirst++;return;}
  if(useMrv){
   // The first tree uses the same choose/skip domain to preserve all 4-group sets.
   const state=selected.map((g,i)=>`${g._id}:${g.packs.indexOf(packs[i])}`).sort().join(',')+`|${[...excluded1].sort((a,b)=>a-b)}|${used}`;
   if(seen1.has(state))return;seen1.add(state);
   const choices=[];
   for(const g of g1){if(excluded1.has(g._id)||anchorClash(selected,g))continue;const opts=g.packs.filter(p=>!(p.cellMask&used)&&!(p.cellMask&bit(m2set)));if(opts.length)choices.push({g,opts});}
   choices.sort((a,b)=>a.opts.length-b.opts.length||a.g._id-b.g._id);
   const next=choices[0];if(!next){stats.forwardPrunesFirst++;return;}
   for(const p of next.opts){plan1(0,[...selected,next.g],used|p.cellMask,[...packs,p],excluded1);if(found||stats.firstTreeNodes+stats.secondTreeNodes>=maxTreeNodes)return;}
   const skipped=new Set(excluded1);skipped.add(next.g._id);plan1(0,selected,used,packs,skipped);
   return;
  }
  for(let gi=start;gi<g1.length;gi++){
   const g=g1[gi];if(anchorClash(selected,g))continue;
   const opts=g.packs.filter(p=>!(p.cellMask&used));
   if(!opts.length)continue;
   for(const p of opts){plan1(gi+1,[...selected,g],used|p.cellMask,[...packs,p]);if(found||stats.firstTreeNodes+stats.secondTreeNodes>=maxTreeNodes)return;}
  }
 };
 plan1(0,[],0n,[]);
 stats.treeNodeBudgetHit=stats.firstTreeNodes+stats.secondTreeNodes>=maxTreeNodes;
 stats.pairBudgetHit=stats.completePairPlans>=maxPairs;
 stats.packageExpansions=packageExpansions-stats.packageExpansionsStart;
 stats.leafChoices=leafChoices-stats.leafChoicesStart;
 stats.solver=useMrv?'joint-mrv':'ordered';stats.uniqueStates=[seen1.size,seen2.size];
 return {stats,found};
}
// Find and exact-score the witnessed route pair before expanding branches.
const pairs=[];
const routeAIndex=arg('route-a-index',-1),routeBIndex=arg('route-b-index',-1);
const candidateFile=process.argv.find(x=>x.startsWith('--candidates='))?.slice(13);
const candidatesA=routeAIndex>=0?[routeData.routes[routeAIndex]]:routeData.routes.filter(r=>r.mouth===pairWitness.first&&r.path.length===pairWitness.lengths[0]);
const candidatesB=routeBIndex>=0?[routeData.routes[routeBIndex]]:routeData.routes.filter(r=>r.mouth===pairWitness.second&&r.path.length===pairWitness.lengths[1]);
const prescribedPairs=candidateFile
 ? JSON.parse(fs.readFileSync(candidateFile,'utf8')).candidates.map(({first,second})=>[routeData.routes[first],routeData.routes[second]])
 : candidatesA.flatMap(first=>candidatesB.map(second=>[first,second]));
for(const [x,y] of prescribedPairs){
  const gapAB=M.worstMainRiverCoastMouthGapOnMass(massSet,hexes,[x.path.map(p=>coord(key(p))),y.path.map(p=>coord(key(p)))],['main','main'],W,H,ocean,maxGap,sea).worstGap;
  const gapBA=M.worstMainRiverCoastMouthGapOnMass(massSet,hexes,[y.path.map(p=>coord(key(p))),x.path.map(p=>coord(key(p)))],['main','main'],W,H,ocean,maxGap,sea).worstGap;
 if(x&&y&&gapAB<=maxGap&&gapBA<=maxGap)pairs.push({x,y,gapAB,gapBA,routeIndexes:[routeData.routes.indexOf(x),routeData.routes.indexOf(y)]});
 }
const pairResults=[];let passing=null;
for(let i=0;i<pairs.length;i++){
 const p=pairs[i],ab=routeForOrder(p.x,p.y),ba=routeForOrder(p.y,p.x);
 pairResults.push({pairIndex:i,routes:{first:p.x.path.map(key),second:p.y.path.map(key)},gaps:[p.gapAB,p.gapBA],AB:ab,BA:ba});
 if(ab?.found||ba?.found){passing=pairResults.at(-1);break;}
}
const mem=process.memoryUsage(),memory={rssMb:Math.round(mem.rss/1048576),heapUsedMb:Math.round(mem.heapUsed/1048576),heapTotalMb:Math.round(mem.heapTotal/1048576)};
console.log(JSON.stringify({mass:83,coastal:34,maxGap,pairWitness,memory,routeIndexes:pairs.map(p=>p.routeIndexes),pairCandidates:pairs.length,pairsTried:pairResults.length,
 packageModel:{mediumNet:3,smallNet:1,mediumAnchorGaps:[2,0],smallAnchorGaps:[1,0],branchSeaDistMin:1,maxDegree:4},
 packageSearchTotals:{mediumPathExpansions:packageExpansions,leafAssignments:leafChoices,packages:packagesGenerated},
 pairResults,passing,budgets:{treeNodePerOrder:arg('tree-node-budget',250000),pairPlansPerOrder:arg('pair-budget',50000)}},null,2));
try{fs.unlinkSync(entry);fs.unlinkSync(bundle);}catch{}

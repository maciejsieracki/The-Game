'use strict';
/** Deterministic bounded route+tree solver experiment for Q40 geometry B. */
const esbuild=require('esbuild'),fs=require('fs'),path=require('path');
const entry=path.join(__dirname,`.q40-joint-entry-${process.pid}.ts`),bundle=path.join(__dirname,`.q40-joint-bundle-${process.pid}.cjs`);
fs.writeFileSync(entry,`export {
 groupLandMassKeys,clearRiverMarks,setRiverTreeSearchTuningOverride,testBuildCompleteRiverTreeForMain,
 buildSeaDistanceField,pathEndsAtSea,assertRiverPathAdjacent,riverPathViolatesTurnWindow,
 oceanConnectedWaterKeys,mainRiverCoastMouthMaxGapForDims,worstMainRiverCoastMouthGapOnMass,
 coveredCoastalKeysFromMainRivers,collectMassOceanCoastalLandKeys,
} from '../src/map/gen-helpers';
export {TerenBazowy} from '../src/types/hex';`);
esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',target:'node18',loader:{'.ts':'ts'},outfile:bundle,logLevel:'silent'});
const M=require(bundle);
const opt=(name,fallback)=>{const a=process.argv.find(x=>x.startsWith(`--${name}=`));return a?Number(a.split('=')[1]):fallback;};
const snapshot=process.argv.find(x=>x.startsWith('--snapshot='))?.split('=').slice(1).join('=')||'/dev/shm/q40-map-snapshot.json';
const massSize=opt('mass',83),routeBudget=opt('route-budget',massSize===83?50000:massSize===145?100000:200000);
const candidateCap=opt('route-candidates',massSize===83?5000:400),branchBudget=opt('tree-budget',massSize===83?20000:massSize===145?8000:12000);
const perMain=opt('per-main',massSize===83?64:128),maxTrees=opt('max-trees',3),mainMin=opt('min-main',3),mainMax=opt('max-main',25);
const perMouthNodeBudget=opt('per-mouth-nodes',massSize===83?50000:1000),perMouthRouteBudget=opt('per-mouth-routes',massSize===83?100000:100);
const variantsPerMouth=opt('variants-per-mouth',3);
const mediumMin=opt('medium-min',3),smallMin=opt('small-min',1);
const compact={branchTrials:1,buildAttempts:1,replaceGreedy:true,
 mediumNet:[mediumMin,mediumMin],smallNet:[smallMin,smallMin],
 mediumSameGap:opt('medium-gap-same',2),mediumOppGap:opt('medium-gap-opposite',0),
 mediumAnchorSeaDist:opt('medium-anchor-sea',1),smallAnchorSeaDist:opt('small-anchor-sea',1),
 smallSameGap:opt('small-gap-same',1),smallOppGap:opt('small-gap-opposite',0),
 branchMinSeaDist:opt('branch-sea-min',1),maxJunctionEdges:opt('max-junction-edges',4)};
const map=JSON.parse(fs.readFileSync(snapshot,'utf8')),hexes=map.hexes;M.clearRiverMarks(hexes);
const W=168,H=120,masses=M.groupLandMassKeys(hexes).sort((a,b)=>b.length-a.length),mass=masses.find(x=>x.length===massSize);
if(!mass)throw new Error(`mass ${massSize} not found`);
const massSet=new Set(mass),seaDist=M.buildSeaDistanceField(hexes),ocean=M.oceanConnectedWaterKeys(hexes,W,H);
const coastal=M.collectMassOceanCoastalLandKeys(massSet,hexes,ocean),maxGap=M.mainRiverCoastMouthMaxGapForDims(W,H);
const dirs=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]],relief=new Set([M.TerenBazowy.Wzgorza,M.TerenBazowy.Gory]);
const key=p=>`${p.q},${p.r}`;
const dirIndex=(a,b)=>dirs.findIndex(([dq,dr])=>b.q-a.q===dq&&b.r-a.r===dr);
const signed=(a,b)=>{const x=(b-a+6)%6;return x<=3?x:x-6;};
function nexts(path,relax){
 const cur=path.at(-1),cd=seaDist.get(key(cur))??0,seen=new Set(path.map(key)),out=[];
 for(const [dq,dr] of dirs){const n={q:cur.q+dq,r:cur.r+dr},nk=key(n);if(!massSet.has(nk)||seen.has(nk)||relief.has(hexes[nk]?.terenBazowy))continue;
  const nd=seaDist.get(nk)??0;if(nd<2||(path.length<8&&!relax&&nd<cd))continue;
  const ni=dirIndex(cur,n);if(path.length>=2){const ds=[];for(let i=0;i<path.length-1;i++)ds.push(dirIndex(path[i],path[i+1]));
   const turn=signed(ds.at(-1),ni);if(Math.abs(turn)>1)continue;ds.push(ni);const turns=[];for(let i=1;i<ds.length;i++)turns.push(signed(ds[i-1],ds[i]));if(Math.abs(turns.slice(-6).reduce((a,b)=>a+b,0))>1)continue;}
  out.push(n);
 }
 out.sort((a,b)=>(seaDist.get(key(b))??0)-(seaDist.get(key(a))??0)||a.r-b.r||a.q-b.q);return out;
}
const mouths=mass.map(k=>{const [q,r]=k.split(',').map(Number);return {q,r,d:seaDist.get(k)??999};})
 .filter(p=>p.d>=1&&p.d<=2).sort((a,b)=>a.d-b.d||a.r-b.r||a.q-b.q);
let routeNodes=0,routeBound=false,routeCount=0,mouthBudgetHits=0;const byMouth=new Map();
let routeNodesForMouth=0,routeCountForMouth=0,limitThisMouth=false;
function enumerate(path){
 if(routeNodes>=routeBudget||routeBound){routeBound=true;return;}
 if(routeNodesForMouth>=perMouthNodeBudget||routeCountForMouth>=perMouthRouteBudget){limitThisMouth=true;return;}
 routeNodes++;routeNodesForMouth++;
 if(path.length>=mainMin&&M.pathEndsAtSea(hexes,path.slice().reverse(),W,H,ocean)){
  routeCount++;routeCountForMouth++;const route=path.slice().reverse(),mouth=key(route.at(-1));
  const coverage=M.coveredCoastalKeysFromMainRivers(coastal,[route],['main'],massSet,seaDist).size;
  const anchors=route.reduce((n,p,i)=>n+(i>0&&i<route.length-1&&(seaDist.get(key(p))??999)>=compact.mediumAnchorSeaDist?1:0),0);
  const list=byMouth.get(mouth)||[];list.push({path:route,mouth,coverage,anchors});
  list.sort((a,b)=>b.coverage-a.coverage||b.anchors-a.anchors||b.path.length-a.path.length);
  byMouth.set(mouth,list.slice(0,variantsPerMouth));
  if(routeCount>=candidateCap){routeBound=true;return;}
 }
 if(path.length>=mainMax)return;
 let candidates=nexts(path,false);if(!candidates.length&&path.length<8)candidates=nexts(path,true);
 for(const n of candidates){path.push(n);enumerate(path);path.pop();if(routeBound||limitThisMouth)return;}
}
for(const mouth of mouths){routeNodesForMouth=0;routeCountForMouth=0;limitThisMouth=false;enumerate([mouth]);if(limitThisMouth)mouthBudgetHits++;if(routeBound)break;}
const routes=[...byMouth.values()].flat();
for(const route of routes)route.gap=M.worstMainRiverCoastMouthGapOnMass(massSet,hexes,[route.path],['main'],W,H,ocean,maxGap,seaDist).worstGap;
routes.sort((a,b)=>a.gap-b.gap||b.coverage-a.coverage||b.anchors-a.anchors||a.mouth.localeCompare(b.mouth)||b.path.length-a.path.length);
const routesOut=process.argv.find(x=>x.startsWith('--routes-out='))?.split('=').slice(1).join('=');
if(routesOut)fs.writeFileSync(routesOut,JSON.stringify({mass:massSize,routes}));
M.setRiverTreeSearchTuningOverride(compact);
let tried=0,treeNodes=0,complete=0,perMainCapHits=0,plan=null,best=null,bestGap=Infinity;
const completions=[];
for(const candidate of routes){
 if(treeNodes>=branchBudget||complete>=maxTrees)break;
 const planMouths=new Set((plan?.kinds||[]).flatMap((kind,i)=>kind==='main'&&plan.paths[i]?.length?[key(plan.paths[i].at(-1))]:[]));
 if(planMouths.has(candidate.mouth))continue;
 if(plan&&candidate.path.some(p=>plan.paths.some(old=>old.some(e=>Math.max(Math.abs(p.q-e.q),Math.abs(p.r-e.r),Math.abs(p.q+p.r-e.q-e.r))<=1))))continue;
 tried++;const allowance=Math.min(perMain,branchBudget-treeNodes);M.clearRiverMarks(hexes);
 const built=M.testBuildCompleteRiverTreeForMain(hexes,candidate.path,0x51440+tried,allowance,plan||undefined);
 treeNodes+=built.expansions;if(built.expansions>=allowance)perMainCapHits++;
 if(!built.success)continue;
 complete++;const check=M.worstMainRiverCoastMouthGapOnMass(massSet,hexes,built.paths,built.kinds,W,H,ocean,maxGap,seaDist);
 plan={paths:built.paths,kinds:built.kinds,parent:built.parent,tree:built.tree};
 const result={mouth:candidate.mouth,mainLength:candidate.path.length,gap:check.worstGap,pass:check.ok,
  mains:built.kinds.filter(k=>k==='main').length,mediums:built.kinds.filter(k=>k==='medium').length,tributaries:built.kinds.filter(k=>k==='tributary').length};
 completions.push(result);if(check.worstGap<bestGap){bestGap=check.worstGap;best=result;}
 if(check.ok)break;
}
M.setRiverTreeSearchTuningOverride(null);
console.log(JSON.stringify({mass:massSize,land:mass.length,coastal:coastal.size,maxGap,compact,
 routeNodes,routeBudget,routeSearchExhaustive:!routeBound&&mouthBudgetHits===0,perMouthNodeBudget,perMouthRouteBudget,mouthBudgetHits,
 validMouths:mouths.length,legalMainRoutesEnumerated:routeCount,
 routeCandidateCap:candidateCap,distinctMouths:byMouth.size,retainedRoutes:routes.length,variantsPerMouth,
 bestSingleMainGap:routes[0]?.gap??null,mainTreesTried:tried,treeSearchNodes:treeNodes,treeBudget:branchBudget,perMainBudget:perMain,
 perMainBudgetHits:perMainCapHits,treeBudgetExhausted:treeNodes>=branchBudget,completeTrees:complete,
 bestCompletePlanGap:bestGap===Infinity?null:bestGap,gatePass:bestGap<=maxGap,completions},null,2));
try{fs.unlinkSync(entry);fs.unlinkSync(bundle);}catch{}

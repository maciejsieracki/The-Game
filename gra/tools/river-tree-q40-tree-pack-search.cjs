'use strict';
/** Enumerate complete compact tree candidates, then pack compatible trees with BigInt bitsets. */
const esbuild=require('esbuild'),fs=require('fs'),path=require('path');
const entry=path.join(__dirname,`.q40-pack-entry-${process.pid}.ts`),bundle=path.join(__dirname,`.q40-pack-bundle-${process.pid}.cjs`);
fs.writeFileSync(entry,`export {groupLandMassKeys,clearRiverMarks,setRiverTreeSearchTuningOverride,testBuildCompleteRiverTreeForMain,
 buildSeaDistanceField,oceanConnectedWaterKeys,mainRiverCoastMouthMaxGapForDims,worstMainRiverCoastMouthGapOnMass,
 coveredCoastalKeysFromMainRivers,collectMassOceanCoastalLandKeys} from '../src/map/gen-helpers';
export {TerenBazowy} from '../src/types/hex';`);
esbuild.buildSync({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',target:'node18',loader:{'.ts':'ts'},outfile:bundle,logLevel:'silent'});
const M=require(bundle),arg=(name,fallback)=>{const x=process.argv.find(v=>v.startsWith(`--${name}=`));return x?Number(x.split('=')[1]):fallback;};
const snap=process.argv.find(x=>x.startsWith('--snapshot='))?.split('=').slice(1).join('=')||'/dev/shm/q40-map-snapshot.json';
const routeFile=process.argv.find(x=>x.startsWith('--routes='))?.split('=').slice(1).join('=')||'/dev/shm/q40-m83-routes.json';
const massSize=arg('mass',83),totalBudget=arg('tree-budget',100000),perMain=arg('per-main',512),seedsPerRoute=arg('seeds-per-route',2),maxTrees=arg('max-trees',3),candidateCap=arg('tree-candidates',200);
const minMed=arg('medium-min',3),minSmall=arg('small-min',1),branchMin=arg('branch-sea-min',1);
const mediumSameGap=arg('medium-gap-same',2),mediumOppGap=arg('medium-gap-opposite',0);
const maxJunctionEdges=arg('max-junction-edges',4);
const map=JSON.parse(fs.readFileSync(snap,'utf8')),hexes=map.hexes,routesData=JSON.parse(fs.readFileSync(routeFile,'utf8'));
const W=168,H=120,mass=M.groupLandMassKeys(hexes).find(x=>x.length===massSize);if(!mass)throw new Error(`mass ${massSize} not found`);
const massSet=new Set(mass),seaDist=M.buildSeaDistanceField(hexes),ocean=M.oceanConnectedWaterKeys(hexes,W,H),maxGap=M.mainRiverCoastMouthMaxGapForDims(W,H);
const coastal=M.collectMassOceanCoastalLandKeys(massSet,hexes,ocean),hexIndex=new Map(mass.map((k,i)=>[k,i]));
const compact={branchTrials:1,buildAttempts:1,replaceGreedy:true,mediumNet:[minMed,minMed],smallNet:[minSmall,minSmall],
 mediumSameGap,mediumOppGap,mediumAnchorSeaDist:1,smallAnchorSeaDist:1,smallSameGap:1,smallOppGap:0,branchMinSeaDist:branchMin,
 maxJunctionEdges};
M.setRiverTreeSearchTuningOverride(compact);
const bit=(set)=>{let n=0n;for(const k of set){const i=hexIndex.get(k);if(i!==undefined)n|=1n<<BigInt(i);}return n;};
const neighborKeys=k=>{const [q,r]=k.split(',').map(Number);return [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]].map(([dq,dr])=>`${q+dq},${r+dr}`);};
const spreadMouths=process.argv.includes('--spread-mouths');
let routes=routesData.routes;
if(spreadMouths){const mouthsSeen=new Set();routes=routes.filter(r=>!mouthsSeen.has(r.mouth)&&(mouthsSeen.add(r.mouth),true));}
const trees=[],seen=new Set();let nodes=0,tries=0,perMainHits=0,routeIndex=0;
for(const candidate of routes){
  routeIndex++;
  for(let seedNo=0;seedNo<seedsPerRoute;seedNo++){
    if(nodes>=totalBudget||trees.length>=candidateCap)break;
    M.clearRiverMarks(hexes);const allowance=Math.min(perMain,totalBudget-nodes);tries++;
    const built=M.testBuildCompleteRiverTreeForMain(hexes,candidate.path,0x51440+routeIndex*31+seedNo,allowance);
    nodes+=built.expansions;if(built.expansions>=allowance)perMainHits++;
    if(!built.success)continue;
    const signature=built.paths.map(p=>p.map(c=>`${c.q},${c.r}`).join(';')).join('|');if(seen.has(signature))continue;seen.add(signature);
    const cells=new Set(built.paths.flatMap(p=>p.map(c=>`${c.q},${c.r}`)));
    const halo=new Set(cells);for(const k of cells)for(const n of neighborKeys(k))halo.add(n);
    const covered=M.coveredCoastalKeysFromMainRivers(coastal,built.paths,built.kinds,massSet,seaDist);
    const main=built.kinds.findIndex(k=>k==='main'),mouth=built.paths[main].at(-1);
    trees.push({paths:built.paths,kinds:built.kinds,parent:built.parent,tree:built.tree,
      mask:bit(cells),halo:bit(halo),coastMask:bit(covered),mouth:`${mouth.q},${mouth.r}`,
      mainLength:built.paths[main].length,cells:cells.size,coverage:covered.size});
  }
  if(nodes>=totalBudget||trees.length>=candidateCap)break;
}
M.setRiverTreeSearchTuningOverride(null);
const combinations={tested:0,bestGap:Infinity,best:null,pass:null};
function evaluate(selected){
  combinations.tested++;
  const paths=selected.flatMap(t=>t.paths),kinds=selected.flatMap(t=>t.kinds);
  const check=M.worstMainRiverCoastMouthGapOnMass(massSet,hexes,paths,kinds,W,H,ocean,maxGap,seaDist);
  if(check.worstGap<combinations.bestGap)combinations.bestGap=check.worstGap;
  const info={size:selected.length,gap:check.worstGap,pass:check.ok,mouths:selected.map(t=>t.mouth),treeCells:selected.map(t=>t.cells),
    routeLengths:selected.map(t=>t.mainLength),coveredCoasts:selected.map(t=>t.coverage)};
  if(check.ok){combinations.pass=info;return true;}
  if(!combinations.best||check.worstGap<combinations.best.gap)combinations.best=info;
  return false;
}
for(let size=1;size<=maxTrees&&!combinations.pass;size++){
 const choose=(start,picked,mask,halo,mouths)=>{
  if(combinations.pass)return true;
  if(picked.length===size)return evaluate(picked);
  for(let i=start;i<trees.length;i++){
   const t=trees[i];if(mouths.has(t.mouth)||(t.mask&halo)!==0n||(mask&t.halo)!==0n)continue;
   if(choose(i+1,picked.concat([t]),mask|t.mask,halo|t.halo,new Set([...mouths,t.mouth])))return true;
  }
  return false;
 };
 choose(0,[],0n,0n,new Set());
}
console.log(JSON.stringify({mass:massSize,land:mass.length,coastal:coastal.size,maxGap,compact,
 routeCandidates:routes.length,spreadMouths,treeCandidates:trees.length,treeCandidatesCap:candidateCap,treeAttempts:tries,
 branchNodes:nodes,branchBudget:totalBudget,perMain,perMainCapHits:perMainHits,budgetExhausted:nodes>=totalBudget,
 exactCombinationsChecked:combinations.tested,bestExactGap:Number.isFinite(combinations.bestGap)?combinations.bestGap:null,
 bestPlan:combinations.best,passingPlan:combinations.pass,
 candidateSummary:trees.map(t=>({mouth:t.mouth,mainLength:t.mainLength,cells:t.cells,coverage:t.coverage}))},null,2));
try{fs.unlinkSync(entry);fs.unlinkSync(bundle);}catch{}

/** Exact seeded differential test for the local scout-candidate search. */
'use strict';
const path = require('path');
const esbuild = require('esbuild');
const root = path.join(__dirname, '..');
const scoutBundle = path.join('/tmp', 'scout-local-differential-bundle.cjs');
const setupBundle = path.join('/tmp', 'scout-local-differential-setup.cjs');
esbuild.buildSync({entryPoints:[path.join(root,'src/game/scout-auto-explore.ts')],bundle:true,platform:'node',format:'cjs',outfile:scoutBundle,logLevel:'silent'});
esbuild.buildSync({entryPoints:[path.join(root,'src/units/setup.ts')],bundle:true,platform:'node',format:'cjs',outfile:setupBundle,logLevel:'silent'});
const scout = require(scoutBundle);
const setup = require(setupBundle);
const {computeReachable,computePath,cloneMoveOccupancy,keyOf} = setup;
let state = 0x103246;
function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/0x100000000;}
function makeMap(w,h){
  const hexes={}; const terrain=['laka','rownina','pustynia','wzgorza','gory','morze','plytkieMorze','polarny'];
  for(let q=0;q<w;q++)for(let r=0;r<h;r++){const key=`${q},${r}`;hexes[key]={coords:{q,r},terenBazowy:terrain[Math.floor(random()*terrain.length)],nakladka:random()<.2?'las':null,ulepszenie:random()<.4?(random()<.5?'droga':'drogaBrukowana'):null,rzeka:{obecna:random()<.12},wioska:{istnieje:random()<.08,ludnosc:1},wlasciciel:random()<.03?1:null};}
  return {szerokoscQ:w,wysokoscR:h,hexes,seed:state,riverPaths:[]};
}
function reference(unit,map,explored,occupied,sight,rng){
  const visible=new Set();
  for(let dq=-sight;dq<=sight;dq++)for(let dr=-sight;dr<=sight;dr++)if(Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr))<=sight){const k=keyOf(unit.q+dq,unit.r+dr);if(k in map.hexes)visible.add(k);}
  const reachable=computeReachable(unit,map,cloneMoveOccupancy(occupied));
  let bestLen=Infinity,best=null;
  for(const key of explored){const hex=map.hexes[key];if(!hex?.wioska?.istnieje||hex.wlasciciel!==null)continue;const {q,r}=hex.coords,k=keyOf(q,r);if(!visible.has(k)&&!reachable.has(k))continue;const p=computePath(unit,map,q,r,cloneMoveOccupancy(occupied));if(!p.length)continue;if(p.length<bestLen){bestLen=p.length;best={q,r};}}
  if(best)return best;
  reachable.delete(keyOf(unit.q,unit.r));
  const positive=[],zero=[];
  for(const key of reachable){const parts=key.split(',');if(parts.length!==2)continue;const q=Number(parts[0]),r=Number(parts[1]);if(!Number.isFinite(q)||!Number.isFinite(r))continue;const dq=q-unit.q,dr=r-unit.r;if(Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr))!==1)continue;const p=computePath(unit,map,q,r,cloneMoveOccupancy(occupied));if(p.length!==1)continue;
    const gain=scout.scoreMarginalReveal(unit.q,unit.r,q,r,explored,map,sight);
    if(gain>0)positive.push({q,r,gain});else if(gain===0)zero.push({q,r});
  }
  const pool=positive.length?positive:zero.map(c=>({...c,gain:0}));if(!pool.length)return null;
  let bestGain=-Infinity;const candidates=[];for(const c of pool){const score=c.gain+rng()*.001;if(score>bestGain+.0005){bestGain=score;candidates.length=0;candidates.push({q:c.q,r:c.r});}else if(Math.abs(score-bestGain)<=.0005)candidates.push({q:c.q,r:c.r});}
  return candidates.length?candidates[Math.floor(rng()*candidates.length)]:null;
}
for(let i=0;i<650;i++){
  const map=makeMap(1+(i%13),1+((i*7)%11));
  const keys=Object.keys(map.hexes);const pos=keys[Math.floor(random()*keys.length)].split(',').map(Number);
  const unit={id:'scout',ownerId:0,typeId:'Zwiadowca',category:'zwiadowca',q:pos[0],r:pos[1],ruch:6,ruchLeft:random()*2,autoExplore:true};
  const occupied=new Set();
  if(random()<.7)occupied.add(`${Math.floor(random()*map.szerokoscQ)},${Math.floor(random()*map.wysokoscR)}`);
  if(random()<.7)occupied.add(`${Math.floor(random()*map.szerokoscQ)},${Math.floor(random()*map.wysokoscR)}`);
  const explored=new Set(keys.filter(()=>random()<.45));
  const seq=Array.from({length:64},random);let a=0,b=0;const radius=i%6;
  const got=scout.pickScoutExploreTarget(unit,map,explored,occupied,radius,()=>seq[a++%seq.length]);
  const expected=reference(unit,map,explored,occupied,radius,()=>seq[b++%seq.length]);
  if(JSON.stringify(got)!==JSON.stringify(expected)||a!==b){console.error({i,got,expected,a,b});throw Error('differential mismatch');}
}
console.log('PASS: 650 seeded scout target comparisons, including edges, roads, rivers, terrain, huts, and unit blocking');

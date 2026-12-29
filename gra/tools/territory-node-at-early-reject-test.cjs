// Differential regression for the CITY_RANGE_CAP axial early reject.
const assert = require('node:assert/strict');
const esbuild = require('esbuild');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');

function distance(aq, ar, bq, br) {
  const as_ = -aq - ar, bs = -bq - br;
  return (Math.abs(aq - bq) + Math.abs(ar - br) + Math.abs(as_ - bs)) / 2;
}
function radius(n) {
  if (n.isFort) return 5;
  if (n.isOutpost) return 3;
  const raw = Number.isFinite(n.pop) ? Math.floor(n.pop) : 0;
  const p = raw <= 0 ? 0 : Math.min(Math.max(5, raw), 15);
  const c = Number.isFinite(n.captureTerritoryRadius) ? Math.max(0, Math.min(15, Math.floor(n.captureTerritoryRadius))) : 0;
  return Math.max(Math.min(15, p), c);
}
function oracle(q, r, nodes) {
  let bc=null, bcd=Infinity, bf=null, bfd=Infinity, bfo, bfs, centre=null;
  for (const n of nodes) {
    const d=distance(q,r,n.q,n.r); if(d>radius(n)) continue;
    if(n.isFort||n.isOutpost){ if(d===0&&centre===null) centre=n; const o=n.order; let better;
      if(bf!==null&&o&&bfo) better=o.turn!==bfo.turn?o.turn<bfo.turn:o.seq<bfo.seq; else better=d<bfd;
      if(better){bfd=d;bf=n;bfo=o;bfs=n.shieldsHex;}
    } else if(d<bcd){bcd=d;bc=n;}
  }
  if(centre!==null)return centre;
  if(bf!==null&&bc!==null&&bc.ownerId!==bf.ownerId&&bfs!==undefined&&bfs(q,r,bf.ownerId))return bf;
  if(bc!==null)return bc; return bf;
}
(async()=>{
 const outfile=path.join(os.tmpdir(),`territory-diff-${process.pid}.cjs`);
 await esbuild.build({entryPoints:[path.resolve(__dirname,'../src/map/territory.ts')],bundle:true,platform:'node',format:'cjs',outfile});
 const {territoryNodeAt}=require(outfile); fs.unlinkSync(outfile);
 const node=(q,r,props={})=>({q,r,pop:5,level:1,ownerId:1,...props});
 const shieldA=(q,r,id)=>q===5&&r===0&&id===2;
 const cases=[
  [0,0,[node(15,0,{pop:15,captureTerritoryRadius:19,ownerId:1}),node(16,0,{ownerId:2})]], // cap edge
  [0,0,[node(5,0,{isFort:true,order:{turn:2,seq:1},ownerId:2}),node(0,0,{isFort:true,order:{turn:3,seq:0},ownerId:3})]],
  [5,0,[node(0,0,{ownerId:1}),node(5,0,{isFort:true,ownerId:2,shieldsHex:shieldA})]],
  [0,0,[node(0,0,{isOutpost:true,ownerId:4}),node(0,0,{ownerId:5})]],
  [12,2,[node(0,0,{pop:5,captureTerritoryRadius:14,cityId:'captured'}),node(20,0,{ownerId:8})]],
 ];
 // Reproducible broad coverage across city/fort/outpost mixes, bounds and order ties.
 let seed=0x5eed1234; const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
 for(let t=0;t<4000;t++) { const ns=[]; for(let i=0,n=1+Math.floor(rand()*24);i<n;i++){const kind=Math.floor(rand()*10); ns.push(node(Math.floor(rand()*101)-50,Math.floor(rand()*101)-50,{pop:Math.floor(rand()*22)-2,isFort:kind===0,isOutpost:kind===1,ownerId:Math.floor(rand()*5),captureTerritoryRadius:Math.floor(rand()*20)-2,order:rand()<.4?{turn:Math.floor(rand()*5),seq:Math.floor(rand()*5)}:undefined,shieldsHex:rand()<.2?(_q,_r,id)=>((id+_q+_r)%2===0):undefined}));} cases.push([Math.floor(rand()*101)-50,Math.floor(rand()*101)-50,ns]); }
 for(const [q,r,nodes] of cases) assert.equal(territoryNodeAt(q,r,nodes),oracle(q,r,nodes),`mismatch at ${q},${r}`);
 console.log(`territoryNodeAt early reject differential: ${cases.length} cases passed`);
})().catch(e=>{console.error(e);process.exit(1)});

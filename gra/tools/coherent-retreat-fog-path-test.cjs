'use strict';
// Exact actual product modules and main fog helpers; no WebGL/DOM or visual/performance claim.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const GRA=path.resolve(__dirname,'..');
const ts=require(path.join(GRA,'node_modules','typescript'));
const esbuild=require(path.join(GRA,'node_modules','esbuild'));
function fogFactory(mainSource,V) {
  const tree=ts.createSourceFile('main.ts',mainSource,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  if(tree.parseDiagnostics.length)throw Error('main parse error');
  const names=['revealAlongPathForStack','revealPathForOwner','revealCoherentRetreatPaths'], found=new Map(names.map(name=>[name,[]]));
  function visit(n){if(ts.isFunctionDeclaration(n)&&n.name&&found.has(n.name.text))found.get(n.name.text).push(n);ts.forEachChild(n,visit);}
  visit(tree);
  const fragments=names.map(name=>{const rows=found.get(name);if(rows.length!==1||!rows[0].body)throw Error('not unique '+name);return rows[0].getText(tree);});
  const js=ts.transpileModule(fragments.join('\n'),{compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.None},reportDiagnostics:true});
  if(js.diagnostics?.length)throw Error('fog helper transpile diagnostics');
  return (units,map,unitSight)=>{
    const explored=new Set(),byOwner=new Map();
    const ctx=vm.createContext({units,map,unitSight,explored,addExplored:V.addExplored,computeVisibleAlongPath:V.computeVisibleAlongPath,
      HUMAN_OWNER_PRIMARY:0,isHuman:id=>id===0||id===3,exploredForOwner:id=>{if(!byOwner.has(id))byOwner.set(id,new Set());return byOwner.get(id);}},
      {codeGeneration:{strings:false,wasm:false}});
    vm.runInContext(js.outputText,ctx,{timeout:1000});
    return {explored,byOwner,reveal:paths=>ctx.revealCoherentRetreatPaths(paths)};
  };
}
function runChecks(P,V,defs,makeFog) {
  function check(x,m){if(!x)throw Error(m); count++; console.log('PASS '+m);}
  let count=0;
  const U=(id,owner,q,r,extra={})=>({id,ownerId:owner,q,r,typeId:'Konnica',hp:100,ruchLeft:4,category:'konnica',...extra});
  const sight=V.buildUnitSightResolver(defs);
  const pts=(p)=>p.map(h=>h.q+','+h.r).join('|');
  const dist=(a,b)=>(Math.abs(a.q-b.q)+Math.abs(a.r-b.r)+Math.abs(a.q+a.r-b.q-b.r))/2;
  const map={hexes:{}}; for(let q=-12;q<=12;q++)for(let r=-12;r<=12;r++)map.hexes[q+','+r]={};
  const pass=(...p)=>{const a=new Set(p);return(q,r)=>a.has(q+','+r)};
  const pre=(units,atk,def,legal,cap=2)=>P.applyDefenderPreBattleRetreat({units,cities:[],stackLimit:cap,battleQ:0,battleR:0,atkRoster:atk,defRoster:def,isPassableHex:legal,isUnitAt:(q,r,ex)=>units.some(x=>x.id!==ex&&x.q===q&&x.r===r)});
  function fixture(owner=0) {
    const atk=U('atk',7,-1,0), a=U('a',owner,1,0,{stackGroupId:'same',isGeneral:true}),b=U('b',owner,1,0,{stackGroupId:'same'});
    const low1=U('low1',owner,2,0,{typeId:'Falanga'}),low2=U('low2',owner,2,0,{typeId:'Falanga'});
    return {atk,def:[a,b],units:[atk,a,b,low1,low2]};
  }
  function battle(f,legal,winner='remis',extra={}) {
    return P.applyPostBattleMap({units:f.units,map,cities:[],stackLimit:2,battleQ:0,battleR:0,atkAnchor:f.atk,atkRoster:[f.atk],defRoster:f.def,atkStart:new Map([[f.atk.id,{q:f.atk.q,r:f.atk.r}]]),winner,
      manualSurvivors:[f.atk,...f.def].map(u=>({id:String(u.id),hp:u.hp})),getDef:()=>({health:100,'Rola (linia)':'Wręcz'}),maxHpOf:()=>100,isPassableHex:legal,isUnitAt:(q,r,ex)=>f.units.some(x=>x.id!==ex&&x.q===q&&x.r===r),...extra});
  }
  // Real detour via an occupied friendly low-sight hex. Endpoint-only is provably wrong.
  const f=fixture(), path=pre(f.units,[f.atk],f.def,pass('1,0','2,0','2,1'));
  check(path.length===2,'prebattle paths for both moved units');
  check(path.every(x=>x.ownerId===0&&pts(x.pathHexes)==='1,0|2,0|2,1'),'exact BFS bend retained');
  check(path[0].pathHexes!==path[1].pathHexes&&path[0].pathHexes[0]!==path[1].pathHexes[0],'independent trace copies');
  check(f.def.every(x=>x.q===2&&x.r===1&&x.stackGroupId==='same'),'same group destination and identity');
  check(f.units.filter(x=>x.id.startsWith('low')).every(x=>x.q===2&&x.r===0),'nonmoving neighbors untouched');
  const a=f.def[0], candidate='6,-4', origin={q:1,r:0}, end={q:2,r:1};
  check(sight(a)===4&&sight(f.units[3])===1,'actual unit sight data');
  const endpoints=V.computeVisibleAlongPath([origin,end],map,sight(a)), low=V.computeVisibleAlongPath([{q:2,r:0}],map,sight(f.units[3]));
  check(!endpoints.has(candidate)&&!low.has(candidate)&&V.computeVisibleAlongPath(path[0].pathHexes,map,sight(a)).has(candidate),'detour reveals hex unseen by endpoints and low-sight stack');
  const fog=makeFog(f.units,map,sight);
  fog.reveal(path);check(fog.explored.has(candidate),'actual main helper applies full path to primary');
  const f2=fixture(3), p2=pre(f2.units,[f2.atk],f2.def,pass('1,0','2,0','2,1')), fog2=makeFog(f2.units,map,sight);
  fog2.reveal(p2);check(fog2.byOwner.get(3)?.has(candidate)&&!fog2.explored.has(candidate),'inactive secondary human isolated fog');
  const f3=fixture(5), p3=pre(f3.units,[f3.atk],f3.def,pass('1,0','2,0','2,1')), fog3=makeFog(f3.units,map,sight);
  fog3.reveal(p3);check(fog3.explored.size===0&&!fog3.byOwner.has(5),'AI trace never reveals human fog');
  const stale=makeFog(f.units,map,sight);
  stale.reveal([{...path[0],unitId:'missing'},{...path[0],ownerId:3},{...path[0],pathHexes:[origin]}]);
  check(stale.explored.size===0&&stale.byOwner.size===0,'missing ID, mismatched owner and endpoint rejected');
  const blocked=fixture(), no=pre(blocked.units,[blocked.atk],blocked.def,pass('1,0','2,0'));
  check(no.length===0&&blocked.def.every(x=>x.q===1&&x.r===0),'no complete legal route, no movement and no trace');
  const splitAt=U('x',7,-1,0), split=[U('g',0,1,0,{isGeneral:true,stackGroupId:'s'}),U('x1',0,1,0,{stackGroupId:'s'}),U('x2',0,1,0,{stackGroupId:'s'})];
  const sp=pre([splitAt,...split],[splitAt],split,pass('1,0','2,0','2,1'));
  check(sp.length===3&&new Set(sp.map(x=>x.unitId)).size===3,'capacity split covers all survivors exactly once');
  check(new Set(split.map(x=>x.q+','+x.r)).size===2,'capacity split preserves two adjacent subsets');
  check(sp.every(x=>x.pathHexes.every((h,i)=>i===0||dist(h,x.pathHexes[i-1])===1)&&pts(x.pathHexes.slice(-1))===pts([split.find(u=>u.id===x.unitId)])),'split path ends at actual assigned subset tile and adjacent steps');
  check(split[0].stackGroupId==='s'&&split.some(x=>x.stackGroupId!=='s'),'commander primary identity and reserve identity preserved');
  // Tie invokes coherent route for both sides, with no legacy twoHex status.
  const tie=fixture(), tieRes=battle(tie,pass('-1,0','-2,0','1,0','2,0','2,1'));
  check(tieRes.coherentRetreatPaths.some(x=>x.unitId==='atk')&&tieRes.coherentRetreatPaths.some(x=>x.unitId==='a'),'tie traces both sides');
  check(tieRes.retreatedTwoHexIds.length===0&&tieRes.retreatNoTwoHexRouteIds.length===0,'tie does not relabel old cascade fields');
  // Field fallback after 2/1 cascade fails: only coherent path records members, not old success IDs.
  const fb=fixture(), fbRes=battle(fb,pass('1,0','2,0','2,1'),'atakujacy');
  check(fbRes.coherentRetreatPaths.length===2&&fbRes.retreatedTwoHexIds.length===0&&fbRes.retreatNoTwoHexRouteIds.length===2,'field fallback trace distinct from historical cascade outcomes');
  // Successful old two-hex cascade: no new coherent path, old status retained.
  const old=fixture();old.units=old.units.filter(x=>!x.id.startsWith('low'));const oldRes=battle(old,()=>true,'atakujacy');
  check(oldRes.coherentRetreatPaths.length===0&&oldRes.retreatedTwoHexIds.length===2,'legacy successful cascade unchanged');
  console.log(count+' PASS / 0 FAIL');
  return count;
}
function main(){
 const result=esbuild.buildSync({stdin:{contents:"export * as P from './src/game/post-battle-map.ts'; export * as V from './src/game/visibility.ts';",resolveDir:GRA,sourcefile:'coherent-retreat-fog-entry.ts'},
   bundle:true,platform:'node',format:'cjs',target:'es2020',write:false,logLevel:'silent'});
 if(result.errors.length||result.warnings.length||result.outputFiles.length!==1)throw Error('bundle result');
 const module={exports:{}};
 const ctx=vm.createContext({module,exports:module.exports},{codeGeneration:{strings:false,wasm:false}});
 vm.runInContext(result.outputFiles[0].text,ctx,{timeout:3000});
 const {P,V}=module.exports;
 const defs=JSON.parse(fs.readFileSync(path.join(GRA,'data/units.json'),'utf8'));
 runChecks(P,V,defs,fogFactory(fs.readFileSync(path.join(GRA,'src/main.ts'),'utf8'),V));
}
main();

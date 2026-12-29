'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const vm=require('node:vm');
const MAIN_PATH=path.resolve(__dirname,'main.pinned.ts');
const PLAN_PATH=path.resolve(__dirname,'empire-recruit-plan.pinned.ts');
const INDEX_PATH=path.resolve(__dirname,'../host-task14-cfbe3ae0-02/index.html');
const PINS={
 main:{bytes:3088749,sha256:'46c900a54981cc3e07e23c248e32025474d0b75a4561bc742bfc5b97b7edfe7e'},
 plan:{bytes:11044,sha256:'96ea62fc9ae9fea75eba9ca5f05d724383d45279e722c32bf50b9155697e66d3'},
 index:{bytes:21656369,sha256:'6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'},
};
function digest(bytes){return crypto.createHash('sha256').update(bytes).digest('hex');}
function verify(file,pin){const b=fs.readFileSync(file);const actual=digest(b);if(b.length!==pin.bytes||actual!==pin.sha256)throw new Error(`BLOCK: pinned source mismatch ${file} (${b.length}/${actual})`);return{path:file,bytes:b.length,sha256:actual};}
const mainPin=verify(MAIN_PATH,PINS.main);const planPin=verify(PLAN_PATH,PINS.plan);const indexPin=verify(INDEX_PATH,PINS.index);
function extractBody(source,name,marker){
 const start=source.indexOf(`function ${name}(`);if(start<0)throw new Error(`BLOCK: source function missing ${name}`);
 const m=source.indexOf(marker,start);if(m<0)throw new Error(`BLOCK: signature marker missing for ${name}`);
 const open=m+marker.length-1;if(source[open]!=='{')throw new Error(`BLOCK: malformed signature marker for ${name}`);
 let depth=0,quote='',escape=false,lineComment=false,blockComment=false;
 for(let i=open;i<source.length;i++){
  const c=source[i],n=source[i+1];
  if(lineComment){if(c==='\n')lineComment=false;continue;}
  if(blockComment){if(c==='*'&&n==='/'){blockComment=false;i++;}continue;}
  if(quote){if(escape){escape=false;continue;}if(c==='\\'){escape=true;continue;}if(c===quote)quote='';continue;}
  if(c==='/'&&n==='/'){lineComment=true;i++;continue;}if(c==='/'&&n==='*'){blockComment=true;i++;continue;}
  if(c==='"'||c==="'"||c==='`'){quote=c;continue;}
  if(c==='{')depth++;else if(c==='}'&&--depth===0)return source.slice(open+1,i);
 }
 throw new Error(`BLOCK: unterminated body ${name}`);
}
function eraseKnownTypes(name,body){let out=body;const replacements=name==='planEmpireRecruitment'?
 [[/const rejected: \{ cityId: string; reason: string \}\[\] = \[\];/g,'const rejected = [];'],[/const pool: \{ c: RecruitCityInput; added: number; cap: number \}\[\] = \[\];/g,'const pool = [];'],[/let best: \(typeof pool\)\[number\] \| null = null;/g,'let best = null;']]:
 name==='empireRecruitCityInputs'?
 [[/const inputs: RecruitCityInput\[\] = \[\];/g,'const inputs = [];']]:
 name==='executeEmpireRecruitment'?
 [[/const none = \(message: string\): EmpireRecruitOutcome =>/g,'const none = (message) =>'],[/const perCityMap = new Map<string, number>\(\);/g,'const perCityMap = new Map();'],[/let candidates: RecruitCityInput\[\] =/g,'let candidates ='],[/const refused = new Set<string>\(\);/g,'const refused = new Set();'],[/const perCity: RecruitAssignment\[\] =/g,'const perCity =']]:
 name==='maxAffordableEmpireRecruits'?
 [[/let limiter: string \| null = null;/g,'let limiter = null;'],[/const take = \(n: number, why: string\): void =>/g,'const take = (n, why) =>']]:[];
 for(const [repl,txt]of replacements){const before=out;out=out.replace(repl,txt);if(before===out)throw new Error(`BLOCK: expected TS erasure not found in ${name}: ${repl}`);}
 const bad=/(?:const|let)\s+\w+\s*:\s*(?:string|number|boolean|Recruit|Set|Map|\{)|new (?:Map|Set)<[^>]+>|\(\w+:\s*(?:string|number|boolean)/.exec(out);
 if(bad)throw new Error(`BLOCK: unsupported TypeScript syntax remained in ${name}: ${bad[0]}`);
 return out;
}
const mainSource=fs.readFileSync(MAIN_PATH,'utf8');const planSource=fs.readFileSync(PLAN_PATH,'utf8');
const sourceBodies={
 purchaseRecruitmentUnit:extractBody(mainSource,'purchaseRecruitmentUnit','): boolean {'),
 empireRecruitCityInputs:extractBody(mainSource,'empireRecruitCityInputs',': { inputs: RecruitCityInput[]; koszt: number } {'),
 empireRecruitCityKoszt:extractBody(mainSource,'empireRecruitCityKoszt','): number {'),
 orderEmpireRecruitment:extractBody(mainSource,'orderEmpireRecruitment','): { message: string; changed: boolean; accepted: number } {'),
 toCount:extractBody(planSource,'toCount','): number {'),
 planEmpireRecruitment:extractBody(planSource,'planEmpireRecruitment','): RecruitPlan {'),
 maxAffordableEmpireRecruits:extractBody(planSource,'maxAffordableEmpireRecruits','): RecruitAffordResult {'),
 executeEmpireRecruitment:extractBody(planSource,'executeEmpireRecruitment','): EmpireRecruitOutcome {'),
};
const executable=Object.fromEntries(Object.entries(sourceBodies).map(([name,body])=>[name,eraseKnownTypes(name,body)]));
function sourceEvidence(){return{main:{...mainPin,gitBlob:'ccdd8a34a461ae14804a1750eff933bb06b64bc3'},planner:{...planPin,gitBlob:'e2770d1d36ca391ac9959124d47884b280e2af04'},frozenIndex:indexPin,sourceCommit:'0168941e3d084207402bd8fc4c21457764b3f703',indexTree:'cfbe3ae0d762634ad423cfb641ab46e4d3675f81',bodySha256:Object.fromEntries(Object.entries(sourceBodies).map(([n,b])=>[n,digest(Buffer.from(b))]))};}
function createRuntime(cityCount,{baseCost=10,unitManpower=2,initialGold=100000,initialManpowerPerCity=1000}={}){
 if(!Number.isInteger(cityCount)||!([12,42].includes(cityCount)))throw new Error('BLOCK: only 12 or 42 city fixture is supported');
 const cities=Array.from({length:cityCount},(_,i)=>({id:`city-${String(i+1).padStart(2,'0')}`,name:`City ${i+1}`,ownerId:0,q:i,r:0,manpower:initialManpowerPerCity}));
 const cityProd=new Map();let gold=initialGold;let uiCallbackCount=0;let dirtyCallbackCount=0;
 const unitId='Warrior',rallyId='general-test';
 const unitDef={Jednostka:unitId,Typ:'Melee'};const data={units:[unitDef]};
 const row={id:unitId,nazwa:unitId,koszt:baseCost,kind:'jednostka'};
 const context={cities,cityProd,units:[],data,map:{},player:{kosztJednostekPace:'niski'},CITY_SIEGE_RECRUIT_BLOCK_PL:'siege',
  UNIT_POPULATION_COST:0,SUPER_UNIT_LIMIT_BLOCK_PL:'limit',recruitFollowGeneralDefault:false,
  ME:()=>0,isMe:owner=>owner===0,ownerTreasury:owner=>owner===0?gold:0,setOwnerTreasury:(owner,value)=>{if(owner!==0)throw new Error('unexpected owner');gold=value;},
  isCityUnderSiege:()=>false,hexHasRoomFor:()=>true,armyStackLimit:()=>999999,stackLimitBlockMessage:()=> 'stack',
  showHintMessage:()=>{uiCallbackCount++;},unitDefForGate:null,
  superUnitLimitViolation:()=>null,reservedUnitTypeNamesForOwner:()=>new Set(),navalUnitWaterGateOk:()=>true,
  empireEpochForOwner:()=>1,civManpowerMultsForOwner:()=>({maxMult:1,costMult:1}),
  canAffordUnitManpowerEmpire:()=>true,unitProductionItem:(id,_data,_bonus,_pace,_owner)=>id===unitId?{id,koszt:baseCost,nazwa:unitId}:null,
  civBonusyForOwnerId:()=>[],effectiveGameDifficultyForOwner:()=> 'normal',unitStockCost:()=>({}),ownerResourceStockAll:()=>({}),
  pickUnitRecruitHint:()=>null,missingStockFor:()=>({}),stockResourceLabel:k=>k,
  unitManpowerCostForType:()=>unitManpower,empireManpowerCurrent:()=>cities.reduce((n,c)=>n+c.manpower,0),
  tryDeductUnitSpawnCostsEmpire:(_cities,cityId)=>{const city=cities.find(c=>c.id===cityId);if(!city||city.manpower<unitManpower)return{ok:false,manpower:city?.manpower??0};return{ok:true,manpower:city.manpower-unitManpower};},
  deductManpowerFromEmpire:()=>true,markCityStateDirty:()=>{dirtyCallbackCount++;},pendingLedgerSink:()=>null,
  deductBuildingStockCostAcrossCities:()=>{},enqueueRecruitment:(prod,item)=>({...prod,rekrutacja:[...(prod.rekrutacja??[]),item]}),
  recruitRallyStamp:id=>({followGeneral:true,rallyGeneralId:id}),recruitFollowGeneralForOrder:()=>({followGeneral:true}),
  updateHud:()=>{uiCallbackCount++;},refreshCityPanelIfOpen:()=>{uiCallbackCount++;},refreshEmpireRecruitPanel:()=>{uiCallbackCount++;},
  validateRecruitGeneral:()=>rallyId,recruitPanelPurchasableUnits:()=>[row],
 };
 vm.createContext(context);
 for(const name of ['toCount','planEmpireRecruitment','maxAffordableEmpireRecruits','executeEmpireRecruitment'])
  vm.runInContext(`function ${name}(${name==='toCount'?'n':name==='planEmpireRecruitment'?'_typ, ilosc, miasta':name==='maxAffordableEmpireRecruits'?'a':'args'}) { ${executable[name]} }`,context,{timeout:1000});
 vm.runInContext(`function empireRecruitCityInputs(unitId) { ${executable.empireRecruitCityInputs} }\nfunction empireRecruitCityKoszt(cityId,unitId,fallback) { ${executable.empireRecruitCityKoszt} }\nfunction purchaseRecruitmentUnit(cityId,itemId,koszt,ownerId=0,quantity=1,opts={}) { ${executable.purchaseRecruitmentUnit} }\nfunction orderEmpireRecruitment(unitId,quantity) { ${executable.orderEmpireRecruitment} }`,context,{timeout:1000});
 return{order:(quantity)=>context.orderEmpireRecruitment(unitId,quantity),get gold(){return gold;},get manpower(){return cities.reduce((n,c)=>n+c.manpower,0);},queues:()=>cities.map(c=>({cityId:c.id,items:(cityProd.get(c.id)?.rekrutacja??[]).map(x=>({id:x.id,koszt:x.koszt,rallyGeneralId:x.rallyGeneralId}))})),cityCount:()=>cities.length,baseCost,unitManpower,initialGold,initialManpower:cityCount*initialManpowerPerCity,callbacks:()=>({uiCallbackCount,dirtyCallbackCount})};
}
module.exports={PINS,sourceEvidence,createRuntime,extractBody,eraseKnownTypes};




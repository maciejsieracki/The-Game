'use strict';
// Exact source-function regression for the empire recruitment UI path. No WebGL or game bootstrap.
// Usage: node tools/empire-recruit-distribution-regression.cjs [--expect-old] [--source-root=<gra>]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const strip=require('node:module').stripTypeScriptTypes;
const root=process.argv.find(x=>x.startsWith('--source-root='))?.slice(14)||path.resolve(__dirname,'..');
const old=process.argv.includes('--expect-old');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const src=read('src/main.ts'),ui=read('src/ui/empireRecruitPanel.ts');
function fn(s,name,indent=''){
 const start=s.indexOf(indent+'function '+name+'(');
 assert(start>=0,name);
 const end=s.indexOf('\n'+indent+'}\n',start);
 assert(end>start,name+' end');
 return s.slice(start,end+indent.length+2);
}
function pure(p,names,extra={}){
 let s=read(p).replace(/^import[^\n]*\n/gm,'').replace(/^export\s+/gm,'');
 return new Function(...Object.keys(extra),strip(s,{mode:'transform'})+'\nreturn {'+names.join(',')+'}')(...Object.values(extra));
}
const planner=pure('src/game/empire-recruit-plan.ts',['executeEmpireRecruitment','planEmpireRecruitment','maxAffordableEmpireRecruits']);
const stack=pure('src/game/army-stack-limit.ts',['stackFreeSlots','hexHasRoomFor','stackLimitBlockMessage','canJoinStackAt']);
const rally=pure('src/game/recruit-general.ts',['resolveRecruitGeneral','recruitRallyStamp','pickRallyGeneral']);
const ps=read('src/game/production.ts');
const prodNames=['enqueueRecruitment','superUnitLimitViolation','recruitFollowGeneralForOrder'];
const prodText=prodNames.map(n=>fn(ps.replace(/^export\s+/gm,''),n)).join('\n');
const prod=new Function('SUPER_UNIT_LIMIT_BLOCK_PL',strip(prodText,{mode:'transform'})+'\nreturn {'+prodNames.join(',')+'}')('limit');
const mainNames=['purchaseRecruitmentUnit','empireRecruitCityInputs','empireRecruitRows','validateRecruitGeneral','orderEmpireRecruitment','empireRecruitCityKoszt'];
const mainText=mainNames.map(n=>fn(src,n,'    ')).join('\n');
const uiText=['onClick','orderAll'].map(n=>fn(ui,n)).join('\n');
const types=['Rydwan mykeński','Wojownik mykeński'];
const idA=types[0],idB=types[1];
function scenario({caps=[20,20,20,20,20],gold=6000,manpower=1000,stock=1000,seedQueue=[],selected='G1',eligibleB=true}={}){
 const cities=['Ateny','B','C','D','E','Foreign','Blocked','Ineligible'].map((name,i)=>({id:String(i),name,q:i,r:0,ownerId:i===5?1:0,manpower:0,siege:i===6,eligible:i<7}));
 const cityProd=new Map();let treasury=gold,mp=manpower,wood=stock,hud=0,refresh=0;
 const units=[{id:'G1',ownerId:0,q:100,r:0,isGeneral:true,hp:1},{id:'G2',ownerId:0,q:99,r:0,isGeneral:true,hp:1}];
 const limit=20;
 for(let j=0;j<5;j++)for(let n=0;n<limit-caps[j];n++)units.push({id:'living'+j+'-'+n,ownerId:0,q:j,r:0});
 for(const [cityId,entry] of seedQueue)cityProd.set(String(cityId),{kolejka:[],postep:0,rekrutacja:[entry]});
 const defs=types.map((Jednostka,i)=>({Jednostka,Typ:'Land',cost:i?36:60,mp:i?3:5,wood:i?1:2}));
 const data={units:defs},def=id=>defs.find(x=>x.Jednostka===id);
 const item=id=>({kind:'jednostka',id,nazwa:id,koszt:def(id).cost});
 const catalogue=c=>!c.eligible?[]:types.filter(id=>id!==idB||eligibleB).map(item);
 const drafts=new Map(),messages=[],orders=[];
 const e={...planner,...stack,...rally,...prod,ME:()=>0,isMe:o=>o===0,cities,units,cityProd,data,
  armyStackLimit:()=>limit,ownerTreasury:()=>treasury,setOwnerTreasury:(_o,n)=>{treasury=n;},
  ownerResourceStockAll:()=>({drewno:wood}),unitStockCost:d=>({drewno:d?.wood??0}),
  unitManpowerCostForType:id=>def(id)?.mp??0,empireManpowerSpendable:l=>l.availableRoom,
  manpowerLedgerForOwner:()=>({overLimit:0,availableRoom:mp}),
  empireManpowerCurrent:()=>mp,deductManpowerFromEmpire:(_c,_o,_ep,n)=>{if(n>mp)return false;mp-=n;return true;},
  tryDeductUnitSpawnCostsEmpire:(_c,cityId,_o,_ep,_pop,_max,id)=>{let n=def(id).mp;if(n>mp)return {ok:false};mp-=n;return {ok:true,manpower:0};},
  canAffordUnitManpowerEmpire:(_c,_o,_city,_ep,_pop,_max,id)=>mp>=def(id).mp,
  missingStockFor:(p,c)=>Object.fromEntries(Object.entries(c).filter(([k,v])=>v>(p[k]??0))),
  pickUnitRecruitHint:(p,d)=>p.drewno<d.wood?'wood':null,
  deductBuildingStockCostAcrossCities:(_c,_o,v)=>{wood-=v.drewno??0;},
  unitProductionItem:id=>item(id),recruitPanelPurchasableUnits:catalogue,
  empireEpochForOwner:()=>1,civManpowerMultsForOwner:()=>({maxMult:1,costMult:1}),
  civBonusyForOwnerId:()=>({}),effectiveGameDifficultyForOwner:()=> 'normal',
  player:{},map:{},navalUnitWaterGateOk:()=>true,isCityUnderSiege:(_c,c)=>c.siege,
  reservedUnitTypeNamesForOwner:()=>new Set(),SUPER_UNIT_LIMIT_BLOCK_PL:'limit',CITY_SIEGE_RECRUIT_BLOCK_PL:'siege',
  UNIT_POPULATION_COST:{},showHintMessage:msg=>messages.push(msg),markCityStateDirty:()=>{},refreshEmpireRecruitPanel:()=>{},
  updateHud:()=>hud++,refreshCityPanelIfOpen:()=>refresh++,pendingLedgerSink:()=>()=>{},
  isCivilianUnit:()=>false,humanizeId:id=>id,recruitFollowGeneralDefault:true,
  console:{log(){},warn(){},error(){}},drafts,getEmpireRecruitDraft:id=>drafts.get(id)??0,
  clampQty:n=>Math.max(0,Math.floor(n)),liveHost:r=>r,render(){},syncControls(){},syncAffordability(){},
 };
 const assembly=strip(mainText+'\n'+uiText,{mode:'transform'});
 const make=new Function(...Object.keys(e),'selected','let recruitGeneralId=selected;let lastMessage="";let panelCfg;'+assembly+
  '\n panelCfg={getRows:empireRecruitRows,getBudget:()=>({manpowerOverLimit:false}),onOrder:orderEmpireRecruitment};return {onClick,orderAll,orderEmpireRecruitment,rows:empireRecruitRows,setGeneral:x=>{recruitGeneralId=x},getMessage:()=>lastMessage};');
 const api=make(...Object.values(e),selected);
 function click(act,id){let row={getAttribute:k=>k==='data-unit'?id:null};let btn={getAttribute:k=>k==='data-erp'?act:null,closest:()=>row};api.onClick({currentTarget:{},target:{closest:()=>btn}});}
 const counts=id=>cities.slice(0,5).map(c=>(cityProd.get(c.id)?.rekrutacja??[]).filter(q=>q.id===id).length);
 const queued=()=>cities.flatMap(c=>(cityProd.get(c.id)?.rekrutacja??[]).map(x=>({...x,cityId:c.id})));
 return {click,drafts,counts,queued,api,balances:()=>({gold:treasury,manpower:mp,stock:wood,hud,refresh}),cities,cityProd};
}
function ordered(s,act,q,id=idA){s.drafts.set(id,q);s.click(act,id);}
const eq=(a,b)=>assert.deepEqual(a,b);
let s=scenario();ordered(s,'go-all',10);eq(s.counts(idA),[2,2,2,2,2]);eq(s.balances(),{gold:5400,manpower:950,stock:980,hud:1,refresh:1});eq(s.drafts.get(idA),0);
assert(s.queued().every(x=>x.rallyGeneralId==='G1'&&x.followGeneral===true&&x.manpowerCostPaid===5&&Number(x.cityId)<5));
s=scenario();ordered(s,'go',10);eq(s.counts(idA),[2,2,2,2,2]);eq(s.drafts.get(idA),10);
s=scenario({caps:[20,1,1,1,1]});ordered(s,'go-all',10);const partial=s.counts(idA);eq(partial,old?[10,0,0,0,0]:[6,1,1,1,1]);eq(s.balances(),{gold:5400,manpower:950,stock:980,hud:1,refresh:1});
let same=scenario({caps:[20,1,1,1,1]});ordered(same,'go',10);eq(same.counts(idA),partial);
let ones=scenario({caps:[20,1,1,1,1]});for(let i=0;i<10;i++)ordered(ones,'go',1);eq(ones.counts(idA),old?[2,1,1,1,1]:[6,1,1,1,1]);
console.log(old?'OLD RED: bulk10 concentrates [10,0,0,0,0] despite four valid 1-slot cities; row1×10 reaches all five but accepts only six. Same qty10 both real UI routes equivalent.':'NEW GREEN: bulk10 [6,1,1,1,1] fills each eligible slot; same qty10 and repeated row1 equivalent.');
s=scenario({caps:[1,1,1,1,1]});ordered(s,'go-all',10);eq(s.counts(idA),old?[0,0,0,0,0]:[1,1,1,1,1]);eq(s.drafts.get(idA),old?10:5);eq(s.balances().gold,old?6000:5700);
s=scenario({gold:180,manpower:1000,stock:1000});ordered(s,'go-all',10);eq(s.counts(idA),[1,1,1,0,0]);eq(s.balances().gold,0);eq(s.drafts.get(idA),7);
s=scenario({manpower:10});ordered(s,'go-all',10);eq(s.queued().length,2);eq(s.balances().manpower,0);
s=scenario({stock:4});ordered(s,'go-all',10);eq(s.queued().length,2);eq(s.balances().stock,0);
s=scenario({caps:[2,2,2,2,2],gold:1000});s.drafts.set(idA,5);s.drafts.set(idB,5);s.click('go-all');eq(s.counts(idA),[1,1,1,1,1]);eq(s.counts(idB),[1,1,1,1,1]);eq(s.balances(),{gold:520,manpower:960,stock:985,hud:2,refresh:2});
s=scenario({caps:[20,20,20,20,20]});ordered(s,'go-all',5);s.api.setGeneral('G2');ordered(s,'go-all',5);for(let i=0;i<5;i++){let q=s.cityProd.get(String(i)).rekrutacja;eq(q.map(x=>x.rallyGeneralId),['G1','G2']);assert(q.every(x=>x.followGeneral));}
s=scenario({selected:null});ordered(s,'go-all',10);eq(s.queued().length,0);eq(s.balances().gold,6000);
s=scenario({caps:[2,2,2,2,2],seedQueue:[[0,{id:'existing',rallyGeneralId:'old'}]]});ordered(s,'go-all',10);eq(s.queued().find(x=>x.id==='existing').rallyGeneralId,'old');if(!old)eq(s.queued().filter(x=>x.id===idA).length,9);
let purchases=[];let rr=planner.executeEmpireRecruitment({typLabel:'test',ilosc:5,miasta:[{cityId:'a',canRecruit:true,queueLength:0,queuedOfType:0,maxNewSlots:2},{cityId:'b',canRecruit:true,queueLength:0,queuedOfType:0,maxNewSlots:3}],purchase:(id,n)=>{purchases.push([id,n]);return id==='a';}});eq(rr.accepted,old?4:2);eq(purchases,old?[['a',2],['b',3],['a',2]]:[['a',2],['b',3]]);
if(!old){
 const merge=pure('src/game/army-follow-auto-merge.ts',['pinnedFollowMergeScope'],{...stack,...rally});
 const g1={id:'G1',ownerId:0,isGeneral:true,q:0,r:0,hp:5},g2={id:'G2',ownerId:0,isGeneral:true,q:1,r:0,hp:5},u={id:'u',ownerId:0,q:1,r:0,followGeneral:true,rallyGeneralId:'G1'};
 eq(merge.pinnedFollowMergeScope([g1,g2,u],[u],[g2]),{kind:'skip'});eq(merge.pinnedFollowMergeScope([g1,g2,u],[u],[g1,g2]),{kind:'target',generalId:'G1'});
 const gs=pure('src/game/generals.ts',['generalFollowDestination','nearestLivingGeneral']);
 const quick=pure('src/game/generalQuickFollow.ts',['planEnabledGeneralFollowMarches'],{...rally,...gs});let target;
 eq(quick.planEnabledGeneralFollowMarches([g1,g2,u],()=>false,(_u,_p,id)=>{target=id;return true}),['u']);eq(target,'G1');
}
console.log('PASS production source extraction UI go/go-all, allocator, actual purchase and queue, 10/5 sufficient, partial capacity, affordability gold/MP/stock, mixed types, ineligible/foreign/siege, selected generals FIFO/stamps, retry capacity'+(old?' (historical RED observed)':' + pinned follow'));

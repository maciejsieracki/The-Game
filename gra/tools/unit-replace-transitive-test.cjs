'use strict';
// Exact source-function controls, no browser/map/IDB I/O or build. node tools/unit-replace-transitive-test.cjs [--expect-old]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const strip=require('node:module').stripTypeScriptTypes, root=process.argv.find(x=>x.startsWith('--source-root='))?.slice(14)||path.resolve(__dirname,'..'),old=process.argv.includes('--expect-old');
const read=p=>fs.readFileSync(path.join(root,p),'utf8'),json=p=>JSON.parse(read(p));
const prod=read('src/game/production.ts'),main=read('src/main.ts'),stock=read('src/game/building-stock-cost.ts'),up=read('src/game/building-upgrades.ts'),tempo=read('src/game/unit-cost-tempo.ts'),cost=read('src/game/unit-replace-cost.ts'),exec=read('src/game/unit-replace-execute.ts'),save=read('src/game/save.ts'),ambush=read('src/game/ambush.ts');
function fn(s,n,indent=''){const marker=indent+'function '+n+'(';let i=s.indexOf(marker);assert(i>=0,n);let j=s.indexOf('\n'+indent+'}',i);assert(j>i,n+' end');return s.slice(i,j+indent.length+2)}
function decl(s,n,end=';'){let i=s.indexOf('const '+n);assert(i>=0,n);let j=s.indexOf(end,i);assert(j>i,n+' declaration end');return s.slice(i,j+end.length)}
const P=['epochNumber','findUnit','unitAllowedForCivNation','isBlankReplacement','isMeleeInfantryType','availabilityCivNation','isCivSpecialReplacement','isBuildingSupersededByUpgrade','empireStockHas','stripDiacritics','civMatrixCostDiscount','civRecruitmentDiscount','unitCostFromDef','unitRecruitEraExtraMultiplier','applyUnitRecruitEraExtra','unitRecruitBaseMoneyCost','unitMoneyCost','unitProductionItem','availableReplacementsFor','unitStockShortfallLabel','superUnitLimitViolation'];
const pieces=[
 'const miastoParams='+JSON.stringify(json('data/miasto-params.json'))+';',
 'const unitRecruitCostEraParamsJson='+JSON.stringify(json('data/unit-recruit-cost-era-params.json'))+';',
 ...[['EPOCH_BY_NAME','\n};'],['MELEE_INFANTRY_TYPES','\n]);'],['DEFAULT_UNIT_COST',';'],['DEFAULT_COST_BY_ROLE','\n};'],['stripDiacriticsMemo',';'],['UNIT_STOCK_GATE_LABEL','\n};'],['CIV_KEY_TO_UNIT_NACJA','\n};'],['SUPER_UNIT_LIMIT_BLOCK_PL',';']].map(([n,e])=>decl(prod,n,e)),
 ...P.map(n=>fn(prod,n)),fn(prod,'unitNacjaForCivKey'),
 ...['skipChainLowerIds','skipChainHigherIds'].map(n=>fn(up,n)),
 ...['epochCostMultiplier','scaleCostByEpoch','stripDiacriticsLower','unitRequiresMountHorseStock','unitStockCost','missingStockFor','stockResourceLabel'].map(n=>fn(stock,n)),
 ...['MOUNT_UNIT_HORSE_STOCK_COST','MOUNT_UNIT_HORSE_STOCK_KEY','MOUNT_HORSE_EXEMPT_UNIT'].map(n=>decl(stock,n)),decl(stock,'STOCK_RESOURCE_LABEL','\n};'),
 'function nazwaWyswietlana(k){throw Error("unexpected resource label "+k)}',
 decl(tempo,'KOSZT_JEDNOSTEK_PACE','} as const;'),fn(tempo,'applyUnitCostPace'),
 cost.slice(cost.indexOf('export interface UnitReplaceCost')).replace(/^export /gm,''),
 exec.slice(exec.indexOf('export interface UnitReplaceTarget')).replace(/^export /gm,''),
].join('\n');
const logic=new Function(strip(pieces,{mode:'transform'})+'\nreturn {availableReplacementsFor,unitProductionItem,unitStockCost,unitReplaceFullCost,unitReplaceStockMissingLabel,unitReplaceStockText,mergeStockPaid,unitStockShortfallLabel,superUnitLimitViolation,executeUnitReplace};')();
const unitsJson=json('data/units.json'),tech=['Łucznictwo','Brązownictwo','Sztuka wojenna','Hutnictwo żelaza'],weapons={units:unitsJson,buildings:[]};
const ctx=(extra={})=>({epoch:2,civUnitNacja:'Rzym',civBonusy:[],builtBuildingIds:['koszary'],empireResourceStock:{drewno:100,braz:100,zelazo:100,kon:100},kosztJednostekPace:'niski',...extra});
const ids=(id,te=tech,c=ctx(),d=weapons)=>logic.availableReplacementsFor(id,d,te,c).map(x=>x.id);
const def=(id,d=weapons)=>d.units.find(u=>u.Jednostka===id);
const all=['Oszczepnik','Oszczepnik Zulu (Izijula)','Oszczepnik (Estólica)'];
for(const [i,n] of all.entries()){let nation=['Rzym','Zulu','Inkowie'][i],opts=ids(n,tech,ctx({civUnitNacja:nation}));assert(opts.includes('Łucznik'));assert.equal(opts.includes('Procarz'),!old,n);assert.equal(opts.includes('Procarz (Huaracoc)'),!old&&i===2,n);assert.equal(new Set(opts).size,opts.length);}
console.log(old?'OLD RED: all three javelins cannot offer final Bronze Slinger':'NEW GREEN: three javelins offer direct Bronze Slinger via explicit Łucznik; Huaracoc only Inca');
assert(!ids('Oszczepnik',tech,ctx({epoch:1})).includes('Procarz'));
assert(!ids('Oszczepnik',tech,ctx({builtBuildingIds:[]})).includes('Procarz'));
assert(!ids('Oszczepnik',[],ctx()).includes('Procarz'));
assert(!ids('Oszczepnik',tech,ctx({empireResourceStock:{drewno:0}})).includes('Procarz'));
assert.equal(ids('Oszczepnik',tech,ctx({empireResourceStock:{drewno:0},showStockGatedUnits:true})).includes('Procarz'),!old);
assert(!ids('Procarz').includes('Łucznik'));
assert(!ids('Oszczepnik',tech,ctx(),{...weapons,units:unitsJson.map(u=>u.Jednostka==='Oszczepnik'?{...u,'Zastąp specjalnie':'—'}:u)}).includes('Procarz'),'same-Typ alternative cannot invent explicit bridge');
assert(!ids('Oszczepnik',tech,ctx(),{...weapons,units:unitsJson.map(u=>u.Jednostka==='Łucznik'?{...u,'Zastąp specjalnie':'—'}:u)}).includes('Procarz'),'missing second edge');
let broken={...weapons,units:unitsJson.map(u=>u.Jednostka==='Łucznik'?{...u,'Zastąp specjalnie':'Oszczepnik/Procarz'}:u)};assert.equal(ids('Oszczepnik',tech,ctx(),broken).includes('Procarz'),!old);
let differentStock={...weapons,units:unitsJson.map(u=>u.Jednostka==='Łucznik'?{...u,Surowiec:'Brąz'}:u)};assert.equal(ids('Oszczepnik',tech,ctx({empireResourceStock:{drewno:50,braz:0}}),differentStock).includes('Procarz'),!old,'intermediate stock not needed for final purchase');
let down={...weapons,units:unitsJson.map(u=>u.Jednostka==='Oszczepnik'?{...u,Epoka:'Żelazo'}:u)};assert(!ids('Oszczepnik',tech,ctx({epoch:3}),down).includes('Procarz'),'no transitive downgrade');
let alt={...weapons,units:[...unitsJson.map(u=>u.Jednostka==='Oszczepnik'?{...u,'Zastąp specjalnie':'Łucznik/Alternatywa'}:u),{...def('Oszczepnik'),Jednostka:'Alternatywa',Typ:'Distance',Tech:'Alternatywna technologia','Zastąp specjalnie':'Procarz'}]};assert.equal(ids('Oszczepnik',['Alternatywna technologia'],ctx(),alt).includes('Procarz'),!old,'independent unlocked explicit alternate path');
assert(!ids('Oszczepnik',[],ctx(),alt).includes('Procarz'),'both intermediate techs locked');
const target=def('Procarz'),targetCost=logic.unitReplaceFullCost(target,logic.unitProductionItem(target.Jednostka,weapons,[],'niski').koszt);assert.deepEqual(targetCost,{money:16,stock:{drewno:50}});
const M=['computeUnitReplacements','replaceUnitMoneyCost','unitReplaceEligible','unitReplaceCostTimes','unitReplaceAffordableCount','unitReplaceGroupLabel','unitReplaceSkipNote','unitReplaceHasPending','unitReplaceChainStopped','unitReplaceHintWithTail','openUnitReplaceGroupPicker','openUnitReplacePicker','unitReplaceExecuteDeps','performUnitReplace'];
const mainCode=strip(M.map(n=>fn(main,n,'    ')).join('\n'),{mode:'transform'});
function fixture({gold=16,wood=50,techs=tech,epoch=2,n=1,seat=0,d=weapons}={}){
 const units=Array.from({length:n},(_,i)=>({id:'j'+i,ownerId:seat,typeId:'Oszczepnik',category:'Distance',q:8,r:9,hp:3,hpMax:8,ruch:2,ruchLeft:2,battlesSurvived:2,pancerzBonusProc:7,parametryBonusProc:15,isGeneral:n===1,stackGroupId:'army-1',followGeneral:true,rallyGeneralId:'leader-1',stockPaid:{drewno:13},replaceUsedThisTurn:false,ambush:true}));
 let pool={drewno:wood,braz:100,zelazo:100,kon:100},player={skarbiec:gold,zbadane:new Set(techs),kosztJednostekPace:'niski'},state={seat,turn:5,epoch,territory:true,techs:player.zbadane},modals=[],hints=[],payments=[],gates=[];
 const lookup=id=>def(id,d),costCtx=u=>ctx({epoch:state.epoch,empireResourceStock:pool,ownerId:u.ownerId});
 const deps={...logic,units,data:d,player,cities:[{ownerId:seat,name:'Ateny'}],ME:()=>state.seat,lookupUnitDef:lookup,unitReplaceCtx:costCtx,isUnitInPlayerTerritory:()=>state.territory,
  ownerSurowcePoolFor:()=>pool,reservedUnitTypeNamesForOwner:()=>new Set(),civBonusyForOwnerId:()=>[],_menuDifficulty:'normal',effectiveGameDifficultyForOwner:()=> 'normal',
  unitIconSvg:()=>'',sortByUnitPowerDescending:(a)=>a,unitAtak:u=>u?.Atak??0,unitObrona:u=>u?.Obrona??0,unitHealth:u=>u?.health??1,unitParametryBonusFrac:()=>0,veteranCombatBonusFrac:()=>0,activeBattleHpMultiplier:()=>1,effectiveMaxHp:h=>h,effectiveRuntimeUnitMaxHp:(u,d)=>d?.health??8,
  isSiegeEngineDef:d=>d?.Typ==='Siege',unlockedTechSetForOwner:()=>state.techs,ownerTreasury:()=>player.skarbiec,setOwnerTreasury:(_o,v)=>{player.skarbiec=v;},categoryOf:(id)=>lookup(id)?.Typ??'?',unitReplaceGarrisonCity:()=>undefined,
  deductBuildingStockCostAcrossCities:(_cities,_owner,c)=>{payments.push({...c});for(const [k,v] of Object.entries(c))pool[k]-=v;},pendingLedgerSink:()=>()=>{},markCityStateDirty:()=>{},syncUnitsRender:()=>{},refreshFog:()=>{},refreshD1bHud:()=>{},
  showHintMessage:(m)=>hints.push(m),showUnitReplacePicker:m=>modals.push(m),
 };
 const api=new Function(...Object.keys(deps),'state','let turn=state.turn;'+mainCode+'\nreturn {openOne:openUnitReplacePicker,openGroup:openUnitReplaceGroupPicker,perform:performUnitReplace,gate:unitReplaceExecuteDeps,setTurn:n=>{turn=n;state.turn=n;}};')(...Object.values(deps),state);
 const group=()=>api.openGroup({groups:[units.slice()],noReplacement:new Map(),otherSkipped:0},0);
 return {units,pool,player,state,modals,hints,payments,api,group};
}
const snapshot=u=>JSON.parse(JSON.stringify(u));
let f=fixture();f.api.openOne(f.units[0]);assert.equal(f.modals[0].options.some(x=>x.id==='Procarz'),!old);if(old){assert(f.api.perform(f.units[0].id,'Procarz'));console.log('OLD RED: actual perform accepts non-offered graph target (stale gate lacks membership)');process.exitCode=0;return;}
const initial=snapshot(f.units[0]);const row=f.modals[0].options.find(x=>x.id==='Procarz');assert.equal(row.moneyCost,16);assert.equal(row.stockText,'50 Drewno');f.modals[0].onPick('Procarz');
assert.equal(f.units[0].typeId,'Procarz');assert.equal(f.units[0].hp,3);assert.equal(f.units[0].ruchLeft,0);assert.equal(f.units[0].replaceUsedThisTurn,true);assert.equal(f.player.skarbiec,0);assert.equal(f.pool.drewno,0);assert.deepEqual(f.payments,[{drewno:50}]);assert.deepEqual(f.units[0].stockPaid,{drewno:63});
for(const k of ['id','ownerId','q','r','ruch','battlesSurvived','pancerzBonusProc','parametryBonusProc','isGeneral','stackGroupId','followGeneral','rallyGeneralId','ambush'])assert.deepEqual(f.units[0][k],initial[k],k);
assert(!f.api.perform(f.units[0].id,'Łucznik'),'one replacement marker');
let ratio=fixture();ratio.units[0].typeId='Łucznik';ratio.units[0].hp=5;ratio.units[0].hpMax=10;assert(ratio.api.perform(ratio.units[0].id,'Procarz'));assert.equal(ratio.units[0].hp,4,'actual 50% HP is preserved for different max HP');
for(const conf of [{gold:15},{wood:49},{wood:0},{techs:[]},{epoch:1}]){let x=fixture(conf),before=snapshot(x.units[0]),g=x.player.skarbiec,w=x.pool.drewno;assert(!x.api.perform(x.units[0].id,'Procarz'));assert.deepEqual(snapshot(x.units[0]),before);assert.equal(x.player.skarbiec,g);assert.equal(x.pool.drewno,w);assert.equal(x.payments.length,0);}
f=fixture({gold:32,wood:100,n:2});f.group();f.modals[0].onPick('Procarz');assert(f.units.every(x=>x.typeId==='Procarz'));assert.equal(f.player.skarbiec,0);assert.equal(f.pool.drewno,0);assert.equal(f.payments.length,2);
f=fixture({gold:16,wood:50,n:2});f.group();f.modals[0].onPick('Procarz');assert.deepEqual(f.units.map(x=>x.typeId),['Procarz','Oszczepnik']);assert.equal(f.payments.length,1);
for(const kind of ['seat','turn','load','type','role','used','tech','unoffered']){let x=fixture({gold:32,wood:100,n:2});x.group();let m=x.modals[0];if(kind==='seat')x.state.seat=15;if(kind==='turn')x.api.setTurn(6);if(kind==='load')x.units[1]={...x.units[1]};if(kind==='type')x.units[1].typeId='Łucznik';if(kind==='role')x.units[1].isGeneral=true;if(kind==='used')x.units[1].replaceUsedThisTurn=true;if(kind==='tech')x.player.zbadane.clear();let before=JSON.stringify(x.units);m.onPick(kind==='unoffered'?'Galera':'Procarz');assert.equal(JSON.stringify(x.units),before,kind);assert.equal(x.payments.length,0,kind);}
for(const kind of ['seat','turn','load','type','role','used','tech','unoffered']){let x=fixture();x.api.openOne(x.units[0]);let m=x.modals[0];if(kind==='seat')x.state.seat=15;if(kind==='turn')x.api.setTurn(6);if(kind==='load')x.units[0]={...x.units[0]};if(kind==='type')x.units[0].typeId='Łucznik';if(kind==='role')x.units[0].isGeneral=false;if(kind==='used')x.units[0].replaceUsedThisTurn=true;if(kind==='tech')x.player.zbadane.clear();let before=JSON.stringify(x.units);m.onPick(kind==='unoffered'?'Galera':'Procarz');assert.equal(JSON.stringify(x.units),before,kind);assert.equal(x.payments.length,0,kind);}
const saver=strip([decl(save,'SAVE_VERSION'),fn(save,'setAwareReplacer'),fn(save,'serializeGame'),fn(save,'readVersion'),fn(save,'migrateLegacyFarmsOnForestInSave'),fn(save,'deserializeGame'),fn(ambush,'normalizeAmbushField'), 'function isValidMapSnapshot(x){if(x!==undefined)throw Error("fixture omits map");return false}'].join('\n'),{mode:'transform'});
const saveApi=new Function(saver+'\nreturn {serializeGame,deserializeGame};')();let loaded=saveApi.deserializeGame(saveApi.serializeGame({units:[f.units[0]],cities:[],tura:5,humanOwnerIds:[0],activeHumanOwnerId:0}));assert.deepEqual(loaded.units[0],f.units[0]);assert.equal(loaded.units[0].replaceUsedThisTurn,true);
console.log('PASS actual offer + live execute + single/bulk, full final 16 gold/50 wood, stale guards, identity/HP and exact source save serialization roundtrip (no map/IDB).');

'use strict';
// Exact-source regression. Run from repository: node gra/tools/siege-auto-balance-50-test.cjs
// Test fixtures supply world/roster boundaries; the real siege helper, fortification
// gate, defender calculation and loss resolver are extracted without replacing their logic.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {stripTypeScriptTypes}=require('node:module');
function fn(src,name,indent=''){
 const start=src.indexOf(indent+'function '+name+'(');
 const exported=src.indexOf(indent+'export function '+name+'(');
 const at=start>=0?start:exported;
 if(at<0)throw Error('Missing function '+name);
 const e=src.indexOf('\n'+indent+'}',at);
 if(e<0)throw Error('Missing function end '+name);
 return src.slice(at,e+indent.length+2).replace(/^\s*export /,'');
}
function compile(code,external,names){
 return Function(...Object.keys(external),stripTypeScriptTypes(code,{mode:'transform'})+'\nreturn {'+names.join(',')+'}')( ...Object.values(external));
}
function run(main,unitPower,fort,auto,units){
 const defs=new Map(units.filter(u=>u['Rola (linia)']==='Oblężnicza').map(u=>[u.Jednostka,u]));
 assert.deepEqual([...defs.keys()].sort(),['Katapulta','Taran','Taran okuty','Wieża oblężnicza'].sort());
 const siege=compile(fn(unitPower,'isSiegeUnit'),{},['isSiegeUnit']).isSiegeUnit;
 const actualFort=compile(['autoStormBreach','stormBlockedWithoutMachines','canCaptureCity'].map(n=>fn(fort,n)).join('\n'),{},['autoStormBreach','stormBlockedWithoutMachines','canCaptureCity']);
 const actualPower=compile(['coreLoss','winnerLossFloorPct','winnerLossPct','loserLossPct','isTie','autoBattleWinPct','resolveAutoBattleByPower'].map(n=>fn(auto,n)).join('\n'),{TIE_EPS:.01,UPSET_R_THRESHOLD:1.15,UPSET_CHANCE:.2,isCertainHitMode:()=>true},['autoBattleWinPct','resolveAutoBattleByPower']);
 let wall=false,city=true;
 const unitDefFor=u=>u.def??defs.get(u.typeId)??{'Rola (linia)':'Wręcz'};
 const rosterFieldPowerM=rs=>rs.reduce((sum,u)=>sum+(siege(unitDefFor(u))?0:u.field??0),0);
 const effectiveDefenderM=compile(fn(main,'effectiveDefenderM','    '),{
  sumRosterFieldMSplit:rs=>rs.reduce((a,u)=>({attack:a.attack+(u.def.attack??0),defense:a.defense+(u.def.defense??0)}),{attack:0,defense:0}),
  combatPowerScaledDefFor:u=>u.def,cityWallStatusAtHex:()=>({isCity:city,hasMur:wall}),
  cityGatedTerrainMultiplier:(has,terrain)=>has&&terrain==='Wzgorza'?1.5:1,terrainDefenseMultiplier:()=>1,
  terrainCombatData:[],EMBARK_DEFENSE_MULT:.5
 },['effectiveDefenderM']).effectiveDefenderM;
 const isNew=main.includes('function siegeAutoCombatPower(');
 let calc;
 if(isNew)calc=compile(fn(main,'siegeAutoCombatPower','    '),{isSiegeUnit:siege,unitDefFor,rosterFieldPowerM,effectiveDefenderM},['siegeAutoCombatPower']).siegeAutoCombatPower;
 else {
  assert.match(main,/const mAtk = rosterFieldPowerM\(atkRoster\) \+ rosterSiegeMachinePowerM\(atkRoster\);/);
  const oldSiegePower=compile(['num','round1','siegePower'].map(n=>fn(unitPower,n)).join('\n'),{loadUnitPowerCoeffs:()=>({hpSiegeDivisor:10})},['siegePower']).siegePower;
  const old=compile(fn(main,'rosterSiegeMachinePowerM','    '),{isSiegeUnit:siege,unitDefFor,siegePower:oldSiegePower},['rosterSiegeMachinePowerM']).rosterSiegeMachinePowerM;
  calc=(a,d,t,s,l,q,r)=>({mAtk:rosterFieldPowerM(a)+old(a),mDef:effectiveDefenderM(d,t,s,l,q,r)});
 }
 const foot={typeId:'Infantry fixture',field:1000,def:{'Rola (linia)':'Wręcz'}};
 const target=[{typeId:'Garrison fixture',def:{attack:400,defense:600}}];
 const machine=typeId=>({typeId});
 const ask=(names,terrain='Rownina',struct=0,owner=0)=>calc([foot,...names.map(x=>typeof x==='string'?machine(x):x)].map(u=>({...u,ownerId:owner})),target,terrain,struct,foot.def,2,3);
 const cases=[];
 const check=(name,body)=>{try{body();cases.push({name,pass:true})}catch(e){cases.push({name,pass:false,error:e.message})}};
 const eq=(actual,mDef)=>assert.deepEqual(actual,{mAtk:1000,mDef});
 check('zero no attenuation; existing wall capture/breach gate',()=>{eq(ask([]),1000);assert.equal(actualFort.stormBlockedWithoutMachines(true,false),true);assert.equal(actualFort.canCaptureCity(true,actualFort.autoStormBreach(false)),false);assert.equal(actualFort.stormBlockedWithoutMachines(false,false),false);assert.equal(actualFort.canCaptureCity(false,false),true)});
 for(const [name,p] of [['Taran',5],['Taran okuty',7],['Wieża oblężnicza',8],['Katapulta',10]])check('single '+name+' '+p+'pp',()=>{eq(ask([name]),1000*(100-p)/100);assert.equal(actualFort.stormBlockedWithoutMachines(true,siege(unitDefFor(machine(name)))),false)});
 check('two ordinary 10pp',()=>eq(ask(['Taran','Taran']),900));
 check('mixed sum all 30pp',()=>eq(ask(['Taran','Taran okuty','Wieża oblężnicza','Katapulta']),700));
 check('mixed permutation',()=>eq(ask(['Katapulta','Taran okuty','Taran','Wieża oblężnicza']),700));
 check('cap exact 50 and above',()=>{eq(ask(Array(5).fill('Katapulta')),500);eq(ask(Array(20).fill('Katapulta')),500)});
 check('unknown eligible entry only',()=>{const unknown={typeId:'unknown',def:{'Rola (linia)':'Oblężnicza',wallAttack:99,missileAttack:0,meleeDefence:0,armor:0,health:100}};eq(ask([unknown]),1000);eq(ask([unknown,'Katapulta']),900);assert.equal(actualFort.stormBlockedWithoutMachines(true,siege(unitDefFor(unknown))),false)});
 check('recognized name ineligible def receives no coefficient',()=>eq(ask([{typeId:'Katapulta',def:{'Rola (linia)':'Wręcz'}}]),1000));
 check('walls and hill full effective defender',()=>{wall=true;assert.equal(effectiveDefenderM(target,'Wzgorza',100,foot.def,2,3),1900);eq(ask(['Taran','Katapulta'],'Wzgorza',100),1615);wall=false});
 check('no walls hill gated',()=>{wall=false;eq(ask(['Taran'],'Wzgorza',0),950)});
 check('player and AI identical inputs',()=>{wall=true;assert.deepEqual(ask(['Taran okuty','Katapulta'],'Wzgorza',100,0),ask(['Taran okuty','Katapulta'],'Wzgorza',100,12));wall=false});
 check('losses from original resolver only',()=>{const p=ask(['Taran']);const params={p_atk:1.2,p_def:1.2,L_MAX:.42,L_MIN:.05,remis_pct:.4,coef_zwyciezca:1,coef_przegrany:1};const run=x=>actualPower.resolveAutoBattleByPower({...x,params,rng:()=>.9});assert.deepEqual(run(p),run({mAtk:1000,mDef:950}));assert.equal(actualPower.autoBattleWinPct(p.mAtk,p.mDef),51)});
 if(isNew)check('actual AI, player and pre-battle preview use same helper; field preview no siege extra',()=>{
   assert.match(main,/const \{ mAtk, mDef \} = siegeAutoCombatPower\(atkRoster, defRoster, dTeren, dStructBonus, aLeadDef, city\.q, city\.r\);/);
   assert.match(main,/const \{ mAtk, mDef \} = siegeAutoCombatPower\(atkRosterRef, defRosterRef, dTeren, dStructBonus, aLeadDef, city!\.q, city!\.r\);/);
   assert.match(main,/const siegePowerPreview = siegeAutoCombatPower\([\s\S]*?const szanse = autoBattleWinPct\(siegePowerPreview\.mAtk, siegePowerPreview\.mDef\);/);
   assert.doesNotMatch(main,/rosterSiegeMachinePowerM|atkSiegeBonus/);
   assert.match(fn(main,'preBattleSzanseAtkPct','    '),/const mAtk = rosterFieldPowerM\(atkRoster\);/);
   assert.match(main,/if \(playerStormBlockedWithoutMachines\(ctx\)\)/);
   assert.match(main,/if \(fortifiedCityCaptureBlocked\(city, appendReadyMachinesToRoster\(atkRoster, city, anchor\.ownerId, false\)\)\)/);
 });
 const failed=cases.filter(x=>!x.pass);
 console.log(JSON.stringify({version:isNew?'NEW':'OLD',cases,pass:cases.length-failed.length,fail:failed.length,fixtureOnly:true},null,2));
 return failed.length;
}
module.exports={run};
if(require.main===module){
 const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
 process.exitCode=run(read('src/main.ts'),read('src/game/unit-power.ts'),read('src/game/city-fortification.ts'),read('src/game/auto-battle-power.ts'),JSON.parse(read('data/units.json')))?1:0;
}

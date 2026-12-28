'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const GRA = path.resolve(__dirname, '..');
const ROOT = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'c22-food24-test-'));
process.on('exit', () => fs.rmSync(ROOT, { recursive: true, force: true }));
const ENTRY=path.join(ROOT,'truce-entry.ts'), BUNDLE=path.join(ROOT,'truce-bundle.cjs');
fs.writeFileSync(ENTRY,`import { generateMap, DEFAULT_WIDTH, DEFAULT_HEIGHT } from '${GRA}/src/map/generator';
import { computeStartPlacements } from '${GRA}/src/units/setup';
import { foundCity, cityName } from '${GRA}/src/game/cities';
import { loadGameData } from '${GRA}/src/data/loader';
import { advanceCityEconomy, buildEconParams } from '${GRA}/src/game/turn-economy';
import { advanceEmpireFood, buildEmpireFoodParams } from '${GRA}/src/game/empire-food';
import { loadUpkeepParams, buildUnitFoodTable } from '${GRA}/src/game/economy-upkeep';
import { applyPostCentralPopulationGrowth } from '${GRA}/src/game/population-growth-v85';
import { diagnoseMissingTradeRouteForPartner, computeTradeRouteIncomeByCity, refreshTradeRoutes, loadTradeRouteParams, loadTradeRouteIncomeParams } from '${GRA}/src/game/trade-routes';
import { isTruceActive } from '${GRA}/src/game/diplomacy-peace-lock';
import { applyArmyStarvationHpLoss } from '${GRA}/src/game/army-starvation';
export { generateMap, DEFAULT_WIDTH, DEFAULT_HEIGHT, computeStartPlacements, foundCity, cityName,
 loadGameData, advanceCityEconomy, buildEconParams, advanceEmpireFood, buildEmpireFoodParams, loadUpkeepParams,
 applyPostCentralPopulationGrowth, diagnoseMissingTradeRouteForPartner, computeTradeRouteIncomeByCity, refreshTradeRoutes, loadTradeRouteParams, loadTradeRouteIncomeParams, isTruceActive, applyArmyStarvationHpLoss, buildUnitFoodTable };`);
require('esbuild').buildSync({entryPoints:[ENTRY],bundle:true,platform:'node',format:'cjs',target:'node18',loader:{'.ts':'ts','.json':'json'},outfile:BUNDLE,absWorkingDir:ROOT,logLevel:'silent'});
const M=require(BUNDLE), data=M.loadGameData(), unitFoodTable=M.buildUnitFoodTable(data.units), map=M.generateMap(M.DEFAULT_WIDTH,M.DEFAULT_HEIGHT,241024), starts=M.computeStartPlacements(map,data);
const baseCities=[];
function make(id,ownerId,p){ const c=M.foundCity({id,ownerId,typeId:'Osadnik',category:'osadnik',q:p.q,r:p.r,ruch:2,ruchLeft:2},baseCities,map,M.cityName(baseCities.length+1)); if(!c)throw Error('invalid city'); c.id=id;c.population=7;c.magazynZywnosci=50;c.poziomRacji=3;c.podzialPracyOverride=true;c.podzialPracy={procentBudynki:50,procentRozwoj:50};c.podzialHandluOverride=true;c.podzialHandlu={procentNauka:60,procentPieniadz:30,procentLuksus:10};baseCities.push(c);return c; }
make('owner0-city',0,starts.playerStart); make('owner1-city',1,starts.aiStarts[0]);
const ownerCiv=new Map([[0,'romans'],[1,'grecy']]), built=new Map(), units=[{id:'u0',ownerId:0,typeId:'Wojownik',onOwnTerritory:true},{id:'u1',ownerId:1,typeId:'Wojownik',onOwnTerritory:true}];
const routes=[{ownerId:0,cityId:'owner0-city'},{ownerId:1,cityId:'owner1-city'}];
const scenarios=[['war','wojna',null],['truce','pokoj',10],['peace','pokoj',null]];
function tick(status, truceUntilTurn){
 const turn=5, until=truceUntilTurn;
 const truceActive=M.isTruceActive(until,turn);
 const state={status,truceUntilTurn:until,turn,truceActive};
 const isAtWar=(a,b)=>a===b?false:state.status==='wojna';
 const reason=M.diagnoseMissingTradeRouteForPartner(0,1,routes,isAtWar,true,'partner');
 const routeRecords=M.refreshTradeRoutes(baseCities,[],map,built,isAtWar,()=>true,M.loadTradeRouteParams(data.econParams,'normal'),[],M.loadTradeRouteIncomeParams(data.econParams,'normal'),()=>true,()=>true);
 const routeIncome=M.computeTradeRouteIncomeByCity(routeRecords);
 if ((reason===null)!==(routeRecords.length>0)) throw new Error('diplomacy route gate differs between diagnostic and actual refresh');
 const cities=baseCities.map(c=>structuredClone(c));
 const econ=M.advanceCityEconomy(cities,map,data,'normal',units,new Map(),built,1,new Set(),ownerCiv,new Map(),undefined,undefined,'wysoki',new Map(),routeIncome);
 const efParams=M.buildEmpireFoodParams(data.econParams,'normal'), upkeep=M.loadUpkeepParams(data.econParams,'normal');
 const states=new Map([[0,{zapasyPanstwa:15}],[1,{zapasyPanstwa:15}]]);
 const ef=M.advanceEmpireFood(econ,units,states,upkeep,efParams,unitFoodTable,built,undefined,'niski');
 const popBefore=Object.fromEntries(cities.map(c=>[c.id,c.population]));
 M.applyPostCentralPopulationGrowth({cities,econ,efResult:ef,map,territoryNodes:[],econParams:M.buildEconParams(data,'normal'),rationParams:efParams.rationParams,ownerCivByOwnerId:ownerCiv,difficultyCivByOwnerId:ownerCiv,builtByCity:built,difficulty:'normal',humanOwnerIds:[0],growthPace:'wysoki'});
 const population=Object.fromEntries(cities.map(c=>[c.id,{before:popBefore[c.id],after:c.population}]));
 const perOwner=ef.perOwner.map(o=>({ownerId:o.ownerId,stockBefore:o.zapasyPrzed,stockAfter:o.zapasyPo,armyFood:o.kosztArmii,armyHungry:o.glodWojska,starvationActive:o.glodWojskaAtrycjaAktywna,cities:o.perCityRows.map(r=>({id:r.cityId,foodBalance:r.bilans,fed:r.nakarmione}))}));
 const stressStates=new Map([[0,{zapasyPanstwa:0}],[1,{zapasyPanstwa:0}]]), stressUnits=[{id:'starve0',ownerId:0,typeId:'Wojownik',hp:100,hpMax:100},{id:'starve1',ownerId:1,typeId:'Wojownik',hp:100,hpMax:100}], stress=[];
 for(let n=1;n<=efParams.glodWojskaKarencjaTur;n++){const turnResult=M.advanceEmpireFood(econ,stressUnits,stressStates,upkeep,efParams,unitFoodTable,built,undefined,'niski');const row=turnResult.perOwner.map(o=>({ownerId:o.ownerId,starving:o.glodWojska,attritionActive:o.glodWojskaAtrycjaAktywna,negativeTurns:o.turyUjemnychZapasow}));for(const o of turnResult.perOwner)if(o.glodWojskaAtrycjaAktywna)M.applyArmyStarvationHpLoss(stressUnits,o.ownerId,efParams.glodWojskaHpFrac,()=>100);stress.push({negativeTurn:n,perOwner:row,hp:stressUnits.map(u=>({ownerId:u.ownerId,hp:u.hp}))});}
 const armyStress={graceTurns:efParams.glodWojskaKarencjaTur,hpFraction:efParams.glodWojskaHpFrac,ticks:stress};
 const row=econ.perCity.map(x=>({id:x.cityId,ownerId:x.ownerId,gold:x.pieniadz,routeGold:x.pieniadzZTras,upkeep:econ.upkeepByOwner.get(x.ownerId)?.utrzymanieRazem??0,foodNet:x.zywnoscNetto}));
 return {state,routeBlockedReason:reason,refreshedRoutes:routeRecords,routeIncomeByCity:Object.fromEntries(routeIncome),econ:row,food:perOwner,population,units:units.map(u=>({id:u.id,ownerId:u.ownerId,typeId:u.typeId})),armyStress};
}
const results=Object.fromEntries(scenarios.map(([key,status,until])=>[key,tick(status,until)]));
if(results.war.routeIncomeByCity['owner0-city'] || !results.truce.routeIncomeByCity['owner0-city'] || !results.peace.routeIncomeByCity['owner0-city'])throw Error('route war positive/negative controls failed');
if(results.truce.econ[0].routeGold!==results.peace.econ[0].routeGold)throw Error('truce and permanent peace route output diverged');
for(const key of ['war','truce','peace']){const r=results[key];if(r.econ.length!==2||r.food.length!==2)throw Error(`${key}: missing owner output`);for(const ownerId of [0,1]){const e=r.econ.find(x=>x.ownerId===ownerId),f=r.food.find(x=>x.ownerId===ownerId);const expectedRoute=key==='war'?0:4,expectedStock=ownerId===0?9:8,expectedCityBalance=ownerId===0?-2:-3;if(!e||!f||e.routeGold!==expectedRoute||e.upkeep!==4||f.armyFood!==4||f.stockAfter!==expectedStock||f.glodWojska===true)throw Error(`${key}: balance/upkeep/army-food mismatch for owner ${ownerId}`);const cityFood=f.cities.find(x=>x.id===`owner${ownerId}-city`);if(!cityFood||cityFood.foodBalance!==expectedCityBalance||cityFood.fed!==true)throw Error(`${key}: city food balance mismatch for owner ${ownerId}`);const city=r.population[`owner${ownerId}-city`];if(!city||city.before!==7||city.after!==7)throw Error(`${key}: population/growth fixture mismatch`);const ticks=r.armyStress.ticks,hpSequence=ticks.map(t=>t.hp.find(x=>x.ownerId===ownerId)?.hp),last=ticks.at(-1);if(JSON.stringify(hpSequence)!==JSON.stringify([100,100,92])||!last.perOwner.find(x=>x.ownerId===ownerId)?.attritionActive)throw Error(`${key}: attrition HP outcome mismatch for owner ${ownerId}`);}}
if(unitFoodTable.Wojownik!==1)throw Error(`production unit food mismatch: Wojownik=${unitFoodTable.Wojownik}`);

// Re-run real city economy and food functions across the turn boundary for both owners.
for (const key of ['truce','peace']) {
 const cities=baseCities.map(c=>structuredClone(c));
 const boundaryRouteIncome=new Map(Object.entries(results[key].routeIncomeByCity));
 const econ=M.advanceCityEconomy(cities,map,data,'normal',units,new Map(),built,1,new Set(),ownerCiv,new Map(),undefined,undefined,'wysoki',new Map(),boundaryRouteIncome);
 const states=new Map([[0,{zapasyPanstwa:0,turyUjemnychZapasow:0}],[1,{zapasyPanstwa:0,turyUjemnychZapasow:0}]]);
 const boundaryUpkeep=M.loadUpkeepParams(data.econParams,'normal'), boundaryParams=M.buildEmpireFoodParams(data.econParams,'normal');
 const first=M.advanceEmpireFood(econ,units,states,boundaryUpkeep,boundaryParams,unitFoodTable,built,undefined,'niski');
 const second=M.advanceEmpireFood(econ,units,states,boundaryUpkeep,boundaryParams,unitFoodTable,built,undefined,'niski');
 for (const ownerId of [0,1]) { const a=first.byOwner.get(ownerId), b=second.byOwner.get(ownerId); if(!a||!b||b.zapasyPrzed!==a.zapasyPo) throw new Error(`${key}: stock did not carry across turn for owner ${ownerId}`); if(!a.glodWojska||!b.glodWojska||a.turyUjemnychZapasowPo!==1||b.turyUjemnychZapasowPo!==2) throw new Error(`${key}: shortage/grace boundary mismatch for owner ${ownerId}`); }
 results[key].boundary={first:first.perOwner.map(o=>({ownerId:o.ownerId,before:o.zapasyPrzed,after:o.zapasyPo,armyHungry:o.glodWojska,negativeTurns:o.turyUjemnychZapasowPo,cities:o.perCityRows.map(c=>({id:c.cityId,balance:c.bilans,fed:c.nakarmione}))})),second:second.perOwner.map(o=>({ownerId:o.ownerId,before:o.zapasyPrzed,after:o.zapasyPo,armyHungry:o.glodWojska,negativeTurns:o.turyUjemnychZapasowPo}))};
}
const inputHashes={};for(const f of ['src/main.ts','src/game/turn-economy.ts','src/game/empire-food.ts','src/game/population-growth-v85.ts','src/game/trade-routes.ts','src/game/diplomacy-peace-lock.ts','src/game/army-starvation.ts','src/game/economy-upkeep.ts','data/units.json'])inputHashes[f]=crypto.createHash('sha256').update(fs.readFileSync(path.join(GRA,f))).digest('hex');
const out={baseCommit:execFileSync('git',['-C',path.resolve(GRA,'..'),'rev-parse','HEAD'],{encoding:'utf8'}).trim(),seed:241024,synthetic:true,unitFoodInput:{source:'buildUnitFoodTable(data.units)',wojownikFoodPerTurn:unitFoodTable.Wojownik},scenarios:results,positiveControl:'actual route income function returns zero for war-blocked route and distance yield for connected truce/peace route',negativeControl:'permanent peace is explicitly no active truce, while truce is active; food/growth are invariant with fixed route inputs',coverage:{advanceCityEconomy:true,advanceEmpireFood:true,applyPostCentralPopulationGrowth:'executed with synthetic map, empty territory nodes, and same growth call chain',armyEffects:'two real-shaped synthetic Wojownik units fed into actual army food calculation; HP attrition only activates after configured consecutive negative-stock turns'},inputHashes};
const resultJson = JSON.stringify(out, null, 2) + '\n';
if (process.env.C22_FOOD24_RESULTS) fs.writeFileSync(process.env.C22_FOOD24_RESULTS, resultJson);
console.log(resultJson);

'use strict';
const assert=require('node:assert/strict');
const {createRuntime,sourceEvidence}=require('./runtime.cjs');
const evidence=sourceEvidence();
function runCase(cityCount){
 const runtime=createRuntime(cityCount,{baseCost:10,unitManpower:2,initialGold:100000,initialManpowerPerCity:1000});
 const baseGold=runtime.gold,baseManpower=runtime.manpower;
 const first=runtime.order(3);
 assert.equal(first.accepted,3,`${cityCount} cities: initial order accepts exactly 3`);
 assert.equal(runtime.gold,baseGold-30,`${cityCount} cities: first 3 charge exact base gold cost`);
 assert.equal(runtime.manpower,baseManpower-6,`${cityCount} cities: first 3 charge exact manpower cost`);
 assert.equal(runtime.queues().reduce((n,c)=>n+c.items.length,0),3,`${cityCount} cities: first queue total is 3`);
 assert.equal(runtime.callbacks().dirtyCallbackCount,3,`${cityCount} cities: original purchase body commits exactly 3 in-memory orders`);
 const repeat=runtime.order(cityCount-3);
 assert.equal(repeat.accepted,cityCount-3,`${cityCount} cities: repeat accepts only remaining quantity`);
 assert.equal(runtime.gold,baseGold-cityCount*10,`${cityCount} cities: final treasury equals base minus exact total`);
 assert.equal(runtime.manpower,baseManpower-cityCount*2,`${cityCount} cities: final manpower equals base minus exact total`);
 const queues=runtime.queues();
 assert.equal(queues.length,cityCount);
 assert.equal(queues.reduce((n,c)=>n+c.items.length,0),cityCount,`${cityCount} cities: queue total equals city count`);
 assert.ok(queues.every(c=>c.items.length===1),`${cityCount} cities: every city has exactly one queued unit`);
 assert.ok(queues.every(c=>c.items[0].id==='Warrior'&&c.items[0].koszt===10&&c.items[0].rallyGeneralId==='general-test'),`${cityCount} cities: queue items retain exact type, base cost, and rally intent`);
 assert.equal(runtime.callbacks().dirtyCallbackCount,cityCount,`${cityCount} cities: second order adds exactly ${cityCount-3} source-function purchases`);
 return{cityCount,baseUnitGoldCost:10,unitManpowerCost:2,initialGold:baseGold,afterBuy3:{accepted:first.accepted,gold:baseGold-30,manpower:baseManpower-6,queued:3},
  repeatRequested:cityCount-3,repeatAccepted:repeat.accepted,finalGold:runtime.gold,finalManpower:runtime.manpower,queueTotal:cityCount,allCitiesExactlyOne:true};
}
const cases=[runCase(12),runCase(42)];
assert.equal(evidence.sourceCommit,'0168941e3d084207402bd8fc4c21457764b3f703');
assert.equal(evidence.frozenIndex.sha256,'6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26');
console.log(JSON.stringify({ok:true,cases,sourceBodiesExecuted:['purchaseRecruitmentUnit','empireRecruitCityInputs','empireRecruitCityKoszt','orderEmpireRecruitment','planEmpireRecruitment','executeEmpireRecruitment','maxAffordableEmpireRecruits'],transforms:'TypeScript signatures/local annotations erased only for Node VM execution; function bodies otherwise sourced from pinned files',uiQualification:'NOT_TESTED',live:false,saveMutations:0,clicks:0},null,2));

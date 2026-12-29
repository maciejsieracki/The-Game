'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const probe = require('../G43-TASK05-OP-BOOTED-QUEUE-PROBE-01/queue-roundtrip-probe.cjs');
const slotA='g43_queue_probe_0123456789abcdef01234567';
const slotB='g43_queue_probe_1123456789abcdef01234567';
function fixture({leaders=['leader-a','leader-b'],localKeys=[],wrongDelivery=false,missingHook=null,queue=[]}={}) {
  const calls={select:0,order:0,save:0,load:0,clear:0};
  const cities=[{id:'city-a',ownerId:0}];
  const keys=new Map(localKeys.map(k=>[k,'preserved']));
  let queued=[...queue], selected=null;
  const api={
    rows:()=>[{id:'unit-a',capableCities:1,koszt:7}],
    order:()=>{calls.order++;queued=['unit-a'];return {changed:true,accepted:1};},
    playerCityIds:()=>['city-a'], queue:()=>[...queued], generals:()=>[...leaders],
    selectedGeneral:()=>selected, selectGeneral:id=>{calls.select++;selected=id;},
    queueIntents:()=>queued.length?[{id:'unit-a',rallyGeneralId:wrongDelivery?'leader-b':'leader-a'}]:[],
    rallyUnits:()=>[], quickSave:async()=>{calls.save++;return true;}, loadSlot:async()=>{calls.load++;},
    clearQueues:()=>{calls.clear++;},
  };
  if(missingHook) delete api[missingHook];
  return {calls, window:{location:{search:'?civTest=1'},indexedDB:{databases:async()=>[]},
    localStorage:{get length(){return keys.size;},key:i=>[...keys.keys()][i]??null,removeItem:k=>keys.delete(k)},
    __empireRecruitTestDebug:api,__eraTestDebug:{getWorldState:()=>({turn:1,citiesLen:1,unitsLen:1}),isEndTurnInProgress:()=>false,endTurn:()=>{}},
    __civTest:{state:()=>({turn:1,me:0,cities})}},keys};
}
async function viaActualWrapper(fx) {
  const prior={window:global.window,document:global.document,getComputedStyle:global.getComputedStyle};
  global.window=fx.window; global.document={querySelectorAll:()=>[]}; global.getComputedStyle=()=>({display:'block',visibility:'visible'});
  const page={url:()=> 'https://offline.invalid/index.html?civTest=1',evaluate:async(fn,payload)=>fn(payload)};
  try { return await probe.runExistingPage(page,{slotBefore:slotA,slotAfter:slotB}); }
  finally { for(const [k,v] of Object.entries(prior)) if(v===undefined) delete global[k]; else global[k]=v; }
}

test('actual wrapper blocks one leader before select/order/save; never emits PASS',async()=>{
  const fx=fixture({leaders:['leader-a']});
  const r=await viaActualWrapper(fx);
  assert.equal(r.status,'BLOCK'); assert.equal(r.reason,'TWO_EXISTING_LEADERS_REQUIRED');
  assert.notEqual(r.status,'PASS'); assert.deepEqual(fx.calls,{select:0,order:0,save:0,load:0,clear:0});
});
test('actual wrapper blocks wrong queue delivery target before saving; never emits PASS',async()=>{
  const fx=fixture({wrongDelivery:true});
  const r=await viaActualWrapper(fx);
  assert.equal(r.status,'BLOCK'); assert.equal(r.reason,'SINGLE_QUEUE_ENTRY_NOT_BOUND_TO_FIRST_LEADER');
  assert.notEqual(r.status,'PASS'); assert.equal(fx.calls.order,1); assert.equal(fx.calls.save,0); assert.equal(fx.calls.load,0);
});
test('actual wrapper blocks an occupied slot without overwriting or selecting',async()=>{
  const fx=fixture({localKeys:[`thegame.save.${slotA}`]});
  const r=await viaActualWrapper(fx);
  assert.equal(r.status,'BLOCK'); assert.equal(r.reason,'PROBE_SLOT_ALREADY_EXISTS');
  assert.notEqual(r.status,'PASS'); assert.deepEqual(fx.calls,{select:0,order:0,save:0,load:0,clear:0});
  assert.equal(fx.keys.get(`thegame.save.${slotA}`),'preserved');
});
test('actual wrapper blocks a missing required production hook before side effects',async()=>{
  const fx=fixture({missingHook:'queueIntents'});
  const r=await viaActualWrapper(fx);
  assert.equal(r.status,'BLOCK'); assert.equal(r.reason,'RECRUIT_TEST_ENTRY_UNAVAILABLE');
  assert.notEqual(r.status,'PASS'); assert.deepEqual(fx.calls,{select:0,order:0,save:0,load:0,clear:0});
});
test('wrapper exposes neither a queue-entry ID nor produced typeId as known evidence',()=>{
  const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','G43-TASK05-OP-BOOTED-QUEUE-PROBE-01','queue-roundtrip-probe.cjs'),'utf8');
  assert.match(source,/queueEntryIdReadbackAvailable:\s*false/);
  assert.match(source,/producedUnitTypeReadbackAvailable\s*=\s*false/);
  assert.match(source,/actualProducedUnitIds\s*=\s*\[completed\.id\]/);
  assert.match(source,/report\.status = 'DIAGNOSTIC_BASELINE_COMPLETE'/);
  assert.doesNotMatch(source,/report\.status\s*=\s*['"]PASS['"]/);
});

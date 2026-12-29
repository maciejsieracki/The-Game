'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..','..');
const opDir = path.join(root,'scratch','G43-TASK05-OP-QUEUE-RECEIPT-PATCH-01');
const afterMain = fs.readFileSync(path.join(opDir,'frozen-copy/gra/src/main.ts'),'utf8');
const afterProduction = fs.readFileSync(path.join(opDir,'frozen-copy/gra/src/game/production.ts'),'utf8');
const baseMain = execFileSync('git',['-C',path.join(opDir,'frozen-copy'),'show','HEAD:gra/src/main.ts'],{encoding:'utf8',maxBuffer:8*1024*1024});
const baseProduction = execFileSync('git',['-C',path.join(opDir,'frozen-copy'),'show','HEAD:gra/src/game/production.ts'],{encoding:'utf8',maxBuffer:2*1024*1024});
const frozenTree = 'cfbe3ae0d762634ad423cfb641ab46e4d3675f81';
for (const rel of ['gra/src/main.ts','gra/src/game/production.ts']) {
  const exact = execFileSync('git',['-C','The-Game','show',`${frozenTree}:${rel}`],{cwd:root,maxBuffer:8*1024*1024});
  assert.deepEqual(fs.readFileSync(path.join(opDir,'apply-check-copy',rel)),exact,`clean apply-check copy is not frozen: ${rel}`);
  assert.deepEqual(Buffer.from(rel.endsWith('main.ts') ? baseMain : baseProduction,'utf8'),exact,`frozen-copy HEAD differs from Git tree: ${rel}`);
}
const patchPath = path.join(opDir,'queue-receipt.patch');
const patchCheck = spawnSync('git',['-C',path.join(opDir,'apply-check-copy'),'apply','--check','..\\queue-receipt.patch'],{cwd:root,encoding:'utf8'});
assert.equal(patchCheck.status,0,patchCheck.stderr || patchCheck.stdout);
const actualDiff = execFileSync('git',['-C',path.join(opDir,'frozen-copy'),'diff','--binary','HEAD','--','gra/src/main.ts','gra/src/game/production.ts'],{cwd:root,maxBuffer:2*1024*1024});
assert.deepEqual(actualDiff,fs.readFileSync(patchPath),'after source changes are not exactly the proposed diff');

// Validate queue identity generation from the exact patch expression and ensure
// it is the queue item object argument path, current owner only.
const spreadAt = afterMain.indexOf('...(city.ownerId === ME() && opts.rallyGeneralId ? {');
assert.ok(spreadAt>=0,'queue receipt spread missing');
const spreadEnd = afterMain.indexOf('} : {}),',spreadAt);
assert.ok(spreadEnd>spreadAt,'queue receipt spread end missing');
const spreadExpr = afterMain.slice(spreadAt,spreadEnd+'} : {})'.length);
const callStart = afterMain.lastIndexOf('nextProd = enqueueRecruitment(nextProd, {',spreadAt);
assert.ok(callStart>=0,'receipt is not in actual enqueueRecruitment object');
assert.ok(afterMain.indexOf('for (let i = 0; i < requestedQuantity; i++)',callStart)<callStart,'queue order loop missing');
const makeQueueItem = new Function('item','city','ME','opts','gameIdSuffix','_gameSeed','turn','cityId','itemId','nextProd',`return ({...item, ${spreadExpr}});`);
let idArgs; const gameIdSuffix=(...args)=>{idArgs=args;return 'stable-id';};
const item={id:'Infantry',cost:10};
const queueItem=makeQueueItem(item,{ownerId:0},()=>0,{rallyGeneralId:'general-A'},gameIdSuffix,77,12,'city-4','item-9',{rekrutacja:[1,2,3]});
assert.equal(queueItem.queueReceiptId,'rr_stable-id');
assert.deepEqual(idArgs,[77,12,'recruit-order:city-4:item-9:general-A',4]);
assert.equal(makeQueueItem(item,{ownerId:1},()=>0,{rallyGeneralId:'general-A'},gameIdSuffix,77,12,'city-4','item-9',{rekrutacja:[]}).queueReceiptId,undefined);
assert.equal(makeQueueItem(item,{ownerId:0},()=>0,{},gameIdSuffix,77,12,'city-4','item-9',{rekrutacja:[]}).queueReceiptId,undefined);
assert.match(afterProduction,/queueReceiptId\?: string/);
const enqueueAt=afterProduction.indexOf('export function enqueueRecruitment(');
const enqueueOpen=afterProduction.indexOf('{',enqueueAt); let enqueueDepth=1,enqueueEnd=enqueueOpen+1;
for(;enqueueEnd<afterProduction.length&&enqueueDepth;enqueueEnd++){const c=afterProduction[enqueueEnd];if(c==='{')enqueueDepth++;else if(c==='}')enqueueDepth--;}
assert.equal(enqueueDepth,0,'enqueue function parse failed');
const enqueueSource=afterProduction.slice(enqueueAt,enqueueEnd).replace('export function enqueueRecruitment(prod: CityProduction, item: ProductionItem): CityProduction {','function enqueueRecruitment(prod,item) {');
assert.ok(!enqueueSource.startsWith('export '),'enqueue function TypeScript signature was not isolated');
const enqueueRecruitment=new Function(`${enqueueSource}; return enqueueRecruitment;`)();
const persistedQueue=enqueueRecruitment({kolejka:[],postep:0,wstrzymana:false,rekrutacja:[]},{...queueItem,kind:'jednostka'});
assert.equal(persistedQueue.rekrutacja[0].queueReceiptId,queueItem.queueReceiptId,'actual enqueue drops receipt identity');
assert.match(afterProduction,/completed\.push\(rq\.shift\(\)!\)/,'completed queue result must contain the original queue item');

// Extract and execute the exact production/readback source block. It remains a
// synchronous owner-side hint gate; no game/browser/runtime code is invoked.
const blockStart=afterMain.indexOf('if (city.ownerId === ME() && rec.queueReceiptId && rec.rallyGeneralId) {');
assert.ok(blockStart>=0,'owner post-production receipt block missing');
const brace=afterMain.indexOf('{',blockStart); let depth=1,end=brace+1;
for(;end<afterMain.length&&depth;end++){const c=afterMain[end];if(c==='{')depth++;else if(c==='}')depth--;}
assert.equal(depth,0,'receipt block brace parse failed');
const productionBlock=afterMain.slice(blockStart,end);
const completedAt=afterMain.lastIndexOf('for (const rec of recResult.completed)',blockStart);
const unitsPushAt=afterMain.lastIndexOf('units.push({',blockStart);
const blockEnd=afterMain.indexOf('\n',end);
assert.ok(completedAt>=0 && unitsPushAt>completedAt && blockStart>unitsPushAt,'receipt is not after completed queue and unit insertion');
assert.ok(afterMain.slice(unitsPushAt,blockStart).includes('rallyGeneralId: rec.rallyGeneralId'),'spawned unit does not carry queue commander');
assert.match(productionBlock,/units\.find\(u => u\.id === newUnitId\)/);
assert.match(productionBlock,/receiptUnit\.typeId === rec\.id/);
assert.match(productionBlock,/receiptUnit\.rallyGeneralId === rec\.rallyGeneralId/);
assert.doesNotMatch(productionBlock,/selected|currentSelection|selectedGeneral|rallyId/,'receipt inference must come from completed queue item, not selection');

const runReceipt=new Function('city','rec','units','newUnitId','ME','showHintMessage',productionBlock);
const city=(ownerId=0)=>({id:'city-4',ownerId});
const rec=(extra={})=>({id:'Infantry',queueReceiptId:'rr_q7',rallyGeneralId:'general-A',...extra});
const unit=(extra={})=>({id:'unit-22',ownerId:0,typeId:'Infantry',rallyGeneralId:'general-A',...extra});
const commander=(extra={})=>({id:'general-A',ownerId:0,isGeneral:true,dead:false,removed:false,routed:false,hp:100,...extra});
function execute({town=city(),queue=rec(),units=[unit(),commander()],id='unit-22',active=0,selection='general-A'}={}) {
  const hints=[];
  runReceipt(town,queue,units,id,()=>active,(...args)=>hints.push(args));
  return {hints,selection};
}
const ok=execute();
assert.equal(ok.hints.length,1);
assert.match(ok.hints[0][0],/wpis rr_q7; jednostka unit-22; cel general-A/);
assert.deepEqual(ok.hints[0][2],{cityId:'city-4',ownerId:0});

// Current selection changed after order: exact queue commander still owns receipt.
assert.equal(execute({selection:'general-B'}).hints.length,1);
// Commander/target changes on either side of spawn/readback must not create a false receipt.
assert.equal(execute({queue:rec({rallyGeneralId:'general-B'})}).hints.length,0); // target changed before produced-unit readback
assert.equal(execute({units:[unit({rallyGeneralId:'general-B'}),commander({id:'general-B'})]}).hints.length,0); // target changed after queue captured A
assert.equal(execute({units:[unit()]}).hints.length,0); // target commander gone after production
assert.equal(execute({units:[unit(),commander({dead:true})]}).hints.length,0); // commander no longer alive

const negative=[
  ['selection-only, produced unit absent', {units:[commander()],selection:'general-A'}],
  ['owner/city is not active player', {town:city(1)}],
  ['produced unit missing', {units:[commander()]}],
  ['wrong produced-unit ID', {id:'different-unit'}],
  ['wrong produced-unit owner', {units:[unit({ownerId:1}),commander()]}],
  ['wrong produced-unit type', {units:[unit({typeId:'Archer'}),commander()]}],
  ['wrong produced-unit commander target', {units:[unit({rallyGeneralId:'general-B'}),commander()]}],
  ['commander has wrong owner', {units:[unit(),commander({ownerId:1})]}],
  ['commander is not a general', {units:[unit(),commander({isGeneral:false})]}],
  ['commander removed', {units:[unit(),commander({removed:true})]}],
  ['commander routed', {units:[unit(),commander({routed:true})]}],
  ['commander has zero HP', {units:[unit(),commander({hp:0})]}],
  ['queue identity missing', {queue:rec({queueReceiptId:undefined})}],
  ['queue target missing', {queue:rec({rallyGeneralId:undefined})}],
];
for(const [name,args] of negative) assert.equal(execute(args).hints.length,0,`false receipt: ${name}`);
// Ensure no other-player entity data or inbox/selection lists are sent in the receipt.
assert.doesNotMatch(productionBlock,/otherPlayer|allPlayers|units\.filter|selectedUnits/);
assert.match(productionBlock,/ownerId: city\.ownerId/);

console.log(JSON.stringify({verdict:'OFFLINE_QUEUE_RECEIPT_GUARDS_OK; NO_PRODUCT_APPLICATION',frozenTree:'cfbe3ae0d762634ad423cfb641ab46e4d3675f81',patchCheck:'PASS against separate clean frozen copy',patchMatchesAfterCopy:true,queueCreation:'exact conditional receipt expression executed',postProduction:'exact receipt block executed after completed-item/unit insertion',commanderChangeCases:4,negativeCases:negative.map(x=>x[0]),selectionOnlyRejected:true,noOtherPlayerLeak:'PASS'},null,2));

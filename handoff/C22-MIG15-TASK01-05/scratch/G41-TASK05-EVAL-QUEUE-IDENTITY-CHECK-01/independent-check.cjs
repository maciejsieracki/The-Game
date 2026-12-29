'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const root = path.resolve('.');
const opPath = path.join(root, 'scratch/G40-TASK05-OP-QUEUE-INTENT-IDENTITY-01/queue-intent-identity.cjs');
const op = require(opPath);
const buildingsPath = path.join(root, 'scratch/candidate-mig15/gra/data/buildings.json');
const buildings = JSON.parse(fs.readFileSync(buildingsPath, 'utf8'));
const productionPath = path.join(root, 'scratch/candidate-mig15/gra/src/game/production.ts');
const generalPath = path.join(root, 'scratch/candidate-mig15/gra/src/game/recruit-general.ts');
const panelPath = path.join(root, 'scratch/candidate-mig15/gra/src/ui/cityPanel.ts');
const production = fs.readFileSync(productionPath, 'utf8');
const general = fs.readFileSync(generalPath, 'utf8');
const panel = fs.readFileSync(panelPath, 'utf8');
const gitBlob = p => { const b=fs.readFileSync(p); return crypto.createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${b.length}\0`),b])).digest('hex'); };
const template1 = buildings.find(b => b && typeof b.id === 'string' && b.id && typeof b.nazwa === 'string' && b.nazwa);
const template2 = buildings.find(b => b && b.id !== template1?.id && b.nazwa && b.id);
assert.ok(template1 && template2, 'two real stable building records required');
assert.match(production, /export function buildingProductionItem\(/);
assert.match(production, /kind:\s*'budynek'/);
assert.match(production, /nazwa:\s*b\.nazwa/);
assert.match(panel, /buildingProductionItem\(/);
assert.match(production, /followGeneral\?: boolean/);
assert.match(production, /rallyGeneralId\?: string/);
assert.match(general, /function pickRallyGeneral/);
const leader = {id:'leader-a',name:'Leader A'};
const makeRow = (t,id,index=0) => ({queueId:id,index,kind:'budynek',templateId:t.id,templateName:t.nazwa,followGeneral:true,rallyGeneralId:leader.id});
const baseSnapshot = (cityId='city-a', t=template1, queue=[makeRow(template1,'q1')], selected=leader) => ({city:{id:cityId,name:'Ravenna'},templates:[{id:template1.id,name:template1.nazwa},{id:template2.id,name:template2.nazwa}],selectedLeader:selected,queue});
const expected = t => ({cityId:'city-a',cityName:'Ravenna',templateId:t.id,templateName:t.nazwa,queueId:'q1',leaderId:leader.id,followGeneral:true,rallyGeneralId:leader.id});
const tail = makeRow(template2,'q2',1);
const pre = baseSnapshot('city-a',template1,[makeRow(template1,'q1'),tail]);
const bound = op.bindBefore(pre,expected(template1));
assert.equal(bound.templateId,template1.id);
assert.throws(()=>op.bindBefore(baseSnapshot('city-b'),expected(template1)),/active city/);
assert.throws(()=>op.bindBefore({...baseSnapshot(),queue:[makeRow(template2,'q1')]},expected(template1)),/queue row does not match/);
const before = {taskKey:op.KEY,bound};
const expectedTail = {...tail,index:0};
const after = (patch={}) => ({...baseSnapshot('city-a',template1,[expectedTail]),producedUnit:{cityId:'city-a',templateId:template1.id,leaderId:leader.id},save:{slot:'slot-a',label:'proof'},...patch});
const expSave={slot:'slot-a',label:'proof'};
assert.equal(op.validateCompletion(before,after(),after(),expSave).verdict,'OFFLINE_CONTRACT_PASS');
assert.throws(()=>op.validateCompletion(before,after({producedUnit:undefined}),after(),expSave),/does not prove the produced unit/);
assert.throws(()=>op.validateCompletion(before,after({city:{id:'city-b',name:'Ravenna'}}),after(),expSave),/city identity changed/);
assert.throws(()=>op.validateCompletion(before,after({selectedLeader:{id:'leader-b',name:'Leader B'}}),after(),expSave),/selected leader differs/);
assert.throws(()=>op.validateCompletion(before,after({producedUnit:{cityId:'city-a',templateId:template1.id,leaderId:'leader-b'}}),after(),expSave),/produced unit belongs/);
assert.throws(()=>op.validateCompletion(before,after(),after({queue:[makeRow(template1,'q-new')]}),expSave),/queue identity or saved recruitment intent changed/);
assert.throws(()=>op.validateCompletion(before,after(),after({queue:[{...expectedTail,followGeneral:false}]}),expSave),/queue identity or saved recruitment intent changed/);
const unverifiedInitialIntent = op.bindBefore({...pre,queue:[{...makeRow(template1,'q1'),followGeneral:false,rallyGeneralId:'leader-b'},tail]},expected(template1));
assert.equal(unverifiedInitialIntent.beforeQueue[0].followGeneral,false);
assert.equal(unverifiedInitialIntent.beforeQueue[0].rallyGeneralId,'leader-b');
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(path.join(root,'scratch/C22-MIGRATION-20261227.sqlite'),{readOnly:true});
const ledgerChecks=[];
for (const seq of [8441,8442,8511,8512,8513,8514]) {
  const row=db.prepare('select path,bytes,sha256 from event where seq=?').get(seq);
  assert.ok(row,`ledger seq ${seq} missing`);
  const buf=fs.readFileSync(path.join(root,row.path));
  const digest=crypto.createHash('sha256').update(buf).digest('hex').toUpperCase();
  assert.equal(buf.length,row.bytes,`ledger size mismatch at ${seq}`);
  assert.equal(digest,row.sha256.toUpperCase(),`ledger hash mismatch at ${seq}`);
  ledgerChecks.push({seq,path:row.path,bytes:row.bytes,sha256:digest});
}const objectPins={
  'gra/data/buildings.json':gitBlob(buildingsPath),
  'gra/src/game/production.ts':gitBlob(productionPath),
  'gra/src/ui/cityPanel.ts':gitBlob(panelPath),
  'gra/src/game/recruit-general.ts':gitBlob(generalPath),
};
const expectedPins={'gra/data/buildings.json':'bc6e5c05dd011cf170af777b0f69b23d6ff7f094','gra/src/game/production.ts':'a21648e105e7efbf09dbb7d7faf3ae04c1fa7f23','gra/src/ui/cityPanel.ts':'5844689341280314320dae0867cf3e4056fd2cce','gra/src/game/recruit-general.ts':'14bcfaea2ab7dd3d5e7f40e3d4c5f058a7641bdb'};
for (const [k,v] of Object.entries(expectedPins)) assert.equal(objectPins[k],v,`${k} is not frozen-source blob`);
console.log(JSON.stringify({verdict:'INDEPENDENT_CHECKS_FOUND_INITIAL_QUEUE_INTENT_BINDING_GAP',base:'cfbe3ae0 source object IDs verified by Git-blob SHA-1 without invoking Git',actualTemplates:[{id:template1.id,name:template1.nazwa},{id:template2.id,name:template2.nazwa}],checks:['true template ID/name binds','wrong template-to-queue identity rejected','wrong city ID rejected','cancellation/no produced-unit readback rejected','queue replacement and lost followGeneral rejected after reload','wrong selected leader rejected after readback','wrong produced-unit leader rejected after readback','initial target queue row intent mismatch is accepted (defect)'],ledgerChecks,sourceObjectIds:objectPins,limit:'validates verifier behavior over supplied fields; does not establish that public UI exposes/captures city/template/queue IDs or actual spawned-unit leader, nor that claimed fields are genuine; no runtime/Chrome'},null,2));







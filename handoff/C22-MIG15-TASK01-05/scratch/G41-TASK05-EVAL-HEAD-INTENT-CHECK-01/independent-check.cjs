'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const root = path.resolve('.');
const opDir = path.join(root,'scratch/G41-TASK05-OP-HEAD-INTENT-FIX-01');
const opPath = path.join(opDir,'queue-head-intent.cjs');
const fixed = require(opPath);
const prior = require(path.join(root,'scratch/G40-TASK05-OP-QUEUE-INTENT-IDENTITY-01/queue-intent-identity.cjs'));
const g = prior.fixture();
const bound = g.before.bound;
const snapshot = {
  city:{id:bound.cityId,name:bound.cityName},
  templates:[{id:bound.templateId,name:bound.templateName}],
  selectedLeader:{id:bound.leaderId,name:bound.leaderName},
  queue:bound.beforeQueue,
};
const expected={cityId:bound.cityId,cityName:bound.cityName,templateId:bound.templateId,templateName:bound.templateName,queueId:bound.queueId,leaderId:bound.leaderId,followGeneral:true,rallyGeneralId:bound.leaderId};
assert.doesNotThrow(()=>fixed.bindBefore(snapshot,expected));
const wrongHeadFollow={...snapshot,queue:[{...bound.beforeQueue[0],followGeneral:false},...bound.beforeQueue.slice(1)]};
const wrongHeadRally={...snapshot,queue:[{...bound.beforeQueue[0],rallyGeneralId:'leader-substitute'},...bound.beforeQueue.slice(1)]};
assert.throws(()=>fixed.bindBefore(wrongHeadFollow,expected),/head queue intent differs/i);
assert.throws(()=>fixed.bindBefore(wrongHeadRally,expected),/head queue intent differs/i);
const keyed={...g.before,taskKey:fixed.KEY};
assert.equal(fixed.validateCompletion(keyed,g.after,g.after,g.expectedSave).verdict,'OFFLINE_CONTRACT_PASS');
const wrongProductionUnit={...g.after,producedUnit:{...g.after.producedUnit,leaderId:'leader-substitute'}};
assert.throws(()=>fixed.validateCompletion(keyed,wrongProductionUnit,g.after,g.expectedSave),/afterProduction does not prove/);
const wrongReadbackUnit={...g.after,producedUnit:{...g.after.producedUnit,leaderId:'leader-substitute'}};
assert.throws(()=>fixed.validateCompletion(keyed,g.after,wrongReadbackUnit,g.expectedSave),/afterReload does not prove/);
const wrongProductionTail={...g.after,queue:g.after.queue.map(r=>({...r,rallyGeneralId:'leader-substitute'}))};
assert.throws(()=>fixed.validateCompletion(keyed,wrongProductionTail,g.after,g.expectedSave),/afterProduction queue identity or saved recruitment intent changed/);
const wrongReadbackTail={...g.after,queue:g.after.queue.map(r=>({...r,rallyGeneralId:'leader-substitute'}))};
assert.throws(()=>fixed.validateCompletion(keyed,g.after,wrongReadbackTail,g.expectedSave),/afterReload queue identity or saved recruitment intent changed/);
assert.equal(fixed.offlineTest().verdict,'OFFLINE_PASS');

const sourceDir=path.join(root,'scratch/candidate-mig15/gra');
const buildingsPath=path.join(sourceDir,'data/buildings.json');
const prodPath=path.join(sourceDir,'src/game/production.ts');
const genPath=path.join(sourceDir,'src/game/recruit-general.ts');
const panelPath=path.join(sourceDir,'src/ui/cityPanel.ts');
const buildings=JSON.parse(fs.readFileSync(buildingsPath,'utf8'));
const template=buildings.find(b=>b && typeof b.id==='string' && b.id && typeof b.nazwa==='string' && b.nazwa);
assert.ok(template,'real frozen building template present');
const prod=fs.readFileSync(prodPath,'utf8');
const gen=fs.readFileSync(genPath,'utf8');
const panel=fs.readFileSync(panelPath,'utf8');
assert.match(prod,/export type ProductionItem\s*=\s*\{/);
assert.match(prod,/kind:\s*ProductionKind;[\s\S]{0,200}id:\s*string;[\s\S]{0,200}nazwa:\s*string;/);
assert.match(prod,/followGeneral\?: boolean/);
assert.match(prod,/rallyGeneralId\?: string/);
assert.match(prod,/export interface CityProduction\s*\{\s*kolejka: ProductionItem\[\];/);
assert.match(prod,/rekrutacja\?: ProductionItem\[\];/);
assert.match(gen,/Pola doklejane do wpisu kolejki z panelu Rekrutacja/);
assert.match(gen,/export function recruitRallyStamp/);
assert.match(gen,/return \{ followGeneral: true, rallyGeneralId: generalId \}/);
assert.match(panel,/qLabel\.textContent\s*=\s*it\.nazwa/);
assert.match(panel,/row\.textContent\s*=\s*item\.nazwa/);
const blobSha=p=>{const b=fs.readFileSync(p);return crypto.createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${b.length}\0`),b])).digest('hex');};
const sourceObjectIds={
  'gra/data/buildings.json':blobSha(buildingsPath),
  'gra/src/game/production.ts':blobSha(prodPath),
  'gra/src/ui/cityPanel.ts':blobSha(panelPath),
  'gra/src/game/recruit-general.ts':blobSha(genPath),
};
const expectedObjectIds={'gra/data/buildings.json':'bc6e5c05dd011cf170af777b0f69b23d6ff7f094','gra/src/game/production.ts':'a21648e105e7efbf09dbb7d7faf3ae04c1fa7f23','gra/src/ui/cityPanel.ts':'5844689341280314320dae0867cf3e4056fd2cce','gra/src/game/recruit-general.ts':'14bcfaea2ab7dd3d5e7f40e3d4c5f058a7641bdb'};
for(const [k,v] of Object.entries(expectedObjectIds)) assert.equal(sourceObjectIds[k],v,`${k} does not match frozen cfbe3ae0 object`);
const buildPath=path.join(root,'scratch/host-task14-cfbe3ae0-02/index.html');
const buildBytes=fs.readFileSync(buildPath);
assert.equal(crypto.createHash('sha256').update(buildBytes).digest('hex'),'6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26');

const db=new DatabaseSync(path.join(root,'scratch/C22-MIGRATION-20261227.sqlite'),{readOnly:true});
const ledger=[];
for(const seq of [8645,8646,8647,8648,8649]){
  const row=db.prepare('select path,bytes,sha256 from event where seq=?').get(seq);
  assert.ok(row,`ledger seq ${seq} missing`);
  const bytes=fs.readFileSync(path.join(root,row.path));
  const hash=crypto.createHash('sha256').update(bytes).digest('hex').toUpperCase();
  assert.equal(bytes.length,row.bytes,`seq ${seq} size mismatch`);
  assert.equal(hash,row.sha256.toUpperCase(),`seq ${seq} hash mismatch`);
  ledger.push({seq,path:row.path,bytes:row.bytes,sha256:hash});
}
const report={
  verdict:'OFFLINE_CHECK_PASS_FOR_HEAD_INTENT_GUARDS; PUBLIC_FORMAT_NOT_DIRECTLY_COMPATIBLE',
  scenarios:['positive valid binding and completion preserved','wrong followGeneral at initial queue head rejected','substitute rallyGeneralId at initial queue head rejected','substitute produced-unit leader rejected after production','substitute produced-unit leader rejected after save/readback','queue-tail rallyGeneralId substitution rejected after production','queue-tail rallyGeneralId substitution rejected after save/readback','OP 11-negative offline suite accepted'],
  actualTemplate:{id:template.id,name:template.nazwa},
  actualFormat:{productionItemFields:['kind','id','nazwa','koszt','optional followGeneral','optional rallyGeneralId'],cityProductionQueues:['kolejka','optional rekrutacja'],uiObservation:'rendered production rows set textContent from item.nazwa'},
  compatibilityLimit:'OP snapshot is normalized: it requires queueId, templateId/templateName, city.id/name, selectedLeader and producedUnit records. Native ProductionItem has id/nazwa and CityProduction.kolejka; the checked public row rendering exposes the display label. Recruitment intent fields exist in the type and recruitment helper, but are documented as recruit-order fields; no public UI capture or evidence that building queue rows provide them was established. No runtime or public qualification.',
  build:{path:'scratch/host-task14-cfbe3ae0-02/index.html',bytes:buildBytes.length,sha256:'6d5853d1ca02c34ce524687d13d26909b6aaf8500458e10e8d58fc0186e76c26'},
  sourceObjectIds,ledger,
};
process.stdout.write(JSON.stringify(report,null,2)+'\n');


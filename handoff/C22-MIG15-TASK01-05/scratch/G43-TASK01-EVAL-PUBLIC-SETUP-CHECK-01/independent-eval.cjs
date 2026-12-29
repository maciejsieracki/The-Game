'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');
const root=path.resolve(__dirname,'..','..');
const opDir=path.join(root,'scratch','G43-TASK01-OP-PUBLIC-OFFER-SETUP-01');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const pin=p=>{const b=fs.readFileSync(p);return{path:path.relative(root,p).replace(/\\/g,'/'),bytes:b.length,sha256:digest(b)}};

const py="import sqlite3,json; c=sqlite3.connect('file:scratch/C22-MIGRATION-20261227.sqlite?mode=ro',uri=True); print(json.dumps(c.execute('select seq,k,kind,detail,path,bytes,sha256,utc,thread from event where seq between 13897 and 13921 order by seq').fetchall()))";
const ledger=JSON.parse(execFileSync('python',['-c',py],{cwd:root,encoding:'utf8'}));
assert.equal(ledger.length,25,'expected 22 artifacts, RESULT, FINAL_ANSWER, and NATIVE_COMPLETE_CONFIRMED');
const artifactRows=ledger.filter(r=>r[0]>=13897&&r[0]<=13918);
assert.equal(artifactRows.length,22);
for(const row of artifactRows){
  const [seq,key,kind,_detail,rel,bytes,sha]=row;
  assert.equal(key,'C22/MIG15/TASK01/G43/OP/PUBLIC-OFFER-SETUP/01'); assert.equal(kind,'ARTIFACT');
  assert.ok(rel,'artifact path present');
  const p=path.resolve(root,rel.replace(/[\\/]/g,path.sep));
  assert.ok(p.startsWith(opDir+path.sep),`seq ${seq} stays inside canonical OP folder`);
  const actual=pin(p); assert.equal(actual.bytes,bytes,`seq ${seq} byte count`); assert.equal(actual.sha256,sha,`seq ${seq} SHA-256`);
}
const resultEvent=ledger.find(r=>r[0]===13919);
const finalEvent=ledger.find(r=>r[0]===13920);
const completeEvent=ledger.find(r=>r[0]===13921);
assert.equal(resultEvent[2],'RESULT');
assert.equal(resultEvent[3],'PASS_STATIC_SOURCE_TRACE / BLOCK_RUNTIME_PAGE_NOT_SUPPLIED; source only, no browser/decision/submit. Verified public action path is ordinary negotiation, not truce-end receipt producer.');
assert.equal(finalEvent[2],'FINAL_ANSWER');
assert.equal(finalEvent[3],'Author final received; exact artifact pins independently recomputed from bytes. P8 HOLD workflow STOP.');
assert.equal(completeEvent[2],'NATIVE_COMPLETE_CONFIRMED');
assert.match(completeEvent[3],/child 01a2c133-3d24-7011-a8b8-0a43b946f562 completed; turn 01a2c1d5-a3f9-73a2-bb28-b83b790f78ac, gpt-6-luna medium/);
const native=JSON.parse(fs.readFileSync(path.join(root,'scratch','host-nativeG43.json'),'utf8'));
const child=native.children.find(x=>x.child==='01a2c133-3d24-7011-a8b8-0a43b946f562');
assert.ok(child); assert.ok(child.turns['01a2c1d5-a3f9-73a2-bb28-b83b790f78ac']);

const pinManifest=JSON.parse(fs.readFileSync(path.join(opDir,'artifact-pins.json'),'utf8').replace(/^\uFEFF/,''));
assert.equal(pinManifest.length,20);
for(const item of pinManifest){const actual=pin(path.join(opDir,item.path));assert.equal(actual.bytes,item.bytes,item.path);assert.equal(actual.sha256,item.sha256,item.path);}

const main=fs.readFileSync(path.join(opDir,'inputs','candidate-main.ts'),'utf8');
const audience=fs.readFileSync(path.join(opDir,'inputs','candidate-diplomacyAudience.ts'),'utf8');
const basket=fs.readFileSync(path.join(opDir,'inputs','candidate-diplomacyTradeBasket.ts'),'utf8');
const peace=fs.readFileSync(path.join(opDir,'inputs','candidate-diplomacy-peace-lock.ts'),'utf8');
const proposals=fs.readFileSync(path.join(opDir,'inputs','candidate-diplomacy-proposals.ts'),'utf8');
const reader=fs.readFileSync(path.join(opDir,'public-offer-setup-reader.cjs'),'utf8');
const ordinaryStart=main.indexOf('function handleNegotiatedProposal(');
const ordinaryEnd=main.indexOf('function audienceRelTotal(',ordinaryStart);
assert.ok(ordinaryStart>=0&&ordinaryEnd>ordinaryStart);
const ordinary=main.slice(ordinaryStart,ordinaryEnd);
const enqueueStart=main.indexOf('function enqueueTruceEndOffer(');
const enqueueEnd=main.indexOf('function applyMilitaryRespektEdgeTick(',enqueueStart);
assert.ok(enqueueStart>=0&&enqueueEnd>enqueueStart);
const enqueue=main.slice(enqueueStart,enqueueEnd);
const truceTickStart=peace.indexOf('export function truceEndTickPair(');
const truceTick=peace.slice(truceTickStart,truceTickStart+5000);
const sourceLinks={
  audienceAction8UsesBasket:/actionUsesTradeBasket\(aid\)[\s\S]{0,800}showTradeBasketModal/.test(audience),
  action8OfferModeMapsToTrybutOferta:/if \(actionId === '8' && tributeMode === 'offer'\) return 'trybut_oferta'/.test(basket),
  ordinarySubmitBuildsAndPushesNegotiation:/createNegotiation\(proposal, turn, 'player', negotiationSeq\)/.test(ordinary)&&/negotiationTable\.push\(entry\)/.test(ordinary),
  ordinarySubmitDoesNotCallTruceEndProducer:!ordinary.includes('enqueueTruceEndOffer'),
  ordinaryNegotiationGetsSeparateTableId:/makeNegotiationId\(proposal\.actionId, turn, proposal\.proposerOwnerId, proposal\.responderOwnerId, seq\)/.test(proposals),
  truceEndProducerCreatesAuthenticInboxPrefix:/diplo-truce-end-/.test(enqueue)&&/pendingDiplomacyInbox\.push\(/.test(enqueue),
  truceEndTickCallsOfferPort:/ports\.enqueueOffer\(ai, reason, human\)/.test(truceTick),
  mainWiresOfferPortToAuthenticProducer:/enqueueOffer:\s*\(ownerId, reason, recipientOwnerId\) => enqueueTruceEndOffer\(ownerId, reason, recipientOwnerId\)/.test(main),
  readerCallsOneDomSnapshot: (reader.match(/existingPage\.evaluate\(/g)||[]).length===1,
  readerNoMutationMethods:!/existingPage\.(?:click|fill|goto|reload|dispatchEvent|mouse)\b/.test(reader),
  readerRequiresCallerPageUrlAndOwner:/expected\.pageUrl/.test(reader)&&/expected\.activeOwnerId/.test(reader),
};
assert.ok(Object.values(sourceLinks).every(Boolean),JSON.stringify(sourceLinks));

function runNode(script){const r=spawnSync(process.execPath,[path.join(opDir,script)],{cwd:root,encoding:'utf8',timeout:120000});assert.equal(r.error,undefined,`${script}: ${r.error?.message}`);assert.equal(r.status,0,`${script} exit ${r.status}: ${r.stdout}\n${r.stderr}`);return{script,exitCode:r.status,stdout:r.stdout.trim(),stderr:r.stderr.trim()};}
const syntaxChecks=['public-offer-setup-reader.cjs','negative-tests.cjs','source-contract.cjs'].map(file=>{
  const r=spawnSync(process.execPath,['--check',path.join(opDir,file)],{cwd:root,encoding:'utf8',timeout:30000});assert.equal(r.status,0,`${file} syntax check`);return file;
});
const tests=[runNode('negative-tests.cjs'),runNode('source-contract.cjs')];
const receipt=JSON.parse(fs.readFileSync(path.join(opDir,'inputs','build-receipt.json'),'utf8'));
assert.equal(receipt.status,'BUILD_PASS_ONLY'); assert.equal(receipt.runtimeQualified,false);
const out={key:'C22/MIG15/TASK01/G43/EVAL/PUBLIC-SETUP-CHECK/01',
  verdict:'PASS_STATIC_SOURCE_TRACE / BLOCK_RUNTIME_PAGE_NOT_SUPPLIED',
  canonicalEvents:{result:{seq:resultEvent[0],detail:resultEvent[3]},final:{seq:finalEvent[0],detail:finalEvent[3]},nativeComplete:{seq:completeEvent[0],detail:completeEvent[3]}},
  nativeBinding:{child:child.child,turn:'01a2c1d5-a3f9-73a2-bb28-b83b790f78ac'},
  verifiedLedgerArtifacts:artifactRows.map(r=>({seq:r[0],path:r[4],bytes:r[5],sha256:r[6]})),
  sourceLinks,syntaxChecks,tests,
  exactMissingUiPath:{firstRuntimeInput:'caller-supplied existingPage already at public diplomacy audience, caller-known activeOwnerId, and exact expected URL',
    toOpenPreSendBasket:'a human/operator must select action 8; this read-only reader does not open it',
    preSendState:'select tributeMode=offer and provide amount in the basket; no send is performed',
    authenticPatchedModalId:'a separate truce-end expiry path must reach truceEndTickPair, which emits an AI offer to the human and calls enqueueTruceEndOffer; ordinary action 8 creates a normal negotiation-table ID instead'},
  buildReceipt:{status:receipt.status,runtimeQualified:receipt.runtimeQualified},
  limits:['no existingPage was supplied','no browser/Chrome/host/game action','no send or state creation','no runtime qualification','workflow STOP','P8 HOLD']};
fs.writeFileSync(path.join(__dirname,'offline-eval.json'),JSON.stringify(out,null,2)+'\n');
process.stdout.write(JSON.stringify(out,null,2)+'\n');

'use strict';

const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..','..');
const opDir=path.join(root,'scratch','G43-TASK01-OP-TRUCE-END-HOST-SCENARIO-01');
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const pin=p=>{const b=fs.readFileSync(p);return{path:path.relative(root,p).replace(/\\/g,'/'),bytes:b.length,sha256:digest(b)}};
const {decide}=require(path.join(opDir,'truce-end-dry-run.cjs'));

const py="import sqlite3,json; c=sqlite3.connect('file:scratch/C22-MIGRATION-20261227.sqlite?mode=ro',uri=True); print(json.dumps(c.execute('select seq,k,kind,detail,path,bytes,sha256,utc,thread from event where seq between 14038 and 14060 order by seq').fetchall()))";
const rows=JSON.parse(execFileSync('python',['-c',py],{cwd:root,encoding:'utf8'}));
assert.equal(rows.length,23,'expected 20 artifacts plus RESULT, FINAL_ANSWER, and NATIVE_COMPLETE_CONFIRMED');
const events=rows.filter(r=>r[0]>=14038&&r[0]<=14057);assert.equal(events.length,20);
for(const r of events){const [seq,key,kind,_detail,rel,bytes,sha]=r;assert.equal(key,'C22/MIG15/TASK01/G43/OP/TRUCE-END-HOST-SCENARIO/01');assert.equal(kind,'ARTIFACT');const p=path.resolve(root,rel.replace(/[\\/]/g,path.sep));assert.ok(p.startsWith(opDir+path.sep));const actual=pin(p);assert.equal(actual.bytes,bytes,`seq ${seq} size`);assert.equal(actual.sha256,sha,`seq ${seq} SHA`);}
const pinList=JSON.parse(fs.readFileSync(path.join(opDir,'artifact-pins.json'),'utf8').replace(/^\uFEFF/,''));
assert.equal(pinList.length,18);
for(const item of pinList){const actual=pin(path.join(opDir,item.path));assert.equal(actual.bytes,item.bytes,item.path);assert.equal(actual.sha256,item.sha256,item.path);}
const resultEvent=rows.find(r=>r[0]===14058),finalEvent=rows.find(r=>r[0]===14059),completeEvent=rows.find(r=>r[0]===14060);
assert.equal(resultEvent[2],'RESULT');assert.match(resultEvent[3],/^PASS_STATIC_SOURCE_TRACE \/ BLOCK_NO_PUBLIC_PAGE_OR_TRUCE_STATE/);
assert.equal(finalEvent[2],'FINAL_ANSWER');assert.equal(completeEvent[2],'NATIVE_COMPLETE_CONFIRMED');
assert.match(completeEvent[3],/child 01a2c133-3d24-7011-a8b8-0a43b946f562 turn 01a2c1f6-f472-71b1-99ea-168bdeaab29c/);

const expected={pageUrl:'http://public.test/game',activeOwnerId:2,counterpartOwnerId:9,counterpartLabel:'Known rival',counterpartIsAi:true,counterpartKindSource:'public-start-roster'};
const warRow={ownerId:9,label:'Known rival',isWar:true,audienceButtonVisible:true,audienceButtonEnabled:true};
const warSnapshot={url:expected.pageUrl,rows:[warRow]};
const audience={url:expected.pageUrl,audienceCount:1,activeOwnerId:2,counterpartLabel:expected.counterpartLabel,currentTurn:44,formalStatus:'pokoj',truceUntilTurn:45,action10Count:0,action10Enabled:false,inbox:[]};
const regularId='diplo-truce-end-9-45-0';
const validVisibleOffer={id:regularId,openId:regularId,visible:true};
const checks={
  wrongPage:decide({...audience,url:'http://substitute.test/'},expected).code,
  wrongActiveOwner:decide({...audience,activeOwnerId:3},expected).code,
  invalidAiProof:decide(warSnapshot,{...expected,counterpartIsAi:false}).code,
  publicWarGate:decide(warSnapshot,expected).verdict,
  peaceNotWarGate:decide({...warSnapshot,rows:[{...warRow,isWar:false}]},expected).code,
  duplicatePublicRows:decide({...warSnapshot,rows:[warRow,warRow]},expected).code,
  action10Available:decide({...audience,formalStatus:'wojna',action10Count:1,action10Enabled:true},expected).verdict,
  action10Disabled:decide({...audience,formalStatus:'wojna',action10Count:1,action10Enabled:false},expected).code,
  preExpiryOneTurn:decide(audience,expected).turnTicksRemaining,
  exactExpiryNoInbox:decide({...audience,currentTurn:45,truceUntilTurn:45},expected).code,
  afterExpiryNoInbox:decide({...audience,currentTurn:46,truceUntilTurn:45},expected).code,
  wrongOpenControlId:decide({...audience,currentTurn:45,inbox:[{...validVisibleOffer,openId:'diplo-truce-end-9-45-1'}]},expected).code,
  duplicateMatchingOffers:decide({...audience,currentTurn:45,inbox:[validVisibleOffer,validVisibleOffer]},expected).code,
};
assert.equal(checks.wrongPage,'PAGE_SUBSTITUTION');assert.equal(checks.wrongActiveOwner,'ACTIVE_HOTSEAT_OWNER_MISMATCH');
assert.equal(checks.invalidAiProof,'PUBLIC_AI_COUNTERPART_PROOF_REQUIRED');assert.equal(checks.publicWarGate,'PUBLIC_WAR_ENTRY_SEQUENCE_AVAILABLE');
assert.equal(checks.peaceNotWarGate,'PUBLIC_WAR_WITH_SELECTED_AI_REQUIRED');assert.equal(checks.duplicatePublicRows,'COUNTERPART_ROW_AMBIGUOUS');
assert.equal(checks.action10Available,'PUBLIC_TRUCE_SETUP_SEQUENCE_AVAILABLE');assert.equal(checks.action10Disabled,'TRUCE_ACTION_NOT_PUBLICLY_AVAILABLE');
assert.equal(checks.preExpiryOneTurn,1);assert.equal(checks.exactExpiryNoInbox,'TRUCE_DUE_BUT_AUTHENTIC_INBOX_ROW_NOT_VISIBLE');
assert.equal(checks.afterExpiryNoInbox,'TRUCE_DUE_BUT_AUTHENTIC_INBOX_ROW_NOT_VISIBLE');
assert.equal(checks.wrongOpenControlId,'TRUCE_DUE_BUT_AUTHENTIC_INBOX_ROW_NOT_VISIBLE');
assert.equal(checks.duplicateMatchingOffers,'TRUCE_END_INBOX_ID_AMBIGUOUS');

// Test the classifier's actual handling of a syntactically valid but unrelated ID.
const synthetic={id:'diplo-truce-end-777-999-888',openId:'diplo-truce-end-777-999-888',visible:true};
const syntheticResult=decide({...audience,currentTurn:45,inbox:[synthetic]},expected);
const substitutedResult=decide({...audience,currentTurn:45,inbox:[{id:'diplo-truce-end-31-500-7',openId:'diplo-truce-end-31-500-7',visible:true}]},expected);
const authenticityGap=syntheticResult.verdict==='AUTHENTIC_PUBLIC_TRUCE_END_INBOX_VISIBLE'&&substitutedResult.verdict==='AUTHENTIC_PUBLIC_TRUCE_END_INBOX_VISIBLE';
assert.ok(authenticityGap,'classifier behavior is recorded as a fail-open gap, not accepted as proof');

const peace=fs.readFileSync(path.join(opDir,'inputs','candidate-diplomacy-peace-lock.ts'),'utf8');
const main=fs.readFileSync(path.join(opDir,'inputs','candidate-main.ts'),'utf8');
const panel=fs.readFileSync(path.join(opDir,'inputs','candidate-diplomacyPanel.ts'),'utf8');
const audienceSource=fs.readFileSync(path.join(opDir,'inputs','candidate-diplomacyAudience.ts'),'utf8');
const sourceFindings={
  publicWarMarkup:/cd-row cd-war/.test(panel),
  publicAction10Selector:/button\[data-aid="10"\]/.test(fs.readFileSync(path.join(opDir,'truce-end-dry-run.cjs'),'utf8')) && /data-aid="' \+ esc\(a\.id\)/.test(audienceSource),
  acceptedTruceStoresUntilAndInitiator:/truceUntilTurn:\s*until\s*\?\?\s*undefined,[\s\S]{0,250}truceInitiatorId:\s*proposerId/.test(main),
  expiryDueAtInclusiveBoundary:/currentTurn\s*>=\s*until\s*\?\s*'revert_to_war'\s*:\s*'none'/.test(peace),
  expiredTickUsesRealOfferPort:/ports\.enqueueOffer\(ai, reason, human\)/.test(peace),
  authPrefixCreatedByRealProducer:/function enqueueTruceEndOffer[\s\S]{0,300}diplo-truce-end-/.test(main),
  audienceCardsExposeOnlyIdAndOpenId:/data-inbox-id="' \+ esc\(r\.id\)[\s\S]{0,450}data-inbox-open="' \+ esc\(r\.id\)/.test(audienceSource),
  classifierDoesNotBindIdOwnerOrTurn:!(/offers\[0\]\.id[^\n]*counterpartOwnerId/.test(fs.readFileSync(path.join(opDir,'truce-end-dry-run.cjs'),'utf8'))),
};
assert.ok(Object.values(sourceFindings).every(Boolean),JSON.stringify(sourceFindings));

function runNode(script){const r=spawnSync(process.execPath,[path.join(opDir,script)],{cwd:root,encoding:'utf8',timeout:120000});assert.equal(r.error,undefined,`${script}: ${r.error?.message}`);assert.equal(r.status,0,`${script}: ${r.stdout}\n${r.stderr}`);return{script,exitCode:r.status,stdout:r.stdout.trim(),stderr:r.stderr.trim()};}
const tests=[runNode('negative-tests.cjs'),runNode('source-contract.cjs')];
const receipt=JSON.parse(fs.readFileSync(path.join(opDir,'inputs','build-receipt.json'),'utf8'));
assert.equal(receipt.status,'BUILD_PASS_ONLY');assert.equal(receipt.runtimeQualified,false);
const out={key:'C22/MIG15/TASK01/G43/EVAL/TRUCE-END-GATE-CHECK/01',
  verdict:'BLOCK_SYNTHETIC_OR_SUBSTITUTED_ID_ACCEPTED; STATIC_SOURCE_TRACE_ONLY',
  canonicalEvents:{result:{seq:resultEvent[0],detail:resultEvent[3]},nativeComplete:{seq:completeEvent[0],detail:completeEvent[3]}},
  opArtifactEvents:events.map(r=>({seq:r[0],path:r[4],bytes:r[5],sha256:r[6]})),
  scenarios:checks,sourceFindings,syntheticIdProbe:{id:synthetic.id,expectedCounterpartOwnerId:expected.counterpartOwnerId,currentTurn:45,truceUntilTurn:45,result:syntheticResult.verdict,
    substitutedId:substitutedResult.verdict,missingChecks:['id prefix not matched to expected AI owner','embedded offer turn not matched to truceUntilTurn/current turn','public audience counterpart owner ID is not observed/bound']},
  suppliedTests:tests,buildReceipt:{status:receipt.status,runtimeQualified:receipt.runtimeQualified},
  limits:['no caller page or runtime state supplied','no browser/Chrome/host/game action','synthetic classifier input is not a real DOM observation','no runtime qualification','workflow STOP','P8 HOLD']};
fs.writeFileSync(path.join(__dirname,'offline-eval.json'),JSON.stringify(out,null,2)+'\n');
process.stdout.write(JSON.stringify(out,null,2)+'\n');
